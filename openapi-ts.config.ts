import { defineConfig } from "@hey-api/openapi-ts";

export default defineConfig({
  input: "backend.openapi.json",
  output: { path: "src/api/generated" },
  plugins: [
    "@hey-api/typescript",
    { name: "@hey-api/client-fetch", baseUrl: "/api" },
    "zod",
    { name: "@hey-api/sdk", validator: { response: "zod" } },
    "@tanstack/react-query",
  ],
});
