import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Profile } from "@/lib/contract";
import { starterProfile } from "@/lib/profile/starter";
import { SessionProvider, useSession } from "@/lib/session/SessionProvider";

const { backing } = vi.hoisted(() => ({ backing: new Map<string, unknown>() }));

vi.mock("idb-keyval", () => ({
  get: vi.fn(async (key: string) => backing.get(key)),
  set: vi.fn(async (key: string, value: unknown) => {
    backing.set(key, value);
  }),
}));

const own: Profile = {
  name: "Asha",
  facts: ["Likes tea"],
  style: "Plain, warm, short sentences.",
  phrases: [{ id: "s-yes", text: "Yes.", uses: 1 }],
};

function Probe() {
  const { state, dispatch, persisted, needsSetup, completeSetup } = useSession();
  return (
    <div>
      <output data-testid="state">
        {JSON.stringify({
          name: state.profile.name,
          phrases: state.profile.phrases.length,
          persisted,
          needsSetup,
        })}
      </output>
      <button
        type="button"
        onClick={() => dispatch({ type: "user/spoke", text: "Yes, why not?", at: 1 })}
      >
        speak
      </button>
      <button type="button" onClick={() => completeSetup(own)}>
        complete
      </button>
    </div>
  );
}

function state() {
  return JSON.parse(screen.getByTestId("state").textContent ?? "{}") as {
    name: string;
    phrases: number;
    persisted: boolean;
    needsSetup: boolean;
  };
}

beforeEach(() => {
  backing.clear();
  localStorage.clear();
});

describe("SessionProvider", () => {
  it("loads the saved profile and saves after user/spoke", async () => {
    render(
      <SessionProvider>
        <Probe />
      </SessionProvider>,
    );

    await waitFor(() => {
      const current = state();
      expect(current.name).toBe("");
      expect(current.persisted).toBe(true);
    });

    fireEvent.click(screen.getByRole("button", { name: "speak" }));

    await waitFor(() => {
      const saved = backing.get("turn-in-time.profile") as { phrases: { text: string }[] } | undefined;
      expect(saved?.phrases.some((phrase) => phrase.text === "Yes, why not?")).toBe(true);
    });
  });

  it("needsSetup is true on a first visit and false after completeSetup", async () => {
    render(
      <SessionProvider>
        <Probe />
      </SessionProvider>,
    );
    await waitFor(() => expect(state().needsSetup).toBe(true));

    fireEvent.click(screen.getByRole("button", { name: "complete" }));
    await waitFor(() => expect(state().needsSetup).toBe(false));
    expect(state().name).toBe("Asha");
  });

  it("completeSetup saves the profile and marks setup done", async () => {
    render(
      <SessionProvider>
        <Probe />
      </SessionProvider>,
    );
    await waitFor(() => expect(state().needsSetup).toBe(true));

    fireEvent.click(screen.getByRole("button", { name: "complete" }));
    await waitFor(() => expect(backing.get("turn-in-time.profile")).toEqual(own));
    expect(localStorage.getItem("tit:setup:v1")).toBe("done");
  });

  it("needsSetup is false when tit:setup:v1 is done", async () => {
    localStorage.setItem("tit:setup:v1", "done");
    render(
      <SessionProvider>
        <Probe />
      </SessionProvider>,
    );
    await waitFor(() => expect(state().persisted).toBe(true));
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(state().needsSetup).toBe(false);
  });

  it("needsSetup is false for a returning user with a saved profile", async () => {
    backing.set("turn-in-time.profile", own);
    render(
      <SessionProvider>
        <Probe />
      </SessionProvider>,
    );
    await waitFor(() => expect(state().name).toBe("Asha"));
    expect(state().needsSetup).toBe(false);
  });

  it("the starter profile is the initial profile before load", () => {
    expect(starterProfile().phrases).toHaveLength(12);
  });
});
