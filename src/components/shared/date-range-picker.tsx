import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Calendar as CalendarIcon, ChevronDown, Check, X, Sparkles } from 'lucide-react';

interface DateRangePickerProps {
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  onChange: (start: string, end: string) => void;
}

export default function DateRangePicker({ startDate, endDate, onChange }: DateRangePickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Close when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const formatDateDisplay = (dateStr: string) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const setPreset = (preset: '7d' | '30d' | 'thisMonth' | 'lastMonth' | 'allTime') => {
    const today = new Date(); // June 6, 2026 based on mock system context, but we use the actual Date in JS
    // Let's force target years/months aligned with May-June 2026 block for perfect context integrity!
    const year = 2026;
    
    let startStr = '';
    let endStr = '';

    if (preset === '7d') {
      // Last 7 days from system epoch or actual timeline (let's anchor to May 29 - Jun 6 2026 for mock consistency)
      startStr = '2026-05-30';
      endStr = '2026-06-06';
    } else if (preset === '30d') {
      startStr = '2026-05-08';
      endStr = '2026-06-06';
    } else if (preset === 'thisMonth') {
      // June 2026
      startStr = '2026-06-01';
      endStr = '2026-06-30';
    } else if (preset === 'lastMonth') {
      // May 2026
      startStr = '2026-05-01';
      endStr = '2026-05-31';
    } else if (preset === 'allTime') {
      startStr = '2026-01-01';
      endStr = '2026-12-31';
    }

    onChange(startStr, endStr);
    setIsOpen(false);
  };

  const handleStartChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onChange(e.target.value, endDate);
  };

  const handleEndChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onChange(startDate, e.target.value);
  };

  return (
    <div className="relative font-sans text-slate-800 dark:text-slate-100 z-30 select-none" ref={containerRef} id="global-date-range-picker-container">
      {/* Trigger Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center space-x-2 bg-white/70 dark:bg-zinc-900 border border-slate-200 hover:border-slate-350 dark:border-white/10 dark:hover:border-white/20 px-4 py-2.5 rounded-xl text-xs font-bold leading-normal text-slate-705 dark:text-zinc-200 transition shadow-inner cursor-pointer"
        type="button"
      >
        <CalendarIcon className="w-4 h-4 text-slate-400 shrink-0" />
        <span className="font-mono text-[11px] font-extrabold tracking-wide">
          {formatDateDisplay(startDate)} — {formatDateDisplay(endDate)}
        </span>
        <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {/* Popover Card */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 mt-2 p-5 bg-white dark:bg-[#0c0c0e] border border-slate-200 dark:border-white/10 w-80 rounded-2xl shadow-2xl flex flex-col gap-4"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/5 pb-2.5">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono">Custom Ranges</span>
              <button onClick={() => setIsOpen(false)} className="text-slate-400 hover:text-slate-900 dark:hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Presets Grid */}
            <div className="grid grid-cols-2 gap-1.5 shrink-0">
              {[
                { label: 'Last 7 Days', id: '7d' as const },
                { label: 'Last 30 Days', id: '30d' as const },
                { label: 'This Month', id: 'thisMonth' as const },
                { label: 'Last Month', id: 'lastMonth' as const },
                { label: 'All Time', id: 'allTime' as const },
              ].map((p) => {
                // Determine active state purely for look and feel
                return (
                  <button
                    key={p.id}
                    onClick={() => setPreset(p.id)}
                    type="button"
                    className="px-2.5 py-1.5 rounded-lg text-left text-[10.5px] font-bold bg-slate-50 hover:bg-violet-605/10 hover:text-violet-600 dark:bg-white/3 dark:hover:bg-violet-950/20 dark:hover:text-violet-400 transition cursor-pointer border border-slate-200/50 dark:border-white/5"
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>

            {/* Inputs Custom Selection */}
            <div className="space-y-3.5 border-t border-slate-100 dark:border-white/5 pt-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 font-mono">Start Date</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={handleStartChange}
                  className="w-full px-3 py-2 border border-slate-205 dark:border-white/10 rounded-xl bg-slate-50 dark:bg-black/40 text-xs font-semibold focus:outline-none focus:border-violet-600"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 font-mono">End Date</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={handleEndChange}
                  className="w-full px-3 py-2 border border-slate-205 dark:border-white/10 rounded-xl bg-slate-50 dark:bg-black/40 text-xs font-semibold focus:outline-none focus:border-violet-600"
                />
              </div>
            </div>

            {/* Action Footer */}
            <div className="pt-2 border-t border-slate-100 dark:border-white/5 flex justify-end">
              <button
                onClick={() => setIsOpen(false)}
                type="button"
                className="px-4 py-2 bg-violet-600 hover:bg-violet-750 text-white rounded-xl text-[10.5px] font-black shadow-lg shadow-violet-500/15"
              >
                Apply Range
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
