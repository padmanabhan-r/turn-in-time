"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { TYPED_FOCUS_EVENT } from "@/lib/input/focus-typed";
import {
  appendLetter,
  appendSpace,
  deleteLast,
  type TypedInput,
} from "@/lib/input/typing";
import { useSession } from "@/lib/session/SessionProvider";
import { useInputSettings } from "@/lib/settings/input";

// The typed field: the monogram display plus a real, focusable input with
// inputmode="none" so a system keyboard never covers the screen. The on-screen
// keys and a physical keyboard both write through the same actions, and each
// keypress counts, because the user pressed it instead of the letters it saved.
//
// The caret only shows while the field truly has focus; otherwise a plain
// prompt invites the user to click or tap. The field takes focus on load, after
// a partner line, after a reply is spoken, and after an on-screen key, and a
// physical keyboard types into it from anywhere on the page when one-switch
// mode is off. In one-switch mode Space and Enter keep their scanning meaning.

function isEditable(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable;
}

function isTypingKey(key: string): boolean {
  return key === " " || key === "Backspace" || /^[a-z]$/i.test(key);
}

// Initials stay big copper letters with a dot between them; a whole word
// sits in the same row, smaller. An empty open word shows a space gap.
function renderTyped(typed: string, wordOpen: boolean) {
  const core = wordOpen && typed.endsWith(" ") ? typed.slice(0, -1) : typed;
  const tokens = core === "" ? [] : core.split(" ").filter(Boolean);
  const parts: ReactNode[] = [];
  let previousInitial = false;
  tokens.forEach((token, index) => {
    const isOpenLast = wordOpen && !typed.endsWith(" ") && index === tokens.length - 1;
    const isWord = isOpenLast || token.length > 1;
    if (index > 0) {
      if (previousInitial && !isWord) {
        parts.push(
          <span key={`gap-${index}`} className="space-mark" aria-hidden="true">
            {" "}
          </span>,
        );
      } else {
        parts.push(
          <span key={`gap-${index}`} className="word-gap" aria-hidden="true">
            {" "}
          </span>,
        );
      }
    }
    parts.push(
      <span key={`token-${index}`} className={isWord ? "word" : "initial"}>
        {token}
      </span>,
    );
    previousInitial = !isWord;
  });
  if (wordOpen && (tokens.length === 0 || typed.endsWith(" "))) {
    parts.push(
      <span key="open-gap" className="space-mark" aria-hidden="true">
        {" "}
      </span>,
    );
  }
  return parts;
}

export function TypedField() {
  const { state, dispatch } = useSession();
  const { settings: input } = useInputSettings();
  const inputRef = useRef<HTMLInputElement>(null);
  const [focused, setFocused] = useState(false);
  const typedRef = useRef<TypedInput>({ text: state.typed, wordOpen: state.wordOpen });
  const scanRef = useRef(input.scan);

  useEffect(() => {
    typedRef.current = { text: state.typed, wordOpen: state.wordOpen };
  }, [state.typed, state.wordOpen]);

  useEffect(() => {
    scanRef.current = input.scan;
  }, [input.scan]);

  const applyKey = useCallback(
    (key: string) => {
      let next: TypedInput | null = null;
      if (key === "Backspace") {
        next = deleteLast(typedRef.current);
      } else if (key === " ") {
        next = appendSpace(typedRef.current);
      } else if (/^[a-z]$/i.test(key)) {
        next = appendLetter(typedRef.current, key);
      }
      if (next === null) return;
      typedRef.current = next;
      dispatch({
        type: "typed/set",
        text: next.text,
        wordOpen: next.wordOpen,
        countsAsKey: true,
      });
    },
    [dispatch],
  );

  // On page load the user can type straight away, unless something else
  // (such as the guided tour's sentence) has already taken focus.
  useEffect(() => {
    const active = document.activeElement;
    if (active && active !== document.body) return;
    inputRef.current?.focus();
  }, []);

  // An on-screen key hands the keyboard back to the typed field.
  useEffect(() => {
    const focus = () => inputRef.current?.focus();
    window.addEventListener(TYPED_FOCUS_EVENT, focus);
    return () => window.removeEventListener(TYPED_FOCUS_EVENT, focus);
  }, []);

  // After a new partner line or a spoken reply, the field is ready again.
  const partnerCount = state.turns.reduce((n, turn) => n + (turn.who === "partner" ? 1 : 0), 0);
  const userCount = state.turns.reduce((n, turn) => n + (turn.who === "user" ? 1 : 0), 0);
  const seenPartner = useRef(partnerCount);
  const seenUser = useRef(userCount);
  useEffect(() => {
    if (partnerCount > seenPartner.current || userCount > seenUser.current) {
      inputRef.current?.focus();
    }
    seenPartner.current = partnerCount;
    seenUser.current = userCount;
  }, [partnerCount, userCount]);

  // A physical letter, Space or Backspace anywhere on the page types into the
  // field when one-switch mode is off and focus is not in another input.
  useEffect(() => {
    function onWindowKeyDown(event: globalThis.KeyboardEvent) {
      if (event.defaultPrevented) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.target === inputRef.current) return;
      if (isEditable(event.target)) return;
      // In one-switch mode Space and Enter belong to the scanner.
      if (scanRef.current && (event.key === " " || event.key === "Enter")) return;
      if (!isTypingKey(event.key)) return;
      event.preventDefault();
      applyKey(event.key);
      inputRef.current?.focus();
    }
    window.addEventListener("keydown", onWindowKeyDown);
    return () => window.removeEventListener("keydown", onWindowKeyDown);
  }, [applyKey]);

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (scanRef.current && (event.key === " " || event.key === "Enter")) return;
    if (!isTypingKey(event.key)) return;
    event.preventDefault();
    applyKey(event.key);
  }

  const typedLength = state.typed.trim().length;
  const size = typedLength > 20 ? "small" : typedLength > 12 ? "mid" : "normal";

  return (
    <>
    <div className="typed" data-tour="typed">
      <span className="caps">You typed</span>
      <div className="typed-line" data-size={size}>
        <span
          className="mono"
          aria-label={state.typed ? `You typed ${state.typed}` : "Nothing typed yet"}
        >
          {renderTyped(state.typed, state.wordOpen)}
        </span>
        {focused ? (
          <span className="caret" aria-hidden="true" />
        ) : (
          <span className="typed-prompt" aria-hidden="true">
            <span className="prompt-pointer">Click here to type</span>
            <span className="prompt-touch">Tap here to type</span>
          </span>
        )}
      </div>
      <input
        ref={inputRef}
        className="typed-input"
        type="text"
        inputMode="none"
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="none"
        spellCheck={false}
        aria-label="Type your reply initials"
        value={state.typed}
        onChange={(event) => event.preventDefault()}
        onKeyDown={handleKeyDown}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
      />
    </div>
    <p className="typed-hint caps">Space, a word, Space: adds a whole word</p>
    </>
  );
}
