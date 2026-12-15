import { Router } from "express";
import { HttpError, requireAuth } from "../http.js";
import { getProgress } from "../services/progress.js";
import { buildRoadmap, completeSkill, enroll, listRoadmaps } from "../services/roadmaps.js";

export default function roadmapRoutes(db) {
  const router = Router();
  const auth = requireAuth(db);

  // Picker data: every roadmap with the student's progress, plus the roadmap they were last working on.
  router.get("/roadmaps", auth, (req, res) => res.json(listRoadmaps(db, req.user.id)));

  // One roadmap with its stages, skills, statuses and percentages for this student.
  router.get("/roadmaps/:id", auth, (req, res) => {
    const roadmap = buildRoadmap(db, req.user.id, req.params.id);
    if (!roadmap) throw new HttpError(404, "UNKNOWN_ROADMAP", "That roadmap doesn't exist.");
    res.json(roadmap);
  });

  // Remember which roadmap the student is working on (it becomes the one shown on the dashboard).
  router.post("/roadmaps/:id/enroll", auth, (req, res) => {
    if (!buildRoadmap(db, req.user.id, req.params.id)) throw new HttpError(404, "UNKNOWN_ROADMAP", "That roadmap doesn't exist.");
    enroll(db, req.user.id, req.params.id);
    res.json(listRoadmaps(db, req.user.id));
  });

  // Mark a skill complete. Repeating the request is harmless: it never creates a second record or pays XP twice.
  router.post("/roadmaps/skills/:skillId/complete", auth, (req, res) => {
    const result = completeSkill(db, req.user.id, req.params.skillId);
    res.status(result.alreadyCompleted ? 200 : 201).json({
      ...result, summary: listRoadmaps(db, req.user.id), progress: getProgress(db, req.user.id, req.query.tzOffset),
    });
  });

  return router;
}
