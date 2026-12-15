/** Level maths and progress read-models. All XP rules come from the database, never from the client. */

const DAY = 86400000;
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function getSettings(db) {
  const rows = Object.fromEntries(db.prepare("SELECT key, value FROM settings").all().map((row) => [row.key, row.value]));
  return { xpPerLevel: Number(rows.xp_per_level) || 200, quizPassRatio: Number(rows.quiz_pass_ratio) || 0.6 };
}

export function getRanks(db) {
  return db.prepare("SELECT level, title, description FROM ranks ORDER BY level").all();
}

export function getTotals(db, userId) {
  const row = db.prepare("SELECT COALESCE(SUM(xp), 0) AS xp, COALESCE(SUM(coins), 0) AS coins FROM xp_events WHERE user_id = ?").get(userId);
  return { xp: row.xp, coins: row.coins };
}

export function levelInfo(db, xp) {
  const { xpPerLevel } = getSettings(db);
  const ranks = getRanks(db);
  const safeXp = Math.max(0, Math.floor(Number(xp) || 0));
  const level = Math.max(1, Math.floor(safeXp / xpPerLevel));
  // Level 1 covers the first two bands so the bar never jumps backwards at 1 x xpPerLevel.
  const start = level === 1 ? 0 : level * xpPerLevel;
  const end = (level + 1) * xpPerLevel;
  const into = safeXp - start;
  const span = end - start;
  const rank = [...ranks].reverse().find((item) => level >= item.level) || ranks[0];
  return {
    level, rank,
    progress: { start, end, into, span, remaining: Math.max(end - safeXp, 0), percent: Math.min(100, Math.round((into / span) * 100)) },
  };
}

/** Calendar day (YYYY-MM-DD) of a timestamp in the student's time zone. */
function dayKey(timestamp, offsetMin) {
  return new Date(timestamp + offsetMin * 60000).toISOString().slice(0, 10);
}

function parseOffset(value) {
  const offset = Number.parseInt(value, 10);
  return Number.isFinite(offset) && Math.abs(offset) <= 14 * 60 ? offset : 0;
}

export function getProgress(db, userId, tzOffset = 0) {
  const offset = parseOffset(tzOffset);
  const { xp, coins } = getTotals(db, userId);
  const now = Date.now();
  const events = db.prepare("SELECT source, ref_id, xp, created_at FROM xp_events WHERE user_id = ? AND xp > 0 AND source != 'seed'").all(userId);
  // Quests are the rows that point at the activities catalog; roadmap awards share the ledger but aren't quests.
  const questIds = new Set(db.prepare("SELECT id FROM activities").all().map((row) => row.id));

  const perDay = new Map();
  events.forEach((event) => {
    const key = dayKey(event.created_at, offset);
    perDay.set(key, (perDay.get(key) || 0) + event.xp);
  });

  const weekly = Array.from({ length: 7 }, (_, index) => {
    const stamp = now - (6 - index) * DAY;
    const date = dayKey(stamp, offset);
    return { date, day: WEEKDAYS[new Date(stamp + offset * 60000).getUTCDay()], xp: perDay.get(date) || 0 };
  });
  const weekDates = new Set(weekly.map((entry) => entry.date));

  // Streak: consecutive days with XP, ending today (or yesterday, so it survives until the day is over).
  let streak = 0;
  for (let step = perDay.has(dayKey(now, offset)) ? 0 : 1; perDay.has(dayKey(now - step * DAY, offset)); step += 1) streak += 1;

  const activityEvents = events.filter((event) => event.source === "activity" && questIds.has(event.ref_id));
  const recent = db.prepare(`
    SELECT e.id, e.label, e.xp, e.coins, e.source, e.created_at AS createdAt,
      CASE WHEN a.type IS NOT NULL THEN a.type WHEN e.ref_id LIKE 'roadmap-%' THEN 'roadmap' WHEN e.ref_id LIKE 'quiz:%' THEN 'quiz' END AS kind
    FROM xp_events e LEFT JOIN activities a ON e.source = 'activity' AND a.id = e.ref_id
    WHERE e.user_id = ? AND e.xp > 0 AND e.source != 'seed' ORDER BY e.created_at DESC, e.id DESC LIMIT 4`).all(userId);
  const completed = db.prepare("SELECT ref_id FROM xp_events WHERE user_id = ? AND source = 'activity' AND ref_id IN (SELECT id FROM activities)").all(userId).map((row) => row.ref_id);

  return {
    xp, coins, ...levelInfo(db, xp), ranks: getRanks(db),
    weekly, xpThisWeek: weekly.reduce((sum, entry) => sum + entry.xp, 0), streak,
    questsCompleted: completed.length,
    questsThisWeek: activityEvents.filter((event) => weekDates.has(dayKey(event.created_at, offset))).length,
    completedActivities: completed, recent,
  };
}
