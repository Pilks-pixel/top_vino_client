import { expect, test } from "@playwright/test";

test.use({ timezoneId: "Europe/Rome" });

const hosted = Boolean(process.env.SMOKE_APP_URL);
const learners = hosted
  ? [
      { email: process.env.SMOKE_EMAIL, password: process.env.SMOKE_PASSWORD },
      {
        email: process.env.SMOKE_SECOND_EMAIL,
        password: process.env.SMOKE_SECOND_PASSWORD,
      },
    ]
  : [
      { email: "first@example.test", password: "synthetic-first" },
      { email: "second@example.test", password: "synthetic-second" },
    ];

async function fulfillLocalSessionRequest(route) {
  const request = route.request();
  switch (new URL(request.url()).pathname) {
    case "/api/auth/sign-in/email": {
      const { email, password } = request.postDataJSON();
      const index = learners.findIndex(
        learner => learner.email === email && learner.password === password,
      );
      if (index < 0) return route.fulfill({ status: 401, json: {} });
      return route.fulfill({
        json: { user: { id: String(index) } },
        headers: {
          "Set-Cookie": `smoke-session=${index}; Path=/; HttpOnly; SameSite=Lax`,
        },
      });
    }
    case "/api/user/me": {
      const cookie = (await request.allHeaders()).cookie ?? "";
      const index = /(?:^|; )smoke-session=(\d+)/.exec(cookie)?.[1];
      const learner = index === undefined ? undefined : learners[Number(index)];
      if (!learner) return route.fulfill({ status: 401, json: {} });
      return route.fulfill({
        json: {
          success: true,
          data: {
            id: index,
            email: learner.email,
            name: null,
            subscriptionType: "FREE",
          },
        },
      });
    }
    case "/api/deck":
      return route.fulfill({ json: { success: true, data: [] } });
    case "/api/auth/sign-out":
      return route.fulfill({
        json: { success: true },
        headers: {
          "Set-Cookie":
            "smoke-session=; Max-Age=0; Path=/; HttpOnly; SameSite=Lax",
        },
      });
    default:
      return route.fulfill({ status: 404, json: {} });
  }
}

test("signs in, restores the session on reload and deep links, and signs out before switching accounts", async ({
  page,
  context,
}) => {
  for (const learner of learners) {
    if (!learner.email || !learner.password) {
      throw new Error("Configure both synthetic smoke-test accounts.");
    }
  }

  if (!hosted) {
    await page.route(
      url => url.pathname.startsWith("/api/"),
      fulfillLocalSessionRequest,
    );
  }

  async function signIn(learner) {
    await page.getByLabel("Email").fill(learner.email);
    await page.keyboard.press("Tab");
    await expect(page.getByLabel("Password")).toBeFocused();
    await page.keyboard.type(learner.password);
    await page.keyboard.press("Enter");
    await expect(page.getByRole("heading", { name: "Library" })).toBeVisible();
    await expect(page.getByText(learner.email, { exact: true })).toBeVisible();
  }

  await page.goto("/library");
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Library" })).toHaveCount(0);
  await signIn(learners[0]);

  if (hosted) {
    const session = (await context.cookies(page.url())).find(cookie =>
      cookie.name.endsWith("session_token"),
    );
    expect(session).toMatchObject({
      httpOnly: true,
      secure: true,
      sameSite: "Lax",
    });
    const remaining = session.expires - Date.now() / 1000;
    expect(remaining).toBeGreaterThan(6.9 * 86400);
    expect(remaining).toBeLessThan(7.1 * 86400);
  }

  const restoredProfile = page.waitForResponse(
    response => new URL(response.url()).pathname === "/api/user/me",
  );
  await page.reload();
  await expect(
    page.getByText(learners[0].email, { exact: true }),
  ).toBeVisible();
  const response = await restoredProfile;
  expect(new URL(response.url()).origin).toBe(new URL(page.url()).origin);
  if (hosted) {
    expect(response.headers()["cache-control"]).toContain("no-store");
    expect(response.headers()["x-vercel-cache"] ?? "").not.toMatch(/HIT/i);
  }

  await page.goto("/study");
  await expect(page.getByRole("heading", { name: "Study" })).toBeVisible();
  await page.getByRole("link", { name: "Library" }).click();
  await page.getByRole("button", { name: "Sign out" }).press("Enter");
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();

  await signIn(learners[1]);
  await expect(page.getByText(learners[0].email, { exact: true })).toHaveCount(
    0,
  );
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
});

test("creates a private Deck, retries saving a Basic Card, and starts studying it", async ({
  page,
}) => {
  test.skip(hosted, "Uses a controlled backend to exercise save failures.");

  const deckId = "9a7b50c2-dd3f-4efb-9254-b65887523742";
  const timestamp = "2026-01-01T00:00:00.000Z";
  const name = "Wine regions";
  const question = "Where is Rioja?";
  const correctAnswer = "Spain";
  let deck;
  let card;
  let cardSaveAttempts = 0;
  const { promise: cardSaveConfirmation, resolve: confirmCardSave } =
    Promise.withResolvers();

  await page.route(
    url => url.pathname.startsWith("/api/"),
    async route => {
      const request = route.request();
      const { pathname: path, searchParams } = new URL(request.url());
      if (!path.startsWith("/api/deck") && path !== "/api/review/queue") {
        return fulfillLocalSessionRequest(route);
      }

      expect((await request.allHeaders()).cookie).toContain("smoke-session=0");
      const method = request.method();
      const fulfillSuccess = (data, status = 200) =>
        route.fulfill({ status, json: { success: true, data } });
      if (path === "/api/review/queue") {
        expect(method).toBe("GET");
        expect(searchParams.get("deckId")).toBe(deckId);
        expect(searchParams.get("timeZone")).toBe("Europe/Rome");
        return fulfillSuccess({
          cards: [
            {
              id: card.id,
              deckId,
              deckName: deck.name,
              question: card.question,
            },
          ],
          nextCursor: null,
          hasStudyMaterial: true,
        });
      }
      if (path === "/api/deck") {
        if (method === "GET") return fulfillSuccess(deck ? [deck] : []);
        expect(method).toBe("POST");
        const body = request.postDataJSON();
        expect(body).toEqual({ name, isPublic: false });
        deck = {
          ...body,
          id: deckId,
          userId: "0",
          topic: null,
          lastReviewedAt: null,
          createdAt: timestamp,
          updatedAt: timestamp,
        };
        return fulfillSuccess(deck, 201);
      }
      if (path === `/api/deck/${deckId}`) {
        expect(method).toBe("GET");
        return fulfillSuccess(deck);
      }
      expect(path).toBe(`/api/deck/${deckId}/cards`);
      if (method === "GET") return fulfillSuccess(card ? [card] : []);
      expect(method).toBe("POST");
      const body = request.postDataJSON();
      expect(body).toEqual({
        type: "basic",
        question,
        correctAnswer,
        incorrectAnswers: [],
      });
      cardSaveAttempts += 1;
      if (cardSaveAttempts === 1) {
        return route.fulfill({ status: 500, json: {} });
      }
      await cardSaveConfirmation;
      card = {
        ...body,
        id: "5416632a-0b09-403b-ac5f-206daa7ec56b",
        deckId,
        referenceAnswer: null,
        topic: null,
        subtopic: null,
        sourceType: null,
        sourceMetadata: null,
        createdAt: timestamp,
        updatedAt: timestamp,
      };
      return fulfillSuccess(card, 201);
    },
  );

  await page.goto("/library");
  await page.getByLabel("Email").fill(learners[0].email);
  await page.getByLabel("Password").fill(learners[0].password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("You have no decks yet.")).toBeVisible();

  await page.getByRole("link", { name: "Create deck" }).click();
  const deckName = page.getByLabel("Deck name");
  const saveDeck = page.getByRole("button", { name: "Save deck" });
  await deckName.fill("   ");
  await saveDeck.click();
  await expect(page.getByText("Enter a deck name.")).toBeVisible();
  await deckName.fill(name);
  await saveDeck.click();

  await expect(page.getByRole("heading", { name })).toBeVisible();
  await expect(page.getByText("Private deck")).toBeVisible();
  const prompt = page.getByLabel("Prompt");
  const answer = page.getByLabel("Answer");
  const save = page.getByRole("button", { name: "Save card" });
  await prompt.fill("   ");
  await answer.fill("   ");
  await save.click();
  await expect(page.getByText("Enter a prompt.")).toBeVisible();
  await expect(page.getByText("Enter an answer.")).toBeVisible();
  await prompt.fill(question);
  await answer.fill(correctAnswer);
  await save.click();
  await expect(page.getByRole("alert")).toContainText(
    "Could not save the card",
  );
  await expect(prompt).toHaveValue(question);
  await expect(answer).toHaveValue(correctAnswer);

  await page.getByRole("link", { name: "All decks" }).click();
  await page.getByRole("link", { name }).click();
  await page.getByRole("button", { name: "Add card" }).click();
  await prompt.fill(question);
  await answer.fill(correctAnswer);
  await save.click();
  await expect(
    page.getByRole("button", { name: "Saving card…" }),
  ).toBeDisabled();
  await expect(page.getByRole("heading", { name: question })).toHaveCount(0);
  confirmCardSave();

  await expect(page.getByRole("heading", { name: question })).toBeVisible();
  await page.reload();
  await expect(page.getByText(correctAnswer, { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "All decks" }).click();
  await page.reload();
  await page.getByRole("link", { name }).click();
  await expect(page.getByRole("heading", { name: question })).toBeVisible();
  await page.getByRole("link", { name: "Study now" }).press("Enter");
  await expect(page).toHaveURL(`/study/${deckId}`);
  await expect(page.getByRole("heading", { name: "Study" })).toBeFocused();
  await expect(
    page.getByRole("article", { name: "Basic Card prompt" }),
  ).toContainText(question);
  await expect(page.getByText(correctAnswer, { exact: true })).toHaveCount(0);
  expect(cardSaveAttempts).toBe(2);
});
