import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { openDb } from "./db.js";
import { createApp } from "./app.js";

let server;
let base;
const db = openDb(":memory:");

before(async () => {
  await new Promise((resolve) => { server = createApp(db).listen(0, resolve); });
  base = `http://localhost:${server.address().port}/api`;
});
after(() => { server.closeAllConnections(); server.close(); });

async function call(path, { token, method = "GET", body } = {}) {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
}
const PASSWORD = "roadmap123";
const login = async (email = `r${Math.random().toString(36).slice(2)}@college.edu`) => {
  const signup = await call("/auth/signup", { method: "POST", body: { name: "Roadmap Tester", email, password: PASSWORD } });
  if (signup.status === 201) return signup.body.token;
  return (await call("/auth/login", { method: "POST", body: { email, password: PASSWORD } })).body.token; // already registered
};
const complete = (token, skillId) => call(`/roadmaps/skills/${skillId}/complete`, { token, method: "POST" });
const detail = async (token, id = "fullstack") => (await call(`/roadmaps/${id}`, { token })).body;

describe("roadmap reads", () => {
  test("requires a login", async () => {
    assert.equal((await call("/roadmaps")).status, 401);
    assert.equal((await call("/roadmaps/fullstack/enroll", { method: "POST" })).status, 401);
  });

  test("lists every roadmap at 0% with the first one active", async () => {
    const token = await login();
    const { body } = await call("/roadmaps", { token });
    assert.deepEqual(body.items.map((r) => r.id), ["fullstack", "ai-ml", "cyber"]);
    assert.ok(body.items.every((r) => r.percent === 0 && r.stagesCompleted === 0 && r.skillsCompleted === 0));
    assert.equal(body.activeId, "fullstack");
  });

  test("a fresh sequential roadmap has one current stage and the rest locked", async () => {
    const r = await detail(await login());
    assert.equal(r.stageCount, 5);
    assert.deepEqual(r.stages.map((s) => s.status), ["current", "locked", "locked", "locked", "locked"]);
    assert.equal(r.currentStageTitle, "Frontend Fundamentals");
    assert.equal(r.skillsInProgress, 3);
    assert.equal(r.percent, 0);
    assert.equal(r.stages[0].objectives.length, 3);
    assert.match(r.stages[1].unlockHint, /Frontend Fundamentals/);
    assert.deepEqual(r.stages[0].skills.map((s) => s.state), ["current", "current", "current"]);
    assert.deepEqual(r.stages[1].skills.map((s) => s.state), ["upcoming", "upcoming", "upcoming"]);
  });

  test("unknown roadmap / skill ids return 404", async () => {
    const token = await login();
    assert.equal((await call("/roadmaps/nope", { token })).status, 404);
    assert.equal((await call("/roadmaps/nope/enroll", { token, method: "POST" })).status, 404);
    assert.equal((await complete(token, "nope")).status, 404);
  });
});

describe("completing skills", () => {
  test("pays the skill XP once and updates every number from stored data", async () => {
    const token = await login();
    const first = await complete(token, "fullstack-html");
    assert.equal(first.status, 201);
    assert.deepEqual([first.body.xp, first.body.coins, first.body.stageCompleted], [25, 5, false]);
    assert.equal(first.body.roadmap.percent, 8); // 1 of 13 required skills
    assert.equal(first.body.roadmap.stages[0].percent, 33);
    assert.equal(first.body.roadmap.skillsInProgress, 2);
    assert.equal(first.body.progress.xp, 25);
    assert.equal(first.body.summary.items[0].percent, 8);

    const again = await complete(token, "fullstack-html");
    assert.equal(again.status, 200);
    assert.deepEqual([again.body.alreadyCompleted, again.body.xp, again.body.awards.length], [true, 0, 0]);
    assert.equal(again.body.progress.xp, 25);
    assert.equal(db.prepare("SELECT COUNT(*) n FROM user_skill_progress WHERE skill_id = 'fullstack-html'").get().n >= 1, true);
  });

  test("simultaneous duplicate requests create one record and one payout", async () => {
    const token = await login();
    const results = await Promise.all(Array.from({ length: 6 }, () => complete(token, "fullstack-css")));
    assert.equal(results.filter((r) => r.status === 201).length, 1);
    assert.equal(results.filter((r) => r.status === 200).length, 5);
    assert.equal((await call("/xp/me", { token })).body.xp, 25);
  });

  test("a locked stage can't be started", async () => {
    const token = await login();
    const res = await complete(token, "fullstack-react");
    assert.equal(res.status, 409);
    assert.equal(res.body.error.code, "STAGE_LOCKED");
    assert.equal((await detail(token)).skillsCompleted, 0);
  });

  test("finishing a stage completes it, pays the bonus and unlocks the next stage", async () => {
    const token = await login();
    await complete(token, "fullstack-html");
    await complete(token, "fullstack-css");
    const last = await complete(token, "fullstack-javascript");
    assert.equal(last.body.stageCompleted, true);
    assert.deepEqual(last.body.awards.map((a) => [a.type, a.xp]), [["skill", 25], ["stage", 100]]);
    const r = last.body.roadmap;
    assert.deepEqual(r.stages.map((s) => s.status), ["done", "current", "locked", "locked", "locked"]);
    assert.equal(r.stagesCompleted, 1);
    assert.equal(r.currentStageTitle, "React Development");
    assert.equal(r.percent, 23); // 3 of 13
    assert.equal(r.xpEarned, 175);
    assert.equal(last.body.progress.xp, 175);
    // the unlocked stage now accepts skills, and a completed stage stays readable
    assert.equal((await complete(token, "fullstack-react")).status, 201);
    assert.equal((await detail(token)).stages[0].skills.every((s) => s.completed), true);
  });

  test("optional skills pay XP but never gate a stage, and nothing is paid twice at the end", async () => {
    const token = await login();
    const required = ["html", "css", "javascript", "react", "tailwind-css", "redux", "node-js", "express", "mongodb", "git", "docker", "system-design", "testing"];
    let last;
    for (const slug of required) last = await complete(token, `fullstack-${slug}`);
    assert.equal(last.body.roadmapCompleted, true);
    assert.deepEqual(last.body.awards.map((a) => a.type), ["skill", "stage", "roadmap"]);
    assert.equal(last.body.roadmap.percent, 100);
    assert.equal(last.body.roadmap.currentStageId, null);
    assert.equal(last.body.roadmap.currentStageTitle, null);
    assert.equal(last.body.roadmap.skillsInProgress, 0);
    assert.equal(last.body.progress.xp, 13 * 25 + 5 * 100 + 300); // 1125
    const optional = await complete(token, "fullstack-aws"); // optional skill after the stage is already done
    assert.deepEqual(optional.body.awards.map((a) => [a.type, a.xp]), [["skill", 15]]);
    assert.equal(optional.body.roadmap.percent, 100);
    assert.equal(optional.body.progress.xp, 1140);
  });

  test("roadmap awards never count as quests", async () => {
    const token = await login();
    await complete(token, "fullstack-html");
    const me = (await call("/xp/me", { token })).body;
    assert.equal(me.questsCompleted, 0);
    assert.equal(me.questsThisWeek, 0);
    assert.deepEqual(me.completedActivities, []);
    assert.equal(me.recent[0].label, "Learned HTML");
    assert.equal(me.recent[0].kind, "roadmap");
    assert.equal(me.xpThisWeek, 25);
    // and a real quest still works alongside
    assert.equal((await call("/xp/award", { token, method: "POST", body: { activityId: "video", answers: [1] } })).status, 201);
    assert.equal((await call("/xp/me", { token })).body.questsCompleted, 1);
  });
});

describe("non-sequential roadmaps, active roadmap and persistence", () => {
  test("any stage can be started when the roadmap isn't sequential", async () => {
    const token = await login();
    assert.equal((await complete(token, "cyber-secure-coding")).status, 201); // stage 3 first
    const r = await detail(token, "cyber");
    assert.equal(r.sequential, false);
    assert.ok(r.stages.every((s) => !s.locked));
    assert.deepEqual(r.stages.map((s) => s.status), ["current", "upcoming", "current", "upcoming"]);
    assert.equal(r.skillsInProgress, 3 + 2);
  });

  test("the most recently used roadmap becomes the active one", async () => {
    const token = await login();
    assert.equal((await call("/roadmaps/cyber/enroll", { token, method: "POST" })).body.activeId, "cyber");
    await complete(token, "ai-ml-python");
    assert.equal((await call("/roadmaps", { token })).body.activeId, "ai-ml");
  });

  test("progress survives logging out and back in, and is private to each student", async () => {
    const email = `persist${Math.random().toString(36).slice(2)}@college.edu`;
    const first = await login(email);
    await complete(first, "fullstack-html");
    await complete(first, "fullstack-css");
    const again = await login(email); // a brand new session for the same student
    const r = await detail(again);
    assert.equal(r.skillsCompleted, 2);
    assert.equal(r.percent, 15);
    assert.equal((await detail(await login())).skillsCompleted, 0);
  });
});
