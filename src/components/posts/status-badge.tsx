import React from 'react';
import { FileText, Clock, CheckCircle2, AlertTriangle } from 'lucide-react';
import { Post } from '../../types';

interface StatusBadgeProps {
  status: Post['status'];
}

export default function StatusBadge({ status }: StatusBadgeProps) {
  switch (status) {
    case 'draft':
      return (
        <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 dark:bg-slate-800/80 dark:text-zinc-300 border border-slate-200/45 dark:border-white/5 shadow-xs">
          <FileText className="w-3.5 h-3.5 text-slate-400" />
          <span>Draft</span>
        </span>
      );
    case 'scheduled':
      return (
        <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 border border-blue-100 dark:border-blue-900/50 shadow-xs">
          <Clock className="w-3.5 h-3.5 text-blue-500 animate-pulse" />
          <span>Scheduled</span>
        </span>
      );
    case 'published':
      return (
        <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-100 dark:border-emerald-900/50 shadow-xs">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
          <span>Published</span>
        </span>
      );
    case 'failed':
      return (
        <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-red-50 text-red-750 dark:bg-red-950/40 dark:text-red-300 border border-red-155 dark:border-red-900/50 shadow-xs">
          <AlertTriangle className="w-3.5 h-3.5 text-red-500" />
          <span>Failed</span>
        </span>
      );
    case 'partially_published':
      return (
        <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-amber-50 text-amber-705 dark:bg-amber-950/30 dark:text-amber-300 border border-amber-150 dark:border-amber-900/40 shadow-xs">
          <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
          <span>Partially Posted</span>
        </span>
      );
    default:
      return null;
  }
}
