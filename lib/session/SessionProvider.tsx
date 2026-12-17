"use client";

import { createContext, useContext, useReducer, type Dispatch, type ReactNode } from "react";
import type { Profile } from "@/lib/contract";
import { initialState, reducer, type Action, type SessionState } from "@/lib/session/reducer";

export type SessionContextValue = {
  state: SessionState;
  dispatch: Dispatch<Action>;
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
  return <SessionContext.Provider value={{ state, dispatch }}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionContextValue {
  const context = useContext(SessionContext);
  if (!context) throw new Error("useSession must be used inside SessionProvider");
  return context;
}
