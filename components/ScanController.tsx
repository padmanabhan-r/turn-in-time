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
import { requestTypedFocus } from "@/lib/input/focus-typed";
import { appendLetter, appendSpace, deleteLast } from "@/lib/input/typing";
import { QUICK_GROUP_ID, QUICK_PHRASES } from "@/lib/input/quick-phrases";
import { useSession } from "@/lib/session/SessionProvider";
import { useInputSettings } from "@/lib/settings/input";
import { TOUR_GROUP_ID } from "@/lib/tour/steps";

// One-switch scanning: a highlight steps through the reply rows, the quick
// phrases and the key groups at the user's pace. Space (or the timer)
// advances, Enter selects. With scanning off, number keys 1–6 choose a reply
// directly.

export type ScanPosition = { level: "group" | "item"; groupId: string; item: number };

type ScanGroup = {
  id: string;
  kind: "replies" | "quick" | "tour" | "letters" | "space" | "delete";
  letters: string[];
};

export type ScanTour = {
  step: number | null;
  next(): void;
  back(): void;
  skip(): void;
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

function itemCount(group: ScanGroup, tourStep: number | null): number {
  switch (group.kind) {
    case "replies":
      return 6; // five replies and "Say exactly what I typed"
    case "quick":
      return QUICK_PHRASES.length;
    case "tour":
      return tourStep !== null && tourStep > 1 ? 3 : 2; // Skip, Back, Next
    case "letters":
      return group.letters.length + 3; // the letters, Back, Space and Delete
    default:
      return 1;
  }
}

export type Choose = (text: string, opts?: { quick?: boolean }) => void;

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
  tour,
}: {
  choose: Choose;
  children: ReactNode;
  tour?: ScanTour;
}) {
  const { state, dispatch } = useSession();
  const { settings } = useInputSettings();
  const [position, setPosition] = useState<ScanPosition | null>(null);
  const reducedMotion = useSyncExternalStore(subscribeReducedMotion, getReducedMotion, () => false);

  const { candidates, typed, wordOpen } = state;
  const scanning = settings.scan;
  const activePosition: ScanPosition | null = scanning ? position ?? START : null;
  const tourStep = tour?.step ?? null;
  const groups = useMemo<ScanGroup[]>(
    () =>
      tourStep !== null
        ? [{ id: TOUR_GROUP_ID, kind: "tour", letters: [] }, ...SCAN_GROUPS]
        : SCAN_GROUPS,
    [tourStep],
  );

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
        const index = groups.findIndex((group) => group.id === pos.groupId);
        const next = groups[(index + 1) % groups.length];
        return { level: "group", groupId: next.id, item: 0 };
      }
      const group = groups.find((candidate) => candidate.id === pos.groupId) ?? groups[0];
      return { ...pos, item: (pos.item + 1) % itemCount(group, tourStep) };
    });
  }, [groups, tourStep]);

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
    const group = groups.find((candidate) => candidate.id === pos.groupId);
    if (!group) return;

    if (group.kind === "tour") {
      setPosition(START);
      if (!tour || tour.step === null) return;
      if (pos.item === 0) tour.skip();
      else if (pos.item === 1 && tour.step > 1) tour.back();
      else tour.next();
      return;
    }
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
        choose(text, { quick: true });
      }
      return;
    }
    if (group.kind === "letters") {
      const count = group.letters.length;
      const current = { text: typed, wordOpen };
      if (pos.item < count) {
        const next = appendLetter(current, group.letters[pos.item]);
        dispatch({
          type: "typed/set",
          text: next.text,
          wordOpen: next.wordOpen,
          countsAsKey: true,
        });
        requestTypedFocus();
      } else if (pos.item === count) {
        setPosition({ level: "group", groupId: group.id, item: 0 });
      } else if (pos.item === count + 1) {
        const next = appendSpace(current);
        dispatch({
          type: "typed/set",
          text: next.text,
          wordOpen: next.wordOpen,
          countsAsKey: true,
        });
        requestTypedFocus();
      } else {
        const next = deleteLast(current);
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
      return;
    }
    if (group.kind === "space") {
      const next = appendSpace({ text: typed, wordOpen });
      dispatch({
        type: "typed/set",
        text: next.text,
        wordOpen: next.wordOpen,
        countsAsKey: true,
      });
      requestTypedFocus();
      return;
    }
    const next = deleteLast({ text: typed, wordOpen });
    if (next !== null) {
      dispatch({
        type: "typed/set",
        text: next.text,
        wordOpen: next.wordOpen,
        countsAsKey: true,
      });
      requestTypedFocus();
    }
  }, [activePosition, candidates, typed, wordOpen, choose, dispatch, groups, tour]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      // The typed initials field does not take digits, Space or Enter as text,
      // so number keys and the switch keys still reach the scanner from it.
      const typedInput =
        event.target instanceof HTMLElement && event.target.classList.contains("typed-input");
      if (isTypingTarget(event.target) && !typedInput) return;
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
