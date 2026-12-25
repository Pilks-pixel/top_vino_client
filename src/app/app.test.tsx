import { Link, createMemoryHistory } from "@tanstack/react-router";
import { render, screen } from "@testing-library/react";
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

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

beforeEach(() => {
  client.setConfig({ baseUrl: "http://localhost/api" });
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => json(profile)),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("app shell", () => {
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
        .mockResolvedValueOnce(json(profile)),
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
      .mockRejectedValueOnce(new TypeError("Offline"))
      .mockResolvedValueOnce(json({ success: true }))
      .mockResolvedValueOnce(json({ user: { id: nextProfile.data.id } }))
      .mockResolvedValueOnce(json(nextProfile));
    vi.stubGlobal("fetch", fetch);

    const user = userEvent.setup();
    render(<App history={createMemoryHistory({ initialEntries: ["/"] })} />);
    expect(
      await screen.findByRole("heading", { name: "Library" }),
    ).toBeVisible();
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
      2,
      "/api/auth/sign-out",
      expect.objectContaining({ method: "POST" }),
    );
    expect(fetch).toHaveBeenNthCalledWith(
      4,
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
