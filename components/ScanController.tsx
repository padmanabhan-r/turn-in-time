"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  DELETE_GROUP_ID,
  KEY_GROUPS,
  REPLIES_GROUP_ID,
  SPACE_GROUP_ID,
} from "@/lib/input/key-groups";
import { appendLetter, appendSpace, deleteLast } from "@/lib/input/typing";
import { QUICK_GROUP_ID, QUICK_PHRASES } from "@/lib/input/quick-phrases";
import { useSession } from "@/lib/session/SessionProvider";
import { useInputSettings } from "@/lib/settings/input";

// One-switch scanning: a highlight steps through the reply rows, the quick
// phrases and the key groups at the user's pace. Space (or the timer)
// advances, Enter selects. With scanning off, number keys 1–6 choose a reply
// directly.

export type ScanPosition = { level: "group" | "item"; groupId: string; item: number };

type ScanGroup = {
  id: string;
  kind: "replies" | "quick" | "letters" | "space" | "delete";
  letters: string[];
};

export const SCAN_GROUPS: ScanGroup[] = [
  { id: REPLIES_GROUP_ID, kind: "replies", letters: [] },
  { id: QUICK_GROUP_ID, kind: "quick", letters: [] },
  ...KEY_GROUPS.map((group) => ({
    id: group.id,
    kind: "letters" as const,
    letters: group.letters,
  })),
  { id: SPACE_GROUP_ID, kind: "space", letters: [] },
  { id: DELETE_GROUP_ID, kind: "delete", letters: [] },
];

const START: ScanPosition = { level: "group", groupId: REPLIES_GROUP_ID, item: 0 };

function itemCount(group: ScanGroup): number {
  switch (group.kind) {
    case "replies":
      return 6; // five replies and "Say exactly what I typed"
    case "quick":
      return QUICK_PHRASES.length;
    case "letters":
      return group.letters.length + 1; // the letters and Back
    default:
      return 1;
  }
}

export type Choose = (text: string, opts?: { countKeysSaved?: boolean }) => void;

export type ScanHighlight = {
  position: ScanPosition | null;
  reducedMotion: boolean;
  groupOn(groupId: string): "on" | undefined;
  groupClass(groupId: string): string | undefined;
  itemOn(groupId: string, item: number): "on" | undefined;
  itemClass(groupId: string, item: number): string | undefined;
};

const EMPTY_HIGHLIGHT: ScanHighlight = {
  position: null,
  reducedMotion: false,
  groupOn: () => undefined,
  groupClass: () => undefined,
  itemOn: () => undefined,
  itemClass: () => undefined,
};

const ScanContext = createContext<ScanHighlight>(EMPTY_HIGHLIGHT);

export function useScanHighlight(): ScanHighlight {
  return useContext(ScanContext);
}

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable;
}

function subscribeReducedMotion(callback: () => void): () => void {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return () => {};
  const query = window.matchMedia("(prefers-reduced-motion: reduce)");
  query.addEventListener?.("change", callback);
  return () => query.removeEventListener?.("change", callback);
}

function getReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export function ScanController({
  choose,
  children,
}: {
  choose: Choose;
  children: ReactNode;
}) {
  const { state, dispatch } = useSession();
  const { settings } = useInputSettings();
  const [position, setPosition] = useState<ScanPosition | null>(null);
  const reducedMotion = useSyncExternalStore(subscribeReducedMotion, getReducedMotion, () => false);

  const { candidates, typed } = state;
  const scanning = settings.scan;
  const activePosition: ScanPosition | null = scanning ? position ?? START : null;

  useEffect(() => {
    document.body.classList.toggle("scan-on", scanning);
    return () => document.body.classList.remove("scan-on");
  }, [scanning]);

  useEffect(() => {
    document.body.classList.toggle("reduced-motion", reducedMotion);
    return () => document.body.classList.remove("reduced-motion");
  }, [reducedMotion]);

  const advance = useCallback(() => {
    setPosition((current) => {
      const pos = current ?? START;
      if (pos.level === "group") {
        const index = SCAN_GROUPS.findIndex((group) => group.id === pos.groupId);
        const next = SCAN_GROUPS[(index + 1) % SCAN_GROUPS.length];
        return { level: "group", groupId: next.id, item: 0 };
      }
      const group = SCAN_GROUPS.find((candidate) => candidate.id === pos.groupId) ?? SCAN_GROUPS[0];
      return { ...pos, item: (pos.item + 1) % itemCount(group) };
    });
  }, []);

  useEffect(() => {
    if (!scanning) return;
    const id = setInterval(advance, settings.scanMs);
    return () => clearInterval(id);
  }, [scanning, settings.scanMs, advance]);

  const selectReply = useCallback(
    (index: number) => {
      const text = index < 5 ? candidates[index] ?? null : typed.trim() ? typed : null;
      if (text) choose(text);
    },
    [candidates, typed, choose],
  );

  const select = useCallback(() => {
    const pos = activePosition;
    if (!pos) return;
    if (pos.level === "group") {
      setPosition({ level: "item", groupId: pos.groupId, item: 0 });
      return;
    }
    const group = SCAN_GROUPS.find((candidate) => candidate.id === pos.groupId);
    if (!group) return;

    if (group.kind === "replies") {
      const text = pos.item < 5 ? candidates[pos.item] ?? null : typed.trim() ? typed : null;
      if (text) {
        setPosition(START);
        choose(text);
      }
      return;
    }
    if (group.kind === "quick") {
      const text = QUICK_PHRASES[pos.item];
      if (text) {
        setPosition(START);
        choose(text, { countKeysSaved: false });
      }
      return;
    }
    if (group.kind === "letters") {
      if (pos.item < group.letters.length) {
        dispatch({
          type: "typed/set",
          text: appendLetter(typed, group.letters[pos.item]),
          countsAsKey: true,
        });
      } else {
        setPosition({ level: "group", groupId: group.id, item: 0 });
      }
      return;
    }
    if (group.kind === "space") {
      const next = appendSpace(typed);
      if (next !== null) dispatch({ type: "typed/set", text: next, countsAsKey: true });
      return;
    }
    const next = deleteLast(typed);
    if (next !== null) dispatch({ type: "typed/set", text: next, countsAsKey: true });
  }, [activePosition, candidates, typed, choose, dispatch]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (isTypingTarget(event.target)) return;
      if (!scanning) {
        if (/^[1-6]$/.test(event.key)) selectReply(Number(event.key) - 1);
        return;
      }
      if (event.key === " ") {
        event.preventDefault();
        advance();
        return;
      }
      if (event.key === "Enter") {
        event.preventDefault();
        select();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [scanning, selectReply, advance, select]);

  const value = useMemo<ScanHighlight>(() => {
    const groupHighlighted = (groupId: string) =>
      activePosition?.level === "group" && activePosition.groupId === groupId;
    const itemHighlighted = (groupId: string, item: number) =>
      activePosition?.level === "item" && activePosition.groupId === groupId && activePosition.item === item;
    return {
      position: activePosition,
      reducedMotion,
      groupOn: (groupId) => (groupHighlighted(groupId) ? "on" : undefined),
      groupClass: (groupId) =>
        groupHighlighted(groupId) && reducedMotion ? "scan-static" : undefined,
      itemOn: (groupId, item) => (itemHighlighted(groupId, item) ? "on" : undefined),
      itemClass: (groupId, item) =>
        itemHighlighted(groupId, item) && reducedMotion ? "scan-static" : undefined,
    };
  }, [activePosition, reducedMotion]);

  return <ScanContext.Provider value={value}>{children}</ScanContext.Provider>;
}
