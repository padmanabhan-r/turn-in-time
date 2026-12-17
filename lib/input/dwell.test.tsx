import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useDwell } from "@/lib/input/dwell";
import { useInputSettings } from "@/lib/settings/input";

const onClick = vi.fn();

function Harness({ enabled, ms }: { enabled: boolean; ms: number }) {
  useDwell({ enabled, ms });
  return (
    <button type="button" data-dwell onClick={onClick}>
      {"Yes, I'd love to."}
    </button>
  );
}

function DefaultHarness() {
  const { settings } = useInputSettings();
  return <Harness enabled={settings.dwell} ms={settings.dwellMs} />;
}

function rest(ms = 1000) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

beforeEach(() => {
  vi.useFakeTimers();
  onClick.mockClear();
  localStorage.clear();
});

afterEach(() => {
  vi.useRealTimers();
  localStorage.clear();
  delete (window as unknown as Record<string, unknown>).matchMedia;
});

describe("useDwell", () => {
  it("resting on a reply for dwellMs presses it once", () => {
    render(<Harness enabled ms={1000} />);
    const reply = screen.getByRole("button", { name: "Yes, I'd love to." });

    fireEvent.pointerOver(reply, { relatedTarget: document.body });
    rest(999);
    expect(onClick).not.toHaveBeenCalled();

    rest(1);
    expect(onClick).toHaveBeenCalledTimes(1);
    rest(5000);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("leaving early presses nothing", () => {
    render(<Harness enabled ms={1000} />);
    const reply = screen.getByRole("button", { name: "Yes, I'd love to." });

    fireEvent.pointerOver(reply, { relatedTarget: document.body });
    rest(500);
    fireEvent.pointerOut(reply, { relatedTarget: document.body });
    rest(5000);

    expect(onClick).not.toHaveBeenCalled();
    expect(reply).not.toHaveClass("dwelling");
  });

  it("staying after a press does not press again until the pointer leaves and returns", () => {
    render(<Harness enabled ms={1000} />);
    const reply = screen.getByRole("button", { name: "Yes, I'd love to." });

    fireEvent.pointerOver(reply, { relatedTarget: document.body });
    rest(1000);
    expect(onClick).toHaveBeenCalledTimes(1);

    rest(5000);
    expect(onClick).toHaveBeenCalledTimes(1);

    fireEvent.pointerOut(reply, { relatedTarget: document.body });
    rest(1000);
    expect(onClick).toHaveBeenCalledTimes(1);

    fireEvent.pointerOver(reply, { relatedTarget: document.body });
    rest(1000);
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it("is off by default", () => {
    render(<DefaultHarness />);
    const reply = screen.getByRole("button", { name: "Yes, I'd love to." });

    fireEvent.pointerOver(reply, { relatedTarget: document.body });
    rest(5000);

    expect(onClick).not.toHaveBeenCalled();
    expect(reply).not.toHaveClass("dwelling");
  });

  it("with reduced motion the fill is a static outline", () => {
    (window as unknown as Record<string, unknown>).matchMedia = (query: string) => ({
      matches: query === "(prefers-reduced-motion: reduce)",
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    });
    render(<Harness enabled ms={1000} />);
    const reply = screen.getByRole("button", { name: "Yes, I'd love to." });

    fireEvent.pointerOver(reply, { relatedTarget: document.body });
    expect(reply).toHaveClass("dwelling", "dwell-static");

    rest(1000);
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
