"use client";

import { useCallback } from "react";
import { DemoMode } from "@/components/DemoMode";
import { History } from "@/components/History";
import { KeysSaved } from "@/components/KeysSaved";
import { OnScreenKeys } from "@/components/OnScreenKeys";
import { QuickPhrases } from "@/components/QuickPhrases";
import { PartnerPanel } from "@/components/PartnerPanel";
import { ProfileEditor } from "@/components/ProfileEditor";
import { ReplyList } from "@/components/ReplyList";
import { ScanController } from "@/components/ScanController";
import { Settings } from "@/components/Settings";
import { StatusLine } from "@/components/StatusLine";
import { TypedField } from "@/components/TypedField";
import { useDwell } from "@/lib/input/dwell";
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
  const { state, dispatch } = useSession();
  const { settings } = useSettings();
  const { settings: input } = useInputSettings();

  // Resting the pointer on a key or reply presses it, when enabled.
  useDwell({ enabled: input.dwell, ms: input.dwellMs });

  // Keeps the five replies in step with the typed letters and the partner.
  useSuggestions();

  // Once per partner line, brings the user's own phrases forward.
  useRecall();

  // The one way a sentence is spoken: say it first, then log the turn. A
  // quick phrase is logged as a quick turn, leaving the draft in place.
  const choose = useCallback(
    async (text: string, opts?: { quick?: boolean }) => {
      if (!text.trim()) return;
      await speak(text, { voiceURI: settings.voiceURI || undefined, rate: settings.rate });
      if (opts?.quick) {
        dispatch({ type: "user/quick", text, at: Date.now() });
      } else {
        dispatch({ type: "user/spoke", text, at: Date.now() });
      }
    },
    [dispatch, settings.voiceURI, settings.rate],
  );

  const current = state.candidates[0] ?? "";

  return (
    <ScanController choose={choose}>
      <PartnerPanel />

      <main>
        <section className="turn" aria-label="Your reply">
          <TypedField />
          <ReplyList choose={choose} />
        </section>

        <aside aria-label="Spoken so far">
          <DemoMode />
          <span className="caps">Spoken so far</span>
          <History />
          <KeysSaved />
          <details className="profile-details">
            <summary className="caps">Settings</summary>
            <Settings />
          </details>
          <details className="profile-details">
            <summary className="caps">Your profile</summary>
            <ProfileEditor />
          </details>
          <div className="status-wrap">
            <StatusLine />
          </div>
        </aside>
      </main>

      <nav className="keys" aria-label="Keys">
        <div className="keys-row">
          <QuickPhrases choose={choose} />
          <OnScreenKeys />
        </div>
        <button
          type="button"
          className="speak"
          data-dwell
          disabled={!current}
          onClick={() => void choose(current)}
        >
          {current ? "Speak 1" : "Replies coming"}
        </button>
      </nav>
    </ScanController>
  );
}
