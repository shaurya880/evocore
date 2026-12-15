import React, { useEffect, useMemo, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import Badge from "../components/Badge";
import Button from "../components/Button";
import EmptyState from "../components/EmptyState";
import Icon from "../components/Icon";
import LoadError from "../components/LoadError";
import ProgressBar from "../components/ProgressBar";
import TextField from "../components/TextField";
import { fetchQuizzes, generateQuiz } from "../state/store";
import { quizIcon } from "../utils/quiz";

const TABS = ["All", "Active", "Completed"];
const LEVELS = ["beginner", "intermediate", "advanced"];
const COUNTS = [5, 10, 15, 20];
const IDEAS = ["Java OOP", "SQL joins", "Python basics", "React hooks", "Data structures"];
const cap = (word) => word[0].toUpperCase() + word.slice(1);

function QuizCard({ quiz, onStart, onReview }) {
  const attempted = quiz.attempts > 0;
  const xp = quiz.rewarded ? quiz.xpEarned : quiz.xpPotential;
  const coins = quiz.rewarded ? quiz.coinsEarned : quiz.coinsPotential;
  return (
    <article className={`quest-card quiz-card${quiz.completed ? " is-complete" : ""}`}>
      <span className="quest-icon"><Icon name={quiz.completed ? "done" : quizIcon(quiz.topic)} size={20} /></span>
      <div className="quest-body">
        <div className="quest-title">
          <h3>{quiz.title}</h3>
          <Badge tone="accent" icon="sparkles">AI Generated</Badge>
          {quiz.completed && <Badge tone="mint">Completed</Badge>}
          {quiz.source === "chat" && <Badge tone="neutral" icon="bot">From Evo</Badge>}
        </div>
        <p>{quiz.questionCount} questions · {cap(quiz.difficulty)} · {quiz.topic}</p>
        <div className="quest-meta">
          <div className="quest-progress">
            <ProgressBar value={quiz.bestPercent} size="sm" tone={quiz.completed ? "mint" : "accent"} label={`${quiz.title} best score`} />
            <small>{attempted ? `${quiz.bestScore}/${quiz.questionCount}` : `0/${quiz.questionCount}`}</small>
          </div>
          <div className="reward-chips">
            <Badge tone="accent" icon="zap">{quiz.rewarded ? "" : "up to "}+{xp} XP</Badge>
            <Badge tone="gold" icon="coins">+{coins}</Badge>
          </div>
        </div>
      </div>
      <div className="quiz-card-actions">
        {attempted && <Button variant="ghost" size="sm" onClick={() => onReview(quiz)}>Review</Button>}
        <Button size="sm" variant={quiz.completed ? "ghost" : "primary"} icon={attempted ? "retry" : undefined} onClick={() => onStart(quiz)}>{attempted ? "Retake" : "Start Quiz"}</Button>
      </div>
    </article>
  );
}

/**
 * Quiz Hub: every quiz here was written by Gemini on the server, either from the form below or by asking Evo
 * ("Make a quiz of 10 questions on Java inheritance"). Scores, rewards and progress all come from the API.
 */
export default function QuizHub() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { items, summary, status, error } = useSelector((state) => state.quizzes);
  const [tab, setTab] = useState("All");
  const [level, setLevel] = useState("all");
  const [filterOpen, setFilterOpen] = useState(false);
  const [topic, setTopic] = useState("");
  const [count, setCount] = useState(10);
  const [difficulty, setDifficulty] = useState("intermediate");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);
  const topicRef = useRef(null);

  useEffect(() => { dispatch(fetchQuizzes()); }, [dispatch]);

  const visible = useMemo(() => items.filter((quiz) => (tab === "All" || (tab === "Completed" ? quiz.completed : !quiz.completed)) && (level === "all" || quiz.difficulty === level)), [items, tab, level]);
  const completed = summary?.completed ?? items.filter((quiz) => quiz.completed).length;
  const total = summary?.total ?? items.length;
  const rewardedToday = summary?.rewardedToday ?? 0;
  const dailyLimit = summary?.dailyRewardLimit ?? 5;

  async function create(event) {
    event.preventDefault();
    if (busy || topic.trim().length < 2) return;
    setBusy(true);
    setNotice(null);
    try {
      const quiz = await dispatch(generateQuiz({ topic: topic.trim(), count, difficulty })).unwrap();
      setTopic("");
      setTab("All");
      setLevel("all");
      setNotice({ tone: "success", text: `“${quiz.title}” is ready.`, quizId: quiz.id });
    } catch (failure) {
      setNotice({ tone: "warn", text: failure?.message || "Couldn't generate that quiz. Please try again." });
    } finally {
      setBusy(false);
    }
  }

  const start = (quiz) => navigate(`/app/quiz-hub/${quiz.id}`);
  const review = (quiz) => navigate(`/app/quiz-hub/${quiz.id}?review=1`);

  return (
    <section className="page-panel quizhub-page">
      <div className="page-head">
        <div>
          <h1 className="quizhub-title"><Icon name="trophy" size={28} /> Quiz Hub</h1>
          <p>AI-powered learning challenges. {completed} of {total} {total === 1 ? "quiz" : "quizzes"} completed.</p>
        </div>
        <Button variant="ghost" icon="back" onClick={() => navigate("/app/quests")}>Daily Quests</Button>
      </div>

      <div className="quizhub-today" role="group" aria-label="Today's progress">
        <div><b>Today's progress</b><small>{rewardedToday} of {dailyLimit} reward-earning quizzes today</small></div>
        <ProgressBar value={(rewardedToday / dailyLimit) * 100} label="Today's progress" tone={rewardedToday >= dailyLimit ? "mint" : "accent"} />
      </div>

      <form className="quizhub-generator" onSubmit={create}>
        <div className="quizhub-generator-head">
          <span className="quest-icon"><Icon name="sparkles" size={20} /></span>
          <div>
            <h2>Generate a quiz with AI</h2>
            <p>Pick a topic and Gemini writes the questions. You can also ask Evo: “Make a quiz of 10 questions on Java inheritance.”</p>
          </div>
        </div>
        <div className="quizhub-generator-fields">
          <TextField ref={topicRef} label="Topic" value={topic} onChange={(event) => setTopic(event.target.value)} maxLength={80} placeholder="e.g. Java inheritance" disabled={busy} required />
          <label className="form-field">
            <span>Questions</span>
            <select value={count} onChange={(event) => setCount(Number(event.target.value))} disabled={busy}>
              {COUNTS.map((value) => <option key={value} value={value}>{value}</option>)}
            </select>
          </label>
          <div className="generator-level">
            <span>Difficulty</span>
            <div className="segmented" role="group" aria-label="Difficulty">
              {LEVELS.map((item) => <button key={item} type="button" className={item === difficulty ? "active" : ""} aria-pressed={item === difficulty} onClick={() => setDifficulty(item)} disabled={busy}>{cap(item)}</button>)}
            </div>
          </div>
          <Button type="submit" icon="sparkles" disabled={busy || topic.trim().length < 2} aria-busy={busy}>{busy ? "Generating…" : "Generate quiz"}</Button>
        </div>
        <div className="generator-suggestions" aria-label="Topic ideas">
          {IDEAS.map((idea) => <button key={idea} type="button" onClick={() => { setTopic(idea); topicRef.current?.focus(); }} disabled={busy}>{idea}</button>)}
        </div>
        {busy && <p className="generator-note">Gemini is writing your questions. This can take up to a minute.</p>}
        <div aria-live="polite">
          {notice && (
            <div className={`action-feedback is-${notice.tone}`} role={notice.tone === "warn" ? "alert" : "status"}>
              <Icon name={notice.tone === "warn" ? "shield" : "sparkles"} size={16} /><span>{notice.text}</span>
              {notice.quizId && <Button size="sm" onClick={() => navigate(`/app/quiz-hub/${notice.quizId}`)}>Start Generated Quiz</Button>}
            </div>
          )}
        </div>
      </form>

      <div className="quizhub-toolbar">
        <div className="segmented" role="group" aria-label="Filter quizzes">
          {TABS.map((item) => <button type="button" key={item} className={tab === item ? "active" : ""} aria-pressed={tab === item} onClick={() => setTab(item)}>{item}</button>)}
        </div>
        <button type="button" className={`icon-btn quizhub-filter${level !== "all" ? " is-on" : ""}`} aria-label="Filter by difficulty" aria-expanded={filterOpen} onClick={() => setFilterOpen((value) => !value)} title="Filter by difficulty">
          <Icon name="filter" size={16} />
        </button>
      </div>
      {filterOpen && (
        <div className="quizhub-levels segmented" role="group" aria-label="Difficulty filter">
          {["all", ...LEVELS].map((item) => <button type="button" key={item} className={level === item ? "active" : ""} aria-pressed={level === item} onClick={() => setLevel(item)}>{item === "all" ? "Any level" : cap(item)}</button>)}
        </div>
      )}

      {status === "failed" && error && <LoadError message={error.message} onRetry={() => dispatch(fetchQuizzes())} />}

      {visible.length ? (
        <div className="quest-list">
          {visible.map((quiz) => <QuizCard key={quiz.id} quiz={quiz} onStart={start} onReview={review} />)}
        </div>
      ) : status === "loading" || status === "idle" ? (
        <EmptyState icon="brain" title="Loading your quizzes…" description="Fetching your saved quizzes." />
      ) : items.length ? (
        <EmptyState icon="search" title="Nothing in this view" description="Switch the filter to see the rest of your quizzes." />
      ) : (
        <EmptyState icon="sparkles" title="No quizzes yet" description="Generate your first quiz above, or ask Evo to make one for you." />
      )}
    </section>
  );
}
