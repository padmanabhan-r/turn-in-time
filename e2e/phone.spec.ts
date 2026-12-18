import { expect, test, type Browser, type Page } from "@playwright/test";

// The phone layout below 900px wide, and the empty state at every size.

const REPLIES = [
  "Yes, I'd love to.",
  "Yes, why not?",
  "Count me in.",
  "Sorry, I can't make it.",
  "Let me check and get back to you.",
];

const SIZES = [
  { width: 390, height: 844 },
  { width: 360, height: 740 },
  { width: 844, height: 390 },
  { width: 768, height: 1024 },
];

function suggestBody() {
  return `${[
    ...REPLIES.map((text, index) => JSON.stringify({ type: "candidate", index, text })),
    JSON.stringify({ type: "done", ms: 12, source: "live" }),
  ].join("\n")}\n`;
}

async function stubApis(page: Page) {
  await page.route("**/api/suggest", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/x-ndjson; charset=utf-8",
      body: suggestBody(),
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

// Device emulation through the browser context, never a resized window.
async function phonePage(browser: Browser, size: { width: number; height: number }) {
  const context = await browser.newContext({
    viewport: size,
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
  });
  await context.addInitScript(() => {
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
  const page = await context.newPage();
  await stubApis(page);
  return { context, page };
}

async function assertNoSidewaysOverflow(page: Page, label: string) {
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(metrics.scrollWidth, `sideways overflow at ${label}`).toBe(metrics.clientWidth);
}

for (const size of SIZES) {
  test(`no sideways overflow at ${size.width}x${size.height}`, async ({ browser }) => {
    const { context, page } = await phonePage(browser, size);
    await page.goto("/app");
    await expect(page.getByRole("button", { name: "S–Z" })).toBeVisible();
    await assertNoSidewaysOverflow(page, `${size.width}x${size.height}`);

    // Open the widest letter group to stress the dock.
    await page.getByRole("button", { name: "S–Z" }).click();
    await expect(page.getByRole("button", { name: "Delete", exact: true })).toBeVisible();
    await assertNoSidewaysOverflow(page, `${size.width}x${size.height} with S–Z open`);

    await context.close();
  });
}

test("the landing page, setup and the app scroll on a phone", async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
  });
  const page = await context.newPage();
  await stubApis(page);

  const scrollDown = async () => {
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.mouse.move(200, 400);
    await page.mouse.wheel(0, 600);
    await expect
      .poll(() => page.evaluate(() => Math.round(window.scrollY)))
      .toBeGreaterThan(0);
  };

  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await scrollDown();

  await page.goto("/app");
  await expect(page.getByRole("heading", { name: "Turn In Time" })).toBeVisible();
  await scrollDown();

  await page.goto("/app?demo=1");
  await expect(page.locator(".demo-strip")).toBeVisible();
  await scrollDown();

  await context.close();
});

test("the empty state shows before the first line and the skeleton only while loading", async ({
  browser,
}) => {
  const { context, page } = await phonePage(browser, { width: 390, height: 844 });

  let release: () => void = () => {};
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/api/suggest", async (route) => {
    await gate;
    await route.fulfill({
      status: 200,
      contentType: "application/x-ndjson; charset=utf-8",
      body: suggestBody(),
    });
  });

  await page.goto("/app");
  await expect(page.getByRole("heading", { name: "Your replies will appear here." })).toBeVisible();
  await expect(
    page.getByText(
      "Press Listen when someone talks to you. Then type the first letter of each word you want to say.",
    ),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "No one to talk to? Try a conversation" }),
  ).toBeVisible();
  await expect(page.locator(".row.skeleton")).toHaveCount(0);

  // Typing the first letter replaces the empty state with loading skeletons.
  await page.getByLabel("Type your reply initials").click();
  await page.keyboard.press("y");
  await expect(page.getByRole("heading", { name: "Your replies will appear here." })).toHaveCount(0);
  await expect(page.locator(".row.skeleton")).toHaveCount(5);

  release();
  await expect(
    page.getByRole("list", { name: "Replies" }).getByRole("button", { name: /Yes, I'd love to\./ }),
  ).toBeVisible();
  await expect(page.locator(".row.skeleton")).toHaveCount(0);
  await assertNoSidewaysOverflow(page, "390x844 with replies");
  await context.close();
});

test("at desktop size the empty state also shows before the first line", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.addInitScript(() => {
    window.localStorage.setItem("tit:tour:v1", "done");
    window.localStorage.setItem("tit:setup:v1", "done");
  });
  await stubApis(page);
  await page.goto("/app");

  await expect(page.getByRole("heading", { name: "Your replies will appear here." })).toBeVisible();
  await expect(
    page.getByRole("button", { name: "No one to talk to? Try a conversation" }),
  ).toBeVisible();
  await expect(page.locator(".row.skeleton")).toHaveCount(0);
});

test("More opens and returns to the conversation", async ({ browser }) => {
  const { context, page } = await phonePage(browser, { width: 390, height: 844 });
  await page.goto("/app");

  const band = page.getByRole("banner", { name: "Your partner" });
  await expect(band).toContainText("Your partner");
  await expect(band.locator(".wordmark, .wordmark")).toBeHidden();
  await expect(band.locator(".today")).toBeHidden();

  await page.getByRole("button", { name: "More" }).click();
  const more = page.getByRole("region", { name: "More" });
  await expect(more).toBeVisible();
  await expect(more.getByText("Keys saved today")).toBeVisible();
  await expect(more.getByText("Spoken so far")).toBeVisible();
  await expect(more.getByText("Demo conversation")).toBeVisible();
  await expect(more.getByRole("button", { name: "Try a conversation", exact: true })).toBeVisible();
  await expect(more.getByRole("button", { name: "Show me around" })).toBeVisible();
  await expect(more.getByText("Settings")).toBeVisible();
  await expect(more.getByText("Your profile")).toBeVisible();
  await expect(more.getByRole("button", { name: "Back to the conversation" })).toBeVisible();

  // The work area and dock are replaced while More is open; the band stays.
  await expect(page.locator("main")).toBeHidden();
  await expect(page.getByRole("button", { name: "S–Z" })).toBeHidden();
  await expect(band).toBeVisible();
  await assertNoSidewaysOverflow(page, "More at 390x844");

  await more.getByRole("button", { name: "Back to the conversation" }).click();
  await expect(more).toHaveCount(0);
  await expect(page.getByRole("button", { name: "S–Z" })).toBeVisible();
  await context.close();
});

test("the band label sits above the words and the dock holds More, Space, Delete and Speak", async ({
  browser,
}) => {
  const { context, page } = await phonePage(browser, { width: 390, height: 844 });
  await page.goto("/app");
  await expect(page.getByRole("button", { name: "Listen" })).toBeVisible();

  const band = page.getByRole("banner", { name: "Your partner" });
  const speaker = await band.locator(".band-top .speaker").boundingBox();
  const listen = await band.getByRole("button", { name: "Listen" }).boundingBox();
  const words = await band.locator(".partner").boundingBox();
  expect(speaker).not.toBeNull();
  expect(listen).not.toBeNull();
  expect(words).not.toBeNull();
  // Label and Listen share the top row, centered on the same line.
  const speakerMid = speaker!.y + speaker!.height / 2;
  const listenMid = listen!.y + listen!.height / 2;
  expect(Math.abs(speakerMid - listenMid)).toBeLessThan(4);
  expect(listen!.height).toBeGreaterThanOrEqual(56);
  // The words are on their own lines below.
  expect(words!.y).toBeGreaterThanOrEqual(speaker!.y + speaker!.height - 1);

  // Quick phrases scroll sideways inside the dock without widening the page.
  const quick = page.locator(".quickset");
  const scroll = await quick.evaluate((element) => ({
    scrollWidth: element.scrollWidth,
    clientWidth: element.clientWidth,
  }));
  expect(scroll.scrollWidth).toBeGreaterThan(scroll.clientWidth);
  await assertNoSidewaysOverflow(page, "quick phrases at 390x844");

  for (const name of ["More", "Space", "Delete"]) {
    const button = page.getByRole("button", { name, exact: true });
    await expect(button).toBeVisible();
    const rect = await button.boundingBox();
    expect(rect!.height).toBeGreaterThanOrEqual(56);
  }
  const speak = page.locator("nav.keys .speak");
  await expect(speak).toBeVisible();
  expect((await speak.boundingBox())!.height).toBeGreaterThanOrEqual(56);
  await context.close();
});

test("in landscape the band and replies sit left and the dock right", async ({ browser }) => {
  const { context, page } = await phonePage(browser, { width: 844, height: 390 });
  await page.goto("/app");
  await expect(page.getByRole("button", { name: "S–Z" })).toBeVisible();

  const bandBox = await page.getByRole("banner", { name: "Your partner" }).boundingBox();
  const mainBox = await page.locator("main").boundingBox();
  const dockBox = await page.locator("nav.keys").boundingBox();
  expect(bandBox).not.toBeNull();
  expect(mainBox).not.toBeNull();
  expect(dockBox).not.toBeNull();
  // Two columns: band and work area on the left, dock on the right.
  expect(mainBox!.x).toBeLessThan(dockBox!.x);
  expect(bandBox!.x).toBeLessThan(dockBox!.x);
  expect(dockBox!.height).toBeGreaterThan(300);
  await context.close();
});
