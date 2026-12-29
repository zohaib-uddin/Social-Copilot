import React from 'react';
import { motion } from 'motion/react';
import { FileText, Plus, Link as LinkIcon, Sparkles } from 'lucide-react';

interface EmptyStateProps {
  title?: string;
  description?: string;
  onConnectClick?: () => void;
  onCreateClick?: () => void;
}

export default function EmptyState({
  title = "No posts yet",
  description = "Start by connecting a social account or creating your first post",
  onConnectClick,
  onCreateClick,
}: EmptyStateProps) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98, y: 10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="flex flex-col items-center justify-center text-center p-8 sm:p-12 rounded-3xl bg-white/40 dark:bg-slate-950/40 border border-slate-200/50 dark:border-white/5 backdrop-blur-md max-w-xl mx-auto shadow-sm my-6 font-sans"
      id="dashboard-empty-state-card"
    >
      <div className="relative mb-6">
        {/* Glow backdrop effect */}
        <div className="absolute -inset-2 rounded-full bg-violet-500/10 dark:bg-violet-500/20 blur-xl animate-pulse" />
        
        <div className="relative p-5 bg-gradient-to-tr from-violet-500/10 to-indigo-500/10 border border-violet-500/20 rounded-2xl text-violet-600 dark:text-violet-400">
          <FileText className="w-10 h-10 animate-bounce" />
        </div>
      </div>

      <h3 className="font-display font-bold text-lg sm:text-xl text-slate-900 dark:text-white" id="empty-state-title">
        {title}
      </h3>
      
      <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400 mt-2.5 max-w-sm leading-relaxed" id="empty-state-description">
        {description}
      </p>

      <div className="flex flex-col sm:flex-row gap-3.5 mt-8 w-full sm:w-auto">
        {onConnectClick && (
          <button
            onClick={onConnectClick}
            className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs text-slate-700 dark:text-zinc-200 font-bold transition flex items-center justify-center space-x-2 cursor-pointer shadow-sm"
          >
            <LinkIcon className="w-3.5 h-3.5 text-slate-400" />
            <span>Connect Account</span>
          </button>
        )}

        {onCreateClick && (
          <button
            onClick={onCreateClick}
            className="px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold transition flex items-center justify-center space-x-2 cursor-pointer shadow-lg shadow-violet-500/15"
          >
            <Plus className="w-4 h-4" />
            <span>Create First Post</span>
          </button>
        )}
      </div>
    </motion.div>
  );
}
