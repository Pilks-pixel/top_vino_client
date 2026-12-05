import { ApiError } from "./api-error";
import {
  type Config,
  createClient as createFetchClient,
} from "./generated/client";

export function createClient(config: Config) {
  const client = createFetchClient(config);

  client.interceptors.response.use(response => {
    // The generated client skips validation for these empty responses.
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
  });
  client.interceptors.error.use(
    (cause, response) => new ApiError(cause, response),
  );

  return client;
}
