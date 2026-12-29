import React from 'react';
import { Loader2, Power, RefreshCw, Plus } from 'lucide-react';

interface ConnectButtonProps {
  isConnected: boolean;
  status: 'active' | 'outdated' | 'disconnected';
  onClick: () => void;
  isLoading: boolean;
}

export default function ConnectButton({ isConnected, status, onClick, isLoading }: ConnectButtonProps) {
  if (isLoading) {
    return (
      <button
        disabled
        className="w-full py-2.5 px-4 rounded-xl bg-slate-100 dark:bg-zinc-800 text-slate-400 dark:text-zinc-500 font-bold text-xs flex items-center justify-center space-x-2 border border-slate-200/40 dark:border-white/5 cursor-not-allowed"
      >
        <Loader2 className="w-3.5 h-3.5 animate-spin" />
        <span>Authenticating...</span>
      </button>
    );
  }

  if (status === 'active') {
    return (
      <button
        onClick={onClick}
        className="w-full py-2.5 px-4 rounded-xl border border-red-250 dark:border-red-900/60 hover:bg-red-50 dark:hover:bg-red-950/20 text-red-600 dark:text-red-400 font-bold text-xs transition duration-200 flex items-center justify-center space-x-2 cursor-pointer group"
      >
        <Power className="w-3.5 h-3.5 group-hover:scale-105 transition" />
        <span>Disconnect Account</span>
      </button>
    );
  }

  if (status === 'outdated') {
    return (
      <button
        onClick={onClick}
        className="w-full py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-600 dark:bg-amber-600 dark:hover:bg-amber-700 text-white font-black text-xs transition duration-200 flex items-center justify-center space-x-2 shadow-md shadow-amber-500/10 cursor-pointer animate-pulse-subtle"
      >
        <RefreshCw className="w-3.5 h-3.5" />
        <span>Reconnect Sync</span>
      </button>
    );
  }

  // default out-of-sync or disconnected status
  return (
    <button
      onClick={onClick}
      className="w-full py-2.5 px-4 rounded-xl bg-violet-605 hover:bg-violet-750 text-white font-black text-xs transition duration-200 flex items-center justify-center space-x-2 shadow-md shadow-violet-500/10 cursor-pointer"
    >
      <Plus className="w-4 h-4" />
      <span>Connect Profile</span>
    </button>
  );
}
