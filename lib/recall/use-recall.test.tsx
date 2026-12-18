import { act, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEMO_PROFILE } from "@/lib/profile/demo-persona";
import { useRecall } from "@/lib/recall/use-recall";
import { SessionProvider, useSession } from "@/lib/session/SessionProvider";
import type { Action } from "@/lib/session/reducer";

const fetchMock = vi.fn();

vi.mock("idb-keyval", () => ({
  get: vi.fn(async () => DEMO_PROFILE),
  set: vi.fn(async () => {}),
}));

function Probe() {
  const { state } = useSession();
  return (
    <output data-testid="probe">
      {JSON.stringify({ recalled: state.recalled, status: state.status, typed: state.typed })}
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
  const { state } = useSession();
  useRecall();
  return (
    <>
      <Seed label="interim" actions={[{ type: "partner/interim", text: "Are you com" }]} />
      <Seed
        label="final"
        actions={[{ type: "partner/final", text: "Are you coming to dinner Saturday?", at: 100 }]}
      />
      <Seed label="type" actions={[{ type: "typed/set", text: "y", countsAsKey: true }]} />
      <Seed label="speak" actions={[{ type: "user/spoke", text: "A brand new phrase.", at: 200 }]} />
      <Seed label="first-id" actions={[{ type: "recall/set", phrases: ["Keep me."] }]} />
      <output data-testid="phrase-ids">
        {JSON.stringify(state.profile.phrases.slice(0, 2))}
      </output>
      <Probe />
    </>
  );
}

function probe() {
  return JSON.parse(screen.getByTestId("probe").textContent ?? "{}") as {
    recalled: string[];
    status: string;
    typed: string;
  };
}

function phraseIds(): { id: string; text: string }[] {
  return JSON.parse(screen.getByTestId("phrase-ids").textContent ?? "[]") as {
    id: string;
    text: string;
  }[];
}

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("useRecall", () => {
  it("calls recall on a partner final line only, then dispatches the phrase texts", async () => {
    render(
      <SessionProvider initialProfile={DEMO_PROFILE}>
        <Harness />
      </SessionProvider>,
    );
    await waitFor(() => expect(phraseIds()).toHaveLength(2));
    const [first, second] = phraseIds();
    fetchMock.mockResolvedValue(
      Response.json({ ids: [second.id, "not-a-real-id", first.id] }),
    );

    act(() => {
      screen.getByRole("button", { name: "interim" }).click();
    });
    act(() => {
      screen.getByRole("button", { name: "type" }).click();
    });
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(fetchMock).not.toHaveBeenCalled();

    act(() => {
      screen.getByRole("button", { name: "final" }).click();
    });
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(probe().recalled).toEqual([second.text, first.text]));

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("/api/recall");
    const body = JSON.parse(String(init.body)) as {
      partner: string;
      recent: { who: string; text: string }[];
      phrases: { id: string; text: string }[];
    };
    expect(body.partner).toBe("Are you coming to dinner Saturday?");
    expect(body.phrases.length).toBeGreaterThan(50);
    expect(body.recent.at(-1)).toMatchObject({ who: "partner" });

    // Typing after the final line does not call recall again.
    act(() => {
      screen.getByRole("button", { name: "type" }).click();
    });
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("runs recall once per partner line even when the phrase bank grows", async () => {
    fetchMock.mockResolvedValue(Response.json({ ids: [] }));
    render(
      <SessionProvider initialProfile={DEMO_PROFILE}>
        <Harness />
      </SessionProvider>,
    );
    await waitFor(() => expect(phraseIds()).toHaveLength(2));

    act(() => {
      screen.getByRole("button", { name: "final" }).click();
    });
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));

    // Speaking a reply adds a phrase to the bank; the partner line has not
    // changed, so recall must not run again.
    act(() => {
      screen.getByRole("button", { name: "speak" }).click();
    });
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("a recall failure leaves recalled cleared and shows no error", async () => {
    fetchMock.mockRejectedValue(new TypeError("network down"));

    render(
      <SessionProvider initialProfile={DEMO_PROFILE}>
        <Harness />
      </SessionProvider>,
    );

    act(() => {
      screen.getByRole("button", { name: "first-id" }).click();
    });
    expect(probe().recalled).toEqual(["Keep me."]);

    // A new partner line clears the previous recall; when the new one fails,
    // nothing replaces it and no error is shown.
    act(() => {
      screen.getByRole("button", { name: "final" }).click();
    });
    expect(probe().recalled).toEqual([]);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    await new Promise((resolve) => setTimeout(resolve, 20));

    expect(probe().recalled).toEqual([]);
    expect(probe().status).toBe("idle");
  });

  it("a non-OK response is treated like a failure", async () => {
    fetchMock.mockResolvedValue(new Response("nope", { status: 502 }));

    render(
      <SessionProvider initialProfile={DEMO_PROFILE}>
        <Harness />
      </SessionProvider>,
    );

    act(() => {
      screen.getByRole("button", { name: "final" }).click();
    });
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(probe().recalled).toEqual([]);
  });
});
