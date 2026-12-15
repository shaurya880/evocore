/** Picks a card icon for a quiz from its topic (a visual hint only: the quiz content itself comes from Gemini). */
export function quizIcon(topic = "") {
  const text = topic.toLowerCase();
  if (/\b(sql|database|mongo|postgres|mysql|nosql)\b/.test(text)) return "package";
  if (/\b(react|css|html|frontend|web|ui|ux|design)\b/.test(text)) return "layers";
  if (/\b(java|python|javascript|typescript|c\+\+|c#|rust|go|code|coding|programming|algorithm|oop)\b/.test(text)) return "code";
  if (/\b(ai|ml|machine|neural|data|science|math|statistics)\b/.test(text)) return "science";
  if (/\b(security|network|cyber|crypto)\b/.test(text)) return "shield";
  return "brain";
}

/** A fresh random id for one attempt; the server uses it so re-sending a submission can never pay twice. */
export function newAttemptKey() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) return crypto.randomUUID();
  return `a${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
}
