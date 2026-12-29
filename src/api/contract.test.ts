import {
  afterEach,
  beforeEach,
  describe,
  expect,
  expectTypeOf,
  it,
  vi,
} from "vitest";
import { ZodError } from "zod";

import { createAppQueryClient } from "../app/query-client";
import { ApiError } from "./api-error";
import { getRequestorProfile } from "./generated";
import {
  getRequestorProfileOptions,
  listStudyQueueOptions,
} from "./generated/@tanstack/react-query.gen";
import { client } from "./generated/client.gen";

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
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

  it("rejects a malformed study queue success before caching its data", async () => {
    const fetch = vi.fn(async (_request: Request) =>
      jsonResponse({
        success: true,
        data: { cards: [], nextCursor: 42, hasStudyMaterial: true },
      }),
    );
    vi.stubGlobal("fetch", fetch);
    const queryClient = createAppQueryClient();
    const options = listStudyQueueOptions({ query: { timeZone: "UTC" } });

    try {
      await expect(queryClient.fetchQuery(options)).rejects.toMatchObject({
        kind: "contract",
        status: 200,
        cause: expect.any(ZodError),
      });
      expect(queryClient.getQueryState(options.queryKey)?.error).toBeInstanceOf(
        ApiError,
      );
      expect(queryClient.getQueryData(options.queryKey)).toBeUndefined();
      expect(fetch).toHaveBeenCalledTimes(1);
      expect(fetch.mock.calls[0]?.[0].url).toBe(
        "http://localhost/api/review/queue?timeZone=UTC",
      );
    } finally {
      queryClient.clear();
    }
  });

  const envelope = {
    success: false,
    status: "error",
    statusCode: 400,
    message: "Backend message",
    details: { errors: ["Backend detail"] },
  };
  const proxyBody = "<!doctype html><title>Proxy failure</title>";
  const networkError = new TypeError("fetch failed");

  it.each<{
    description: string;
    kind: ApiError["kind"];
    status: ApiError["status"];
    response: () => Response;
    cause: unknown;
    message?: string;
    details?: ApiError["details"];
    attempts?: number;
  }>([
    {
      description: "JSON data that violates the schema",
      kind: "contract",
      status: 200,
      response: () => jsonResponse(malformedProfile),
      cause: expect.any(ZodError),
    },
    {
      description: "an HTML success page",
      kind: "contract",
      status: 200,
      response: () =>
        new Response(proxyBody, { headers: { "Content-Type": "text/html" } }),
      cause: expect.any(SyntaxError),
    },
    {
      description: "malformed data without Content-Type",
      kind: "contract",
      status: 200,
      response: () =>
        new Response(
          new TextEncoder().encode(JSON.stringify(malformedProfile)),
        ),
      cause: expect.any(ZodError),
    },
    {
      description: "a 204 success",
      kind: "contract",
      status: 204,
      response: () => new Response(null, { status: 204 }),
      cause: expect.any(Error),
    },
    {
      description: "a success with Content-Length zero",
      kind: "contract",
      status: 200,
      response: () =>
        new Response(null, { headers: { "Content-Length": "0" } }),
      cause: expect.any(Error),
    },
    ...(
      [
        ["bad-request", 400],
        ["unauthenticated", 401],
        ["forbidden", 403],
        ["not-found", 404],
        ["conflict", 409],
        ["bad-request", 422],
        ["rate-limited", 429],
      ] as const
    ).map(([kind, status]) => ({
      description: `a valid error envelope with HTTP ${status}`,
      kind,
      status,
      response: () => jsonResponse(envelope, status),
      cause: envelope,
      message: envelope.message,
      details: envelope.details,
    })),
    {
      description: "an invalid error envelope",
      kind: "bad-request",
      status: 400,
      response: () => jsonResponse({ message: "Unvalidated message" }, 400),
      cause: { message: "Unvalidated message" },
    },
    {
      description: "an HTML proxy error",
      kind: "unavailable",
      status: 502,
      response: () => new Response(proxyBody, { status: 502 }),
      cause: proxyBody,
      attempts: 4,
    },
    {
      description: "an empty server error",
      kind: "unavailable",
      status: 503,
      response: () => new Response(null, { status: 503 }),
      cause: "",
      attempts: 4,
    },
    {
      description: "a rejected fetch",
      kind: "network",
      status: undefined,
      response: () => {
        throw networkError;
      },
      cause: networkError,
      attempts: 4,
    },
  ])(
    "normalizes $description as $kind in the SDK and Query cache",
    async ({
      kind,
      status,
      response,
      cause,
      message = "The API request failed.",
      details,
      attempts = 1,
    }) => {
      const fetch = vi.fn(async () => response());
      vi.stubGlobal("fetch", fetch);
      const queryClient = createAppQueryClient();
      const options = getRequestorProfileOptions();
      const expected = { kind, status, cause, message, details };

      try {
        const sdk = getRequestorProfile();
        await expect(sdk).rejects.toBeInstanceOf(ApiError);
        await expect(sdk).rejects.toMatchObject(expected);
        expect(fetch).toHaveBeenCalledTimes(1);
        fetch.mockClear();

        const query = queryClient.fetchQuery({ ...options, retryDelay: 0 });
        await expect(query).rejects.toBeInstanceOf(ApiError);
        await expect(query).rejects.toMatchObject(expected);
        const cachedError = queryClient.getQueryState(options.queryKey)?.error;
        expectTypeOf(cachedError).toEqualTypeOf<ApiError | null | undefined>();
        expect(cachedError).toBeInstanceOf(ApiError);
        expect(queryClient.getQueryData(options.queryKey)).toBeUndefined();
        expect(fetch).toHaveBeenCalledTimes(attempts);
      } finally {
        queryClient.clear();
      }
    },
  );
});
