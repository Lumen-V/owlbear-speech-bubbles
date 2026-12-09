import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  server: {
    cors: true,
    port: 5173,
  },
});
