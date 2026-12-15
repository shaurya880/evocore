// Vercel serverless entry: the whole Express API runs as one function (see vercel.json for the /api rewrite).
// Vercel's filesystem is read-only except /tmp, so the SQLite file lives there. It is NOT durable: it is recreated
// (and re-seeded) when the function cold-starts. Set DB_PATH only if you mount real storage.
import { loadEnv } from "../server/loadEnv.js";
loadEnv();
process.env.DB_PATH ||= "/tmp/evocore.db";

const { createApp } = await import("../server/app.js");
const { openDb } = await import("../server/db.js");
const app = createApp(openDb());

export default app;
