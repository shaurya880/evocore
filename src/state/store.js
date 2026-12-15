import { configureStore, createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import * as api from "../services/api";

/** Turns an ApiError into a plain, serialisable payload for rejected thunks. */
const failure = (error, { rejectWithValue }) => rejectWithValue({ message: error.message, code: error.code, status: error.status });

/** Signs up ({ mode: "signup", name, email, password }) or logs in ({ mode: "login", email, password }). */
export const startSession = createAsyncThunk("progress/startSession", async ({ mode, ...credentials }, thunk) => {
  try {
    const { token, user } = await (mode === "signup" ? api.signup(credentials) : api.login(credentials));
    api.setAuthToken(token);
    return user;
  } catch (error) { return failure(error, thunk); }
});
export const saveProfile = createAsyncThunk("progress/saveProfile", async (profile, thunk) => {
  try { return await api.saveProfile(profile); } catch (error) { return failure(error, thunk); }
});
export const fetchProgress = createAsyncThunk("progress/fetchProgress", async (_arg, thunk) => {
  try { return await api.getProgress(); } catch (error) { return failure(error, thunk); }
});
export const fetchActivities = createAsyncThunk("progress/fetchActivities", async (_arg, thunk) => {
  try { return (await api.getActivities()).items; } catch (error) { return failure(error, thunk); }
});
/** The server grades the attempt, decides the reward and refuses repeats; the UI only reports what it returns. */
export const submitActivity = createAsyncThunk("progress/submitActivity", async (attempt, thunk) => {
  try { return await api.awardActivity(attempt); } catch (error) { return failure(error, thunk); }
});
export const fetchRewards = createAsyncThunk("progress/fetchRewards", async (_arg, thunk) => {
  try { return await api.getRewards(); } catch (error) { return failure(error, thunk); }
});
export const redeemReward = createAsyncThunk("progress/redeemReward", async ({ rewardId, requestId }, thunk) => {
  try { return await api.redeemReward(rewardId, requestId); } catch (error) { return failure(error, thunk); }
});

export const fetchRoadmaps = createAsyncThunk("roadmaps/fetchRoadmaps", async (_arg, thunk) => {
  try { return await api.getRoadmaps(); } catch (error) { return failure(error, thunk); }
});
export const fetchRoadmap = createAsyncThunk("roadmaps/fetchRoadmap", async (id, thunk) => {
  try { return await api.getRoadmap(id); } catch (error) { return failure(error, thunk); }
});
export const enrollRoadmap = createAsyncThunk("roadmaps/enrollRoadmap", async (id, thunk) => {
  try { return await api.enrollRoadmap(id); } catch (error) { return failure(error, thunk); }
});
/** Asks the server to generate (or return the already-generated) roadmap for a career and level. */
export const generateRoadmap = createAsyncThunk("roadmaps/generateRoadmap", async (request, thunk) => {
  try { return await api.generateRoadmap(request); } catch (error) { return failure(error, thunk); }
});
/** The server records the completion, recalculates the roadmap and pays XP once; the reply carries all of it. */
export const completeSkill = createAsyncThunk("roadmaps/completeSkill", async (skillId, thunk) => {
  try { return await api.completeRoadmapSkill(skillId); } catch (error) { return failure(error, thunk); }
});

export const fetchQuizzes = createAsyncThunk("quizzes/fetchQuizzes", async (_arg, thunk) => {
  try { return await api.getQuizzes(); } catch (error) { return failure(error, thunk); }
});
/** Gemini writes the quiz on the server; the reply is the saved quiz's summary. */
export const generateQuiz = createAsyncThunk("quizzes/generateQuiz", async (request, thunk) => {
  try { return (await api.generateQuiz(request)).quiz; } catch (error) { return failure(error, thunk); }
});
/** The server grades the attempt, pays XP and coins once, and returns the review with explanations. */
export const submitQuiz = createAsyncThunk("quizzes/submitQuiz", async ({ quizId, attemptKey, answers }, thunk) => {
  try { return await api.submitQuiz(quizId, { attemptKey, answers }); } catch (error) { return failure(error, thunk); }
});

const initialProgress = {
  data: null, status: "idle", error: null,               // GET /api/xp/me
  activities: [], activitiesStatus: "idle", activitiesError: null, // GET /api/activities
  rewards: { items: [], status: "idle", error: null },    // GET /api/rewards
};

const errorOf = (action) => action.payload || { message: action.error?.message || "Something went wrong.", code: "UNKNOWN" };

const progressSlice = createSlice({
  name: "progress",
  initialState: initialProgress,
  reducers: {
    /** Clears everything tied to the signed-in student (used on log out). */
    resetProgress: () => initialProgress,
  },
  extraReducers: (builder) => {
    builder
      .addCase(startSession.fulfilled, () => initialProgress) // a new sign-in never inherits the previous student's data
      .addCase(fetchProgress.pending, (state) => { state.status = "loading"; state.error = null; })
      .addCase(fetchProgress.fulfilled, (state, action) => { state.status = "succeeded"; state.data = action.payload; })
      .addCase(fetchProgress.rejected, (state, action) => { state.status = "failed"; state.error = errorOf(action); })
      .addCase(fetchActivities.pending, (state) => { state.activitiesStatus = "loading"; state.activitiesError = null; })
      .addCase(fetchActivities.fulfilled, (state, action) => { state.activitiesStatus = "succeeded"; state.activities = action.payload; })
      .addCase(fetchActivities.rejected, (state, action) => { state.activitiesStatus = "failed"; state.activitiesError = errorOf(action); })
      .addCase(submitActivity.fulfilled, (state, action) => {
        state.data = action.payload.progress;
        if (action.payload.awarded) {
          const activity = state.activities.find((item) => item.id === action.meta.arg.activityId);
          if (activity) activity.completed = true;
        }
      })
      .addCase(completeSkill.fulfilled, (state, action) => { state.data = action.payload.progress; })
      .addCase(submitQuiz.fulfilled, (state, action) => { state.data = action.payload.progress; })
      .addCase(fetchRewards.pending, (state) => { state.rewards.status = "loading"; state.rewards.error = null; })
      .addCase(fetchRewards.fulfilled, (state, action) => { state.rewards.status = "succeeded"; state.rewards.items = action.payload.items; if (state.data) state.data.coins = action.payload.coins; })
      .addCase(fetchRewards.rejected, (state, action) => { state.rewards.status = "failed"; state.rewards.error = errorOf(action); })
      .addCase(redeemReward.fulfilled, (state, action) => { state.rewards.items = action.payload.items; if (state.data) state.data.coins = action.payload.coins; });
  },
});

const initialRoadmaps = {
  list: [], activeId: null, status: "idle", error: null,   // GET /api/roadmaps
  details: {}, detailStatus: {}, detailError: {},          // GET /api/roadmaps/:id, keyed by roadmap id
};

const roadmapsSlice = createSlice({
  name: "roadmaps",
  initialState: initialRoadmaps,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(progressSlice.actions.resetProgress, () => initialRoadmaps)
      .addCase(startSession.fulfilled, () => initialRoadmaps)
      .addCase(fetchRoadmaps.pending, (state) => { state.status = "loading"; state.error = null; })
      .addCase(fetchRoadmaps.fulfilled, (state, action) => { state.status = "succeeded"; state.list = action.payload.items; state.activeId = action.payload.activeId; })
      .addCase(fetchRoadmaps.rejected, (state, action) => { state.status = "failed"; state.error = errorOf(action); })
      .addCase(fetchRoadmap.pending, (state, action) => { state.detailStatus[action.meta.arg] = "loading"; delete state.detailError[action.meta.arg]; })
      .addCase(fetchRoadmap.fulfilled, (state, action) => { state.detailStatus[action.payload.id] = "succeeded"; state.details[action.payload.id] = action.payload; })
      .addCase(fetchRoadmap.rejected, (state, action) => { state.detailStatus[action.meta.arg] = "failed"; state.detailError[action.meta.arg] = errorOf(action); })
      .addCase(enrollRoadmap.fulfilled, (state, action) => { state.list = action.payload.items; state.activeId = action.payload.activeId; })
      .addCase(generateRoadmap.fulfilled, (state, action) => {
        state.details[action.payload.roadmap.id] = action.payload.roadmap;
        state.detailStatus[action.payload.roadmap.id] = "succeeded";
        state.list = action.payload.summary.items;
        state.activeId = action.payload.summary.activeId;
      })
      .addCase(completeSkill.fulfilled, (state, action) => {
        state.details[action.payload.roadmap.id] = action.payload.roadmap;
        state.list = action.payload.summary.items;
        state.activeId = action.payload.summary.activeId;
      });
  },
});

const initialQuizzes = { items: [], summary: null, status: "idle", error: null }; // GET /api/quizzes

const addQuiz = (state, quiz) => {
  if (state.items.some((item) => item.id === quiz.id)) return;
  state.items.unshift(quiz);
  if (state.summary) state.summary.total += 1;
};

const quizzesSlice = createSlice({
  name: "quizzes",
  initialState: initialQuizzes,
  reducers: {
    /** A quiz generated from the Evo chat appears in the Quiz Hub straight away. */
    quizAdded(state, action) { addQuiz(state, action.payload); },
  },
  extraReducers: (builder) => {
    builder
      .addCase(progressSlice.actions.resetProgress, () => initialQuizzes)
      .addCase(startSession.fulfilled, () => initialQuizzes)
      .addCase(fetchQuizzes.pending, (state) => { state.status = "loading"; state.error = null; })
      .addCase(fetchQuizzes.fulfilled, (state, action) => { state.status = "succeeded"; state.items = action.payload.items; state.summary = action.payload.summary; })
      .addCase(fetchQuizzes.rejected, (state, action) => { state.status = "failed"; state.error = errorOf(action); })
      .addCase(generateQuiz.fulfilled, (state, action) => { addQuiz(state, action.payload); });
  },
});

function loadNotes() {
  try {
    const savedNotes = localStorage.getItem("evocore-notes");
    return savedNotes ? JSON.parse(savedNotes) : [];
  } catch {
    return [];
  }
}

const notesSlice = createSlice({
  name: "notes",
  initialState: loadNotes(),
  reducers: {
    noteAdded: {
      reducer(state, action) { state.unshift(action.payload); },
      prepare({ title = "Untitled note", body = "" }) {
        return { payload: { id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, title, body, updatedAt: Date.now() } };
      },
    },
    noteUpdated(state, action) {
      const note = state.find((item) => item.id === action.payload.id);
      if (note) Object.assign(note, action.payload, { updatedAt: Date.now() });
    },
    noteDeleted(state, action) {
      return state.filter((note) => note.id !== action.payload);
    },
  },
});

export const { resetProgress } = progressSlice.actions;
export const { quizAdded } = quizzesSlice.actions;
export const { noteAdded, noteUpdated, noteDeleted } = notesSlice.actions;

export const store = configureStore({
  reducer: {
    progress: progressSlice.reducer,
    roadmaps: roadmapsSlice.reducer,
    quizzes: quizzesSlice.reducer,
    notes: notesSlice.reducer,
  },
});
