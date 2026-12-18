"use client";

import { useEffect, useRef } from "react";
import { usePartnerLabel } from "@/lib/session/partner";
import { useSession } from "@/lib/session/SessionProvider";

// What has been said, oldest first: the user's lines in ink, the partner's
// smaller and muted. A newly spoken reply arrives at the bottom and the
// column scrolls to it.

export function History() {
  const { state } = useSession();
  const partner = usePartnerLabel();
  const listRef = useRef<HTMLDivElement>(null);
  const count = state.turns.length;

  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [count]);

  if (count === 0) {
    return <p className="history-empty">Nothing spoken yet.</p>;
  }

  const who = partner.name ? partner.name : "Your partner";

  return (
    <div className="history" role="list" aria-label="Turns so far" ref={listRef}>
      {state.turns.map((turn, index) => {
        const isPartner = turn.who === "partner";
        return (
          <div
            key={`${turn.at}-${index}`}
            role="listitem"
            className={`h ${isPartner ? "them" : "me"}`}
            aria-label={isPartner ? `${who} said` : "You said"}
          >
            <p>
              <span className="h-who" aria-hidden="true">
                {isPartner ? `${who}:` : "You:"}
              </span>{" "}
              {turn.text}
            </p>
          </div>
        );
      })}
    </div>
  );
}
