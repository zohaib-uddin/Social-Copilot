import React from 'react';
import { Twitter, Linkedin, Instagram, Youtube, Check, Clock, AlertCircle, FileText, ChevronRight } from 'lucide-react';

interface PostRow {
  id: string;
  content: string;
  platforms: ('twitter' | 'linkedin' | 'instagram' | 'youtube')[];
  status: 'Published' | 'Scheduled' | 'Failed' | 'Draft';
  date: string;
}

const recentPosts: PostRow[] = [
  {
    id: 'p-row-1',
    content: 'Meet your new productivity sidekick! 🐻 Whether you\'re trying to conquer daily goals or build better habits, Taskybear makes it incredibly fun. Track metrics and earn rewards today.',
    platforms: ['twitter', 'instagram'],
    status: 'Failed',
    date: 'May 28, 2026',
  },
  {
    id: 'p-row-2',
    content: 'Bypassing scale bottlenecks requires structural engineering. Real delegation starts by taking your hands off the steering wheel. Build workflows, not manuals, to maintain pristine focus.',
    platforms: ['linkedin', 'twitter'],
    status: 'Published',
    date: 'May 27, 2026',
  },
  {
    id: 'p-row-3',
    content: 'Unveiling the complete SaaS social editorial dashboard prototype! Real-time previews, AI auto-reply keyword agents, and custom visual performance charts. Built with React and Tailwind CSS v4.',
    platforms: ['linkedin', 'instagram', 'twitter'],
    status: 'Published',
    date: 'May 27, 2526',
  },
  {
    id: 'p-row-4',
    content: 'Big things are brewing at Taskybear! 🐾 We\'re getting ready to release our direct AI integration for calendar auto-routing. Stay locked for premium updates.',
    platforms: ['twitter'],
    status: 'Draft',
    date: 'May 26, 2026',
  },
  {
    id: 'p-row-5',
    content: 'Something big is brewing at Taskybear! 🐾 We\'ve got a huge announcement coming tomorrow at 10 AM EST. Comment 🐻 below to get early beta access!',
    platforms: ['instagram', 'twitter'],
    status: 'Published',
    date: 'May 25, 2026',
  },
];

const platformIcons = {
  twitter: <Twitter className="w-3.5 h-3.5 text-sky-500" />,
  linkedin: <Linkedin className="w-3.5 h-3.5 text-blue-600" />,
  instagram: <Instagram className="w-3.5 h-3.5 text-pink-500" />,
  youtube: <Youtube className="w-3.5 h-3.5 text-red-500" />,
};

const statusConfig = {
  Published: {
    label: 'Published',
    bg: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20',
    icon: <Check className="w-3 h-3 mr-1" />,
  },
  Scheduled: {
    label: 'Scheduled',
    bg: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20',
    icon: <Clock className="w-3 h-3 mr-1" />,
  },
  Failed: {
    label: 'Failed',
    bg: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20',
    icon: <AlertCircle className="w-3 h-3 mr-1" />,
  },
  Draft: {
    label: 'Draft',
    bg: 'bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-zinc-400 border border-slate-200/50 dark:border-white/5',
    icon: <FileText className="w-3 h-3 mr-1" />,
  },
};

export default function RecentPostsTable() {
  return (
    <div
      className="glass-card rounded-2xl border border-slate-200/40 dark:border-white/10 shadow-sm overflow-hidden"
      id="recent-posts-list-table-container"
    >
      <div className="px-6 py-4.5 border-b border-slate-150/50 dark:border-white/5 flex items-center justify-between bg-white/5 dark:bg-black/5">
        <div>
          <h3 className="font-display font-bold text-sm text-slate-905 dark:text-white">Recent Posts Tracker</h3>
          <p className="text-[11px] text-slate-505 dark:text-zinc-400 mt-0.5">Monitor and audit active copy releases across profiles</p>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-150/30 dark:border-white/5 text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-widest bg-slate-50/50 dark:bg-transparent">
              <th className="px-6 py-4">Content Copy</th>
              <th className="px-6 py-4 text-center">Channels</th>
              <th className="px-6 py-4">Release Status</th>
              <th className="px-6 py-4">Published Date</th>
              <th className="px-6 py-4"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-150/30 dark:divide-white/5">
            {recentPosts.map((post) => (
              <tr
                key={post.id}
                className="hover:bg-slate-50/40 dark:hover:bg-white/2 transition duration-200 group font-sans"
              >
                <td className="px-6 py-4 max-w-sm sm:max-w-md">
                  <div className="flex flex-col">
                    <span className="text-xs font-bold text-slate-805 dark:text-zinc-200 line-clamp-2 leading-relaxed group-hover:text-slate-950 dark:group-hover:text-white transition">
                      {post.content}
                    </span>
                  </div>
                </td>

                <td className="px-6 py-4">
                  <div className="flex items-center justify-center -space-x-1.5">
                    {post.platforms.map((plat) => (
                      <div
                        key={plat}
                        className="p-1.5 bg-white dark:bg-zinc-900 border border-slate-200/60 dark:border-white/10 rounded-full shadow-xs"
                      >
                        {platformIcons[plat]}
                      </div>
                    ))}
                  </div>
                </td>

                <td className="px-6 py-4">
                  <span className={`inline-flex items-center px-2.5 py-1 text-[10px] font-extrabold rounded-full ${statusConfig[post.status].bg}`}>
                    {statusConfig[post.status].icon}
                    {statusConfig[post.status].label}
                  </span>
                </td>

                <td className="px-6 py-4">
                  <span className="font-mono text-[10px] font-extrabold text-slate-400 dark:text-zinc-505">
                    {post.date}
                  </span>
                </td>

                <td className="px-6 py-4 text-right">
                  <button className="p-1 rounded-lg text-slate-350 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition cursor-pointer">
                    <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
