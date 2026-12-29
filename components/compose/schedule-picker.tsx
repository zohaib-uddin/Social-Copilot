import React from 'react';
import { Calendar, Clock, CheckCircle2 } from 'lucide-react';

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
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-display font-bold text-xs text-slate-400 dark:text-zinc-505 uppercase tracking-wider">Schedule</h3>
          <p className="text-[11px] text-slate-505 dark:text-zinc-400 mt-0.5">Toggle release scheduling queues</p>
        </div>

        <label className="relative inline-flex items-center cursor-pointer select-none">
          <input
            type="checkbox"
            checked={isScheduled}
            onChange={(e) => onToggleSchedule(e.target.checked)}
            className="sr-only peer"
            id="schedule-post-activation-toggle"
          />
          <div className="w-11 h-6 bg-slate-250 dark:bg-white/10 rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-violet-605"></div>
          <span className="ml-2 py-0.5 text-xs text-slate-805 dark:text-zinc-200 font-extrabold pr-1">
            {isScheduled ? 'On' : 'Off'}
          </span>
        </label>
      </div>

      {isScheduled && (
        <div className="space-y-3 pt-2 font-sans md:flex md:space-y-0 md:space-x-4">
          <div className="space-y-1.5 flex-1">
            <label className="block text-[9px] font-extrabold text-slate-400 uppercase tracking-wider font-mono">Date</label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 p-0.5 text-slate-400"><Calendar className="w-4 h-4" /></span>
              <input
                type="date"
                value={scheduleDate}
                onChange={(e) => onChangeDate(e.target.value)}
                className="w-full pl-10 pr-3.5 py-2.5 bg-slate-100/30 dark:bg-white/2 border border-slate-205 text-xs text-slate-905 dark:text-white rounded-xl focus:border-violet-500 font-mono"
              />
            </div>
          </div>

          <div className="space-y-1.5 flex-1">
            <label className="block text-[9px] font-extrabold text-slate-400 uppercase tracking-wider font-mono">Time</label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 p-0.5 text-slate-400"><Clock className="w-4 h-4" /></span>
              <input
                type="time"
                value={scheduleTime}
                onChange={(e) => onChangeTime(e.target.value)}
                className="w-full pl-10 pr-3.5 py-2.5 bg-slate-100/30 dark:bg-white/2 border border-slate-205 text-xs text-slate-905 dark:text-white rounded-xl focus:border-violet-500 font-mono"
              />
            </div>
          </div>
        </div>
      )}

      <div className={`pt-3.5 border-t flex items-center space-x-2 text-xs font-sans ${isScheduled ? 'text-violet-605' : 'text-emerald-505'}`} id="schedule-status-summary-alert">
        {isScheduled ? <Clock className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
        <span className="font-bold">
          {isScheduled ? `Post is scheduled to go live: ${formattedScheduledDateTime()}` : 'Ready to publish instantly to target feeds'}
        </span>
      </div>
    </div>
  );
}
