import { Router } from "express";
import { HttpError, requireAuth } from "../http.js";
import { createRateLimiter, geminiConfig } from "../services/chat.js";
import { generateNotes, getSavedNotes, getTopic } from "../services/studyNotes.js";

/**
 * AI study notes for roadmap topics. Separate from the chat, roadmap and quiz routes; it only reads the roadmap tables
 * and the same GEMINI_API_KEY as Evo. options (tests): the chat route's overrides plus { notesPerMinute, notesTimeoutMs, notesRetryDelayMs }.
 */
export default function studyNotesRoutes(db, options = {}) {
  const router = Router();
  const auth = requireAuth(db);
  const config = geminiConfig(options);
  const allow = createRateLimiter({ limit: options.notesPerMinute ?? 8 });

  // The topic's details and the student's saved notes for it (notes is null until they've been generated).
  router.get("/study-notes/:skillId", auth, (req, res) => {
    res.json({ topic: getTopic(db, req.user.id, req.params.skillId), notes: getSavedNotes(db, req.user.id, req.params.skillId), available: Boolean(config.apiKey) });
  });

  // Generates the notes with Gemini and saves them (calling it again regenerates them).
  router.post("/study-notes/:skillId/generate", auth, async (req, res) => {
    getTopic(db, req.user.id, req.params.skillId); // 404 before anything else for an unknown topic
    if (!config.apiKey) throw new HttpError(503, "NOTES_UNAVAILABLE", "The notes generator isn't available right now. Please try again in a little while.");
    try {
      res.status(201).json(await generateNotes(db, req.user.id, req.params.skillId, { config, allow, timeoutMs: options.notesTimeoutMs, retryDelayMs: options.notesRetryDelayMs }));
    } catch (error) {
      if (error.retryAfter) res.set("Retry-After", String(error.retryAfter));
      throw error;
    }
  });

  return router;
}
