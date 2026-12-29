import React from 'react';
import { motion } from 'motion/react';
import { LayoutGrid, List } from 'lucide-react';

interface ViewToggleProps {
  view: 'grid' | 'list';
  onChange: (view: 'grid' | 'list') => void;
}

export default function ViewToggle({ view, onChange }: ViewToggleProps) {
  return (
    <div className="flex items-center bg-slate-100/85 dark:bg-[#111114] border border-slate-205 dark:border-white/5 p-1 rounded-2xl select-none" id="view-toggle-container">
      <button
        onClick={() => onChange('grid')}
        id="view-toggle-grid-button"
        title="Grid Display Layout"
        className={`relative p-2 rounded-xl text-xs transition cursor-pointer ${
          view === 'grid' 
            ? 'text-slate-905 dark:text-white' 
            : 'text-slate-400 hover:text-slate-600 dark:text-zinc-500'
        }`}
      >
        {view === 'grid' && (
          <motion.div
            layoutId="activeViewIndicator"
            className="absolute inset-0 bg-white dark:bg-zinc-800 rounded-xl shadow-xs border border-slate-200/40 dark:border-white/5 z-0"
            transition={{ type: 'spring', stiffness: 355, damping: 28 }}
          />
        )}
        <LayoutGrid className="w-4 h-4 relative z-10" />
      </button>

      <button
        onClick={() => onChange('list')}
        id="view-toggle-list-button"
        title="List Display Layout"
        className={`relative p-2 rounded-xl text-xs transition cursor-pointer ${
          view === 'list' 
            ? 'text-slate-905 dark:text-white' 
            : 'text-slate-400 hover:text-slate-600 dark:text-zinc-500'
        }`}
      >
        {view === 'list' && (
          <motion.div
            layoutId="activeViewIndicator"
            className="absolute inset-0 bg-white dark:bg-zinc-800 rounded-xl shadow-xs border border-slate-200/40 dark:border-white/5 z-0"
            transition={{ type: 'spring', stiffness: 355, damping: 28 }}
          />
        )}
        <List className="w-4 h-4 relative z-10" />
      </button>
    </div>
  );
}
