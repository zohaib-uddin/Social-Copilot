import React, { createContext, useContext, useCallback } from 'react';
import { useUser as useClerkUser, useClerk, useAuth } from '@clerk/react';

export interface SafeUserResult {
  isLoaded: boolean;
  isSignedIn: boolean;
  user: any | null;
  signOut: () => Promise<void>;
  getToken: () => Promise<string | null>;
}

const DEFAULT_VALUE: SafeUserResult = {
  isLoaded: true,
  isSignedIn: false,
  user: null,
  signOut: async () => {},
  getToken: async () => null,
};

const SafeUserContext = createContext<SafeUserResult>(DEFAULT_VALUE);

export function ClerkUserBridge({ children }: { children: React.ReactNode }) {
  const { isLoaded, isSignedIn, user } = useClerkUser();
  const { signOut: clerkSignOut } = useClerk();
  const { getToken: clerkGetToken } = useAuth();

  const signOut = useCallback(async () => {
    try {
      await clerkSignOut();
    } catch (err) {
      console.warn('[Clerk Bridge] signOut warning:', err);
    }
  }, [clerkSignOut]);

  const getToken = useCallback(async () => {
    try {
      return await clerkGetToken();
    } catch {
      return null;
    }
  }, [clerkGetToken]);

  return (
    <SafeUserContext.Provider
      value={{
        isLoaded,
        isSignedIn: Boolean(isSignedIn),
        user: user ?? null,
        signOut,
        getToken,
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
