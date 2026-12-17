"use client";

import { useEffect } from "react";

// Dwell selection: rest the pointer on anything marked data-dwell for the
// chosen time and it is pressed, through the same handler as a click. A press
// happens once per visit; the pointer has to leave and come back for another.

export function useDwell({ enabled, ms }: { enabled: boolean; ms: number }): void {
  useEffect(() => {
    if (!enabled || typeof document === "undefined") return;

    let timer: ReturnType<typeof setTimeout> | undefined;
    let target: HTMLElement | null = null;

    const reduced =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function dwellTarget(node: EventTarget | null): HTMLElement | null {
      if (!(node instanceof Element)) return null;
      return node.closest<HTMLElement>("[data-dwell]");
    }

    function clearTimer() {
      if (timer !== undefined) {
        clearTimeout(timer);
        timer = undefined;
      }
    }

    function begin(element: HTMLElement) {
      clearTimer();
      target = element;
      element.classList.add("dwelling");
      if (reduced) element.classList.add("dwell-static");
      element.style.setProperty("--dwell-ms", `${ms}ms`);
      timer = setTimeout(() => {
        timer = undefined;
        if (!target) return;
        const element = target;
        element.classList.remove("dwelling", "dwell-static");
        // Same path as a click: the button's own handler runs.
        element.click();
      }, ms);
    }

    function reset() {
      clearTimer();
      target?.classList.remove("dwelling", "dwell-static");
      target = null;
    }

    function onPointerOver(event: PointerEvent) {
      const element = dwellTarget(event.target);
      if (!element || element === target) return;
      begin(element);
    }

    function onPointerOut(event: PointerEvent) {
      const element = dwellTarget(event.target);
      if (!element || element !== target) return;
      // Moving within the same target is not leaving it.
      const related = event.relatedTarget;
      if (related instanceof Node && element.contains(related)) return;
      reset();
    }

    document.addEventListener("pointerover", onPointerOver);
    document.addEventListener("pointerout", onPointerOut);
    return () => {
      reset();
      document.removeEventListener("pointerover", onPointerOver);
      document.removeEventListener("pointerout", onPointerOut);
    };
  }, [enabled, ms]);
}
