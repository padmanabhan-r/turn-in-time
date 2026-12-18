import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import Home from "@/app/app/page";
import { SessionProvider, useSession } from "@/lib/session/SessionProvider";
import type { Profile } from "@/lib/contract";
import { TOUR_KEY, TOUR_STEPS } from "@/lib/tour/steps";

const OTHER_PROFILE: Profile = {
  name: "Someone",
  facts: [],
  style: "",
  phrases: [],
};

function Seed() {
  const { dispatch } = useSession();
  return (
    <button
      type="button"
      onClick={() => dispatch({ type: "profile/set", profile: OTHER_PROFILE })}
    >
      seed profile
    </button>
  );
}

function renderHome(withSeed = false) {
  return render(
    <SessionProvider>
      {withSeed && <Seed />}
      <Home />
    </SessionProvider>,
  );
}

function tourStrip(): HTMLElement | null {
  return document.querySelector<HTMLElement>(".tour");
}

function sentence(): string {
  return document.querySelector(".tour-sentence")?.textContent ?? "";
}

function spotTarget(): string | null {
  return document.querySelector(".spot")?.getAttribute("data-tour") ?? null;
}

async function waitForTour() {
  await waitFor(() => expect(tourStrip()).not.toBeNull(), { timeout: 3000 });
}

function clickTourButton(name: string) {
  const strip = tourStrip();
  if (!strip) throw new Error("tour is not showing");
  fireEvent.click(within(strip).getByRole("button", { name }));
}

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem("tit:setup:v1", "done");
  window.history.replaceState({}, "", "/app");
});

afterEach(() => {
  localStorage.clear();
  window.history.replaceState({}, "", "/app");
});

describe("guided tour", () => {
  it("first visit shows step 1 with the band spotlit", async () => {
    renderHome();
    await waitForTour();

    expect(screen.getByText("Show me around · 1 of 5")).toBeInTheDocument();
    expect(sentence()).toBe(TOUR_STEPS[0].text);
    await waitFor(() => expect(spotTarget()).toBe("band"));
    expect(screen.getByRole("region", { name: "Show me around" })).toHaveAttribute(
      "aria-live",
      "polite",
    );
    expect(within(tourStrip()!).queryByRole("button", { name: "Back" })).not.toBeInTheDocument();
    expect(within(tourStrip()!).getByRole("button", { name: "Skip" })).toBeInTheDocument();
    await waitFor(
      () => expect(document.activeElement).toBe(document.querySelector(".tour-sentence")),
      { timeout: 3000 },
    );
  });

  it("Next walks all five steps with the right target spotlit", async () => {
    renderHome();
    await waitForTour();

    const targets = ["band", "typed", "replies", "quick", "speak"];
    for (let i = 0; i < targets.length; i++) {
      expect(screen.getByText(`Show me around · ${i + 1} of 5`)).toBeInTheDocument();
      expect(sentence()).toBe(TOUR_STEPS[i].text);
      await waitFor(() => expect(spotTarget()).toBe(targets[i]));
      await waitFor(() =>
        expect(document.activeElement).toBe(document.querySelector(".tour-sentence")),
      );
      clickTourButton(i === targets.length - 1 ? "Try a conversation" : "Next");
    }

    await waitFor(() => expect(tourStrip()).toBeNull());
    expect(document.querySelector(".spot")).toBeNull();
    expect(localStorage.getItem(TOUR_KEY)).toBe("done");
    expect(screen.getByRole("button", { name: "Next line" })).toBeInTheDocument();
  });

  it("Enter is Next", async () => {
    renderHome();
    await waitForTour();
    await waitFor(() =>
      expect(document.activeElement).toBe(document.querySelector(".tour-sentence")),
    );

    fireEvent.keyDown(window, { key: "Enter" });
    expect(screen.getByText("Show me around · 2 of 5")).toBeInTheDocument();
    expect(spotTarget()).toBe("typed");
  });

  it("Skip ends it and it does not return on reload", async () => {
    const first = renderHome();
    await waitForTour();

    clickTourButton("Skip");
    expect(tourStrip()).toBeNull();
    expect(document.querySelector(".spot")).toBeNull();
    expect(localStorage.getItem(TOUR_KEY)).toBe("done");

    first.unmount();
    renderHome();
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(tourStrip()).toBeNull();
  });

  it("Esc ends it and it does not return on reload", async () => {
    const first = renderHome();
    await waitForTour();
    await waitFor(() =>
      expect(document.activeElement).toBe(document.querySelector(".tour-sentence")),
    );

    fireEvent.keyDown(window, { key: "Escape" });
    expect(tourStrip()).toBeNull();
    expect(localStorage.getItem(TOUR_KEY)).toBe("done");

    first.unmount();
    renderHome();
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(tourStrip()).toBeNull();
  });

  it("Show me around replays it", async () => {
    localStorage.setItem(TOUR_KEY, "done");
    renderHome();
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(tourStrip()).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Show me around" }));
    await waitForTour();
    expect(sentence()).toBe(TOUR_STEPS[0].text);
    await waitFor(() => expect(spotTarget()).toBe("band"));
  });

  it("with ?demo=1 step 5 starts the demo", async () => {
    window.history.replaceState({}, "", "/app?demo=1");
    renderHome();
    await waitForTour();

    for (let i = 0; i < 4; i++) clickTourButton("Next");
    expect(screen.getByText("Show me around · 5 of 5")).toBeInTheDocument();

    clickTourButton("Try a conversation");
    await waitFor(() => expect(tourStrip()).toBeNull());
    expect(localStorage.getItem(TOUR_KEY)).toBe("done");
    expect(screen.getByRole("button", { name: "Next line" })).toBeInTheDocument();
    expect(screen.getByRole("banner", { name: "Your partner" })).toHaveTextContent(
      "Are you coming to dinner Saturday?",
    );
  });

  it("step 5 says Done when the user has saved profile changes", async () => {
    renderHome(true);
    await waitForTour();
    fireEvent.click(screen.getByRole("button", { name: "seed profile" }));

    for (let i = 0; i < 4; i++) clickTourButton("Next");
    const strip = tourStrip()!;
    const done = within(strip).getByRole("button", { name: "Done" });
    fireEvent.click(done);

    await waitFor(() => expect(tourStrip()).toBeNull());
    expect(screen.queryByRole("button", { name: "Next line" })).not.toBeInTheDocument();
  });
});
