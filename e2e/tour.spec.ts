import { expect, test, type Page } from "@playwright/test";

// "Show me around": the five-step tour on the first visit to /app.

const STEPS = [
  "This is your partner's side. Press Listen and their words appear here, large enough to read across the table.",
  "Type the first letter of each word you mean. Y I L can become “Yes, I'd love to.” Whole words work too: Space, a word, Space adds one.",
  "Five full replies, in your own phrasing. The copper letters show why each one fits. Tap one, or press 1 to 5.",
  "Need a moment? These hold your turn without typing a thing.",
  "Speak says the top reply aloud. Nothing is ever spoken until you choose. Ready to try it?",
];

const TARGETS = ["band", "typed", "replies", "quick", "speak"];

async function stubSpeech(page: Page) {
  await page.addInitScript(() => {
    window.localStorage.setItem("tit:setup:v1", "done");
    class FakeUtterance {
      text: string;
      voice: unknown = null;
      rate = 1;
      onend: (() => void) | null = null;
      onerror: (() => void) | null = null;

      constructor(text: string) {
        this.text = text;
      }
    }
    Object.defineProperty(window, "SpeechSynthesisUtterance", {
      value: FakeUtterance,
      configurable: true,
      writable: true,
    });
    Object.defineProperty(window, "speechSynthesis", {
      value: {
        cancel() {},
        addEventListener() {},
        removeEventListener() {},
        getVoices: () => [],
        speak: (utterance: FakeUtterance) => {
          window.setTimeout(() => utterance.onend?.(), 0);
        },
      },
      configurable: true,
    });
  });
}

test("first visit shows step 1, with the strip docked above the keys and the band spotlit", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await stubSpeech(page);
  await page.goto("/app");

  await expect(page.getByText("Show me around · 1 of 5")).toBeVisible();
  await expect(page.locator(".tour-sentence")).toHaveText(STEPS[0]);
  await expect(page.locator('[data-tour="band"]')).toHaveClass(/spot/);
  await expect(page.locator(".tour")).toHaveAttribute("aria-live", "polite");

  const tourBox = await page.locator(".tour").boundingBox();
  const keysBox = await page.locator("nav.keys").boundingBox();
  expect(tourBox).not.toBeNull();
  expect(keysBox).not.toBeNull();
  expect(Math.abs(tourBox!.y + tourBox!.height - keysBox!.y)).toBeLessThanOrEqual(1);
  expect(tourBox!.width).toBeGreaterThanOrEqual(1280 - 1);
});

test("Next walks all five steps with the right target spotlit, and step 5 starts the demo", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await stubSpeech(page);
  await page.goto("/app");
  await expect(page.getByText("Show me around · 1 of 5")).toBeVisible();

  for (let i = 0; i < TARGETS.length; i++) {
    await expect(page.getByText(`Show me around · ${i + 1} of 5`)).toBeVisible();
    await expect(page.locator(".tour-sentence")).toHaveText(STEPS[i]);
    await expect(page.locator(".spot")).toHaveAttribute("data-tour", TARGETS[i]);

    const strip = page.locator(".tour");
    if (i === TARGETS.length - 1) {
      await strip.getByRole("button", { name: "Try a conversation", exact: true }).click();
    } else {
      await strip.getByRole("button", { name: "Next" }).click();
    }
  }

  await expect(page.locator(".tour")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Next line" })).toBeVisible();
  // Starting from the tour's last step is a click, so Sam's first line plays at once.
  await expect(page.getByRole("banner", { name: "Your partner" })).toContainText(
    "Are you coming to dinner Saturday?",
  );
  expect(
    await page.evaluate(() => window.localStorage.getItem("tit:tour:v1")),
  ).toBe("done");
});

test("Skip ends the tour and it does not return on reload", async ({ page }) => {
  await stubSpeech(page);
  await page.goto("/app");
  await expect(page.locator(".tour")).toBeVisible();

  await page.locator(".tour").getByRole("button", { name: "Skip" }).click();
  await expect(page.locator(".tour")).toHaveCount(0);

  await page.reload();
  await expect(page.getByRole("button", { name: "Try a conversation", exact: true })).toBeVisible();
  await page.waitForTimeout(100);
  await expect(page.locator(".tour")).toHaveCount(0);
});

test("Esc ends the tour, and Show me around replays it", async ({ page }) => {
  await stubSpeech(page);
  await page.goto("/app");
  await expect(page.locator(".tour")).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(page.locator(".tour")).toHaveCount(0);

  await page.getByRole("button", { name: "Show me around" }).click();
  await expect(page.getByText("Show me around · 1 of 5")).toBeVisible();
  await expect(page.locator(".spot")).toHaveAttribute("data-tour", "band");
});

test("with ?demo=1 step 5 starts the demo", async ({ page }) => {
  await stubSpeech(page);
  await page.goto("/app?demo=1");
  await expect(page.getByText("Show me around · 1 of 5")).toBeVisible();

  const strip = page.locator(".tour");
  for (let i = 0; i < 4; i++) {
    await strip.getByRole("button", { name: "Next" }).click();
  }
  await expect(page.getByText("Show me around · 5 of 5")).toBeVisible();
  await strip.getByRole("button", { name: "Try a conversation", exact: true }).click();

  await expect(page.locator(".tour")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Next line" })).toBeVisible();
  await expect(page.getByRole("banner", { name: "Your partner" })).toContainText(
    "Are you coming to dinner Saturday?",
  );
});
