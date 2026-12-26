import type { QueryClient } from "@tanstack/react-query";
import {
  type RouterHistory,
  createRootRouteWithContext,
  createRoute,
  createRouter,
  redirect,
} from "@tanstack/react-router";

import { CreateDeckScreen } from "../features/library/CreateDeckScreen";
import { DeckScreen } from "../features/library/DeckScreen";
import { LibraryScreen } from "../features/library/LibraryScreen";
import { StudyScreen } from "../features/study/StudyScreen";
import { AppShell } from "./AppShell";

export type RouterContext = {
  queryClient: QueryClient;
  email: string;
  onSignOut: () => void;
};

const rootRoute = createRootRouteWithContext<RouterContext>()({
  component: AppShell,
});

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  beforeLoad: () => {
    throw redirect({ to: "/library", replace: true });
  },
});

const studyRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/study",
  component: StudyScreen,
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
  component: function DeckRoute() {
    const { deckId } = deckRoute.useParams();
    const { addCard } = deckRoute.useSearch();
    return <DeckScreen deckId={deckId} addCard={Boolean(addCard)} />;
  },
});

const routeTree = rootRoute.addChildren([
  indexRoute,
  studyRoute,
  libraryRoute,
  createDeckRoute,
  deckRoute,
]);

export const createAppRouter = (
  context: RouterContext,
  history?: RouterHistory,
) => createRouter({ routeTree, context, history });

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof createAppRouter>;
  }
}
