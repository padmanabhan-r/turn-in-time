"use client";

import { useRef, useState, type ChangeEvent } from "react";
import type { Phrase, Profile } from "@/lib/contract";
import { exportProfile, importProfile, ImportError } from "@/lib/profile/store";
import { starterProfile } from "@/lib/profile/starter";
import { useSession } from "@/lib/session/SessionProvider";

// Edit the profile that shapes every reply: who the user is, a few facts,
// their style, and the phrase bank. Every change is saved through the
// session provider. Importing refuses a bad file without touching what is
// already there, and resetting to the demo asks first in the page itself.

function phraseId(text: string, taken: Set<string>): string {
  const slug = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const base = `p-${slug || "phrase"}`;
  let id = base;
  let suffix = 2;
  while (taken.has(id)) id = `${base}-${suffix++}`;
  return id;
}

export function ProfileEditor() {
  const { state, dispatch, persisted, openSetup } = useSession();
  const profile = state.profile;
  const [paste, setPaste] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);
  const [importMessage, setImportMessage] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  function update(next: Profile) {
    dispatch({ type: "profile/set", profile: next });
  }

  function setFacts(value: string) {
    const facts = value
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
    update({ ...profile, facts });
  }

  function addPhrases() {
    const lines = paste
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
    const seenText = new Set(profile.phrases.map((phrase) => phrase.text.toLowerCase()));
    const seenIds = new Set(profile.phrases.map((phrase) => phrase.id));
    const added: Phrase[] = [];
    for (const line of lines) {
      const key = line.toLowerCase();
      if (seenText.has(key)) continue;
      seenText.add(key);
      const id = phraseId(line, seenIds);
      seenIds.add(id);
      added.push({ id, text: line, uses: 0 });
    }
    if (added.length > 0) {
      update({ ...profile, phrases: [...profile.phrases, ...added] });
    }
    setPaste("");
  }

  function editPhrase(index: number, text: string) {
    update({
      ...profile,
      phrases: profile.phrases.map((phrase, i) => (i === index ? { ...phrase, text } : phrase)),
    });
  }

  function deletePhrase(index: number) {
    update({ ...profile, phrases: profile.phrases.filter((_, i) => i !== index) });
  }

  function download() {
    const blob = exportProfile(profile);
    if (typeof URL === "undefined" || typeof URL.createObjectURL !== "function") return;
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "turn-in-time-profile.json";
    link.click();
    URL.revokeObjectURL(url);
  }

  async function handleImport(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const imported = await importProfile(file);
      setImportMessage(null);
      update(imported);
    } catch (error) {
      setImportMessage(
        error instanceof ImportError ? error.message : "That file could not be read.",
      );
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <section className="profile-editor" aria-label="Profile">
      {!persisted && (
        <p className="profile-notice">
          {"This browser won't keep your profile after you close it."}
        </p>
      )}

      <label className="profile-field">
        <span className="caps">Name</span>
        <input
          type="text"
          value={profile.name}
          onChange={(event) => update({ ...profile, name: event.target.value })}
        />
      </label>

      <label className="profile-field">
        <span className="caps">Facts, one per line</span>
        <textarea
          rows={3}
          value={profile.facts.join("\n")}
          onChange={(event) => setFacts(event.target.value)}
        />
      </label>

      <label className="profile-field">
        <span className="caps">Style</span>
        <input
          type="text"
          value={profile.style}
          onChange={(event) => update({ ...profile, style: event.target.value })}
        />
      </label>

      <div className="profile-field">
        <span className="caps">Phrases</span>
        <ul className="phrase-list">
          {profile.phrases.map((phrase, index) => (
            <li key={phrase.id}>
              <input
                type="text"
                aria-label={`Phrase ${index + 1}`}
                value={phrase.text}
                onChange={(event) => editPhrase(index, event.target.value)}
              />
              <button
                type="button"
                aria-label={`Delete phrase ${index + 1}`}
                onClick={() => deletePhrase(index)}
              >
                Delete
              </button>
            </li>
          ))}
        </ul>
      </div>

      <label className="profile-field">
        <span className="caps">Add phrases</span>
        <textarea
          rows={2}
          aria-label="Paste phrases, one per line"
          placeholder="Paste phrases, one per line"
          value={paste}
          onChange={(event) => setPaste(event.target.value)}
        />
      </label>
      <button type="button" className="profile-button" onClick={addPhrases}>
        Add phrases
      </button>

      <div className="profile-actions">
        <button type="button" className="profile-button" onClick={download}>
          Export profile
        </button>
        <label className="profile-button profile-file">
          Import profile
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            aria-label="Import profile"
            onChange={handleImport}
          />
        </label>
      </div>

      {importMessage && (
        <p className="profile-error" role="alert">
          {importMessage}
        </p>
      )}

      <button type="button" className="profile-button" onClick={openSetup}>
        Run setup again
      </button>

      {confirmReset ? (
        <div className="profile-confirm" role="group" aria-label="Confirm reset">
          <p>Reset your profile to the starter set?</p>
          <button
            type="button"
            className="profile-button"
            onClick={() => {
              update(starterProfile(profile.name));
              setConfirmReset(false);
            }}
          >
            Reset
          </button>
          <button
            type="button"
            className="profile-button"
            onClick={() => setConfirmReset(false)}
          >
            Cancel
          </button>
        </div>
      ) : (
        <button type="button" className="profile-button" onClick={() => setConfirmReset(true)}>
          Reset to the starter set
        </button>
      )}
    </section>
  );
}
