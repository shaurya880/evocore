/**
 * Roadmap read-models and the skill-completion transaction.
 * Stage status, locks, the current stage and every percentage are derived here from the student's
 * stored skill completions: the client never sends (or computes) progress.
 */
import { HttpError } from "../http.js";

// Ledger references. They share source = 'activity' with quests but are namespaced so they can never collide.
export const REF = {
  skill: (id) => `roadmap-skill:${id}`,
  stage: (id) => `roadmap-stage:${id}`,
  roadmap: (id) => `roadmap-complete:${id}`,
};

const percentOf = (done, total) => (total ? Math.round((done / total) * 100) : 0);

function loadRoadmap(db, userId, roadmapId) {
  const roadmap = db.prepare("SELECT * FROM roadmaps WHERE id = ?").get(roadmapId);
  // Generated roadmaps are private to the student who created them.
  if (!roadmap || (roadmap.owner_user_id !== null && roadmap.owner_user_id !== userId)) return null;
  const stages = db.prepare("SELECT * FROM roadmap_stages WHERE roadmap_id = ? ORDER BY position").all(roadmapId);
  const skills = db.prepare(`SELECT k.* FROM roadmap_skills k JOIN roadmap_stages g ON g.id = k.stage_id
    WHERE g.roadmap_id = ? ORDER BY g.position, k.position`).all(roadmapId);
  const completed = new Map(db.prepare(`SELECT p.skill_id, p.completed_at FROM user_skill_progress p
    JOIN roadmap_skills k ON k.id = p.skill_id JOIN roadmap_stages g ON g.id = k.stage_id
    WHERE p.user_id = ? AND g.roadmap_id = ?`).all(userId, roadmapId).map((row) => [row.skill_id, row.completed_at]));
  return { roadmap, stages, skills, completed };
}

function earnedOnRoadmap(db, userId, { roadmap, stages, skills }) {
  const refs = [...skills.map((k) => REF.skill(k.id)), ...stages.map((g) => REF.stage(g.id)), REF.roadmap(roadmap.id)];
  const row = db.prepare(`SELECT COALESCE(SUM(xp), 0) AS xp, COALESCE(SUM(coins), 0) AS coins FROM xp_events
    WHERE user_id = ? AND source = 'activity' AND ref_id IN (${refs.map(() => "?").join(",")})`).get(userId, ...refs);
  return { xp: row.xp, coins: row.coins };
}

/** Builds the full roadmap view for one student. */
export function buildRoadmap(db, userId, roadmapId) {
  const data = loadRoadmap(db, userId, roadmapId);
  if (!data) return null;
  const { roadmap, stages, skills, completed } = data;
  const sequential = Boolean(roadmap.sequential);

  // 1) counts per stage (a stage with no required skills falls back to all of its skills)
  const counted = stages.map((stage) => {
    const own = skills.filter((skill) => skill.stage_id === stage.id);
    const gating = own.some((skill) => skill.required) ? own.filter((skill) => skill.required) : own;
    const doneCount = gating.filter((skill) => completed.has(skill.id)).length;
    return { stage, own, doneCount, requiredCount: gating.length, done: gating.length > 0 && doneCount === gating.length };
  });

  // 2) locks and the current stage
  const firstOpen = counted.findIndex((entry) => !entry.done);
  const shaped = counted.map((entry, index) => {
    const locked = sequential && counted.slice(0, index).some((previous) => !previous.done);
    const started = entry.own.some((skill) => completed.has(skill.id));
    const status = entry.done ? "done" : locked ? "locked" : index === firstOpen || started ? "current" : "upcoming";
    const previous = counted[index - 1];
    return {
      id: entry.stage.id, position: entry.stage.position, title: entry.stage.title,
      objectives: JSON.parse(entry.stage.objectives),
      status, locked,
      unlockHint: locked ? `Complete “${previous?.stage.title ?? "the previous stage"}” to unlock this stage.` : null,
      percent: percentOf(entry.doneCount, entry.requiredCount),
      doneCount: entry.doneCount, requiredCount: entry.requiredCount, totalCount: entry.own.length,
      xpBonus: entry.stage.xp_bonus, coinsBonus: entry.stage.coins_bonus,
      skills: entry.own.map((skill) => {
        const isDone = completed.has(skill.id);
        return {
          id: skill.id, name: skill.name, description: skill.description, icon: skill.icon, required: Boolean(skill.required),
          notes: skill.notes ?? null, quest: skill.quest ? JSON.parse(skill.quest) : null, challenge: skill.challenge ? JSON.parse(skill.challenge) : null,
          xp: skill.xp, coins: skill.coins, completed: isDone, completedAt: completed.get(skill.id) ?? null,
          state: isDone ? "done" : status === "current" ? "current" : "upcoming",
        };
      }),
    };
  });

  const gatingTotal = shaped.reduce((sum, stage) => sum + stage.requiredCount, 0);
  const gatingDone = shaped.reduce((sum, stage) => sum + stage.doneCount, 0);
  const current = shaped.find((stage) => stage.status === "current") ?? null;
  const earned = earnedOnRoadmap(db, userId, data);

  return {
    id: roadmap.id, title: roadmap.title, description: roadmap.description, icon: roadmap.icon, sequential,
    generated: roadmap.owner_user_id !== null, career: roadmap.career ?? null, level: roadmap.level ?? null,
    percent: percentOf(gatingDone, gatingTotal),
    stagesCompleted: shaped.filter((stage) => stage.status === "done").length, stageCount: shaped.length,
    skillsCompleted: skills.filter((skill) => completed.has(skill.id)).length, skillCount: skills.length,
    skillsInProgress: shaped.filter((stage) => stage.status === "current").reduce((sum, stage) => sum + stage.skills.filter((skill) => !skill.completed).length, 0),
    currentStageId: current?.id ?? null, currentStageTitle: current?.title ?? null,
    completed: shaped.length > 0 && shaped.every((stage) => stage.status === "done"),
    xpBonus: roadmap.xp_bonus, coinsBonus: roadmap.coins_bonus,
    xpEarned: earned.xp, coinsEarned: earned.coins,
    xpAvailable: skills.reduce((sum, skill) => sum + skill.xp, 0) + shaped.reduce((sum, stage) => sum + stage.xpBonus, 0) + roadmap.xp_bonus,
    stages: shaped,
  };
}

/** Roadmap picker data plus the student's active roadmap (most recently viewed, else the first one). */
export function listRoadmaps(db, userId) {
  const ids = db.prepare("SELECT id FROM roadmaps WHERE owner_user_id IS NULL OR owner_user_id = ? ORDER BY sort_order, created_at, id").all(userId).map((row) => row.id);
  const items = ids.map((id) => {
    const { stages, ...summary } = buildRoadmap(db, userId, id);
    return summary;
  });
  const lastViewed = db.prepare("SELECT roadmap_id FROM roadmap_enrollments WHERE user_id = ? ORDER BY last_viewed_at DESC, rowid DESC LIMIT 1").get(userId);
  return { items, activeId: lastViewed?.roadmap_id ?? ids[0] ?? null };
}

export function enroll(db, userId, roadmapId) {
  db.prepare(`INSERT INTO roadmap_enrollments (user_id, roadmap_id, last_viewed_at) VALUES (?, ?, ?)
    ON CONFLICT(user_id, roadmap_id) DO UPDATE SET last_viewed_at = excluded.last_viewed_at`).run(userId, roadmapId, Date.now());
}

/**
 * Marks a skill complete and pays the XP it, its stage and its roadmap are worth.
 * Everything happens in one transaction, and the unique ledger references make each payout happen once.
 */
export function completeSkill(db, userId, skillId) {
  const skill = db.prepare(`SELECT k.*, g.roadmap_id, g.title AS stage_title, r.owner_user_id FROM roadmap_skills k
    JOIN roadmap_stages g ON g.id = k.stage_id JOIN roadmaps r ON r.id = g.roadmap_id WHERE k.id = ?`).get(skillId);
  if (!skill || (skill.owner_user_id !== null && skill.owner_user_id !== userId)) throw new HttpError(404, "UNKNOWN_SKILL", "That skill doesn't exist.");

  const insertProgress = db.prepare("INSERT INTO user_skill_progress (user_id, skill_id, completed_at) VALUES (?, ?, ?) ON CONFLICT(user_id, skill_id) DO NOTHING");
  const insertEvent = db.prepare(`INSERT INTO xp_events (user_id, source, ref_id, label, xp, coins, created_at)
    VALUES (?, 'activity', ?, ?, ?, ?, ?) ON CONFLICT(user_id, source, ref_id) DO NOTHING`);

  const run = db.transaction(() => {
    const before = buildRoadmap(db, userId, skill.roadmap_id);
    const stageBefore = before.stages.find((stage) => stage.id === skill.stage_id);
    if (stageBefore.locked) throw new HttpError(409, "STAGE_LOCKED", stageBefore.unlockHint);

    const now = Date.now();
    if (insertProgress.run(userId, skillId, now).changes === 0) return { alreadyCompleted: true, awards: [] };

    const awards = [];
    const pay = (type, ref, label, xp, coins) => {
      if (insertEvent.run(userId, ref, label, xp, coins, now).changes === 1) awards.push({ type, label, xp, coins });
    };
    pay("skill", REF.skill(skillId), `Learned ${skill.name}`, skill.xp, skill.coins);

    const after = buildRoadmap(db, userId, skill.roadmap_id);
    const stageAfter = after.stages.find((stage) => stage.id === skill.stage_id);
    if (stageAfter.status === "done" && stageBefore.status !== "done") {
      pay("stage", REF.stage(stageAfter.id), `Completed stage: ${stageAfter.title}`, stageAfter.xpBonus, stageAfter.coinsBonus);
    }
    if (after.completed && !before.completed) {
      pay("roadmap", REF.roadmap(after.id), `Completed roadmap: ${after.title}`, after.xpBonus, after.coinsBonus);
    }
    enroll(db, userId, skill.roadmap_id);
    return { alreadyCompleted: false, awards };
  });

  const outcome = run();
  const roadmap = buildRoadmap(db, userId, skill.roadmap_id);
  return {
    ...outcome,
    skillId,
    xp: outcome.awards.reduce((sum, award) => sum + award.xp, 0),
    coins: outcome.awards.reduce((sum, award) => sum + award.coins, 0),
    stageCompleted: outcome.awards.some((award) => award.type === "stage"),
    roadmapCompleted: outcome.awards.some((award) => award.type === "roadmap"),
    roadmap,
  };
}
