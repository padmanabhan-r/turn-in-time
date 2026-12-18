import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DemoStrip } from "@/components/DemoStrip";
import { PartnerPanel } from "@/components/PartnerPanel";
import type { Profile } from "@/lib/contract";
import { SessionProvider, useSession } from "@/lib/session/SessionProvider";
import type { Action } from "@/lib/session/reducer";

const { backing } = vi.hoisted(() => ({ backing: new Map<string, unknown>() }));

vi.mock("idb-keyval", () => ({
  get: vi.fn(async (key: string) => backing.get(key)),
  set: vi.fn(async (key: string, value: unknown) => {
    backing.set(key, value);
  }),
}));

const own: Profile = {
  name: "Asha",
  facts: [],
  style: "Plain, warm, short sentences.",
  phrases: [{ id: "s-yes", text: "Yes.", uses: 1 }],
};

function Probe() {
  const { state, needsSetup } = useSession();
  return (
    <output data-testid="probe">
      {JSON.stringify({
        demoActive: state.demoActive,
        name: state.profile.name,
        typed: state.typed,
        needsSetup,
      })}
    </output>
  );
}

function Seed({ actions }: { actions: Action[] }) {
  const { dispatch } = useSession();
  return (
    <button type="button" onClick={() => actions.forEach(dispatch)}>
      seed
    </button>
  );
}

function probe() {
  return JSON.parse(screen.getByTestId("probe").textContent ?? "{}") as {
    demoActive: boolean;
    name: string;
    typed: string;
    needsSetup: boolean;
  };
}

beforeEach(() => {
  backing.clear();
  localStorage.clear();
  sessionStorage.clear();
  (window as unknown as Record<string, unknown>).SpeechRecognition = class {
    start() {}
    stop() {}
    abort() {}
  };
});

describe("DemoStrip", () => {
  it("is absent outside the demo", async () => {
    backing.set("turn-in-time.profile", own);
    render(
      <SessionProvider>
        <DemoStrip />
        <Probe />
      </SessionProvider>,
    );
    await waitFor(() => expect(probe().name).toBe("Asha"));
    expect(
      screen.queryByRole("region", { name: "Demo conversation" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Exit demo" })).not.toBeInTheDocument();
  });

  it("is present during the demo with the exact copy, and Exit demo restores the user's own name and partner label", async () => {
    backing.set("turn-in-time.profile", own);
    render(
      <SessionProvider>
        <Seed
          actions={[
            { type: "demo/start" },
            { type: "typed/set", text: "y", countsAsKey: true },
          ]}
        />
        <DemoStrip />
        <PartnerPanel />
        <Probe />
      </SessionProvider>,
    );
    await waitFor(() => expect(probe().name).toBe("Asha"));

    act(() => {
      screen.getByRole("button", { name: "seed" }).click();
    });

    expect(screen.getByRole("region", { name: "Demo conversation" })).toBeInTheDocument();
    expect(
      screen.getByText("Demo · You're Meera, at dinner with Sam"),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Exit demo" })).toBeInTheDocument();
    const band = screen.getByRole("banner", { name: "Your partner" });
    expect(band.querySelector(".speaker")).toHaveTextContent("Sam");
    expect(band).toHaveTextContent("Meera is replying…");

    fireEvent.click(screen.getByRole("button", { name: "Exit demo" }));

    expect(
      screen.queryByRole("region", { name: "Demo conversation" }),
    ).not.toBeInTheDocument();
    expect(band.querySelector(".speaker")).toHaveTextContent("Your partner");
    expect(band).toHaveTextContent("Asha is replying…");
    expect(probe().demoActive).toBe(false);
    expect(probe().name).toBe("Asha");
    expect(backing.get("turn-in-time.profile")).toEqual(own);
  });
});
