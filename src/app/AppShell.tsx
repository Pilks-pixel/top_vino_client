import { Link, Outlet, useRouteContext } from "@tanstack/react-router";

export function AppShell() {
  const { email, onSignOut } = useRouteContext({ from: "__root__" });
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header>
        <span className="brand">Top Vino</span>
        <nav aria-label="Primary">
          <Link to="/study">Study</Link>
          <Link to="/library">Library</Link>
        </nav>
        <div className="account">
          <span>{email}</span>
          <button onClick={onSignOut}>Sign out</button>
        </div>
      </header>
      {/* shortcut: route changes don't move focus to #main or set
          document.title, so screen-reader users get no cue the screen
          changed. Add both as features give screens real content. */}
      <main id="main" tabIndex={-1}>
        <Outlet />
      </main>
    </>
  );
}
