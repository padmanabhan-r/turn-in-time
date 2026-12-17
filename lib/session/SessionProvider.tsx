"use client";

import {
  createContext,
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
import { initialState, reducer, type Action, type SessionState } from "@/lib/session/reducer";

export type SessionContextValue = {
  state: SessionState;
  dispatch: Dispatch<Action>;
  persisted: boolean;
};

// Placeholder until the demo persona lands with the recall feature.
export const EMPTY_PROFILE: Profile = { name: "", facts: [], style: "", phrases: [] };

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

  // Load the saved profile once on mount; a missing or unreadable store
  // falls back to the demo profile.
  useEffect(() => {
    let cancelled = false;
    void loadProfile().then(({ profile, persisted: kept }) => {
      if (cancelled) return;
      lastSaved.current = profile;
      setPersisted(kept);
      dispatch({ type: "profile/set", profile });
      setLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Save after every change to the profile (user/spoke adds a phrase,
  // profile/set comes from the editor), skipping the just-loaded copy.
  useEffect(() => {
    if (!loaded || state.profile === lastSaved.current) return;
    lastSaved.current = state.profile;
    void saveProfile(state.profile);
  }, [loaded, state.profile]);

  return (
    <SessionContext.Provider value={{ state, dispatch, persisted }}>
      {children}
    </SessionContext.Provider>
  );
}

export function useSession(): SessionContextValue {
  const context = useContext(SessionContext);
  if (!context) throw new Error("useSession must be used inside SessionProvider");
  return context;
}
