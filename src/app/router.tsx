import type { QueryClient } from "@tanstack/react-query";
import {
  type RouterHistory,
  createRootRouteWithContext,
  createRoute,
  createRouter,
} from "@tanstack/react-router";

import { LibraryScreen } from "../features/library/LibraryScreen";
import { StudyScreen } from "../features/study/StudyScreen";
import { AppShell } from "./AppShell";

export type RouterContext = { queryClient: QueryClient };

const rootRoute = createRootRouteWithContext<RouterContext>()({
  component: AppShell,
});

const studyRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: StudyScreen,
});

const libraryRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/library",
  component: LibraryScreen,
});

const routeTree = rootRoute.addChildren([studyRoute, libraryRoute]);

export const createAppRouter = (
  queryClient: QueryClient,
  history?: RouterHistory,
) => createRouter({ routeTree, context: { queryClient }, history });

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof createAppRouter>;
  }
}
