"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";

// Partner listening through the browser's Web Speech API. Chrome and Edge
// provide SpeechRecognition; Safari may expose the webkit-prefixed name. When
// neither is there, `supported` is false and the partner types instead.

export type ListenerError = "denied" | "unsupported" | null;

export type ListenerOptions = {
  onInterim(text: string): void;
  onFinal(text: string): void;
};

export type Listener = {
  supported: boolean;
  listening: boolean;
  error: ListenerError;
  start(): void;
  stop(): void;
};

type RecognitionResultLike = { isFinal: boolean; 0: { transcript: string } };

type RecognitionEventLike = {
  resultIndex: number;
  results: ArrayLike<RecognitionResultLike>;
};

type RecognitionErrorEventLike = { error: string };

export type RecognitionLike = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: RecognitionEventLike) => void) | null;
  onerror: ((event: RecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
};

export type RecognitionCtor = new () => RecognitionLike;

function recognitionCtor(): RecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: RecognitionCtor;
    webkitSpeechRecognition?: RecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const subscribeNoop = () => () => {};

// Permission refused, no usable microphone, or the recognition service could
// not be reached: in each case the microphone cannot be relied on, so the
// partner types instead.
function stopsListening(error: string): boolean {
  return (
    error === "not-allowed" ||
    error === "service-not-allowed" ||
    error === "audio-capture" ||
    error === "network"
  );
}

export function useListener({ onInterim, onFinal }: ListenerOptions): Listener {
  const supported = useSyncExternalStore(
    subscribeNoop,
    () => recognitionCtor() !== null,
    () => false,
  );
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<ListenerError>(null);

  const recognitionRef = useRef<RecognitionLike | null>(null);
  const shouldListenRef = useRef(false);
  const callbacksRef = useRef({ onInterim, onFinal });

  useLayoutEffect(() => {
    callbacksRef.current = { onInterim, onFinal };
  }, [onInterim, onFinal]);

  const getRecognition = useCallback((): RecognitionLike | null => {
    if (recognitionRef.current) return recognitionRef.current;
    const Ctor = recognitionCtor();
    if (!Ctor) return null;

    const recognition = new Ctor();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    recognition.onresult = (event) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const text = result[0]?.transcript ?? "";
        if (result.isFinal) {
          const finalText = text.trim();
          if (finalText) callbacksRef.current.onFinal(finalText);
        } else {
          interim += text;
        }
      }
      const trimmed = interim.trim();
      if (trimmed) callbacksRef.current.onInterim(trimmed);
    };

    recognition.onerror = (event) => {
      if (stopsListening(event.error)) {
        // The browser will end the session too; stop restarting first.
        shouldListenRef.current = false;
        setError("denied");
        setListening(false);
      }
    };

    recognition.onend = () => {
      // Chrome ends recognition after a stretch of silence. While the user
      // still has listening on, pick the session back up.
      if (shouldListenRef.current) {
        try {
          recognition.start();
        } catch {
          shouldListenRef.current = false;
          setListening(false);
        }
      } else {
        setListening(false);
      }
    };

    recognitionRef.current = recognition;
    return recognition;
  }, []);

  const start = useCallback(() => {
    const recognition = getRecognition();
    if (!recognition) {
      setError("unsupported");
      setListening(false);
      return;
    }
    shouldListenRef.current = true;
    setError(null);
    try {
      recognition.start();
      setListening(true);
    } catch (err) {
      // Starting an already-running session is harmless; anything else means
      // the browser would not listen.
      if (!(err instanceof Error && err.name === "InvalidStateError")) {
        shouldListenRef.current = false;
        setListening(false);
      }
    }
  }, [getRecognition]);

  const stop = useCallback(() => {
    shouldListenRef.current = false;
    setListening(false);
    const recognition = recognitionRef.current;
    if (recognition) {
      try {
        recognition.stop();
      } catch {
        // Already stopped.
      }
    }
  }, []);

  useEffect(() => {
    return () => {
      shouldListenRef.current = false;
      const recognition = recognitionRef.current;
      if (!recognition) return;
      recognition.onresult = null;
      recognition.onerror = null;
      recognition.onend = null;
      try {
        recognition.abort();
      } catch {
        // Never started.
      }
      recognitionRef.current = null;
    };
  }, []);

  return { supported, listening, error, start, stop };
}
