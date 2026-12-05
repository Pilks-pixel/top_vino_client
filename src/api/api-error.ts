import type { ValidationErrorDetails } from "./generated/types.gen";
import { zErrorResponse } from "./generated/zod.gen";

const kindsByStatus: Partial<Record<number, ApiErrorKind>> = {
  401: "unauthenticated",
  403: "forbidden",
  404: "not-found",
  409: "conflict",
  429: "rate-limited",
};

export type ApiErrorKind =
  | "unauthenticated"
  | "forbidden"
  | "not-found"
  | "conflict"
  | "rate-limited"
  | "bad-request"
  | "unavailable"
  | "network"
  | "contract";

function classifyFailure(response: Response | undefined): ApiErrorKind {
  if (!response) return "network";
  if (response.ok) return "contract";
  if (response.status >= 500) return "unavailable";
  return kindsByStatus[response.status] ?? "bad-request";
}

export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly status: number | undefined;
  readonly details: ValidationErrorDetails | undefined;

  constructor(cause: unknown, response?: Response) {
    const envelope =
      response && !response.ok
        ? zErrorResponse.safeParse(cause).data
        : undefined;
    super(envelope?.message ?? "The API request failed.", { cause });
    this.name = "ApiError";
    this.kind = classifyFailure(response);
    this.status = response?.status;
    this.details = envelope?.details;
  }
}
