import React from 'react';
import { Plus } from 'lucide-react';
import { Post } from '../../types';
import EventChip from './event-chip';
import { formatInTimeZone } from 'date-fns-tz';

interface CalendarGridProps {
  posts: Post[];
  currentYear: number;
  currentMonth: number;
  selectedDay: number | null;
  onSelectDay: (day: number) => void;
  onSelectPost: (post: Post) => void;
  onCreatePost: (dateStr: string) => void;
  onDragStart?: (e: React.DragEvent, post: Post) => void;
  onDrop?: (e: React.DragEvent, dateStr: string) => void;
  activeStart?: string;
  activeEnd?: string;
}

export default function CalendarGrid({
  posts,
  currentYear,
  currentMonth,
  selectedDay,
  onSelectDay,
  onSelectPost,
  onCreatePost,
  onDragStart,
  onDrop,
  activeStart,
  activeEnd
}: CalendarGridProps) {

  const daysInMonth = (year: number, month: number) => {
    return new Date(year, month + 1, 0).getDate();
  };

  const startDayOfWeek = (year: number, month: number) => {
    return new Date(year, month, 1).getDay();
  };

  const numDays = daysInMonth(currentYear, currentMonth);
  const startDay = startDayOfWeek(currentYear, currentMonth);

  // Pad the start offset
  const blanks = Array(startDay).fill(null);
  const daysArray = Array.from({ length: numDays }, (_, i) => i + 1);
  const calendarGrid = [...blanks, ...daysArray];

  // Helper to format date string to match post.scheduledTime (YYYY-MM-DD)
  const formatDateString = (day: number) => {
    const formattedMonth = String(currentMonth + 1).padStart(2, '0');
    const formattedDay = String(day).padStart(2, '0');
    return `${currentYear}-${formattedMonth}-${formattedDay}`;
  };

  // Filter posts mapping to a given day (timezone-aware local date mapping in Asia/Karachi)
  const getPostsForDay = (day: number) => {
    return posts.filter(post => {
      if (!post.scheduledTime) return false;
      try {
        const date = new Date(post.scheduledTime);
        const pYear = Number(formatInTimeZone(date, 'Asia/Karachi', 'yyyy'));
        const pMonth = Number(formatInTimeZone(date, 'Asia/Karachi', 'M')) - 1; // 0-indexed
        const pDay = Number(formatInTimeZone(date, 'Asia/Karachi', 'd'));
        return (
          pYear === currentYear &&
          pMonth === currentMonth &&
          pDay === day
        );
      } catch (e) {
        const date = new Date(post.scheduledTime);
        return (
          date.getFullYear() === currentYear &&
          date.getMonth() === currentMonth &&
          date.getDate() === day
        );
      }
    });
  };

  const todayPKT = React.useMemo(() => {
    const d = new Date();
    try {
      const yearStr = formatInTimeZone(d, 'Asia/Karachi', 'yyyy');
      const monthStr = formatInTimeZone(d, 'Asia/Karachi', 'M'); // 1-12
      const dayStr = formatInTimeZone(d, 'Asia/Karachi', 'd');
      return {
        year: Number(yearStr),
        month: Number(monthStr) - 1, // 0-indexed
        day: Number(dayStr)
      };
    } catch (e) {
      return {
        year: 2026,
        month: 5,
        day: 7
      };
    }
  }, []);

  return (
    <div className="w-full flex flex-col font-sans select-none" id="dashboard-calendar-grid-wrapper">
      {/* Sun - Sat Column Header Row */}
      <div className="grid grid-cols-7 gap-1 sm:gap-2 text-center text-[10px] font-black text-slate-400 dark:text-zinc-505 uppercase tracking-widest mb-4">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
          <div key={d} className="py-1 select-none">
            {d}
          </div>
        ))}
      </div>

      {/* Grid cells */}
      <div className="grid grid-cols-7 gap-1.5 sm:gap-3 flex-1">
        {calendarGrid.map((day, idx) => {
          if (day === null) {
            return (
              <div 
                key={`blank-${idx}`} 
                className="aspect-square bg-slate-100/30 dark:bg-zinc-950/20 border border-slate-100/50 dark:border-white/2 rounded-2xl select-none" 
              />
            );
          }

          const dayPosts = getPostsForDay(day);
          const isSelected = selectedDay === day;
          const isToday = day === todayPKT.day && currentMonth === todayPKT.month && currentYear === todayPKT.year;

          const cellDateStr = formatDateString(day);
          const todayPktStr = `${todayPKT.year}-${String(todayPKT.month + 1).padStart(2, '0')}-${String(todayPKT.day).padStart(2, '0')}`;
          const isPast = cellDateStr < todayPktStr;
          const isHighlighted = activeStart && activeEnd && activeEnd !== '2026-12-31' && cellDateStr >= activeStart && cellDateStr <= activeEnd;

          // Slice the posts to only show up to 3 inside the cell, show "+x more" indicator if > 3
          const visiblePosts = dayPosts.slice(0, 3);
          const hiddenPostsCount = dayPosts.length - 3;

          return (
            <div
              key={`day-${day}`}
              onClick={() => {
                onSelectDay(day);
                if (!isPast) {
                  onCreatePost(cellDateStr);
                }
              }}
              onDragOver={(e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
              }}
              onDrop={(e) => {
                e.preventDefault();
                if (onDrop) onDrop(e, formatDateString(day));
              }}
              className={`aspect-square p-2.5 rounded-2xl border flex flex-col justify-between cursor-pointer relative group transition-all duration-200 select-none ${
                isSelected 
                  ? 'border-violet-500 bg-violet-600/3 dark:bg-violet-600/5 ring-2 ring-violet-500/20 shadow-md shadow-violet-500/5 scale-[1.01]' 
                  : isToday 
                    ? 'border-amber-500 bg-amber-500/5 shadow-inner' 
                    : isHighlighted
                      ? 'border-violet-300 dark:border-violet-900/55 bg-violet-500/5 hover:bg-violet-500/10 hover:border-violet-400'
                      : 'border-slate-205 dark:border-white/5 bg-white/40 dark:bg-white/2 hover:bg-slate-100/50 dark:hover:bg-white/4 hover:border-slate-300 dark:hover:border-zinc-800'
              }`}
            >
              {/* Day info heading */}
              <div className="flex items-center justify-between">
                <span className={`text-xs font-extrabold font-mono ${
                  isSelected 
                    ? 'text-violet-600 dark:text-violet-400 font-black' 
                    : isToday 
                      ? 'text-amber-500 font-black' 
                      : isHighlighted
                        ? 'text-violet-600 dark:text-violet-400 font-bold'
                        : 'text-slate-600 dark:text-zinc-400'
                }`}>
                  {day}
                </span>

                {isToday && (
                  <span className="text-[7.5px] font-extrabold uppercase px-1.5 py-0.5 bg-amber-500 text-white dark:bg-amber-950 dark:text-amber-400 rounded-md shadow-xs scale-90 select-none">
                    Today
                  </span>
                )}
              </div>

              {/* Event Chips List Stack */}
              <div className="flex-1 flex flex-col space-y-1 mt-2.5 overflow-hidden justify-start max-h-[85px]">
                {visiblePosts.map((post) => (
                  <div
                    key={post.id}
                    draggable={
                      (post.status || '').toLowerCase() !== 'published' && 
                      (post.status || '').toLowerCase() !== 'success'
                    }
                    onDragStart={(e) => {
                      if (onDragStart) onDragStart(e, post);
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                    }}
                    className="cursor-grab active:cursor-grabbing"
                  >
                    <EventChip 
                      post={post} 
                      onClick={() => onSelectPost(post)} 
                    />
                  </div>
                ))}

                {hiddenPostsCount > 0 && (
                  <div className="text-[9.5px] font-bold text-violet-600 dark:text-violet-400 px-1 pl-1.5 pt-0.5 leading-none">
                    + {hiddenPostsCount} more
                  </div>
                )}
              </div>

              {/* Float Trigger Quick Post Scheduler */}
              {!isPast && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onCreatePost(cellDateStr);
                  }}
                  className="absolute bottom-2.5 right-2.5 p-1 text-slate-400 hover:text-violet-605 bg-white dark:bg-zinc-900 rounded-xl shadow-md border border-slate-200/50 dark:border-white/10 opacity-0 group-hover:opacity-100 transition-all duration-200 hover:scale-105 cursor-pointer z-10"
                  title={`Quick write post for ${cellDateStr}`}
                >
                  <Plus className="w-3 h-3" />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
