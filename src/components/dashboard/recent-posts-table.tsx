import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Linkedin, Instagram, Youtube, Check, Clock, AlertCircle, FileText, ChevronRight, X, Calendar, Focus, Globe } from 'lucide-react';
import PostDetailModal, { FacebookIcon, TiktokIcon, YouTubeIcon, InstagramIcon, LinkedInIcon } from '../posts/post-detail-modal';
import { Post } from '../../types';

interface PostRow {
  id: string;
  content: string;
  platforms: ('facebook' | 'linkedin' | 'instagram' | 'youtube' | 'tiktok')[];
  status: 'Published' | 'Scheduled' | 'Failed' | 'Draft';
  date: string;
  rawDate?: string | null;
  mediaUrl?: string | null;
  postType?: string;
  videoDuration?: number | null;
  metadataJson?: any;
}

const platformIcons = {
  linkedin: <LinkedInIcon className="w-3.5 h-3.5 text-[#0A66C2]" title="LinkedIn" />,
  instagram: <InstagramIcon className="w-3.5 h-3.5 text-pink-500" title="Instagram" />,
  youtube: <YouTubeIcon className="w-3.5 h-3.5 text-[#FF0000]" title="YouTube" />,
  facebook: <FacebookIcon className="w-3.5 h-3.5 text-[#1877F2]" title="Facebook Page" />,
  tiktok: <TiktokIcon className="w-3.5 h-3.5 text-black dark:text-white" title="TikTok Profile" />,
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

interface RecentPostsTableProps {
  posts?: any[];
  onViewAll?: () => void;
}

export default function RecentPostsTable({ posts, onViewAll }: RecentPostsTableProps) {
  const [selectedPost, setSelectedPost] = useState<PostRow | null>(null);

  const isVideoUrl = (url: string | null, type?: string) => {
    if (!url) return false;
    const lower = url.toLowerCase();
    const cleanType = (type || '').toLowerCase();
    return (
      lower.includes('.mp4') ||
      lower.includes('.webm') ||
      lower.includes('.ogg') ||
      lower.includes('.mov') ||
      lower.includes('.m4v') ||
      lower.includes('.avi') ||
      lower.includes('.mkv') ||
      lower.includes('video') ||
      lower.includes('stream') ||
      lower.includes('/video/') ||
      lower.includes('/uploads/') ||
      (lower.includes('imagekit.io') && (lower.includes('tr=') || lower.includes('f-mp4'))) ||
      ['video', 'reel', 'short', 'video_post'].includes(cleanType)
    );
  };

  // Map database posts to Table rows dynamically
  const displayPosts = (posts || []).map((p: any) => {
    // Determine release status matching statusConfig mapping
    let rawStatus = p.status || 'draft';
    const capitalizedStatus = (rawStatus.charAt(0).toUpperCase() + rawStatus.slice(1)) as 'Published' | 'Scheduled' | 'Failed' | 'Draft';
    
    // Format date beautifully
    const timestamp = p.publishedAt || p.scheduledAt || p.createdAt;
    const formattedDate = timestamp 
      ? new Date(timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
      : 'As New';

    return {
      id: p.id,
      content: p.content,
      platforms: p.platforms || ['twitter'],
      status: capitalizedStatus,
      date: formattedDate,
      rawDate: timestamp ? new Date(timestamp).toISOString() : null,
      mediaUrl: p.mediaUrl || null,
      postType: p.postType || 'Community',
      videoDuration: p.videoDuration || null,
      metadataJson: p.metadataJson || null,
    };
  });

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: 0.2 }}
        className="glass-card rounded-2xl border border-slate-200/40 dark:border-white/10 shadow-sm overflow-hidden"
        id="recent-posts-list-table-container"
      >
        {/* Table Header */}
        <div className="px-6 py-4.5 border-b border-slate-150/50 dark:border-white/5 flex items-center justify-between bg-white/5 dark:bg-black/5">
          <div>
            <h3 className="font-display font-bold text-sm text-slate-900 dark:text-white font-sans">
              Recent Posts Tracker
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5 font-sans">
              Monitor and audit active copy releases across profiles
            </p>
          </div>
        </div>

        {/* Responsive Table Wrapper */}
        <div className="overflow-x-auto font-sans">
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
              {displayPosts.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-xs text-slate-400">
                    No posts tracked under your current release cycles.
                  </td>
                </tr>
              ) : (
                displayPosts.map((post, index) => (
                  <tr
                    key={post.id}
                    className="hover:bg-slate-50/40 dark:hover:bg-white/2 transition duration-250 group cursor-pointer"
                    onClick={() => setSelectedPost(post)}
                  >
                    {/* Content */}
                    <td className="px-6 py-4 max-w-sm sm:max-w-md">
                      <div className="flex items-center space-x-3.5">
                        {post.mediaUrl && (
                          <div className="w-10 h-10 rounded-xl overflow-hidden shrink-0 bg-slate-100 dark:bg-zinc-800 border border-slate-200 dark:border-white/5 relative flex items-center justify-center">
                            {isVideoUrl(post.mediaUrl, post.postType) ? (
                              <div className="w-full h-full relative bg-black flex items-center justify-center">
                                <video 
                                  src={`${post.mediaUrl}#t=0.1`} 
                                  className="w-full h-full object-cover opacity-80" 
                                  preload="auto"
                                  muted
                                  playsInline
                                  crossOrigin="anonymous"
                                />
                                <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                                  <div className="p-1 rounded-full bg-white/25 backdrop-blur-xs text-white border border-white/20">
                                    <svg viewBox="0 0 24 24" fill="currentColor" className="w-2 h-2">
                                      <path d="M8 5v14l11-7z" />
                                    </svg>
                                  </div>
                                </div>
                              </div>
                            ) : (
                              <img 
                                src={post.mediaUrl} 
                                alt="Post thumbnail" 
                                className="w-full h-full object-cover" 
                                referrerPolicy="no-referrer"
                              />
                            )}
                          </div>
                        )}
                        <div className="flex flex-col min-w-0">
                          <span className="text-xs font-bold text-slate-800 dark:text-zinc-200 line-clamp-2 leading-relaxed group-hover:text-slate-950 dark:group-hover:text-white transition">
                            {post.content}
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Platforms Icons Row */}
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-center -space-x-1.5">
                        {post.platforms.map((plat: any) => (
                          <div
                            key={plat}
                            className="p-1.5 bg-white dark:bg-zinc-900 border border-slate-200/60 dark:border-white/10 rounded-full shadow-xs"
                          >
                            {platformIcons[plat as keyof typeof platformIcons] || <Globe className="w-3.5 h-3.5 text-slate-400" />}
                          </div>
                        ))}
                      </div>
                    </td>

                    {/* Status Badging */}
                    <td className="px-6 py-4 text-xs font-bold">
                      <span
                        className={`inline-flex items-center px-2.5 py-1 text-[10px] font-extrabold rounded-full ${
                          statusConfig[post.status]?.bg || statusConfig.Draft.bg
                        }`}
                      >
                        {statusConfig[post.status]?.icon || statusConfig.Draft.icon}
                        {statusConfig[post.status]?.label || statusConfig.Draft.label}
                      </span>
                    </td>

                    {/* Date */}
                    <td className="px-6 py-4">
                      <span className="font-mono text-[10px] font-extrabold text-slate-400 dark:text-zinc-500">
                        {post.date}
                      </span>
                    </td>

                    {/* Interaction Action Chevron */}
                    <td className="px-6 py-4 text-right">
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedPost(post);
                        }}
                        className="p-1 rounded-lg text-slate-350 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition cursor-pointer"
                      >
                        <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Table Footer / View All Actions */}
        <div className="px-6 py-4 px-6 py-4.5 bg-slate-50/50 dark:bg-zinc-950/20 border-t border-slate-150/30 dark:border-white/5 flex items-center justify-between">
          <p className="text-[10.5px] font-bold text-slate-400 dark:text-zinc-500">
            Showing {displayPosts.length} post{displayPosts.length === 1 ? '' : 's'} based on active filters
          </p>
          {onViewAll && (
            <button
              onClick={onViewAll}
              className="px-4 py-2 text-xs font-black uppercase tracking-wider text-violet-605 dark:text-violet-400 hover:text-white bg-violet-600/5 hover:bg-violet-606 border border-violet-500/10 dark:border-violet-500/20 rounded-xl transition cursor-pointer flex items-center space-x-1.5 shadow-3xs"
            >
              <span>View All Posts</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </motion.div>

      {/* DETAILED POST VIEW MODAL */}
      <AnimatePresence>
        {selectedPost && (
          <PostDetailModal
            post={{
              id: selectedPost.id,
              content: selectedPost.content,
              platforms: selectedPost.platforms,
              status: selectedPost.status.toLowerCase() as any,
              scheduledTime: selectedPost.rawDate || selectedPost.date,
              mediaUrl: selectedPost.mediaUrl,
              postType: selectedPost.postType || 'text_post'
            }}
            onClose={() => setSelectedPost(null)}
          />
        )}
      </AnimatePresence>
    </>
  );
}
