import { Router } from "express";
import { HttpError, requireAuth } from "../http.js";
import { getProgress, getSettings } from "../services/progress.js";

const MAX_CODE_LENGTH = 20000;

export default function xpRoutes(db) {
  const router = Router();
  const auth = requireAuth(db);

  const findActivity = db.prepare("SELECT * FROM activities WHERE id = ?");
  const insertAward = db.prepare(`INSERT INTO xp_events (user_id, source, ref_id, label, xp, coins, created_at)
    VALUES (?, 'activity', ?, ?, ?, ?, ?) ON CONFLICT(user_id, source, ref_id) DO NOTHING`);

  // Retrieve the student's XP, level, rank, weekly activity, streak and recent awards.
  router.get("/xp/me", auth, (req, res) => res.json(getProgress(db, req.user.id, req.query.tzOffset)));

  // Full ledger of XP and coin changes, newest first.
  router.get("/xp/history", auth, (req, res) => {
    const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 25, 1), 100);
    const items = db.prepare(`SELECT id, source, label, xp, coins, created_at AS createdAt FROM xp_events
      WHERE user_id = ? AND source != 'seed' ORDER BY created_at DESC, id DESC LIMIT ?`).all(req.user.id, limit);
    res.json({ items });
  });

  // Activity catalog with rewards decided by the server (never the client) and the student's completion state.
  router.get("/activities", auth, (req, res) => {
    const done = new Set(db.prepare("SELECT ref_id FROM xp_events WHERE user_id = ? AND source = 'activity'").all(req.user.id).map((row) => row.ref_id));
    const items = db.prepare("SELECT id, title, type, xp, coins, answer_key FROM activities ORDER BY rowid").all().map(({ answer_key: key, ...item }) => ({
      ...item, questionCount: key ? JSON.parse(key).length : 0, completed: done.has(item.id),
    }));
    res.json({ items });
  });

  // Award XP for finishing an activity. The server grades quizzes, picks the amounts and refuses repeats.
  router.post("/xp/award", auth, (req, res) => {
    const { activityId, answers, code } = req.body ?? {};
    const activity = typeof activityId === "string" ? findActivity.get(activityId) : null;
    if (!activity) throw new HttpError(404, "UNKNOWN_ACTIVITY", "That activity doesn't exist.");

    const alreadyDone = db.prepare("SELECT 1 FROM xp_events WHERE user_id = ? AND source = 'activity' AND ref_id = ?").get(req.user.id, activity.id);
    if (alreadyDone) throw new HttpError(409, "ALREADY_COMPLETED", "You've already earned XP for this activity.");

    let result = { score: null, total: null };
    if (activity.type === "quiz") {
      const key = JSON.parse(activity.answer_key);
      if (!Array.isArray(answers) || answers.length !== key.length || !answers.every((value) => Number.isInteger(value) && value >= 0 && value < 20)) {
        throw new HttpError(400, "INVALID_ANSWERS", `Send one answer for each of the ${key.length} questions.`);
      }
      const score = answers.filter((value, index) => value === key[index]).length;
      const passed = score >= Math.ceil(key.length * getSettings(db).quizPassRatio);
      result = { score, total: key.length, passed };
      if (!passed) return res.json({ awarded: false, ...result, xp: 0, coins: 0, progress: getProgress(db, req.user.id, req.query.tzOffset) });
    } else {
      // The coding judge is still simulated (see CodingModal): require a non-empty submission.
      if (typeof code !== "string" || !code.trim() || code.length > MAX_CODE_LENGTH) {
        throw new HttpError(400, "INVALID_SUBMISSION", "Write a solution before submitting.");
      }
      result = { score: null, total: null, passed: true };
    }

    // UNIQUE(user_id, source, ref_id) makes this race-safe: a concurrent duplicate inserts nothing.
    const inserted = insertAward.run(req.user.id, activity.id, activity.title, activity.xp, activity.coins, Date.now());
    if (inserted.changes === 0) throw new HttpError(409, "ALREADY_COMPLETED", "You've already earned XP for this activity.");

    res.status(201).json({ awarded: true, ...result, xp: activity.xp, coins: activity.coins, progress: getProgress(db, req.user.id, req.query.tzOffset) });
  });

  // Student and university rankings built from stored XP. Real students are ranked alongside demo ones.
  router.get("/leaderboard", auth, (req, res) => {
    const scope = req.query.scope === "universities" ? "universities" : "students";
    const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 10, 1), 50);
    const me = req.user;

    let rows;
    if (scope === "students") {
      rows = db.prepare(`SELECT u.id, u.name, COALESCE(SUM(e.xp), 0) AS xp FROM users u LEFT JOIN xp_events e ON e.user_id = u.id
        GROUP BY u.id ORDER BY xp DESC, u.id ASC`).all().map((row) => ({ name: row.name || "Student", xp: row.xp, isYou: row.id === me.id }));
    } else {
      const totals = new Map(db.prepare("SELECT name, xp FROM university_seed").all().map((row) => [row.name, row.xp]));
      db.prepare(`SELECT u.university AS name, COALESCE(SUM(e.xp), 0) AS xp FROM users u LEFT JOIN xp_events e ON e.user_id = u.id
        WHERE u.university != '' AND u.is_demo = 0 GROUP BY u.university`).all().forEach((row) => totals.set(row.name, (totals.get(row.name) || 0) + row.xp));
      rows = [...totals].map(([name, xp]) => ({ name, xp, isYou: name.toLowerCase() === me.university.toLowerCase() })).sort((a, b) => b.xp - a.xp || a.name.localeCompare(b.name));
    }

    const ranked = rows.map((row, index) => ({ rank: index + 1, ...row }));
    const items = ranked.slice(0, limit);
    const you = ranked.find((row) => row.isYou);
    if (you && !items.includes(you)) items.push(you); // always show the student their own position
    res.json({ scope, items });
  });

  return router;
}
