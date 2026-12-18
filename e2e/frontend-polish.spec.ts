import { expect, test, type Locator, type Page } from "@playwright/test";

// The front-end polish checks: the partner band never overflows, the typed
// field is honestly focus-aware and types from anywhere, spaces are visible,
// opened letter groups carry Space and Delete, the sidebar reads as separate
// blocks, and the layout holds at laptop sizes and under zoom.

const REPLIES = [
  "Yes, I'd love to.",
  "Yes, why not?",
  "Count me in.",
  "Sorry, I can't make it.",
  "Let me check and get back to you.",
];

const FIRST_LINE = "Are you coming to dinner Saturday?";

async function stubApis(page: Page) {
  await page.route("**/api/suggest", async (route) => {
    const body = [
      ...REPLIES.map((text, index) => JSON.stringify({ type: "candidate", index, text })),
      JSON.stringify({ type: "done", ms: 12, source: "live" }),
    ].join("\n");
    await route.fulfill({
      status: 200,
      contentType: "application/x-ndjson; charset=utf-8",
      body: `${body}\n`,
    });
  });
  await page.route("**/api/recall", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ ids: [] }),
    });
  });
}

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

async function stubNoMicrophone(page: Page) {
  await page.addInitScript(() => {
    window.localStorage.setItem("tit:tour:v1", "done");
    window.localStorage.setItem("tit:setup:v1", "done");
    Object.defineProperty(window, "SpeechRecognition", {
      value: undefined,
      configurable: true,
      writable: true,
    });
    Object.defineProperty(window, "webkitSpeechRecognition", {
      value: undefined,
      configurable: true,
      writable: true,
    });
  });
}

async function box(locator: Locator) {
  const rect = await locator.boundingBox();
  if (!rect) throw new Error("element has no bounding box");
  return rect;
}

function overlaps(
  a: { x: number; y: number; width: number; height: number },
  b: { x: number; y: number; width: number; height: number },
) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

test("a very long partner line stays inside the band, scrolls to the newest words, and overlaps nothing", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await stubNoMicrophone(page);
  await stubApis(page);
  await page.goto("/app");

  const longLine =
    "Good evening, I wanted to tell you that the children are bringing their instruments and everyone is staying for supper, " +
    "so we should move the table by the window and make sure there are enough chairs for Tom and Lily and the neighbors, " +
    "and if it rains we will bring everything inside and still have a lovely evening together with music and stories, " +
    "and I nearly forgot to mention that the last bus leaves earlier on Sundays. These are the very last words.";

  // Wait until the app has hydrated before typing for the partner.
  await expect(page.getByLabel("Type your reply initials")).toBeFocused();
  const partnerInput = page.getByRole("textbox", { name: "What they say" });
  await partnerInput.fill(longLine);
  await partnerInput.press("Enter");

  const band = page.getByRole("banner", { name: "Your partner" });
  await expect(band).toContainText("These are the very last words.");

  const bandBox = await box(band);
  const typedBox = await box(page.locator(".typed"));
  const demoBox = await box(page.locator(".demo"));
  const todayBox = await box(page.locator(".today"));

  // The band ends above the work area, and the count stays inside the band.
  expect(typedBox.y).toBeGreaterThanOrEqual(bandBox.y + bandBox.height - 1);
  expect(demoBox.y).toBeGreaterThanOrEqual(bandBox.y + bandBox.height - 1);
  expect(todayBox.y + todayBox.height).toBeLessThanOrEqual(bandBox.y + bandBox.height + 1);
  expect(overlaps(todayBox, demoBox)).toBe(false);

  // The band grew, but only to its limit; the rest scrolls inside it and the
  // newest words are in view.
  const viewport = page.locator(".partner-viewport");
  const viewportBox = await box(viewport);
  expect(viewportBox.height).toBeLessThanOrEqual(261);
  expect(bandBox.height).toBeLessThan(600);
  const scroll = await viewport.evaluate((element) => ({
    scrollTop: element.scrollTop,
    scrollHeight: element.scrollHeight,
    clientHeight: element.clientHeight,
  }));
  expect(scroll.scrollHeight).toBeGreaterThan(scroll.clientHeight);
  expect(scroll.scrollTop).toBeGreaterThan(0);
  expect(scroll.scrollTop + scroll.clientHeight).toBeGreaterThanOrEqual(scroll.scrollHeight - 2);

  // The same holds at 1024×768.
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.waitForTimeout(100);
  const bandBox1024 = await box(band);
  const typedBox1024 = await box(page.locator(".typed"));
  const todayBox1024 = await box(page.locator(".today"));
  const demoBox1024 = await box(page.locator(".demo"));
  expect(typedBox1024.y).toBeGreaterThanOrEqual(bandBox1024.y + bandBox1024.height - 1);
  expect(todayBox1024.y + todayBox1024.height).toBeLessThanOrEqual(
    bandBox1024.y + bandBox1024.height + 1,
  );
  expect(overlaps(todayBox1024, demoBox1024)).toBe(false);
});

test("the typed field shows a caret only when focused, invites typing when not, and types from anywhere", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await stubSpeech(page);
  await stubApis(page);
  await page.goto("/app");

  const field = page.getByLabel("Type your reply initials");
  const caret = page.locator(".caret");

  // Ready to type on page load.
  await expect(field).toBeFocused();
  await expect(caret).toHaveCount(1);
  await expect(page.locator(".typed-prompt")).toHaveCount(0);

  // A physical keyboard types straight away, without clicking into the field.
  await page.keyboard.press("y");
  const beforeSpace = await box(caret);
  await page.keyboard.press("Space");
  const afterSpace = await box(caret);
  expect(afterSpace.x).toBeGreaterThan(beforeSpace.x + 5);
  await page.keyboard.press("i");
  await page.keyboard.press("Space");
  await expect(page.locator(".mono .initial")).toHaveCount(2);
  await expect(page.locator(".space-mark")).toHaveCount(1);

  // Blurred: no caret, a clear prompt instead.
  await page.locator(".wordmark").click();
  await expect(field).not.toBeFocused();
  await expect(caret).toHaveCount(0);
  await expect(page.getByText("Click here to type")).toBeVisible();

  // Typing anywhere on the page goes into the field and brings the caret back.
  await page.keyboard.press("l");
  await expect(field).toBeFocused();
  await expect(caret).toHaveCount(1);
  await expect(page.locator(".mono")).toContainText("l");

  // A new partner line brings focus back to the typed field.
  await page.getByRole("button", { name: "Try a conversation", exact: true }).click();
  await expect(page.getByRole("banner", { name: "Your partner" })).toContainText(FIRST_LINE);
  await expect(field).toBeFocused();

  // An on-screen key does too.
  await page.locator(".wordmark").click();
  await expect(field).not.toBeFocused();
  await page.getByRole("button", { name: "A–F" }).click();
  await page.getByRole("button", { name: "B", exact: true }).click();
  await expect(field).toBeFocused();

  // After a reply is spoken, the field is ready again.
  await page.getByRole("button", { name: /Edit reply 1/ }).click();
  await page.locator("button.row.arrive").first().click();
  await expect(page.getByRole("listitem", { name: "You said" })).toContainText("Yes, I'd love to.");
  await expect(field).toBeFocused();
});

test("spaces open and close a whole word, and Backspace edits it", async ({ page }) => {
  await stubSpeech(page);
  await stubApis(page);
  await page.goto("/app");
  await expect(page.getByLabel("Type your reply initials")).toBeFocused();

  const caret = page.locator(".caret");
  for (const key of ["o", "c"]) await page.keyboard.press(key);
  const beforeWord = await box(caret);
  await page.keyboard.press("Space");
  const afterSpace = await box(caret);
  expect(afterSpace.x).toBeGreaterThan(beforeWord.x + 5);
  for (const key of ["f", "r", "e", "s", "h", "Space"]) await page.keyboard.press(key);

  await expect(page.locator(".mono .word")).toHaveText("fresh");
  await expect(page.locator(".mono .initial")).toHaveCount(2);
  await expect(page.locator(".space-mark")).toHaveCount(1);
  const afterWord = await box(caret);
  expect(afterWord.x).toBeGreaterThan(afterSpace.x + 20);

  // Backspace removes the last letter of the word and the caret moves back.
  await page.keyboard.press("Backspace");
  await expect(page.locator(".mono .word")).toHaveText("fres");
  const afterDelete = await box(caret);
  expect(afterDelete.x).toBeLessThan(afterWord.x);
});

test("an opened letter group shows Back, Space and Delete as large targets that work", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await stubSpeech(page);
  await stubApis(page);
  await page.goto("/app");
  await expect(page.getByLabel("Type your reply initials")).toBeFocused();

  await page.getByRole("button", { name: "A–F" }).click();
  for (const name of ["Back", "Space", "Delete"]) {
    const button = page.getByRole("button", { name, exact: true });
    await expect(button).toBeVisible();
    const rect = await box(button);
    expect(rect.height).toBeGreaterThanOrEqual(56);
    expect(rect.width).toBeGreaterThanOrEqual(56);
  }

  await page.getByRole("button", { name: "B", exact: true }).click();
  await page.getByRole("button", { name: "Space", exact: true }).click();
  await page.getByRole("button", { name: "C", exact: true }).click();
  await expect(page.locator(".mono")).toContainText("b");
  await expect(page.locator(".mono")).toContainText("c");
  await expect(page.locator(".mono .word")).toHaveText("c");

  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page.locator(".space-mark")).toHaveCount(0);

  await page.getByRole("button", { name: "Back", exact: true }).click();
  await expect(page.getByRole("button", { name: "G–L" })).toBeVisible();

  // At 1024 the eleven keys of the widest group still fit without sideways scroll.
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.getByRole("button", { name: "S–Z" }).click();
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(1);
});

test("sidebar sections are separate blocks with headings, collapsible panels and speaker labels", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await stubSpeech(page);
  await stubApis(page);
  await page.goto("/app");
  await expect(page.getByLabel("Type your reply initials")).toBeFocused();

  await expect(page.getByRole("heading", { name: "Demo conversation" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Spoken so far" })).toBeVisible();

  // Settings and Your profile are closed by default with a visible indicator,
  // and open on click.
  const settings = page.locator("details.panel", { hasText: "Settings" });
  const profile = page.locator("details.panel", { hasText: "Your profile" });
  await expect(settings).not.toHaveAttribute("open", "");
  await expect(profile).not.toHaveAttribute("open", "");
  await expect(settings.locator(".disclosure-indicator")).toBeVisible();
  await expect(profile.locator(".disclosure-indicator")).toBeVisible();
  await settings.locator("summary").click();
  await expect(settings).toHaveAttribute("open", "");
  await expect(page.getByRole("checkbox", { name: /one-switch mode/i })).toBeVisible();

  // Play a turn and check the conversation names both speakers.
  await page.getByRole("button", { name: "Try a conversation", exact: true }).click();
  await page.keyboard.press("y");
  await page.getByRole("list", { name: "Replies" }).getByRole("button", { name: /Yes, I'd love to\./ }).click();
  const history = page.locator(".history");
  await expect(history.getByRole("listitem", { name: "Sam said" })).toContainText("Sam:");
  await expect(history.getByRole("listitem", { name: "You said" })).toContainText("You:");
});

test("the app declares a light color scheme so the ink caret stays visible in dark-mode browsers", async ({
  page,
}) => {
  await stubSpeech(page);
  await stubApis(page);
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/app");
  await expect(page.getByLabel("Type your reply initials")).toBeFocused();

  await expect(page.locator('meta[name="color-scheme"]')).toHaveAttribute(
    "content",
    /only light/i,
  );
  const styles = await page.evaluate(() => {
    const html = getComputedStyle(document.documentElement);
    const body = getComputedStyle(document.body);
    const caretElement = document.querySelector(".caret") as HTMLElement;
    const caret = getComputedStyle(caretElement);
    return {
      colorScheme: html.colorScheme,
      background: body.backgroundColor,
      caret: caret.borderLeftColor,
      caretWidth: caretElement.getBoundingClientRect().width,
    };
  });
  expect(styles.colorScheme).toMatch(/light only|only light/);
  expect(styles.background).toBe("rgb(246, 247, 243)");
  expect(styles.caret).toBe("rgb(21, 32, 27)");
  expect(styles.caretWidth).toBe(4);
});

test("no horizontal scroll or overlap at laptop sizes and under zoom", async ({ page }) => {
  await stubSpeech(page);
  await stubApis(page);

  const sizes = [
    { width: 1280, height: 800 }, // 100%
    { width: 1024, height: 768 },
    { width: 985, height: 700 }, // 130% of 1280
    { width: 788, height: 640 }, // 130% of 1024
    { width: 640, height: 800 }, // 200% of 1280
    { width: 512, height: 700 }, // 200% of 1024
  ];

  for (const size of sizes) {
    await page.setViewportSize(size);
    await page.goto("/app");
    await expect(page.getByLabel("Type your reply initials")).toBeFocused();
    // Below 900px the phone layout takes over: the demo controls live in More
    // and the band carries only the partner's side.
    const phone = size.width <= 900;
    if (!phone) {
      await page.getByRole("button", { name: "Try a conversation", exact: true }).click();
      await expect(page.getByRole("banner", { name: "Your partner" })).toContainText(FIRST_LINE);
    }

    // Open the widest letter group to stress the key strip.
    await page.getByRole("button", { name: "S–Z" }).click();
    await expect(page.getByRole("button", { name: "Delete", exact: true })).toBeVisible();

    const metrics = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(metrics.scrollWidth, `horizontal overflow at ${size.width}x${size.height}`).toBeLessThanOrEqual(
      metrics.innerWidth + 1,
    );

    const bandBox = await box(page.getByRole("banner", { name: "Your partner" }));
    const typedBox = await box(page.locator(".typed"));
    expect(typedBox.y, `band overlaps work area at ${size.width}`).toBeGreaterThanOrEqual(
      bandBox.y + bandBox.height - 1,
    );
    if (!phone) {
      const todayBox = await box(page.locator(".today"));
      const demoBox = await box(page.locator(".demo"));
      expect(todayBox.y + todayBox.height, `count spills out of band at ${size.width}`).toBeLessThanOrEqual(
        bandBox.y + bandBox.height + 1,
      );
      expect(overlaps(todayBox, demoBox), `count overlaps demo at ${size.width}`).toBe(false);
    }
  }
});
