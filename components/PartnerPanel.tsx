"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { isReplying } from "@/lib/input/quick-phrases";
import { usePartnerLabel } from "@/lib/session/partner";
import { useSession } from "@/lib/session/SessionProvider";
import { useInputSettings } from "@/lib/settings/input";
import { useListener } from "@/lib/speech/listen";

// The partner band: what the partner said, large enough to read across the
// table. The microphone listens for them; when voice input is unavailable or
// denied, the partner types into the box instead. The name label always sits
// on its own row above the words, never inline with them.

// A partner line the microphone picked up from the app's own speech echoes a
// user turn spoken moments ago. Compare normalised text (case, punctuation and
// spacing set aside) and drop it when it matches or sits inside that turn.
const USER_ECHO_MS = 10_000;

function normaliseLine(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function PartnerPanel() {
  const { state, dispatch } = useSession();
  const { settings: input } = useInputSettings();
  const partner = usePartnerLabel();
  const [draft, setDraft] = useState("");
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  const cancelledName = useRef(false);

  const listener = useListener({
    onInterim: (text) => dispatch({ type: "partner/interim", text }),
    onFinal: (text) => {
      const now = Date.now();
      const line = normaliseLine(text);
      const echo = state.turns.some((turn) => {
        if (turn.who !== "user" || now - turn.at > USER_ECHO_MS) return false;
        const said = normaliseLine(turn.text);
        return said === line || said.includes(line);
      });
      if (line !== "" && echo) {
        dispatch({ type: "partner/interim", text: "" });
        return;
      }
      dispatch({ type: "partner/final", text, at: now });
    },
  });

  const lastPartner = [...state.turns].reverse().find((turn) => turn.who === "partner");
  const spoken = lastPartner?.text ?? "";
  const interim = state.partnerInterim;
  const voiceOff = !listener.supported || listener.error !== null;
  // No "Add their name" before there is anyone to name.
  const showNameControl =
    !state.demoActive &&
    (partner.name !== "" || listener.listening || lastPartner !== undefined);

  // The band grows to a sensible maximum, then the text scrolls inside it.
  // Keep the newest words in view whenever the partner speaks.
  const viewportRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    // Flipped text is rotated 180 degrees, so its newest words sit at the top.
    viewport.scrollTop = input.flip ? 0 : viewport.scrollHeight;
  }, [spoken, interim, input.flip, voiceOff]);

  function handleTypedSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;
    dispatch({ type: "partner/final", text, at: Date.now() });
    setDraft("");
  }

  function saveName() {
    if (cancelledName.current) {
      cancelledName.current = false;
      return;
    }
    partner.setName(nameDraft);
    setEditingName(false);
  }

  function startNameEdit() {
    setNameDraft(partner.name);
    cancelledName.current = false;
    setEditingName(true);
  }

  const listenLabel = listener.listening
    ? "Stop listening"
    : partner.name
      ? `Listen to ${partner.name}`
      : "Listen";

  return (
    <header
      className={`band${listener.listening ? " listening" : ""}${voiceOff ? " voice-off" : ""}${input.flip ? " flipped" : ""}`}
      aria-label="Your partner"
      data-tour="band"
    >
      <div className="band-left">
        <div className="band-top">
          <span className="caps speaker">
            {listener.listening && <span className="dot" aria-hidden="true" />}
            {partner.name || "Your partner"}
          </span>
          {voiceOff ? (
            <span className="caps voice-label">Microphone is off</span>
          ) : (
            <button
              type="button"
              className="mic"
              aria-pressed={listener.listening}
              onClick={() => (listener.listening ? listener.stop() : listener.start())}
            >
              {listenLabel}
            </button>
          )}
        </div>

        {voiceOff ? (
          <div className="partner-input-wrap">
            {spoken && (
              <div className="partner-viewport" ref={viewportRef}>
                <p className="partner partner-recent" aria-live="polite">
                  {spoken}
                </p>
              </div>
            )}
            {!listener.supported && (
              <span className="voice-note">
                Voice input isn&apos;t available in this browser. Type what your partner says.
              </span>
            )}
            <form onSubmit={handleTypedSubmit}>
              <input
                className="partner-input"
                type="text"
                inputMode="text"
                autoComplete="off"
                placeholder="Type what they say, then press Enter"
                aria-label="What they say"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
              />
            </form>
          </div>
        ) : (
          <div className="partner-viewport" ref={viewportRef}>
            <p className="partner" aria-live="polite">
              {interim ? (
                <span className="interim">{interim}</span>
              ) : spoken ? (
                spoken
              ) : (
                <span className="interim">
                  Their words will appear here when you press Listen.
                </span>
              )}
            </p>
          </div>
        )}

        {showNameControl && (
          <div className="partner-name">
            {editingName ? (
              <input
                className="partner-name-input"
                type="text"
                maxLength={40}
                autoFocus
                aria-label="Their name"
                placeholder="Their name"
                value={nameDraft}
                onChange={(event) => setNameDraft(event.target.value)}
                onBlur={saveName}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    saveName();
                  } else if (event.key === "Escape") {
                    event.preventDefault();
                    cancelledName.current = true;
                    setEditingName(false);
                  }
                }}
              />
            ) : (
              <button type="button" className="partner-name-button" onClick={startNameEdit}>
                {partner.name ? "Change name" : "Add their name"}
              </button>
            )}
          </div>
        )}

        {isReplying(state) && (
          <p className="replying caps">
            {state.profile.name ? `${state.profile.name} is replying…` : "Replying…"}
          </p>
        )}
      </div>
      <div className="band-side">
        <span className="wordmark">Turn In Time</span>
        <div className="today caps" aria-live="polite">
          Keys saved today<b>{state.savedTotal}</b>
        </div>
      </div>
    </header>
  );
}
