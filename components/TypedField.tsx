"use client";

import type { KeyboardEvent } from "react";
import { appendLetter, appendSpace, deleteLast } from "@/lib/input/typing";
import { useSession } from "@/lib/session/SessionProvider";

// The typed field: the monogram display plus a real, focusable input with
// inputmode="none" so a system keyboard never covers the screen. The on-screen
// keys and a physical keyboard both write through the same actions, and each
// keypress counts, because the user pressed it instead of the letters it saved.

export function TypedField() {
  const { state, dispatch } = useSession();

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key === "Backspace") {
      event.preventDefault();
      const next = deleteLast(state.typed);
      if (next !== null) {
        dispatch({ type: "typed/set", text: next, countsAsKey: true });
      }
      return;
    }
    if (event.key === " ") {
      event.preventDefault();
      const next = appendSpace(state.typed);
      if (next !== null) {
        dispatch({ type: "typed/set", text: next, countsAsKey: true });
      }
      return;
    }
    if (/^[a-z]$/i.test(event.key)) {
      event.preventDefault();
      dispatch({
        type: "typed/set",
        text: appendLetter(state.typed, event.key),
        countsAsKey: true,
      });
    }
  }

  return (
    <div className="typed">
      <span className="caps">You typed</span>
      <span
        className="mono"
        aria-label={state.typed ? `You typed ${state.typed}` : "Nothing typed yet"}
      >
        {state.typed}
      </span>
      <span className="caret" aria-hidden="true" />
      <input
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
      />
    </div>
  );
}
