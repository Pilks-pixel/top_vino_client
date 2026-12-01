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
  fetch: async (input, init) => {
    const response = await globalThis.fetch(input, init);
    // The generated client returns `{}` for an empty success without
    // validating it, and no operation in the contract returns one.
    if (
      response.ok &&
      (response.status === 204 ||
        response.headers.get("Content-Length") === "0")
    ) {
      throw new Error(
        `Empty ${response.status} response breaks the API contract`,
      );
    }
    return response;
  },
});
