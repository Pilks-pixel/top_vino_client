import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    mode === "library-prototype" && {
      name: "library-prototype-session",
      configureServer(server) {
        server.middlewares.use((request, response, next) => {
          if (request.method === "GET" && request.url === "/api/user/me") {
            response.setHeader("Content-Type", "application/json");
            response.end(
              JSON.stringify({
                success: true,
                data: {
                  id: "prototype-learner",
                  email: "learner@example.test",
                  name: null,
                  subscriptionType: "FREE",
                },
              }),
            );
            return;
          }
          if (
            request.method === "POST" &&
            request.url === "/api/auth/sign-out"
          ) {
            response.setHeader("Content-Type", "application/json");
            response.end('{"success":true}');
            return;
          }
          next();
        });
      },
    },
  ],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test-setup.ts"],
    exclude: ["node_modules", "dist", "e2e", ".vercel"],
  },
}));
