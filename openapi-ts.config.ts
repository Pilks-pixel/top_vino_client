import { defineConfig } from "@hey-api/openapi-ts";

export default defineConfig({
  input: "backend.openapi.json",
  output: { path: "src/api/generated" },
  plugins: [
    {
      name: "@hey-api/typescript",
      "~hooks": {
        events: {
          "symbol:register:before": ({ symbol }) => {
            // Keep the wire types available without using them as Query errors.
            if (
              symbol.meta?.resource === "operation" &&
              symbol.meta.role === "error"
            ) {
              symbol.meta.role = "error-body";
            }
          },
        },
      },
    },
    {
      name: "@hey-api/client-fetch",
      baseUrl: "/api",
      runtimeConfigPath: "./src/api/client-config",
      throwOnError: true,
      "~hooks": {
        events: {
          // Use the app factory so interceptors are installed as the SDK loads.
          "symbol:register:before": ({ symbol }) => {
            if (symbol.name === "createClient" && symbol.external) {
              symbol.external = "../client";
            }
          },
        },
      },
    },
    "zod",
    { name: "@hey-api/sdk", validator: { response: "zod" } },
    {
      name: "@tanstack/react-query",
      "~hooks": {
        events: {
          "symbol:register:before": ({ symbol }) => {
            if (
              symbol.name === "DefaultError" &&
              symbol.external === "@tanstack/react-query"
            ) {
              symbol.name = "ApiError";
              symbol.external = "../../api-error";
            }
          },
        },
      },
    },
  ],
});
