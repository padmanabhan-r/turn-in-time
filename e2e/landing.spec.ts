import { expect, test } from "@playwright/test";

// The landing page at "/" and its links into the app at "/app".

test("the landing page renders the headline and both actions", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");

  await expect(
    page.getByRole("heading", { level: 1, name: "By the time you've typed it, they've moved on." }),
  ).toBeVisible();

  const tryLinks = page.getByRole("link", { name: "Try a conversation" });
  await expect(tryLinks).toHaveCount(2);
  for (let i = 0; i < 2; i++) {
    await expect(tryLinks.nth(i)).toHaveAttribute("href", "/app?demo=1");
  }
  await expect(page.getByRole("link", { name: "Open the app", exact: true })).toHaveAttribute("href", "/app");
  await expect(page.getByRole("link", { name: "Or open the app", exact: true })).toHaveAttribute("href", "/app");
  await expect(page.getByRole("link", { name: "How it was measured", exact: true })).toHaveAttribute(
    "href",
    "https://github.com/padmanabhan-r/turn-in-time/blob/main/eval/results.md",
  );
  await expect(page.getByRole("link", { name: "Source on GitHub", exact: true })).toHaveAttribute(
    "href",
    "https://github.com/padmanabhan-r/turn-in-time",
  );
});

test("the speed line is sourced from the Nature Communications paper", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".landing .lead > div > p").first()).toContainText(
    "Typing with your eyes usually stays under ten words a minute. Talk runs more than ten times faster.",
  );
  const source = page.getByRole("link", {
    name: "Source: Cai et al., Nature Communications, 2024",
  });
  await expect(source).toBeVisible();
  await expect(source).toHaveAttribute("href", "https://doi.org/10.1038/s41467-024-53873-3");
});

test("with reduced motion the hero shows its settled final state and no playhead", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");

  const state = await page.evaluate(() => {
    const says = Array.from(document.querySelectorAll<HTMLElement>(".landing .say"));
    const slow = document.querySelector<HTMLElement>(".landing .slow");
    const said = document.querySelector<HTMLElement>(".landing .said");
    const mono = document.querySelector<HTMLElement>(".landing .now-lane .mono");
    const playhead = document.querySelector<HTMLElement>(".landing .playhead");
    return {
      says: says.map((el) => getComputedStyle(el).opacity),
      slowClip: slow ? getComputedStyle(slow).clipPath : "",
      said: said ? getComputedStyle(said).opacity : "",
      mono: mono ? getComputedStyle(mono).opacity : "",
      playhead: playhead ? getComputedStyle(playhead).opacity : "",
    };
  });

  expect(state.says.length).toBe(4);
  for (const opacity of state.says) expect(opacity).toBe("1");
  expect(state.slowClip).toBe("none");
  expect(state.said).toBe("1");
  expect(state.mono).toBe("1");
  expect(state.playhead).toBe("0");
});

test("at 390x844 the green lane starts at or above y 780", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");

  const lane = page.locator(".landing .now-lane");
  await expect(lane).toBeVisible();
  const box = await lane.boundingBox();
  expect(box).not.toBeNull();
  expect(box!.y).toBeLessThanOrEqual(780);

  // The note under Try a conversation stays on one line, and nothing spills sideways.
  const note = page.locator(".landing .act .note");
  const noteBox = await note.boundingBox();
  expect(noteBox).not.toBeNull();
  expect(noteBox!.height).toBeLessThan(30);
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(metrics.scrollWidth).toBe(metrics.clientWidth);
});

test("the app icon files are served and linked from the page head", async ({ page, request }) => {
  expect((await request.get("/icon.svg")).status()).toBe(200);
  expect((await request.get("/favicon.ico")).status()).toBe(200);
  expect((await request.get("/apple-icon.png")).status()).toBe(200);

  await page.goto("/");
  const links = await page
    .locator('head link[rel*="icon"]')
    .evaluateAll((elements) => elements.map((element) => element.getAttribute("href") ?? ""));
  expect(links.some((href) => href.includes("icon.svg"))).toBe(true);
  expect(links.some((href) => href.includes("favicon.ico"))).toBe(true);
  expect(links.some((href) => href.includes("apple-icon"))).toBe(true);
});

test("/app?demo=1 starts the demo on arrival, and /app without it does not", async ({ page }) => {
  await page.goto("/app?demo=1");
  // Browsers block speech without a click, so the demo waits for Next line.
  await expect(
    page.getByRole("heading", { name: "Sam is ready. Press Next line to hear his first line." }),
  ).toBeVisible();
  await expect(page.locator(".empty").getByText(/Press Listen/)).toHaveCount(0);
  const next = page.locator(".empty .next-line");
  await expect(next).toBeVisible();
  const nextBox = await next.boundingBox();
  expect(nextBox!.height).toBeGreaterThanOrEqual(56);
  await next.click();
  await expect(page.getByRole("banner", { name: "Your partner" })).toContainText(
    "Are you coming to dinner Saturday?",
  );

  // A fresh visit to /app without the demo link shows setup, not the demo.
  await page.goto("/app");
  await expect(page.getByRole("heading", { name: "Turn In Time" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Next line" })).toHaveCount(0);
  await expect(page.locator(".demo-strip")).toHaveCount(0);
});
