import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { SessionProvider, useSession } from "@/lib/session/SessionProvider";
import { DEMO_PROFILE } from "@/lib/profile/store";

const { backing } = vi.hoisted(() => ({ backing: new Map<string, unknown>() }));

vi.mock("idb-keyval", () => ({
  get: vi.fn(async (key: string) => backing.get(key)),
  set: vi.fn(async (key: string, value: unknown) => {
    backing.set(key, value);
  }),
}));

function Probe() {
  const { state, dispatch, persisted } = useSession();
  return (
    <div>
      <output data-testid="state">
        {JSON.stringify({ name: state.profile.name, phrases: state.profile.phrases.length, persisted })}
      </output>
      <button
        type="button"
        onClick={() => dispatch({ type: "user/spoke", text: "Yes, why not?", at: 1 })}
      >
        speak
      </button>
    </div>
  );
}

describe("SessionProvider", () => {
  it("loads the saved profile and saves after user/spoke", async () => {
    backing.clear();
    render(
      <SessionProvider>
        <Probe />
      </SessionProvider>,
    );

    await waitFor(() => {
      const state = JSON.parse(screen.getByTestId("state").textContent ?? "{}");
      expect(state.name).toBe(DEMO_PROFILE.name);
      expect(state.persisted).toBe(true);
    });

    fireEvent.click(screen.getByRole("button", { name: "speak" }));

    await waitFor(() => {
      const saved = backing.get("turn-in-time.profile") as { phrases: { text: string }[] } | undefined;
      expect(saved?.phrases.some((phrase) => phrase.text === "Yes, why not?")).toBe(true);
    });
  });
});
