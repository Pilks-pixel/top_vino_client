import { type FormEvent, useState } from "react";

import { ApiError } from "../../api/api-error";
import styles from "./SignInScreen.module.css";
import { signIn } from "./session-api";

export function SignInScreen({ onSignedIn }: { onSignedIn: () => void }) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    setIsSubmitting(true);
    setErrorMessage("");

    try {
      await signIn(String(values.get("email")), String(values.get("password")));
      form.reset();
      onSignedIn();
    } catch (error) {
      setErrorMessage(
        error instanceof ApiError && error.kind === "unauthenticated"
          ? "Check your email and password and try again."
          : "Could not sign in. Try again.",
      );
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <h1>Sign in</h1>
      <form className={styles.form} onSubmit={handleSubmit}>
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
        <button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Signing in…" : "Sign in"}
        </button>
        {errorMessage && <p role="alert">{errorMessage}</p>}
      </form>
    </>
  );
}
