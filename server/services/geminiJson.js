/**
 * Shared "ask Gemini for structured JSON" call, used by the roadmap and quiz generators with the same
 * server-side GEMINI_API_KEY as the Evo chatbot. Errors become safe, student-facing HttpErrors: the key and
 * Google's raw error text are logged on the server and never sent to the browser.
 */
import { HttpError } from "../http.js";

/**
 * @param config      geminiConfig() result: { apiKey, model, baseUrl }
 * @param options     { prompt, schema, timeoutMs, retryDelayMs, noun, codePrefix, temperature, maxOutputTokens }
 * @returns the parsed JSON, or null when the model's reply wasn't valid JSON. A quick 5xx from Google is retried once.
 */
export async function askGeminiJson(config, options) {
  try {
    return await attempt(config, options);
  } catch (error) {
    if (!error.retryable) throw error;
    await new Promise((resolve) => setTimeout(resolve, options.retryDelayMs ?? 1500));
    return attempt(config, options);
  }
}

async function attempt(config, { prompt, schema, timeoutMs = 120000, noun = "generator", codePrefix = "GENERATOR", temperature = 0.6, maxOutputTokens = 16384 }) {
  const unavailable = () => new HttpError(503, `${codePrefix}_UNAVAILABLE`, `The ${noun} is unavailable right now. Please try again in a little while.`);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let response;
  try {
    response = await fetch(`${config.baseUrl}/models/${encodeURIComponent(config.model)}:generateContent`, {
      method: "POST",
      signal: controller.signal,
      headers: { "Content-Type": "application/json", "x-goog-api-key": config.apiKey },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { temperature, maxOutputTokens, responseMimeType: "application/json", responseSchema: schema },
      }),
    });
  } catch (error) {
    console.error(`${noun}: couldn't reach Gemini (${error.name === "AbortError" ? "timed out" : error.message}).`);
    throw unavailable();
  } finally {
    clearTimeout(timer);
  }
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    console.error(`${noun}: Gemini answered ${response.status}. ${detail.slice(0, 300)}`);
    if (response.status === 429) throw new HttpError(503, `${codePrefix}_BUSY`, `The ${noun} is busy right now. Please try again in a moment.`);
    throw Object.assign(unavailable(), { retryable: response.status >= 500 });
  }
  const data = await response.json().catch(() => null);
  const raw = data?.candidates?.[0]?.content?.parts?.filter((part) => !part.thought).map((part) => part.text || "").join("") ?? "";
  try { return JSON.parse(raw); } catch { return null; }
}
