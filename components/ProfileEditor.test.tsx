import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ProfileEditor } from "@/components/ProfileEditor";
import { starterProfile } from "@/lib/profile/starter";
import { SessionProvider } from "@/lib/session/SessionProvider";

function renderEditor() {
  return render(
    <SessionProvider>
      <ProfileEditor />
    </SessionProvider>,
  );
}

async function nameField() {
  const field = screen.getByRole("textbox", { name: "Name" });
  await waitFor(() => expect(field).toHaveValue(starterProfile().name));
  return field;
}

describe("ProfileEditor", () => {
  it("shows the notice when the browser won't keep the profile after closing", async () => {
    renderEditor();
    expect(
      await screen.findByText("This browser won't keep your profile after you close it."),
    ).toBeInTheDocument();
  });

  it("pasting three lines adds three phrases, skipping blanks and duplicates", async () => {
    renderEditor();
    await nameField();

    const initial = screen.getAllByRole("textbox", { name: /^Phrase \d+$/ }).length;

    const paste = screen.getByRole("textbox", { name: "Paste phrases, one per line" });
    fireEvent.change(paste, {
      target: { value: "No, thanks.\n\nLet's go.\nNo, thanks.\nSee you then." },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add phrases" }));

    await waitFor(() => {
      expect(screen.getAllByRole("textbox", { name: /^Phrase \d+$/ })).toHaveLength(initial + 3);
    });
    const values = screen
      .getAllByRole("textbox", { name: /^Phrase \d+$/ })
      .map((input) => (input as HTMLInputElement).value);
    expect(values).toContain("No, thanks.");
    expect(values).toContain("Let's go.");
    expect(values).toContain("See you then.");
    expect(values.filter((value) => value === "No, thanks.")).toHaveLength(1);
    expect(paste).toHaveValue("");
  });

  it("Reset to the starter set asks for confirmation in the page (no browser dialog)", async () => {
    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(true);
    renderEditor();
    const name = await nameField();

    fireEvent.change(name, { target: { value: "Someone else" } });
    expect(name).toHaveValue("Someone else");

    fireEvent.click(screen.getByRole("button", { name: "Reset to the starter set" }));
    expect(confirmSpy).not.toHaveBeenCalled();
    expect(screen.getByText("Reset your profile to the starter set?")).toBeInTheDocument();
    // Not reset until the user confirms.
    expect(name).toHaveValue("Someone else");

    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    // The name is kept; the phrase bank returns to the neutral starter set.
    expect(name).toHaveValue("Someone else");
    const phrases = screen
      .getAllByRole("textbox", { name: /^Phrase \d+$/ })
      .map((input) => (input as HTMLInputElement).value);
    expect(phrases).toEqual(starterProfile().phrases.map((phrase) => phrase.text));
    expect(screen.queryByText("Reset your profile to the starter set?")).not.toBeInTheDocument();
    confirmSpy.mockRestore();
  });

  it("importing invalid JSON shows a message and leaves the profile unchanged", async () => {
    renderEditor();
    const name = await nameField();

    const file = new File(["{ not json"], "profile.json", { type: "application/json" });
    const input = screen.getByLabelText("Import profile");
    fireEvent.change(input, { target: { files: [file] } });

    expect(await screen.findByRole("alert")).toHaveTextContent("That file is not valid JSON.");
    expect(name).toHaveValue(starterProfile().name);
  });
});
