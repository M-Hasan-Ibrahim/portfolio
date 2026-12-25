import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import githubPages from "./security/vite-plugin-pages.js";

export default defineConfig({
  base: "/",
  plugins: [react(), githubPages()],
});
