import { Router } from "express";
import { randomUUID, timingSafeEqual } from "node:crypto";
import { HttpError } from "../http.js";
import { getProgress, getTotals } from "../services/progress.js";

function sameKey(given = "", expected = "") {
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Manual XP / coin corrections. Disabled unless ADMIN_KEY is set in the server environment. */
export default function adminRoutes(db) {
  const router = Router();
  const findUser = db.prepare("SELECT id FROM users WHERE email = ? AND is_demo = 0");
  const insert = db.prepare(`INSERT INTO xp_events (user_id, source, ref_id, label, xp, coins, created_at)
    VALUES (?, 'adjustment', ?, ?, ?, ?, ?)`);

  router.post("/admin/xp/adjust", (req, res) => {
    const adminKey = process.env.ADMIN_KEY;
    if (!adminKey) throw new HttpError(404, "NOT_FOUND", "That endpoint doesn't exist.");
    if (!sameKey(req.get("x-admin-key") || "", adminKey)) throw new HttpError(401, "UNAUTHORIZED", "Invalid admin key.");

    const { email, xp = 0, coins = 0, reason } = req.body ?? {};
    const user = typeof email === "string" ? findUser.get(email.trim().toLowerCase()) : null;
    if (!user) throw new HttpError(404, "UNKNOWN_USER", "No student with that email.");
    if (!Number.isInteger(xp) || !Number.isInteger(coins) || (!xp && !coins)) throw new HttpError(400, "INVALID_AMOUNT", "xp and coins must be whole numbers, and not both zero.");

    const totals = getTotals(db, user.id);
    if (totals.xp + xp < 0 || totals.coins + coins < 0) throw new HttpError(409, "NEGATIVE_BALANCE", "That would take XP or coins below zero.");
    insert.run(user.id, randomUUID(), typeof reason === "string" && reason.trim() ? reason.trim().slice(0, 120) : "Manual adjustment", xp, coins, Date.now());
    res.status(201).json(getProgress(db, user.id, req.query.tzOffset));
  });

  return router;
}
