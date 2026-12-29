import React from 'react';
import { motion } from 'motion/react';

interface TabItem {
  id: string;
  label: string;
  count?: number;
}

interface FilterTabsProps {
  tabs: TabItem[];
  activeTab: string;
  onTabChange: (id: any) => void;
  className?: string;
}

export default function FilterTabs({ tabs, activeTab, onTabChange, className = '' }: FilterTabsProps) {
  return (
    <div className={`flex items-center space-x-1 overflow-x-auto p-1 bg-slate-100/85 dark:bg-[#111114] border border-slate-205 dark:border-white/5 rounded-2xl max-w-full no-scrollbar select-none ${className}`} id="filter-tabs-container">
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            onClick={() => onTabChange(tab.id)}
            id={`filter-tab-trigger-${tab.id}`}
            className={`relative flex items-center space-x-1.5 px-4 py-2 rounded-xl text-xs font-bold font-sans transition-all cursor-pointer whitespace-nowrap outline-none ${
              isActive 
                ? 'text-slate-900 dark:text-white' 
                : 'text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white'
            }`}
          >
            {/* Sliding animation pill */}
            {isActive && (
              <motion.div
                layoutId="activeFilterBack"
                className="absolute inset-0 bg-white dark:bg-zinc-800 rounded-xl shadow-xs border border-slate-200/40 dark:border-white/5 z-0"
                transition={{ type: 'spring', stiffness: 380, damping: 30 }}
              />
            )}

            <span className="relative z-10">{tab.label}</span>
            
            {tab.count !== undefined && (
              <span className={`relative z-10 font-mono text-[10px] font-black px-1.5 py-0.5 rounded-md ${
                isActive 
                  ? 'bg-slate-100 text-slate-900 dark:bg-zinc-700 dark:text-white' 
                  : 'bg-slate-200/50 text-slate-505 dark:bg-white/5 dark:text-zinc-400'
              }`}>
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
