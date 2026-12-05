import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Railway и Vercel: сайт в корне. GitHub Pages задаёт VITE_BASE=/neo/ в workflow.
export default defineConfig({
  plugins: [react()],
  base: process.env.VITE_BASE || "/",
  server: { proxy: { "/api": "http://localhost:3000" } },
});
