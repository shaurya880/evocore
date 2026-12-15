import { defineConfig, loadEnv } from "vite";

// In development the React app calls /api/... and Vite forwards it to the Express server (npm run server).
// The API server reads PORT from .env, so the proxy reads the same file; otherwise a PORT set in .env
// would leave the proxy pointing at 3001 and every API call would fail with a 502.
export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, process.cwd(), ""), ...process.env };
  const apiPort = Number(env.PORT) || 3001;
  return {
    server: {
      proxy: { "/api": { target: `http://localhost:${apiPort}`, changeOrigin: true } },
    },
  };
});
