import { useCallback, useEffect, useRef, useState } from "react";
import { useDispatch } from "react-redux";
import { GeminiError, streamChat } from "../services/gemini";
import { ApiError, runQuizCommand } from "../services/api";
import { quizAdded } from "../state/store";

const HISTORY_STORAGE = "evocore-chat";
const MAX_STORED = 40;   // messages kept in the browser
const MAX_SENT = 20;     // most recent messages sent to Gemini as context

function loadMessages() {
  try {
    const saved = JSON.parse(localStorage.getItem(HISTORY_STORAGE) || "[]");
    return Array.isArray(saved) ? saved.filter((m) => m && typeof m.text === "string" && !m.error) : [];
  } catch {
    return [];
  }
}

/** Resolves to { message, quiz } for a quiz command, or null when the message is ordinary chat (or the quiz API can't be used). */
async function quizCommand(text, signal) {
  try {
    const result = await runQuizCommand(text, signal);
    return result?.matched ? result : null;
  } catch (error) {
    if (error.name === "AbortError") throw error;
    // Quiz API missing (old server), signed out or offline: let the normal chat path answer or report it.
    if (error instanceof ApiError && (error.code === "NETWORK" || error.status === 404 || error.status === 401 || error.status === 0)) return null;
    throw error;
  }
}

let counter = 0;
const makeId = () => `${Date.now()}-${counter++}`;

/**
 * Chat state for the EVOCORE assistant: message list, streaming, stop/clear.
 * `context` (current page and study details) is sent with each message; the server adds the student's
 * account data and holds the Gemini key, so there is nothing for the student to set up.
 */
export default function useGeminiChat(context) {
  const dispatch = useDispatch();
  const [messages, setMessages] = useState(loadMessages);
  const [busy, setBusy] = useState(false);
  const abortRef = useRef(null);
  const contextRef = useRef(context);
  const messagesRef = useRef(messages);
  const busyRef = useRef(false);
  contextRef.current = context;
  messagesRef.current = messages;

  useEffect(() => {
    try { localStorage.setItem(HISTORY_STORAGE, JSON.stringify(messages.filter((m) => !m.error).slice(-MAX_STORED))); } catch { /* optional */ }
  }, [messages]);

  useEffect(() => () => abortRef.current?.abort(), []);

  const send = useCallback(async (rawText) => {
    const text = rawText.trim();
    if (!text || busyRef.current) return;
    const userMessage = { id: makeId(), role: "user", text };
    const replyId = makeId();
    // Leave out failed exchanges (an error reply and the question it answered) so roles keep alternating.
    const prior = messagesRef.current.filter((m, i, all) => !m.error && !all[i + 1]?.error);
    const history = [...prior, userMessage].slice(-MAX_SENT)
      .map((m) => ({ role: m.role, text: m.text }));
    // Gemini requires the first turn to come from the user.
    while (history.length && history[0].role !== "user") history.shift();

    setMessages((prev) => [...prev, userMessage, { id: replyId, role: "model", text: "", pending: true }]);
    busyRef.current = true;
    setBusy(true);
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      // "Make a quiz of 10 questions on Java inheritance": the quiz API recognises the command, has Gemini write the
      // quiz and saves it. Anything else (or a quiz API that isn't reachable) goes to Evo exactly as before.
      const quiz = await quizCommand(text, controller.signal);
      if (quiz) {
        if (quiz.quiz) dispatch(quizAdded(quiz.quiz));
        setMessages((prev) => prev.map((m) => m.id === replyId ? { ...m, text: quiz.message, pending: false, quiz: quiz.quiz ?? undefined } : m));
        return;
      }
      await streamChat({
        history, signal: controller.signal, context: contextRef.current,
        onToken: (chunk) => setMessages((prev) => prev.map((m) => m.id === replyId ? { ...m, text: m.text + chunk } : m)),
      });
      setMessages((prev) => prev.map((m) => m.id === replyId ? { ...m, pending: false } : m));
    } catch (error) {
      if (error.name === "AbortError") {
        // Stopped by the student: keep whatever arrived, drop the reply if nothing did.
        setMessages((prev) => prev.flatMap((m) => m.id !== replyId ? [m] : m.text ? [{ ...m, pending: false }] : []));
      } else {
        const message = error instanceof GeminiError || error instanceof ApiError ? error.message : "Something went wrong. Try again.";
        setMessages((prev) => prev.map((m) => m.id === replyId
          ? { id: replyId, role: "model", text: message, error: true, retryText: text } : m));
      }
    } finally {
      busyRef.current = false;
      setBusy(false);
      abortRef.current = null;
    }
  }, [dispatch]);

  const stop = useCallback(() => abortRef.current?.abort(), []);

  const clear = useCallback(() => {
    abortRef.current?.abort();
    setMessages([]);
  }, []);

  /** Drops a failed reply and its question, then asks again. */
  const retry = useCallback((errorMessage) => {
    if (busyRef.current) return;
    const current = messagesRef.current;
    const index = current.findIndex((m) => m.id === errorMessage.id);
    if (index < 1) return;
    const pruned = current.filter((_, i) => i !== index && i !== index - 1);
    messagesRef.current = pruned;   // send() reads the ref, so it sees the pruned list immediately
    setMessages(pruned);
    send(errorMessage.retryText);
  }, [send]);

  return { messages, busy, send, stop, clear, retry };
}
