import React from 'react';
import { motion } from 'motion/react';
import { User, Sliders, Bell, Shield } from 'lucide-react';

interface SettingsTabsProps {
  activeTab: 'profile' | 'preferences' | 'notifications';
  onTabChange: (tab: 'profile' | 'preferences' | 'notifications') => void;
}

export default function SettingsTabs({ activeTab, onTabChange }: SettingsTabsProps) {
  const tabs = [
    { id: 'profile', label: 'General Profile', icon: User },
    { id: 'preferences', label: 'Co-pilot Preferences', icon: Sliders },
    { id: 'notifications', label: 'Alerts & Notifications', icon: Bell },
  ] as const;

  return (
    <div className="flex flex-row md:flex-col gap-1.5 p-1 bg-slate-50 dark:bg-zinc-950/40 rounded-2xl md:bg-transparent md:dark:bg-transparent select-none overflow-x-auto scrollbar-none max-w-full">
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.id;

        return (
          <button
            key={tab.id}
            onClick={() => onTabChange(tab.id)}
            className={`relative flex items-center gap-2.5 px-4 py-3 rounded-xl text-xs font-bold transition duration-200 shrink-0 cursor-pointer ${
              isActive
                ? 'text-violet-650 dark:text-violet-350'
                : 'text-slate-500 hover:text-slate-800 dark:hover:text-white'
            }`}
          >
            {/* Slide effect */}
            {isActive && (
              <motion.span
                layoutId="active-settings-tab"
                transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                className="absolute inset-0 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-white/5 rounded-xl shadow-xs"
              />
            )}
            <Icon className={`w-4 h-4 relative z-10 ${isActive ? 'text-violet-550' : 'text-slate-400'}`} />
            <span className="relative z-10">{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
}
