import React, { useState } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { TrendingUp, Twitter, Linkedin, Instagram, Youtube, RefreshCw } from 'lucide-react';

const lineData = [
  { day: '01 May', engagement: 420 },
  { day: '03 May', engagement: 580 },
  { day: '05 May', engagement: 510 },
  { day: '07 May', engagement: 740 },
  { day: '09 May', engagement: 690 },
  { day: '11 May', engagement: 910 },
  { day: '13 May', engagement: 1250 },
  { day: '15 May', engagement: 1100 },
  { day: '17 May', engagement: 1450 },
  { day: '19 May', engagement: 1320 },
  { day: '21 May', engagement: 1680 },
  { day: '23 May', engagement: 1550 },
  { day: '25 May', engagement: 1950 },
  { day: '27 May', engagement: 1820 },
  { day: '29 May', engagement: 2470 },
];

const platformDistribution = [
  { name: 'Twitter / X', value: 45, color: '#0f1419', icon: <Twitter className="w-3.5 h-3.5" /> },
  { name: 'LinkedIn', value: 25, color: '#0a66c2', icon: <Linkedin className="w-3.5 h-3.5" /> },
  { name: 'Instagram', value: 18, color: '#e1306c', icon: <Instagram className="w-3.5 h-3.5" /> },
  { name: 'YouTube', value: 12, color: '#ff0000', icon: <Youtube className="w-3.5 h-3.5" /> },
];

export default function AnalyticsChart() {
  const [selectedRange, setSelectedRange] = useState<'7d' | '30d'>('30d');
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setIsRefreshing(false);
    }, 850);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" id="dashboard-analytics-charts-grid">
      <div
        className="lg:col-span-2 glass-card p-6 rounded-2xl border border-slate-200/40 dark:border-white/10 shadow-sm flex flex-col justify-between"
        id="engagement-chart-container"
      >
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="font-display font-bold text-sm text-slate-900 dark:text-white flex items-center space-x-2">
              <TrendingUp className="w-4.5 h-4.5 text-violet-500 animate-pulse" />
              <span>Engagement Over Time</span>
            </h3>
            <p className="text-[11px] text-slate-505 dark:text-zinc-400 mt-0.5">
              Cumulative interactions accrued across active posts
            </p>
          </div>
          
          <div className="flex items-center space-x-2">
            <div className="flex items-center bg-slate-100 dark:bg-white/5 p-1 rounded-xl border border-slate-200/30 dark:border-white/5">
              <button
                onClick={() => setSelectedRange('7d')}
                className={`px-3 py-1 text-[10px] font-extrabold rounded-lg transition-all ${
                  selectedRange === '7d'
                    ? 'bg-white dark:bg-white/10 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-400 dark:text-zinc-505 hover:text-slate-705'
                }`}
              >
                7 Days
              </button>
              <button
                onClick={() => setSelectedRange('30d')}
                className={`px-3 py-1 text-[10px] font-extrabold rounded-lg transition-all ${
                  selectedRange === '30d'
                    ? 'bg-white dark:bg-white/10 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-400 dark:text-zinc-505 hover:text-slate-705'
                }`}
              >
                30 Days
              </button>
            </div>

            <button
              onClick={handleRefresh}
              className="p-2 text-slate-400 hover:text-slate-900 dark:hover:text-white bg-slate-50 dark:bg-white/5 hover:bg-slate-100 dark:hover:bg-white/10 rounded-xl border border-slate-200/30 dark:border-white/5 transition"
              title="Refresh Stats"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        <div className="h-64 sm:h-72 w-full mt-2 relative">
          <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0}>
            <AreaChart data={selectedRange === '7d' ? lineData.slice(-7) : lineData} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
              <defs>
                <linearGradient id="colorEngagement_root" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.25} />
                  <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.04)" className="dark:stroke-white/5 stroke-slate-200" />
              <XAxis dataKey="day" tick={{ fontSize: 9, fontWeight: 600, fill: '#888' }} axisLine={false} tickLine={false} dy={9} />
              <YAxis tick={{ fontSize: 9, fontWeight: 600, fill: '#888' }} axisLine={false} tickLine={false} dx={-4} />
              <Tooltip
                content={({ active, payload, label }) => {
                  if (active && payload && payload.length) {
                    return (
                      <div className="glass-modal border border-slate-200/40 dark:border-white/10 p-3 rounded-xl shadow-xl flex flex-col space-y-0.5 text-xs">
                        <span className="font-semibold text-slate-400 dark:text-zinc-505 font-sans text-[10px]">{label}</span>
                        <span className="font-extrabold text-slate-905 dark:text-white">🔥 {payload[0].value} Engagements</span>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Area type="monotone" dataKey="engagement" stroke="#8b5cf6" strokeWidth={2.5} fillOpacity={1} fill="url(#colorEngagement_root)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div
        className="glass-card p-6 rounded-2xl border border-slate-200/40 dark:border-white/10 shadow-sm flex flex-col justify-between"
        id="platform-breakdown-card"
      >
        <div>
          <h3 className="font-display font-bold text-sm text-slate-905 dark:text-white">Platform Breakdown</h3>
          <p className="text-[11px] text-slate-505 dark:text-zinc-400 mt-0.5">Content footprint distribution percentages</p>
        </div>

        <div className="space-y-4 my-6">
          {platformDistribution.map((platform, idx) => (
            <div key={idx} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center space-x-2 font-bold text-slate-705 dark:text-zinc-300">
                  <div className="p-1.5 bg-slate-100 dark:bg-white/5 border border-slate-200/40 dark:border-white/5 rounded-lg">
                    {platform.icon}
                  </div>
                  <span>{platform.name}</span>
                </div>
                <span className="font-mono text-[11px] font-extrabold text-slate-905 dark:text-white">{platform.value}%</span>
              </div>
              <div className="h-2 w-full bg-slate-100 dark:bg-white/5 rounded-full overflow-hidden border border-slate-150/40 dark:border-white/5">
                <div style={{ width: `${platform.value}%` }} className="h-full rounded-full bg-gradient-to-r from-violet-600 to-indigo-500" />
              </div>
            </div>
          ))}
        </div>

        <div className="pt-4 border-t border-slate-100/50 dark:border-white/5 flex items-center justify-between text-[11px] text-slate-505 dark:text-zinc-400">
          <span>Integrations Health</span>
          <span className="font-bold text-emerald-500 flex items-center space-x-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse mr-1" />
            All paths nominal
          </span>
        </div>
      </div>
    </div>
  );
}
