import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

// The browser reaches the QoreChain REST API at the same-origin path /lcd. In dev and
// preview, this server forwards /lcd/* to QORE_REST_PROXY_TARGET (default: Diana testnet).
// In production, vercel.json rewrites /lcd/* to the same API. (The public testnet REST API
// now also sends Access-Control-Allow-Origin: *, but the same-origin route does not depend on it.)
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, ".", "");
  const target = env.QORE_REST_PROXY_TARGET || "https://api-testnet.qore.host";
  const proxy = {
    "/lcd": { target, changeOrigin: true, rewrite: (p: string) => p.replace(/^\/lcd/, "") },
  };
  return {
    plugins: [react()],
    server: { port: 5173, proxy },
    preview: { proxy },
  };
});
