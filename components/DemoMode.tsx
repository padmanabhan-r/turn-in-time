"use client";

import { useCallback, useEffect, type Dispatch } from "react";
import { DEMO_SCRIPT } from "@/lib/demo/script";
import type { Action } from "@/lib/session/reducer";
import { useSession } from "@/lib/session/SessionProvider";
import { useSettings } from "@/lib/speech/settings";

// For a judge alone at a laptop: "Try a conversation" loads the demo persona
// and lets them play the user while the browser speaks the partner's side,
// one line at a time. It only speaks and logs turns — it never listens, so no
// microphone or permission is needed. The microphone and the typed partner
// box stay available throughout. The invitation stays available, so a
// returning visitor can replay the conversation from the start.

// Fired by the tour's final button and the empty state to start the demo
// from anywhere on the page.
export const START_DEMO_EVENT = "tit:start-demo";

// Fired by the demo's empty-state button in the reply area to play the next
// line through the same path as the aside's Next line button.
export const NEXT_DEMO_EVENT = "tit:demo-next";

function speakPartnerLine(text: string, userVoiceURI: string): void {
  if (
    typeof window === "undefined" ||
    typeof window.speechSynthesis === "undefined" ||
    typeof window.SpeechSynthesisUtterance === "undefined"
  ) {
    return;
  }
  const synth = window.speechSynthesis;
  const utterance = new window.SpeechSynthesisUtterance(text);
  const voices = typeof synth.getVoices === "function" ? synth.getVoices() : [];
  // A voice of the partner's own: never the one the user chose to speak in.
  const partnerVoice =
    voices.find((voice) => voice.voiceURI !== userVoiceURI && voice.lang.startsWith("en")) ??
    voices.find((voice) => voice.voiceURI !== userVoiceURI);
  if (partnerVoice) utterance.voice = partnerVoice;
  synth.speak(utterance);
}

// Play one partner line: speak it, show it in the band, and move on. The
// last line ends the demo and hands the user's own profile back.
export function playDemoLine(index: number, dispatch: Dispatch<Action>, voiceURI: string): void {
  const line = DEMO_SCRIPT[index];
  if (!line) return;
  speakPartnerLine(line, voiceURI);
  dispatch({ type: "partner/final", text: line, at: Date.now() });
  dispatch({ type: "demo/advance" });
  if (index + 1 >= DEMO_SCRIPT.length) dispatch({ type: "demo/end" });
}

// Starting from a click is a user gesture, so the first line is spoken and
// shown at once. The demo persona is for this session only; the user's own
// saved profile is never overwritten by it.
export function startDemo(dispatch: Dispatch<Action>, voiceURI: string): void {
  dispatch({ type: "demo/start" });
  playDemoLine(0, dispatch, voiceURI);
}

export function DemoMode({ autoStart = true }: { autoStart?: boolean } = {}) {
  const { state, dispatch } = useSession();
  const { settings } = useSettings();
  const started = state.demoActive;
  const nextIndex = state.demoNextIndex;

  const start = useCallback(() => {
    startDemo(dispatch, settings.voiceURI);
  }, [dispatch, settings.voiceURI]);

  function nextLine() {
    playDemoLine(nextIndex, dispatch, settings.voiceURI);
  }

  // Arriving from the landing page's "Try a conversation" (/app?demo=1)
  // starts the demo at once, exactly as the button in the app does. Browsers
  // block speech without a click, so the first line waits for Next line. The
  // start waits a tick so the first render matches the server's.
  useEffect(() => {
    if (!autoStart) return;
    if (new URLSearchParams(window.location.search).get("demo") !== "1") return;
    const id = window.setTimeout(() => dispatch({ type: "demo/start" }), 0);
    return () => window.clearTimeout(id);
  }, [dispatch, autoStart]);

  // The tour's final button and the empty state ask for the demo to start.
  useEffect(() => {
    window.addEventListener(START_DEMO_EVENT, start);
    return () => window.removeEventListener(START_DEMO_EVENT, start);
  }, [start]);

  // The reply area's empty-state Next line button plays the next line.
  useEffect(() => {
    function onNext() {
      const line = DEMO_SCRIPT[nextIndex];
      if (!line) return;
      playDemoLine(nextIndex, dispatch, settings.voiceURI);
    }
    window.addEventListener(NEXT_DEMO_EVENT, onNext);
    return () => window.removeEventListener(NEXT_DEMO_EVENT, onNext);
  }, [nextIndex, dispatch, settings.voiceURI]);

  if (!started) {
    return (
      <div className="demo">
        <button type="button" className="profile-button" data-dwell onClick={start}>
          Try a conversation
        </button>
        <span className="demo-note">No microphone needed.</span>
      </div>
    );
  }

  const finished = nextIndex >= DEMO_SCRIPT.length;
  return (
    <div className="demo">
      <button
        type="button"
        className="profile-button"
        data-dwell
        disabled={finished}
        onClick={nextLine}
      >
        Next line
      </button>
      <span className="demo-note">
        {finished ? "That's the whole conversation." : `Line ${nextIndex + 1} of ${DEMO_SCRIPT.length}`}
      </span>
    </div>
  );
}
