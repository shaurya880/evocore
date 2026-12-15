import React, { useCallback, useEffect, useRef, useState } from "react";
import { useDispatch } from "react-redux";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import Badge from "../components/Badge";
import Button from "../components/Button";
import EmptyState from "../components/EmptyState";
import Icon from "../components/Icon";
import ProgressBar from "../components/ProgressBar";
import { getQuiz, getQuizReview } from "../services/api";
import { submitQuiz } from "../state/store";
import { newAttemptKey } from "../utils/quiz";

const cap = (word = "") => word[0]?.toUpperCase() + word.slice(1);
const letter = (index) => String.fromCharCode(65 + index);

function Trophy() {
  return (
    <svg className="quiz-trophy-art" viewBox="0 0 120 120" role="img" aria-label="Trophy">
      <circle cx="60" cy="60" r="56" fill="var(--gold-soft)" />
      <path d="M38 36H26v6c0 9 6 15 14 16M82 36h12v6c0 9-6 15-14 16" fill="none" stroke="var(--gold)" strokeWidth="5" strokeLinecap="round" />
      <path d="M38 28h44v24c0 13-9 23-22 23S38 65 38 52V28z" fill="var(--gold)" />
      <rect x="55" y="75" width="10" height="12" fill="var(--gold)" />
      <rect x="42" y="87" width="36" height="9" rx="3" fill="var(--gold)" />
      <path d="M60 36l3.2 6.6 7.2 1-5.2 5 1.3 7.2L60 52.4l-6.5 3.4 1.3-7.2-5.2-5 7.2-1z" fill="#fff" opacity="0.9" />
      <circle cx="20" cy="26" r="3" fill="var(--accent)" opacity="0.5" /><circle cx="101" cy="22" r="2.5" fill="var(--mint)" opacity="0.7" /><circle cx="104" cy="92" r="3" fill="var(--accent)" opacity="0.4" /><circle cx="14" cy="84" r="2.5" fill="var(--gold)" opacity="0.7" />
    </svg>
  );
}

function rewardNote(result) {
  switch (result.rewardStatus) {
    case "awarded": return `You earned +${result.xp} XP and +${result.coins} coins.`;
    case "already_rewarded": return "You've already collected the XP for this quiz, so retakes are just for practice.";
    case "daily_limit": return "You've reached today's limit of reward-earning quizzes. This one still counts as practice: come back tomorrow for more XP.";
    case "not_passed": return "Pass the quiz to earn XP. Read the explanations below and try again.";
    default: return "";
  }
}

function headline(percent) {
  if (percent >= 90) return "Outstanding work!";
  if (percent >= 70) return "Great job!";
  if (percent >= 50) return "Good effort: keep going!";
  return "Keep practising: you'll get there.";
}

function Review({ items }) {
  return (
    <ol className="quiz-review" aria-label="Answer review">
      {items.map((item) => (
        <li key={item.index} className={`review-item ${item.isCorrect ? "is-correct" : "is-wrong"}`}>
          <div className="review-q">
            <span className="review-mark"><Icon name={item.isCorrect ? "done" : "wrong"} size={18} /></span>
            <b>{item.index + 1}. {item.question}</b>
          </div>
          <ul className="review-options">
            {item.options.map((option, i) => (
              <li key={option} className={`${i === item.correctIndex ? "is-right" : ""}${i === item.selected && !item.isCorrect ? " is-picked" : ""}`.trim()}>
                <span>{letter(i)}</span>
                <span className="review-option-text">{option}</span>
                {i === item.correctIndex && <em>Correct answer</em>}
                {i === item.selected && !item.isCorrect && <em>Your answer</em>}
              </li>
            ))}
          </ul>
          {item.selected === null && <small className="review-skipped">You skipped this question.</small>}
          {item.isCorrect
            ? <details className="review-why"><summary>Why is this right?</summary><p>{item.explanation}</p></details>
            : <p className="review-explain"><b>Explanation</b>{item.explanation}</p>}
        </li>
      ))}
    </ol>
  );
}

/**
 * One quiz from start to finish: answering (previous / next / submit), the result screen, and the answer review.
 * Questions arrive without their answers; the server grades the submission, pays XP once and returns the review.
 */
export default function QuizAttempt() {
  const { quizId } = useParams();
  const [params] = useSearchParams();
  const reviewMode = params.get("review") === "1";
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const reviewRef = useRef(null);

  const [quiz, setQuiz] = useState(null);          // the quiz being answered
  const [loadError, setLoadError] = useState("");
  const [answers, setAnswers] = useState([]);
  const [index, setIndex] = useState(0);
  const [attemptKey, setAttemptKey] = useState(newAttemptKey);
  const [result, setResult] = useState(null);
  const [showReview, setShowReview] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [confirmSkip, setConfirmSkip] = useState(false);

  useEffect(() => {
    let live = true;
    setQuiz(null); setResult(null); setLoadError(""); setIndex(0); setShowReview(false); setSubmitError(""); setConfirmSkip(false);
    setAttemptKey(newAttemptKey());
    const load = reviewMode ? getQuizReview(quizId).then((data) => { if (live) { setResult(data); setShowReview(true); } })
      : getQuiz(quizId).then((data) => { if (live) { setQuiz(data); setAnswers(Array(data.questions.length).fill(null)); } });
    load.catch((failure) => { if (live) setLoadError(failure.message || "Couldn't load this quiz."); });
    return () => { live = false; };
  }, [quizId, reviewMode]);

  const total = quiz?.questions.length ?? 0;
  const answered = answers.filter((value) => value !== null).length;
  const isLast = index === total - 1;
  const taking = quiz && !result;

  const choose = useCallback((option) => {
    setAnswers((previous) => previous.map((value, i) => (i === index ? option : value)));
    setConfirmSkip(false);
  }, [index]);

  useEffect(() => {
    if (!taking || submitting) return undefined;
    const onKey = (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey || /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName)) return;
      const option = "abcd".indexOf(event.key.toLowerCase());
      if (event.key.length === 1 && option >= 0) choose(option);
      else if (["1", "2", "3", "4"].includes(event.key)) choose(Number(event.key) - 1);
      else if (event.key === "ArrowRight") setIndex((value) => Math.min(value + 1, total - 1));
      else if (event.key === "ArrowLeft") setIndex((value) => Math.max(value - 1, 0));
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [taking, submitting, choose, total]);

  async function submit() {
    if (submitting) return;
    if (answered < total && !confirmSkip) { setConfirmSkip(true); return; }
    setSubmitting(true);
    setSubmitError("");
    try {
      setResult(await dispatch(submitQuiz({ quizId, attemptKey, answers })).unwrap());
      setShowReview(false);
      window.scrollTo?.({ top: 0 });
    } catch (failure) {
      // The same attempt key is reused, so pressing Submit again can never pay twice.
      setSubmitError(failure.message || "Couldn't submit your answers. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  function retake() {
    if (quiz) {
      setResult(null); setAnswers(Array(quiz.questions.length).fill(null)); setIndex(0); setShowReview(false);
      setConfirmSkip(false); setSubmitError(""); setAttemptKey(newAttemptKey());
    } else navigate(`/app/quiz-hub/${quizId}`);
  }

  function toggleReview() {
    setShowReview((value) => !value);
    setTimeout(() => reviewRef.current?.scrollIntoView?.({ behavior: "smooth", block: "start" }), 50);
  }

  const back = <Button variant="ghost" size="sm" icon="back" onClick={() => navigate("/app/quiz-hub")}>Quiz Hub</Button>;

  if (loadError) {
    return (
      <section className="page-panel quiz-attempt">
        <div className="quiz-attempt-top">{back}</div>
        <EmptyState icon="search" title="Couldn't open this quiz" description={loadError}><Button onClick={() => navigate("/app/quiz-hub")}>Back to Quiz Hub</Button></EmptyState>
      </section>
    );
  }
  if (!quiz && !result) {
    return (
      <section className="page-panel quiz-attempt">
        <div className="quiz-attempt-top">{back}</div>
        <EmptyState icon="brain" title="Loading your quiz…" description="Getting your questions ready." />
      </section>
    );
  }

  const meta = quiz ?? result.quiz;

  if (result) {
    const percent = Math.round((result.score / result.total) * 100);
    return (
      <section className="page-panel quiz-attempt">
        <div className="quiz-attempt-top">{back}</div>
        <div className="panel quiz-result">
          <Trophy />
          <h1>Quiz Completed!</h1>
          <p className="quiz-result-title">{meta.title} <Badge tone="accent" icon="sparkles">AI Generated</Badge></p>
          <div className="quiz-score" aria-label={`Score ${result.score} out of ${result.total}`}><b>{result.score}</b><span>/{result.total}</span></div>
          <p className="quiz-headline">{headline(percent)} You got {percent}% right.</p>
          <div className="quiz-stats">
            <div className="is-good"><Icon name="done" size={18} /><b>{result.correct}</b><small>Correct</small></div>
            <div className="is-bad"><Icon name="wrong" size={18} /><b>{result.incorrect}</b><small>Incorrect</small></div>
            <div className="is-xp"><Icon name="zap" size={18} /><b>+{result.xp}</b><small>XP earned{result.coins ? ` · +${result.coins} coins` : ""}</small></div>
          </div>
          {rewardNote(result) && <p className={`quiz-reward-note${result.rewardStatus === "awarded" ? " is-awarded" : ""}`} role="status">{rewardNote(result)}</p>}
          <div className="quiz-result-actions">
            <Button icon="book" onClick={toggleReview} aria-expanded={showReview}>{showReview ? "Hide Answers" : "Review Answers"}</Button>
            <Button variant="ghost" icon="retry" onClick={retake}>Retake Quiz</Button>
            <Button variant="ghost" onClick={() => navigate("/app/quiz-hub")}>Back to Quiz Hub</Button>
          </div>
        </div>
        {showReview && (
          <div ref={reviewRef} className="quiz-review-wrap">
            <h2>Review answers</h2>
            <p className="quiz-review-sub">Explanations are shown for every question you missed.</p>
            <Review items={result.review} />
          </div>
        )}
      </section>
    );
  }

  const current = quiz.questions[index];
  const selected = answers[index];
  return (
    <section className="page-panel quiz-attempt">
      <div className="quiz-attempt-top">{back}</div>
      <header className="quiz-attempt-head">
        <h1>{quiz.title}</h1>
        <div className="quest-title">
          <Badge tone="accent" icon="sparkles">AI Generated</Badge>
          <Badge tone="gold">{cap(quiz.difficulty)}</Badge>
          <Badge tone="neutral">{quiz.topic}</Badge>
        </div>
      </header>

      <div className="panel quiz-attempt-card">
        <div className="quiz-progress"><span>Question {index + 1} of {total}</span><b>{answered} answered</b></div>
        <ProgressBar value={((index + 1) / total) * 100} label="Quiz progress" size="sm" />
        <div className="quiz-dots" role="group" aria-label="Jump to question">
          {quiz.questions.map((_, i) => (
            <button key={i} type="button" className={`${i === index ? "is-current" : ""}${answers[i] !== null ? " is-answered" : ""}`.trim()} aria-label={`Question ${i + 1}${answers[i] !== null ? " (answered)" : ""}`} aria-current={i === index ? "step" : undefined} onClick={() => setIndex(i)}>{i + 1}</button>
          ))}
        </div>

        <div className="question">
          <h3 id="quiz-question" className="quiz-question-text">{current.question}</h3>
          <div className="options" role="radiogroup" aria-labelledby="quiz-question">
            {current.options.map((option, i) => (
              <button type="button" role="radio" aria-checked={selected === i} key={`${index}-${i}`} className={selected === i ? "option selected" : "option"} onClick={() => choose(i)}>
                <span>{letter(i)}</span>{option}
              </button>
            ))}
          </div>
        </div>

        {confirmSkip && <div className="action-feedback is-warn" role="alert"><Icon name="shield" size={16} /><span>You have {total - answered} unanswered {total - answered === 1 ? "question" : "questions"}. Submit anyway, or keep going?</span></div>}
        {submitError && <div className="auth-error" role="alert"><Icon name="shield" size={15} />{submitError}</div>}

        <div className="quiz-nav">
          <Button variant="ghost" icon="left" onClick={() => setIndex((value) => value - 1)} disabled={index === 0 || submitting}>Previous Question</Button>
          {isLast
            ? <Button icon="check" onClick={submit} disabled={submitting} aria-busy={submitting}>{submitting ? "Checking answers…" : confirmSkip ? "Submit anyway" : "Submit Quiz"}</Button>
            : <Button iconRight="right" onClick={() => setIndex((value) => value + 1)}>Next Question</Button>}
        </div>
        {!isLast && answered === total && <div className="quiz-submit-hint"><Button variant="ghost" size="sm" icon="check" onClick={submit} disabled={submitting}>All answered: Submit Quiz</Button></div>}
      </div>
    </section>
  );
}
