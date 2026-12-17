"use client";

import { useEffect, useRef } from "react";
import type { SuggestEvent, SuggestRequest, Status } from "@/lib/contract";
import { useSession } from "@/lib/session/SessionProvider";

// Keeps the reply list in step with the conversation. Every keystroke
// refreshes the five candidates; a final partner line alone brings zero-key
// replies; interim partner text never triggers a call. A newer request
// always wins: the older one is aborted on the spot and its response, even
// if it lands, is ignored.

const RECENT_TURNS = 6;

function statusForError(code: Extract<SuggestEvent, { type: "error" }>["code"]): Status {
  switch (code) {
    case "rate_limited":
      return "rate_limited";
    case "no_credit":
      return "no_credit";
    default:
      return "fallback";
  }
}

export function useSuggestions(): void {
  const { state, dispatch } = useSession();
  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  const lastPartner = [...state.turns].reverse().find((turn) => turn.who === "partner");
  const partnerKey = lastPartner ? `${lastPartner.at}:${lastPartner.text}` : "";
  const typed = state.typed;
  const prevKeys = useRef<{ typed: string; partnerKey: string } | null>(null);

  useEffect(() => {
    const previous = prevKeys.current;
    prevKeys.current = { typed, partnerKey };
    const firstRun = previous === null;
    const newPartner = partnerKey !== "" && (firstRun || previous.partnerKey !== partnerKey);

    if (typed.trim() === "" && !newPartner) {
      // Nothing to ask for: drop any old replies and go quiet.
      dispatch({ type: "candidates/set", list: [], source: "live" });
      dispatch({ type: "status/set", status: "idle" });
      return;
    }

    const snapshot = stateRef.current;
    const partnerTurn = [...snapshot.turns].reverse().find((turn) => turn.who === "partner");
    const request: SuggestRequest = {
      typed: snapshot.typed,
      partner: partnerTurn?.text ?? "",
      recent: snapshot.turns.slice(-RECENT_TURNS),
      profile: {
        name: snapshot.profile.name,
        facts: snapshot.profile.facts,
        style: snapshot.profile.style,
      },
      recalled: snapshot.recalled.slice(0, 8),
    };

    const controller = new AbortController();
    let active = true;

    dispatch({ type: "candidates/set", list: [], source: "live" });
    dispatch({ type: "status/set", status: "loading" });

    void (async () => {
      try {
        const response = await fetch("/api/suggest", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(request),
          signal: controller.signal,
        });
        if (!response.ok || !response.body) throw new Error(`HTTP ${response.status}`);

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          let newline = buffer.indexOf("\n");
          while (newline >= 0) {
            const line = buffer.slice(0, newline).trim();
            buffer = buffer.slice(newline + 1);
            newline = buffer.indexOf("\n");
            if (!line) continue;
            let event: SuggestEvent;
            try {
              event = JSON.parse(line) as SuggestEvent;
            } catch {
              continue;
            }
            if (!active) {
              void reader.cancel().catch(() => {});
              return;
            }
            if (event.type === "candidate") {
              dispatch({ type: "candidate/at", index: event.index, text: event.text });
            } else if (event.type === "done") {
              dispatch({ type: "status/set", status: "live" });
            } else {
              dispatch({ type: "status/set", status: statusForError(event.code) });
              return;
            }
          }
        }
      } catch (error) {
        if (!active || (error as Error)?.name === "AbortError") return;
        dispatch({ type: "status/set", status: "fallback" });
      }
    })();

    return () => {
      active = false;
      controller.abort();
    };
  }, [typed, partnerKey, dispatch]);
}
