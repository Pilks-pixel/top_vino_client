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
      <main id="main" tabIndex={-1}>
        <Outlet />
      </main>
    </>
  );
}
