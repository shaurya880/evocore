import React from "react";
import Modal, { useModalClose } from "./Modal";
import Icon from "./Icon";
import Button from "./Button";
import ProgressBar from "./ProgressBar";
import Badge from "./Badge";

/** `result` is the server's verdict (score, passed, XP and coins awarded); the quiz is graded on the server. */
function QuizBody({ quest, index, selected, setSelected, result, submitting, error, answer, close }) {
  const requestClose = useModalClose();
  const total = quest.quiz.length;
  const done = Boolean(result);
  const passed = Boolean(result?.passed);
  const question = quest.quiz[index];

  return (
    <>
      <div className="modal-head">
        <div>
          <span className="modal-kicker"><Icon name="brain" size={14} /> Quest quiz</span>
          <h2 id="quiz-title">{quest.title}</h2>
        </div>
        <button type="button" className="icon-btn" onClick={() => requestClose(close)} aria-label="Close quiz"><Icon name="close" size={16} /></button>
      </div>

      {done ? (
        <div className="result">
          <div className={`result-icon ${passed ? "is-pass" : ""}`}><Icon name={passed ? "trophy" : "book"} size={30} /></div>
          <h3>{passed ? "Quest completed!" : "Almost there!"}</h3>
          <p>You scored <b>{result.score}/{result.total}</b>. {passed ? "Nice work." : "Review the topic and try again."}</p>
          {passed && (
            <div className="reward-earned">
              <Badge tone="accent" icon="zap">+{result.xp} XP</Badge>
              <Badge tone="gold" icon="coins">+{result.coins} coins</Badge>
            </div>
          )}
          <Button className="full" data-autofocus onClick={() => requestClose(close)}>{passed ? "Collect rewards" : "Try another quest"}</Button>
        </div>
      ) : (
        <>
          <div className="quiz-progress"><span>Question {index + 1} of {total}</span><b>{index} answered</b></div>
          <ProgressBar value={(index / total) * 100} label="Quiz progress" size="sm" />
          <div className="question">
            <h3>{question.q}</h3>
            <div className="options" role="radiogroup" aria-label="Answer options">
              {question.options.map((option, i) => (
                <button
                  type="button" role="radio" aria-checked={selected === i} key={option}
                  className={selected === i ? "option selected" : "option"} onClick={() => setSelected(i)}
                >
                  <span>{String.fromCharCode(65 + i)}</span>{option}
                </button>
              ))}
            </div>
          </div>
          {error && <div className="auth-error" role="alert"><Icon name="shield" size={15} />{error}</div>}
          <Button className="full" disabled={selected === null || submitting} onClick={answer}>
            {submitting ? "Checking answers…" : index === total - 1 ? (error ? "Try again" : "Submit quiz") : "Next question"}
          </Button>
        </>
      )}
    </>
  );
}

function QuizModal(props) {
  return (
    <Modal onClose={props.close} labelledBy="quiz-title" size="md">
      <QuizBody {...props} />
    </Modal>
  );
}

export default QuizModal;
