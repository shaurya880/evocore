import { Router } from "express";
import { requireAuth } from "../http.js";
import { createRateLimiter, geminiConfig } from "../services/chat.js";
import { getProgress } from "../services/progress.js";
import {
  COUNT_MAX, COUNT_MIN, DAILY_REWARD_LIMIT, DIFFICULTIES, generateQuiz, getLatestReview, getQuizForTaking, listQuizzes,
  parseGenerateRequest, parseQuizCommand, submitQuiz,
} from "../services/quizzes.js";
import { HttpError } from "../http.js";

const tz = (req) => Number.parseInt(req.query.tzOffset, 10) || 0;

/**
 * The Quiz Hub API. Separate from the chat and roadmap routes; it only reads the Gemini settings (the same
 * GEMINI_API_KEY as Evo). options (tests): the chat route's overrides plus { quizPerMinute, quizTimeoutMs, quizRetryDelayMs, dailyQuizRewards }.
 */
export default function quizRoutes(db, options = {}) {
  const router = Router();
  const auth = requireAuth(db);
  const config = geminiConfig(options);
  const allow = createRateLimiter({ limit: options.quizPerMinute ?? 5 });
  const dailyRewardLimit = options.dailyQuizRewards ?? DAILY_REWARD_LIMIT;
  const generation = { config, allow, timeoutMs: options.quizTimeoutMs, retryDelayMs: options.quizRetryDelayMs, random: options.quizRandom };

  const produce = async (req, res, request, source) => {
    if (!config.apiKey) throw new HttpError(503, "QUIZ_UNAVAILABLE", "The quiz generator isn't available right now. Please try again in a little while.");
    try {
      return await generateQuiz(db, req.user.id, request, { ...generation, source });
    } catch (error) {
      if (error.retryAfter) res.set("Retry-After", String(error.retryAfter));
      throw error;
    }
  };

  router.get("/quizzes/options", auth, (_req, res) => res.json({
    difficulties: DIFFICULTIES, minQuestions: COUNT_MIN, maxQuestions: COUNT_MAX, available: Boolean(config.apiKey),
  }));

  // The student's saved quizzes with their progress, plus the numbers for "Today's progress".
  router.get("/quizzes", auth, (req, res) => res.json(listQuizzes(db, req.user.id, tz(req), { dailyRewardLimit })));

  // Body: { topic, count?, difficulty? } from the Quiz Hub form.
  router.post("/quizzes/generate", auth, async (req, res) => {
    const request = parseGenerateRequest(req.body);
    res.status(201).json({ quiz: await produce(req, res, request, "hub") });
  });

  // Body: { message }. Called for each Evo chat message before it goes to the chatbot: when it is a quiz command
  // ("Make a quiz of 10 questions on Java inheritance") the quiz is generated and saved; otherwise { matched: false }.
  router.post("/quizzes/command", auth, async (req, res) => {
    const command = parseQuizCommand(req.body?.message);
    if (!command) return res.json({ matched: false });
    if (command.needsTopic) {
      return res.json({ matched: true, quiz: null, message: "Happy to make you a quiz! What should it be about? For example: “Make a quiz of 10 questions on Java inheritance.”" });
    }
    const quiz = await produce(req, res, command, "chat");
    const level = quiz.difficulty;
    res.status(201).json({
      matched: true, quiz,
      message: `Your quiz is ready! I made “${quiz.title}”: ${quiz.questionCount} ${level} questions on ${quiz.topic}. It's saved in your Quiz Hub, and you can start it right now.`,
    });
  });

  // The quiz to answer: questions and options only.
  router.get("/quizzes/:id", auth, (req, res) => res.json(getQuizForTaking(db, req.user.id, req.params.id)));

  // Body: { attemptKey, answers: (0-3 | null)[] }. Grades on the server and pays XP and coins once.
  router.post("/quizzes/:id/submit", auth, (req, res) => {
    const result = submitQuiz(db, req.user.id, req.params.id, req.body, { tzOffset: tz(req), dailyRewardLimit });
    res.status(result.duplicate ? 200 : 201).json({ ...result, progress: getProgress(db, req.user.id, req.query.tzOffset) });
  });

  // Correct answers and explanations for the latest submitted attempt.
  router.get("/quizzes/:id/review", auth, (req, res) => res.json(getLatestReview(db, req.user.id, req.params.id)));

  return router;
}
