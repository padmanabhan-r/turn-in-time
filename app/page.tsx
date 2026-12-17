"use client";

import { useCallback, type CSSProperties } from "react";
import { History } from "@/components/History";
import { OnScreenKeys } from "@/components/OnScreenKeys";
import { QuickPhrases } from "@/components/QuickPhrases";
import { PartnerPanel } from "@/components/PartnerPanel";
import { ProfileEditor } from "@/components/ProfileEditor";
import { ScanController } from "@/components/ScanController";
import { Settings } from "@/components/Settings";
import { useDwell } from "@/lib/input/dwell";
import { useInputSettings } from "@/lib/settings/input";
import { useSession } from "@/lib/session/SessionProvider";
import { speak } from "@/lib/speech/speak";
import { useSettings } from "@/lib/speech/settings";

// App shell in the comp's layout: partner band on top, the user's work area
// (typed field and replies, spoken column aside), and the key strip below.
// Each region is filled in by its feature; the skeleton rows stand in for
// replies that have not loaded yet.

const SKELETON_WIDTHS = [62, 48, 70, 55, 40];

export default function Home() {
  const { state, dispatch } = useSession();
  const { settings } = useSettings();
  const { settings: input } = useInputSettings();

  // Resting the pointer on a key or reply presses it, when enabled.
  useDwell({ enabled: input.dwell, ms: input.dwellMs });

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
          <div className="typed">
            <span className="caps">You typed</span>
            <span
              className="mono"
              aria-label={state.typed ? `You typed ${state.typed}` : "Nothing typed yet"}
            >
              {state.typed}
            </span>
            <span className="caret" aria-hidden="true" />
          </div>
          <ol aria-label="Replies">
            {SKELETON_WIDTHS.map((width, i) => (
              <li key={i}>
                <div className="row skeleton" style={{ "--w": `${width}%` } as CSSProperties}>
                  <span className="key">{i + 1}</span>
                  <span className="reply" />
                  <span />
                </div>
              </li>
            ))}
          </ol>
        </section>

        <aside aria-label="Spoken so far">
          <span className="caps">Spoken so far</span>
          <History />
          <details className="profile-details">
            <summary className="caps">Settings</summary>
            <Settings />
          </details>
          <details className="profile-details">
            <summary className="caps">Your profile</summary>
            <ProfileEditor />
          </details>
          <div className="status" role="status">
            <span className="sdot" aria-hidden="true" />
            <div>
              <span>Live replies</span>
            </div>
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
