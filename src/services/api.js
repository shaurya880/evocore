/**
 * EVOCORE API client. Every XP, level, reward and leaderboard value in the UI comes from here.
 * The session token is kept in memory only, matching the app's existing in-memory sign-in.
 * The password is sent only to /auth/signup and /auth/login (over the same origin) and is never stored here.
 */
let token = null;

export const setAuthToken = (value) => { token = value; };
/** Authorization header for the signed-in student (used by the streaming chat call). */
export const authHeader = () => (token ? { Authorization: `Bearer ${token}` } : {});

export class ApiError extends Error {
  constructor(message, { status = 0, code = "NETWORK" } = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

const UNREACHABLE = "The EVOCORE API server isn't responding. Start it with `npm run server` and try again.";

async function request(path, { method = "GET", body, signal } = {}) {
  let response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      signal,
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new ApiError("Network error: can't reach EVOCORE. Check your connection and that the API server is running (npm run server).");
  }

  let data = null;
  try { data = await response.json(); } catch { /* empty or non-JSON body */ }
  if (!response.ok) {
    // The API's catch-all 404: the server answered but doesn't have this route, which means an old `npm run server` is still running.
    if (response.status === 404 && data?.error?.code === "NOT_FOUND") {
      throw new ApiError("The API server is out of date. Stop the old `npm run server` (Ctrl+C) and start it again, then retry.", { status: 404, code: "OUTDATED_SERVER" });
    }
    if (data?.error?.message) throw new ApiError(data.error.message, { status: response.status, code: data.error.code || "SERVER_ERROR" });
    // No JSON error body means the EVOCORE API never answered: in development the Vite proxy replies 502/503/504
    // (or 500 with an empty body) when the Express server isn't running or crashed on start-up.
    if ([500, 502, 503, 504].includes(response.status)) throw new ApiError(UNREACHABLE, { status: response.status, code: "SERVER_UNAVAILABLE" });
    throw new ApiError(`The server couldn't complete that request (HTTP ${response.status}).`, { status: response.status, code: "SERVER_ERROR" });
  }
  return data;
}

/** Minutes east of UTC, so the server can bucket "this week" and streaks by the student's own days. */
const tzOffset = () => -new Date().getTimezoneOffset();

export const signup = ({ name, email, password, university }) => request("/auth/signup", { method: "POST", body: { name, email, password, university } });
export const login = ({ email, password }) => request("/auth/login", { method: "POST", body: { email, password } });
export const logout = () => request("/auth/logout", { method: "POST" });
export const saveProfile = (profile) => request("/me/profile", { method: "PUT", body: profile });
export const getProgress = () => request(`/xp/me?tzOffset=${tzOffset()}`);
export const getHistory = (limit = 25) => request(`/xp/history?limit=${limit}`);
export const getActivities = () => request("/activities");
export const awardActivity = ({ activityId, answers, code }) => request(`/xp/award?tzOffset=${tzOffset()}`, { method: "POST", body: { activityId, answers, code } });
export const getRewards = () => request("/rewards");
export const redeemReward = (rewardId, requestId) => request(`/rewards/${encodeURIComponent(rewardId)}/redeem`, { method: "POST", body: { requestId } });
export const getLeaderboard = (scope, limit, signal) => request(`/leaderboard?scope=${scope}&limit=${limit}`, { signal });

export const getRoadmaps = () => request("/roadmaps");
export const getRoadmap = (id) => request(`/roadmaps/${encodeURIComponent(id)}`);
export const enrollRoadmap = (id) => request(`/roadmaps/${encodeURIComponent(id)}/enroll`, { method: "POST" });
export const getRoadmapGeneratorOptions = () => request("/roadmap-generator/options");
export const generateRoadmap = ({ career, level }) => request("/roadmap-generator/generate", { method: "POST", body: { career, level } });
export const completeRoadmapSkill = (skillId) => request(`/roadmaps/skills/${encodeURIComponent(skillId)}/complete?tzOffset=${tzOffset()}`, { method: "POST" });

// AI Quiz Hub. Questions come from Gemini via the server; correct answers stay on the server until a quiz is submitted.
export const getQuizzes = () => request(`/quizzes?tzOffset=${tzOffset()}`);
export const generateQuiz = ({ topic, count, difficulty }) => request("/quizzes/generate", { method: "POST", body: { topic, count, difficulty } });
/** Evo chat: generates a quiz when the message is a command like "Make a quiz on React hooks", else resolves to { matched: false }. */
export const runQuizCommand = (message, signal) => request("/quizzes/command", { method: "POST", body: { message }, signal });
export const getQuiz = (id) => request(`/quizzes/${encodeURIComponent(id)}`);
export const submitQuiz = (id, { attemptKey, answers }) => request(`/quizzes/${encodeURIComponent(id)}/submit?tzOffset=${tzOffset()}`, { method: "POST", body: { attemptKey, answers } });
export const getQuizReview = (id) => request(`/quizzes/${encodeURIComponent(id)}/review`);

// Study notes: AI notes for a roadmap topic (a roadmap skill id). The roadmap data itself is only ever read.
export const getStudyNotes = (skillId, signal) => request(`/study-notes/${encodeURIComponent(skillId)}`, { signal });
export const generateStudyNotes = (skillId, signal) => request(`/study-notes/${encodeURIComponent(skillId)}/generate`, { method: "POST", signal });
