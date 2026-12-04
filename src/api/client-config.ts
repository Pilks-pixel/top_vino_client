import type { CreateClientConfig } from "./generated/client.gen";

// Wired in through `runtimeConfigPath` in openapi-ts.config.ts, so every SDK call and query option uses it.
export const createClientConfig: CreateClientConfig = config => ({
  ...config,
  // Every app operation returns JSON, so parse and validate success bodies
  // as JSON whatever the Content-Type says. An SPA fallback page or a body
  // without a header then fails the contract instead of reaching the cache.
  // The backend's own pages (getRoot, getApiReference, getRobotsGuidance)
  // need `parseAs: "text"` per call.
  parseAs: "json",
});
