import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { openDb } from "./db.js";
import { createApp } from "./app.js";
import { normaliseNotes } from "./services/studyNotes.js";

const KEY = "test-secret-key-123";
let upstream, upstreamUrl, calls = [], mode = "ok";
const servers = [];

const modelNotes = () => ({
  definition: "Inheritance lets one class reuse another class.",
  explanation: "First paragraph.\n\nSecond paragraph.",
  keyConcepts: [{ term: "Superclass", description: "The parent." }, { term: "Subclass", description: "The child." }, { term: "Override", description: "Replace a method." }],
  advantages: ["Reuse", "Clear hierarchy"],
  types: [{ name: "Single", description: "One parent." }],
  codeExamples: [{ title: "Extends", language: "Java", code: "```java\nclass B extends A {}\n```", explanation: "B inherits A." }],
});
const respond = (res, payload) => { res.writeHead(200, { "Content-Type": "application/json" }); res.end(JSON.stringify({ candidates: [{ content: { parts: [{ text: payload }] } }] })); };

before(async () => {
  upstream = http.createServer((req, res) => {
    let raw = "";
    req.on("data", (c) => (raw += c));
    req.on("end", () => {
      calls.push({ url: req.url, key: req.headers["x-goog-api-key"], body: JSON.parse(raw) });
      if (mode === "forbidden") { res.writeHead(403, { "Content-Type": "application/json" }); return res.end(JSON.stringify({ error: { message: `key ${KEY} invalid` } })); }
      if (mode === "garbage") return respond(res, "not json");
      if (mode === "thin") return respond(res, JSON.stringify({ definition: "x", explanation: "y", keyConcepts: [], advantages: [] }));
      respond(res, JSON.stringify(modelNotes()));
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
const signup = async (base, email) => (await call(base, "/auth/signup", { method: "POST", body: { email, name: "Notes Tester", password: "notestest123" } })).body.token;
const generate = (base, token, skillId = "fullstack-react") => call(base, `/study-notes/${skillId}/generate`, { token, method: "POST" });

describe("study notes", () => {
  test("requires a login and knows which topics exist", async () => {
    const { base } = await start();
    assert.equal((await generate(base, null)).status, 401);
    assert.equal((await call(base, "/study-notes/fullstack-react")).status, 401);
    const token = await signup(base, "a@college.edu");
    assert.equal((await generate(base, token, "no-such-topic")).status, 404);
    assert.equal((await call(base, "/study-notes/no-such-topic", { token })).status, 404);
  });

  test("describes a roadmap topic and has no notes until they are generated", async () => {
    const { base } = await start();
    const token = await signup(base, "t@college.edu");
    const res = await call(base, "/study-notes/fullstack-react", { token });
    assert.equal(res.status, 200);
    assert.equal(res.body.notes, null);
    assert.equal(res.body.topic.name, "React");
    assert.equal(res.body.topic.roadmap, "Full Stack Developer");
    assert.equal(res.body.topic.stage, "React Development");
  });

  test("generates notes with the server-side key from the topic's roadmap details, saves and cleans them", async () => {
    const { base, db } = await start();
    const token = await signup(base, "g@college.edu");
    calls = [];
    const res = await generate(base, token);
    assert.equal(res.status, 201);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].key, KEY);
    assert.match(calls[0].url, /models\/test-model:generateContent/);
    const prompt = calls[0].body.contents[0].parts[0].text;
    assert.match(prompt, /Subject: Full Stack Developer/);
    assert.match(prompt, /Topic: "React"/);
    assert.equal(calls[0].body.generationConfig.responseMimeType, "application/json");

    const { notes } = res.body;
    assert.equal(notes.keyConcepts.length, 3);
    assert.equal(notes.codeExamples[0].language, "java");
    assert.ok(!notes.codeExamples[0].code.includes("```"), "markdown fences are stripped");
    assert.ok(notes.generatedAt);

    // Reopening the topic returns the saved notes without another model call.
    calls = [];
    const again = await call(base, "/study-notes/fullstack-react", { token });
    assert.equal(again.body.notes.definition, notes.definition);
    assert.equal(calls.length, 0);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM study_notes").get().n, 1);

    // Generating again replaces the saved copy instead of adding a second one.
    assert.equal((await generate(base, token)).status, 201);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM study_notes").get().n, 1);
  });

  test("notes are per student, and generated roadmaps stay private", async () => {
    const { base, db } = await start();
    const a = await signup(base, "p1@college.edu");
    const b = await signup(base, "p2@college.edu");
    await generate(base, a);
    assert.equal((await call(base, "/study-notes/fullstack-react", { token: b })).body.notes, null);
    const owner = db.prepare("SELECT id FROM users WHERE email = ?").get("p1@college.edu").id;
    db.prepare("INSERT INTO roadmaps (id, title, description, owner_user_id, created_at) VALUES ('gen-x', 'Private', 'd', ?, 1)").run(owner);
    db.prepare("INSERT INTO roadmap_stages (id, roadmap_id, position, title) VALUES ('gen-x-s1', 'gen-x', 1, 'S')").run();
    db.prepare("INSERT INTO roadmap_skills (id, stage_id, position, name) VALUES ('gen-x-k', 'gen-x-s1', 1, 'Secret topic')").run();
    assert.equal((await call(base, "/study-notes/gen-x-k", { token: a })).status, 200);
    assert.equal((await call(base, "/study-notes/gen-x-k", { token: b })).status, 404);
    assert.equal((await generate(base, b, "gen-x-k")).status, 404);
  });

  test("does not touch the roadmap tables", async () => {
    const { base, db } = await start();
    const token = await signup(base, "r@college.edu");
    const snapshot = () => JSON.stringify([db.prepare("SELECT * FROM roadmaps").all(), db.prepare("SELECT * FROM roadmap_stages").all(), db.prepare("SELECT * FROM roadmap_skills").all()]);
    const before = snapshot();
    await generate(base, token);
    assert.equal(snapshot(), before);
  });

  test("reports problems without leaking the key, and saves nothing for unusable output", async () => {
    const { base, db } = await start();
    const token = await signup(base, "e@college.edu");
    try {
      mode = "forbidden";
      const res = await generate(base, token);
      assert.equal(res.status, 503);
      assert.ok(!JSON.stringify(res.body).includes(KEY));
      for (const bad of ["garbage", "thin"]) { mode = bad; assert.equal((await generate(base, token)).status, 502); }
    } finally { mode = "ok"; }
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM study_notes").get().n, 0);
    const noKey = await start({ apiKey: "" });
    assert.equal((await generate(noKey.base, await signup(noKey.base, "n@college.edu"))).status, 503);
  });

  test("rate limits generation per student", async () => {
    const { base } = await start({ notesPerMinute: 1 });
    const token = await signup(base, "l@college.edu");
    assert.equal((await generate(base, token)).status, 201);
    const limited = await generate(base, token, "fullstack-html");
    assert.equal(limited.status, 429);
    assert.ok(limited.headers.get("retry-after"));
  });

  test("normaliseNotes rejects notes missing the essentials", () => {
    assert.equal(normaliseNotes(null), null);
    assert.equal(normaliseNotes({ definition: "d", explanation: "e", keyConcepts: [{ term: "a", description: "b" }], advantages: ["x", "y"] }), null);
    assert.ok(normaliseNotes(modelNotes()));
  });
});
