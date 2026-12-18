import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { History } from "@/components/History";
import { savePartnerName } from "@/lib/session/partner";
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

afterEach(() => {
  sessionStorage.clear();
});

describe("History", () => {
  it("lists turns oldest first with Your partner and You, styled differently (role in aria)", () => {
    const actions: Action[] = [
      { type: "partner/final", text: "How was physio this morning?", at: 1000 },
      { type: "user/spoke", text: "Tiring, but I walked to the gate.", at: 2000 },
      { type: "partner/final", text: "Brilliant. Further than last week?", at: 3000 },
    ];
    renderHistory(actions);

    const entries = screen.getAllByRole("listitem");
    expect(entries).toHaveLength(3);
    expect(entries.map((entry) => entry.textContent)).toEqual([
      "Your partner: How was physio this morning?",
      "You: Tiring, but I walked to the gate.",
      "Your partner: Brilliant. Further than last week?",
    ]);

    const user = screen.getByRole("listitem", { name: "You said" });
    const partners = screen.getAllByRole("listitem", { name: "Your partner said" });
    expect(partners).toHaveLength(2);
    expect(user).not.toHaveClass("them");
    expect(user).toHaveClass("me");
    expect(partners[0]).toHaveClass("them");
    expect(partners[1]).toHaveClass("them");
    expect(partners[0].querySelector(".h-who")).toHaveTextContent("Your partner:");
    expect(user.querySelector(".h-who")).toHaveTextContent("You:");
  });

  it("prefixes partner turns with the name the user gave for this tab", () => {
    savePartnerName("Ravi");
    renderHistory([{ type: "partner/final", text: "Tea?", at: 1000 }]);
    const partner = screen.getByRole("listitem", { name: "Ravi said" });
    expect(partner).toHaveTextContent("Ravi: Tea?");
  });

  it("in the demo the partner turns are Sam", () => {
    renderHistory([
      { type: "demo/start" },
      { type: "partner/final", text: "Are you coming to dinner Saturday?", at: 1000 },
    ]);
    expect(screen.getByRole("listitem", { name: "Sam said" })).toHaveTextContent("Sam:");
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
