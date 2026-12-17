import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { StatusLine } from "@/components/StatusLine";
import { SessionProvider, useSession } from "@/lib/session/SessionProvider";
import type { Action } from "@/lib/session/reducer";
import type { Status } from "@/lib/contract";

const requestSuggestRetry = vi.hoisted(() => ({ requestSuggestRetry: vi.fn() }));

vi.mock("@/lib/suggest/retry", () => requestSuggestRetry);

function Seed({ actions, label }: { actions: Action[]; label: string }) {
  const { dispatch } = useSession();
  return (
    <button type="button" onClick={() => actions.forEach(dispatch)}>
      {label}
    </button>
  );
}

function renderStatus(status: Status) {
  const { container } = render(
    <SessionProvider>
      <Seed label="set" actions={[{ type: "status/set", status }]} />
      <StatusLine />
    </SessionProvider>,
  );
  act(() => {
    within(container).getByRole("button", { name: "set" }).click();
  });
  return container;
}

const SAVED_TEXT: Partial<Record<Status, string>> = {
  fallback: "Using your saved phrases while replies catch up",
  offline: "Offline. Using your saved phrases.",
  rate_limited: "Slow down a moment. Using your saved phrases.",
  no_credit: "Live replies are paused. Using your saved phrases.",
};

describe("StatusLine", () => {
  it.each(["idle", "loading", "live"] as Status[])("%s says live replies", (status) => {
    renderStatus(status);
    const line = screen.getByRole("status");
    expect(line).toHaveTextContent("Live replies");
    expect(within(line).queryByRole("button")).toBeNull();
  });

  it.each(Object.entries(SAVED_TEXT) as [Status, string][])(
    "%s says why saved phrases are in use",
    (status, text) => {
      renderStatus(status);
      expect(screen.getByRole("status")).toHaveTextContent(text);
    },
  );

  it("offers a retry button for fallback and offline only", () => {
    for (const status of ["fallback", "offline"] as Status[]) {
      requestSuggestRetry.requestSuggestRetry.mockClear();
      const container = renderStatus(status);
      fireEvent.click(
        within(within(container).getByRole("status")).getByRole("button", {
          name: /try live replies again/i,
        }),
      );
      expect(requestSuggestRetry.requestSuggestRetry).toHaveBeenCalledTimes(1);
    }

    for (const status of ["rate_limited", "no_credit"] as Status[]) {
      const container = renderStatus(status);
      expect(within(within(container).getByRole("status")).queryByRole("button")).toBeNull();
    }
  });
});
