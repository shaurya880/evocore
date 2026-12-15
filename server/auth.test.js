import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Database from "better-sqlite3";
import { openDb } from "./db.js";
import { createApp } from "./app.js";

const tmp = mkdtempSync(join(tmpdir(), "evocore-auth-"));
const servers = [];
after(() => {
  for (const s of servers) { s.closeAllConnections(); s.close(); }
  rmSync(tmp, { recursive: true, force: true });
});

async function start(db) {
  const server = await new Promise((resolve) => { const s = createApp(db).listen(0, () => resolve(s)); });
  servers.push(server);
  const base = `http://localhost:${server.address().port}/api`;
  const call = async (path, { token, method = "GET", body } = {}) => {
    const res = await fetch(`${base}${path}`, {
      method,
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await res.text();
    return { status: res.status, body: text ? JSON.parse(text) : null };
  };
  return { server, call };
}
const stop = (server) => new Promise((resolve) => { server.closeAllConnections(); server.close(resolve); });

const unique = () => `u${Math.random().toString(36).slice(2)}@chitkara.edu.in`;
const signup = (call, body) => call("/auth/signup", { method: "POST", body });
const login = (call, body) => call("/auth/login", { method: "POST", body });

describe("signup", () => {
  let db;
  let call;
  before(async () => { db = openDb(":memory:"); ({ call } = await start(db)); });

  test("registers a new student, stores only a salted hash, and returns a working session", async () => {
    const email = unique();
    const res = await signup(call, { name: "Shaurya", email: email.toUpperCase(), password: "Evocore2026" });
    assert.equal(res.status, 201);
    assert.equal(res.body.user.email, email); // normalised to lower case
    assert.equal(res.body.user.name, "Shaurya");
    assert.equal(typeof res.body.token, "string");
    assert.equal("password" in res.body.user || "password_hash" in res.body.user, false);

    const row = db.prepare("SELECT * FROM users WHERE email = ?").get(email);
    assert.ok(row, "user row saved");
    assert.match(row.password_hash, /^scrypt\$\d+\$\d+\$\d+\$[A-Za-z0-9+/=]+\$[A-Za-z0-9+/=]+$/);
    assert.equal(row.password_hash.includes("Evocore2026"), false);

    const me = await call("/me", { token: res.body.token });
    assert.equal(me.status, 200);
    assert.equal(me.body.user.email, email);
    assert.equal((await call("/xp/me", { token: res.body.token })).status, 200);
  });

  test("two students with the same password get different hashes (salted)", async () => {
    const a = unique();
    const b = unique();
    await signup(call, { name: "A", email: a, password: "samepass123" });
    await signup(call, { name: "B", email: b, password: "samepass123" });
    const hash = (email) => db.prepare("SELECT password_hash FROM users WHERE email = ?").get(email).password_hash;
    assert.notEqual(hash(a), hash(b));
  });

  test("refuses a duplicate email, case-insensitively, without touching the original", async () => {
    const email = unique();
    assert.equal((await signup(call, { name: "First", email, password: "firstpass1" })).status, 201);
    const before = db.prepare("SELECT password_hash, name FROM users WHERE email = ?").get(email);
    const dup = await signup(call, { name: "Second", email: email.toUpperCase(), password: "otherpass2" });
    assert.equal(dup.status, 409);
    assert.equal(dup.body.error.code, "EMAIL_TAKEN");
    assert.match(dup.body.error.message, /already exists/);
    assert.deepEqual(db.prepare("SELECT password_hash, name FROM users WHERE email = ?").get(email), before);
    assert.equal(db.prepare("SELECT COUNT(*) n FROM users WHERE email = ?").get(email).n, 1);
  });

  test("validates name, email and password strength", async () => {
    const cases = [
      [{ name: "", email: unique(), password: "goodpass1" }, "INVALID_NAME"],
      [{ name: "   ", email: unique(), password: "goodpass1" }, "INVALID_NAME"],
      [{ name: "x".repeat(101), email: unique(), password: "goodpass1" }, "INVALID_NAME"],
      [{ name: "A", email: "not-an-email", password: "goodpass1" }, "INVALID_EMAIL"],
      [{ name: "A", email: "", password: "goodpass1" }, "INVALID_EMAIL"],
      [{ name: "A", email: `${"a".repeat(250)}@x.co`, password: "goodpass1" }, "INVALID_EMAIL"],
      [{ name: "A", email: unique(), password: "shaury" }, "WEAK_PASSWORD"],
      [{ name: "A", email: unique(), password: "abcdefgh" }, "WEAK_PASSWORD"],
      [{ name: "A", email: unique(), password: "12345678" }, "WEAK_PASSWORD"],
      [{ name: "A", email: unique() }, "WEAK_PASSWORD"],
      [{ name: "A", email: unique(), password: 12345678 }, "WEAK_PASSWORD"],
      [{ name: "A", email: unique(), password: `a1${"x".repeat(127)}` }, "WEAK_PASSWORD"],
    ];
    for (const [body, code] of cases) {
      const res = await signup(call, body);
      assert.equal(res.status, 400, JSON.stringify(body).slice(0, 80));
      assert.equal(res.body.error.code, code);
      assert.ok(res.body.error.message.length > 0);
    }
  });

  test("rejects malformed JSON with 400", async () => {
    const res = await fetch(`http://localhost:${servers[0].address().port}/api/auth/signup`, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{oops" });
    assert.equal(res.status, 400);
  });

  test("the old email-only /session shortcut no longer exists", async () => {
    const res = await call("/session", { method: "POST", body: { email: unique() } });
    assert.equal(res.status, 404);
  });
});

describe("login and logout", () => {
  let call;
  const email = unique();
  const password = "Correct-horse9";
  before(async () => {
    ({ call } = await start(openDb(":memory:")));
    assert.equal((await signup(call, { name: "Login Tester", email, password })).status, 201);
  });

  test("logs in with the right password (email is case-insensitive)", async () => {
    const res = await login(call, { email: `  ${email.toUpperCase()} `, password });
    assert.equal(res.status, 200);
    assert.equal(res.body.user.email, email);
    assert.equal(res.body.user.name, "Login Tester");
    assert.equal((await call("/xp/me", { token: res.body.token })).status, 200);
  });

  test("rejects a wrong password with 401 and issues no token", async () => {
    const res = await login(call, { email, password: "Wrong-horse9" });
    assert.equal(res.status, 401);
    assert.equal(res.body.error.code, "INCORRECT_PASSWORD");
    assert.equal(res.body.token, undefined);
  });

  test("reports an unknown account, a missing password and an invalid email", async () => {
    const missing = await login(call, { email: unique(), password });
    assert.equal(missing.status, 404);
    assert.equal(missing.body.error.code, "ACCOUNT_NOT_FOUND");
    const empty = await login(call, { email, password: "" });
    assert.equal(empty.status, 400);
    assert.equal(empty.body.error.code, "PASSWORD_REQUIRED");
    const bad = await login(call, { email: "nope", password });
    assert.equal(bad.status, 400);
    assert.equal(bad.body.error.code, "INVALID_EMAIL");
  });

  test("logout revokes only that session", async () => {
    const a = (await login(call, { email, password })).body.token;
    const b = (await login(call, { email, password })).body.token;
    assert.equal((await call("/auth/logout", { method: "POST", token: a })).status, 204);
    assert.equal((await call("/xp/me", { token: a })).status, 401);
    assert.equal((await call("/xp/me", { token: b })).status, 200);
    assert.equal((await call("/auth/logout", { method: "POST" })).status, 401);
  });
});

describe("existing accounts and persistence", () => {
  // A database file shaped like the previous version of the app: users had no password column.
  const legacyPath = join(tmp, "legacy.db");
  const legacyEmail = "shaurya3332.beai25@chitkara.edu.in";

  before(() => {
    const old = new Database(legacyPath);
    old.exec(`
      CREATE TABLE users (id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT NOT NULL UNIQUE COLLATE NOCASE, name TEXT NOT NULL DEFAULT '',
        university TEXT NOT NULL DEFAULT '', is_demo INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL);
      CREATE TABLE sessions (token_hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, created_at INTEGER NOT NULL);
      CREATE TABLE xp_events (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        source TEXT NOT NULL CHECK (source IN ('activity', 'redeem', 'adjustment', 'seed')), ref_id TEXT NOT NULL, label TEXT NOT NULL,
        xp INTEGER NOT NULL DEFAULT 0, coins INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL, UNIQUE (user_id, source, ref_id));
    `);
    const now = Date.now();
    old.prepare("INSERT INTO users (id, email, name, university, created_at) VALUES (7, ?, 'Shaurya', 'Chitkara University', ?)").run(legacyEmail, now - 5 * 864e5);
    // Two days in a row of earned XP -> a 2-day streak and a balance that must survive the migration.
    old.prepare("INSERT INTO xp_events (user_id, source, ref_id, label, xp, coins, created_at) VALUES (7, 'activity', 'js', 'JS quiz', 150, 35, ?)").run(now - 864e5);
    old.prepare("INSERT INTO xp_events (user_id, source, ref_id, label, xp, coins, created_at) VALUES (7, 'activity', 'code', 'Coding question', 120, 30, ?)").run(now);
    old.close();
  });

  test("migration adds password columns without deleting or changing existing users", () => {
    const db = openDb(legacyPath);
    const columns = db.prepare("PRAGMA table_info(users)").all().map((c) => c.name);
    assert.ok(columns.includes("password_hash"));
    const row = db.prepare("SELECT id, name, university, password_hash FROM users WHERE email = ?").get(legacyEmail);
    assert.deepEqual(row, { id: 7, name: "Shaurya", university: "Chitkara University", password_hash: null });
    assert.equal(db.prepare("SELECT SUM(xp) xp FROM xp_events WHERE user_id = 7").get().xp, 270);
    // Simulate earlier roadmap progress for this student too.
    const skill = db.prepare("SELECT id FROM roadmap_skills ORDER BY rowid LIMIT 1").get().id;
    db.prepare("INSERT INTO user_skill_progress (user_id, skill_id, completed_at) VALUES (7, ?, ?)").run(skill, Date.now());
    openDb(legacyPath).close(); // running the migration twice is harmless
    db.close();
  });

  test("a pre-password account must claim via signup, which keeps its XP, coins, streak and roadmap progress", async () => {
    const db = openDb(legacyPath);
    const { server, call } = await start(db);

    const blocked = await login(call, { email: legacyEmail, password: "Anything123" });
    assert.equal(blocked.status, 409);
    assert.equal(blocked.body.error.code, "PASSWORD_NOT_SET");

    const claimed = await signup(call, { name: "Shaurya", email: legacyEmail, password: "Shaurya2026" });
    assert.equal(claimed.status, 201);
    assert.equal(claimed.body.user.id, 7, "same account, not a new one");
    const progress = (await call("/xp/me?tzOffset=0", { token: claimed.body.token })).body;
    assert.equal(progress.xp, 270);
    assert.equal(progress.coins, 65);
    assert.equal(progress.streak, 2);
    assert.deepEqual([...progress.completedActivities].sort(), ["code", "js"]);
    assert.equal(db.prepare("SELECT COUNT(*) n FROM user_skill_progress WHERE user_id = 7").get().n, 1);

    // Once claimed, nobody can claim it again.
    const again = await signup(call, { name: "Intruder", email: legacyEmail, password: "Intruder123" });
    assert.equal(again.status, 409);
    assert.equal(again.body.error.code, "EMAIL_TAKEN");
    await stop(server);
    db.close();
  });

  test("accounts, hashes and progress survive a backend restart", async () => {
    const path = join(tmp, "restart.db");
    const email = unique();
    let db = openDb(path);
    let { server, call } = await start(db);
    const token = (await signup(call, { name: "Restart", email, password: "Restart2026" })).body.token;
    assert.equal((await call("/xp/award?tzOffset=0", { method: "POST", token, body: { activityId: "js", answers: [1, 1, 0] } })).status, 201);
    await stop(server);
    db.close();

    db = openDb(path);
    ({ server, call } = await start(db));
    assert.equal((await call("/xp/me", { token })).status, 200, "an existing session still works after restart");
    assert.equal((await login(call, { email, password: "wrong-pass1" })).status, 401);
    const back = await login(call, { email, password: "Restart2026" });
    assert.equal(back.status, 200);
    const progress = (await call("/xp/me?tzOffset=0", { token: back.body.token })).body;
    assert.equal(progress.xp, 150);
    assert.deepEqual(progress.completedActivities, ["js"]);
    await stop(server);
    db.close();
  });
});
