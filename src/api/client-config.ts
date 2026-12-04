import type { CreateClientConfig } from "./generated/client.gen";

// Wired in through `runtimeConfigPath` in openapi-ts.config.ts, so every SDK call and query option uses it.
export const createClientConfig: CreateClientConfig = config => ({
  ...config,
  // Force JSON parsing even for mislabeled responses or HTML from the SPA fallback.
  // Callers of getRoot, getApiReference, and getRobotsGuidance use parseAs: "text".
  parseAs: "json",
});
