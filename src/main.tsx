import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ClerkProvider } from '@clerk/react';
import App from './App.tsx';
import { ClerkUserBridge, FallbackUserProvider } from './lib/clerk-bridge.tsx';
import './index.css';

const clerkPublishableKey =
  (import.meta as any).env?.VITE_CLERK_PUBLISHABLE_KEY ||
  (import.meta as any).env?.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {clerkPublishableKey ? (
      <ClerkProvider
        publishableKey={clerkPublishableKey}
        signInUrl="/sign-in"
        signUpUrl="/sign-up"
        signInFallbackRedirectUrl="/dashboard"
        signUpFallbackRedirectUrl="/dashboard"
        afterSignOutUrl="/"
      >
        <ClerkUserBridge>
          <App />
        </ClerkUserBridge>
      </ClerkProvider>
    ) : (
      <FallbackUserProvider>
        <App />
      </FallbackUserProvider>
    )}
  </StrictMode>,
);
