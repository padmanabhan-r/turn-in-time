"use client";

import { useEffect, useId, useState, type FormEvent } from "react";
import { startDemo } from "@/components/DemoMode";
import type { Phrase, Profile } from "@/lib/contract";
import { STARTER_PHRASES, STARTER_STYLE, starterProfile } from "@/lib/profile/starter";
import { useSession } from "@/lib/session/SessionProvider";
import { speak } from "@/lib/speech/speak";
import { useSettings } from "@/lib/speech/settings";

// The first-visit setup: two sentences about the product, then a name, the
// starter phrases (ticked, untick any), a few facts and a voice. Nothing
// leaves the browser. "Skip for now" saves the neutral starter set, and
// "Just looking?" starts the demo without saving anything.

function ownPhraseId(text: string, taken: Set<string>): string {
  const slug = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const base = `u-${slug || "phrase"}`;
  let id = base;
  let suffix = 2;
  while (taken.has(id)) id = `${base}-${suffix++}`;
  return id;
}

export function Setup({ onDone }: { onDone?: () => void }) {
  const { state, dispatch, persisted, completeSetup } = useSession();
  const { settings, updateSettings } = useSettings();
  const profile = state.profile;
  const voiceId = useId();
  const nameId = useId();

  const profileTexts = new Set(profile.phrases.map((phrase) => phrase.text));
  const [name, setName] = useState(profile.name);
  const [selected, setSelected] = useState<Set<string>>(
    () => new Set(STARTER_PHRASES.filter((phrase) => profileTexts.has(phrase))),
  );
  const [own, setOwn] = useState<string[]>(() =>
    profile.phrases
      .map((phrase) => phrase.text)
      .filter((text) => !STARTER_PHRASES.includes(text)),
  );
  const [facts, setFacts] = useState(profile.facts.join("\n"));
  const [voice, setVoice] = useState(settings.voiceURI);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);

  useEffect(() => {
    if (typeof window === "undefined" || !window.speechSynthesis) return;
    const synth = window.speechSynthesis;
    const load = () => setVoices(synth.getVoices());
    load();
    synth.addEventListener("voiceschanged", load);
    return () => synth.removeEventListener("voiceschanged", load);
  }, []);

  function toggleStarter(phrase: string) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(phrase)) next.delete(phrase);
      else next.add(phrase);
      return next;
    });
  }

  function addOwn() {
    setOwn((current) => (current.length >= 5 ? current : [...current, ""]));
  }

  function editOwn(index: number, text: string) {
    setOwn((current) => current.map((value, i) => (i === index ? text : value)));
  }

  function removeOwn(index: number) {
    setOwn((current) => current.filter((_, i) => i !== index));
  }

  function testVoice() {
    void speak("Hello, this is my voice.", {
      voiceURI: voice || undefined,
      rate: settings.rate,
    });
  }

  function handleStart(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const starterPhrases = starterProfile().phrases.filter((phrase) =>
      selected.has(phrase.text),
    );
    const takenIds = new Set(starterPhrases.map((phrase) => phrase.id));
    const ownPhrases: Phrase[] = [];
    for (const raw of own) {
      const text = raw.trim();
      if (!text) continue;
      const id = ownPhraseId(text, takenIds);
      takenIds.add(id);
      ownPhrases.push({ id, text, uses: 1 });
    }
    const next: Profile = {
      name: name.trim().slice(0, 40),
      facts: facts
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean),
      style: profile.style || STARTER_STYLE,
      phrases: [...starterPhrases, ...ownPhrases],
    };
    completeSetup(next);
    updateSettings({ ...settings, voiceURI: voice });
    onDone?.();
  }

  function handleSkip() {
    completeSetup(starterProfile(""));
    onDone?.();
  }

  function handleDemo() {
    startDemo(dispatch, settings.voiceURI);
  }

  return (
    <main className="setup" aria-labelledby="setup-title">
      <div className="setup-inner">
        <h1 id="setup-title" className="setup-title">
          Turn In Time
        </h1>
        <p className="setup-intro">
          You type a few letters. It offers five full replies, in your own words.
        </p>
        <p className="setup-intro">
          When someone talks to you, it listens and shows their words here.
        </p>
        <p className="setup-intro">
          Setting it up for someone else? Fill it in for them: their name, what they often say, and
          a few things about them.
        </p>
        {!persisted && (
          <p className="profile-notice">
            {"This browser won't keep your profile after you close it."}
          </p>
        )}

        <form className="setup-form" onSubmit={handleStart}>
          <div className="setup-field">
            <label className="caps" htmlFor={nameId}>
              Name of the person who&apos;ll use this
            </label>
            <input
              id={nameId}
              type="text"
              maxLength={40}
              autoComplete="off"
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
            <span className="setup-hint">Optional.</span>
          </div>

          <fieldset className="setup-field setup-phrases">
            <legend className="caps">Things you often say</legend>
            <p className="setup-hint">12 starter phrases, ticked; untick any.</p>
            <ul className="setup-starters">
              {STARTER_PHRASES.map((phrase) => (
                <li key={phrase}>
                  <label className="setup-check">
                    <input
                      type="checkbox"
                      checked={selected.has(phrase)}
                      onChange={() => toggleStarter(phrase)}
                    />
                    <span>{phrase}</span>
                  </label>
                </li>
              ))}
            </ul>
            <div className="setup-own">
              {own.map((text, index) => (
                <div className="setup-own-row" key={index}>
                  <input
                    type="text"
                    aria-label={`Your phrase ${index + 1}`}
                    placeholder="A phrase you often say"
                    value={text}
                    onChange={(event) => editOwn(index, event.target.value)}
                  />
                  <button
                    type="button"
                    className="profile-button"
                    data-dwell
                    aria-label={`Remove your phrase ${index + 1}`}
                    onClick={() => removeOwn(index)}
                  >
                    Remove
                  </button>
                </div>
              ))}
              <button
                type="button"
                className="profile-button"
                data-dwell
                onClick={addOwn}
                disabled={own.length >= 5}
              >
                Add your own
              </button>
              <span className="setup-hint">Up to 5.</span>
            </div>
          </fieldset>

          <label className="setup-field">
            <span className="caps">A few things about you</span>
            <textarea
              rows={3}
              placeholder="Optional, one per line: family, work, what you love"
              value={facts}
              onChange={(event) => setFacts(event.target.value)}
            />
          </label>

          <div className="setup-field">
            <label className="caps" htmlFor={voiceId}>
              Your voice
            </label>
            <div className="setup-voice-row">
              <select
                id={voiceId}
                value={voice}
                onChange={(event) => setVoice(event.target.value)}
              >
                <option value="">Default voice</option>
                {voices.map((option) => (
                  <option key={option.voiceURI} value={option.voiceURI}>
                    {option.name} ({option.lang})
                  </option>
                ))}
              </select>
              <button type="button" className="profile-button" data-dwell onClick={testVoice}>
                Test
              </button>
            </div>
          </div>

          <div className="setup-actions">
            <button type="submit" className="setup-start" data-dwell>
              Start talking
            </button>
            <button type="button" className="outline setup-skip" data-dwell onClick={handleSkip}>
              Skip for now
            </button>
            <button type="button" className="setup-demo" data-dwell onClick={handleDemo}>
              Just looking? Try the demo conversation
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
