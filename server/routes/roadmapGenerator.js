import { Router } from "express";
import { HttpError, requireAuth } from "../http.js";
import { createRateLimiter, geminiConfig } from "../services/chat.js";
import { buildRoadmap, listRoadmaps } from "../services/roadmaps.js";
import { LEVELS, SUGGESTIONS, generateRoadmap, parseRequest } from "../services/roadmapGenerator.js";

/**
 * Separate from the roadmap and chat routes: it only reads the Gemini settings (same GEMINI_API_KEY as Evo).
 * options (tests): the same overrides as the chat route, plus { perMinute, timeoutMs }.
 */
export default function roadmapGeneratorRoutes(db, options = {}) {
  const router = Router();
  const auth = requireAuth(db);
  const config = geminiConfig(options);
  const allow = createRateLimiter({ limit: options.generatorPerMinute ?? 3 });

  router.get("/roadmap-generator/options", auth, (_req, res) => {
    res.json({ levels: LEVELS, suggestions: SUGGESTIONS, available: Boolean(config.apiKey) });
  });

  /** Body: { career: string, level: "beginner" | "intermediate" | "advanced" } */
  router.post("/roadmap-generator/generate", auth, async (req, res) => {
    const request = parseRequest(req.body);
    if (!config.apiKey) throw new HttpError(503, "GENERATOR_UNAVAILABLE", "The roadmap generator isn't available right now. Please try again in a little while.");
    try {
      const { id, reused } = await generateRoadmap(db, req.user.id, request, { config, allow, timeoutMs: options.generatorTimeoutMs, retryDelayMs: options.generatorRetryDelayMs });
      res.status(reused ? 200 : 201).json({ reused, roadmap: buildRoadmap(db, req.user.id, id), summary: listRoadmaps(db, req.user.id) });
    } catch (error) {
      if (error.retryAfter) res.set("Retry-After", String(error.retryAfter));
      throw error;
    }
  });

  return router;
}
