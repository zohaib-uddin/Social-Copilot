/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { 
  Calendar as CalendarIcon, 
  ChevronLeft, 
  ChevronRight, 
  Plus, 
  Twitter, 
  Linkedin, 
  Instagram,
  Clock,
  Trash2
} from 'lucide-react';
import { Post } from '../types';

interface CalendarTabProps {
  posts: Post[];
  onCreatePostWithDate: (date: string) => void;
  onDeletePost: (id: string) => void;
}

export default function CalendarTab({ posts, onCreatePostWithDate, onDeletePost }: CalendarTabProps) {
  const [currentYear, setCurrentYear] = useState(2026);
  const [currentMonth, setCurrentMonth] = useState(4); // May (0-indexed, so 4 is May)
  const [selectedDay, setSelectedDay] = useState<number | null>(29); // Pre-select May 29, 2026

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const daysInMonth = (year: number, month: number) => {
    return new Date(year, month + 1, 0).getDate();
  };

  const startDayOfWeek = (year: number, month: number) => {
    return new Date(year, month, 1).getDay();
  };

  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear(currentYear - 1);
    } else {
      setCurrentMonth(currentMonth - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear(currentYear + 1);
    } else {
      setCurrentMonth(currentMonth + 1);
    }
  };

  const numDays = daysInMonth(currentYear, currentMonth);
  const startDay = startDayOfWeek(currentYear, currentMonth);

  // Helper to format date string to compare with post.scheduledTime
  const formatDateString = (day: number) => {
    const formattedMonth = String(currentMonth + 1).padStart(2, '0');
    const formattedDay = String(day).padStart(2, '0');
    return `${currentYear}-${formattedMonth}-${formattedDay}`;
  };

  // Get scheduled posts for a particular day
  const getPostsForDay = (day: number) => {
    const dateStr = formatDateString(day);
    return posts.filter(post => {
      if (!post.scheduledTime) return false;
      return post.scheduledTime.startsWith(dateStr);
    });
  };

  const handleDayClick = (day: number) => {
    setSelectedDay(day);
  };

  const handleAddNewPostForDay = (day: number) => {
    const dateStr = formatDateString(day);
    onCreatePostWithDate(dateStr);
  };

  // Pre-configured padding dates
  const blanks = Array(startDay).fill(null);
  const daysArray = Array.from({ length: numDays }, (_, i) => i + 1);
  const calendarGrid = [...blanks, ...daysArray];

  const selectedDateStr = selectedDay ? formatDateString(selectedDay) : '';
  const selectedDayPosts = selectedDay ? getPostsForDay(selectedDay) : [];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-fade-in text-slate-900 dark:text-slate-100">
      
      {/* Left Column: Interactive Month Calendar Grid */}
      <div className="lg:col-span-8 glass-card p-6 rounded-2xl border border-slate-200/40 dark:border-white/10 shadow-sm" id="calendar-grid-card">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 bg-violet-50 dark:bg-violet-950/60 rounded-xl">
              <CalendarIcon className="w-5 h-5 text-violet-600 dark:text-violet-400" />
            </div>
            <div>
              <h3 className="font-display font-bold text-sm text-slate-950 dark:text-white">Social Editorial Calendar</h3>
              <p className="text-[10px] text-slate-500 font-medium font-sans">Draft, schedule and manage daily timelines</p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <button 
              onClick={handlePrevMonth}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-500 transition cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-xs font-bold text-slate-700 dark:text-slate-200 font-display min-w-[100px] text-center">
              {monthNames[currentMonth]} {currentYear}
            </span>
            <button 
              onClick={handleNextMonth}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-500 transition cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Calendar Grid Header */}
        <div className="grid grid-cols-7 gap-2 text-center text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-3 index-cols-header">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
            <div key={d} className="py-1">{d}</div>
          ))}
        </div>

        {/* Days Grid */}
        <div className="grid grid-cols-7 gap-2">
          {calendarGrid.map((day, idx) => {
            if (day === null) {
              return <div key={`blank-${idx}`} className="aspect-square bg-slate-50/40 dark:bg-slate-950/20 rounded-xl border border-transparent" />;
            }

            const dayPosts = getPostsForDay(day);
            const isSelected = selectedDay === day;
            const hasPosts = dayPosts.length > 0;
            const isToday = day === 29 && currentMonth === 4 && currentYear === 2026; // Highlight current mock system date

            return (
              <div 
                key={`day-${day}`}
                onClick={() => handleDayClick(day)}
                className={`aspect-square p-2 rounded-xl border flex flex-col justify-between cursor-pointer relative transition-all group hover:scale-[1.02] ${isSelected ? 'border-violet-500 bg-violet-50/20 dark:bg-violet-950/20 ring-1 ring-violet-500/10' : isToday ? 'border-amber-500 bg-amber-500/5' : 'border-slate-100 dark:border-slate-850 hover:border-violet-200 dark:hover:border-violet-900/60 bg-slate-50/30'}`}
              >
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-bold font-mono ${isSelected ? 'text-violet-600 dark:text-violet-400' : isToday ? 'text-amber-600 font-bold' : 'text-slate-600 dark:text-slate-400'}`}>
                    {day}
                  </span>
                  
                  {isToday && (
                    <span className="text-[7.5px] font-extrabold uppercase px-1 py-0.5 bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-400 rounded scale-90">
                      Now
                    </span>
                  )}
                </div>

                {/* Post icons on calendar cell */}
                <div className="flex items-center space-x-0.5 max-w-full overflow-hidden mt-1.5 h-4.5">
                  {dayPosts.map((p, pIdx) => (
                    <div key={p.id || pIdx} className="flex h-3 items-center space-x-0.5">
                      {p.platforms.map((plat, platIdx) => (
                        <div 
                          key={platIdx} 
                          title={`${plat} post`}
                          className={`w-1.5 h-1.5 rounded-full ${plat === 'twitter' ? 'bg-sky-400' : plat === 'linkedin' ? 'bg-blue-600' : 'bg-pink-500'}`} 
                        />
                      ))}
                    </div>
                  ))}
                </div>

                {/* Floating click to add schedule quick trigger */}
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); handleAddNewPostForDay(day); }}
                  className="absolute bottom-1 right-1 p-1 rounded-md bg-white dark:bg-slate-900 shadow-md border border-slate-250 opacity-0 group-hover:opacity-100 transition-opacity duration-200 hover:bg-violet-50 dark:hover:bg-violet-950 hover:text-violet-650 cursor-pointer"
                >
                  <Plus className="w-2.5 h-2.5" />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Right Column: Active Schedule Panel for Selected Day */}
      <div className="lg:col-span-4 space-y-4">
        
        {/* Selected Date Summary Card */}
        <div className="glass-card p-5 rounded-2xl border border-slate-200/40 dark:border-white/10 shadow-sm flex flex-col justify-between" id="calendar-day-summary-card">
          <div>
            <div className="flex items-center justify-between mb-4">
              <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest font-mono">Editorial Focus</span>
              <button 
                onClick={() => selectedDay && handleAddNewPostForDay(selectedDay)}
                className="p-1 px-2.5 rounded-lg text-[10px] font-bold text-violet-600 dark:text-violet-400 hover:bg-violet-50 dark:hover:bg-violet-950 border border-violet-100 dark:border-violet-900/40 transition flex items-center space-x-1 cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                <span>Add Post</span>
              </button>
            </div>

            <div className="space-y-1 mb-5">
              <h4 className="font-display font-medium text-base text-slate-900 dark:text-white">
                {selectedDay ? `${monthNames[currentMonth]} ${selectedDay}, ${currentYear}` : 'Select a date'}
              </h4>
              <p className="text-[10px] text-slate-500 font-sans">
                {selectedDayPosts.length} posts scheduled for this slot
              </p>
            </div>

            {selectedDayPosts.length === 0 ? (
              <div className="py-12 border border-dashed border-slate-150 dark:border-slate-850 rounded-xl text-center text-slate-400">
                <span className="block text-xs mb-1 font-medium">Clear Scheduled slot</span>
                <p className="text-[9.5px] text-slate-450 px-6">Click plus button to add an automated post draft for this day.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {selectedDayPosts.map((post) => (
                  <div key={post.id} className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-150 dark:border-slate-850 rounded-xl relative group">
                    <button 
                      onClick={() => onDeletePost(post.id)}
                      title="Remove Scheduled Post"
                      className="absolute top-2 right-2 p-1 rounded hover:bg-rose-50 text-slate-400 hover:text-rose-600 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer duration-200"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                    
                    <p className="text-xs text-slate-800 dark:text-slate-200 leading-normal line-clamp-3 mb-3 font-sans">
                      {post.content}
                    </p>

                    <div className="flex items-center justify-between text-[9px] pt-2 border-t border-slate-100 dark:border-slate-900/60 font-semibold font-mono">
                      <div className="flex items-center space-x-1.5">
                        {post.platforms.map((plat) => (
                          <span key={plat} className="p-0.5 bg-white dark:bg-slate-900 rounded border border-slate-150 text-slate-500">
                            {plat === 'twitter' && <Twitter className="w-2.5 h-2.5 text-sky-400" />}
                            {plat === 'linkedin' && <Linkedin className="w-2.5 h-2.5 text-blue-500" />}
                            {plat === 'instagram' && <Instagram className="w-2.5 h-2.5 text-pink-500" />}
                          </span>
                        ))}
                      </div>

                      {post.scheduledTime && (
                        <span className="text-slate-500 flex items-center space-x-1">
                          <Clock className="w-3 h-3 text-slate-400" />
                          <span>{new Date(post.scheduledTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="p-3 bg-violet-50/50 dark:bg-violet-950/20 border border-violet-100 dark:border-violet-900/40 rounded-xl mt-6">
            <h5 className="text-[10px] font-bold text-violet-700 dark:text-violet-400 uppercase tracking-wide mb-1 flex items-center">
              <span>💡 Co-pilot tip</span>
            </h5>
            <p className="text-[9.5px] text-slate-500 dark:text-slate-450 leading-relaxed">
              Posts scheduled around 11:30 AM local time have seen <span className="font-bold text-emerald-600">32% higher</span> initial click-through rates.
            </p>
          </div>
        </div>
        
      </div>

    </div>
  );
}
