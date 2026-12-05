import { z } from "zod";

import { ApiError } from "../../api/api-error";
import { getRequestorProfile } from "../../api/generated";

const requestTimeoutMs = 20_000;
const signInResponse = z.object({ user: z.object({ id: z.string() }) });
const signOutResponse = z.object({ success: z.literal(true) });

export async function checkProfile(signal: AbortSignal) {
  try {
    const { data } = await getRequestorProfile({
      cache: "no-store",
      credentials: "same-origin",
      signal: AbortSignal.any([signal, AbortSignal.timeout(requestTimeoutMs)]),
    });
    return data.data;
  } catch (error) {
    if (error instanceof ApiError && error.kind === "unauthenticated") {
      return null;
    }
    throw error;
  }
}

async function postAuth(path: string, body: object): Promise<unknown> {
  const response = await fetch(`/api/auth/${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(requestTimeoutMs),
    body: JSON.stringify(body),
  });

  if (!response.ok) throw new ApiError(undefined, response);
  return response.json();
}

export async function signIn(email: string, password: string) {
  const result = await postAuth("sign-in/email", { email, password });
  signInResponse.parse(result);
}

export async function signOut() {
  const result = await postAuth("sign-out", {});
  signOutResponse.parse(result);
}
