import { QueryClient } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ZodError } from "zod";

import { getRequestorProfile } from "./generated";
import { getRequestorProfileOptions } from "./generated/@tanstack/react-query.gen";
import { client } from "./generated/client.gen";

const jsonResponse = (body: unknown) =>
  new Response(JSON.stringify(body), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });

const validProfile = {
  success: true,
  data: {
    id: "user_1",
    email: "learner@example.com",
    name: null,
    subscriptionType: "FREE",
  },
};

// Violates the contract: `email` is not an email and `subscriptionType` is not a known tier.
const malformedProfile = {
  success: true,
  data: {
    id: "user_1",
    email: "not-an-email",
    name: null,
    subscriptionType: "GOLD",
  },
};

beforeEach(() => {
  // Node's Request rejects the relative `/api` base URL that browsers resolve.
  client.setConfig({ baseUrl: "http://localhost/api" });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("API contract boundary", () => {
  it("returns a response that matches the contract", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => jsonResponse(validProfile)),
    );

    const { data } = await getRequestorProfile({ throwOnError: true });

    expect(data).toEqual(validProfile);
  });

  it("rejects a malformed response at the SDK boundary", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => jsonResponse(malformedProfile)),
    );

    await expect(
      getRequestorProfile({ throwOnError: true }),
    ).rejects.toBeInstanceOf(ZodError);
  });

  it("never puts a malformed response into the Query cache", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => jsonResponse(malformedProfile)),
    );
    const queryClient = new QueryClient();
    const options = getRequestorProfileOptions();

    await expect(
      queryClient.fetchQuery({ ...options, retry: false }),
    ).rejects.toBeInstanceOf(ZodError);

    expect(queryClient.getQueryData(options.queryKey)).toBeUndefined();
  });

  it.each([
    [
      "an HTML page (SPA fallback)",
      () =>
        new Response("<!doctype html><title>Top Vino</title>", {
          status: 200,
          headers: { "Content-Type": "text/html" },
        }),
    ],
    [
      "a body without a Content-Type",
      () =>
        new Response(
          new TextEncoder().encode(JSON.stringify(malformedProfile)),
        ),
    ],
    ["an empty 204", () => new Response(null, { status: 204 })],
  ])("never caches %s returned as a success", async (_, response) => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => response()),
    );
    const queryClient = new QueryClient();
    const options = getRequestorProfileOptions();

    await expect(
      queryClient.fetchQuery({ ...options, retry: false }),
    ).rejects.toThrow();

    expect(queryClient.getQueryData(options.queryKey)).toBeUndefined();
  });
});
