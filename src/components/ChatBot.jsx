import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import Icon from "./Icon";
import ChatMarkdown from "./ChatMarkdown";
import useGeminiChat from "../hooks/useGeminiChat";

const SUGGESTIONS = [
  "Explain let vs const in JavaScript",
  "Make me a 3-day study plan",
  "How do I earn XP faster?",
  "Quiz me on HTML & CSS",
  "Make a quiz of 10 questions on Java inheritance",
];

/** Evo opens straight to the conversation: the server holds the Gemini key and builds the prompt from the student's account. */
export default function ChatBot({ user, page }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const listRef = useRef(null);
  const inputRef = useRef(null);
  const launcherRef = useRef(null);
  const navigate = useNavigate();

  const context = useMemo(
    () => ({ page, university: user.university, year: user.year, branch: user.branch, specialization: user.specialization }),
    [page, user.university, user.year, user.branch, user.specialization],
  );
  const { messages, busy, send, stop, clear, retry } = useGeminiChat(context);

  // Keep the newest text in view while a reply streams in.
  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages, open]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => {
      if (event.key === "Escape") { setOpen(false); launcherRef.current?.focus(); }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  /** Leaves the chat open state alone on desktop but closes it so the quiz screen isn't covered (small screens). */
  function openQuiz(path) {
    setOpen(false);
    navigate(path);
  }

  function submit(event) {
    event.preventDefault();
    if (!draft.trim() || busy) return;
    send(draft);
    setDraft("");
  }

  function onInputKey(event) {
    if (event.key === "Enter" && !event.shiftKey) submit(event);
  }

  function autosize(event) {
    setDraft(event.target.value);
    event.target.style.height = "auto";
    event.target.style.height = `${Math.min(event.target.scrollHeight, 120)}px`;
  }

  return (
    <>
      <button ref={launcherRef} type="button" className={`chat-launcher${open ? " is-open" : ""}`} onClick={() => setOpen((value) => !value)}
        aria-label={open ? "Close Evo assistant" : "Open Evo assistant"} aria-expanded={open} aria-controls="evo-chat">
        <Icon name={open ? "close" : "sparkles"} size={22} />
      </button>

      {open && (
        <section id="evo-chat" className="chat-panel" role="dialog" aria-label="Evo assistant">
          <header className="chat-head">
            <span className="chat-avatar"><Icon name="bot" size={18} /></span>
            <div className="chat-title">
              <b>Evo</b>
              <small>Study mentor · Powered by Gemini</small>
            </div>
            <button type="button" className="icon-btn" onClick={clear} disabled={!messages.length} aria-label="Clear conversation" title="Clear conversation"><Icon name="eraser" size={15} /></button>
            <button type="button" className="icon-btn" onClick={() => { setOpen(false); launcherRef.current?.focus(); }} aria-label="Close chat"><Icon name="close" size={15} /></button>
          </header>

          <div className="chat-messages" ref={listRef} role="log" aria-live="polite" aria-label="Conversation">
            {!messages.length && (
              <div className="chat-welcome">
                <h3>Hi{user.name ? `, ${user.name.split(" ")[0]}` : ""}! I'm Evo.</h3>
                <p>Ask me about code, your studies, or how to level up faster.</p>
                <div className="chat-suggestions">
                  {SUGGESTIONS.map((text) => (
                    <button type="button" key={text} onClick={() => send(text)} disabled={busy}>{text}</button>
                  ))}
                </div>
              </div>
            )}
            {messages.map((message) => (
              <div key={message.id} className={`chat-row ${message.role === "user" ? "from-user" : "from-bot"}${message.error ? " is-error" : ""}`}>
                <div className="chat-bubble">
                  {message.role === "user" || message.error
                    ? <p>{message.text}</p>
                    : message.text
                      ? <ChatMarkdown text={message.text} />
                      : <span className="chat-typing" aria-label="Evo is typing"><i /><i /><i /></span>}
                  {message.quiz && (
                    <div className="chat-quiz" role="group" aria-label="Generated quiz">
                      <div className="chat-quiz-info">
                        <Icon name="brain" size={16} />
                        <span><b>{message.quiz.title}</b><small>{message.quiz.questionCount} questions · {message.quiz.difficulty}</small></span>
                      </div>
                      <div className="chat-quiz-actions">
                        <button type="button" className="chat-quiz-start" onClick={() => openQuiz(`/app/quiz-hub/${message.quiz.id}`)}>Start Generated Quiz</button>
                        <button type="button" className="chat-quiz-link" onClick={() => openQuiz("/app/quiz-hub")}>Open Quiz Hub</button>
                      </div>
                    </div>
                  )}
                  {message.error && message.retryText && (
                    <button type="button" className="chat-retry" onClick={() => retry(message)}>Try again</button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <form className="chat-compose" onSubmit={submit}>
            <label className="sr-only" htmlFor="chat-input">Message Evo</label>
            <textarea id="chat-input" ref={inputRef} rows={1} value={draft} onChange={autosize} onKeyDown={onInputKey} placeholder="Ask Evo anything…" maxLength={2000} />
            {busy ? (
              <button type="button" className="icon-btn chat-send is-stop" onClick={stop} aria-label="Stop generating"><Icon name="stop" size={15} /></button>
            ) : (
              <button type="submit" className="chat-send" disabled={!draft.trim()} aria-label="Send message"><Icon name="send" size={16} /></button>
            )}
          </form>
          <p className="chat-foot">Evo can make mistakes. Double-check important answers.</p>
        </section>
      )}
    </>
  );
}
