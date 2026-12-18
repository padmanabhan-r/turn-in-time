"use client";

import { useState } from "react";
import {
  DELETE_GROUP_ID,
  KEY_GROUPS,
  SPACE_GROUP_ID,
} from "@/lib/input/key-groups";
import { requestTypedFocus } from "@/lib/input/focus-typed";
import { appendLetter, appendSpace, deleteLast } from "@/lib/input/typing";
import { useSession } from "@/lib/session/SessionProvider";
import { useScanHighlight } from "@/components/ScanController";

// The key strip: four letter groups, Space, Delete. Opening a group shows its
// letters plus Back, Space and Delete, so a mistake can be fixed without going
// back first. Every key is one large target, and each keypress counts, because
// the user pressed it instead of the letters it saved.

export function OnScreenKeys() {
  const { state, dispatch } = useSession();
  const scan = useScanHighlight();
  const [openId, setOpenId] = useState<string | null>(null);

  // Scanning into a letter group opens its row, like tapping the group.
  const scanOpenId =
    scan.position?.level === "item"
      ? KEY_GROUPS.find((group) => group.id === scan.position?.groupId)?.id ?? null
      : null;
  const openGroup = KEY_GROUPS.find((group) => group.id === (openId ?? scanOpenId));

  const typedInput = { text: state.typed, wordOpen: state.wordOpen };

  function typeLetter(letter: string) {
    const next = appendLetter(typedInput, letter);
    dispatch({
      type: "typed/set",
      text: next.text,
      wordOpen: next.wordOpen,
      countsAsKey: true,
    });
    requestTypedFocus();
  }

  function typeSpace() {
    const next = appendSpace(typedInput);
    dispatch({
      type: "typed/set",
      text: next.text,
      wordOpen: next.wordOpen,
      countsAsKey: true,
    });
    requestTypedFocus();
  }

  function typeDelete() {
    const next = deleteLast(typedInput);
    if (next !== null) {
      dispatch({
        type: "typed/set",
        text: next.text,
        wordOpen: next.wordOpen,
        countsAsKey: true,
      });
      requestTypedFocus();
    }
  }

  if (openGroup) {
    const letterCount = openGroup.letters.length;
    return (
      <div className="keyset letters" role="group" aria-label={`Letters ${openGroup.label}`}>
        {openGroup.letters.map((letter, index) => (
          <button
            key={letter}
            type="button"
            className={scan.itemClass(openGroup.id, index)}
            data-scan={scan.itemOn(openGroup.id, index)}
            data-dwell
            onClick={() => typeLetter(letter)}
          >
            {letter}
          </button>
        ))}
        <button
          type="button"
          className={scan.itemClass(openGroup.id, letterCount)}
          data-scan={scan.itemOn(openGroup.id, letterCount)}
          data-dwell
          onClick={() => setOpenId(null)}
        >
          Back
        </button>
        <button
          type="button"
          className={scan.itemClass(openGroup.id, letterCount + 1)}
          data-scan={scan.itemOn(openGroup.id, letterCount + 1)}
          data-dwell
          onClick={typeSpace}
        >
          Space
        </button>
        <button
          type="button"
          className={scan.itemClass(openGroup.id, letterCount + 2)}
          data-scan={scan.itemOn(openGroup.id, letterCount + 2)}
          data-dwell
          onClick={typeDelete}
        >
          Delete
        </button>
      </div>
    );
  }

  return (
    <div className="keyset" role="group" aria-label="Keys">
      {KEY_GROUPS.map((group) => (
        <button
          key={group.id}
          type="button"
          className={scan.groupClass(group.id)}
          data-scan={scan.groupOn(group.id)}
          data-dwell
          onClick={() => setOpenId(group.id)}
        >
          {group.label}
        </button>
      ))}
      <button
        type="button"
        className={scan.groupClass(SPACE_GROUP_ID)}
        data-scan={scan.groupOn(SPACE_GROUP_ID)}
        data-dwell
        onClick={typeSpace}
      >
        Space
      </button>
      <button
        type="button"
        className={scan.groupClass(DELETE_GROUP_ID)}
        data-scan={scan.groupOn(DELETE_GROUP_ID)}
        data-dwell
        onClick={typeDelete}
      >
        Delete
      </button>
    </div>
  );
}
