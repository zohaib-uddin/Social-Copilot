import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { RefreshCw, Calendar, Sparkles, ArrowUpRight, Loader2, Clock } from 'lucide-react';
import { formatInTimeZone } from 'date-fns-tz';
import StatsCards from '../../components/dashboard/stats-cards';
import AnalyticsChart from '../../components/dashboard/analytics-chart';
import RecentPostsTable from '../../components/dashboard/recent-posts-table';
import EmptyState from '../../components/dashboard/empty-state';
import { useSafeUser } from '../../lib/clerk-bridge';

interface AnalyticsDashboardPageProps {
  onTabChange?: (tab: any) => void;
}

export default function AnalyticsDashboardPage({ onTabChange }: AnalyticsDashboardPageProps) {
  const { user, isLoaded } = useSafeUser();
  const userId = user?.id || 'user_dev';

  const [dateRange, setDateRange] = useState('All Time');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  
  // Dashboard states
  const [posts, setPosts] = useState<any[]>([]);
  const [accountsCount, setAccountsCount] = useState(0);
  const [loading, setLoading] = useState(true);

  // Pakistan Standard Time Ticking Clock
  const [currentTimePKT, setCurrentTimePKT] = useState('');

  useEffect(() => {
    const updateTime = () => {
      try {
        const dateStr = formatInTimeZone(new Date(), 'Asia/Karachi', 'EEEE, MMMM d, yyyy • h:mm:ss a');
        setCurrentTimePKT(dateStr + ' PKT');
      } catch (err) {
        setCurrentTimePKT(new Date().toLocaleString());
      }
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Fetch all dashboard requirements
  const loadDashboardData = async () => {
    if (!isLoaded) return;
    try {
      setLoading(true);
      
      // Fetch posts (which we will filter on client-side)
      const postsRes = await fetch(`/api/dashboard/posts?userId=${userId}`);
      if (postsRes.ok) {
        const postsPayload = await postsRes.json();
        if (postsPayload.success) {
          setPosts(postsPayload.data);
        }
      }

      // Fetch accounts to see connected count
      const emailParam = user?.emailAddresses?.[0]?.emailAddress ? `&email=${encodeURIComponent(user.emailAddresses[0].emailAddress)}` : '';
      const nameParam = (user?.fullName || user?.firstName) ? `&name=${encodeURIComponent(user.fullName || user.firstName || '')}` : '';
      const accountsRes = await fetch(`/api/accounts?userId=${userId}${emailParam}${nameParam}`);
      if (accountsRes.ok) {
        const accountsPayload = await accountsRes.json();
        if (accountsPayload.success) {
          const connected = (accountsPayload.data || []).filter((a: any) => a.isConnected).length;
          setAccountsCount(connected);
        }
      }
    } catch (e) {
      console.error('[Dashboard Overview] Failed to fetch live analytics metrics:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isLoaded) {
      loadDashboardData();
    }
  }, [userId, isLoaded]);

  const handleSyncData = async () => {
    setIsSyncing(true);
    await loadDashboardData();
    setIsSyncing(false);
  };

  if (!isLoaded || loading) {
    return (
      <div className="min-h-[400px] flex items-center justify-center font-sans">
        <div className="flex flex-col items-center space-y-3.5">
          <Loader2 className="w-8 h-8 text-violet-600 animate-spin" />
          <span className="text-xs text-slate-500 font-bold tracking-wide animate-pulse">Synchronizing dashboard charts...</span>
        </div>
      </div>
    );
  }

  // Determine if dashboard is completely empty (new user signup state)
  const isDashboardEmpty = posts.length === 0;

  // Filter posts by start / end date range
  const filteredPostsByRange = posts.filter((p: any) => {
    const timestamp = p.publishedAt || p.scheduledAt || p.createdAt;
    if (!timestamp) return true;
    const pDate = new Date(timestamp);
    if (startDate) {
      const sDate = new Date(startDate);
      sDate.setHours(0, 0, 0, 0);
      if (pDate < sDate) return false;
    }
    if (endDate) {
      const eDate = new Date(endDate);
      eDate.setHours(23, 59, 59, 999);
      if (pDate > eDate) return false;
    }
    return true;
  });

  // Sort posts based on selected range:
  // Descending (newest first) for presets: 'All Time', 'Last 7 Days', 'Last Month'
  // Ascending (oldest first) for custom ranges
  const isPresetRange = ['All Time', 'Last 7 Days', 'Last Month'].includes(dateRange);
  const sortedPostsForTable = [...filteredPostsByRange].sort((a: any, b: any) => {
    const timeA = new Date(a.publishedAt || a.scheduledAt || a.createdAt || 0).getTime();
    const timeB = new Date(b.publishedAt || b.scheduledAt || b.createdAt || 0).getTime();
    return isPresetRange ? (timeB - timeA) : (timeA - timeB);
  });

  // Calculate stats counts completely based on active filtered posts!
  const computedStats = {
    total: filteredPostsByRange.length,
    published: filteredPostsByRange.filter((p: any) => p.status === 'published').length,
    scheduled: filteredPostsByRange.filter((p: any) => p.status === 'scheduled').length,
    failed: filteredPostsByRange.filter((p: any) => p.status === 'failed').length,
  };

  return (
    <div className="space-y-6 animate-fade-in text-slate-900 dark:text-slate-100 max-w-7xl mx-auto" id="dashboard-analytics-root-container">
      
      {/* 1. Header Section */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-2 border-b border-slate-150/50 dark:border-white/5 font-sans">
        <div>
          <div className="flex flex-col sm:flex-row sm:items-center sm:gap-4.5">
            <h2 className="font-display font-black text-2xl sm:text-3.5xl text-slate-900 dark:text-white leading-tight">
              Analytics Dashboard
            </h2>
            {/* Real-Time Live Pakistan Clock Badge */}
            {currentTimePKT && (
              <div className="inline-flex items-center space-x-1.5 px-3 py-1 bg-violet-500/10 dark:bg-violet-500/15 border border-violet-500/20 text-violet-650 dark:text-violet-400 rounded-full text-xs font-semibold select-none shadow-3xs mt-2 sm:mt-0">
                <Clock className="w-3.5 h-3.5 animate-pulse text-violet-500 shrink-0" />
                <span className="font-mono text-[11px] tracking-tight">{currentTimePKT}</span>
              </div>
            )}
          </div>
          <p className="text-[11px] sm:text-xs text-slate-500 dark:text-zinc-400 mt-1">
            Track your content performance, engagement metrics, and distribution across all social platforms
          </p>
        </div>

        {/* Date Selector Row */}
        <div className="flex items-center space-x-2.5 z-30">
          {/* Interactive Custom Date Range Selector popover */}
          <div className="relative">
            <button
              onClick={() => setShowDatePicker(!showDatePicker)}
              className="flex items-center space-x-2 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-white/10 px-3.5 py-2.5 rounded-xl text-xs font-bold text-slate-700 dark:text-zinc-200 hover:border-slate-300 dark:hover:border-white/20 transition shadow-xs cursor-pointer focus:outline-hidden"
            >
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              <span className="font-mono text-[11px] font-black">{dateRange}</span>
            </button>

            <AnimatePresence>
              {showDatePicker && (
                <>
                  <div 
                    className="fixed inset-0 z-40" 
                    onClick={() => setShowDatePicker(false)} 
                  />
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    transition={{ duration: 0.15 }}
                    className="absolute right-0 mt-2 w-72 p-4 bg-white dark:bg-[#111114] border border-slate-205 dark:border-white/10 rounded-2xl shadow-xl z-50 space-y-4 text-left"
                  >
                    <div className="text-[10px] font-black uppercase text-slate-400 tracking-wider">
                      Quick Presets
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        onClick={() => {
                          const now = new Date();
                          const past = new Date();
                          past.setDate(now.getDate() - 7);
                          setStartDate(past.toISOString().split('T')[0]);
                          setEndDate(now.toISOString().split('T')[0]);
                          setDateRange('Last 7 Days');
                          setShowDatePicker(false);
                        }}
                        className="px-2 py-1.5 bg-slate-50 hover:bg-slate-100 dark:bg-zinc-850 dark:hover:bg-zinc-800 rounded-lg text-[10px] font-bold text-slate-700 dark:text-zinc-300 transition cursor-pointer"
                      >
                        7 Days
                      </button>
                      <button
                        onClick={() => {
                          const now = new Date();
                          const past = new Date();
                          past.setDate(now.getDate() - 30);
                          setStartDate(past.toISOString().split('T')[0]);
                          setEndDate(now.toISOString().split('T')[0]);
                          setDateRange('Last Month');
                          setShowDatePicker(false);
                        }}
                        className="px-2 py-1.5 bg-slate-50 hover:bg-slate-100 dark:bg-zinc-850 dark:hover:bg-zinc-800 rounded-lg text-[10px] font-bold text-slate-700 dark:text-zinc-300 transition cursor-pointer"
                      >
                        30 Days
                      </button>
                      <button
                        onClick={() => {
                          setStartDate('');
                          setEndDate('');
                          setDateRange('All Time');
                          setShowDatePicker(false);
                        }}
                        className="px-2 py-1.5 bg-slate-50 hover:bg-slate-100 dark:bg-zinc-850 dark:hover:bg-zinc-800 rounded-lg text-[10px] font-bold text-slate-700 dark:text-zinc-350 transition cursor-pointer"
                      >
                        All Time
                      </button>
                    </div>

                    <div className="border-t border-slate-100 dark:border-white/5 pt-4 space-y-3">
                      <div className="text-[10px] font-black uppercase text-slate-400 tracking-wider">
                        Custom Date Range
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-[11px]">
                        <div className="space-y-1">
                          <label className="text-[9.5px] font-bold text-slate-400 block">Start Date</label>
                          <input
                            type="date"
                            value={startDate}
                            onChange={(e) => setStartDate(e.target.value)}
                            className="w-full bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-white/5 rounded-lg p-1.5 text-[10px] font-semibold text-slate-800 dark:text-zinc-200 outline-none"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[9.5px] font-bold text-slate-400 block">End Date</label>
                          <input
                            type="date"
                            value={endDate}
                            onChange={(e) => setEndDate(e.target.value)}
                            className="w-full bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-white/5 rounded-lg p-1.5 text-[10px] font-semibold text-slate-800 dark:text-zinc-200 outline-none"
                          />
                        </div>
                      </div>
                      
                      <button
                        onClick={() => {
                          if (startDate && endDate) {
                            const startFormatted = new Date(startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
                            const endFormatted = new Date(endDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
                            setDateRange(`${startFormatted} - ${endFormatted}`);
                          } else if (startDate) {
                            setDateRange(`Since ${new Date(startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`);
                          } else if (endDate) {
                            setDateRange(`Until ${new Date(endDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`);
                          } else {
                            setDateRange('All Time');
                          }
                          setShowDatePicker(false);
                        }}
                        className="w-full py-2 bg-gradient-to-r from-violet-600 to-indigo-600 text-white rounded-xl text-xs font-black shadow-md shadow-violet-500/10 hover:shadow-lg transition cursor-pointer"
                      >
                        Apply Date Range
                      </button>
                    </div>
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>

          {/* Sync Trigger button */}
          <button
            onClick={handleSyncData}
            id="analytics-sync-trigger-btn"
            className="p-2.5 rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/10 text-slate-500 dark:text-zinc-350 hover:text-slate-900 dark:hover:text-white transition cursor-pointer"
            title="Force Workspace Refetch"
          >
            <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {isDashboardEmpty ? (
        <EmptyState 
          title="No analytics generated yet"
          description="Start by connecting a social account and creating a campaign releases. Your content analytics will build in real-time."
          onConnectClick={() => onTabChange && onTabChange('accounts')}
          onCreateClick={() => onTabChange && onTabChange('compose')}
        />
      ) : (
        <>
          {/* 2. Stats Grid Section based completely on date range filter! */}
          <StatsCards 
            totalPostsCount={computedStats.total}
            publishedCount={computedStats.published}
            scheduledCount={computedStats.scheduled}
            failedCount={computedStats.failed}
          />

          {/* 3. Recharts Line Chart based completely on date range filter! */}
          <AnalyticsChart posts={filteredPostsByRange} />

          {/* 4. Recent Posts Table Tracker based completely on date range filter! */}
          <RecentPostsTable posts={sortedPostsForTable} onViewAll={() => onTabChange && onTabChange('posts')} />
        </>
      )}

      {/* 5. Advanced Metrics Premium Banner */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.25 }}
        whileHover={{ y: -1 }}
        className="rounded-2xl bg-gradient-to-r from-violet-605/10 to-indigo-550/10 dark:from-violet-600/10 dark:to-indigo-500/10 border border-violet-500/25 dark:border-violet-500/20 p-5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 font-sans relative overflow-hidden"
        id="advanced-metrics-premium-banner-container"
      >
        <div className="absolute top-0 right-0 w-64 h-64 bg-violet-600/10 dark:bg-violet-600/10 blur-[90px] rounded-full pointer-events-none" />

        <div className="relative z-10 flex items-start space-x-3.5">
          <div className="p-3 bg-violet-600 text-white rounded-xl shadow-lg shadow-violet-500/15 shrink-0 mt-0.5">
            <Sparkles className="w-4.5 h-4.5 animate-pulse" />
          </div>
          <div>
            <h4 className="font-display font-extrabold text-sm text-slate-900 dark:text-white flex items-center space-x-2">
              <span>Unlocking Infinite Campaign Metrics</span>
              <span className="bg-violet-600 text-white text-[9px] font-black tracking-wider uppercase px-2 py-0.5 rounded-full leading-none shadow">
                PREMIUM
              </span>
            </h4>
            <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-1 leading-relaxed">
              Activate competitor tracking, smart audience behavior analysis, optimal release recommendations, and unlimited webhook outputs.
            </p>
          </div>
        </div>

        <button 
          className="relative z-10 px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-750 text-white text-xs font-black shadow-lg shadow-violet-500/15 flex items-center justify-center space-x-1.5 transition shrink-0 cursor-pointer"
        >
          <span>Upgrade SaaS Workspace</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
      </motion.div>

    </div>
  );
}
