import { Link, Outlet } from "@tanstack/react-router";

export function AppShell() {
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header>
        <span className="brand">Top Vino</span>
        <nav aria-label="Primary">
          <Link to="/">Study</Link>
          <Link to="/library">Library</Link>
        </nav>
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
