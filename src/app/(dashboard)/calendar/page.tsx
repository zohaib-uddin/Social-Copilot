import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { formatInTimeZone, fromZonedTime } from 'date-fns-tz';
import { 
  Calendar as CalendarIcon, 
  ChevronLeft, 
  ChevronRight, 
  Plus, 
  Twitter, 
  Linkedin, 
  Instagram, 
  Facebook,
  Clock, 
  Trash2, 
  FileText, 
  X, 
  Sparkles,
  LayoutGrid,
  CheckCircle,
  Eye,
  Settings,
  Flame,
  AlertTriangle,
  AlertCircle,
  Move,
  Check
} from 'lucide-react';
import { Post, DashboardTab } from '../../../types';
import CalendarGrid from '../../../components/calendar/calendar-grid';
import { toast } from 'sonner';
import DateRangePicker from '../../../components/shared/date-range-picker';
import { FacebookIcon, TiktokIcon, YouTubeIcon, InstagramIcon, LinkedInIcon } from '../../../components/posts/post-detail-modal';

interface CalendarPageProps {
  posts?: Post[];
  onTabChange?: (tab: DashboardTab) => void;
  onCreatePostWithDate?: (dateStr: string) => void;
  onDeletePost?: (id: string) => void;
  onUpdatePost?: (id: string, updatedData: Partial<Post>) => void;
  startDate?: string;
  endDate?: string;
  onDateRangeChange?: (start: string, end: string) => void;
}

const DEFAULT_POSTS: Post[] = [
  {
    id: 'post-1',
    content: 'Bypassing scale bottlenecks requires structural engineering. Real delegation starts by taking your hands off the steering wheel. Build workflows, not manuals.',
    platforms: ['linkedin', 'twitter'],
    status: 'scheduled',
    scheduledTime: '2026-05-29T14:30:00',
    mediaUrl: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&q=80&w=400&h=250'
  },
  {
    id: 'post-2',
    content: '90% of scaling is choosing what NOT to do. Maintain context and focus. Simplify your stack until it screams.',
    platforms: ['twitter'],
    status: 'scheduled',
    scheduledTime: '2026-05-30T11:00:00'
  },
  {
    id: 'post-3',
    content: 'Unveiling the complete SaaS social editorial dashboard prototype! Real-time previews, AI auto-reply keyword agents, and custom visual performance charts. Built with React and Tailwind CSS v4.',
    platforms: ['linkedin', 'instagram', 'twitter'],
    status: 'published',
    scheduledTime: '2026-05-29T09:00:00',
    mediaUrl: 'https://images.unsplash.com/photo-1551434678-e076c223a692?auto=format&fit=crop&q=80&w=400&h=250',
    engagement: { likes: 342, shares: 89, comments: 24, clicks: 112, impressions: 5840 }
  },
  {
    id: 'post-4',
    content: 'Automation is good, so long as you know exactly what to automate. Start small, track metrics, scale intelligently.',
    platforms: ['facebook', 'instagram'],
    status: 'draft',
    scheduledTime: '2026-05-28T16:00:00'
  }
];

interface PendingDrop {
  postId: string;
  targetDateStr: string;
  post: Post;
}

export default function CalendarPage({
  posts = DEFAULT_POSTS,
  onTabChange,
  onCreatePostWithDate,
  onDeletePost,
  onUpdatePost,
  startDate,
  endDate,
  onDateRangeChange
}: CalendarPageProps) {
  // Live ticking clock in Pakistan Standard Time (PKT)
  const [pktTime, setPktTime] = useState('');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const formatted = formatInTimeZone(now, 'Asia/Karachi', "iii, MMMM d, yyyy | hh:mm:ss a 'PKT'");
      setPktTime(formatted);
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Synchronized PKT current date fields
  const todayPKT = useMemo(() => {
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

  // Navigation states
  const [currentYear, setCurrentYear] = useState(todayPKT.year);
  const [currentMonth, setCurrentMonth] = useState(todayPKT.month);
  const [selectedDay, setSelectedDay] = useState<number | null>(todayPKT.day);
  const [selectedMonth, setSelectedMonth] = useState<number | null>(todayPKT.month);
  const [selectedYear, setSelectedYear] = useState<number | null>(todayPKT.year);
  const [viewMode, setViewMode] = useState<'month' | 'week' | 'day'>('month');

  const handleSelectDay = (day: number) => {
    setSelectedDay(day);
    setSelectedMonth(currentMonth);
    setSelectedYear(currentYear);
  };

  // Edit/View Drawer slider state
  const [inspectedPost, setInspectedPost] = useState<Post | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState('');
  const [editPlatforms, setEditPlatforms] = useState<string[]>([]);
  const [editScheduledTime, setEditScheduledTime] = useState('');

  // Drag and drop drop confirmation dialog state
  const [pendingDrop, setPendingDrop] = useState<PendingDrop | null>(null);
  const [timeInput, setTimeInput] = useState('12:00');

  // Sync edit states when inspectedPost changes
  useEffect(() => {
    if (inspectedPost) {
      setEditContent(inspectedPost.content || '');
      setEditPlatforms(inspectedPost.platforms || []);
      
      if (inspectedPost.scheduledTime) {
        // Format UTC string directly to PKT 'yyyy-MM-ddTHH:mm' for datetime-local input safely
        const pktStr = formatInTimeZone(new Date(inspectedPost.scheduledTime), 'Asia/Karachi', "yyyy-MM-dd'T'HH:mm");
        setEditScheduledTime(pktStr);
      } else {
        setEditScheduledTime('');
      }
      setIsEditing(false); // default to viewing metrics
    }
  }, [inspectedPost]);

  // Fallback for missing range handlers
  const hasRangeProps = !!(startDate && endDate && onDateRangeChange);
  const [localStartDate, setLocalStartDate] = useState(() => {
    const d = new Date();
    try {
      const yearStr = formatInTimeZone(d, 'Asia/Karachi', 'yyyy');
      const monthStr = formatInTimeZone(d, 'Asia/Karachi', 'MM');
      return `${yearStr}-${monthStr}-01`;
    } catch (e) {
      return '2026-06-01';
    }
  });
  const [localEndDate, setLocalEndDate] = useState(() => {
    const d = new Date();
    try {
      const yearStr = formatInTimeZone(d, 'Asia/Karachi', 'yyyy');
      const month = Number(formatInTimeZone(d, 'Asia/Karachi', 'M'));
      const year = Number(yearStr);
      const lastDay = new Date(year, month, 0).getDate();
      const monthStr = String(month).padStart(2, '0');
      return `${yearStr}-${monthStr}-${String(lastDay).padStart(2, '0')}`;
    } catch (e) {
      return '2026-06-30';
    }
  });

  const activeStart = hasRangeProps ? startDate : localStartDate;
  const activeEnd = hasRangeProps ? endDate : localEndDate;

  const handleDateRangeLocalChange = (start: string, end: string) => {
    if (hasRangeProps && onDateRangeChange) {
      onDateRangeChange(start, end);
    } else {
      setLocalStartDate(start);
      setLocalEndDate(end);
    }
  };

  const getPktDateString = (dateVal: string | Date): string => {
    try {
      const d = typeof dateVal === 'string' ? new Date(dateVal) : dateVal;
      return formatInTimeZone(d, 'Asia/Karachi', 'yyyy-MM-dd');
    } catch {
      return typeof dateVal === 'string' ? dateVal.split('T')[0] : '';
    }
  };

  // Memoize filtered posts list
  const displayPosts = useMemo(() => {
    if (!activeStart || !activeEnd) return posts;
    return posts.filter((p) => {
      if (!p.scheduledTime) return true;
      const localDateStr = getPktDateString(p.scheduledTime);
      return localDateStr >= activeStart && localDateStr <= activeEnd;
    });
  }, [posts, activeStart, activeEnd]);

  // Get week days for week view
  const getWeekDays = (year: number, month: number, day: number) => {
    const date = new Date(year, month, day);
    const dayOfWeek = date.getDay(); // 0 is Sunday, 1 is Monday ...
    const startOfWeek = new Date(date);
    startOfWeek.setDate(date.getDate() - dayOfWeek);
    
    const days = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(startOfWeek);
      d.setDate(startOfWeek.getDate() + i);
      days.push(d);
    }
    return days;
  };

  // Synchronization helper for Asia/Karachi date & time mapping
  const getPktDateTime = (dateVal: Date | string) => {
    const dObj = typeof dateVal === 'string' ? new Date(dateVal) : dateVal;
    return {
      year: Number(formatInTimeZone(dObj, 'Asia/Karachi', 'yyyy')),
      month: Number(formatInTimeZone(dObj, 'Asia/Karachi', 'M')) - 1, // 0-indexed
      day: Number(formatInTimeZone(dObj, 'Asia/Karachi', 'd')),
      hour: Number(formatInTimeZone(dObj, 'Asia/Karachi', 'H')),
    };
  };

  const activeDay = useMemo(() => {
    if (selectedDay !== null && selectedMonth === currentMonth && selectedYear === currentYear) {
      return selectedDay;
    }
    if (currentMonth === todayPKT.month && currentYear === todayPKT.year) {
      return todayPKT.day;
    }
    return 1;
  }, [selectedDay, selectedMonth, selectedYear, currentMonth, currentYear, todayPKT]);

  // Automatically sync active dates based on viewMode and selected navigation date
  useEffect(() => {
    let startStr = '';
    let endStr = '';

    const formatYmd = (d: Date) => {
      return formatInTimeZone(d, 'Asia/Karachi', 'yyyy-MM-dd');
    };

    if (viewMode === 'month') {
      const startOfm = new Date(currentYear, currentMonth, 1);
      const endOfm = new Date(currentYear, currentMonth + 1, 0);
      startStr = formatYmd(startOfm);
      endStr = formatYmd(endOfm);
    } else if (viewMode === 'week') {
      const days = getWeekDays(currentYear, currentMonth, activeDay);
      if (days.length === 7) {
        startStr = formatYmd(days[0]);
        endStr = formatYmd(days[6]);
      } else {
        const startOfm = new Date(currentYear, currentMonth, 1);
        const endOfm = new Date(currentYear, currentMonth + 1, 0);
        startStr = formatYmd(startOfm);
        endStr = formatYmd(endOfm);
      }
    } else if (viewMode === 'day') {
      const d = new Date(currentYear, currentMonth, activeDay);
      startStr = formatYmd(d);
      endStr = formatYmd(d);
    }

    if (startStr && endStr && (startStr !== activeStart || endStr !== activeEnd)) {
      handleDateRangeLocalChange(startStr, endStr);
    }
  }, [viewMode, currentYear, currentMonth, activeDay]);

  // Memoize posts list for the selected day in calendar sidebar list
  const selectedDayPosts = useMemo(() => {
    const targetDay = selectedDay !== null ? selectedDay : activeDay;
    const targetMonth = selectedMonth !== null ? selectedMonth : currentMonth;
    const targetYear = selectedYear !== null ? selectedYear : currentYear;

    return posts.filter((p) => {
      if (!p.scheduledTime) return false;
      const pDate = getPktDateTime(p.scheduledTime);
      return (
        pDate.year === targetYear &&
        pDate.month === targetMonth &&
        pDate.day === targetDay
      );
    });
  }, [posts, selectedDay, selectedMonth, selectedYear, currentMonth, currentYear, activeDay]);

  const weekDays = useMemo(() => {
    return getWeekDays(currentYear, currentMonth, activeDay);
  }, [currentYear, currentMonth, activeDay]);

  const HOURLY_SLOTS = Array.from({ length: 24 }, (_, i) => i); // 24 Hours

  const getDisplayHour = (hour: number) => {
    if (hour === 0) return '12 AM';
    if (hour === 12) return '12 PM';
    if (hour > 12) return `${hour - 12} PM`;
    return `${hour} AM`;
  };

  const handleCreatePostWithDateAndHour = (datePart: string, hour?: number) => {
    try {
      const now = new Date();
      const currentPktDateStr = formatInTimeZone(now, 'Asia/Karachi', 'yyyy-MM-dd');
      const currentPktHour = Number(formatInTimeZone(now, 'Asia/Karachi', 'H'));

      // If clicked date is in the past: reject
      if (datePart < currentPktDateStr) {
        toast.error("Cannot schedule or draft messages in the past.");
        return;
      }

      // If clicked date is today but the clicked hour is in the past: reject
      if (datePart === currentPktDateStr && hour !== undefined && hour <= currentPktHour) {
        toast.error("Cannot schedule or draft messages in the past.");
        return;
      }

      const timePart = hour !== undefined ? `${String(hour).padStart(2, '0')}:00` : '10:00';
      sessionStorage.setItem('social-copilot-compose-init', JSON.stringify({
        date: datePart,
        time: timePart,
        isScheduled: true
      }));

      if (onCreatePostWithDate) {
        onCreatePostWithDate(datePart);
      }
    } catch (err) {
      console.error('Failed to validate calendar creation trigger:', err);
    }
  };

  const handleDragStart = (e: React.DragEvent, post: Post) => {
    const isProcessed = ['published', 'success'].includes((post.status || '').toLowerCase());
    
    if (isProcessed) {
      e.preventDefault();
      toast.error('Drag Rejected: Published posts cannot be rescheduled.');
      return;
    }
    e.dataTransfer.setData('text/plain', post.id);
  };

  const handleDrop = (e: React.DragEvent, dateStr: string) => {
    const postId = e.dataTransfer.getData('text/plain');
    if (!postId) return;

    const post = posts.find((p) => p.id === postId);
    if (!post) return;

    // Strict Status Validation - Published posts are immutable
    const isProcessed = ['published', 'success'].includes((post.status || '').toLowerCase());
    if (isProcessed) {
      toast.error('Drop Rejected: Published posts cannot be rescheduled.');
      return;
    }

    // Strict Date Validation using live system timestamp
    const targetDate = new Date(dateStr);
    const systemToday = new Date();

    const targetDateOnly = new Date(targetDate.getFullYear(), targetDate.getMonth(), targetDate.getDate());
    const systemTodayOnly = new Date(systemToday.getFullYear(), systemToday.getMonth(), systemToday.getDate());

    if (targetDateOnly < systemTodayOnly) {
      toast.error('Date Validation Error: Drop rejected! You cannot reschedule a post to a past date.');
      return;
    }

    // Set pending drop trigger to show modal confirmation
    setPendingDrop({
      postId,
      targetDateStr: dateStr,
      post
    });

    if (post.scheduledTime) {
      const origDate = new Date(post.scheduledTime);
      const hStr = formatInTimeZone(origDate, 'Asia/Karachi', 'HH');
      const mStr = formatInTimeZone(origDate, 'Asia/Karachi', 'mm');
      setTimeInput(`${hStr}:${mStr}`);
    } else {
      setTimeInput('12:00');
    }
  };

  const handleConfirmOriginalTime = () => {
    if (!pendingDrop) return;
    const { postId, targetDateStr, post } = pendingDrop;

    let h = 12;
    let m = 0;
    if (post.scheduledTime) {
      const origDate = new Date(post.scheduledTime);
      const hStr = formatInTimeZone(origDate, 'Asia/Karachi', 'HH');
      const mStr = formatInTimeZone(origDate, 'Asia/Karachi', 'mm');
      h = Number(hStr);
      m = Number(mStr);
    }

    const timedString = `${targetDateStr}T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00`;
    const targetDateInPkt = fromZonedTime(timedString, 'Asia/Karachi');

    const systemToday = new Date();
    if (targetDateInPkt < systemToday) {
      toast.error("Error: Cannot reschedule to a past time today.");
      return;
    }

    const isoStr = targetDateInPkt.toISOString();

    if (onUpdatePost) {
      onUpdatePost(postId, { scheduledTime: isoStr });
      toast.success('Campaign rescheduled successfully containing original local time!');
    }
    setPendingDrop(null);
  };

  const handleConfirmCustomTime = () => {
    if (!pendingDrop) return;
    const { postId, targetDateStr } = pendingDrop;

    const [hours, minutes] = timeInput.split(':').map(Number);
    const timedString = `${targetDateStr}T${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:00`;
    const targetDateInPkt = fromZonedTime(timedString, 'Asia/Karachi');

    const systemToday = new Date();
    if (targetDateInPkt < systemToday) {
      toast.error("Error: Cannot reschedule to a past time today.");
      return;
    }

    const isoStr = targetDateInPkt.toISOString();
    if (onUpdatePost) {
      onUpdatePost(postId, { scheduledTime: isoStr });
      toast.success(`Rescheduled to new customized PKT time: ${timeInput}!`);
    }
    setPendingDrop(null);
  };

  const handleCancelDrop = () => {
    setPendingDrop(null);
    toast.info("Rescheduling cancelled.");
  };

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const syncDatesForYearMonth = (year: number, monthIndex: number) => {
    const lastDay = new Date(year, monthIndex + 1, 0);
    const startStr = `${year}-${String(monthIndex + 1).padStart(2, '0')}-01`;
    const endStr = `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(lastDay.getDate()).padStart(2, '0')}`;
    handleDateRangeLocalChange(startStr, endStr);
  };

  const handlePrevClick = () => {
    if (viewMode === 'month') {
      let targetMonth = currentMonth;
      let targetYear = currentYear;
      if (currentMonth === 0) {
        targetMonth = 11;
        targetYear = currentYear - 1;
      } else {
        targetMonth = currentMonth - 1;
      }
      setCurrentMonth(targetMonth);
      setCurrentYear(targetYear);
      setSelectedDay(null);
      setSelectedMonth(null);
      setSelectedYear(null);
      syncDatesForYearMonth(targetYear, targetMonth);
    } else if (viewMode === 'week') {
      const d = new Date(currentYear, currentMonth, activeDay);
      d.setDate(d.getDate() - 7);
      setCurrentYear(d.getFullYear());
      setCurrentMonth(d.getMonth());
      setSelectedDay(d.getDate());
      setSelectedMonth(d.getMonth());
      setSelectedYear(d.getFullYear());
    } else if (viewMode === 'day') {
      const d = new Date(currentYear, currentMonth, activeDay);
      d.setDate(d.getDate() - 1);
      setCurrentYear(d.getFullYear());
      setCurrentMonth(d.getMonth());
      setSelectedDay(d.getDate());
      setSelectedMonth(d.getMonth());
      setSelectedYear(d.getFullYear());
    }
  };

  const handleNextClick = () => {
    if (viewMode === 'month') {
      let targetMonth = currentMonth;
      let targetYear = currentYear;
      if (currentMonth === 11) {
        targetMonth = 0;
        targetYear = currentYear + 1;
      } else {
        targetMonth = currentMonth + 1;
      }
      setCurrentMonth(targetMonth);
      setCurrentYear(targetYear);
      setSelectedDay(null);
      setSelectedMonth(null);
      setSelectedYear(null);
      syncDatesForYearMonth(targetYear, targetMonth);
    } else if (viewMode === 'week') {
      const d = new Date(currentYear, currentMonth, activeDay);
      d.setDate(d.getDate() + 7);
      setCurrentYear(d.getFullYear());
      setCurrentMonth(d.getMonth());
      setSelectedDay(d.getDate());
      setSelectedMonth(d.getMonth());
      setSelectedYear(d.getFullYear());
    } else if (viewMode === 'day') {
      const d = new Date(currentYear, currentMonth, activeDay);
      d.setDate(d.getDate() + 1);
      setCurrentYear(d.getFullYear());
      setCurrentMonth(d.getMonth());
      setSelectedDay(d.getDate());
      setSelectedMonth(d.getMonth());
      setSelectedYear(d.getFullYear());
    }
  };

  const handleTodayClick = () => {
    setCurrentYear(todayPKT.year);
    setCurrentMonth(todayPKT.month);
    setSelectedDay(todayPKT.day);
    setSelectedMonth(todayPKT.month);
    setSelectedYear(todayPKT.year);
    syncDatesForYearMonth(todayPKT.year, todayPKT.month);
  };

  const handleToggleTab = (tab: DashboardTab) => {
    if (onTabChange) {
      onTabChange(tab);
    }
  };

  const dateRanges = useMemo(() => {
    const today = new Date();
    
    // Helper to format any date to YYYY-MM-DD in 'Asia/Karachi'
    const toYmd = (d: Date) => {
      try {
        return formatInTimeZone(d, 'Asia/Karachi', 'yyyy-MM-dd');
      } catch (err) {
        return d.toISOString().split('T')[0];
      }
    };
    
    const endStr = toYmd(today);
    
    const last7 = new Date();
    last7.setDate(today.getDate() - 7);
    const start7Str = toYmd(last7);
    
    const lastMonth = new Date();
    lastMonth.setDate(today.getDate() - 30);
    const startMonthStr = toYmd(lastMonth);
    
    return {
      today: endStr,
      last7Start: start7Str,
      lastMonthStart: startMonthStr,
      allTimeStart: '2026-01-01',
      allTimeEnd: '2026-12-31'
    };
  }, []);

  return (
    <div className="space-y-6 max-w-7xl mx-auto animate-fade-in text-slate-900 dark:text-slate-100 select-none pb-12" id="calendar-page-stage">
      
      {/* 1. Header Section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 pb-3 border-b border-slate-150/50 dark:border-white/5 font-sans">
        <div>
          <div className="flex items-center space-x-2.5">
            <h2 className="font-display font-black text-2xl sm:text-3xl text-slate-905 dark:text-white leading-tight animate-fade-in">
              Calendar Strategy
            </h2>
            <span className="bg-violet-100 dark:bg-violet-950/55 text-violet-700 dark:text-violet-300 text-[10px] font-black tracking-wider px-2 py-0.5 rounded-lg select-none">
              {displayPosts.length} Post{displayPosts.length !== 1 && 's'}
            </span>
          </div>
          <p className="text-[11px] sm:text-xs text-slate-500 dark:text-zinc-400 mt-1 flex flex-wrap items-center gap-2">
            <span>Map out timelines, drag scheduled assets, and orchestrate campaign releases in an editorial grid.</span>
            {pktTime && (
              <span className="inline-flex items-center space-x-1 px-1.5 py-0.5 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 font-mono text-[9px] font-bold">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                <span>Clock: {pktTime}</span>
              </span>
            )}
          </p>
        </div>

        {/* View toggles: Calendar vs All Posts */}
        <div className="flex items-center space-x-2 bg-slate-100/90 dark:bg-[#111114] border border-slate-205 dark:border-white/5 p-1 rounded-2xl select-none">
          <button
            onClick={() => handleToggleTab('calendar')}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-white dark:bg-zinc-800 text-slate-900 dark:text-white shadow-xs border border-slate-200/40 dark:border-white/5 cursor-pointer"
          >
            Calendar
          </button>
          <button
            onClick={() => handleToggleTab('posts')}
            id="calendar-all-posts-tab-switch"
            className="px-4 py-2 rounded-xl text-xs font-bold text-slate-520 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white cursor-pointer transition"
          >
            All Posts
          </button>
        </div>
      </div>

      {/* Quick Filters shortcut row */}
      <div className="flex items-center gap-1.5 border-b border-slate-100 dark:border-white/5 pb-2">
        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mr-1">Quick Filters:</span>
        <button
          onClick={() => handleDateRangeLocalChange(dateRanges.last7Start, dateRanges.today)}
          className={`px-3 py-1 bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800 border rounded-xl text-[10.5px] font-semibold transition cursor-pointer ${
            activeStart === dateRanges.last7Start && activeEnd === dateRanges.today
              ? 'border-violet-500 text-violet-605 font-bold ring-1 ring-violet-500/20'
              : 'border-slate-200 dark:border-white/5 text-slate-650 dark:text-zinc-300'
          }`}
        >
          Last 7 Days
        </button>
        <button
          onClick={() => handleDateRangeLocalChange(dateRanges.lastMonthStart, dateRanges.today)}
          className={`px-3 py-1 bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800 border rounded-xl text-[10.5px] font-semibold transition cursor-pointer ${
            activeStart === dateRanges.lastMonthStart && activeEnd === dateRanges.today
              ? 'border-violet-500 text-violet-605 font-bold ring-1 ring-violet-500/20'
              : 'border-slate-200 dark:border-white/5 text-slate-650 dark:text-zinc-300'
          }`}
        >
          Last Month
        </button>
        <button
          onClick={() => handleDateRangeLocalChange(dateRanges.allTimeStart, dateRanges.allTimeEnd)}
          className={`px-3 py-1 bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800 border rounded-xl text-[10.5px] font-semibold transition cursor-pointer ${
            activeStart === dateRanges.allTimeStart && activeEnd === dateRanges.allTimeEnd
              ? 'border-violet-500 text-violet-605 font-bold ring-1 ring-violet-500/20'
              : 'border-slate-200 dark:border-white/5 text-slate-650 dark:text-zinc-300'
          }`}
        >
          All Time
        </button>
      </div>

      {/* 2. Range Navigation bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 bg-white/40 dark:bg-white/2 border border-slate-200/45 dark:border-white/5 rounded-2xl animate-fade-in">
        <div className="flex items-center space-x-2.5">
          {/* Previous / Next months */}
          <div className="flex items-center border border-slate-200 dark:border-white/10 rounded-xl overflow-hidden shadow-2xs bg-white dark:bg-zinc-900">
            <button 
              onClick={handlePrevClick}
              className="p-2 hover:bg-slate-50 dark:hover:bg-zinc-850 text-slate-500 dark:text-zinc-400 border-r border-slate-200 dark:border-white/10 cursor-pointer transition"
              title="Navigate backward"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={handleTodayClick}
              className="px-3.5 py-2 text-xs font-bold font-sans text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-850 cursor-pointer border-r border-slate-200 dark:border-white/10 transition whitespace-nowrap"
            >
              {currentMonth === todayPKT.month && currentYear === todayPKT.year ? 'Today' : 'Go to Current'}
            </button>
            <button 
              onClick={handleNextClick}
              className="p-2 hover:bg-slate-50 dark:hover:bg-zinc-855 text-slate-550 dark:text-zinc-400 cursor-pointer transition"
              title="Navigate forward"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <span className="text-sm font-black text-slate-800 dark:text-white font-display uppercase tracking-wide">
            {viewMode === 'day' 
              ? `${selectedDay || 6} ${monthNames[currentMonth]} ${currentYear}`
              : `${monthNames[currentMonth]} ${currentYear}`
            }
          </span>
        </div>

        {/* View mode buttons: Month | Week | Day */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
          <DateRangePicker 
            startDate={activeStart} 
            endDate={activeEnd} 
            onChange={handleDateRangeLocalChange} 
          />
          
          <div className="flex items-center space-x-1 border border-slate-200 dark:border-white/10 p-1 rounded-xl bg-white/70 dark:bg-black/20 shrink-0">
            {(['month', 'week', 'day'] as const).map((mode) => (
              <button
                key={mode}
                onClick={() => setViewMode(mode)}
                id={`calendar-view-mode-${mode}`}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold leading-none capitalize transition-all cursor-pointer ${
                  viewMode === mode 
                    ? 'bg-violet-600 text-white shadow-xs' 
                    : 'text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 3. Main views split body */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 relative animate-fade-in">
        
        {/* Left main area - Grid and schedulers (8 Cols) */}
        <div className="lg:col-span-8 space-y-4">
          {displayPosts.length === 0 ? (
            <div className="bg-slate-50/50 dark:bg-zinc-950/20 border border-slate-200/50 dark:border-white/5 rounded-3xl p-12 text-center flex flex-col items-center justify-center space-y-4 shadow-sm animate-fade-in" id="calendar-empty-state-container">
              <div className="w-16 h-16 rounded-2xl bg-amber-500/5 border border-amber-500/20 flex items-center justify-center text-amber-500 mb-2">
                <CalendarIcon className="w-8 h-8" />
              </div>
              <h3 className="font-display font-bold text-lg text-slate-900 dark:text-white">No campaigns scheduled inside this date range</h3>
              <p className="text-xs text-slate-500 dark:text-zinc-400 max-w-sm">
                We scanned your calendar, but there are no queued posts between <span className="font-mono font-bold text-violet-650 dark:text-violet-400">{activeStart}</span> and <span className="font-mono font-bold text-violet-650 dark:text-violet-400">{activeEnd}</span>. Adjust your dates or schedule a new creation!
              </p>
              <div className="flex items-center space-x-3.5 pt-2">
                <button
                  onClick={() => handleDateRangeLocalChange('2026-05-01', '2026-06-15')}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-250 dark:bg-white/5 dark:hover:bg-white/10 text-slate-800 dark:text-zinc-200 rounded-xl text-xs font-bold cursor-pointer transition border border-slate-200/50 dark:border-white/5"
                  type="button"
                >
                  Reset Filter View
                </button>
                <button
                  onClick={() => {
                    const now = new Date();
                    const currentPktDateStr = formatInTimeZone(now, 'Asia/Karachi', 'yyyy-MM-dd');
                    handleCreatePostWithDateAndHour(currentPktDateStr);
                  }}
                  className="px-4 py-2 bg-violet-600 text-white hover:bg-violet-750 rounded-xl text-xs font-black cursor-pointer transition shadow-lg shadow-violet-500/15"
                  type="button"
                >
                  + Write Post Draft
                </button>
              </div>
            </div>
          ) : (
            <AnimatePresence mode="wait">
              
              {viewMode === 'month' && (
                <motion.div
                  key="month-view"
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -15 }}
                  transition={{ duration: 0.22 }}
                  className="bg-white/50 dark:bg-[#0c0c0e]/40 border border-slate-200/50 dark:border-white/5 p-6 rounded-3xl shadow-sm"
                >
                  <CalendarGrid
                    posts={displayPosts}
                    currentYear={currentYear}
                    currentMonth={currentMonth}
                    selectedDay={selectedMonth === currentMonth && selectedYear === currentYear ? selectedDay : null}
                    onSelectDay={handleSelectDay}
                    onSelectPost={setInspectedPost}
                    onCreatePost={(dateStr) => {
                      handleCreatePostWithDateAndHour(dateStr);
                    }}
                    activeStart={activeStart}
                    activeEnd={activeEnd}
                    onDragStart={handleDragStart}
                    onDrop={handleDrop}
                  />
                </motion.div>
              )}

              {viewMode === 'week' && (
                <motion.div
                  key="week-view"
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -15 }}
                  transition={{ duration: 0.22 }}
                  className="bg-white dark:bg-[#0a0a0c] border border-slate-200/60 dark:border-white/5 rounded-3xl p-5 overflow-x-auto min-w-full shadow-sm"
                >
                  <div className="min-w-[700px]">
                    {/* Days column titles mapping */}
                    <div className="grid grid-cols-8 gap-3 border-b border-slate-100 dark:border-white/5 pb-3">
                      <div className="text-right text-[10px] font-bold text-slate-400 capitalize pr-2">Hours</div>
                      {weekDays.map((dateObj, idx) => {
                        const dayStr = dateObj.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric' });
                        const monthStr = dateObj.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
                        const dDate = getPktDateTime(dateObj);
                        const isMainToday = dDate.day === todayPKT.day && dDate.month === todayPKT.month && dDate.year === todayPKT.year;
                        return (
                          <div key={idx} className={`text-center font-sans p-1 rounded-lg ${isMainToday ? 'bg-violet-500/10 border border-violet-500/20' : ''}`}>
                            <span className="block text-[11px] font-extrabold text-slate-800 dark:text-zinc-200">{dayStr}</span>
                            <span className="text-[9px] text-slate-400 uppercase font-bold tracking-wider font-mono">{monthStr}</span>
                          </div>
                        );
                      })}
                    </div>

                    {/* Hourly timelines */}
                    <div className="divide-y divide-slate-100 dark:divide-white/3 max-h-[500px] overflow-y-auto pr-1">
                      {HOURLY_SLOTS.map((hour) => {
                        const displayHour = getDisplayHour(hour);
                        return (
                          <div key={hour} className="grid grid-cols-8 gap-3 py-2.5 items-center">
                            <div className="text-right text-[10px] font-mono text-slate-400 font-bold pr-2">{displayHour}</div>
                            
                            {weekDays.map((dateObj, dayIdx) => {
                              // filter posts belonging to this exact hour & date using Asia/Karachi helper
                              const hourlyPosts = displayPosts.filter(p => {
                                if (!p.scheduledTime) return false;
                                const pDate = getPktDateTime(p.scheduledTime);
                                const dDate = getPktDateTime(dateObj);
                                return (
                                  pDate.year === dDate.year &&
                                  pDate.month === dDate.month &&
                                  pDate.day === dDate.day &&
                                  pDate.hour === hour
                                );
                              });

                              const targetDateStr = `${formatInTimeZone(dateObj, 'Asia/Karachi', 'yyyy-MM-dd')}T${String(hour).padStart(2, '0')}:00:00`;

                              return (
                                <div 
                                  key={dayIdx} 
                                  className="h-11 rounded-lg border flex flex-col justify-center p-1 relative border-slate-100 dark:border-white/2 bg-slate-50/30 hover:bg-violet-50/20 dark:hover:bg-violet-950/20 transition-all cursor-pointer min-w-0"
                                  onDragOver={(e) => e.preventDefault()}
                                  onDrop={(e) => handleDrop(e, targetDateStr)}
                                  onClick={(e) => {
                                    if (e.target === e.currentTarget) {
                                      const datePart = formatInTimeZone(dateObj, 'Asia/Karachi', 'yyyy-MM-dd');
                                      handleCreatePostWithDateAndHour(datePart, hour);
                                    }
                                  }}
                                >
                                  {hourlyPosts.map((hp) => (
                                    <motion.div
                                      key={hp.id}
                                      draggable
                                      onDragStart={(e) => handleDragStart(e, hp)}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setInspectedPost(hp);
                                      }}
                                      className="p-1 rounded bg-violet-600 hover:bg-violet-750 text-white text-[9px] font-semibold truncate leading-none flex items-center space-x-1 cursor-grab active:cursor-grabbing max-w-full shadow-2xs"
                                      title="Drag to reschedule in database."
                                    >
                                      <Move className="w-2.5 h-2.5 shrink-0 opacity-70" />
                                      <span className="truncate">{hp.content}</span>
                                    </motion.div>
                                  ))}
                                </div>
                              );
                            })}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </motion.div>
              )}

              {viewMode === 'day' && (
                <motion.div
                  key="day-view"
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -15 }}
                  transition={{ duration: 0.22 }}
                  className="bg-white dark:bg-[#0a0a0c] border border-slate-200/60 dark:border-white/5 rounded-3xl p-5 shadow-sm"
                >
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-white/5 mb-4">
                    <div>
                      <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest font-mono">Day Timeline Schedule</h4>
                      <p className="text-sm font-black font-display text-slate-800 dark:text-white mt-0.5">
                        {new Date(currentYear, currentMonth, activeDay).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
                      </p>
                    </div>
                    {activeDay === todayPKT.day && currentMonth === todayPKT.month && currentYear === todayPKT.year && (
                      <span className="text-[10px] font-bold text-amber-600 bg-amber-500/10 px-2 py-0.5 rounded-md">Live System Current Day</span>
                    )}
                  </div>

                  <div className="divide-y divide-slate-100 dark:divide-white/3 max-h-[480px] overflow-y-auto pr-1">
                    {HOURLY_SLOTS.map((hour) => {
                      const displayHour = getDisplayHour(hour);
                      const currentDayVal = activeDay;
                      
                      const hourlyDayPosts = displayPosts.filter(p => {
                        if (!p.scheduledTime) return false;
                        const pDate = getPktDateTime(p.scheduledTime);
                        return (
                          pDate.year === currentYear &&
                          pDate.month === currentMonth &&
                          pDate.day === currentDayVal &&
                          pDate.hour === hour
                        );
                      });

                      const targetDateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(currentDayVal).padStart(2, '0')}T${String(hour).padStart(2, '0')}:00:00`;

                      return (
                        <div key={hour} className="grid grid-cols-12 gap-4 py-3 items-start">
                          <div className="col-span-2 text-right text-[11px] font-mono font-black text-slate-400 pt-0.5">{displayHour}</div>
                          <div 
                            className="col-span-10 min-h-12 border border-dashed border-slate-205 dark:border-white/3 rounded-xl p-2 bg-slate-50/20 hover:border-violet-350 dark:hover:border-zinc-805 transition flex flex-col justify-center cursor-pointer"
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={(e) => handleDrop(e, targetDateStr)}
                            onClick={(e) => {
                              if (e.target === e.currentTarget) {
                                const datePart = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(currentDayVal).padStart(2, '0')}`;
                                handleCreatePostWithDateAndHour(datePart, hour);
                              }
                            }}
                          >
                            {hourlyDayPosts.length === 0 ? (
                              <button 
                                onClick={() => {
                                  const datePart = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(currentDayVal).padStart(2, '0')}`;
                                  handleCreatePostWithDateAndHour(datePart, hour);
                                }}
                                className="text-[10.5px] text-slate-400 font-medium hover:text-violet-605 text-left w-full h-full cursor-pointer outline-none"
                              >
                                + Click to map a scheduled post copy here
                              </button>
                            ) : (
                              hourlyDayPosts.map((hdp) => (
                                <motion.div
                                  key={hdp.id}
                                  draggable
                                  onDragStart={(e) => handleDragStart(e, hdp)}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setInspectedPost(hdp);
                                  }}
                                  className="p-3 border border-violet-100 dark:border-violet-900/40 bg-violet-50/40 dark:bg-violet-950/20 rounded-xl cursor-grab active:cursor-grabbing flex items-center justify-between group shadow-3xs"
                                >
                                  <div className="flex items-center space-x-3 min-w-0">
                                    <div className="flex -space-x-1 shrink-0">
                                      {hdp.platforms.map((plat) => (
                                        <span key={plat} className="w-5 h-5 rounded-md bg-white dark:bg-zinc-900 border border-slate-200 dark:border-white/5 flex items-center justify-center text-slate-500 scale-90 shadow-3xs">
                                          {plat === 'twitter' && <Twitter className="w-2.5 h-2.5 text-zinc-950 dark:text-white" />}
                                          {plat === 'linkedin' && <LinkedInIcon className="w-2.5 h-2.5 text-blue-600" />}
                                          {plat === 'instagram' && <InstagramIcon className="w-2.5 h-2.5 text-pink-500" />}
                                          {plat === 'facebook' && <FacebookIcon className="w-2.5 h-2.5 text-blue-500" />}
                                          {plat === 'tiktok' && <TiktokIcon className="w-2.5 h-2.5 text-black dark:text-white" />}
                                          {plat === 'youtube' && <YouTubeIcon className="w-2.5 h-2.5 text-red-500" />}
                                        </span>
                                      ))}
                                    </div>
                                    <p className="text-xs text-slate-800 dark:text-zinc-200 truncate font-sans max-w-[250px] sm:max-w-xs">{hdp.content}</p>
                                  </div>

                                  <div className="flex items-center space-x-2 shrink-0">
                                    <span className="text-[10px] font-mono text-slate-400 font-semibold">{displayHour}</span>
                                    <span className="text-[9px] font-extrabold tracking-wide uppercase px-1.5 py-0.5 bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300 rounded leading-none shrink-0 border border-blue-200/50 shadow-3xs">
                                      {hdp.status}
                                    </span>
                                  </div>
                                </motion.div>
                              ))
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </motion.div>
              )}

            </AnimatePresence>
          )}
        </div>

        {/* Right side focus panel - Selected date posts and Quick summary widget (4 Cols) */}
        <div className="lg:col-span-4 space-y-4">
          
          {/* Selected Date Posts List Sidebar */}
          <div className="bg-white/50 dark:bg-[#0c0c0e]/30 border border-slate-200/45 dark:border-white/5 rounded-3xl p-5 shadow-xs" id="calendar-date-posts-panel animate-fade-in">
            <span className="text-[10px] font-black text-slate-400 dark:text-zinc-550 uppercase tracking-widest font-mono block mb-3">
              Campaigns for {selectedDay ? `${selectedDay} ${monthNames[selectedMonth ?? currentMonth]} ${selectedYear ?? currentYear}` : 'Selected Date'}
            </span>
            
            {selectedDay !== null ? (
              <div className="space-y-3">
                {selectedDayPosts.length === 0 ? (
                  <div className="text-center py-6 px-3 bg-slate-50/50 dark:bg-zinc-950/20 border border-dashed border-slate-200 dark:border-white/5 rounded-2xl">
                    <p className="text-xs text-slate-400 dark:text-zinc-500 font-sans">No posts scheduled or published on this date.</p>
                    <button
                      onClick={() => {
                        const formattedMonth = String((selectedMonth ?? currentMonth) + 1).padStart(2, '0');
                        const formattedDay = String(selectedDay).padStart(2, '0');
                        const dateStr = `${selectedYear ?? currentYear}-${formattedMonth}-${formattedDay}T12:00:00`;
                        if (onCreatePostWithDate) onCreatePostWithDate(dateStr);
                      }}
                      className="mt-3 py-1.5 px-3 bg-violet-100 text-violet-750 dark:bg-violet-950/40 dark:text-violet-300 text-[10px] font-black rounded-lg hover:bg-violet-200 transition"
                      type="button"
                    >
                      + Schedule Post
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
                    {selectedDayPosts.map((post) => (
                      <div
                        key={post.id}
                        onClick={() => setInspectedPost(post)}
                        className="p-3 bg-white dark:bg-[#111114] hover:bg-slate-50 dark:hover:bg-zinc-900 border border-slate-150 dark:border-white/5 rounded-2xl cursor-pointer transition active:scale-98 shadow-3xs flex flex-col gap-2 relative group"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex -space-x-1 shrink-0">
                            {post.platforms.map((plat) => (
                              <span key={plat} className="w-5 h-5 rounded-md bg-white dark:bg-zinc-900 border border-slate-150 dark:border-white/5 flex items-center justify-center text-slate-500 scale-90 shadow-3xs">
                                {plat === 'twitter' && <Twitter className="w-2.5 h-2.5 text-zinc-950 dark:text-white" />}
                                {plat === 'linkedin' && <LinkedInIcon className="w-2.5 h-2.5 text-blue-600" />}
                                {plat === 'instagram' && <InstagramIcon className="w-2.5 h-2.5 text-pink-500" />}
                                {plat === 'facebook' && <FacebookIcon className="w-2.5 h-2.5 text-blue-500" />}
                                {plat === 'tiktok' && <TiktokIcon className="w-2.5 h-2.5 text-black dark:text-white" />}
                                {plat === 'youtube' && <YouTubeIcon className="w-2.5 h-2.5 text-red-500" />}
                              </span>
                            ))}
                          </div>
                          
                          <span className={`text-[9px] font-extrabold uppercase tracking-wide px-2 py-0.5 rounded border leading-none shrink-0 ${
                            post.status === 'published' 
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-900' 
                              : post.status === 'scheduled' 
                                ? 'bg-blue-50 text-blue-700 border-blue-100 dark:bg-blue-950/40 dark:text-blue-300 dark:border-blue-900' 
                                : post.status === 'failed'
                                  ? 'bg-red-50 text-red-700 border-red-100 dark:bg-red-950/40 dark:text-red-300 dark:border-red-900'
                                  : 'bg-slate-50 text-slate-650 border-slate-150 dark:bg-zinc-900 dark:text-zinc-350 dark:border-zinc-805'
                          }`}>
                            {post.status}
                          </span>
                        </div>
                        
                        <p className="text-xs text-slate-700 dark:text-zinc-300 line-clamp-2 leading-relaxed font-sans">{post.content}</p>
                        
                        {post.scheduledTime && (
                          <div className="flex items-center space-x-1 text-[9px] text-slate-400 font-mono font-medium">
                            <Clock className="w-3 h-3 text-slate-400" />
                            <span>{new Date(post.scheduledTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs text-slate-400 dark:text-zinc-550 font-sans text-center py-4">Click any day on the calendar to view campaigns.</p>
            )}
          </div>

          {/* Scheduling Insights Card */}
          <div className="bg-white/40 dark:bg-[#0c0c0e]/30 border border-slate-200/45 dark:border-white/5 rounded-3xl p-5 shadow-xs" id="calendar-spotlight-focus-container">
            <span className="text-[10px] font-bold text-slate-400 dark:text-zinc-550 uppercase tracking-widest font-mono block mb-3">Scheduling Insights</span>
            
            <div className="p-4 rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white shadow-lg shadow-violet-500/15 relative overflow-hidden mb-4">
              <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 blur-xl rounded-full pointer-events-none" />
              <h5 className="font-display font-black text-sm flex items-center space-x-1.5 leading-none">
                <Flame className="w-4.5 h-4.5 text-amber-400 animate-bounce" />
                <span>Optimal Times Activated</span>
              </h5>
              <p className="text-[11px] opacity-90 mt-2 leading-relaxed">
                Your networks see the strongest focus traction between <span className="font-bold underline text-amber-300">11:30 AM</span> and <span className="font-bold underline text-amber-300">2:00 PM</span>. Try aligning queue slots.
              </p>
            </div>

            <div className="space-y-3.5">
              <div className="flex items-start space-x-3 p-3 bg-slate-50 dark:bg-zinc-900/50 rounded-2xl border border-slate-100 dark:border-white/3 animate-fade-in">
                <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-955/30 text-amber-600 shadow-2xs">
                  <CheckCircle className="w-4 h-4" />
                </div>
                <div>
                  <span className="block text-xs font-bold text-slate-800 dark:text-zinc-250 leading-none">Smart Dispatch Loop</span>
                  <p className="text-[10.5px] text-slate-400 leading-normal mt-1.5">
                    Our Copilot background worker routes posts automatically to circumvent platform API rate limits safely.
                  </p>
                </div>
              </div>

              <div className="flex items-start space-x-3 p-3 bg-slate-50 dark:bg-zinc-900/50 rounded-2xl border border-slate-100 dark:border-white/3 animate-fade-in">
                <div className="p-2 rounded-xl bg-violet-50 dark:bg-violet-955/30 text-violet-600 shadow-2xs">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <span className="block text-xs font-bold text-slate-800 dark:text-zinc-250 leading-none">AI Prompt Integration</span>
                  <p className="text-[10.5px] text-slate-400 leading-normal mt-1.5">
                    Unschedule any block to fallback contents to offline local caches immediately without deletion.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* 4. Side Drawer Modal - Edited/Inspected Post details */}
      <AnimatePresence>
        {inspectedPost && (
          <>
            {/* Backdrop cover */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                if (!isEditing) setInspectedPost(null);
              }}
              className="fixed inset-0 bg-black/50 z-50 pointer-events-auto cursor-pointer"
            />
            {/* Drawer sheet container */}
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 26, stiffness: 215 }}
              className="fixed top-0 right-0 bottom-0 w-full max-w-md bg-white dark:bg-[#0c0c0e] border-l border-slate-200 dark:border-white/5 shadow-2xl z-50 p-6 flex flex-col justify-between overflow-y-auto"
            >
              <div>
                {/* Header Row */}
                <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-white/5 mb-5 select-none font-sans">
                  <div className="flex items-center space-x-2">
                    <span className="w-8 h-8 rounded-xl bg-violet-50 text-violet-605 dark:bg-violet-950 dark:text-violet-300 flex items-center justify-center">
                      <FileText className="w-4 h-4" />
                    </span>
                    <div>
                      <span className="block text-[10px] font-black uppercase tracking-wider text-slate-400">Post Editor</span>
                      <span className="block text-xs font-extrabold text-slate-905 dark:text-white mt-0.5">ID: {inspectedPost.id.replace('post_', '')}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => setInspectedPost(null)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-655 hover:bg-slate-50 dark:hover:bg-zinc-900 cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {!isEditing ? (
                  /* Standard Read-Only View Mode with toggle */
                  <div className="space-y-5 animate-fade-in font-sans">
                    {/* Platform targets */}
                    <div>
                      <span className="block text-[10px] font-black uppercase tracking-widest text-slate-400 font-mono mb-2">Publish Channels</span>
                      <div className="flex flex-wrap gap-1.5">
                        {inspectedPost.platforms.map((plat) => (
                          <span 
                            key={plat} 
                            className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-xl text-xs font-bold bg-slate-50 dark:bg-zinc-900 border cursor-default border-slate-200 dark:border-white/5 capitalize text-slate-650 dark:text-zinc-300"
                          >
                            {plat === 'twitter' && <Twitter className="w-3.5 h-3.5 text-zinc-950 dark:text-white shrink-0" />}
                            {plat === 'linkedin' && <LinkedInIcon className="w-3.5 h-3.5 text-blue-601 shrink-0" />}
                            {plat === 'instagram' && <InstagramIcon className="w-3.5 h-3.5 text-pink-500 shrink-0" />}
                            {plat === 'facebook' && <FacebookIcon className="w-3.5 h-3.5 text-blue-650 shrink-0" />}
                            {plat === 'tiktok' && <TiktokIcon className="w-3.5 h-3.5 text-zinc-950 dark:text-white shrink-0" />}
                            {plat === 'youtube' && <YouTubeIcon className="w-3.5 h-3.5 text-red-600 shrink-0" />}
                            <span>{plat}</span>
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Status Badge rows */}
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <span className="block text-[10px] font-black uppercase tracking-widest text-slate-400 font-mono">Process State</span>
                        <span className={`inline-block text-xs font-extrabold uppercase px-2.5 py-1 rounded-lg border shadow-3xs mt-1.5 ${
                          inspectedPost.status === 'published' 
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/20 dark:text-emerald-400 border-emerald-100 dark:border-emerald-900/60' 
                            : inspectedPost.status === 'scheduled' 
                              ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/20 dark:text-blue-400 border-blue-105 dark:border-blue-900/60' 
                              : inspectedPost.status === 'failed'
                                ? 'bg-red-50 text-red-700 dark:bg-red-955/20 dark:text-red-400 border-red-105 dark:border-red-900/65'
                                : 'bg-slate-50 text-slate-650 dark:bg-zinc-900/80 dark:text-zinc-350 border-slate-200 dark:border-white/5'
                        }`}>
                          {inspectedPost.status}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[10px] font-black uppercase tracking-widest text-slate-400 font-mono">Date Segment</span>
                        <span className="text-xs font-bold text-slate-700 dark:text-zinc-200 mt-1.5 block">
                          {inspectedPost.scheduledTime ? new Date(inspectedPost.scheduledTime).toLocaleString([], { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'As-Needed'}
                        </span>
                      </div>
                    </div>

                    {/* Inspecting Post Image or Video asset */}
                    {inspectedPost.mediaUrl && (
                      <div className="aspect-video w-full rounded-2xl overflow-hidden border border-slate-100 dark:border-white/5 shadow-3xs bg-black flex items-center justify-center">
                        {inspectedPost.mediaUrl.match(/\.(mp4|webm|mov|ogg|m4v)$/i) || inspectedPost.mediaUrl.includes('video') || ['video', 'reel', 'short', 'video_post'].includes((inspectedPost.postType || '').toLowerCase()) ? (
                          <video 
                            src={inspectedPost.mediaUrl} 
                            controls 
                            className="w-full h-full object-contain" 
                          />
                        ) : (
                          <img 
                            src={inspectedPost.mediaUrl} 
                            alt="Campaign attachment media preview" 
                            className="w-full h-full object-cover" 
                            referrerPolicy="no-referrer"
                          />
                        )}
                      </div>
                    )}

                    {/* Copy content description box */}
                    <div>
                      <span className="block text-[10px] font-black uppercase tracking-widest text-slate-400 font-mono mb-2">Caption Copywriting text</span>
                      <div className="p-4 bg-slate-50 dark:bg-[#111114] border border-slate-150 dark:border-white/5 rounded-2xl text-xs sm:text-[13px] text-slate-705 dark:text-zinc-250 leading-relaxed font-sans font-medium whitespace-pre-wrap">
                        {inspectedPost.content}
                      </div>
                    </div>

                    {/* Social analytics metrics (if published) */}
                    {inspectedPost.status === 'published' && inspectedPost.engagement && (
                      <div className="p-4 bg-emerald-500/5 border border-emerald-500/10 rounded-2xl">
                        <span className="text-[10px] uppercase font-black tracking-widest text-emerald-700 dark:text-emerald-400 font-mono block mb-3">Live Engagement metrics</span>
                        <div className="grid grid-cols-2 gap-3.5 text-center">
                          <div className="bg-white/50 dark:bg-black/30 p-2.5 rounded-xl border border-slate-100 dark:border-white/2 shadow-inner">
                            <span className="block text-[10px] text-slate-400 font-bold leading-none">Aggregate Clicks</span>
                            <span className="block text-sm font-black font-mono text-slate-801 dark:text-white mt-1">{inspectedPost.engagement.clicks.toLocaleString()}</span>
                          </div>
                          <div className="bg-white/50 dark:bg-black/30 p-2.5 rounded-xl border border-slate-100 dark:border-white/2 shadow-inner">
                            <span className="block text-[10px] text-slate-400 font-bold leading-none">Total Impressions</span>
                            <span className="block text-sm font-black font-mono text-slate-801 dark:text-white mt-1">{inspectedPost.engagement.impressions.toLocaleString()}</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  /* Form-based Interactive Edit Mode */
                  <div className="space-y-4 animate-fade-in font-sans">
                    {/* Caption content */}
                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 font-mono mb-1.5">Caption copywriting copy</label>
                      <textarea
                        value={editContent}
                        onChange={(e) => setEditContent(e.target.value)}
                        className="w-full p-4 text-xs bg-slate-50 dark:bg-[#111114] border border-slate-200 dark:border-white/10 rounded-2xl focus:ring-2 focus:ring-violet-500 font-sans min-h-[120px] outline-none"
                        placeholder="Campaign content details..."
                      />
                    </div>

                    {/* Publish Channels selector */}
                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 font-mono mb-2">Publish channels</label>
                      <div className="flex flex-wrap gap-2">
                        {['twitter', 'linkedin', 'instagram', 'facebook', 'tiktok', 'youtube'].map((channel) => {
                          const isSelected = editPlatforms.includes(channel);
                          return (
                            <button
                              key={channel}
                              type="button"
                              onClick={() => {
                                if (isSelected) {
                                  setEditPlatforms(editPlatforms.filter((p) => p !== channel));
                                } else {
                                  setEditPlatforms([...editPlatforms, channel]);
                                }
                              }}
                              className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition cursor-pointer select-none ${
                                isSelected 
                                  ? 'bg-violet-600 text-white border-violet-605 shadow-inner' 
                                  : 'bg-slate-50 dark:bg-zinc-900 border-slate-200 dark:border-white/5 text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-white'
                              }`}
                            >
                              {channel === 'twitter' && <Twitter className="w-3.5 h-3.5 shrink-0" />}
                              {channel === 'linkedin' && <LinkedInIcon className="w-3.5 h-3.5 shrink-0" />}
                              {channel === 'instagram' && <InstagramIcon className="w-3.5 h-3.5 shrink-0" />}
                              {channel === 'facebook' && <FacebookIcon className="w-3.5 h-3.5 shrink-0" />}
                              {channel === 'tiktok' && <TiktokIcon className="w-3.5 h-3.5 shrink-0" />}
                              {channel === 'youtube' && <YouTubeIcon className="w-3.5 h-3.5 shrink-0" />}
                              <span className="capitalize">{channel}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Date segment datetime-local input (Blocks past dates) */}
                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-widest text-slate-400 font-mono mb-1.5">Scheduled Date & Time (Local Timezone)</label>
                      <input
                        type="datetime-local"
                        value={editScheduledTime}
                        onChange={(e) => {
                          const selected = new Date(e.target.value);
                          const systemToday = new Date();
                          if (selected < systemToday) {
                            toast.error("Error: Cannot reschedule a post to a past date.");
                            return;
                          }
                          setEditScheduledTime(e.target.value);
                        }}
                        className="w-full p-3.5 text-xs bg-slate-50 dark:bg-[#111114] border border-slate-200 dark:border-white/10 rounded-2xl focus:ring-2 focus:ring-violet-500 font-mono font-bold outline-none"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Action operations buttons */}
              <div className="border-t border-slate-100 dark:border-white/5 pt-4 flex flex-col gap-2.5 select-none font-sans">
                {(() => {
                  const now = new Date();
                  const postTime = inspectedPost.scheduledTime ? new Date(inspectedPost.scheduledTime) : null;
                  const isPastPost = postTime ? postTime < now : false;
                  const isProcessed = ['published', 'failed'].includes(inspectedPost.status.toLowerCase());
                  const isEditable = !isProcessed && !isPastPost;

                  if (!isEditable) {
                    return (
                      <div className="p-4 bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 rounded-2xl text-xs flex flex-col gap-2 leading-relaxed">
                        <span className="font-extrabold flex items-center gap-1.5 text-amber-700 dark:text-amber-300 uppercase tracking-widest font-mono text-[9.5px]">
                          <AlertCircle className="w-4 h-4 shrink-0 text-amber-500" />
                          Campaign Immutable
                        </span>
                        <p className="text-[11px] leading-relaxed">
                          This post has already passed its scheduled timestamp or was processed; editorial copy edits and rescheduling actions are locked to preserve database integrity.
                        </p>
                        <button
                          onClick={() => setInspectedPost(null)}
                          className="mt-1 w-full py-2.5 bg-slate-50 hover:bg-slate-100 dark:bg-zinc-850 dark:hover:bg-zinc-800 text-slate-800 dark:text-zinc-200 text-xs font-black rounded-xl transition cursor-pointer"
                        >
                          Dismiss Detail View
                        </button>
                      </div>
                    );
                  }

                  return (
                    <div className="flex items-center gap-2 w-full">
                      {!isEditing ? (
                        <>
                          {/* Active Edit Mode toggle */}
                          {inspectedPost.status !== 'published' && (
                            <button
                              onClick={() => {
                                setEditContent(inspectedPost.content);
                                setEditPlatforms(inspectedPost.platforms);
                                setEditScheduledTime(inspectedPost.scheduledTime ? inspectedPost.scheduledTime.substring(0, 16) : '');
                                setIsEditing(true);
                              }}
                              className="flex-1 py-3 text-center bg-slate-100 hover:bg-slate-200 dark:bg-zinc-900 border border-slate-210 dark:border-white/5 text-slate-800 dark:text-zinc-200 text-xs font-bold rounded-xl flex items-center justify-center cursor-pointer transition"
                            >
                              <Settings className="w-4 h-4 mr-1.5" />
                              <span>Edit Campaign</span>
                            </button>
                          )}

                          <button
                            onClick={() => setInspectedPost(null)}
                            className="flex-1 py-3 text-center bg-slate-900 text-white hover:opacity-90 dark:bg-zinc-800 dark:text-white text-xs font-black rounded-xl flex items-center justify-center cursor-pointer transition shadow-sm"
                          >
                            <Eye className="w-4 h-4 mr-1.5" />
                            <span>Dismiss View</span>
                          </button>
                        </>
                      ) : (
                        <>
                          {/* Confirm Interactive Save */}
                          <button
                            onClick={() => {
                              if (!editContent.trim()) {
                                toast.error("Caption copy cannot be empty.");
                                return;
                              }
                              if (editPlatforms.length === 0) {
                                toast.error("Please choose at least one channel.");
                                return;
                              }
                              if (!editScheduledTime) {
                                toast.error("Please pick a scheduled scheduledTime.");
                                return;
                              }
                              if (onUpdatePost && inspectedPost) {
                                onUpdatePost(inspectedPost.id, {
                                  content: editContent,
                                  platforms: editPlatforms as any,
                                  scheduledTime: fromZonedTime(editScheduledTime, 'Asia/Karachi').toISOString(),
                                  status: 'scheduled'
                                });
                                toast.success("Post successfully updated and rescheduled inside database!");
                                setInspectedPost(null);
                              }
                            }}
                            className="flex-1 py-3 bg-violet-600 hover:bg-violet-750 text-white text-xs font-black rounded-xl flex items-center justify-center gap-1.5 cursor-pointer shadow-lg shadow-violet-500/15"
                          >
                            <Check className="w-4 h-4" />
                            <span>Save Changes</span>
                          </button>

                          <button
                            onClick={() => setIsEditing(false)}
                            className="px-4 py-3 bg-slate-100 hover:bg-slate-205 dark:bg-zinc-900 text-slate-700 dark:text-zinc-200 text-xs font-bold rounded-xl cursor-pointer transition"
                          >
                            Cancel
                          </button>
                        </>
                      )}
                    </div>
                  );
                })()}

                {(() => {
                  const now = new Date();
                  const postTime = inspectedPost.scheduledTime ? new Date(inspectedPost.scheduledTime) : null;
                  const isPastPost = postTime ? postTime < now : false;
                  const isProcessed = ['published', 'failed'].includes(inspectedPost.status.toLowerCase());
                  const isEditable = !isProcessed && !isPastPost;

                  return onDeletePost && isEditable && (
                    <button
                      onClick={() => {
                        onDeletePost(inspectedPost.id);
                        setInspectedPost(null);
                      }}
                      className="w-full py-3 bg-red-50 text-red-650 hover:bg-red-100 border border-red-200/50 dark:bg-red-955/15 dark:text-red-400 dark:hover:bg-red-950/20 text-xs font-bold rounded-xl flex items-center justify-center space-x-1.5 cursor-pointer transition"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>Delete Schedule</span>
                    </button>
                  );
                })()}
              </div>

            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Time Confirmation Modal for Drag & Drop drops */}
      <AnimatePresence>
        {pendingDrop && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.6 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black z-50 pointer-events-auto"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.15 }}
              className="fixed inset-0 m-auto w-11/12 max-w-sm h-fit bg-white dark:bg-[#0c0c0e] border border-slate-200 dark:border-white/10 rounded-3xl p-6 shadow-2xl z-50 flex flex-col gap-4 font-sans text-slate-800 dark:text-slate-100"
            >
              <div className="flex items-center space-x-2.5 pb-2.5 border-b border-slate-100 dark:border-white/5">
                <div className="w-9 h-9 rounded-xl bg-violet-100 text-violet-750 dark:bg-violet-950/40 dark:text-violet-300 flex items-center justify-center shrink-0">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-display font-black text-sm text-slate-905 dark:text-white">Rescheduling Confirmation</h4>
                  <p className="text-[10.5px] text-slate-400 mt-0.5">Please align target campaign timing details</p>
                </div>
              </div>

              <div className="text-xs text-slate-550 dark:text-zinc-350 leading-relaxed">
                You successfully dropped <span className="font-bold font-mono text-violet-650 dark:text-violet-400">"{pendingDrop.post.content.slice(0, 35)}..."</span> onto <span className="font-black text-slate-700 dark:text-white underline">{new Date(pendingDrop.targetDateStr).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}</span>.
              </div>

              {/* Keep or custom pick tools */}
              <div className="space-y-3.5 bg-slate-50 dark:bg-[#111114] border border-slate-150 dark:border-white/5 p-4 rounded-2xl shadow-3xs">
                <div>
                  <span className="block text-[9.5px] font-black uppercase tracking-widest text-slate-400 font-mono mb-1">Original Post Time</span>
                  <span className="text-xs font-mono font-bold text-slate-700 dark:text-white">
                    {pendingDrop.post.scheduledTime 
                      ? new Date(pendingDrop.post.scheduledTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) 
                      : 'None configured'
                    }
                  </span>
                </div>

                <div className="flex flex-col gap-1.5 pt-2 border-t border-slate-150/50 dark:border-white/5">
                  <label className="text-[9.5px] font-black uppercase tracking-widest text-slate-400 font-mono">Or change to custom time</label>
                  <input
                    type="time"
                    value={timeInput}
                    onChange={(e) => setTimeInput(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-205 dark:border-white/10 rounded-xl bg-white dark:bg-black/40 text-xs font-mono font-bold focus:outline-none focus:border-violet-600 outline-none"
                  />
                </div>
              </div>

              {/* Action row */}
              <div className="flex flex-col gap-2 pt-2 border-t border-slate-100 dark:border-white/5">
                <div className="flex gap-2">
                  <button
                    onClick={handleConfirmOriginalTime}
                    className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-900 border border-slate-205 dark:border-white/5 text-slate-700 dark:text-zinc-200 text-xs font-bold rounded-xl cursor-pointer transition select-none"
                  >
                    Keep Original Time
                  </button>
                  <button
                    onClick={handleConfirmCustomTime}
                    className="flex-1 py-2.5 bg-violet-600 hover:bg-violet-750 text-white text-xs font-black rounded-xl cursor-pointer transition shadow-md shadow-violet-500/15"
                  >
                    Apply New Time
                  </button>
                </div>
                
                <button
                  onClick={handleCancelDrop}
                  className="py-1.5 text-[11px] text-slate-400 hover:text-slate-700 dark:hover:text-white text-center cursor-pointer font-bold select-none"
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

    </div>
  );
}
