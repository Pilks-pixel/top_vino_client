import { lazy, Suspense } from "react";

const LibraryPrototype =
  import.meta.env.DEV && import.meta.env.MODE === "library-prototype"
    ? lazy(() => import("./LibraryPrototype"))
    : null;

export function LibraryScreen() {
  if (LibraryPrototype) {
    return (
      <Suspense fallback={null}>
        <LibraryPrototype />
      </Suspense>
    );
  }

  return (
    <>
      <h1>Library</h1>
      <p>Your decks will appear here.</p>
    </>
  );
}
