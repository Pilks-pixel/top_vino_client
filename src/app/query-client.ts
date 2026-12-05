import { QueryClient } from "@tanstack/react-query";

import { ApiError } from "../api/api-error";

export function createAppQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: (failureCount, error) =>
          failureCount < 3 &&
          error instanceof ApiError &&
          (error.kind === "network" || error.kind === "unavailable"),
      },
    },
  });
}
