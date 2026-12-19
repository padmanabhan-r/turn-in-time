import { expect, test, type Page } from "@playwright/test";

// The core loop end to end, with the network and the browser speech APIs
// faked: a judge alone at a laptop plays the user through the scripted
// conversation, types a few initials, hears a reply and watches keys saved
// climb. A second walk pulls the network away mid-conversation, and a third
// finishes a turn with the one-switch keys only.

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
      ...REPLIES.map((text, index) =>
        JSON.stringify({ type: "candidate", index, text }),
      ),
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
      body: JSON.stringify({ ids: ["p-yes-i-d-love-to", "p-count-me-in"] }),
    });
  });
}

// A speechSynthesis whose utterances finish at once, and a speech
// recognition that never starts. Both live on the window before the app runs.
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
    // speechSynthesis is a getter-only property on the window, so each stub
    // is installed with defineProperty instead of assignment.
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

async function typeInitials(page: Page, text: string) {
  const field = page.getByLabel("Type your reply initials");
  await field.click();
  for (const char of text) {
    await page.keyboard.press(char === " " ? "Space" : char);
  }
}

test("the core loop: Try a conversation, type initials, press 1, keys saved climb", async ({
  page,
}) => {
  await stubSpeech(page);
  await stubApis(page);
  await page.goto("/app");

  // First visit: the invitation is there.
  await page.getByRole("button", { name: "Try a conversation", exact: true }).click();
  await expect(page.getByRole("banner", { name: "Your partner" })).toContainText(FIRST_LINE);

  // Type "y i l" on the physical keyboard.
  await typeInitials(page, "y i l");
  await expect(page.getByLabel("You typed y i l")).toHaveText("y i l");

  // Five replies stream in.
  const replies = page.getByRole("list", { name: "Replies" });
  for (const reply of REPLIES) {
    await expect(replies.getByRole("button", { name: new RegExp(reply) })).toBeVisible();
  }

  // Leave the typed field, then press 1 to speak the first reply.
  await page.keyboard.press("Tab");
  await page.keyboard.press("1");

  // The reply is in the spoken column; the count of keys saved climbs.
  await expect(page.getByRole("listitem", { name: "You said" })).toContainText(
    "Yes, I'd love to.",
  );
  // "y i l" is five keys; the reply is fourteen characters long: nine saved.
  await expect(page.getByText(/Keys saved:/)).toContainText("9 this turn");
  await expect(page.getByText(/Keys saved:/)).toContainText("9 today");

  // The whole script plays out; the last line ends the demo and the invitation returns.
  for (let i = 0; i < 5; i++) {
    await page.getByRole("button", { name: "Next line" }).click();
  }
  await expect(page.getByRole("button", { name: "Next line" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Try a conversation", exact: true })).toBeVisible();
});

test("offline: replies still come from the saved phrases and the status says why", async ({
  page,
  context,
}) => {
  await stubSpeech(page);
  await stubApis(page);
  // The demo carries the persona's saved phrases, so offline matching has them.
  await page.goto("/app?demo=1");

  await page.locator(".empty .next-line").click();
  await expect(page.getByRole("banner", { name: "Your partner" })).toContainText(FIRST_LINE);

  // The network drops mid-conversation, while the user is typing.
  await context.setOffline(true);
  await typeInitials(page, "y i l");

  // The saved phrases fill the list — the persona's own "Yes, I'd love to."
  // starts with the typed initials — and the status line explains.
  const replies = page.getByRole("list", { name: "Replies" });
  await expect(replies.getByRole("button", { name: /Yes, I'd love to\./ })).toBeVisible();
  await expect(page.getByRole("status")).toContainText("Offline. Using your saved phrases.");
});

for (const size of [
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
]) {
  test(`desktop ${size.width}x${size.height}: the offline status is in view without scrolling`, async ({
    page,
    context,
  }) => {
    await page.setViewportSize(size);
    await stubSpeech(page);
    await stubApis(page);
    await page.goto("/app?demo=1");

    await page.locator(".empty .next-line").click();
    await expect(page.getByRole("banner", { name: "Your partner" })).toContainText(FIRST_LINE);

    await context.setOffline(true);
    await typeInitials(page, "i l");

    const status = page.getByRole("status");
    await expect(status).toContainText("Offline. Using your saved phrases.");
    await expect(page.locator(".status .sdot")).toHaveCSS(
      "background-color",
      "rgb(168, 106, 18)",
    );
    const retry = status.getByRole("button", { name: "Try live replies again" });
    await expect(retry).toBeVisible();

    // The status line sits under the replies, inside the viewport, with the
    // page and the work area both unscrolled.
    const placement = await page.evaluate(() => {
      const line = document.querySelector(".status") as HTMLElement;
      const rect = line.getBoundingClientRect();
      const turn = document.querySelector(".turn") as HTMLElement;
      const replies = document.querySelector('ol[aria-label="Replies"]') as HTMLElement;
      return {
        inView: rect.top >= 0 && rect.bottom <= window.innerHeight,
        belowReplies: rect.top >= replies.getBoundingClientRect().top,
        pageScroll: window.scrollY,
        turnScroll: turn.scrollTop,
        inAside: document.querySelector("aside .status") !== null,
      };
    });
    expect(placement).toEqual({
      inView: true,
      belowReplies: true,
      pageScroll: 0,
      turnScroll: 0,
      inAside: false,
    });

    // Back online, the retry button returns the line to live replies.
    await context.setOffline(false);
    await retry.click();
    await expect(status).toContainText("Live replies");
    await expect(status.getByRole("button")).toHaveCount(0);
    await expect(page.locator(".status .sdot")).toHaveCSS(
      "background-color",
      "rgb(47, 158, 99)",
    );
  });
}

test("one-switch mode: a whole turn with the switch keys only", async ({ page }) => {
  await stubSpeech(page);
  await stubApis(page);
  await page.goto("/app");

  await page.getByRole("button", { name: "Try a conversation", exact: true }).click();
  await expect(page.getByRole("banner", { name: "Your partner" })).toContainText(FIRST_LINE);

  await typeInitials(page, "y i l");
  await expect(
    page.getByRole("list", { name: "Replies" }).getByRole("button", { name: /Yes, I'd love to\./ }),
  ).toBeVisible();

  // Turn on one-switch mode with a calm step, then leave the settings
  // controls so the switch keys reach the scanner.
  await page.getByText("Settings", { exact: true }).click();
  await page.getByLabel("Scan step seconds").fill("2");
  await page.getByRole("checkbox", { name: /one-switch mode/i }).check();
  await page.getByRole("banner", { name: "Your partner" }).click({ position: { x: 10, y: 10 } });

  // The highlight rests on the replies group: Enter opens it, Enter picks
  // the first reply. Nothing but the switch keys.
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");

  await expect(page.getByRole("listitem", { name: "You said" })).toContainText(
    "Yes, I'd love to.",
  );
  await expect(page.getByText(/Keys saved:/)).toContainText("9 this turn");
});
