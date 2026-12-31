/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Sparkles, ArrowRight, Mail, Lock, ShieldAlert, Eye, EyeOff, User } from 'lucide-react';
import { PageView } from '../types';
import { SignIn, SignUp } from '@clerk/react';

interface AuthPageProps {
  initialMode: 'signin' | 'signup';
  onNavigate: (view: PageView) => void;
  onLoginSuccess: (email: string, name: string) => void;
  isClerk?: boolean;
}

export default function AuthPage({ initialMode, onNavigate, onLoginSuccess, isClerk }: AuthPageProps) {
  const [mode, setMode] = useState<'signin' | 'signup'>(initialMode);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('sonryan82@gmail.com'); // Autofilled with user email for smooth developer preview UX
  const [password, setPassword] = useState('password123'); // Autofilled to make preview log-ins swift
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Sync mode if changed at parent layer & mark fresh auth intent when user visits Sign In / Sign Up
  React.useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  React.useEffect(() => {
    if (isClerk) {
      try {
        localStorage.setItem('sc_fresh_auth', '1');
      } catch {}
    }
  }, [isClerk, mode]);

  if (isClerk) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#050505] text-slate-900 dark:text-slate-100 px-4 py-12 relative overflow-hidden font-sans">
        {/* Immersive Background Glares */}
        <div className="fixed -bottom-32 -left-32 w-96 h-96 bg-violet-600/10 dark:bg-violet-600/20 blur-[128px] rounded-full pointer-events-none z-0" />
        <div className="fixed -top-32 -right-32 w-96 h-96 bg-indigo-600/10 dark:bg-indigo-600/20 blur-[128px] rounded-full pointer-events-none z-0" />

        {/* Top/Left logo */}
        <div 
          onClick={() => onNavigate('landing')} 
          className="absolute top-6 left-6 flex items-center space-x-2.5 cursor-pointer select-none group z-10"
          id="auth-go-home-logo"
        >
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-violet-600 to-indigo-500 flex items-center justify-center shadow-md group-hover:scale-105 transition-transform">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <span className="font-display font-bold text-base bg-gradient-to-r from-violet-600 to-indigo-600 dark:from-violet-400 dark:to-indigo-400 bg-clip-text text-transparent group-hover:opacity-90">
            Social Copilot
          </span>
        </div>

        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4 }}
          className="relative z-10 flex flex-col items-center justify-center w-full max-w-md space-y-4"
        >
          {mode === 'signin' ? (
            <SignIn 
              routing="hash"
              signUpUrl="/sign-up"
              fallbackRedirectUrl="/dashboard"
              forceRedirectUrl="/dashboard"
              signUpFallbackRedirectUrl="/dashboard"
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
          ) : (
            <SignUp 
              routing="hash"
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
          )}

          <div className="text-center text-xs text-slate-500 dark:text-slate-400">
            {mode === 'signin' ? (
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  onNavigate('signup');
                }}
                className="font-semibold text-violet-600 dark:text-violet-400 hover:underline cursor-pointer"
              >
                New here? Create a Social Copilot account
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  onNavigate('signin');
                }}
                className="font-semibold text-violet-600 dark:text-violet-400 hover:underline cursor-pointer"
              >
                Already have an account? Sign in
              </button>
            )}
          </div>
        </motion.div>
      </div>
    );
  }


  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (mode === 'signup' && !fullName.trim()) {
      setErrorMessage('Full Name is required.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setErrorMessage('Password must be at least 6 characters.');
      return;
    }

    setIsLoading(true);

    try {
      const endpoint = mode === 'signup' ? '/api/auth/signup' : '/api/auth/signin';
      const payload = mode === 'signup' 
        ? { fullName, email, password }
        : { email, password };

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const resData = await response.json();
      setIsLoading(false);

      if (response.ok && resData.success) {
        // Save logged-in local user details
        const loggedUser = resData.user;
        onLoginSuccess(loggedUser.email, loggedUser.name);
      } else {
        setErrorMessage(resData.error || 'Authentication failed. Please verify credentials.');
      }
    } catch (err: any) {
      setIsLoading(false);
      setErrorMessage('Could not connect to authentication services. Please retry.');
      console.error('[AuthPage Error]', err);
    }
  };

  const fillQuickDemo = () => {
    setFullName('Ryan Son');
    setEmail('sonryan82@gmail.com');
    setPassword('socialcopilotrocks');
    setErrorMessage('');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#050505] text-slate-900 dark:text-slate-100 bg-dot-pattern px-4 relative overflow-hidden">
      {/* Immersive Background Glares */}
      <div className="fixed -bottom-32 -left-32 w-96 h-96 bg-violet-600/10 dark:bg-violet-600/20 blur-[128px] rounded-full pointer-events-none z-0" />
      <div className="fixed -top-32 -right-32 w-96 h-96 bg-indigo-600/10 dark:bg-indigo-600/20 blur-[128px] rounded-full pointer-events-none z-0" />

      {/* Top Left logo trigger to easily go home */}
      <div 
        onClick={() => onNavigate('landing')} 
        className="absolute top-6 left-6 flex items-center space-x-2.5 cursor-pointer select-none group z-10"
        id="auth-go-home-logo"
      >
        <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-violet-600 to-indigo-500 flex items-center justify-center shadow-md group-hover:scale-105 transition-transform">
          <Sparkles className="w-4 h-4 text-white" />
        </div>
        <span className="font-display font-bold text-base bg-gradient-to-r from-violet-600 to-indigo-600 dark:from-violet-400 dark:to-indigo-400 bg-clip-text text-transparent group-hover:opacity-90">
          Social Copilot
        </span>
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md glass-card rounded-3xl border border-slate-200/50 dark:border-white/10 shadow-2xl p-8 relative overflow-hidden z-10"
        id="auth-container-card"
      >
        {/* Subtle accent blur balls in the card background */}
        <div className="absolute -top-10 -right-10 w-24 h-24 bg-violet-500/10 dark:bg-violet-500/20 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute -bottom-10 -left-10 w-24 h-24 bg-fuchsia-500/10 dark:bg-fuchsia-500/20 rounded-full blur-2xl pointer-events-none" />

        <div className="text-center mb-8 relative z-10">
          <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            {mode === 'signin' ? 'Welcome back' : 'Create your account'}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
            {mode === 'signin' 
              ? 'Enter your credentials to access your unified dashboard' 
              : 'Join creators scaling organic visibility daily'
            }
          </p>
        </div>

        {errorMessage && (
          <motion.div 
            initial={{ opacity: 0, y: -5 }}
            animate={{ opacity: 1, y: 0 }}
            className="p-3 bg-red-50 dark:bg-red-950/35 border border-red-200/50 dark:border-red-900/50 text-red-700 dark:text-red-400 rounded-xl text-xs flex items-center space-x-2.5 mb-5"
            id="auth-error-banner"
          >
            <ShieldAlert className="w-4 h-4 flex-shrink-0" />
            <span>{errorMessage}</span>
          </motion.div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 relative z-10">
          {mode === 'signup' && (
            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5 ml-1">
                Full Name
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                  <User className="w-4 h-4" />
                </span>
                <input 
                  type="text" 
                  value={fullName}
                  onChange={(e) => { setFullName(e.target.value); setErrorMessage(''); }}
                  placeholder="Ryan Son"
                  id="auth-input-fullname"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:border-violet-500/60 focus:bg-white dark:focus:bg-slate-900/40 focus:ring-2 focus:ring-violet-500/10 outline-none transition-all placeholder:text-slate-400 dark:text-white"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5 ml-1">
              Email Address
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                <Mail className="w-4 h-4" />
              </span>
              <input 
                type="email" 
                value={email}
                onChange={(e) => { setEmail(e.target.value); setErrorMessage(''); }}
                placeholder="you@domain.com"
                id="auth-input-email"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:border-violet-500/60 focus:bg-white dark:focus:bg-slate-900/40 focus:ring-2 focus:ring-violet-500/10 outline-none transition-all placeholder:text-slate-400 dark:text-white"
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between items-center mb-1.5 ml-1">
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Password
              </label>
              {mode === 'signin' && (
                <a 
                  href="#" 
                  onClick={(e) => { e.preventDefault(); setErrorMessage('Reset password simulation complete. Try demo login values!'); }}
                  className="text-[11px] font-semibold text-violet-600 dark:text-violet-400 hover:underline transition"
                >
                  Forgot?
                </a>
              )}
            </div>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                <Lock className="w-4 h-4" />
              </span>
              <input 
                type={showPassword ? 'text' : 'password'} 
                value={password}
                onChange={(e) => { setPassword(e.target.value); setErrorMessage(''); }}
                placeholder="At least 6 characters"
                id="auth-input-password"
                className="w-full pl-10 pr-10 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:border-violet-500/60 focus:bg-white dark:focus:bg-slate-900/40 focus:ring-2 focus:ring-violet-500/10 outline-none transition-all placeholder:text-slate-400 dark:text-white"
              />
              <button 
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            id="auth-submit-btn"
            className="w-full py-3 mt-2 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-700 hover:to-fuchsia-700 shadow-lg shadow-violet-500/10 hover:shadow-violet-500/20 transition-all flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-75 disabled:cursor-not-allowed"
          >
            <span>{isLoading ? 'Processing Access...' : mode === 'signin' ? 'Sign In' : 'Create Account'}</span>
            {!isLoading && <ArrowRight className="w-4 h-4" />}
          </button>
        </form>

        <div className="relative my-6 text-center z-10">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t border-slate-200 dark:border-slate-800" />
          </div>
          <span className="relative bg-white dark:bg-slate-900 px-3 text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500">
            Or continue with
          </span>
        </div>

        {/* OAuth with Google Integration Option */}
        <button
          type="button"
          onClick={() => {
            setIsLoading(true);
            setTimeout(() => {
              setIsLoading(false);
              onLoginSuccess('sonryan82@gmail.com', 'Ryan Son');
            }, 1000);
          }}
          id="auth-google-btn"
          className="w-full py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/80 transition-all flex items-center justify-center space-x-2.5 cursor-pointer relative z-10 mb-6"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24">
            <path
              fill="#EA4335"
              d="M12.24 10.285V14.4h6.887c-.648 2.41-2.519 4.18-5.136 4.18A5.59 5.59 0 0 1 8.4 13a5.59 5.59 0 0 1 5.591-5.584c2.2 0 3.992 1.3 4.776 3.142l3.619-2.82C20.44 4.1 17.484 2 13.99 2 7.92 2 3 6.92 3 13s4.92 11 10.99 11c5.96 0 10.749-4.33 10.749-10.715 0-.585-.053-1-.157-1.428H12.24z"
            />
          </svg>
          <span>Continue with Google</span>
        </button>

        <div className="text-center text-xs text-slate-500 dark:text-slate-400 relative z-10 space-y-3.5">
          <div>
            {mode === 'signin' ? (
              <span>
                Don't have an account?{' '}
                <button 
                  onClick={() => { setMode('signup'); setErrorMessage(''); }}
                  id="auth-toggle-signup"
                  className="font-bold text-violet-600 dark:text-violet-400 hover:underline cursor-pointer"
                >
                  Sign Up Free
                </button>
              </span>
            ) : (
              <span>
                Already have an account?{' '}
                <button 
                  onClick={() => { setMode('signin'); setErrorMessage(''); }}
                  id="auth-toggle-signin"
                  className="font-bold text-violet-600 dark:text-violet-400 hover:underline cursor-pointer"
                >
                  Sign In (Use Demo Credentials)
                </button>
              </span>
            )}
          </div>
          
          <div className="pt-2">
            <button 
              onClick={fillQuickDemo}
              aria-label="Autofill Quick Demo Settings"
              id="auth-autofill-demo-btn"
              className="text-[10px] font-bold text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 border border-amber-200/50 dark:border-amber-900/40 px-3 py-1.5 rounded-lg hover:bg-amber-100 transition whitespace-nowrap cursor-pointer"
            >
              Demo Autofill Creator Credentials
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
