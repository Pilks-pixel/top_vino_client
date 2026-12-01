import { Link, createMemoryHistory } from "@tanstack/react-router";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { App } from "./App";

describe("app shell", () => {
  it("loads a route and navigates to another through a typed link", async () => {
    render(<App history={createMemoryHistory({ initialEntries: ["/"] })} />);

    expect(
      await screen.findByRole("heading", { name: "Study" }),
    ).toBeInTheDocument();

    await userEvent.click(screen.getByRole("link", { name: "Library" }));

    expect(
      await screen.findByRole("heading", { name: "Library" }),
    ).toBeInTheDocument();
  });

  it("only accepts registered routes in links", () => {
    // @ts-expect-error "/nope" is not a registered route
    void (<Link to="/nope">Nope</Link>);
  });
});
