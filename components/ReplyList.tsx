"use client";

import { Fragment, type CSSProperties, type ReactNode } from "react";
import { NEXT_DEMO_EVENT, START_DEMO_EVENT } from "@/components/DemoMode";
import { useScanHighlight } from "@/components/ScanController";
import { REPLIES_GROUP_ID } from "@/lib/input/key-groups";
import { keysSaved } from "@/lib/keys/keys-saved";
import { useSession } from "@/lib/session/SessionProvider";

// The reply list: five full replies that fill in as they stream, and a sixth
// row that says exactly what was typed. Each row is one target across its
// full width; an edit button pulls a reply into the field first. The matched
// initials are inked in copper inside each sentence, so the fit is visible at
// a glance.

const SKELETON_WIDTHS = [62, 48, 70, 55, 40];
const EXACT_ROW = 5;

function bareWord(word: string): string {
  return word.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "").toLowerCase();
}

// Which words of a reply the typed letters account for, and whether the match
// is a single initial (ink that letter) or a typed whole word (ink the word).
function matchedWords(text: string, typed: string): Map<number, "letter" | "word"> {
  const matches = new Map<number, "letter" | "word">();
  const tokens = typed.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const words = text.split(/\s+/);
  let wi = 0;
  for (const token of tokens) {
    while (wi < words.length) {
      const bare = bareWord(words[wi]);
      const hit = token.length === 1 ? bare.startsWith(token) : bare === token;
      if (hit) {
        matches.set(wi, token.length === 1 ? "letter" : "word");
        wi += 1;
        break;
      }
      wi += 1;
    }
  }
  return matches;
}

function replyText(text: string, typed: string): ReactNode {
  const matches = matchedWords(text, typed);
  const words = text.split(/\s+/);
  const parts: ReactNode[] = [];
  words.forEach((word, index) => {
    if (index > 0) parts.push(" ");
    const kind = matches.get(index);
    if (kind === "word") {
      parts.push(<i key={index}>{word}</i>);
      return;
    }
    if (kind === "letter") {
      const first = word.search(/[\p{L}\p{N}]/u);
      if (first >= 0) {
        parts.push(
          <Fragment key={index}>
            {word.slice(0, first)}
            <i>{word[first]}</i>
            {word.slice(first + 1)}
          </Fragment>,
        );
        return;
      }
    }
    parts.push(<Fragment key={index}>{word}</Fragment>);
  });
  return parts;
}

export function ReplyList({ choose }: { choose: (text: string) => void }) {
  const { state, dispatch } = useSession();
  const scan = useScanHighlight();
  const { candidates, typed, keysPressed, status, turns, demoActive } = state;
  const exact = typed.trim();

  // Before the first partner line or typed letter the reply area explains
  // itself instead of showing grey bars. While the demo is on, it waits for
  // the first line instead of asking for the microphone.
  const hasPartnerLine = turns.some((turn) => turn.who === "partner");
  const hasCandidates = candidates.some((text) => Boolean(text));
  const empty = !hasPartnerLine && exact === "" && !hasCandidates;
  const loading = status === "loading";

  if (empty) {
    return (
      <div className="reply-area" data-tour="replies">
        <div className="empty">
          {demoActive ? (
            <>
              <h2>Sam is ready. Press Next line to hear his first line.</h2>
              <button
                type="button"
                className="next-line"
                data-dwell
                onClick={() => window.dispatchEvent(new Event(NEXT_DEMO_EVENT))}
              >
                Next line
              </button>
            </>
          ) : (
            <>
              <h2>Your replies will appear here.</h2>
              <p>
                Press Listen so Turn In Time can hear Sam. Then type the first letter of each word
                you want to say.
              </p>
              <button
                type="button"
                className="outline"
                data-dwell
                onClick={() => window.dispatchEvent(new Event(START_DEMO_EVENT))}
              >
                No one to talk to? Try a conversation
              </button>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="reply-area" data-tour="replies">
    <ol aria-label="Replies">
      {[0, 1, 2, 3, 4].map((index) => {
        const text = candidates[index];
        if (!text) {
          if (!loading) return null;
          return (
            <li key={index}>
              <div
                className="row skeleton"
                style={{ "--w": `${SKELETON_WIDTHS[index]}%` } as CSSProperties}
              >
                <span className="key">{index + 1}</span>
                <span className="reply" />
                <span />
              </div>
            </li>
          );
        }
        return (
          <li key={index}>
            <div className="row-wrap">
              <button
                type="button"
                className={`row arrive${scan.itemClass(REPLIES_GROUP_ID, index) ? ` ${scan.itemClass(REPLIES_GROUP_ID, index)}` : ""}`}
                data-scan={scan.itemOn(REPLIES_GROUP_ID, index)}
                data-dwell
                aria-current={index === 0 ? "true" : undefined}
                onClick={() => choose(text)}
              >
                <span className="key">{index + 1}</span>
                <span className="reply">{replyText(text, typed)}</span>
                {index === 0 && (
                  <span className="saved">{keysSaved(text, keysPressed)} keys saved</span>
                )}
              </button>
              <button
                type="button"
                className="row-edit"
                data-dwell
                aria-label={`Edit reply ${index + 1}`}
                onClick={() => dispatch({ type: "typed/set", text, countsAsKey: false })}
              >
                Edit
              </button>
            </div>
          </li>
        );
      })}
      {exact !== "" && (
        <li>
          <button
            type="button"
            className={`row exact${scan.itemClass(REPLIES_GROUP_ID, EXACT_ROW) ? ` ${scan.itemClass(REPLIES_GROUP_ID, EXACT_ROW)}` : ""}`}
            data-scan={scan.itemOn(REPLIES_GROUP_ID, EXACT_ROW)}
            data-dwell
            onClick={() => choose(exact)}
          >
            <span className="key">6</span>
            <span className="reply">
              Say exactly what I typed <b>{exact}</b>
            </span>
            <span />
          </button>
        </li>
      )}
    </ol>
    </div>
  );
}
