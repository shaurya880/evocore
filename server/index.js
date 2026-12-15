import { loadEnv } from "./loadEnv.js";
loadEnv(); // reads .env so GEMINI_API_KEY, PORT, DB_PATH ... work without extra tooling

const port = Number(process.env.PORT) || 3001;
let db;
let createApp;
try {
  ({ createApp } = await import("./app.js"));
  const { openDb } = await import("./db.js");
  db = openDb();
} catch (error) {
  console.error("\nEVOCORE API could not start: the database failed to open.");
  console.error(`  ${error.code || error.name}: ${error.message}`);
  if (/better[-_]sqlite3|bindings|NODE_MODULE_VERSION|\.node\b/i.test(`${error.message}\n${error.stack}`)) {
    console.error("  The better-sqlite3 native module is missing or was built for another Node version.");
    console.error("  Fix: run `npm rebuild better-sqlite3` (or delete node_modules and run `npm install`).");
  }
  console.error("  DB_PATH:", process.env.DB_PATH || "server/data/evocore.db", "\n");
  process.exit(1);
}

const server = createApp(db).listen(port, () => console.log(`EVOCORE API listening on http://localhost:${port}`));
server.on("error", (error) => {
  if (error.code === "EADDRINUSE") console.error(`\nPort ${port} is already in use. Stop the other process or set PORT in .env (the Vite proxy reads the same value).\n`);
  else console.error(error);
  process.exit(1);
});

// Close the database cleanly so the WAL is checkpointed and the next start sees every write.
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => server.close(() => { db.close(); process.exit(0); }));
}
