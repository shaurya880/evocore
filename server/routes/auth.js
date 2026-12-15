import { Router } from "express";
import { HttpError, hashToken, newToken, publicUser, requireAuth } from "../http.js";
import { hashPassword, passwordProblem, verifyPassword } from "../passwords.js";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const text = (value, max) => (typeof value === "string" ? value.trim().slice(0, max) : "");

function readEmail(body) {
  const raw = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!raw) throw new HttpError(400, "INVALID_EMAIL", "Enter your email address.");
  if (raw.length > 254 || !EMAIL.test(raw)) throw new HttpError(400, "INVALID_EMAIL", "Enter a valid email address.");
  return raw;
}

export default function authRoutes(db) {
  const router = Router();
  const findByEmail = db.prepare("SELECT * FROM users WHERE email = ?");
  const insertUser = db.prepare("INSERT INTO users (email, name, university, password_hash, password_updated_at, created_at) VALUES (?, ?, ?, ?, ?, ?)");
  // Only fills in a password for an account that has none yet, so a race can never overwrite a real one.
  const claimUser = db.prepare(`UPDATE users SET password_hash = ?, password_updated_at = ?, name = COALESCE(NULLIF(?, ''), name),
    university = COALESCE(NULLIF(?, ''), university) WHERE id = ? AND password_hash IS NULL`);
  const updateUser = db.prepare("UPDATE users SET name = COALESCE(NULLIF(?, ''), name), university = COALESCE(NULLIF(?, ''), university) WHERE id = ?");
  const insertSession = db.prepare("INSERT INTO sessions (token_hash, user_id, created_at) VALUES (?, ?, ?)");
  const deleteSession = db.prepare("DELETE FROM sessions WHERE token_hash = ?");

  const issueSession = (userId) => {
    const token = newToken();
    insertSession.run(hashToken(token), userId, Date.now());
    return token;
  };

  // POST /api/auth/signup  { name, email, password, university? }  ->  201 { token, user }
  router.post("/auth/signup", async (req, res) => {
    const name = text(req.body?.name, 101);
    if (!name) throw new HttpError(400, "INVALID_NAME", "Tell us your name first.");
    if (name.length > 100) throw new HttpError(400, "INVALID_NAME", "Name must be at most 100 characters.");
    const email = readEmail(req.body);
    const weak = passwordProblem(req.body?.password);
    if (weak) throw new HttpError(400, "WEAK_PASSWORD", weak);
    const university = text(req.body?.university, 120);

    const existing = findByEmail.get(email);
    if (existing?.is_demo) throw new HttpError(403, "RESERVED_ACCOUNT", "That email is reserved.");
    if (existing?.password_hash) throw new HttpError(409, "EMAIL_TAKEN", "An account with this email already exists. Log in instead.");

    const passwordHash = await hashPassword(req.body.password);
    const now = Date.now();
    let userId;
    if (existing) {
      // Account from before passwords existed: keep the same row (and all its progress), just set the password.
      const { changes } = claimUser.run(passwordHash, now, name, university, existing.id);
      if (changes === 0) throw new HttpError(409, "EMAIL_TAKEN", "An account with this email already exists. Log in instead.");
      userId = existing.id;
    } else {
      try {
        userId = Number(insertUser.run(email, name, university, passwordHash, now, now).lastInsertRowid);
      } catch (error) {
        if (error.code === "SQLITE_CONSTRAINT_UNIQUE") throw new HttpError(409, "EMAIL_TAKEN", "An account with this email already exists. Log in instead.");
        throw error;
      }
    }
    const user = findByEmail.get(email);
    res.status(201).json({ token: issueSession(userId), user: publicUser(user) });
  });

  // POST /api/auth/login  { email, password }  ->  200 { token, user }
  router.post("/auth/login", async (req, res) => {
    const email = readEmail(req.body);
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    if (!password) throw new HttpError(400, "PASSWORD_REQUIRED", "Enter your password.");

    const user = findByEmail.get(email);
    if (!user) throw new HttpError(404, "ACCOUNT_NOT_FOUND", "No account found for this email. Sign up first.");
    if (user.is_demo) throw new HttpError(403, "RESERVED_ACCOUNT", "That email is reserved.");
    if (!user.password_hash) {
      throw new HttpError(409, "PASSWORD_NOT_SET", "This account was created before passwords were added. Use Sign up with the same email to set a password; your progress is kept.");
    }
    if (!(await verifyPassword(password, user.password_hash))) throw new HttpError(401, "INCORRECT_PASSWORD", "Incorrect password. Try again.");

    res.json({ token: issueSession(user.id), user: publicUser(user) });
  });

  // POST /api/auth/logout  ->  204. Revokes the current session token on the server.
  router.post("/auth/logout", requireAuth(db), (req, res) => {
    deleteSession.run(hashToken(req.token));
    res.status(204).end();
  });

  router.get("/me", requireAuth(db), (req, res) => res.json({ user: publicUser(req.user) }));

  router.put("/me/profile", requireAuth(db), (req, res) => {
    const name = text(req.body?.name, 100);
    const university = text(req.body?.university, 120);
    updateUser.run(name, university, req.user.id);
    res.json({ user: publicUser(findByEmail.get(req.user.email)) });
  });

  return router;
}
