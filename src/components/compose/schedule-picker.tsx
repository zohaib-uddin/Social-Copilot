import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Calendar, Clock, Globe, ArrowRight, CheckCircle2 } from 'lucide-react';
import { formatInTimeZone } from 'date-fns-tz';

interface SchedulePickerProps {
  isScheduled: boolean;
  onToggleSchedule: (val: boolean) => void;
  scheduleDate: string;
  onChangeDate: (val: string) => void;
  scheduleTime: string;
  onChangeTime: (val: string) => void;
}

export default function SchedulePicker({
  isScheduled,
  onToggleSchedule,
  scheduleDate,
  onChangeDate,
  scheduleTime,
  onChangeTime,
}: SchedulePickerProps) {
  const todayKHIStr = formatInTimeZone(new Date(), 'Asia/Karachi', 'yyyy-MM-dd');

  // Present default standard date format if empty
  const formattedScheduledDateTime = () => {
    try {
      const parts = scheduleDate.split('-');
      if (parts.length === 3) {
        const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
        const formattedDate = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
        return `${formattedDate} at ${scheduleTime || '12:00 PM'}`;
      }
    } catch {}
    return `${scheduleDate} at ${scheduleTime}`;
  };

  return (
    <div className="p-6 rounded-2xl glass-card border border-slate-200/40 dark:border-white/10 shadow-sm space-y-4" id="schedule-configuration-container">
      {/* Selector Header Title */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-display font-bold text-xs text-slate-400 dark:text-zinc-500 uppercase tracking-wider">
            Schedule
          </h3>
          <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5">
            Decide if you want to dispatch instantly or choose a prime social calendar hour
          </p>
        </div>

        {/* Custom Toggle Switch */}
        <label className="relative inline-flex items-center cursor-pointer select-none">
          <input
            type="checkbox"
            checked={isScheduled}
            onChange={(e) => onToggleSchedule(e.target.checked)}
            className="sr-only peer"
            id="schedule-post-activation-toggle"
          />
          <div className="w-11 h-6 bg-slate-200 dark:bg-white/10 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:after:border-zinc-800 peer-checked:bg-violet-600"></div>
          <span className="ml-2 py-0.5 text-xs text-slate-800 dark:text-zinc-200 font-extrabold pr-1">
            {isScheduled ? 'On' : 'Off'}
          </span>
        </label>
      </div>

      {/* Expandable Date & Time Block Section */}
      <AnimatePresence initial={false}>
        {isScheduled && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden space-y-3 pt-2 font-sans"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Date Block */}
              <div className="space-y-1.5">
                <label className="block text-[9px] font-extrabold text-slate-400 dark:text-zinc-500 uppercase tracking-wider font-mono">
                  Select Release Date
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 p-0.5 text-slate-400">
                    <Calendar className="w-4 h-4" />
                  </span>
                  <input
                    type="date"
                    value={scheduleDate}
                    onChange={(e) => onChangeDate(e.target.value)}
                    min={todayKHIStr}
                    className="w-full pl-10 pr-3.5 py-2.5 bg-slate-100/30 dark:bg-white/2 hover:bg-slate-100/50 dark:hover:bg-white/4 border border-slate-200/50 dark:border-white/5 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-hidden focus:border-violet-500 transition-all font-mono"
                  />
                </div>
              </div>

              {/* Time Block */}
              <div className="space-y-1.5">
                <label className="block text-[9px] font-extrabold text-slate-400 dark:text-zinc-500 uppercase tracking-wider font-mono">
                  Select Target Time
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 p-0.5 text-slate-400">
                    <Clock className="w-4 h-4" />
                  </span>
                  <input
                    type="time"
                    value={scheduleTime}
                    onChange={(e) => onChangeTime(e.target.value)}
                    className="w-full pl-10 pr-3.5 py-2.5 bg-slate-100/30 dark:bg-white/2 hover:bg-slate-100/50 dark:hover:bg-white/4 border border-slate-200/50 dark:border-white/5 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-hidden focus:border-violet-500 transition-all font-mono"
                  />
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Dynamic scheduler status text */}
      <div 
        className={`pt-3.5 border-t border-slate-100/50 dark:border-white/5 flex items-center space-x-2 text-xs font-sans ${
          isScheduled ? 'text-violet-600 dark:text-violet-400' : 'text-emerald-650 dark:text-emerald-400'
        }`}
        id="schedule-status-summary-alert"
      >
        <div className="flex-shrink-0">
          {isScheduled ? (
            <Clock className="w-4 h-4 animate-pulse" />
          ) : (
            <CheckCircle2 className="w-4 h-4" />
          )}
        </div>
        <span className="font-bold">
          {isScheduled 
            ? `Post is scheduled for release on: ${formattedScheduledDateTime()}` 
            : 'Ready to publish instantly to all selected channels'
          }
        </span>
      </div>
    </div>
  );
}
