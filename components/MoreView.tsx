"use client";

import { DemoMode } from "@/components/DemoMode";
import { History } from "@/components/History";
import { ProfileEditor } from "@/components/ProfileEditor";
import { Settings } from "@/components/Settings";
import { useSession } from "@/lib/session/SessionProvider";

// The phone's More view: a full screen that replaces the work area and the
// dock while the band stays. Everything that lives in the aside on a wider
// screen has a home here.

export function MoreView({
  onBack,
  onShowTour,
}: {
  onBack(): void;
  onShowTour(): void;
}) {
  const { state } = useSession();

  return (
    <section className="more" aria-label="More">
      <div className="more-top">
        <span className="caps">More</span>
        <button type="button" data-dwell onClick={onBack}>
          Back to the conversation
        </button>
      </div>
      <section>
        <span className="caps">Keys saved today</span>
        <span className="big">{state.savedTotal}</span>
      </section>
      <section>
        <span className="caps">Spoken so far</span>
        <History />
      </section>
      <section>
        <span className="caps">Demo conversation</span>
        <DemoMode autoStart={false} />
      </section>
      <section>
        <button type="button" className="outline" data-dwell onClick={onShowTour}>
          Show me around
        </button>
      </section>
      <section>
        <details>
          <summary className="caps">
            Settings <span aria-hidden="true">▾</span>
          </summary>
          <Settings />
        </details>
      </section>
      <section>
        <details>
          <summary className="caps">
            Your profile <span aria-hidden="true">▾</span>
          </summary>
          <ProfileEditor />
        </details>
      </section>
    </section>
  );
}
