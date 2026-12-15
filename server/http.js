import { createHash, randomBytes } from "node:crypto";

export class HttpError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export const hashToken = (token) => createHash("sha256").update(token).digest("hex");
export const newToken = () => randomBytes(32).toString("hex");

/** Reads "Authorization: Bearer <token>" and attaches req.user. */
export function requireAuth(db) {
  const find = db.prepare(`SELECT u.id, u.email, u.name, u.university FROM sessions s JOIN users u ON u.id = s.user_id
    WHERE s.token_hash = ? AND u.is_demo = 0`);
  return (req, _res, next) => {
    const token = (req.get("authorization") || "").replace(/^Bearer\s+/i, "").trim();
    const user = token && find.get(hashToken(token));
    if (!user) throw new HttpError(401, "UNAUTHENTICATED", "Please log in again.");
    req.user = user;
    req.token = token;
    next();
  };
}

export const publicUser = (user) => ({ id: user.id, email: user.email, name: user.name, university: user.university });

export function notFound(_req, _res, next) {
  next(new HttpError(404, "NOT_FOUND", "That endpoint doesn't exist."));
}

// Express calls this for any thrown/rejected error (Express 5 forwards async errors automatically).
// eslint-disable-next-line no-unused-vars
export function errorHandler(error, _req, res, _next) {
  if (error instanceof HttpError) return res.status(error.status).json({ error: { code: error.code, message: error.message } });
  if (error.type === "entity.parse.failed" || error.type === "entity.too.large") {
    return res.status(400).json({ error: { code: "BAD_REQUEST", message: "The request body isn't valid JSON." } });
  }
  console.error(error);
  // SQLite could not be opened, is locked, read-only, full or corrupt: tell the client the database is the problem.
  if (typeof error.code === "string" && /^SQLITE_(BUSY|LOCKED|CANTOPEN|READONLY|FULL|IOERR|CORRUPT|NOTADB)/.test(error.code)) {
    return res.status(503).json({ error: { code: "DATABASE_UNAVAILABLE", message: "The database is unavailable right now. Try again in a moment." } });
  }
  return res.status(500).json({ error: { code: "SERVER_ERROR", message: "Something went wrong on the server." } });
}
