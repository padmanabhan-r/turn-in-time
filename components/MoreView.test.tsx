import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { MoreView } from "@/components/MoreView";
import { SessionProvider } from "@/lib/session/SessionProvider";

function renderMore() {
  const onBack = vi.fn();
  const onShowTour = vi.fn();
  render(
    <SessionProvider>
      <MoreView onBack={onBack} onShowTour={onShowTour} />
    </SessionProvider>,
  );
  return { onBack, onShowTour };
}

describe("MoreView", () => {
  it("shows every More section and its controls", () => {
    renderMore();
    const more = screen.getByRole("region", { name: "More" });

    expect(within(more).getByText("Keys saved today")).toBeInTheDocument();
    expect(within(more).getByText("Spoken so far")).toBeInTheDocument();
    expect(within(more).getByText("Demo conversation")).toBeInTheDocument();
    expect(within(more).getByRole("button", { name: "Try a conversation" })).toBeInTheDocument();
    expect(within(more).getByRole("button", { name: "Show me around" })).toBeInTheDocument();
    expect(within(more).getByText("Settings")).toBeInTheDocument();
    expect(within(more).getByText("Your profile")).toBeInTheDocument();
    expect(
      within(more).getByRole("button", { name: "Back to the conversation" }),
    ).toBeInTheDocument();
  });

  it("Back returns to the conversation and Show me around starts the tour", () => {
    const { onBack, onShowTour } = renderMore();
    const more = screen.getByRole("region", { name: "More" });

    fireEvent.click(within(more).getByRole("button", { name: "Show me around" }));
    expect(onShowTour).toHaveBeenCalledTimes(1);

    fireEvent.click(within(more).getByRole("button", { name: "Back to the conversation" }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});
