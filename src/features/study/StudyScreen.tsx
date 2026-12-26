import { lazy, Suspense } from "react";

const StudyPrototype =
  import.meta.env.DEV && import.meta.env.MODE === "library-prototype"
    ? lazy(() =>
        import("../library/LibraryPrototype").then(module => ({
          default: module.StudyPrototype,
        })),
      )
    : null;

export function StudyScreen() {
  if (StudyPrototype) {
    return (
      <Suspense fallback={null}>
        <StudyPrototype />
      </Suspense>
    );
  }

  return (
    <>
      <h1>Study</h1>
      <p>Cards ready to study will appear here.</p>
    </>
  );
}
