import type { QueryClient } from "@tanstack/react-query";
import {
  type RouterHistory,
  Link,
  createRootRouteWithContext,
  createRoute,
  createRouter,
  redirect,
  useRouter,
} from "@tanstack/react-router";

import { CreateDeckScreen } from "../features/library/CreateDeckScreen";
import { DeckLoadFailure, DeckScreen } from "../features/library/DeckScreen";
import { deckDetailsOptions } from "../features/library/deck-query";
import { LibraryScreen } from "../features/library/LibraryScreen";
import { StudyScreen } from "../features/study/StudyScreen";
import { studyQueueOptions } from "../features/study/study-query";
import { AppShell } from "./AppShell";

export type RouterContext = {
  queryClient: QueryClient;
  email: string;
  onSignOut: () => void;
};

const rootRoute = createRootRouteWithContext<RouterContext>()({
  component: AppShell,
});

function RouteLoadError() {
  const router = useRouter();
  return (
    <div>
      <p role="alert">Could not load this page.</p>
      <button onClick={() => void router.invalidate()}>Try again</button>
      <Link to="/library">Go to Library</Link>
    </div>
  );
}

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  loader: async ({ context }) => {
    const queue = await context.queryClient.fetchQuery(studyQueueOptions());
    throw redirect({
      to: queue.data.hasStudyMaterial ? "/study" : "/library",
      replace: true,
    });
  },
  pendingComponent: () => <p role="status">Finding where to start…</p>,
});

const studyRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/study",
  component: () => <StudyScreen />,
});

const studyDeckRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/study/$deckId",
  component: function StudyDeckRoute() {
    const { deckId } = studyDeckRoute.useParams();
    return <StudyScreen deckId={deckId} />;
  },
});

const libraryRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/library",
  component: LibraryScreen,
});

const createDeckRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/library/new",
  component: CreateDeckScreen,
});

const deckRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/library/decks/$deckId",
  validateSearch: (search: Record<string, unknown>): { addCard?: boolean } => ({
    addCard: search.addCard === true ? true : undefined,
  }),
  loader: ({ context, params }) =>
    context.queryClient.fetchQuery(deckDetailsOptions(params.deckId)),
  pendingComponent: () => <p role="status">Loading deck…</p>,
  errorComponent: function DeckRouteError({ error }) {
    const router = useRouter();
    return (
      <DeckLoadFailure error={error} retry={() => void router.invalidate()} />
    );
  },
  component: function DeckRoute() {
    const { deckId } = deckRoute.useParams();
    const { addCard } = deckRoute.useSearch();
    return <DeckScreen deckId={deckId} addCard={Boolean(addCard)} />;
  },
});

const routeTree = rootRoute.addChildren([
  indexRoute,
  studyRoute,
  studyDeckRoute,
  libraryRoute,
  createDeckRoute,
  deckRoute,
]);

export const createAppRouter = (
  context: RouterContext,
  history?: RouterHistory,
) =>
  createRouter({
    routeTree,
    context,
    history,
    defaultPreloadStaleTime: 0,
    defaultErrorComponent: RouteLoadError,
  });

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof createAppRouter>;
  }
}
