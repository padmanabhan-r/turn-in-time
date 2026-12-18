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
import { DEMO_PROFILE, loadProfile, saveProfile } from "@/lib/profile/store";
import { initialState, reducer, type Action, type SessionState } from "@/lib/session/reducer";

export type SessionContextValue = {
  state: SessionState;
  dispatch: Dispatch<Action>;
  persisted: boolean;
  endDemo(): void;
};

// The screen starts on the demo persona; the saved profile, if there is one,
// replaces it once loaded.
export const EMPTY_PROFILE: Profile = DEMO_PROFILE;

const SessionContext = createContext<SessionContextValue | null>(null);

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
  const lastSaved = useRef<Profile | null>(null);
  // The user's own profile, kept aside while the session-only demo persona is
  // in use, so it can come back when the demo ends.
  const ownProfile = useRef<Profile>(initialProfile);

  // Load the saved profile once on mount; a missing or unreadable store
  // falls back to the demo profile.
  useEffect(() => {
    let cancelled = false;
    void loadProfile().then(({ profile, persisted: kept }) => {
      if (cancelled) return;
      lastSaved.current = profile;
      ownProfile.current = profile;
      setPersisted(kept);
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
    ownProfile.current = state.profile;
    void saveProfile(state.profile);
  }, [loaded, state.profile, state.demoProfile]);

  const endDemo = useCallback(() => {
    dispatch({ type: "profile/set", profile: ownProfile.current });
  }, []);

  return (
    <SessionContext.Provider value={{ state, dispatch, persisted, endDemo }}>
      {children}
    </SessionContext.Provider>
  );
}

export function useSession(): SessionContextValue {
  const context = useContext(SessionContext);
  if (!context) throw new Error("useSession must be used inside SessionProvider");
  return context;
}
