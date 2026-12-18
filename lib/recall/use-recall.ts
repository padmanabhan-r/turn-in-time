"use client";

import { useEffect, useRef } from "react";
import type { RecallRequest, RecallResponse } from "@/lib/contract";
import { useSession } from "@/lib/session/SessionProvider";

// Brings the user's own phrases to the surface: once per final partner line,
// the reranker picks the ones closest to the moment, and they go with every
// suggest call. Recall is invisible when it fails — the replies simply carry
// on without the extra context.

export function useRecall(): void {
  const { state, dispatch } = useSession();
  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  const lastPartner = [...state.turns].reverse().find((turn) => turn.who === "partner");
  const partnerKey = lastPartner ? `${lastPartner.at}:${lastPartner.text}` : "";
  // Read the phrase count through a ref so a growing phrase bank does not
  // re-run recall for the same partner line.
  const phraseCountRef = useRef(state.profile.phrases.length);
  useEffect(() => {
    phraseCountRef.current = state.profile.phrases.length;
  }, [state.profile.phrases.length]);

  useEffect(() => {
    if (partnerKey === "" || phraseCountRef.current === 0) return;

    const snapshot = stateRef.current;
    const partnerTurn = [...snapshot.turns].reverse().find((turn) => turn.who === "partner");
    const request: RecallRequest = {
      partner: partnerTurn?.text ?? "",
      recent: snapshot.turns.slice(-2),
      phrases: snapshot.profile.phrases.map((phrase) => ({ id: phrase.id, text: phrase.text })),
    };

    let active = true;
    void (async () => {
      try {
        const response = await fetch("/api/recall", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(request),
        });
        if (!response.ok) return;
        const data = (await response.json()) as RecallResponse;
        if (!active || !Array.isArray(data.ids) || data.ids.length === 0) return;
        const byId = new Map(snapshot.profile.phrases.map((phrase) => [phrase.id, phrase.text]));
        const texts = data.ids
          .map((id) => byId.get(id))
          .filter((text): text is string => typeof text === "string");
        if (texts.length > 0 && active) {
          dispatch({ type: "recall/set", phrases: texts });
        }
      } catch {
        // a quiet miss: recalled stays as it was
      }
    })();

    return () => {
      active = false;
    };
  }, [partnerKey, dispatch]);
}
