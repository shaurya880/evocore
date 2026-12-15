/** Small formatting helpers for the demo quest data ("1 / 3") and XP totals. */
export function formatXp(xp = 0) {
  if (xp >= 1000000) return `${(xp / 1000000).toFixed(2).replace(/\.?0+$/, "")}M XP`;
  return `${xp.toLocaleString()} XP`;
}

export function parseProgress(progress = "0 / 1") {
  const [done, total] = progress.split("/").map((part) => Number(part.trim()) || 0);
  const safeTotal = total || 1;
  return { done, total: safeTotal, percent: Math.min(100, Math.round((done / safeTotal) * 100)) };
}

export function getGreeting(date = new Date()) {
  const hour = date.getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function firstName(name = "") {
  return name.trim().split(/\s+/)[0] || "Student";
}
