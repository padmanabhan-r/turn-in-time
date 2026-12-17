"use client";

import { useEffect, useRef, useState } from "react";
import type { SuggestEvent, SuggestRequest, Status } from "@/lib/contract";
import { localMatch } from "@/lib/fallback/local-match";
import { useSession } from "@/lib/session/SessionProvider";
import { subscribeSuggestRetry } from "@/lib/suggest/retry";

// Keeps the reply list in step with the conversation. Every keystroke
// refreshes the five candidates; a final partner line alone brings zero-key
// replies; interim partner text never triggers a call. A newer request
// always wins: the older one is aborted on the spot and its response, even
// if it lands, is ignored.
//
// Failures keep the replies coming: if no candidate has arrived 1.5 s after
// a request starts, the local matcher fills the list and the status line
// says why; live candidates replace the saved list as soon as they land.
// Offline never fetches; a no-credit answer parks the visit on saved
// phrases.

const RECENT_TURNS = 6;
const FALLBACK_BUDGET_MS = 1500;
const FALLBACK_SIZE = 5;

function isOffline(): boolean {
  return typeof navigator !== "undefined" && navigator.onLine === false;
}

export function useSuggestions(): void {
  const { state, dispatch } = useSession();
  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  // Once the account is out of credit, this visit stays on saved phrases.
  const noCreditRef = useRef(false);
  const [retryCount, setRetryCount] = useState(0);
  useEffect(
    () => subscribeSuggestRetry(() => setRetryCount((count) => count + 1)),
    [],
  );

  const lastPartner = [...state.turns].reverse().find((turn) => turn.who === "partner");
  const partnerKey = lastPartner ? `${lastPartner.at}:${lastPartner.text}` : "";
  const typed = state.typed;
  const prevKeys = useRef<{ typed: string; partnerKey: string; retry: number } | null>(null);

  useEffect(() => {
    const previous = prevKeys.current;
    prevKeys.current = { typed, partnerKey, retry: retryCount };
    const firstRun = previous === null;
    const newPartner = partnerKey !== "" && (firstRun || previous.partnerKey !== partnerKey);
    const retried = previous !== null && previous.retry !== retryCount;

    if (typed.trim() === "" && !newPartner && !retried) {
      // Nothing to ask for: drop any old replies and go quiet.
      dispatch({ type: "candidates/set", list: [], source: "live" });
      dispatch({ type: "status/set", status: "idle" });
      return;
    }
    if (typed.trim() === "" && partnerKey === "") {
      dispatch({ type: "candidates/set", list: [], source: "live" });
      dispatch({ type: "status/set", status: "idle" });
      return;
    }

    const snapshot = stateRef.current;
    const partnerTurn = [...snapshot.turns].reverse().find((turn) => turn.who === "partner");
    const phrases = snapshot.profile.phrases;
    const typedNow = snapshot.typed;
    const fallbackList = () => localMatch(typedNow, phrases, FALLBACK_SIZE);

    if (noCreditRef.current) {
      dispatch({ type: "candidates/set", list: fallbackList(), source: "fallback" });
      dispatch({ type: "status/set", status: "no_credit" });
      return;
    }
    if (isOffline()) {
      dispatch({ type: "candidates/set", list: fallbackList(), source: "fallback" });
      dispatch({ type: "status/set", status: "offline" });
      return;
    }

    const request: SuggestRequest = {
      typed: typedNow,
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
    let liveCount = 0;
    let usedFallback = false;

    const fillFallback = (status: Status) => {
      usedFallback = true;
      dispatch({ type: "candidates/set", list: fallbackList(), source: "fallback" });
      dispatch({ type: "status/set", status });
    };

    dispatch({ type: "candidates/set", list: [], source: "live" });
    dispatch({ type: "status/set", status: "loading" });

    const budget = setTimeout(() => {
      if (active && liveCount === 0) fillFallback("fallback");
    }, FALLBACK_BUDGET_MS);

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
              liveCount += 1;
              clearTimeout(budget);
              if (usedFallback) {
                // Live replies replace the saved list as they arrive.
                usedFallback = false;
                dispatch({ type: "candidates/set", list: [], source: "live" });
              }
              dispatch({ type: "candidate/at", index: event.index, text: event.text });
              dispatch({ type: "status/set", status: "live" });
            } else if (event.type === "done") {
              clearTimeout(budget);
              dispatch({ type: "status/set", status: "live" });
            } else {
              clearTimeout(budget);
              if (event.code === "no_credit") noCreditRef.current = true;
              fillFallback(
                event.code === "no_credit"
                  ? "no_credit"
                  : event.code === "rate_limited"
                    ? "rate_limited"
                    : "fallback",
              );
              return;
            }
          }
        }
      } catch (error) {
        if (!active || (error as Error)?.name === "AbortError") return;
        clearTimeout(budget);
        fillFallback(isOffline() ? "offline" : "fallback");
      }
    })();

    return () => {
      active = false;
      clearTimeout(budget);
      controller.abort();
    };
  }, [typed, partnerKey, retryCount, dispatch]);
}
