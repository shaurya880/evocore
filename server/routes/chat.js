import { Router } from "express";
import { Readable } from "node:stream";
import { HttpError, requireAuth } from "../http.js";
import { buildSystemInstruction, createRateLimiter, geminiConfig, parseHistory } from "../services/chat.js";

const UNAVAILABLE = "Evo is taking a break right now. Please try again in a little while.";

export default function chatRoutes(db, options = {}) {
  const router = Router();
  const auth = requireAuth(db);
  const config = geminiConfig(options);
  const allow = createRateLimiter({ limit: config.perMinute });
  let warned = false;
  const logOnce = (message) => { if (!warned) { warned = true; console.error(message); } };

  if (!config.apiKey) console.warn("Evo chatbot: GEMINI_API_KEY is not set, so the chat will answer \"unavailable\". Add it to .env and restart.");

  /**
   * Streams Evo's reply as server-sent events (Gemini's own event format, passed straight through).
   * Body: { history: [{ role: "user"|"model", text }], context?: { page, year, branch, specialization } }
   */
  router.post("/chat", auth, async (req, res) => {
    if (!config.apiKey) throw new HttpError(503, "CHAT_UNAVAILABLE", UNAVAILABLE);
    const contents = parseHistory(req.body);
    const wait = allow(req.user.id);
    if (wait) {
      res.set("Retry-After", String(wait));
      throw new HttpError(429, "RATE_LIMITED", `You're sending messages quickly. Try again in ${wait} second${wait === 1 ? "" : "s"}.`);
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), config.timeoutMs);
    res.on("close", () => { if (!res.writableEnded) controller.abort(); }); // student pressed Stop or left

    let upstream;
    try {
      upstream = await fetch(`${config.baseUrl}/models/${encodeURIComponent(config.model)}:streamGenerateContent?alt=sse`, {
        method: "POST",
        signal: controller.signal,
        headers: { "Content-Type": "application/json", "x-goog-api-key": config.apiKey },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: buildSystemInstruction(db, req.user, req.body.context) }] },
          contents,
          generationConfig: { temperature: 0.7, maxOutputTokens: 1024 },
        }),
      });
    } catch (error) {
      clearTimeout(timer);
      if (controller.signal.aborted && res.destroyed) return; // the client is gone
      logOnce(`Evo chatbot: couldn't reach Gemini (${error.message}).`);
      throw new HttpError(503, "CHAT_UNAVAILABLE", UNAVAILABLE);
    }

    if (!upstream.ok) {
      clearTimeout(timer);
      const detail = await upstream.text().catch(() => "");
      // Key, quota and model problems are the owner's to fix: log them, and show students something neutral.
      console.error(`Evo chatbot: Gemini answered ${upstream.status}. ${detail.slice(0, 300)}`);
      if (upstream.status === 429) throw new HttpError(503, "CHAT_BUSY", "Evo is busy right now. Please try again in a moment.");
      throw new HttpError(503, "CHAT_UNAVAILABLE", UNAVAILABLE);
    }

    res.status(200).set({ "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-cache, no-transform", "X-Accel-Buffering": "no" });
    res.flushHeaders();
    const body = Readable.fromWeb(upstream.body);
    body.on("error", () => res.end());
    body.on("end", () => clearTimeout(timer));
    body.pipe(res);
  });

  return router;
}
