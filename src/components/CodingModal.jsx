import React, { useState } from "react";
import Modal, { useModalClose } from "./Modal";
import Icon from "./Icon";
import Button from "./Button";
import Badge from "./Badge";

function CodingBody({ code, setCode, close, onSubmit }) {
  const requestClose = useModalClose();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function verify() {
    setSubmitting(true);
    setError("");
    try {
      await onSubmit(); // the server decides and records the reward
      requestClose(close);
    } catch (failure) {
      setError(failure.message || "Couldn't submit your solution.");
      setSubmitting(false);
    }
  }

  return (
    <>
      <div className="modal-head">
        <div>
          <span className="modal-kicker"><Icon name="code" size={14} /> Coding practice</span>
          <h2 id="coding-title">Two Sum</h2>
          <div className="modal-meta"><Badge tone="mint">Easy</Badge><Badge>JavaScript</Badge><span>72% success rate</span></div>
        </div>
        <button type="button" className="icon-btn" onClick={() => requestClose(close)} aria-label="Close coding practice"><Icon name="close" size={16} /></button>
      </div>

      <div className="coding-body">
        <div className="problem-box">
          <p>Given an array of integers and a target, return indices of the two numbers that add up to target.</p>
          <b>Example</b>
          <pre>{"nums = [2,7,11,15], target = 9\nOutput: [0,1]"}</pre>
        </div>
        <div className="editor">
          <div className="editor-tab"><Icon name="code" size={13} /> solution.js</div>
          <textarea data-autofocus value={code} onChange={(event) => setCode(event.target.value)} spellCheck="false" aria-label="Your solution" />
        </div>
      </div>

      <div className="coding-actions">
        <Button variant="ghost" disabled={submitting} onClick={() => requestClose(close)}>Cancel</Button>
        <Button icon="play" disabled={submitting} onClick={verify}>{submitting ? "Verifying…" : "Run & verify"}</Button>
      </div>
      {error && <div className="auth-error" role="alert"><Icon name="shield" size={15} />{error}</div>}
      <small className="hint">Evaluation-1 demo: the verifier is simulated locally. Backend judge can be connected later.</small>
    </>
  );
}

function CodingModal(props) {
  return (
    <Modal onClose={props.close} labelledBy="coding-title" size="lg">
      <CodingBody {...props} />
    </Modal>
  );
}

export default CodingModal;
