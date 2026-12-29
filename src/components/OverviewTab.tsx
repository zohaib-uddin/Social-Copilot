/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { 
  BarChart3, 
  TrendingUp, 
  Users, 
  MessageSquare, 
  Sparkles, 
  Share2, 
  Clock, 
  CheckCircle2, 
  AlertCircle,
  Twitter,
  Linkedin,
  Instagram,
  Facebook,
  ArrowUpRight,
  Plus
} from 'lucide-react';
import { Post, SocialAccount } from '../types';

interface OverviewTabProps {
  posts: Post[];
  accounts: SocialAccount[];
  onCreatePostClick: () => void;
  onNavigateTab: (tab: any) => void;
}

export default function OverviewTab({ posts, accounts, onCreatePostClick, onNavigateTab }: OverviewTabProps) {
  const [selectedTimeline, setSelectedTimeline] = useState<'7d' | '30d' | '90d'>('7d');

  // Stats cards computations
  const totalFollowers = accounts
    .filter(a => a.isConnected)
    .reduce((sum, current) => sum + current.followers, 0);

  const scheduledCount = posts.filter(p => p.status === 'scheduled').length;
  const publishedCount = posts.filter(p => p.status === 'published').length;

  const totalLikes = posts
    .filter(p => p.status === 'published')
    .reduce((sum, current) => sum + (current.engagement?.likes || 0), 0);

  const totalImpressions = posts
    .filter(p => p.status === 'published')
    .reduce((sum, current) => sum + (current.engagement?.impressions || 0), 0);

  // Simulated metrics tracking
  const statsOverview = [
    {
      title: 'Unified Audience',
      value: totalFollowers.toLocaleString(),
      change: '+12.4%',
      isPositive: true,
      icon: <Users className="w-5 h-5 text-violet-600 dark:text-violet-400" />,
      subtext: 'across connected accounts'
    },
    {
      title: 'Total Impressions',
      value: totalImpressions > 0 ? totalImpressions.toLocaleString() : '182,400',
      change: '+18.1%',
      isPositive: true,
      icon: <TrendingUp className="w-5 h-5 text-emerald-650 dark:text-emerald-400" />,
      subtext: 'past 30 days summary'
    },
    {
      title: 'Post Engagement',
      value: totalLikes > 0 ? totalLikes.toLocaleString() : '4,821',
      change: '+6.2%',
      isPositive: true,
      icon: <MessageSquare className="w-5 h-5 text-pink-600 dark:text-pink-400" />,
      subtext: 'likes, replies, shares'
    },
    {
      title: 'Scheduled Queue',
      value: scheduledCount.toString(),
      change: 'Active',
      isPositive: true,
      icon: <Clock className="w-5 h-5 text-amber-500" />,
      subtext: 'posts queued for release'
    }
  ];

  // Custom SVG line chart dataset representational state
  const chartData = {
    '7d': [
      { label: 'Mon', value: 1200 },
      { label: 'Tue', value: 1500 },
      { label: 'Wed', value: 1300 },
      { label: 'Thu', value: 1900 },
      { label: 'Fri', value: 2400 },
      { label: 'Sat', value: 2100 },
      { label: 'Sun', value: 2800 }
    ],
    '30d': [
      { label: 'W1', value: 4500 },
      { label: 'W2', value: 5800 },
      { label: 'W3', value: 5200 },
      { label: 'W4', value: 7200 }
    ],
    '90d': [
      { label: 'Mar', value: 15000 },
      { label: 'Apr', value: 18400 },
      { label: 'May', value: 24800 }
    ]
  };

  const activePoints = chartData[selectedTimeline];
  const maxChartValue = Math.max(...activePoints.map(p => p.value)) * 1.15;
  const percentY = (val: number) => 100 - (val / maxChartValue) * 80; // Margin padding top

  // Construct standard SVG path parameters from coordinates
  const svgWidth = 500;
  const svgHeight = 200;
  const pointsCount = activePoints.length;
  const getX = (index: number) => (index / (pointsCount - 1)) * (svgWidth - 40) + 20;
  
  const pathData = activePoints.map((p, i) => {
    const x = getX(i);
    const y = (percentY(p.value) / 100) * (svgHeight - 40) + 20;
    return `${i === 0 ? 'M' : 'L'} ${x} ${y}`;
  }).join(' ');

  const areaData = `${pathData} L ${getX(pointsCount - 1)} ${svgHeight - 10} L ${getX(0)} ${svgHeight - 10} Z`;

  return (
    <div className="space-y-6 animate-fade-in text-slate-900 dark:text-slate-100">
      
      {/* Top Banner Greeting */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 glass-card p-6 rounded-2xl border border-slate-200/50 dark:border-white/10 shadow-sm relative overflow-hidden">
        <div className="relative z-10 space-y-1">
          <h2 className="font-display font-bold text-xl md:text-2xl text-slate-900 dark:text-white">Workspace Pulse</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Welcome back! Excellent progress today. Your connected social reach is up <span className="text-emerald-500 font-bold font-mono">12.4%</span> this week. Let's compose something.
          </p>
        </div>
        <button 
          onClick={onCreatePostClick}
          id="overview-quick-compose-btn"
          className="relative z-10 px-4 py-2.5 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-700 hover:to-fuchsia-700 shadow-md shadow-violet-500/10 hover:shadow-violet-500/25 transition-all flex items-center justify-center space-x-1.5 self-start sm:self-center cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New Scheduled Post</span>
        </button>
        
        {/* Decorative background visual blob */}
        <div className="absolute -right-12 -bottom-12 w-32 h-32 bg-violet-500/5 rounded-full blur-2xl pointer-events-none" />
      </div>

      {/* Grid of stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statsOverview.map((stat, idx) => (
          <div 
            key={idx}
            className="p-5 rounded-2xl glass-card border border-slate-200/30 dark:border-white/5 shadow-sm flex flex-col justify-between"
          >
            <div className="flex items-center justify-between mb-3.5">
              <span className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">{stat.title}</span>
              <div className="p-2 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-800/80">
                {stat.icon}
              </div>
            </div>
            
            <div>
              <div className="flex items-baseline space-x-2">
                <span className="text-2xl font-display font-bold text-slate-900 dark:text-white">{stat.value}</span>
                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${stat.isPositive ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400' : 'bg-red-50 text-red-650'}`}>
                  {stat.change}
                </span>
              </div>
              <p className="text-[10px] text-slate-400 font-medium mt-1">{stat.subtext}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Middle Grid: Main graph (8 cols on lg) + Channel connections list (4 cols on lg) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Graph box */}
        <div className="lg:col-span-8 glass-card p-6 rounded-2xl border border-slate-200/40 dark:border-white/10 shadow-sm flex flex-col justify-between" id="overview-analytics-chart-container">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-display font-bold text-sm text-slate-900 dark:text-white flex items-center space-x-1.5">
                <BarChart3 className="w-4 h-4 text-violet-500" />
                <span>Consolidated Impressions Trend</span>
              </h3>
              <p className="text-[10px] text-slate-500">Impressions aggregated across active networks</p>
            </div>
            
            {/* Timeline switch selectors */}
            <div className="flex items-center p-0.5 bg-slate-100 dark:bg-slate-950 border border-slate-200/50 dark:border-slate-850 rounded-lg">
              {(['7d', '30d', '90d'] as const).map((cycle) => (
                <button
                  key={cycle}
                  onClick={() => setSelectedTimeline(cycle)}
                  className={`px-2.5 py-1 rounded text-[10px] font-bold uppercase transition-all cursor-pointer ${selectedTimeline === cycle ? 'bg-white dark:bg-slate-850 text-violet-600 dark:text-violet-400 shadow-xs' : 'text-slate-500 hover:text-slate-700'}`}
                >
                  {cycle}
                </button>
              ))}
            </div>
          </div>

          {/* Bespoke Interactive SVG Chart */}
          <div className="w-full relative py-2">
            <svg 
              viewBox={`0 0 ${svgWidth} ${svgHeight}`} 
              className="w-full h-44 overflow-visible"
              aria-label="Unified Social Performance Graph"
            >
              <defs>
                <linearGradient id="chartGlow" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.32" />
                  <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {/* Chart Grid Lines */}
              <line x1="20" y1="20" x2={svgWidth - 20} y2="20" stroke="rgba(148, 163, 184, 0.08)" strokeDasharray="3 3" />
              <line x1="20" y1="70" x2={svgWidth - 20} y2="70" stroke="rgba(148, 163, 184, 0.08)" strokeDasharray="3 3" />
              <line x1="20" y1="120" x2={svgWidth - 20} y2="120" stroke="rgba(148, 163, 184, 0.08)" strokeDasharray="3 3" />
              <line x1="20" y1="170" x2={svgWidth - 20} y2="170" stroke="rgba(148, 163, 184, 0.08)" />

              {/* Filled Area */}
              <path d={areaData} fill="url(#chartGlow)" className="transition-all duration-500" />

              {/* Draw Line */}
              <path 
                d={pathData} 
                fill="none" 
                stroke="#8b5cf6" 
                strokeWidth="2.5" 
                strokeLinecap="round" 
                strokeLinejoin="round"
                className="transition-all duration-500"
              />

              {/* Draw Data Points (interactive glow markers) */}
              {activePoints.map((point, index) => {
                const x = getX(index);
                const y = (percentY(point.value) / 100) * (svgHeight - 40) + 20;
                return (
                  <g key={index} className="group/dot cursor-pointer">
                    <circle 
                      cx={x} 
                      cy={y} 
                      r="6" 
                      fill="#8b5cf6" 
                      stroke="#ffffff" 
                      strokeWidth="2" 
                      className="drop-shadow-sm transition-all group-hover/dot:r-8" 
                    />
                    {/* Tooltip trigger mock container */}
                    <rect 
                      x={x - 25} 
                      y={y - 28} 
                      width="50" 
                      height="18" 
                      rx="4" 
                      fill="#0f172a" 
                      className="opacity-0 group-hover/dot:opacity-150 transition-opacity pointer-events-none duration-250" 
                    />
                    <text 
                      x={x} 
                      y={y - 16} 
                      fill="#ffffff" 
                      fontSize="9" 
                      fontWeight="bold"
                      textAnchor="middle" 
                      className="opacity-0 group-hover/dot:opacity-150 transition-opacity pointer-events-none font-mono"
                    >
                      {point.value}
                    </text>
                  </g>
                );
              })}
            </svg>

            {/* Custom SVG Labels */}
            <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 font-mono px-3.5 mt-2">
              {activePoints.map((pt, i) => (
                <span key={i}>{pt.label}</span>
              ))}
            </div>
          </div>
        </div>

        {/* Channels health box */}
        <div className="lg:col-span-4 glass-card p-6 rounded-2xl border border-slate-200/40 dark:border-white/10 shadow-sm flex flex-col justify-between" id="overview-connected-channels">
          <div>
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-display font-bold text-sm text-slate-900 dark:text-white">Active Integrations</h3>
              <button 
                onClick={() => onNavigateTab('accounts')}
                className="text-[10px] font-bold text-violet-600 dark:text-violet-400 hover:underline transition"
              >
                Manage
              </button>
            </div>
            
            <div className="space-y-3.5">
              {accounts.map((acc, index) => (
                <div key={index} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-900">
                  <div className="flex items-center space-x-3">
                    <div className="p-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-150 dark:border-slate-800/80">
                      {acc.platform === 'twitter' && <Twitter className="w-4 h-4 text-sky-500" />}
                      {acc.platform === 'linkedin' && <Linkedin className="w-4 h-4 text-blue-600" />}
                      {acc.platform === 'instagram' && <Instagram className="w-4 h-4 text-pink-600" />}
                      {acc.platform === 'facebook' && <Facebook className="w-4 h-4 text-sky-600" />}
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-900 dark:text-white">@{acc.username}</div>
                      <div className="text-[10px] text-slate-400 font-medium font-mono">{acc.followers.toLocaleString()} contacts</div>
                    </div>
                  </div>
                  
                  <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-bold ${acc.isConnected ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400' : 'bg-slate-100 text-slate-400'}`}>
                    <span className={`w-1 h-1 rounded-full mr-1.5 ${acc.isConnected ? 'bg-emerald-500' : 'bg-slate-405'}`} />
                    {acc.isConnected ? 'Linked' : 'Offline'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800/80 mt-4">
            <button 
              onClick={() => onNavigateTab('accounts')}
              className="w-full py-2.5 rounded-xl text-xs font-bold text-violet-600 dark:text-violet-400 bg-violet-50/50 dark:bg-violet-950/20 border border-violet-100/50 dark:border-violet-900/40 hover:bg-violet-50 transition flex items-center justify-center space-x-1 hover:border-violet-500/20 cursor-pointer"
            >
              <span>Integrate Channel</span>
            </button>
          </div>
        </div>

      </div>

      {/* Bottom Row: Recent/Queued posts visual list */}
      <div className="glass-card p-6 rounded-2xl border border-slate-200/40 dark:border-white/10 shadow-sm" id="overview-recent-posts-list">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="font-display font-bold text-sm text-slate-900 dark:text-white">Active Schedulers Queue</h3>
            <p className="text-[10px] text-slate-500">Upcoming automated publications on your strategy calendar</p>
          </div>
          <button 
            onClick={() => onNavigateTab('calendar')}
            className="text-xs font-bold text-violet-600 dark:text-violet-400 hover:underline transition"
          >
            Full Calendar View
          </button>
        </div>

        {posts.length === 0 ? (
          <div className="p-8 text-center text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
            <span className="block text-xs mb-1">Queue is empty</span>
            <button 
              onClick={onCreatePostClick}
              className="text-[10px] font-bold text-violet-600 dark:text-violet-450 hover:underline cursor-pointer"
            >
              Write your first post to schedule!
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {posts.slice(0, 4).map((post, index) => (
              <div key={index} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 first:pt-0 last:pb-0">
                <div className="space-y-1.5 flex-1 pr-4">
                  <p className="text-xs text-slate-800 dark:text-slate-200 font-sans line-clamp-1 leading-relaxed">
                    {post.content}
                  </p>
                  <div className="flex items-center flex-wrap gap-2 text-[10px]">
                    <span className="text-slate-450 font-medium font-mono">
                      {post.status === 'scheduled' && post.scheduledTime
                        ? `⏰ Releases: ${new Date(post.scheduledTime).toLocaleDateString()} @ ${new Date(post.scheduledTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}`
                        : '🔥 Instant Live release'
                      }
                    </span>
                    <span className="text-slate-300">•</span>
                    <div className="flex items-center space-x-1.5">
                      {post.platforms.map((plat) => (
                        <span key={plat} className="p-1 rounded bg-slate-100 dark:bg-slate-950 border border-slate-150 dark:border-slate-800/60 text-slate-500">
                          {plat === 'twitter' && <Twitter className="w-2.5 h-2.5 text-sky-400" />}
                          {plat === 'linkedin' && <Linkedin className="w-2.5 h-2.5 text-blue-500" />}
                          {plat === 'instagram' && <Instagram className="w-2.5 h-2.5 text-pink-500" />}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex items-center space-x-2.5 self-end sm:self-center">
                  <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${post.status === 'scheduled' ? 'bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400' : 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400'}`}>
                    {post.status}
                  </span>
                  
                  {post.mediaUrl && (
                    <img 
                      src={post.mediaUrl} 
                      alt="Thumbnail" 
                      className="w-8 h-8 rounded-lg object-cover border border-slate-200 dark:border-slate-850" 
                    />
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
}
