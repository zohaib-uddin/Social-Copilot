import React, { createContext, useContext } from 'react';
import { useUser as useClerkUser } from '@clerk/clerk-react';

export interface SafeUserResult {
  isLoaded: boolean;
  isSignedIn: boolean;
  user: any | null;
}

const DEFAULT_VALUE: SafeUserResult = {
  isLoaded: true,
  isSignedIn: false,
  user: null,
};

const SafeUserContext = createContext<SafeUserResult>(DEFAULT_VALUE);

export function ClerkUserBridge({ children }: { children: React.ReactNode }) {
  const { isLoaded, isSignedIn, user } = useClerkUser();
  return (
    <SafeUserContext.Provider
      value={{
        isLoaded,
        isSignedIn: Boolean(isSignedIn),
        user: user ?? null,
      }}
    >
      {children}
    </SafeUserContext.Provider>
  );
}

export function FallbackUserProvider({ children }: { children: React.ReactNode }) {
  return (
    <SafeUserContext.Provider value={DEFAULT_VALUE}>
      {children}
    </SafeUserContext.Provider>
  );
}

export function useSafeUser(): SafeUserResult {
  return useContext(SafeUserContext);
}
