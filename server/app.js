import express from "express";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import adminRoutes from "./routes/admin.js";
import authRoutes from "./routes/auth.js";
import chatRoutes from "./routes/chat.js";
import quizRoutes from "./routes/quizzes.js";
import rewardRoutes from "./routes/rewards.js";
import roadmapGeneratorRoutes from "./routes/roadmapGenerator.js";
import roadmapRoutes from "./routes/roadmaps.js";
import studyNotesRoutes from "./routes/studyNotes.js";
import xpRoutes from "./routes/xp.js";
import { errorHandler, notFound } from "./http.js";

export function createApp(db, { gemini } = {}) {
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "64kb" }));

  app.get("/api/health", (_req, res) => res.json({ ok: true }));
  app.use("/api", authRoutes(db), adminRoutes(db), xpRoutes(db), rewardRoutes(db), roadmapRoutes(db), roadmapGeneratorRoutes(db, gemini), quizRoutes(db, gemini), studyNotesRoutes(db, gemini), chatRoutes(db, gemini));
  app.use("/api", notFound);

  // After `npm run build`, the same server can host the built frontend.
  const dist = join(dirname(fileURLToPath(import.meta.url)), "..", "dist");
  if (existsSync(dist)) {
    app.use(express.static(dist));
    app.get(/^(?!\/api\/).*/, (_req, res) => res.sendFile(join(dist, "index.html")));
  }

  app.use(errorHandler);
  return app;
}
