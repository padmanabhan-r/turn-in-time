import { act, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEMO_PROFILE } from "@/lib/profile/demo-persona";
import { SessionProvider, useSession } from "@/lib/session/SessionProvider";
import type { Action } from "@/lib/session/reducer";
import { useSuggestions } from "@/lib/suggest/use-suggestions";

const fetchMock = vi.fn();

vi.mock("idb-keyval", () => ({
  get: vi.fn(async () => DEMO_PROFILE),
  set: vi.fn(async () => {}),
}));

function Probe() {
  const { state } = useSession();
  return (
    <output data-testid="probe">
      {JSON.stringify({
        typed: state.typed,
        candidates: state.candidates,
        status: state.status,
        source: state.candidateSource,
      })}
    </output>
  );
}

function Seed({ actions, label }: { actions: Action[]; label: string }) {
  const { dispatch } = useSession();
  return (
    <button type="button" onClick={() => actions.forEach(dispatch)}>
      {label}
    </button>
  );
}

function Harness() {
  useSuggestions();
  return (
    <>
      <Seed label="type-y" actions={[{ type: "typed/set", text: "y", countsAsKey: true }]} />
      <Seed label="type-yi" actions={[{ type: "typed/set", text: "y i", countsAsKey: true }]} />
      <Seed label="clear" actions={[{ type: "typed/set", text: "", countsAsKey: false }]} />
      <Seed label="interim" actions={[{ type: "partner/interim", text: "Are you com" }]} />
      <Seed
        label="final"
        actions={[
          { type: "partner/final", text: "Are you coming to dinner Saturday?", at: 100 },
        ]}
      />
      <Probe />
    </>
  );
}

function renderHarness() {
  render(
    <SessionProvider initialProfile={DEMO_PROFILE}>
      <Harness />
    </SessionProvider>,
  );
}

function probe() {
  return JSON.parse(screen.getByTestId("probe").textContent ?? "{}") as {
    typed: string;
    candidates: string[];
    status: string;
    source: string;
  };
}

function ndjson(events: unknown[]): Response {
  const text = events.map((event) => `${JSON.stringify(event)}\n`).join("");
  return new Response(text, {
    status: 200,
    headers: { "Content-Type": "application/x-ndjson" },
  });
}

function requestBody(call: number): { typed: string; partner: string; recent: unknown[] } {
  const [, init] = fetchMock.mock.calls[call] as [string, RequestInit];
  return JSON.parse(String(init.body));
}

function requestSignal(call: number): AbortSignal {
  const [, init] = fetchMock.mock.calls[call] as [string, RequestInit];
  return init.signal as AbortSignal;
}

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("useSuggestions", () => {
  it("ignores a response for an older typed value", async () => {
    const pending: { resolve: (response: Response) => void }[] = [];
    fetchMock.mockImplementation(
      () =>
        new Promise<Response>((resolve) => {
          pending.push({ resolve });
        }),
    );

    renderHarness();

    act(() => {
      screen.getByRole("button", { name: "type-y" }).click();
    });
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));

    act(() => {
      screen.getByRole("button", { name: "type-yi" }).click();
    });
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));

    expect(requestSignal(0).aborted).toBe(true);
    expect(requestSignal(1).aborted).toBe(false);

    // The older response lands first, then the newer one.
    await act(async () => {
      pending[0].resolve(
        ndjson([
          { type: "candidate", index: 0, text: "Yes." },
          { type: "done", ms: 10, source: "live" },
        ]),
      );
    });
    await act(async () => {
      pending[1].resolve(
        ndjson([
          { type: "candidate", index: 0, text: "Yes, I'd love to." },
          { type: "done", ms: 10, source: "live" },
        ]),
      );
    });

    await waitFor(() => expect(probe().status).toBe("live"));
    expect(probe().candidates).toEqual(["Yes, I'd love to."]);
  });

  it("interim partner text does not call suggest", async () => {
    renderHarness();
    act(() => {
      screen.getByRole("button", { name: "interim" }).click();
    });
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("a partner final line with empty typed calls suggest once", async () => {
    fetchMock.mockResolvedValue(
      ndjson([
        { type: "candidate", index: 0, text: "Yes, wonderful." },
        { type: "done", ms: 10, source: "live" },
      ]),
    );
    renderHarness();

    act(() => {
      screen.getByRole("button", { name: "final" }).click();
    });
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(probe().candidates).toEqual(["Yes, wonderful."]));

    const body = requestBody(0);
    expect(body.typed).toBe("");
    expect(body.partner).toBe("Are you coming to dinner Saturday?");
    expect(body.recent).toHaveLength(1);

    act(() => {
      screen.getByRole("button", { name: "interim" }).click();
    });
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("empty typed and no partner turn makes no call", async () => {
    fetchMock.mockResolvedValue(ndjson([{ type: "done", ms: 1, source: "live" }]));
    renderHarness();
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(fetchMock).not.toHaveBeenCalled();

    // Typing then clearing the field stops the calls and empties the list.
    act(() => {
      screen.getByRole("button", { name: "type-y" }).click();
    });
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(probe().status).toBe("live"));

    act(() => {
      screen.getByRole("button", { name: "clear" }).click();
    });
    await waitFor(() => expect(probe().candidates).toEqual([]));
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe("useSuggestions failure handling", () => {
  it("no candidate within 1.5 s fills the list from saved phrases; live candidates replace them", async () => {
    vi.useFakeTimers();
    try {
      const pending: { resolve: (response: Response) => void }[] = [];
      fetchMock.mockImplementation(
        () =>
          new Promise<Response>((resolve) => {
            pending.push({ resolve });
          }),
      );
      renderHarness();

      act(() => {
        screen.getByRole("button", { name: "type-yi" }).click();
      });
      await act(async () => {
        await vi.advanceTimersByTimeAsync(1600);
      });

      expect(probe().status).toBe("fallback");
      expect(probe().source).toBe("fallback");
      expect(probe().candidates).toContain("Yes, I'd love to.");

      // The live response lands after the budget: it replaces the fallback.
      await act(async () => {
        pending[0].resolve(
          ndjson([
            { type: "candidate", index: 0, text: "Yes, I'll be there." },
            { type: "done", ms: 10, source: "live" },
          ]),
        );
        await vi.advanceTimersByTimeAsync(10);
      });

      expect(probe().status).toBe("live");
      expect(probe().source).toBe("live");
      expect(probe().candidates).toEqual(["Yes, I'll be there."]);
    } finally {
      vi.useRealTimers();
    }
  });

  it("offline makes no fetch, shows the saved list and the offline status", () => {
    Object.defineProperty(window.navigator, "onLine", {
      value: false,
      configurable: true,
    });
    try {
      renderHarness();
      act(() => {
        screen.getByRole("button", { name: "type-yi" }).click();
      });

      expect(fetchMock).not.toHaveBeenCalled();
      expect(probe().status).toBe("offline");
      expect(probe().source).toBe("fallback");
      expect(probe().candidates).toContain("Yes, I'd love to.");
    } finally {
      Object.defineProperty(window.navigator, "onLine", {
        value: true,
        configurable: true,
      });
    }
  });

  it("a no_credit error parks this visit on saved phrases", async () => {
    fetchMock.mockResolvedValueOnce(
      ndjson([{ type: "error", code: "no_credit" }]),
    );
    renderHarness();

    act(() => {
      screen.getByRole("button", { name: "type-yi" }).click();
    });
    await waitFor(() => expect(probe().status).toBe("no_credit"));
    expect(probe().source).toBe("fallback");
    expect(probe().candidates).toContain("Yes, I'd love to.");

    // Later calls go straight to the saved phrases, no fetch.
    act(() => {
      screen.getByRole("button", { name: "type-y" }).click();
    });
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(probe().status).toBe("no_credit");
    expect(probe().candidates.length).toBeGreaterThan(0);
  });

  it("retry asks for live replies again", async () => {
    const { requestSuggestRetry } = await import("@/lib/suggest/retry");
    Object.defineProperty(window.navigator, "onLine", {
      value: false,
      configurable: true,
    });
    try {
      fetchMock.mockResolvedValue(
        ndjson([
          { type: "candidate", index: 0, text: "Yes, I'd love to." },
          { type: "done", ms: 1, source: "live" },
        ]),
      );
      renderHarness();

      act(() => {
        screen.getByRole("button", { name: "final" }).click();
      });
      expect(fetchMock).not.toHaveBeenCalled();

      Object.defineProperty(window.navigator, "onLine", {
        value: true,
        configurable: true,
      });
      act(() => {
        requestSuggestRetry();
      });
      expect(fetchMock).toHaveBeenCalledTimes(1);
      await waitFor(() => expect(probe().status).toBe("live"));
    } finally {
      Object.defineProperty(window.navigator, "onLine", {
        value: true,
        configurable: true,
      });
    }
  });
});
