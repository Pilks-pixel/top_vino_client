import { Link, createMemoryHistory } from "@tanstack/react-router";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { client } from "../api/generated/client.gen";
import { App } from "./App";
import * as queryClientModule from "./query-client";

const profile = {
  success: true,
  data: {
    id: "learner",
    email: "learner@example.test",
    name: null,
    subscriptionType: "FREE",
  },
};
const emptyDeckList = { success: true, data: [] };
const deck = {
  id: "c36db148-a1f9-4bfc-b252-000000000001",
  userId: "learner",
  name: "Rioja",
  topic: null,
  isPublic: false,
  lastReviewedAt: null,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};
const firstPrompt = {
  id: "c36db148-a1f9-4bfc-b252-000000000002",
  deckId: deck.id,
  deckName: deck.name,
  question: "Where is Rioja?",
};
const queuePage = (
  cards: Array<typeof firstPrompt>,
  nextCursor: string | null = null,
) =>
  json({
    success: true,
    data: { cards, nextCursor, hasStudyMaterial: cards.length > 0 },
  });

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

beforeEach(() => {
  client.setConfig({ baseUrl: "http://localhost/api" });
  vi.stubGlobal(
    "fetch",
    vi.fn(async (request: Request) => {
      if (request.url.endsWith("/deck")) return json(emptyDeckList);
      if (new URL(request.url).pathname.endsWith("/review/queue"))
        return queuePage([]);
      return json(profile);
    }),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("app shell", () => {
  it("takes a learner without study material to the empty Library", async () => {
    render(<App history={createMemoryHistory({ initialEntries: ["/"] })} />);

    expect(await screen.findByText("You have no decks yet.")).toBeVisible();
    expect(screen.getByRole("link", { name: "Create deck" })).toBeVisible();
  });

  it("takes a returning learner to Study without fetching the Library", async () => {
    const fetch = vi.fn(async (request: Request) => {
      const { pathname, searchParams } = new URL(request.url);
      if (pathname === "/api/user/me") return json(profile);
      expect(pathname).toBe("/api/review/queue");
      expect(searchParams.has("deckId")).toBe(false);
      return json({
        success: true,
        data: { cards: [], nextCursor: null, hasStudyMaterial: true },
      });
    });
    vi.stubGlobal("fetch", fetch);
    render(<App history={createMemoryHistory({ initialEntries: ["/"] })} />);

    expect(await screen.findByRole("heading", { name: "Study" })).toBeVisible();
    expect(
      screen.getByText("No cards are ready to study right now."),
    ).toBeVisible();
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it("preloads the saved Deck through its Library link and opens its first study prompt", async () => {
    const fetch = vi.fn(async (request: Request) => {
      const { pathname, searchParams } = new URL(request.url);
      switch (pathname) {
        case "/api/user/me":
          return json(profile);
        case "/api/deck":
          return json({ success: true, data: [deck] });
        case `/api/deck/${deck.id}`:
          return json({ success: true, data: deck });
        case `/api/deck/${deck.id}/cards`:
          return json({ success: true, data: [] });
        case "/api/review/queue":
          expect(searchParams.get("deckId")).toBe(deck.id);
          expect(searchParams.get("timeZone")).toBe(
            Intl.DateTimeFormat().resolvedOptions().timeZone,
          );
          return queuePage([
            firstPrompt,
            {
              ...firstPrompt,
              id: "c36db148-a1f9-4bfc-b252-000000000003",
              question: "What is Tempranillo?",
            },
          ]);
        default:
          throw new Error(`Unexpected request: ${pathname}`);
      }
    });
    vi.stubGlobal("fetch", fetch);
    const user = userEvent.setup();
    render(
      <App history={createMemoryHistory({ initialEntries: ["/library"] })} />,
    );

    const deckLink = await screen.findByRole("link", { name: deck.name });
    const deckRequests = () =>
      fetch.mock.calls.filter(
        ([request]) => new URL(request.url).pathname === `/api/deck/${deck.id}`,
      );
    await user.hover(deckLink);
    await waitFor(() => expect(deckRequests()).toHaveLength(1));
    await user.click(deckLink);
    expect(
      await screen.findByRole("heading", { name: deck.name }),
    ).toBeVisible();
    expect(deckRequests()).toHaveLength(1);
    await user.click(screen.getByRole("link", { name: "Study now" }));
    expect(await screen.findByText(firstPrompt.question)).toBeVisible();
    expect(screen.queryByText("What is Tempranillo?")).not.toBeInTheDocument();
  });

  it("prefetches exactly the next batch without changing the displayed prompt", async () => {
    const fetch = vi.fn(async (request: Request) => {
      const { pathname, searchParams } = new URL(request.url);
      if (pathname === "/api/user/me") return json(profile);
      expect(pathname).toBe("/api/review/queue");
      expect(searchParams.get("deckId")).toBe(deck.id);
      const cursor = searchParams.get("cursor");
      if (!cursor) return queuePage([firstPrompt], "next-batch");
      expect(cursor).toBe("next-batch");
      return queuePage(
        [
          {
            ...firstPrompt,
            id: "c36db148-a1f9-4bfc-b252-000000000003",
            question: "What is Tempranillo?",
          },
        ],
        "do-not-prefetch-this-batch",
      );
    });
    vi.stubGlobal("fetch", fetch);
    render(
      <App
        history={createMemoryHistory({ initialEntries: [`/study/${deck.id}`] })}
      />,
    );

    expect(await screen.findByText(firstPrompt.question)).toBeVisible();
    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(3));
    expect(screen.queryByText("What is Tempranillo?")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /next/i }),
    ).not.toBeInTheDocument();
  });

  it("distinguishes loading, a network failure, and an empty study queue after retry", async () => {
    const queryClient = queryClientModule.createAppQueryClient();
    queryClient.setDefaultOptions({ queries: { retry: false } });
    vi.spyOn(queryClientModule, "createAppQueryClient").mockReturnValue(
      queryClient,
    );
    let failRequest!: (error: Error) => void;
    const pending = new Promise<Response>((_, reject) => {
      failRequest = reject;
    });
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(json(profile))
        .mockReturnValueOnce(pending)
        .mockResolvedValueOnce(queuePage([])),
    );
    render(
      <App
        history={createMemoryHistory({ initialEntries: [`/study/${deck.id}`] })}
      />,
    );

    expect(await screen.findByText("Loading study cards…")).toBeVisible();
    failRequest(new TypeError("Offline"));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not load study cards",
    );

    await userEvent.click(
      screen.getByRole("button", { name: "Retry loading study cards" }),
    );
    expect(
      await screen.findByText("No cards are ready to study right now."),
    ).toBeVisible();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it.each([200, 403])(
    "handles signed-in Deck deep links with a %s response",
    async status => {
      const fetch = vi.fn(async (request: Request) => {
        switch (new URL(request.url).pathname) {
          case "/api/user/me":
            return json(profile);
          case `/api/deck/${deck.id}`:
            return json({ success: true, data: deck }, status);
          case `/api/deck/${deck.id}/cards`:
            return json({ success: true, data: [] });
          default:
            throw new Error(`Unexpected request: ${request.url}`);
        }
      });
      vi.stubGlobal("fetch", fetch);
      render(
        <App
          history={createMemoryHistory({
            initialEntries: [`/library/decks/${deck.id}`],
          })}
        />,
      );

      if (status === 200) {
        expect(
          await screen.findByRole("heading", { name: deck.name }),
        ).toBeVisible();
        expect(screen.getByRole("link", { name: "Study now" })).toBeVisible();
      } else {
        expect(await screen.findByRole("alert")).toHaveTextContent(
          "This deck is unavailable",
        );
        expect(
          screen.queryByRole("heading", { name: deck.name }),
        ).not.toBeInTheDocument();
        expect(
          screen.queryByRole("link", { name: "Study now" }),
        ).not.toBeInTheDocument();
        expect(fetch).toHaveBeenCalledTimes(2);
      }
    },
  );

  it("keeps the deck name when saving a private Deck fails", async () => {
    const fetch = vi.fn(async (request: Request) => {
      if (request.url.endsWith("/user/me")) return json(profile);
      expect(request.url).toBe("http://localhost/api/deck");
      if (request.method === "GET") return json(emptyDeckList);
      expect(await request.json()).toEqual({ name: "Rioja", isPublic: false });
      return json({}, 500);
    });
    vi.stubGlobal("fetch", fetch);
    const user = userEvent.setup();
    render(
      <App history={createMemoryHistory({ initialEntries: ["/library"] })} />,
    );

    await user.click(await screen.findByRole("link", { name: "Create deck" }));
    const name = screen.getByRole("textbox", { name: "Deck name" });
    await user.type(name, " Rioja ");
    await user.click(screen.getByRole("button", { name: "Save deck" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not save the deck",
    );
    expect(name).toHaveValue(" Rioja ");
    expect(
      fetch.mock.calls.filter(([request]) => request.method === "POST"),
    ).toHaveLength(1);
  });

  it("holds a protected deep link until the profile check resolves", async () => {
    let finishCheck!: (response: Response) => void;
    const pending = new Promise<Response>(resolve => {
      finishCheck = resolve;
    });
    vi.stubGlobal("fetch", () => pending);
    render(
      <App history={createMemoryHistory({ initialEntries: ["/library"] })} />,
    );

    expect(screen.getByRole("status")).toHaveTextContent(
      "Checking your session",
    );
    expect(screen.queryByRole("heading", { name: "Library" })).toBeNull();

    finishCheck(json({}, 401));
    expect(
      await screen.findByRole("heading", { name: "Sign in" }),
    ).toBeVisible();
  });

  it("offers a retry when the profile API is unavailable", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValueOnce(json({}, 503))
        .mockResolvedValueOnce(json(profile))
        .mockResolvedValueOnce(json(emptyDeckList)),
    );
    render(
      <App history={createMemoryHistory({ initialEntries: ["/library"] })} />,
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not check your session",
    );
    expect(screen.queryByRole("heading", { name: "Library" })).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(
      await screen.findByRole("heading", { name: "Library" }),
    ).toBeVisible();
  });

  it("clears learner data on sign-out and checks the next account", async () => {
    const queryClient = queryClientModule.createAppQueryClient();
    vi.spyOn(queryClientModule, "createAppQueryClient").mockReturnValue(
      queryClient,
    );
    queryClient.setQueryData(["private-decks"], ["First learner deck"]);
    const nextProfile = {
      ...profile,
      data: {
        ...profile.data,
        id: "another-learner",
        email: "second@example.test",
      },
    };
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(json(profile))
      .mockResolvedValueOnce(json(emptyDeckList))
      .mockRejectedValueOnce(new TypeError("Offline"))
      .mockResolvedValueOnce(json({ success: true }))
      .mockResolvedValueOnce(json({ user: { id: nextProfile.data.id } }))
      .mockResolvedValueOnce(json(nextProfile))
      .mockResolvedValueOnce(json(emptyDeckList));
    vi.stubGlobal("fetch", fetch);

    const user = userEvent.setup();
    render(
      <App history={createMemoryHistory({ initialEntries: ["/library"] })} />,
    );
    expect(
      await screen.findByRole("heading", { name: "Library" }),
    ).toBeVisible();
    await screen.findByText("You have no decks yet.");
    await user.click(screen.getByRole("button", { name: "Sign out" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not confirm sign-out",
    );
    expect(screen.queryByRole("heading", { name: "Library" })).toBeNull();
    expect(queryClient.getQueryData(["private-decks"])).toBeUndefined();

    await user.click(screen.getByRole("button", { name: "Retry sign-out" }));
    await user.type(
      await screen.findByLabelText("Email"),
      nextProfile.data.email,
    );
    await user.type(screen.getByLabelText("Password"), "synthetic-password");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByText(nextProfile.data.email)).toBeVisible();
    expect(screen.queryByText(profile.data.email)).toBeNull();
    expect(fetch).toHaveBeenNthCalledWith(
      3,
      "/api/auth/sign-out",
      expect.objectContaining({ method: "POST" }),
    );
    expect(fetch).toHaveBeenNthCalledWith(
      5,
      "/api/auth/sign-in/email",
      expect.objectContaining({ method: "POST" }),
    );
  });

  it("loads a route and navigates to another through a typed link", async () => {
    render(
      <App history={createMemoryHistory({ initialEntries: ["/study"] })} />,
    );

    expect(await screen.findByRole("heading", { name: "Study" })).toBeVisible();
    await userEvent.click(screen.getByRole("link", { name: "Library" }));
    expect(
      await screen.findByRole("heading", { name: "Library" }),
    ).toBeVisible();
  });

  it("only accepts registered routes in links", () => {
    // @ts-expect-error "/nope" is not a registered route
    void (<Link to="/nope">Nope</Link>);
  });
});
