import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Navigate, Route, Routes, useLocation, useNavigate, useNavigationType } from "react-router-dom";
import { useDispatch } from "react-redux";
import { useAppState } from "./context/AppStateContext";
import { useTheme } from "./context/ThemeContext";
import { fetchProgress, resetProgress, saveProfile, startSession, submitActivity } from "./state/store";
import { logout as endServerSession, setAuthToken } from "./services/api";
import useProgress from "./hooks/useProgress";
import { questData } from "./data/projectData";
import Landing from "./pages/Landing";
import Auth from "./pages/Auth";
import Onboarding from "./pages/Onboarding";
import Home from "./pages/Home";
import QuestsPage from "./pages/Quests";
import QuizHub from "./pages/QuizHub";
import QuizAttempt from "./pages/QuizAttempt";
import Roadmap from "./pages/Roadmap";
import Rewards from "./pages/Rewards";
import Leaderboard from "./pages/Leaderboard";
import Projects from "./pages/Projects";
import Resources from "./pages/Resources";
import Settings from "./pages/Settings";
import Levels from "./pages/Levels";
import NotFound from "./pages/NotFound";
import { NoteDetail, NotesIndex, NotesLayout, NewNote } from "./pages/Notes";
import StudyNotes from "./pages/StudyNotes";
import Sidebar from "./components/Sidebar";
import Topbar from "./components/Topbar";
import ThemeToggle from "./components/ThemeToggle";
import QuizModal from "./components/QuizModal";
import CodingModal from "./components/CodingModal";
import ChatBot from "./components/ChatBot";
import ProtectedRoute from "./components/ProtectedRoute";
import LoadError from "./components/LoadError";
import "./styles.css";

function App() {
  return (
    <Routes>
      <Route path="*" element={<AppShell />} />
    </Routes>
  );
}

function useRouteHistory() {
  const location = useLocation();
  const navigate = useNavigate();
  const navigationType = useNavigationType();
  const historyRef = useRef({ entries: [location.pathname], index: 0 });
  const [historyState, setHistoryState] = useState({ index: 0, length: 1 });

  useEffect(() => {
    const history = historyRef.current;
    if (navigationType === "PUSH") {
      if (history.entries[history.index] !== location.pathname) {
        history.entries = history.entries.slice(0, history.index + 1);
        history.entries.push(location.pathname);
        history.index += 1;
      }
    } else if (navigationType === "POP") {
      const previousIndex = history.entries.lastIndexOf(location.pathname);
      if (previousIndex >= 0) history.index = previousIndex;
      else { history.entries = [location.pathname]; history.index = 0; }
    } else {
      history.entries[history.index] = location.pathname;
    }
    setHistoryState({ index: history.index, length: history.entries.length });
  }, [location.key, location.pathname, navigationType]);

  const goBack = useCallback(() => {
    if (historyState.index > 0) navigate(-1);
    else if (location.pathname !== "/") navigate("/", { replace: true });
  }, [historyState.index, location.pathname, navigate]);
  const goForward = useCallback(() => {
    if (historyState.index < historyState.length - 1) navigate(1);
  }, [historyState.index, historyState.length, navigate]);

  return { goBack, goForward, canGoBack: historyState.index > 0 || location.pathname !== "/", canGoForward: historyState.index < historyState.length - 1 };
}

function AppShell() {
  const location = useLocation();
  const routerNavigate = useNavigate();
  const { goBack, goForward, canGoBack, canGoForward } = useRouteHistory();
  const appPath = location.pathname.match(/^\/app(?:\/([^/]+))?(?:\/([^/]+))?\/?$/);
  const screen = location.pathname === "/" ? "landing"
    : ["/login", "/signup", "/auth"].includes(location.pathname) ? "auth"
      : location.pathname === "/onboarding" ? "onboarding"
        : appPath ? "app" : "not-found";
  const slug = appPath?.[1] || "home";
  const pageNames = {
    home: "Home", roadmaps: "Roadmaps", quests: "Quests", projects: "Projects",
    "xp-levels": "XP & Levels", rewards: "Rewards", leaderboard: "Leaderboard",
    resources: "Resources", settings: "Settings", notes: "Notes", "quiz-hub": "Quiz Hub",
  };
  const activeNav = pageNames[slug] || "Home";
  const { user, setUser, isAuthenticated, setIsAuthenticated } = useAppState();
  const { theme, toggleTheme } = useTheme();
  const dispatch = useDispatch();
  // XP, coins, level, rank and completed quests all come from the API (see hooks/useProgress).
  const progress = useProgress();
  const { xp, coins, level, rank, completed, activities, reload } = progress;
  const [onboardStep, setOnboardStep] = useState(1);
  const [authMode, setAuthMode] = useState("login");
  const [quizQuest, setQuizQuest] = useState(null);
  const [quizIndex, setQuizIndex] = useState(0);
  const [selected, setSelected] = useState(null);
  const [quizAnswers, setQuizAnswers] = useState([]);
  const [quizResult, setQuizResult] = useState(null);
  const [quizSubmitting, setQuizSubmitting] = useState(false);
  const [quizError, setQuizError] = useState("");
  const [codingQuest, setCodingQuest] = useState(null);
  const [code, setCode] = useState("// Write your answer here\nfunction solve(nums, target) {\n  // your code\n}");
  const [search, setSearch] = useState("");
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try { return localStorage.getItem("evocore-sidebar") === "collapsed"; } catch { return false; }
  });
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    try { localStorage.setItem("evocore-sidebar", sidebarCollapsed ? "collapsed" : "expanded"); } catch { /* optional preference */ }
  }, [sidebarCollapsed]);

  useEffect(() => { setMobileNavOpen(false); }, [location.pathname]);

  const logout = useCallback(() => {
    endServerSession().catch(() => { /* already expired or server down: the token is dropped below either way */ });
    setAuthToken(null);
    dispatch(resetProgress());
    setIsAuthenticated(false);
    routerNavigate("/login");
  }, [dispatch, routerNavigate, setIsAuthenticated]);

  // Load the student's XP and the activity catalog as soon as they are signed in.
  useEffect(() => { if (isAuthenticated) reload(); }, [isAuthenticated, reload]);

  // If the server no longer recognises the session, send the student back to log in.
  useEffect(() => { if (progress.error?.code === "UNAUTHENTICATED") logout(); }, [progress.error, logout]);

  // Keep the server's copy of name / university current (used by the leaderboard).
  useEffect(() => {
    if (!isAuthenticated) return undefined;
    const timer = setTimeout(() => dispatch(saveProfile({ name: user.name, university: user.university })), 800);
    return () => clearTimeout(timer);
  }, [dispatch, isAuthenticated, user.name, user.university]);

  const rewardById = useMemo(() => Object.fromEntries(activities.map((item) => [item.id, { xp: item.xp, coins: item.coins }])), [activities]);
  const themeControl = <ThemeToggle theme={theme} onToggle={toggleTheme} />;

  function wrapPage(content, showFloatingThemeControl = true) {
    return (
      <div className={`site-theme theme-${theme}`}>
        {showFloatingThemeControl && <div className="theme-control-float">{themeControl}</div>}
        {content}
      </div>
    );
  }

  const filteredQuests = useMemo(
    () => questData
      .filter((quest) => `${quest.title} ${quest.subtitle}`.toLowerCase().includes(search.toLowerCase()))
      .map((quest) => ({ ...quest, reward: rewardById[quest.id] ?? null })),
    [search, rewardById]
  );

  const navigate = useCallback((nextScreen, nextNav = activeNav) => {
    if (nextScreen === "auth") {
      routerNavigate(authMode === "signup" ? "/signup" : "/login");
      return;
    }
    if (nextScreen === "onboarding") {
      routerNavigate("/onboarding");
      return;
    }
    if (nextScreen === "app") {
      const pageSlug = Object.entries(pageNames).find(([, name]) => name === nextNav)?.[0] || "home";
      routerNavigate(`/app/${pageSlug}`);
    }
  }, [activeNav, authMode, routerNavigate]);

  const goToNextPage = useCallback(() => {
    if (canGoForward) {
      goForward();
      return;
    }
    if (screen !== "app") {
      routerNavigate("/app/home");
      return;
    }
    const dashboardPages = Object.values(pageNames);
    const currentIndex = dashboardPages.indexOf(activeNav);
    const nextPage = dashboardPages[(currentIndex + 1 + dashboardPages.length) % dashboardPages.length];
    navigate("app", nextPage);
  }, [activeNav, canGoForward, goForward, navigate, routerNavigate, screen]);

  const resetQuiz = useCallback((quest) => {
    setQuizQuest(quest);
    setQuizIndex(0);
    setSelected(null);
    setQuizAnswers([]);
    setQuizResult(null);
    setQuizSubmitting(false);
    setQuizError("");
  }, []);

  const startQuest = useCallback((quest) => {
    if (completed.has(quest.id)) return;
    if (quest.type === "coding") {
      setCodingQuest(quest);
      return;
    }
    resetQuiz(quest);
  }, [completed, resetQuiz]);

  // The server grades the quiz, decides the XP and coins, and refuses a second award for the same quest.
  const answerQuiz = useCallback(async () => {
    if (selected === null || quizSubmitting) return;
    const answers = [...quizAnswers.slice(0, quizIndex), selected];
    setQuizAnswers(answers);

    if (quizIndex < quizQuest.quiz.length - 1) {
      setQuizIndex((index) => index + 1);
      setSelected(null);
      return;
    }

    setQuizSubmitting(true);
    setQuizError("");
    try {
      setQuizResult(await dispatch(submitActivity({ activityId: quizQuest.id, answers })).unwrap());
    } catch (failure) {
      if (failure.code === "ALREADY_COMPLETED") dispatch(fetchProgress());
      setQuizError(failure.message || "Couldn't submit your answers.");
    } finally {
      setQuizSubmitting(false);
    }
  }, [dispatch, quizAnswers, quizIndex, quizQuest, quizSubmitting, selected]);

  const submitCoding = useCallback(async () => {
    try {
      await dispatch(submitActivity({ activityId: codingQuest.id, code })).unwrap();
    } catch (failure) {
      if (failure.code === "ALREADY_COMPLETED") dispatch(fetchProgress());
      throw failure;
    }
  }, [code, codingQuest, dispatch]);

  if (screen === "not-found") return wrapPage(<NotFound />);
  if (screen === "app" && !isAuthenticated) return <Navigate to="/login" replace state={{ from: location.pathname }} />;

  if (screen === "landing") {
    return wrapPage(
      <Landing
        themeControl={themeControl}
        onNext={() => { setAuthMode("login"); routerNavigate("/login"); }}
        onLogin={() => { setAuthMode("login"); routerNavigate("/login"); }}
        onSignup={() => { setAuthMode("signup"); routerNavigate("/signup"); }}
      />,
      false
    );
  }

  if (screen === "auth") {
    const mode = location.pathname === "/signup" ? "signup" : authMode;
    return wrapPage(
      <Auth
        mode={mode}
        setMode={(mode) => { setAuthMode(mode); routerNavigate(mode === "signup" ? "/signup" : "/login"); }}
        user={user}
        setUser={setUser}
        onContinue={async () => {
          const credentials = mode === "signup"
            ? { mode, name: user.name, email: user.email, password: user.password, university: user.university }
            : { mode, email: user.email, password: user.password };
          const account = await dispatch(startSession(credentials)).unwrap();
          // Keep the server's copy of the profile and drop the password from memory once it has been used.
          setUser((current) => ({ ...current, password: "", email: account.email, name: account.name || current.name, university: account.university || current.university }));
          setIsAuthenticated(true);
          if (mode === "signup") {
            setOnboardStep(1);
            navigate("onboarding");
          } else {
            navigate("app", "Home");
          }
        }}
        onBack={goBack}
      />
    );
  }

  if (screen === "onboarding") {
    return wrapPage(
      <Onboarding
        user={user}
        setUser={setUser}
        step={onboardStep}
        setStep={setOnboardStep}
        onDone={() => navigate("app")}
        onBack={goBack}
      />
    );
  }

  return (
    <ProtectedRoute isAuthenticated={isAuthenticated}>
    <div className={`site-theme theme-${theme}`}>
    <div className={`app-shell theme-${theme}${sidebarCollapsed ? " is-collapsed" : ""}`}>
      <a className="skip-link" href="#main">Skip to content</a>
      <Sidebar
        active={activeNav === "Quiz Hub" ? "Quests" : activeNav}
        setActive={(name) => navigate("app", name)}
        user={user}
        level={level ?? "—"}
        rankTitle={rank?.title ?? "Loading…"}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((value) => !value)}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
        onLogout={logout}
      />

      <main className="main" id="main">
        <Topbar
          activeNav={activeNav}
          canGoBack={canGoBack}
          goBack={goBack}
          goToNextPage={goToNextPage}
          search={search}
          setSearch={setSearch}
          themeControl={themeControl}
          notificationsOpen={notificationsOpen}
          setNotificationsOpen={setNotificationsOpen}
          coins={progress.ready ? coins : undefined}
          xpThisWeek={progress.ready ? progress.xpThisWeek : undefined}
          onOpenMenu={() => setMobileNavOpen(true)}
        />

        {progress.error && progress.error.code !== "UNAUTHENTICATED" && <LoadError message={progress.error.message} onRetry={reload} />}

        <Routes>
          <Route path="app" element={<Navigate to="/app/home" replace />} />
          <Route path="app/home" element={<Home
            user={user}
            quests={filteredQuests}
            startQuest={startQuest}
            navigateTo={(name) => navigate("app", name)}
          />} />
          <Route path="app/quests" element={(
            <QuestsPage
            quests={filteredQuests}
            completed={completed}
            startQuest={startQuest}
            onQuizHub={() => navigate("app", "Quiz Hub")}
            />
          )} />
          <Route path="app/quiz-hub" element={<QuizHub />} />
          <Route path="app/quiz-hub/:quizId" element={<QuizAttempt />} />
          <Route path="app/roadmaps" element={<Roadmap />} />
          <Route path="app/rewards" element={<Rewards />} />
          <Route path="app/leaderboard" element={<Leaderboard />} />
          <Route path="app/projects" element={<Projects />} />
          <Route path="app/xp-levels" element={<Levels />} />
          <Route path="app/resources" element={<Resources />} />
          <Route path="app/settings" element={<Settings user={user} setUser={setUser} />} />
          <Route path="app/notes" element={<NotesLayout />}>
            <Route index element={<StudyNotes />} />
            <Route path="mine" element={<NotesIndex />} />
            <Route path="new" element={<NewNote />} />
            <Route path=":noteId" element={<NoteDetail />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>

      <ChatBot user={user} page={activeNav} />

      {quizQuest && (
        <QuizModal
          quest={quizQuest}
          index={quizIndex}
          selected={selected}
          setSelected={setSelected}
          result={quizResult}
          submitting={quizSubmitting}
          error={quizError}
          answer={answerQuiz}
          close={() => setQuizQuest(null)}
        />
      )}

      {codingQuest && (
        <CodingModal
          code={code}
          setCode={setCode}
          close={() => setCodingQuest(null)}
          onSubmit={submitCoding}
        />
      )}
    </div>
    </div>
    </ProtectedRoute>
  );
}

export default App;
