import React from 'react';
import { motion } from 'motion/react';
import { FileText, CheckCircle2, Clock, AlertTriangle } from 'lucide-react';

interface StatsCardsProps {
  totalPostsCount?: number;
  publishedCount?: number;
  scheduledCount?: number;
  failedCount?: number;
}

export default function StatsCards({
  totalPostsCount = 10,
  publishedCount = 8,
  scheduledCount = 0,
  failedCount = 1,
}: StatsCardsProps) {
  const stats = [
    {
      id: 'total-posts',
      title: 'Total Posts',
      value: totalPostsCount.toString(),
      subtext: 'All-time creations',
      icon: <FileText className="w-5 h-5 text-violet-500 dark:text-violet-400" />,
      color: 'bg-violet-500/10 text-violet-600 dark:text-violet-400',
    },
    {
      id: 'published',
      title: 'Published',
      value: publishedCount.toString(),
      subtext: 'Successfully posted',
      icon: <CheckCircle2 className="w-5 h-5 text-emerald-500" />,
      color: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
    },
    {
      id: 'scheduled',
      title: 'Scheduled',
      value: scheduledCount.toString(),
      subtext: 'Awaiting publication',
      icon: <Clock className="w-5 h-5 text-amber-500" />,
      color: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
    },
    {
      id: 'failed',
      title: 'Failed',
      value: failedCount.toString(),
      subtext: 'Failed to publish',
      icon: <AlertTriangle className="w-5 h-5 text-rose-500" />,
      color: 'bg-rose-500/10 text-rose-600 dark:text-rose-400',
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4" id="dashboard-stats-grid">
      {stats.map((stat, index) => (
        <motion.div
          key={stat.id}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: index * 0.05 }}
          whileHover={{ scale: 1.02 }}
          className="p-5 rounded-2xl glass-card border border-slate-200/40 dark:border-white/10 shadow-sm flex flex-col justify-between relative overflow-hidden group transition-transform"
          id={`stats-card-${stat.id}`}
        >
          {/* Subtle light background pulse on hover */}
          <div className="absolute inset-0 bg-gradient-to-tr from-white/5 to-transparent dark:from-white/0 dark:to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />

          <div className="flex items-center justify-between mb-3.5 relative z-10">
            <span className="text-[10px] font-semibold text-slate-400 dark:text-zinc-500 uppercase tracking-widest font-sans">
              {stat.title}
            </span>
            <div className={`p-2.5 rounded-xl ${stat.color}`}>
              {stat.icon}
            </div>
          </div>

          <div className="relative z-10">
            <h3 className="font-display font-black text-2xl sm:text-3.5xl text-slate-900 dark:text-white leading-none tracking-tight">
              {stat.value}
            </h3>
            <span className="block text-[10px] text-slate-500 dark:text-zinc-400 mt-1.5 font-medium">
              {stat.subtext}
            </span>
          </div>
        </motion.div>
      ))}
    </div>
  );
}
