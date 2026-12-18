import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import LandingPage, { metadata } from "@/app/page";

describe("landing page", () => {
  it("renders the headline and both actions with the right hrefs", () => {
    render(<LandingPage />);

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: "By the time you've typed it, they've moved on.",
      }),
    ).toBeInTheDocument();

    const tryLinks = screen.getAllByRole("link", { name: "Try a conversation" });
    expect(tryLinks).toHaveLength(2);
    for (const link of tryLinks) {
      expect(link).toHaveAttribute("href", "/app?demo=1");
    }
    expect(screen.getByRole("link", { name: "Open the app" })).toHaveAttribute("href", "/app");
    expect(screen.getByRole("link", { name: "Or open the app" })).toHaveAttribute("href", "/app");
    expect(screen.getByRole("link", { name: "How it was measured" })).toHaveAttribute(
      "href",
      "https://github.com/padmanabhan-r/turn-in-time/blob/main/eval/results.md",
    );
    expect(screen.getByRole("link", { name: "Source on GitHub" })).toHaveAttribute(
      "href",
      "https://github.com/padmanabhan-r/turn-in-time",
    );
  });

  it("sets the title and description from the comp's meta tag", () => {
    expect(metadata.title).toBe("Turn In Time: reply while it's still your turn");
    expect(metadata.description).toBe(
      "For people who speak through a typing device. Type a few initials and Turn In Time offers five full replies in your own words. One tap speaks one.",
    );
  });
});
