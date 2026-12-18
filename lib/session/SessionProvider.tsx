"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useReducer,
  useRef,
  useState,
  type Dispatch,
  type ReactNode,
} from "react";
import type { Profile } from "@/lib/contract";
import { loadProfile, saveProfile } from "@/lib/profile/store";
import { SETUP_KEY, starterProfile } from "@/lib/profile/starter";
import { initialState, reducer, type Action, type SessionState } from "@/lib/session/reducer";

export type SessionContextValue = {
  state: SessionState;
  dispatch: Dispatch<Action>;
  persisted: boolean;
  loaded: boolean;
  hasSavedProfileChanges: boolean;
  needsSetup: boolean;
  completeSetup(profile: Profile): void;
  openSetup(): void;
  endDemo(): void;
};

// A new visit starts on the neutral starter profile; a saved profile replaces
// it once loaded. The demo persona is only used while the demo is running.
export const EMPTY_PROFILE: Profile = starterProfile();

const SessionContext = createContext<SessionContextValue | null>(null);

function setupDone(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(SETUP_KEY) === "done";
  } catch {
    return false;
  }
}

export function SessionProvider({
  children,
  initialProfile = EMPTY_PROFILE,
}: {
  children: ReactNode;
  initialProfile?: Profile;
}) {
  const [state, dispatch] = useReducer(reducer, initialProfile, initialState);
  const [persisted, setPersisted] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [needsSetup, setNeedsSetup] = useState(false);
  const lastSaved = useRef<Profile | null>(null);

  // Load the saved profile once on mount; a missing or unreadable store
  // falls back to the starter profile and marks this as a new visit.
  useEffect(() => {
    let cancelled = false;
    void loadProfile().then(({ profile, persisted: kept, isNew }) => {
      if (cancelled) return;
      lastSaved.current = profile;
      setPersisted(kept);
      setNeedsSetup(isNew && !setupDone());
      dispatch({ type: "profile/set", profile, keepDemo: true });
      setLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Save after every change to the profile (user/spoke adds a phrase,
  // profile/set comes from the editor), skipping the just-loaded copy and
  // the session-only demo profile.
  useEffect(() => {
    if (!loaded || state.demoProfile || state.profile === lastSaved.current) return;
    lastSaved.current = state.profile;
    void saveProfile(state.profile);
  }, [loaded, state.profile, state.demoProfile]);

  const completeSetup = useCallback((profile: Profile) => {
    lastSaved.current = profile;
    dispatch({ type: "profile/set", profile });
    void saveProfile(profile);
    try {
      window.localStorage.setItem(SETUP_KEY, "done");
    } catch {
      // Storage unavailable: setup still works for this visit.
    }
    setNeedsSetup(false);
  }, []);

  const openSetup = useCallback(() => setNeedsSetup(true), []);

  const endDemo = useCallback(() => {
    dispatch({ type: "demo/end" });
  }, []);

  // Whether the user's own profile (not the demo persona) has changed from
  // the neutral starter set.
  const hasSavedProfileChanges =
    JSON.stringify(state.ownProfile) !== JSON.stringify(starterProfile());

  return (
    <SessionContext.Provider
      value={{
        state,
        dispatch,
        persisted,
        loaded,
        hasSavedProfileChanges,
        needsSetup,
        completeSetup,
        openSetup,
        endDemo,
      }}
    >
      {children}
    </SessionContext.Provider>
  );
}

export function useSession(): SessionContextValue {
  const context = useContext(SessionContext);
  if (!context) throw new Error("useSession must be used inside SessionProvider");
  return context;
}
