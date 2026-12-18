"use client";

import { useSession } from "@/lib/session/SessionProvider";

// The demo is its own labelled mode: a strip across the top names it and
// gives a way out. Outside the demo it renders nothing.

export function DemoStrip() {
  const { state, endDemo } = useSession();
  if (!state.demoActive) return null;

  return (
    <div className="demo-strip" role="region" aria-label="Demo conversation">
      <span className="caps demo-strip-label">
        {"Demo · You're Meera, at dinner with Sam"}
      </span>
      <button type="button" className="demo-exit" data-dwell onClick={endDemo}>
        Exit demo
      </button>
    </div>
  );
}
