import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

const localApi = "http://localhost:8000";

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      // The backend expects the full auth path, so match it first.
      "^/api/auth(?:/|\\?|$)": localApi,
      "^/api(?:/|\\?|$)": {
        target: localApi,
        rewrite: path => path.replace(/^\/api\/?/, "/"),
      },
    },
  },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test-setup.ts"],
    exclude: ["node_modules", "dist", "e2e", ".vercel", ".agents/skills/**"],
  },
});
