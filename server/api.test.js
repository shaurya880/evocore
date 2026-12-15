import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { openDb } from "./db.js";
import { createApp } from "./app.js";

let server;
let base;
const db = openDb(":memory:");

before(async () => {
  process.env.ADMIN_KEY = "test-admin-key";
  await new Promise((resolve) => { server = createApp(db).listen(0, resolve); });
  base = `http://localhost:${server.address().port}/api`;
});
after(() => { server.closeAllConnections(); server.close(); });

async function call(path, { token, method = "GET", body, headers = {} } = {}) {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}), ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
}

async function login(email = `s${Math.random().toString(36).slice(2)}@college.edu`, extra = {}) {
  const { body } = await call("/auth/signup", { method: "POST", body: { name: "Test Student", password: "testpass123", email, ...extra } });
  return body.token;
}

describe("auth", () => {
  test("rejects requests without a token", async () => {
    assert.equal((await call("/xp/me")).status, 401);
    assert.equal((await call("/xp/me", { token: "nope" })).status, 401);
  });
  test("validates the email and blocks demo accounts", async () => {
    assert.equal((await call("/auth/signup", { method: "POST", body: { name: "A", email: "bad", password: "testpass123" } })).status, 400);
    assert.equal((await call("/auth/signup", { method: "POST", body: { name: "A", email: "demo-1@evocore.local", password: "testpass123" } })).status, 403);
    assert.equal((await call("/auth/login", { method: "POST", body: { email: "demo-1@evocore.local", password: "testpass123" } })).status, 403);
  });
});

describe("xp", () => {
  test("new students start at 0 XP, level 1", async () => {
    const token = await login();
    const { body } = await call("/xp/me", { token });
    assert.equal(body.xp, 0);
    assert.equal(body.coins, 0);
    assert.equal(body.level, 1);
    assert.equal(body.rank.title, "Explorer");
    assert.equal(body.weekly.length, 7);
    assert.deepEqual(body.completedActivities, []);
  });

  test("passing a quiz awards the server-side reward once", async () => {
    const token = await login();
    const first = await call("/xp/award", { token, method: "POST", body: { activityId: "js", answers: [1, 1, 0] } });
    assert.equal(first.status, 201);
    assert.equal(first.body.awarded, true);
    assert.deepEqual([first.body.xp, first.body.coins, first.body.score, first.body.total], [150, 35, 3, 3]);
    assert.equal(first.body.progress.xp, 150);
    assert.equal(first.body.progress.coins, 35);
    assert.equal(first.body.progress.xpThisWeek, 150);
    assert.equal(first.body.progress.streak, 1);
    assert.deepEqual(first.body.progress.completedActivities, ["js"]);

    const again = await call("/xp/award", { token, method: "POST", body: { activityId: "js", answers: [1, 1, 0] } });
    assert.equal(again.status, 409);
    assert.equal(again.body.error.code, "ALREADY_COMPLETED");
    assert.equal((await call("/xp/me", { token })).body.xp, 150);
  });

  test("client cannot choose the amount", async () => {
    const token = await login();
    const { body } = await call("/xp/award", { token, method: "POST", body: { activityId: "html", answers: [1, 2, 0], xp: 999999, coins: 999999 } });
    assert.equal(body.xp, 200);
    assert.equal(body.progress.xp, 200);
  });

  test("a failed quiz awards nothing and can be retried", async () => {
    const token = await login();
    const fail = await call("/xp/award", { token, method: "POST", body: { activityId: "js", answers: [0, 0, 1] } });
    assert.equal(fail.status, 200);
    assert.equal(fail.body.awarded, false);
    assert.equal(fail.body.passed, false);
    assert.equal(fail.body.progress.xp, 0);
    const pass = await call("/xp/award", { token, method: "POST", body: { activityId: "js", answers: [1, 1, 1] } }); // 2/3 = 67% pass
    assert.equal(pass.body.awarded, true);
  });

  test("validates answers and activity ids", async () => {
    const token = await login();
    assert.equal((await call("/xp/award", { token, method: "POST", body: { activityId: "js", answers: [1] } })).status, 400);
    assert.equal((await call("/xp/award", { token, method: "POST", body: { activityId: "js" } })).status, 400);
    assert.equal((await call("/xp/award", { token, method: "POST", body: { activityId: "nope" } })).status, 404);
  });

  test("coding activity needs a submission and pays once", async () => {
    const token = await login();
    assert.equal((await call("/xp/award", { token, method: "POST", body: { activityId: "code", code: "  " } })).status, 400);
    const ok = await call("/xp/award", { token, method: "POST", body: { activityId: "code", code: "function solve() {}" } });
    assert.deepEqual([ok.status, ok.body.xp, ok.body.coins], [201, 120, 30]);
    assert.equal((await call("/xp/award", { token, method: "POST", body: { activityId: "code", code: "x" } })).status, 409);
  });

  test("simultaneous duplicate requests award exactly once", async () => {
    const token = await login();
    const results = await Promise.all(Array.from({ length: 8 }, () => call("/xp/award", { token, method: "POST", body: { activityId: "video", answers: [1] } })));
    assert.equal(results.filter((r) => r.status === 201).length, 1);
    assert.equal(results.filter((r) => r.status === 409).length, 7);
    assert.equal((await call("/xp/me", { token })).body.xp, 80);
  });

  test("level maths comes from the database", async () => {
    const token = await login("level@college.edu");
    await call("/admin/xp/adjust", { method: "POST", headers: { "x-admin-key": "test-admin-key" }, body: { email: "level@college.edu", xp: 2450 } });
    const { body } = await call("/xp/me", { token });
    assert.equal(body.level, 12);
    assert.equal(body.rank.title, "Achiever");
    assert.deepEqual(body.progress, { start: 2400, end: 2600, into: 50, span: 200, remaining: 150, percent: 25 });
    const low = await call("/xp/me", { token: await login() });
    assert.equal(low.body.progress.percent, 0);
  });

  test("history lists the ledger newest first", async () => {
    const token = await login();
    await call("/xp/award", { token, method: "POST", body: { activityId: "video", answers: [1] } });
    await call("/xp/award", { token, method: "POST", body: { activityId: "code", code: "ok" } });
    const { body } = await call("/xp/history", { token });
    assert.deepEqual(body.items.map((i) => i.xp), [120, 80]);
  });

  test("activities expose rewards but never answer keys", async () => {
    const token = await login();
    const { body } = await call("/activities", { token });
    assert.equal(body.items.length, 5);
    assert.ok(body.items.every((item) => !("answer_key" in item) && !("answerKey" in item)));
    assert.deepEqual(body.items.find((i) => i.id === "js"), { id: "js", title: "Solve 3 JavaScript problems", type: "quiz", xp: 150, coins: 35, questionCount: 3, completed: false });
  });
});

describe("rewards", () => {
  async function richStudent() {
    const email = `rich${Math.random().toString(36).slice(2)}@college.edu`;
    const token = await login(email);
    await call("/admin/xp/adjust", { method: "POST", headers: { "x-admin-key": "test-admin-key" }, body: { email, coins: 400 } });
    return token;
  }

  test("redeeming spends coins and refuses overspending", async () => {
    const token = await richStudent();
    const ok = await call("/rewards/cafe/redeem", { token, method: "POST", body: { requestId: "req-00000001" } });
    assert.deepEqual([ok.status, ok.body.coins, ok.body.redeemedCount], [201, 250, 1]);
    const poor = await call("/rewards/earbuds/redeem", { token, method: "POST", body: { requestId: "req-00000002" } });
    assert.equal(poor.status, 409);
    assert.equal(poor.body.error.code, "INSUFFICIENT_COINS");
    assert.equal((await call("/rewards", { token })).body.coins, 250);
  });

  test("the same request id never charges twice", async () => {
    const token = await richStudent();
    const results = await Promise.all(Array.from({ length: 5 }, () => call("/rewards/cafe/redeem", { token, method: "POST", body: { requestId: "same-request-1" } })));
    assert.ok(results.every((r) => r.status === 200 || r.status === 201));
    assert.equal((await call("/rewards", { token })).body.coins, 250);
    // a new request id is a deliberate "redeem another"
    assert.equal((await call("/rewards/cafe/redeem", { token, method: "POST", body: { requestId: "another-req-2" } })).body.coins, 100);
  });

  test("validates reward and request id", async () => {
    const token = await richStudent();
    assert.equal((await call("/rewards/nope/redeem", { token, method: "POST", body: { requestId: "req-00000009" } })).status, 404);
    assert.equal((await call("/rewards/cafe/redeem", { token, method: "POST", body: {} })).status, 400);
  });
});

describe("leaderboard and admin", () => {
  test("includes the student's own rank, even outside the top rows", async () => {
    const token = await login("board@college.edu", { name: "Board Tester", university: "Chitkara University" });
    await call("/xp/award", { token, method: "POST", body: { activityId: "html", answers: [1, 2, 0] } });
    const students = await call("/leaderboard?scope=students&limit=2", { token });
    assert.equal(students.body.items.length, 3);
    const you = students.body.items.at(-1);
    assert.deepEqual({ name: you.name, xp: you.xp, isYou: you.isYou }, { name: "Board Tester", xp: 200, isYou: true });
    assert.ok(you.rank > 2, "ranked below the top 2 rows that were requested");
    const unis = await call("/leaderboard?scope=universities", { token });
    const mine = unis.body.items.find((row) => row.isYou);
    assert.equal(mine.name, "Chitkara University");
    assert.ok(mine.xp >= 1980000 + 200);
  });

  test("admin adjust is key protected and cannot go negative", async () => {
    await login("adj@college.edu");
    const noKey = await call("/admin/xp/adjust", { method: "POST", body: { email: "adj@college.edu", xp: 5 } });
    assert.equal(noKey.status, 401);
    const headers = { "x-admin-key": "test-admin-key" };
    const ok = await call("/admin/xp/adjust", { method: "POST", headers, body: { email: "adj@college.edu", xp: 50, reason: "Bonus" } });
    assert.equal(ok.body.xp, 50);
    const neg = await call("/admin/xp/adjust", { method: "POST", headers, body: { email: "adj@college.edu", xp: -100 } });
    assert.equal(neg.status, 409);
  });

  test("unknown endpoints and bad JSON return JSON errors", async () => {
    assert.equal((await call("/nothing")).body.error.code, "NOT_FOUND");
    const res = await fetch(`${base}/auth/signup`, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{oops" });
    assert.equal(res.status, 400);
  });
});
