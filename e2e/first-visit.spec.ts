import { expect, test, type Browser } from "@playwright/test";

// A fresh visit to /app: setup, then the tour, and never "Sam" or "Helen"
// outside the demo. A fresh visit to /app?demo=1: the labelled demo, no setup.

test("a fresh visit to /app shows setup, Start talking starts the tour, and no Sam or Helen appears", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/app");

  await expect(page.getByRole("heading", { name: "Turn In Time" })).toBeVisible();
  await expect(
    page.getByText("You type a few letters. It offers five full replies, in your own words."),
  ).toBeVisible();
  await page.getByRole("textbox", { name: "Name of the person who'll use this" }).fill("Asha");
  await page.getByRole("button", { name: "Start talking" }).click();

  await expect(page.getByText("Show me around · 1 of 5")).toBeVisible();
  await expect(
    page.locator(".tour-sentence"),
  ).toHaveText(
    "This is your partner's side. Press Listen and their words appear here, large enough to read across the table.",
  );
  await page.locator(".tour").getByRole("button", { name: "Skip" }).click();
  await expect(page.locator(".tour")).toHaveCount(0);

  const text = await page.locator("body").innerText();
  expect(text).not.toContain("Sam");
  expect(text).not.toContain("Helen");
  await expect(page.getByRole("banner", { name: "Your partner" })).toContainText(
    "Your partner",
  );

  await page.reload();
  await expect(page.getByRole("button", { name: "S–Z" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Turn In Time" })).toHaveCount(0);
});

test("a fresh visit to /app?demo=1 shows the demo strip and no setup; Exit demo shows setup", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/app?demo=1");

  const strip = page.getByRole("region", { name: "Demo mode" });
  await expect(strip).toBeVisible();
  await expect(strip).toContainText("Demo · You're Helen, at dinner with Sam");
  await expect(strip.getByRole("button", { name: "Exit demo" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Turn In Time" })).toHaveCount(0);

  await strip.getByRole("button", { name: "Exit demo" }).click();
  await expect(page.getByRole("heading", { name: "Turn In Time" })).toBeVisible();
  await expect(strip).toHaveCount(0);
});

const SIZES = [
  { width: 390, height: 844 },
  { width: 360, height: 740 },
  { width: 844, height: 390 },
  { width: 768, height: 1024 },
];

async function setupPage(browser: Browser, size: { width: number; height: number }) {
  const context = await browser.newContext({
    viewport: size,
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
  });
  const page = await context.newPage();
  await page.goto("/app");
  await expect(page.getByRole("heading", { name: "Turn In Time" })).toBeVisible();
  return { context, page };
}

for (const size of SIZES) {
  test(`setup has no sideways overflow at ${size.width}x${size.height}`, async ({ browser }) => {
    const { context, page } = await setupPage(browser, size);
    const metrics = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(metrics.scrollWidth, `sideways overflow at ${size.width}x${size.height}`).toBe(
      metrics.clientWidth,
    );
    await context.close();
  });
}
