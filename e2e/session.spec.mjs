import { expect, test } from "@playwright/test";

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
    // The local smoke exercises real browser navigation and cookies against a fixture.
    await page.route("**/api/**", async route => {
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
          const learner =
            index === undefined ? undefined : learners[Number(index)];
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
    });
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
