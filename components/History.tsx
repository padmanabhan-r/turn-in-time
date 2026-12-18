"use client";

import { useEffect, useRef } from "react";
import { PARTNER_NAME } from "@/components/PartnerPanel";
import { useSession } from "@/lib/session/SessionProvider";

// What has been said, oldest first: the user's lines in ink, the partner's
// smaller and muted. A newly spoken reply arrives at the bottom and the
// column scrolls to it.

export function History() {
  const { state } = useSession();
  const listRef = useRef<HTMLDivElement>(null);
  const count = state.turns.length;

  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [count]);

  if (count === 0) {
    return <p className="history-empty">Nothing spoken yet.</p>;
  }

  return (
    <div className="history" role="list" aria-label="Turns so far" ref={listRef}>
      {state.turns.map((turn, index) => {
        const partner = turn.who === "partner";
        return (
          <div
            key={`${turn.at}-${index}`}
            role="listitem"
            className={`h ${partner ? "them" : "me"}`}
            aria-label={partner ? `${PARTNER_NAME} said` : "You said"}
          >
            <p>
              <span className="h-who" aria-hidden="true">
                {partner ? `${PARTNER_NAME}:` : "You:"}
              </span>{" "}
              {turn.text}
            </p>
          </div>
        );
      })}
    </div>
  );
}
