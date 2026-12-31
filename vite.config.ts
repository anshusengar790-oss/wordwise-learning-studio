import { defineConfig } from "vite";

export default defineConfig({
  base: "./",

  server: {
    proxy: {
      "/api": {
        target: "http://localhost:3001",
        changeOrigin: true,
      },
    },
  },

  build: {
    outDir: "dist",
    sourcemap: false,
    target: ["chrome87", "edge88", "firefox78", "safari14"],
  },
});
