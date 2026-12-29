import React, { useState } from 'react';
import { RefreshCw, Calendar, Sparkles, SlidersHorizontal, ArrowUpRight } from 'lucide-react';
import StatsCards from '../../components/dashboard/stats-cards';
import AnalyticsChart from '../../components/dashboard/analytics-chart';
import RecentPostsTable from '../../components/dashboard/recent-posts-table';

export default function AnalyticsDashboardPage() {
  const [dateRange, setDateRange] = useState('May 1, 2026 - May 29, 2026');
  const [isSyncing, setIsSyncing] = useState(false);

  const handleSyncData = () => {
    setIsSyncing(true);
    setTimeout(() => {
      setIsSyncing(false);
    }, 750);
  };

  return (
    <div className="space-y-6 text-slate-900 dark:text-slate-100 max-w-7xl mx-auto" id="dashboard-analytics-root-container">
      
      {/* 1. Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-150/50 dark:border-white/5 font-sans">
        <div>
          <h2 className="font-display font-black text-2xl sm:text-3.5xl text-slate-900 dark:text-white leading-tight flex items-center space-x-2">
            <span>Analytics</span>
          </h2>
          <p className="text-[11px] sm:text-xs text-slate-500 dark:text-zinc-400 mt-1">
            Track your content performance, engagement metrics, and distribution across all social platforms
          </p>
        </div>

        {/* Date Selector Row */}
        <div className="flex items-center space-x-2.5">
          {/* Mock Date picker button */}
          <div className="flex items-center space-x-2 bg-white/20 dark:bg-white/5 border border-slate-200/50 dark:border-white/10 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-zinc-200 hover:border-slate-300 dark:hover:border-white/20 transition shadow-xs">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            <span className="font-mono text-[11px] font-extrabold">{dateRange}</span>
          </div>

          {/* Sync Trigger button */}
          <button
            onClick={handleSyncData}
            id="analytics-sync-trigger-btn"
            className="p-2.5 rounded-xl bg-white/20 dark:bg-white/5 border border-slate-200/50 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/10 text-slate-505 dark:text-zinc-350 hover:text-slate-905 dark:hover:text-white transition cursor-pointer"
            title="Force Workspace Refetch"
          >
            <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* 2. Stats Grid Section */}
      <StatsCards 
        totalPostsCount={10}
        publishedCount={8}
        scheduledCount={1}
        failedCount={1}
      />

      {/* 3. Recharts Line Chart & Platforms Breakdown Progressors */}
      <AnalyticsChart />

      {/* 4. Recent Posts Table Tracker */}
      <RecentPostsTable />

      {/* 5. Advanced Metrics Premium Banner */}
      <div
        className="rounded-2xl bg-gradient-to-r from-violet-605/10 to-indigo-505/10 dark:from-violet-600/10 dark:to-indigo-500/10 border border-violet-500/25 dark:border-violet-500/20 p-5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 font-sans relative overflow-hidden"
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
      </div>

    </div>
  );
}
