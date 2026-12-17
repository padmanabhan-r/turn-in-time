import { act, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { KeysSaved } from "@/components/KeysSaved";
import { SessionProvider, useSession } from "@/lib/session/SessionProvider";
import type { Action } from "@/lib/session/reducer";

function Seed({ actions, label }: { actions: Action[]; label: string }) {
  const { dispatch } = useSession();
  return (
    <button type="button" onClick={() => actions.forEach(dispatch)}>
      {label}
    </button>
  );
}

function renderKeysSaved() {
  render(
    <SessionProvider>
      <Seed label="one-key" actions={[{ type: "typed/set", text: "y", countsAsKey: true }]} />
      <Seed
        label="speak-first"
        actions={[{ type: "user/spoke", text: "Yes, I'd love to.", at: 100 }]}
      />
      <Seed
        label="two-keys"
        actions={[
          { type: "typed/set", text: "y", countsAsKey: true },
          { type: "typed/set", text: "y i", countsAsKey: true },
        ]}
      />
      <Seed label="speak-second" actions={[{ type: "user/spoke", text: "Yes, why not?", at: 200 }]} />
      <KeysSaved />
    </SessionProvider>,
  );
}

describe("KeysSaved", () => {
  it("shows this turn and today in a polite live region", () => {
    renderKeysSaved();
    const region = screen.getByText(/Keys saved:/);
    expect(region).toHaveAttribute("aria-live", "polite");
    expect(region).toHaveTextContent("Keys saved: 0 this turn · 0 today");
  });

  it("updates as replies are spoken", () => {
    renderKeysSaved();

    // One key for "Yes, I'd love to." (14 non-space characters): 13 saved.
    act(() => {
      screen.getByRole("button", { name: "one-key" }).click();
    });
    act(() => {
      screen.getByRole("button", { name: "speak-first" }).click();
    });
    expect(screen.getByText(/Keys saved:/)).toHaveTextContent("Keys saved: 13 this turn · 13 today");

    // Two keys for "Yes, why not?" (11 non-space characters): 9 saved.
    act(() => {
      screen.getByRole("button", { name: "two-keys" }).click();
    });
    act(() => {
      screen.getByRole("button", { name: "speak-second" }).click();
    });
    expect(screen.getByText(/Keys saved:/)).toHaveTextContent("Keys saved: 9 this turn · 22 today");
  });
});
