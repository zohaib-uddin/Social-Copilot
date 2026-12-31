"use client";

import React, { Suspense } from 'react';
import { SignUp } from '@clerk/react';
import { motion } from 'motion/react';
import { Sparkles, Loader2, AlertCircle } from 'lucide-react';

class AuthErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: Error | null }
> {
  state = { hasError: false, error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  render() {
    const t = this as any;
    const s = t.state;
    const p = t.props;
    if (s.hasError) {
      return (
        <div className="p-6 bg-red-500/10 border border-red-500/20 text-red-200 rounded-2xl flex flex-col items-center space-y-3 max-w-sm text-center">
          <AlertCircle className="w-8 h-8 text-red-400" />
          <h3 className="font-semibold text-sm">Authentication Session Exception</h3>
          <p className="text-xs text-red-300">
            {s.error?.message || 'Authentication failed to initialize. Please check your Clerk API configurations.'}
          </p>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded-lg"
          >
            Refresh Session
          </button>
        </div>
      );
    }
    return p.children;
  }
}

function SignUpSkeleton() {
  return (
    <div className="w-[400px] h-[640px] bg-slate-100 dark:bg-slate-900 border border-slate-200/50 dark:border-white/10 rounded-3xl p-6 flex flex-col justify-between animate-pulse">
      <div className="space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-slate-200 dark:bg-slate-800" />
        <div className="h-6 w-1/2 bg-slate-200 dark:bg-slate-800 rounded-md" />
        <div className="h-4 w-4/5 bg-slate-200 dark:bg-slate-800 rounded-md" />
      </div>
      <div className="space-y-3 py-6">
        <div className="h-10 bg-slate-200 dark:bg-slate-800 rounded-xl" />
        <div className="h-10 bg-slate-200 dark:bg-slate-800 rounded-xl" />
        <div className="h-10 bg-slate-200 dark:bg-slate-800 rounded-xl" />
        <div className="h-12 bg-slate-200 dark:bg-slate-800 rounded-xl" />
      </div>
      <div className="flex justify-center py-2">
        <Loader2 className="w-5 h-5 text-violet-500 animate-spin" />
      </div>
    </div>
  );
}

export default function SignUpPage() {
  const hasPubKey = !!(
    (import.meta as any).env?.VITE_CLERK_PUBLISHABLE_KEY ||
    (import.meta as any).env?.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
  );

  if (!hasPubKey) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#050505] text-slate-900 dark:text-slate-100 px-4 relative">
        <div className="max-w-md w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 rounded-3xl shadow-xl text-center space-y-4">
          <AlertCircle className="w-12 h-12 text-amber-500 mx-auto animate-bounce" />
          <h2 className="text-xl font-bold font-display text-slate-950 dark:text-white">Clerk Configuration Required</h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Please define <code className="bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded text-violet-500">VITE_CLERK_PUBLISHABLE_KEY</code> inside your setup options to initialize the production-ready secure Clerk registration flow.
          </p>
          <div className="pt-2">
            <button
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold transition"
            >
              Verify Settings
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#050505] text-slate-900 dark:text-slate-100 px-4 relative overflow-hidden font-sans">
      {/* Immersive Background Decoratives */}
      <div className="fixed -bottom-32 -left-32 w-96 h-96 bg-violet-600/10 dark:bg-violet-600/20 blur-[128px] rounded-full pointer-events-none z-0" />
      <div className="fixed -top-32 -right-32 w-96 h-96 bg-indigo-600/10 dark:bg-indigo-600/20 blur-[128px] rounded-full pointer-events-none z-0" />

      {/* Brand Header */}
      <div className="absolute top-6 left-6 flex items-center space-x-2.5 z-10 select-none">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-violet-600 to-indigo-500 flex items-center justify-center shadow-md">
          <Sparkles className="w-4 h-4 text-white" />
        </div>
        <span className="font-semibold text-base bg-gradient-to-r from-violet-600 to-indigo-600 dark:from-violet-400 dark:to-indigo-400 bg-clip-text text-transparent">
          Social Copilot
        </span>
      </div>

      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-md flex justify-center relative z-10"
        id="src-signup-wrapper-container"
      >
        <AuthErrorBoundary>
          <Suspense fallback={<SignUpSkeleton />}>
            <SignUp 
              path="/sign-up" 
              routing="path"
              signInUrl="/sign-in"
              fallbackRedirectUrl="/dashboard"
              forceRedirectUrl="/dashboard"
              signInFallbackRedirectUrl="/dashboard"
              appearance={{
                elements: {
                  rootBox: "mx-auto shadow-2xl rounded-3xl border border-slate-200/50 dark:border-white/10 overflow-hidden",
                  card: "bg-white dark:bg-slate-950 border-0 shadow-none p-8",
                  formButtonPrimary: "bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:opacity-90 transition-all text-sm rounded-xl py-2.5",
                  formFieldInput: "rounded-xl border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:ring-violet-500",
                  footerActionLink: "text-violet-600 dark:text-violet-400 hover:underline",
                  dividerText: "text-[10px] uppercase font-bold text-slate-400 tracking-wider",
                  socialButtonsBlockButton: "border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900/40 rounded-xl",
                  headerTitle: "font-display text-slate-900 dark:text-white font-bold",
                  headerSubtitle: "text-slate-500 dark:text-slate-400",
                }
              }}
            />
          </Suspense>
        </AuthErrorBoundary>
      </motion.div>
    </div>
  );
}
