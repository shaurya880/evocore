/**
 * Client for Evo's chat endpoint (POST /api/chat). The Gemini API key lives on the server, so there is
 * nothing to configure here: a signed-in student just sends messages. The reply streams back as
 * server-sent events so text appears as it is generated.
 */
import { authHeader } from "./api";

/** Keys pasted into the chat panel by earlier versions are no longer used; remove any that were saved. */
try { localStorage.removeItem("evocore-gemini-key"); } catch { /* storage unavailable */ }

export class GeminiError extends Error {
  constructor(message, { status, code } = {}) {
    super(message);
    this.name = "GeminiError";
    this.status = status;
    this.code = code;
  }
}

const GENERIC = "Evo is taking a break right now. Please try again in a little while.";

/**
 * Sends the conversation and calls onToken(textChunk) as the reply streams in.
 * @param {{role: "user"|"model", text: string}[]} history
 * @param {{page?: string, university?: string, year?: string, branch?: string, specialization?: string}} context
 * @returns {Promise<string>} the full reply text
 */
export async function streamChat({ history, context, signal, onToken }) {
  let response;
  try {
    response = await fetch("/api/chat", {
      method: "POST",
      signal,
      headers: { "Content-Type": "application/json", ...authHeader() },
      body: JSON.stringify({ history, context }),
    });
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new GeminiError("Couldn't reach Evo. Check your internet connection.", { code: "NETWORK" });
  }

  if (!response.ok) {
    let error = null;
    try { error = (await response.json())?.error; } catch { /* non-JSON error body */ }
    if (response.status === 401) throw new GeminiError("Your session expired. Please log in again.", { status: 401, code: "UNAUTHENTICATED" });
    throw new GeminiError(error?.message || GENERIC, { status: response.status, code: error?.code });
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let full = "";
  let blocked = "";

  function handleEvent(raw) {
    const data = raw.split("\n").filter((line) => line.startsWith("data:")).map((line) => line.slice(5).trim()).join("");
    if (!data || data === "[DONE]") return;
    let json;
    try { json = JSON.parse(data); } catch { return; }
    if (json.promptFeedback?.blockReason) blocked = "That message was blocked by Gemini's safety filters. Try rephrasing it.";
    const candidate = json.candidates?.[0];
    const text = candidate?.content?.parts?.map((part) => part.text || "").join("") || "";
    if (text) { full += text; onToken?.(text); }
    if (candidate?.finishReason === "SAFETY" && !full) blocked = "Gemini couldn't answer that one. Try asking it differently.";
  }

  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, "\n");
    let boundary;
    while ((boundary = buffer.indexOf("\n\n")) >= 0) {
      handleEvent(buffer.slice(0, boundary));
      buffer = buffer.slice(boundary + 2);
    }
  }
  if (buffer.trim()) handleEvent(buffer);

  if (!full && blocked) throw new GeminiError(blocked, { code: "BLOCKED" });
  if (!full) throw new GeminiError("Gemini sent back an empty reply. Try again.", { code: "EMPTY" });
  return full;
}
