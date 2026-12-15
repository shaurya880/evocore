# EVOCORE — Component Guide

## Main flow
- `App.jsx` — global state, navigation, quest/quiz state, and page routing.
- `main.jsx` — React entry point.
- `styles.css` — entry file that imports the design system in `styles/`: `tokens.css` (colors, type, spacing, light/dark themes), `base.css`, `components.css`, `shell.css`, `pages.css`, `public.css`.

## Pages
- `Landing.jsx` — public landing screen.
- `Auth.jsx` — login and signup UI + validation.
- `Onboarding.jsx` — 4-step student profile setup.
- `Home.jsx` — student dashboard.
- `Quests.jsx` — daily quest list.
- `Roadmap.jsx` — skill roadmap.
- `Levels.jsx` — XP and level progression (separate from Home).
- `Projects.jsx` — project progress.
- `Rewards.jsx` — coin/reward store.
- `Leaderboard.jsx` — student/university competition.
- `Resources.jsx` — learning resources.
- `Settings.jsx` — profile/settings.

## Components
- `Sidebar.jsx` — app navigation.
- `Stats.jsx` — XP, level and progress cards.
- `QuizModal.jsx` — quiz interaction.
- `CodingModal.jsx` — coding practice interaction.
- `NavControls.jsx` — previous/next navigation.
- `Logo.jsx` — EVOCORE brand mark.

## Shared UI (design system)
- `Icon.jsx` — one place mapping icon names to `lucide-react`.
- `Panel`, `StatCard`, `Badge`, `ProgressBar`, `ProgressRing`, `Avatar`, `EmptyState`, `PageHeader`, `Button`, `TextField`, `ThemeToggle`, `ChoiceGroup`.
- `Modal.jsx` — accessible overlay (focus trap, Esc, exit animation); used by `QuizModal` and `CodingModal`.
- `Topbar.jsx` — breadcrumb, history arrows, quest search, theme toggle, notifications, coins.
- `ActivityChart.jsx` — weekly XP bar chart for the dashboard.

## Utilities
- `utils/format.js` — reward/progress parsing and greeting helpers.

## Data
- `data/projectData.js` — demo quest content (titles, questions), universities, branches, specializations and medical courses. Rewards and answer keys are *not* here: they live in the database.

The code is intentionally kept separated so each team member can open one feature and explain its UI, state and event handlers independently.

## Evo chatbot (Gemini)
Plug and play: students open Evo and type. The Gemini key is configured once by the project owner on the server.
- `components/ChatBot.jsx` — floating launcher + chat panel inside the dashboard shell. Opens straight to the conversation; no key, connect or setup screen.
- `components/ChatMarkdown.jsx` — small safe markdown renderer (lists, bold, inline/fenced code) for model replies.
- `hooks/useGeminiChat.js` — custom hook: messages, streaming, stop, retry, clear; history saved to `localStorage` (`evocore-chat`).
- `services/gemini.js` — `streamChat()` calls `POST /api/chat` with the student's session and reads the streamed reply.
- `server/routes/chat.js` + `server/services/chat.js` — the backend proxy. It reads `GEMINI_API_KEY` (and optional `GEMINI_MODEL`), builds Evo's system prompt from the student's own account (name, university, level, XP, coins, quests), validates input, rate-limits per student (`CHAT_RATE_PER_MINUTE`, default 15) and streams Gemini's reply back. The key never reaches the browser.
- `server/loadEnv.js` — loads `.env` for the server without a dependency.
- `styles/chatbot.css` — panel styling using the shared design tokens (light/dark).
- Setup (owner, once): copy `.env.example` to `.env`, set `GEMINI_API_KEY`, restart `npm run server`. Don't use a `VITE_` prefix: those values are bundled into the public site.

## XP system (API + database)
XP, coins, levels, ranks, rewards and the leaderboard are stored and calculated on the server; the React app only displays what the API returns.
- `server/` — Express + SQLite (`better-sqlite3`). Run it with `npm run server` (port 3001); `npm run dev` proxies `/api` to it (`vite.config.js`).
  - `seedData.js` — activity catalog (XP/coin rewards, quiz answer keys), rank table, reward store, demo leaderboard. Re-applied on start.
  - `db.js` — schema. `xp_events` is the ledger: totals are `SUM`s, and `UNIQUE(user_id, source, ref_id)` makes awards and redemptions idempotent.
  - `services/progress.js` — level maths, weekly chart, streak (settings `xp_per_level`, `quiz_pass_ratio` and the `ranks` table are read from the DB).
  - `passwords.js` — scrypt (Node built-in) password hashing + strength rules; `users.password_hash` is added by an additive migration in `db.js`.
  - `routes/` — `auth.js`, `xp.js`, `rewards.js`, `admin.js`. `api.test.js` — `npm run test:server`.
- `services/api.js` — fetch wrapper (`ApiError`, in-memory session token).
- `state/store.js` — `progress` slice with async thunks (`fetchProgress`, `fetchActivities`, `submitActivity`, `fetchRewards`, `redeemReward`) and loading / error status.
- `hooks/useProgress.js` — read-only view of the API data for components.
- `components/LoadError.jsx` — retryable error notice.

### Endpoints (all under `/api`, `Authorization: Bearer <token>` except signup/login/health)
| Method | Path | Purpose |
|---|---|---|
| POST | `/auth/signup` | Register `{ name, email, password, university? }` → `201 { token, user }`. 400 `INVALID_NAME`/`INVALID_EMAIL`/`WEAK_PASSWORD`, 409 `EMAIL_TAKEN` |
| POST | `/auth/login` | `{ email, password }` → `200 { token, user }`. 404 `ACCOUNT_NOT_FOUND`, 401 `INCORRECT_PASSWORD`, 409 `PASSWORD_NOT_SET` (pre-password account: sign up with the same email to claim it) |
| POST | `/auth/logout` | Revokes the current session token → `204` |
| GET | `/me` | The signed-in student |
| PUT | `/me/profile` | Save name / university |
| GET | `/xp/me` | XP, coins, level, rank, level progress, weekly XP, streak, recent awards |
| GET | `/xp/history` | Ledger of XP / coin changes |
| GET | `/activities` | Catalog with server-side rewards and completion flags |
| POST | `/xp/award` | Complete an activity (`{ activityId, answers }` or `{ activityId, code }`); server grades and pays once |
| GET | `/rewards` · POST `/rewards/:id/redeem` | Reward store and redemption (`{ requestId }` makes it idempotent) |
| GET | `/leaderboard?scope=students\|universities` | Rankings from stored XP |
| POST | `/admin/xp/adjust` | Manual correction, needs `ADMIN_KEY` + `X-Admin-Key` header |
