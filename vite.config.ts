import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// GitHub Pages serves the site from /portfolio/, so every built link starts there.
export default defineConfig({
  plugins: [react()],
  base: "/portfolio/",
  server: { port: 5340, strictPort: true },
});
