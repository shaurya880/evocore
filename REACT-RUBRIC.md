# React evaluation guide

## Features to demonstrate

- **React hooks:** `useState` manages forms, note drafts, quiz state, and app state. `useEffect` syncs the selected theme and notes with browser storage. `useRef` focuses note fields. `useMemo` filters notes and quests. `useCallback` keeps note, navigation, and quest actions stable.
- **Composition and reusable UI:** the app composes page components and shared `Button`, `PageHeader`, `TextField`, and `EmptyState` components.
- **Custom hooks:** `useTheme`, `useAppState`, and `useNotes` package common theme, shared user, and note state behavior.
- **Shared state and lifting state:** `AppStateProvider` shares profile and sign-in state with the pages that need it. React props still pass user data into forms and settings where that is useful.
- **Redux Toolkit:** the Redux store holds the API-backed progress state (async thunks with loading/error status for XP, coins, quests, rewards and roadmaps) and notes. Completing practice adds rewards; the Notes feature supports create, edit, delete, search, and local persistence.
- **Form handling:** login/signup and onboarding use controlled inputs and validation. Notes use controlled forms with required-title validation.
- **React Router:** the app includes public routes, a protected dashboard, nested routes, a dynamic note ID route parameter, and a 404 page.

## Routes

- `/` — landing page
- `/login` and `/signup` — account form
- `/onboarding` — profile setup
- `/app/home` — protected dashboard
- `/app/notes` — notes list (nested index route)
- `/app/notes/new` — create a note
- `/app/notes/:noteId` — edit a note using the `noteId` route parameter
- Any unknown URL — 404 page

## Source locations

- `src/context/` — theme and shared app state contexts
- `src/hooks/useNotes.js` — custom notes hook
- `src/state/store.js` — Redux Toolkit store and slices
- `src/pages/Roadmap.jsx`, `src/components/RoadmapStage.jsx` — API-driven roadmaps (stages, skills, progress)
- `src/hooks/useRoadmaps.js` — active roadmap for the dashboard panel
- `server/services/roadmaps.js`, `server/routes/roadmaps.js`, `server/seedRoadmaps.js` — roadmap rules, API and seed content
- `src/pages/Notes.jsx` — notes mini-project and nested route views
- `src/components/ProtectedRoute.jsx` — dashboard route protection
- `src/pages/NotFound.jsx` — 404 page
- `public/favicon.svg` — site favicon
