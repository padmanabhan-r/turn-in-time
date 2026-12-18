"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { DemoMode } from "@/components/DemoMode";
import { DemoStrip } from "@/components/DemoStrip";
import { History } from "@/components/History";
import { KeysSaved } from "@/components/KeysSaved";
import { MoreView } from "@/components/MoreView";
import { OnScreenKeys } from "@/components/OnScreenKeys";
import { QuickPhrases } from "@/components/QuickPhrases";
import { PartnerPanel } from "@/components/PartnerPanel";
import { ProfileEditor } from "@/components/ProfileEditor";
import { ReplyList } from "@/components/ReplyList";
import { ScanController } from "@/components/ScanController";
import { Settings } from "@/components/Settings";
import { Setup } from "@/components/Setup";
import { StatusLine } from "@/components/StatusLine";
import { TourStrip, useTour } from "@/components/Tour";
import { TypedField } from "@/components/TypedField";
import { useDwell } from "@/lib/input/dwell";
import { useIsPhone } from "@/lib/layout/use-is-phone";
import { useRecall } from "@/lib/recall/use-recall";
import { useInputSettings } from "@/lib/settings/input";
import { useSession } from "@/lib/session/SessionProvider";
import { speak } from "@/lib/speech/speak";
import { useSettings } from "@/lib/speech/settings";
import { useSuggestions } from "@/lib/suggest/use-suggestions";

// App shell in the comp's layout: partner band on top, the user's work area
// (typed field and replies, spoken column aside), and the key strip below.
// Each region is filled in by its feature.

export default function Home() {
  const { state, dispatch, loaded, needsSetup, hasSavedProfileChanges } = useSession();
  const { settings } = useSettings();
  const { settings: input } = useInputSettings();

  // The guided tour: starts by itself on the first visit once setup is done,
  // replayable from the aside. A visit from the landing page's "Try a
  // conversation" counts as a demo visit.
  const demoVisit =
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("demo") === "1";
  const tour = useTour({
    demoVisit,
    hasSavedProfileChanges,
    setupReady: loaded && (state.demoActive || demoVisit || !needsSetup),
  });
  const isPhone = useIsPhone();
  const [moreOpen, setMoreOpen] = useState(false);
  const showSetup = needsSetup && !state.demoActive && !demoVisit;

  // Once the demo has started from /app?demo=1, drop the query parameter so
  // leaving the demo shows the setup screen when nothing has been saved yet.
  useEffect(() => {
    if (!demoVisit || !state.demoActive) return;
    window.history.replaceState({}, "", window.location.pathname + window.location.hash);
  }, [demoVisit, state.demoActive]);

  // On a phone the More view replaces the work area and the dock; the band
  // stays. The class lets the stylesheet swap them.
  useEffect(() => {
    document.body.classList.toggle("state-more", moreOpen);
    return () => document.body.classList.remove("state-more");
  }, [moreOpen]);

  // Resting the pointer on a key or reply presses it, when enabled.
  useDwell({ enabled: input.dwell, ms: input.dwellMs });

  // Keeps the five replies in step with the typed letters and the partner.
  useSuggestions();

  // Once per partner line, brings the user's own phrases forward.
  useRecall();

  // The one way a sentence is spoken: say it first, then log the turn. A
  // quick phrase is logged as a quick turn, leaving the draft in place.
  // While a reply is being spoken, further chooses are ignored, so a double
  // tap or a tap followed by Enter logs the turn once. Quick phrases are
  // exempt: they can interrupt a reply and hold the turn.
  const speakingRef = useRef(false);
  const choose = useCallback(
    async (text: string, opts?: { quick?: boolean }) => {
      if (!text.trim()) return;
      const quick = opts?.quick === true;
      if (!quick) {
        if (speakingRef.current) return;
        speakingRef.current = true;
      }
      try {
        await speak(text, { voiceURI: settings.voiceURI || undefined, rate: settings.rate });
        if (quick) {
          dispatch({ type: "user/quick", text, at: Date.now() });
        } else {
          dispatch({ type: "user/spoke", text, at: Date.now() });
        }
      } finally {
        if (!quick) speakingRef.current = false;
      }
    },
    [dispatch, settings.voiceURI, settings.rate],
  );

  const current = state.candidates[0] ?? "";

  if (showSetup) {
    return (
      <>
        <PartnerPanel />
        <Setup onDone={tour.start} />
      </>
    );
  }

  return (
    <ScanController choose={choose} tour={tour}>
      <DemoStrip />
      <PartnerPanel />

      <main>
        <section className="turn" aria-label="Your reply">
          <TypedField />
          <ReplyList choose={choose} />
          {isPhone && (
            <div className="status-phone">
              <StatusLine />
            </div>
          )}
        </section>

        <aside aria-label="Conversation and settings">
          <section className="panel" aria-labelledby="demo-heading">
            <h2 id="demo-heading" className="panel-title">
              Demo conversation
            </h2>
            <DemoMode />
          </section>
          <button type="button" className="tour-open" data-dwell onClick={tour.start}>
            Show me around
          </button>
          <section className="panel" aria-labelledby="spoken-heading">
            <h2 id="spoken-heading" className="panel-title">
              Spoken so far
            </h2>
            <History />
          </section>
          <KeysSaved />
          <details className="panel details">
            <summary className="panel-title">
              Settings
              <span className="disclosure-indicator" aria-hidden="true" />
            </summary>
            <Settings />
          </details>
          <details className="panel details">
            <summary className="panel-title">
              Your profile
              <span className="disclosure-indicator" aria-hidden="true" />
            </summary>
            <ProfileEditor />
          </details>
          {!isPhone && (
            <div className="status-wrap">
              <StatusLine />
            </div>
          )}
        </aside>
      </main>

      {moreOpen && (
        <MoreView
          onBack={() => setMoreOpen(false)}
          onShowTour={() => {
            setMoreOpen(false);
            tour.start();
          }}
        />
      )}

      <TourStrip tour={tour} />

      <nav className="keys" aria-label="Keys">
        <div className="keys-row">
          <QuickPhrases choose={choose} />
          <OnScreenKeys />
        </div>
        <button
          type="button"
          className="more-open"
          data-dwell
          onClick={() => setMoreOpen(true)}
        >
          More
        </button>
        <button
          type="button"
          className="speak"
          data-dwell
          data-tour="speak"
          disabled={!current}
          onClick={() => void choose(current)}
        >
          {current ? "Speak 1" : "Replies coming"}
        </button>
      </nav>
    </ScanController>
  );
}
