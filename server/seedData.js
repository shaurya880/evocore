/**
 * Seed data for the EVOCORE database. This is the single source of truth for the
 * activity catalog, quiz answer keys, rank table, reward store and demo leaderboard.
 * Catalog rows are re-applied on every server start, so edit values here (or in the DB).
 */
export const SETTINGS = {
  xp_per_level: "200",   // XP needed per level
  quiz_pass_ratio: "0.6", // share of correct answers needed to pass a quiz
};

export const RANKS = [
  [1, "Explorer", "Start your growth journey"],
  [5, "Learner", "Build consistent learning habits"],
  [10, "Achiever", "Complete meaningful challenges"],
  [15, "Creator", "Build and ship projects"],
  [20, "Innovator", "Turn skills into ideas"],
  [30, "Leader", "Help others grow"],
  [50, "Legend", "Become your best version"],
];

// id, title, type, xp, coins, quiz answer key (index of the correct option per question)
export const ACTIVITIES = [
  ["js", "Solve 3 JavaScript problems", "quiz", 150, 35, [1, 1, 0]],
  ["book", "Read 1 chapter of a technical book", "quiz", 100, 25, [1, 0]],
  ["code", "Solve a coding question", "coding", 120, 30, null],
  ["video", "Watch a tutorial and take notes", "quiz", 80, 20, [1]],
  ["html", "Solve 5 HTML/CSS challenges", "quiz", 200, 50, [1, 2, 0]],
];

// id, name, icon, cost in coins
export const REWARDS = [
  ["cafe", "Café Coupon", "coffee", 150],
  ["earbuds", "Student Earbuds", "headphones", 2500],
  ["bookstore", "Bookstore Voucher", "book", 500],
  ["food", "Food Coupon", "pizza", 250],
  ["course", "Dev Course Coupon", "code", 1000],
  ["mystery", "Mystery Box", "gift", 750],
];

// Demo competitors so the leaderboard is not empty. Real students are added on top of these.
export const DEMO_STUDENTS = [
  ["Aarav Mehta", 8450], ["Aanya Sharma", 7920], ["Kabir Singh", 6250], ["Sara Khan", 5980], ["Ishaan Patel", 5430],
];

export const DEMO_UNIVERSITIES = [
  ["IIT Bombay", 2850000], ["SRM University", 2350000], ["Chitkara University", 1980000],
  ["VIT University", 1650000], ["Manipal University", 1450000], ["NIT Kurukshetra", 1250000],
];
