import {
  QueryClientProvider,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { type RouterHistory, RouterProvider } from "@tanstack/react-router";
import { type ReactNode, useState } from "react";

import { SignInScreen, checkProfile, signOut } from "../features/session";
import styles from "./AppShell.module.css";
import { createAppQueryClient } from "./query-client";
import { createAppRouter } from "./router";

function SessionScreen({ children }: { children: ReactNode }) {
  return (
    <>
      <header className={styles.header}>
        <span className="brand">Top Vino</span>
      </header>
      <main className={styles.main}>{children}</main>
    </>
  );
}

function SignedInApp({
  history,
  email,
  onSignOut,
}: {
  history?: RouterHistory;
  email: string;
  onSignOut: () => void;
}) {
  const queryClient = useQueryClient();
  const [router] = useState(() =>
    createAppRouter({ queryClient, email, onSignOut }, history),
  );
  return <RouterProvider router={router} />;
}

function SessionCheck({
  history,
  onSignOut,
}: {
  history?: RouterHistory;
  onSignOut: () => void;
}) {
  const profile = useQuery({
    queryKey: ["session-profile"],
    queryFn: ({ signal }) => checkProfile(signal),
    retry: false,
    networkMode: "always",
    staleTime: Infinity,
  });

  if (profile.isFetching || profile.isPending) {
    return (
      <SessionScreen>
        <p role="status">Checking your session…</p>
      </SessionScreen>
    );
  }
  if (profile.isError) {
    return (
      <SessionScreen>
        <p role="alert">Could not check your session.</p>
        <button onClick={() => void profile.refetch()}>Try again</button>
      </SessionScreen>
    );
  }
  if (!profile.data) {
    return (
      <SessionScreen>
        <SignInScreen onSignedIn={() => void profile.refetch()} />
      </SessionScreen>
    );
  }

  return (
    <SignedInApp
      history={history}
      email={profile.data.email}
      onSignOut={onSignOut}
    />
  );
}

function SessionGate({ history }: { history?: RouterHistory }) {
  const queryClient = useQueryClient();
  const [phase, setPhase] = useState<
    "check" | "signing-out" | "sign-out-failed" | "signed-out"
  >("check");

  async function endSession() {
    setPhase("signing-out");
    queryClient.clear();
    try {
      await signOut();
      setPhase("signed-out");
    } catch {
      setPhase("sign-out-failed");
    }
  }

  switch (phase) {
    case "check":
      return (
        <SessionCheck history={history} onSignOut={() => void endSession()} />
      );
    case "signing-out":
      return (
        <SessionScreen>
          <p role="status">Signing out…</p>
        </SessionScreen>
      );
    case "sign-out-failed":
      return (
        <SessionScreen>
          <p role="alert">Could not confirm sign-out.</p>
          <button onClick={() => void endSession()}>Retry sign-out</button>
        </SessionScreen>
      );
    case "signed-out":
      return (
        <SessionScreen>
          <SignInScreen onSignedIn={() => setPhase("check")} />
        </SessionScreen>
      );
  }
}

export function App({ history }: { history?: RouterHistory }) {
  const [queryClient] = useState(createAppQueryClient);

  return (
    <QueryClientProvider client={queryClient}>
      <SessionGate history={history} />
    </QueryClientProvider>
  );
}
