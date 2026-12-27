import type { ApiError } from "../../api/api-error";

export function saveError(item: "deck" | "card", error: ApiError) {
  const prefix = `Could not save the ${item}.`;
  switch (error.kind) {
    case "unauthenticated":
      return `${prefix} Your session has expired. Sign in again to continue.`;
    case "forbidden":
      return `${prefix} Your account does not have permission to make this change.`;
    case "not-found":
      return `${prefix} This deck is no longer available.`;
    case "rate-limited":
      return `${prefix} Wait a moment and try again.`;
    case "bad-request":
      return `${prefix} Check the fields and try again.`;
    case "network":
    case "contract":
      return `Could not confirm the ${item} was saved. Check your ${item === "deck" ? "Library" : "deck"} before trying again.`;
    default:
      return `${prefix} Try again.`;
  }
}
