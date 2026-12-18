import { expect, test, type Page } from "@playwright/test";

// Space switches between initials and a whole word: o c, Space, f r e s h,
// Space, t gives "o c fresh t"; the request carries "o c fresh"; Backspace
// inside the word removes one letter; a long word at 390 px never widens the page.

const REPLIES = [
  "Of course, fresh from the oven.",
  "Yes, fresh bread sounds wonderful.",
  "Fresh air would be lovely.",
  "Yes, I'd love to.",
  "Let me check and get back to you.",
];

async function stubSpeech(page: Page) {
  await page.addInitScript(() => {
    window.localStorage.setItem("tit:tour:v1", "done");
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
    class FakeRecognition {
      continuous = false;
      interimResults = false;
      lang = "";
      onresult: unknown = null;
      onerror: unknown = null;
      onend: unknown = null;
      start() {}
      stop() {}
      abort() {}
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
    Object.defineProperty(window, "SpeechRecognition", {
      value: FakeRecognition,
      configurable: true,
      writable: true,
    });
    Object.defineProperty(window, "webkitSpeechRecognition", {
      value: FakeRecognition,
      configurable: true,
      writable: true,
    });
  });
}

test("Space opens a word, Space closes it, and the request carries o c fresh", async ({
  page,
}) => {
  await stubSpeech(page);
  const bodies: { typed: string }[] = [];
  await page.route("**/api/suggest", async (route) => {
    bodies.push(route.request().postDataJSON() as { typed: string });
    const body = `${[
      ...REPLIES.map((text, index) => JSON.stringify({ type: "candidate", index, text })),
      JSON.stringify({ type: "done", ms: 12, source: "live" }),
    ].join("\n")}\n`;
    await route.fulfill({
      status: 200,
      contentType: "application/x-ndjson; charset=utf-8",
      body,
    });
  });
  await page.route("**/api/recall", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ ids: [] }),
    });
  });

  await page.goto("/app");
  const field = page.getByLabel("Type your reply initials");
  await expect(field).toBeFocused();

  for (const key of ["o", "c", "Space", "f", "r", "e", "s", "h", "Space"]) {
    await page.keyboard.press(key);
  }
  await expect(page.locator(".mono")).toHaveAttribute("aria-label", "You typed o c fresh");
  await expect(page.locator(".mono .initial")).toHaveCount(2);
  await expect(page.locator(".mono .word")).toHaveText("fresh");
  await expect
    .poll(() => bodies.at(-1)?.typed)
    .toBe("o c fresh");

  // The replies all use "fresh".
  const replies = page.getByRole("list", { name: "Replies" });
  await expect(replies.getByRole("button", { name: /fresh/i }).first()).toBeVisible();

  // Backspace inside the word removes one letter.
  await page.keyboard.press("Backspace");
  await expect(page.locator(".mono .word")).toHaveText("fres");
  await expect
    .poll(() => bodies.at(-1)?.typed)
    .toBe("o c fres");

  // A further initial after the word stays separate.
  await page.keyboard.press("t");
  await expect(page.locator(".mono .word")).toHaveText("fres");
  await expect(page.locator(".mono .initial")).toHaveCount(3);
  await expect(page.locator(".mono")).toHaveAttribute("aria-label", "You typed o c fres t");
});

test("at 390 px a 12-letter word steps the type down and never widens the page", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await stubSpeech(page);
  await page.route("**/api/suggest", async (route) => {
    const body = `${JSON.stringify({ type: "candidate", index: 0, text: "Yes, I'd love to." })}\n${JSON.stringify({ type: "done", ms: 12, source: "live" })}\n`;
    await route.fulfill({
      status: 200,
      contentType: "application/x-ndjson; charset=utf-8",
      body,
    });
  });
  await page.route("**/api/recall", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ ids: [] }),
    });
  });

  await page.goto("/app");
  await page.getByLabel("Type your reply initials").click();
  for (const key of ["y", "i", "l", "Space", "r", "e", "f", "r", "i", "g", "e", "r", "a", "t", "o", "r"]) {
    await page.keyboard.press(key);
  }
  await expect(page.locator(".mono .word")).toHaveText("refrigerator");

  const result = await page.evaluate(() => {
    const line = document.querySelector(".typed-line") as HTMLElement;
    const mono = document.querySelector(".mono") as HTMLElement;
    return {
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      size: line.dataset.size,
      monoHeight: mono.getBoundingClientRect().height,
      monoScrollWidth: mono.scrollWidth,
      lineWidth: line.clientWidth,
    };
  });
  expect(result.overflow).toBeLessThanOrEqual(0);
  expect(result.size).not.toBe("normal");
  expect(result.monoScrollWidth).toBeLessThanOrEqual(result.lineWidth + 1);
});
