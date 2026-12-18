"use client";

import { useEffect, useState } from "react";
import { DEMO_SCRIPT } from "@/lib/demo/script";
import { DEMO_PROFILE } from "@/lib/profile/store";
import { useSession } from "@/lib/session/SessionProvider";
import { useSettings } from "@/lib/speech/settings";

// For a judge alone at a laptop: "Try a conversation" loads the demo persona
// and lets them play the user while the browser speaks the partner's side,
// one line at a time. It only speaks and logs turns — it never listens, so no
// microphone or permission is needed. The microphone and the typed partner
// box stay available throughout. The invitation stays available, so a
// returning visitor can replay the conversation from the start.

// Fired by the tour's final button to start the demo from anywhere on the page.
export const START_DEMO_EVENT = "tit:start-demo";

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

export function DemoMode() {
  const { dispatch, endDemo } = useSession();
  const { settings } = useSettings();
  const [started, setStarted] = useState(false);
  const [nextIndex, setNextIndex] = useState(0);

  function start() {
    // The demo persona is for this session only; the user's own saved profile
    // is never overwritten by it.
    dispatch({ type: "profile/set", profile: DEMO_PROFILE, sessionOnly: true });
    setStarted(true);
    setNextIndex(0);
  }

  function nextLine() {
    const line = DEMO_SCRIPT[nextIndex];
    if (!line) return;
    speakPartnerLine(line, settings.voiceURI);
    dispatch({ type: "partner/final", text: line, at: Date.now() });
    setNextIndex(nextIndex + 1);
    if (nextIndex + 1 >= DEMO_SCRIPT.length) endDemo();
  }

  // Arriving from the landing page's "Try a conversation" (/app?demo=1)
  // starts the demo at once, exactly as the button in the app does. The
  // start waits a tick so the first render matches the server's.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("demo") !== "1") return;
    const id = window.setTimeout(() => {
      dispatch({ type: "profile/set", profile: DEMO_PROFILE, sessionOnly: true });
      setStarted(true);
      setNextIndex(0);
    }, 0);
    return () => window.clearTimeout(id);
  }, [dispatch]);

  // The tour's final button asks for the demo to start.
  useEffect(() => {
    function onStart() {
      dispatch({ type: "profile/set", profile: DEMO_PROFILE, sessionOnly: true });
      setStarted(true);
      setNextIndex(0);
    }
    window.addEventListener(START_DEMO_EVENT, onStart);
    return () => window.removeEventListener(START_DEMO_EVENT, onStart);
  }, [dispatch]);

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
