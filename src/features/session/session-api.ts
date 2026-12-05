import { z } from "zod";

import { ApiError } from "../../api/api-error";
import { getRequestorProfile } from "../../api/generated";

const requestTimeout = 20_000;

export async function checkProfile(signal: AbortSignal) {
  try {
    const { data } = await getRequestorProfile({
      cache: "no-store",
      credentials: "same-origin",
      signal: AbortSignal.any([signal, AbortSignal.timeout(requestTimeout)]),
    });
    return data.data;
  } catch (error) {
    if (error instanceof ApiError && error.kind === "unauthenticated")
      return null;
    throw error;
  }
}

async function postAuth(path: string, body: object) {
  const response = await fetch(`/api/auth/${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(requestTimeout),
    body: JSON.stringify(body),
  });

  if (!response.ok) throw new ApiError(undefined, response);
  return response.json() as Promise<unknown>;
}

export async function signIn(email: string, password: string) {
  const result = await postAuth("sign-in/email", { email, password });
  z.object({ user: z.object({ id: z.string() }) }).parse(result);
}

export async function signOut() {
  const result = await postAuth("sign-out", {});
  z.object({ success: z.literal(true) }).parse(result);
}
