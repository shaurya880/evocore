import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { openDb } from "./db.js";
import { createApp } from "./app.js";
import { normaliseQuiz, parseQuizCommand } from "./services/quizzes.js";

const KEY = "test-secret-key-123";
let upstream, upstreamUrl, calls = [], mode = "ok";
const servers = [];

// Four options, the right one first, so shuffling is the only thing that can move it.
const q = (n, extra = {}) => ({ question: `Question ${n}?`, options: [`right ${n}`, `wrong a ${n}`, `wrong b ${n}`, `wrong c ${n}`], correctIndex: 0, explanation: `Because ${n}.`, ...extra });
const modelQuiz = (n = 5) => ({ title: "Java OOP Quiz", topic: "Java inheritance", difficulty: "intermediate", questions: Array.from({ length: n }, (_, i) => q(i + 1)) });
const respond = (res, payload) => { res.writeHead(200, { "Content-Type": "application/json" }); res.end(JSON.stringify({ candidates: [{ content: { parts: [{ text: payload }] } }] })); };

before(async () => {
  upstream = http.createServer((req, res) => {
    let raw = "";
    req.on("data", (c) => (raw += c));
    req.on("end", () => {
      const body = JSON.parse(raw);
      calls.push({ url: req.url, key: req.headers["x-goog-api-key"], body });
      if (mode === "forbidden") { res.writeHead(403, { "Content-Type": "application/json" }); return res.end(JSON.stringify({ error: { message: `key ${KEY} invalid` } })); }
      if (mode === "garbage") return respond(res, "not json");
      const asked = Number(body.contents[0].parts[0].text.match(/exactly (\d+) questions/)?.[1] ?? 5);
      respond(res, JSON.stringify(modelQuiz(asked)));
    });
  });
  await new Promise((r) => upstream.listen(0, r));
  upstreamUrl = `http://localhost:${upstream.address().port}/v1beta`;
});
after(() => { for (const s of [...servers, upstream]) { s.closeAllConnections?.(); s.close(); } });

async function start(gemini = {}) {
  const db = openDb(":memory:");
  const s = await new Promise((resolve) => { const server = createApp(db, { gemini: { apiKey: KEY, model: "test-model", baseUrl: upstreamUrl, ...gemini } }).listen(0, () => resolve(server)); });
  servers.push(s);
  return { db, base: `http://localhost:${s.address().port}/api` };
}
async function call(base, path, { token, method = "GET", body } = {}) {
  const res = await fetch(`${base}${path}`, { method, headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
  return { status: res.status, body: await res.json(), headers: res.headers };
}
const signup = async (base, email) => (await call(base, "/auth/signup", { method: "POST", body: { email, name: "Quiz Tester", password: "quiztest123" } })).body.token;
const generate = (base, token, body = { topic: "Java inheritance", count: 5, difficulty: "intermediate" }) => call(base, "/quizzes/generate", { token, method: "POST", body });
const submit = (base, token, id, answers, attemptKey = `key-${Math.random().toString(36).slice(2, 12)}`) => call(base, `/quizzes/${id}/submit`, { token, method: "POST", body: { attemptKey, answers } });
/** Answers that are all correct, read from the review the server only reveals after submission. */
async function correctAnswers(base, token, id) {
  const first = await submit(base, token, id, [null, null, null, null, null]);
  return first.body.review.map((item) => item.correctIndex);
}

describe("quiz command parsing", () => {
  const cases = [
    ["Make a quiz of 10 questions on Java inheritance.", { topic: "Java inheritance", count: 10, difficulty: "intermediate" }],
    ["Create 15 beginner SQL questions.", { topic: "SQL", count: 15, difficulty: "beginner" }],
    ["Generate an advanced Python quiz.", { topic: "Python", count: 10, difficulty: "advanced" }],
    ["Make a quiz on React hooks.", { topic: "React hooks", count: 10, difficulty: "intermediate" }],
    ["Evo, please create a 5-question quiz about CSS grid", { topic: "CSS grid", count: 5, difficulty: "intermediate" }],
    ["can you generate 8 hard questions on data structures?", { topic: "data structures", count: 8, difficulty: "advanced" }],
  ];
  for (const [message, expected] of cases) test(`understands "${message}"`, () => assert.deepEqual(parseQuizCommand(message), expected));

  test("leaves ordinary chat alone", () => {
    for (const message of ["Explain let vs const in JavaScript", "Quiz me on HTML & CSS", "How do I create a quiz question in Python?", "Make me a 3-day study plan", "What is a quiz?", ""]) {
      assert.equal(parseQuizCommand(message), null, message);
    }
  });
  test("asks for a topic when none is given", () => assert.deepEqual(parseQuizCommand("Make a quiz"), { needsTopic: true }));
  test("clamps the question count", () => assert.equal(parseQuizCommand("Make a 500 question quiz on Go").count, 20));
});

describe("quiz validation", () => {
  const request = { topic: "Java", count: 5, difficulty: "beginner" };
  test("drops malformed questions and shuffles options while keeping the right answer", () => {
    const raw = { title: "T", questions: [q(1), q(2, { correctIndex: 4 }), q(3, { options: ["a", "a", "b", "c"] }), q(4, { explanation: "" }), q(5, { options: ["a", "b", "c"] }), q(1), q(6), q(7), q(8)] };
    const quiz = normaliseQuiz(raw, request, () => 0.3);
    assert.equal(quiz.questions.length, 4); // 1, 6, 7, 8
    for (const item of quiz.questions) assert.match(item.options[item.correctIndex], /^right/);
  });
  test("rejects a quiz with too few valid questions", () => assert.equal(normaliseQuiz({ questions: [q(1), q(2, { correctIndex: -1 })] }, request), null));
});

describe("AI Quiz Hub", () => {
  test("requires a login and valid input", async () => {
    const { base } = await start();
    assert.equal((await generate(base, null)).status, 401);
    const token = await signup(base, "v@college.edu");
    assert.equal((await generate(base, token, { topic: "x", count: 5 })).status, 400);
    assert.equal((await generate(base, token, { topic: "Java", count: 99 })).status, 400);
    assert.equal((await generate(base, token, { topic: "Java", count: 5, difficulty: "godlike" })).status, 400);
  });

  test("generates a quiz with the server-side key and keeps answers off the wire", async () => {
    const { base } = await start();
    const token = await signup(base, "g@college.edu");
    calls = [];
    const res = await generate(base, token);
    assert.equal(res.status, 201);
    assert.equal(calls[0].key, KEY);
    assert.match(calls[0].url, /models\/test-model:generateContent/);
    assert.equal(res.body.quiz.questionCount, 5);
    assert.equal(res.body.quiz.source, "hub");
    assert.equal(res.body.quiz.xpPotential, 50);

    const taking = (await call(base, `/quizzes/${res.body.quiz.id}`, { token })).body;
    assert.equal(taking.questions.length, 5);
    assert.deepEqual(Object.keys(taking.questions[0]).sort(), ["options", "question"]);
    assert.ok(!JSON.stringify(taking).includes("Because"), "explanations stay on the server");
    const list = (await call(base, "/quizzes", { token })).body;
    assert.equal(list.items.length, 1);
    assert.equal(list.summary.total, 1);
  });

  test("grades on the server, pays XP once, and shows explanations for wrong answers", async () => {
    const { base } = await start();
    const token = await signup(base, "s@college.edu");
    const { quiz } = (await generate(base, token)).body;
    const before = (await call(base, "/xp/me", { token })).body;

    const fail = await submit(base, token, quiz.id, [null, null, null, null, null]);
    assert.equal(fail.status, 201);
    assert.equal(fail.body.score, 0);
    assert.equal(fail.body.passed, false);
    assert.equal(fail.body.xp, 0);
    assert.equal(fail.body.incorrect, 5);
    assert.match(fail.body.review[0].explanation, /Because/);
    const correct = fail.body.review.map((item) => item.correctIndex);

    const win = await submit(base, token, quiz.id, correct);
    assert.equal(win.body.score, 5);
    assert.equal(win.body.passed, true);
    assert.equal(win.body.xp, 50);
    assert.equal(win.body.coins, 10);
    assert.equal(win.body.rewardStatus, "awarded");
    assert.equal(win.body.progress.xp, before.xp + 50);
    assert.equal(win.body.progress.coins, before.coins + 10);

    const again = await submit(base, token, quiz.id, correct);
    assert.equal(again.body.rewardStatus, "already_rewarded");
    assert.equal(again.body.xp, 0);
    assert.equal((await call(base, "/xp/me", { token })).body.xp, before.xp + 50);

    const item = (await call(base, "/quizzes", { token })).body.items[0];
    assert.equal(item.completed, true);
    assert.equal(item.attempts, 3);
    assert.equal(item.bestPercent, 100);
    assert.equal(item.xpEarned, 50);
    assert.equal((await call(base, `/quizzes/${quiz.id}/review`, { token })).body.score, 5);
  });

  test("re-sending the same attempt returns the saved result and never pays twice", async () => {
    const { base, db } = await start();
    const token = await signup(base, "d@college.edu");
    const { quiz } = (await generate(base, token)).body;
    const correct = await correctAnswers(base, token, quiz.id);
    const results = await Promise.all(["same-attempt-1", "same-attempt-1", "same-attempt-1"].map((key) => submit(base, token, quiz.id, correct, key)));
    assert.ok(results.every((result) => result.status === 200 || result.status === 201));
    assert.equal(results.filter((result) => !result.body.duplicate).length, 1, "only one request is graded");
    assert.ok(results.every((result) => result.body.xp === 100 || result.body.xp === 50), "repeats show the same saved result");
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM xp_events WHERE ref_id = ?").get(`quiz:${quiz.id}`).n, 1);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM quiz_attempts WHERE attempt_key = 'same-attempt-1'").get().n, 1);
  });

  test("validates submissions and keeps quizzes private", async () => {
    const { base } = await start();
    const token = await signup(base, "p@college.edu");
    const other = await signup(base, "o@college.edu");
    const { quiz } = (await generate(base, token)).body;
    assert.equal((await submit(base, token, quiz.id, [0, 1])).status, 400);
    assert.equal((await submit(base, token, quiz.id, [0, 1, 2, 3, 9])).status, 400);
    assert.equal((await call(base, `/quizzes/${quiz.id}/submit`, { token, method: "POST", body: { answers: [0, 0, 0, 0, 0] } })).status, 400);
    assert.equal((await call(base, `/quizzes/${quiz.id}`, { token: other })).status, 404);
    assert.equal((await submit(base, other, quiz.id, [0, 0, 0, 0, 0])).status, 404);
    assert.equal((await call(base, "/quizzes", { token: other })).body.items.length, 0);
  });

  test("a daily cap stops reward farming but still grades the quiz", async () => {
    const { base } = await start({ dailyQuizRewards: 1, quizPerMinute: 10 });
    const token = await signup(base, "c@college.edu");
    const a = (await generate(base, token)).body.quiz;
    const b = (await generate(base, token)).body.quiz;
    assert.equal((await submit(base, token, a.id, await correctAnswers(base, token, a.id))).body.rewardStatus, "awarded");
    const capped = await submit(base, token, b.id, await correctAnswers(base, token, b.id));
    assert.equal(capped.body.rewardStatus, "daily_limit");
    assert.equal(capped.body.xp, 0);
    assert.equal(capped.body.passed, true);
  });

  test("Evo commands create a saved quiz, and ordinary chat passes through untouched", async () => {
    const { base } = await start();
    const token = await signup(base, "e@college.edu");
    calls = [];
    const plain = await call(base, "/quizzes/command", { token, method: "POST", body: { message: "Explain let vs const" } });
    assert.deepEqual(plain.body, { matched: false });
    assert.equal(calls.length, 0);

    const noTopic = await call(base, "/quizzes/command", { token, method: "POST", body: { message: "Make a quiz" } });
    assert.equal(noTopic.body.matched, true);
    assert.equal(noTopic.body.quiz, null);

    const made = await call(base, "/quizzes/command", { token, method: "POST", body: { message: "Make a quiz of 10 questions on Java inheritance." } });
    assert.equal(made.status, 201);
    assert.equal(made.body.matched, true);
    assert.equal(made.body.quiz.source, "chat");
    assert.equal(made.body.quiz.questionCount, 10);
    assert.match(made.body.message, /Quiz Hub/);
    assert.match(calls[0].body.contents[0].parts[0].text, /exactly 10 questions on the topic: "Java inheritance"/);
    assert.equal((await call(base, "/quizzes", { token })).body.items[0].id, made.body.quiz.id);
  });

  test("reports an unavailable generator without leaking the key, and saves nothing for unusable output", async () => {
    const { base, db } = await start();
    const token = await signup(base, "u@college.edu");
    mode = "forbidden";
    try {
      const res = await generate(base, token);
      assert.equal(res.status, 503);
      assert.ok(!JSON.stringify(res.body).includes(KEY));
      mode = "garbage";
      assert.equal((await generate(base, token)).status, 502);
    } finally { mode = "ok"; }
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM quizzes").get().n, 0);
    const noKey = await start({ apiKey: "" });
    assert.equal((await generate(noKey.base, await signup(noKey.base, "n@college.edu"))).status, 503);
  });

  test("rate limits generation per student", async () => {
    const { base } = await start({ quizPerMinute: 1 });
    const token = await signup(base, "l@college.edu");
    assert.equal((await generate(base, token)).status, 201);
    const limited = await generate(base, token);
    assert.equal(limited.status, 429);
    assert.ok(limited.headers.get("retry-after"));
  });
});
