"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useScanHighlight } from "@/components/ScanController";
import { START_DEMO_EVENT } from "@/components/DemoMode";
import { usePartnerLabel } from "@/lib/session/partner";
import { useInputSettings } from "@/lib/settings/input";
import { TOUR_GROUP_ID, TOUR_KEY, TOUR_STEPS, tourStepText } from "@/lib/tour/steps";

// "Show me around": a strip docked directly above the key strip that walks
// through the five parts of the screen, spotlighting each one. It starts by
// itself on the first visit to the app and stays away once finished.

export type Tour = {
  step: number | null;
  nextLabel: string;
  start(): void;
  next(): void;
  back(): void;
  skip(): void;
};

function tourDone(): boolean {
  try {
    return window.localStorage.getItem(TOUR_KEY) === "done";
  } catch {
    return false;
  }
}

function markTourDone(): void {
  try {
    window.localStorage.setItem(TOUR_KEY, "done");
  } catch {
    // Storage unavailable: the tour simply starts again next visit.
  }
}

export function useTour({
  demoVisit,
  hasSavedProfileChanges,
  setupReady = true,
}: {
  demoVisit: boolean;
  hasSavedProfileChanges: boolean;
  setupReady?: boolean;
}): Tour {
  const [step, setStep] = useState<number | null>(null);

  // First visit to the app: start at step 1 once setup is done. The start
  // waits a tick so the first render matches the server's.
  useEffect(() => {
    if (!setupReady) return;
    if (typeof window === "undefined" || tourDone()) return;
    const id = window.setTimeout(() => setStep((current) => current ?? 1), 0);
    return () => window.clearTimeout(id);
  }, [setupReady]);

  const start = useCallback(() => setStep(1), []);

  const finish = useCallback(() => {
    markTourDone();
    setStep(null);
  }, []);

  const lastStep = TOUR_STEPS.length;
  const nextLabel =
    step === lastStep
      ? demoVisit || !hasSavedProfileChanges
        ? "Try a conversation"
        : "Done"
      : "Next";

  const next = useCallback(() => {
    if (step === null) return;
    if (step < lastStep) {
      setStep(step + 1);
      return;
    }
    markTourDone();
    if (nextLabel === "Try a conversation") {
      window.dispatchEvent(new Event(START_DEMO_EVENT));
    }
    setStep(null);
  }, [step, lastStep, nextLabel]);

  const back = useCallback(() => {
    setStep((current) => (current !== null && current > 1 ? current - 1 : current));
  }, []);

  return useMemo(
    () => ({ step, nextLabel, start, next, back, skip: finish }),
    [step, nextLabel, start, next, back, finish],
  );
}

export function TourStrip({ tour }: { tour: Tour }) {
  const { settings: input } = useInputSettings();
  const partner = usePartnerLabel();
  const scan = useScanHighlight();
  const sentenceRef = useRef<HTMLParagraphElement>(null);
  const step = tour.step;

  // Spotlight the step's target.
  useEffect(() => {
    if (step === null) return;
    const target = TOUR_STEPS[step - 1]?.target;
    if (!target) return;
    const element = document.querySelector(`[data-tour="${target}"]`);
    element?.classList.add("spot");
    return () => element?.classList.remove("spot");
  }, [step]);

  // Move focus to the step's sentence so it is read and announced.
  useEffect(() => {
    if (step !== null) sentenceRef.current?.focus();
  }, [step]);

  // Enter is Next and Esc is Skip. In one-switch scanning Enter belongs to
  // the scanner, where the tour's buttons join the cycle.
  useEffect(() => {
    if (step === null) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        tour.skip();
        return;
      }
      if (event.key === "Enter" && !input.scan) {
        event.preventDefault();
        tour.next();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [step, input.scan, tour]);

  if (step === null) return null;

  const groupClass = scan.groupClass(TOUR_GROUP_ID);
  const itemClass = (item: number) => scan.itemClass(TOUR_GROUP_ID, item);
  const backItem = 1;
  const nextItem = step > 1 ? 2 : 1;

  return (
    <section
      className={`tour${groupClass ? ` ${groupClass}` : ""}`}
      aria-label="Show me around"
      aria-live="polite"
      data-scan={scan.groupOn(TOUR_GROUP_ID)}
    >
      <div className="tour-top">
        <span className="caps">
          Show me around · {step} of {TOUR_STEPS.length}
        </span>
        <button
          type="button"
          className={itemClass(0)}
          data-dwell
          data-scan={scan.itemOn(TOUR_GROUP_ID, 0)}
          onClick={tour.skip}
        >
          Skip
        </button>
      </div>
      <p
        id="tour-text"
        className="tour-sentence"
        ref={sentenceRef}
        tabIndex={-1}
      >
        {tourStepText(step - 1, partner.name)}
      </p>
      <div className="tour-acts">
        {step > 1 && (
          <button
            type="button"
            className={`back${itemClass(backItem) ? ` ${itemClass(backItem)}` : ""}`}
            data-dwell
            data-scan={scan.itemOn(TOUR_GROUP_ID, backItem)}
            onClick={tour.back}
          >
            Back
          </button>
        )}
        <button
          type="button"
          className={`next${itemClass(nextItem) ? ` ${itemClass(nextItem)}` : ""}`}
          data-dwell
          data-scan={scan.itemOn(TOUR_GROUP_ID, nextItem)}
          onClick={tour.next}
        >
          {tour.nextLabel}
        </button>
      </div>
    </section>
  );
}
