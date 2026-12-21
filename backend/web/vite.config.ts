import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// build -> ../app/static (FastAPI phuc vu); dev: proxy /api -> backend :8000
export default defineConfig({
  plugins: [react()],
  build: { outDir: "../app/static", emptyOutDir: true },
  server: { proxy: { "/api": "http://localhost:8000" } },
});
