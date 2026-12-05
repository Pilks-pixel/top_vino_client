import { type FormEvent, useState } from "react";

import { ApiError } from "../../api/api-error";
import { signIn } from "./session-api";

export function SignInScreen({ onSignedIn }: { onSignedIn: () => void }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    setPending(true);
    setError("");

    try {
      await signIn(String(values.get("email")), String(values.get("password")));
      form.reset();
      onSignedIn();
    } catch (error) {
      setError(
        error instanceof ApiError && error.kind === "unauthenticated"
          ? "Check your email and password and try again."
          : "Could not sign in. Try again.",
      );
      setPending(false);
    }
  }

  return (
    <>
      <h1>Sign in</h1>
      <form className="sign-in-form" onSubmit={submit}>
        <label>
          Email
          <input name="email" type="email" autoComplete="username" required />
        </label>
        <label>
          Password
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            required
          />
        </label>
        <button type="submit" disabled={pending}>
          {pending ? "Signing in…" : "Sign in"}
        </button>
        {error && <p role="alert">{error}</p>}
      </form>
    </>
  );
}
