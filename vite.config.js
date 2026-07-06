import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// /imdb -> api.imdbapi.dev, server-side, so CORS never applies in the browser.
// The error handler surfaces the real upstream failure instead of a bare 500.
const proxy = {
  "/imdb": {
    target: "https://api.imdbapi.dev",
    changeOrigin: true,
    secure: true,
    rewrite: (p) => p.replace(/^\/imdb/, ""),
    configure: (proxyServer) => {
      proxyServer.on("proxyReq", (proxyReq) => {
        proxyReq.setHeader("accept", "application/json");
        proxyReq.setHeader("user-agent", "reelix-dev-proxy");
      });
      proxyServer.on("error", (err, _req, res) => {
        try {
          if (res && !res.headersSent) res.writeHead(502, { "Content-Type": "application/json" });
          res && res.end(JSON.stringify({ error: "proxy_upstream", message: String(err && err.message) }));
        } catch (_) {}
      });
    },
  },
};

export default defineConfig({
  plugins: [react()],
  server: { port: 5173, open: true, proxy },
  preview: { port: 4173, proxy },
});
