/**
 * Evo, the study-mentor chatbot. The Gemini API key lives only on this server (GEMINI_API_KEY);
 * students never see, enter or send a key. The system prompt is built here from the student's own
 * account data, so the browser can't override Evo's instructions or spend the key on something else.
 */
import { HttpError } from "../http.js";
import { getProgress } from "./progress.js";

export const DEFAULT_MODEL = "gemini-3.5-flash";
export const DEFAULT_BASE_URL = "https://generativelanguage.googleapis.com/v1beta";

const MAX_MESSAGES = 20;
const MAX_TEXT = 2000;
const MAX_FIELD = 80;

/** Reads the Gemini settings from the environment (or from overrides, which the tests use). */
export function geminiConfig(overrides = {}) {
  return {
    apiKey: overrides.apiKey ?? (process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY || ""),
    model: overrides.model ?? (process.env.GEMINI_MODEL || DEFAULT_MODEL),
    baseUrl: overrides.baseUrl ?? (process.env.GEMINI_API_BASE || DEFAULT_BASE_URL),
    perMinute: overrides.perMinute ?? (Number(process.env.CHAT_RATE_PER_MINUTE) || 15),
    timeoutMs: overrides.timeoutMs ?? 60000,
  };
}

/** Free-text profile bits from the browser are trimmed, single-line and length-capped before they reach the prompt. */
const clean = (value) => (typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, MAX_FIELD) : "");

export function buildSystemInstruction(db, user, context = {}) {
  const progress = getProgress(db, user.id, 0);
  const quests = db.prepare("SELECT title FROM activities ORDER BY rowid").all().map((row) => row.title).join("; ");
  const year = clean(context.year);
  const branch = clean(context.branch);
  const interest = clean(context.specialization);
  const page = clean(context.page);
  const university = clean(context.university) || clean(user.university); // the browser value is current even before the profile sync lands
  return [
    "You are Evo, the friendly study mentor inside EVOCORE, a gamified personal-growth and learning platform for students.",
    "Help with coding, studying, projects, career questions and using the app. Be encouraging, practical and concise (usually under 150 words).",
    "Use short markdown: bullets, **bold** for key terms, and fenced code blocks for code. When you explain code, explain the idea first.",
    "If asked to quiz the student, ask one question at a time and wait for their answer.",
    "Only state facts about the student's account that appear below; never invent XP, quests or rewards.",
    "",
    "Student profile:",
    `- Name: ${clean(user.name) || "Student"}`,
    university ? `- University: ${university}${year ? ` (${year})` : ""}` : null,
    branch ? `- Branch: ${branch}` : null,
    interest ? `- Interested in: ${interest}` : null,
    `- Level ${progress.level} (${progress.rank.title}), ${progress.xp} XP, ${progress.coins} coins`,
    page ? `- Currently viewing the "${page}" page` : null,
    "",
    `Daily quests available: ${quests}.`,
    "App sections: Home, Roadmaps, Quests, Projects, XP & Levels, Rewards, Leaderboard, Resources, Notes, Settings.",
    "Completing quizzes and coding practice earns XP and coins. Finishing roadmap skills and stages also earns XP.",
  ].filter((line) => line !== null).join("\n");
}

/** Validates the conversation sent by the browser and returns Gemini "contents". */
export function parseHistory(body) {
  const history = body?.history;
  if (!Array.isArray(history) || history.length === 0 || history.length > MAX_MESSAGES) {
    throw new HttpError(400, "BAD_REQUEST", "Send between 1 and 20 messages.");
  }
  const contents = history.map((turn) => {
    const text = typeof turn?.text === "string" ? turn.text.trim() : "";
    if ((turn?.role !== "user" && turn?.role !== "model") || !text || text.length > MAX_TEXT) {
      throw new HttpError(400, "BAD_REQUEST", "Each message needs a role of user or model and 1–2000 characters of text.");
    }
    return { role: turn.role, parts: [{ text }] };
  });
  if (contents[0].role !== "user" || contents[contents.length - 1].role !== "user") {
    throw new HttpError(400, "BAD_REQUEST", "The conversation must start and end with a user message.");
  }
  return contents;
}

/** Sliding-window limiter per student: keeps one person (or a loop) from burning the shared key. */
export function createRateLimiter({ limit, windowMs = 60000 }) {
  const hits = new Map();
  return (key, now = Date.now()) => {
    const recent = (hits.get(key) || []).filter((time) => now - time < windowMs);
    if (recent.length >= limit) {
      hits.set(key, recent);
      return Math.ceil((windowMs - (now - recent[0])) / 1000);
    }
    recent.push(now);
    hits.set(key, recent);
    return 0;
  };
}
