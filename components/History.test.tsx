import { act, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { History } from "@/components/History";
import { SessionProvider, useSession } from "@/lib/session/SessionProvider";
import type { Action } from "@/lib/session/reducer";

function Seed({ actions }: { actions: Action[] }) {
  const { dispatch } = useSession();
  return (
    <button
      type="button"
      onClick={() => actions.forEach((action) => dispatch(action))}
    >
      seed
    </button>
  );
}

function renderHistory(actions: Action[]) {
  render(
    <SessionProvider>
      <Seed actions={actions} />
      <History />
    </SessionProvider>,
  );
  act(() => {
    screen.getByRole("button", { name: "seed" }).click();
  });
}

describe("History", () => {
  it("lists turns oldest first, partner and user styled differently (role in aria)", () => {
    const actions: Action[] = [
      { type: "partner/final", text: "How was physio this morning?", at: 1000 },
      { type: "user/spoke", text: "Tiring, but I walked to the gate.", at: 2000 },
      { type: "partner/final", text: "Brilliant. Further than last week?", at: 3000 },
    ];
    renderHistory(actions);

    const entries = screen.getAllByRole("listitem");
    expect(entries).toHaveLength(3);
    expect(entries.map((entry) => entry.textContent)).toEqual([
      "Sam: How was physio this morning?",
      "You: Tiring, but I walked to the gate.",
      "Sam: Brilliant. Further than last week?",
    ]);

    const user = screen.getByRole("listitem", { name: "You said" });
    const partners = screen.getAllByRole("listitem", { name: "Sam said" });
    expect(partners).toHaveLength(2);
    expect(user).not.toHaveClass("them");
    expect(user).toHaveClass("me");
    expect(partners[0]).toHaveClass("them");
    expect(partners[1]).toHaveClass("them");
    expect(partners[0].querySelector(".h-who")).toHaveTextContent("Sam:");
    expect(user.querySelector(".h-who")).toHaveTextContent("You:");
  });

  it("shows a quiet empty note before anything is said", () => {
    render(
      <SessionProvider>
        <History />
      </SessionProvider>,
    );
    expect(screen.getByText("Nothing spoken yet.")).toBeInTheDocument();
  });
});
