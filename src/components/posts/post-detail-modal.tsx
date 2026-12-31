import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { formatInTimeZone } from 'date-fns-tz';
import { 
  X, 
  Calendar, 
  Tag, 
  TrendingUp, 
  MessageSquare, 
  Heart, 
  Share2, 
  Eye, 
  Sparkles,
  ExternalLink,
  Activity,
  Globe
} from 'lucide-react';
import { Post } from '../../types';
import StatusBadge from './status-badge';
import { isVideoMedia, getVideoThumbnailUrl, getVideoPreviewSrc, handleVideoFirstFrameSeek } from '../../lib/media-utils';

// Real branding SVGs
export const FacebookIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4 shrink-0 transition" {...props}>
    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
  </svg>
);

export const TiktokIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4 shrink-0 transition" {...props}>
    <path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.02 1.59 4.23.94 1.18 2.25 2.01 3.71 2.41V10.3c-1.3-.17-2.54-.74-3.56-1.54-.76-.6-1.41-1.36-1.89-2.23v7.71c0 1.2-.24 2.41-.75 3.51-.73 1.59-2.07 2.87-3.69 3.47-1.44.53-3.01.62-4.5.21-1.47-.4-2.79-1.29-3.72-2.52-1.22-1.61-1.74-3.69-1.42-5.7.35-2.2 1.63-4.17 3.52-5.26 1.3-.75 2.81-1.07 4.31-.87.01 1.4-.01 2.8.01 4.2-1 .18-2 .81-2.43 1.74-.46.97-.33 2.15.34 2.97.55.67 1.41 1.05 2.26 1.05.9 0 1.77-.45 2.22-1.23.36-.61.47-1.33.47-2.02V0h.01z" />
  </svg>
);

export const YouTubeIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4 shrink-0 transition" {...props}>
    <path d="M23.498 6.163a3.003 3.003 0 0 0-2.11-2.11C19.518 3.545 12 3.545 12 3.545s-7.519 0-9.388.508a3.003 3.003 0 0 0-2.11 2.11C0 8.033 0 12 0 12s0 3.967.502 5.837a3.003 3.003 0 0 0 2.11 2.11c1.87.508 9.388.508 9.388.508s7.519 0 9.388-.508a3.003 3.003 0 0 0 2.11-2.11C24 15.967 24 12 24 12s0-3.967-.502-5.837zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
  </svg>
);

export const InstagramIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4 shrink-0 transition" {...props}>
    <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
  </svg>
);

export const LinkedInIcon = (props: React.SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4 shrink-0 transition" {...props}>
    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
  </svg>
);

const renderPlatformIconAndStyle = (platform: string) => {
  const norm = platform.toLowerCase();
  if (norm.includes('facebook')) {
    return {
      icon: <FacebookIcon className="w-4 h-4 text-white" />,
      bg: 'bg-[#1877F2]',
      color: 'text-[#1877F2]',
      label: 'Facebook'
    };
  }
  if (norm.includes('tiktok')) {
    return {
      icon: <TiktokIcon className="w-4 h-4 text-white" />,
      bg: 'bg-black border border-white/10',
      color: 'text-black dark:text-white',
      label: 'TikTok'
    };
  }
  if (norm.includes('youtube')) {
    return {
      icon: <YouTubeIcon className="w-4 h-4 text-white" />,
      bg: 'bg-[#FF0000]',
      color: 'text-[#FF0000]',
      label: 'YouTube'
    };
  }
  if (norm.includes('instagram')) {
    return {
      icon: <InstagramIcon className="w-4 h-4 text-white" />,
      bg: 'bg-gradient-to-tr from-yellow-500 via-pink-500 to-purple-600',
      color: 'text-pink-500',
      label: 'Instagram'
    };
  }
  if (norm.includes('linkedin')) {
    return {
      icon: <LinkedInIcon className="w-4 h-4 text-white" />,
      bg: 'bg-[#0A66C2]',
      color: 'text-[#0A66C2]',
      label: 'LinkedIn'
    };
  }
  return {
    icon: <Globe className="w-4 h-4 text-white" />,
    bg: 'bg-violet-600',
    color: 'text-violet-605',
    label: platform
  };
};

interface PostDetailModalProps {
  post: Post | null;
  onClose: () => void;
  userId?: string;
}

export default function PostDetailModal({ post, onClose, userId = 'user_dev' }: PostDetailModalProps) {
  const [metrics, setMetrics] = useState<{
    likes: number;
    comments: number;
    shares: number;
    views: number;
    isRealTime: boolean;
    platforms?: {
      platform: string;
      likes: number;
      comments: number;
      shares: number;
      views: number;
      isRealTime: boolean;
      platformPostId: string | null;
    }[];
  } | null>(null);
  const [loadingMetrics, setLoadingMetrics] = useState(false);
  const [imgError, setImgError] = useState(false);

  const triggerEngagementSync = () => {
    if (!post) return;
    setLoadingMetrics(true);
    fetch(`/api/posts/${post.id}/engagement?userId=${userId}`)
      .then(res => res.json())
      .then(resJson => {
        if (resJson.success) {
          setMetrics(resJson.data);
        }
      })
      .catch((e) => {
        console.error('Failed to load real-time engagement:', e);
      })
      .finally(() => {
        setLoadingMetrics(false);
      });
  };

  const postId = post?.id;

  useEffect(() => {
    if (!postId) return;
    triggerEngagementSync();

    // Auto-refresh interval every 2 minutes (120,000 milliseconds)
    const intervalId = setInterval(() => {
      triggerEngagementSync();
    }, 120000);

    return () => clearInterval(intervalId);
  }, [postId, userId]);

  useEffect(() => {
    setImgError(false);
  }, [postId]);

  useEffect(() => {
    if (!post) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [post, onClose]);

  if (!post || typeof document === 'undefined') return null;

  const isVideoPost = isVideoMedia(post.mediaUrl, post.postType);
  const videoPosterUrl = isVideoPost ? getVideoThumbnailUrl(post.mediaUrl) : undefined;

  // Split title and description automatically from content block
  const lines = post.content.split('\n');
  const title = lines[0] || 'Untitled Social Release';
  const description = lines.slice(1).join('\n') || 'No additional summary details.';
  const hashtags = post.content.match(/#[a-zA-Z0-9_]+/g) || [];

  // Parse platform details
  const primaryPlatform = post.platforms?.[0] || 'Facebook';
  const platformStyle = renderPlatformIconAndStyle(primaryPlatform);

  // Parse publish date - Timezone Pakistan Standard Time (PKT)
  const publishDate = post.scheduledTime 
    ? formatInTimeZone(new Date(post.scheduledTime), 'Asia/Karachi', "MMMM d, yyyy 'at' hh:mm a") + ' PKT'
    : 'Not Set / Drafted';

  // Format type mapper
  const formatLabels: Record<string, string> = {
    short: 'Short Video (YouTube)',
    reel: 'Reel (Instagram/Meta)',
    video: 'Long video format',
    community_post: 'Community Feed Post',
    story: 'Immersive Story format',
    text_post: 'Standard Editorial Post'
  };
  const formatLabel = formatLabels[post.postType || ''] || 'Standard Graphic Post';

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/80 backdrop-blur-sm p-2.5 sm:p-4 md:p-6 font-sans"
      id="social-post-detail-drawer"
      role="dialog"
      aria-modal="true"
    >
      <div className="fixed inset-0 pointer-events-auto" onClick={onClose} />
      
      <motion.div
        initial={{ scale: 0.96, opacity: 0, y: 12 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.96, opacity: 0, y: 12 }}
        transition={{ duration: 0.2 }}
        className="bg-white dark:bg-[#09090b] border border-slate-200 dark:border-white/10 rounded-2xl sm:rounded-3xl w-full max-w-2xl overflow-hidden shadow-2xl relative z-10 flex flex-col max-h-[92dvh]"
      >
        {/* Header Block */}
        <div className="shrink-0 p-3.5 sm:p-5 border-b border-slate-100 dark:border-white/5 flex items-center justify-between gap-2 bg-slate-50/60 dark:bg-white/[0.03]">
          <div className="flex items-center space-x-2.5 min-w-0">
            <span className={`w-8 h-8 shrink-0 rounded-lg ${platformStyle.bg} flex items-center justify-center shadow-xs`}>
              {platformStyle.icon}
            </span>
            <div className="min-w-0">
              <h3 className="font-display font-black text-[11px] sm:text-xs text-slate-800 dark:text-zinc-200 uppercase tracking-widest leading-none font-mono truncate">
                Post Breakdown Analysis
              </h3>
              <p className="text-[9px] sm:text-[9.5px] text-slate-400 font-bold font-mono mt-0.5 truncate">
                DATABASE REFERENCE: {post.id}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close post details"
            className="p-2 shrink-0 rounded-xl bg-slate-100/80 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white transition cursor-pointer"
          >
            <X className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>

        {/* Content Stages */}
        <div className="p-4 sm:p-6 space-y-5 sm:space-y-6 overflow-y-auto flex-1 overscroll-contain scrollbar-thin">
          {/* Bento-style metadata & Media previews grids */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Left Col: Media Assets */}
            <div className="w-full">
              {post.mediaUrl ? (
                <div className="relative aspect-video md:aspect-square w-full rounded-2xl overflow-hidden bg-slate-100 dark:bg-zinc-950 border border-slate-100 dark:border-white/5 shadow-inner flex items-center justify-center">
                  {isVideoPost ? (
                    <video
                      src={getVideoPreviewSrc(post.mediaUrl, Boolean(videoPosterUrl))}
                      poster={videoPosterUrl}
                      controls
                      playsInline
                      onLoadedMetadata={handleVideoFirstFrameSeek}
                      className="w-full h-full object-contain bg-black"
                      preload="auto"
                    />
                  ) : imgError ? (
                    <div className="flex flex-col items-center justify-center p-6 text-center text-slate-400">
                      <Globe className="w-7 h-7 mb-2 opacity-60" />
                      <span className="text-[11px] font-bold">Image preview unavailable</span>
                    </div>
                  ) : (
                    <img
                      src={post.mediaUrl}
                      alt="Campaign Release Visual Asset"
                      className="w-full h-full object-contain"
                      referrerPolicy="no-referrer"
                      onError={() => setImgError(true)}
                    />
                  )}
                </div>
              ) : (
                <div className="aspect-video md:aspect-square w-full rounded-2xl bg-slate-50 dark:bg-[#111114] border border-dashed border-slate-200 dark:border-white/5 flex flex-col items-center justify-center p-6 text-center text-slate-400">
                  <span className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-white/3 flex items-center justify-center mb-2.5">
                    <Sparkles className="w-5 h-5 text-slate-400" />
                  </span>
                  <span className="text-[11px] font-bold">Graphicless Text Release</span>
                  <p className="text-[10px] text-slate-450 dark:text-zinc-500 mt-1">This campaign relies only on textual triggers.</p>
                </div>
              )}
            </div>

            {/* Right Col: Details Matrix */}
            <div className="space-y-4">
              <div className="bg-slate-50/50 dark:bg-white/2 p-4 rounded-2xl border border-slate-100 dark:border-white/5 space-y-3.5">
                {/* 1. Format and Status badge banner */}
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[9px] text-slate-400 uppercase font-bold tracking-widest font-mono block">Campaign Status</span>
                    <div className="mt-1">
                      <StatusBadge status={post.status} />
                    </div>
                  </div>
                  <div>
                    <span className="text-[9px] text-slate-400 uppercase font-bold tracking-widest font-mono block text-right">Target format</span>
                    <span className="inline-block px-2.5 py-0.5 bg-violet-500/10 text-violet-600 dark:text-violet-400 rounded-lg text-[10px] font-bold font-mono uppercase mt-1">
                      {post.postType || 'Post'}
                    </span>
                  </div>
                </div>

                {/* 2. Publish Time */}
                <div>
                  <span className="text-[9px] text-slate-400 uppercase font-bold tracking-widest font-mono block">Distribution date</span>
                  <div className="flex items-center space-x-1.5 mt-1 text-slate-720 dark:text-zinc-300 text-xs font-semibold">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    <span>{publishDate}</span>
                  </div>
                </div>

                {/* 3. Social Target detail */}
                <div>
                  <span className="text-[9px] text-slate-400 uppercase font-bold tracking-widest font-mono block mb-1">Target channels</span>
                  <div className="flex items-center space-x-1.5 flex-wrap gap-y-1.5">
                    {post.platforms?.map((plat) => {
                      const details = renderPlatformIconAndStyle(plat);
                      return (
                        <span 
                          key={plat} 
                          className={`flex items-center space-x-1 px-2.5 py-1.5 rounded-xl border border-slate-200/40 dark:border-white/5 bg-white dark:bg-zinc-900 text-[10px] font-bold text-slate-700 dark:text-zinc-350 shadow-3xs hover:${details.color}`}
                        >
                          <span className={`w-3.5 h-3.5 rounded-md ${details.bg} flex items-center justify-center p-0.5`}>
                            {React.cloneElement(details.icon as React.ReactElement, { className: 'w-2 h-2 text-white' })}
                          </span>
                          <span className="capitalize">{details.label}</span>
                        </span>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Social Copy Text */}
          <div className="space-y-1.5">
            <span className="text-[9px] text-slate-400 uppercase font-bold tracking-widest font-mono block">Text Content & Copy</span>
            <div className="p-4 bg-slate-50 dark:bg-white/2 rounded-2xl text-xs sm:text-[13px] text-slate-800 dark:text-zinc-200 leading-relaxed border border-slate-100/60 dark:border-white/5 whitespace-pre-wrap select-all font-sans">
              <span className="block font-display font-black text-sm text-slate-900 dark:text-white mb-2 leading-tight">
                {title}
              </span>
              <p className="text-slate-600 dark:text-zinc-300 mt-1">{description}</p>
            </div>
          </div>

          {/* Tags view block */}
          {hashtags.length > 0 && (
            <div className="space-y-2">
              <span className="text-[9px] text-slate-400 uppercase font-bold tracking-widest font-mono block">Integrated Hashtags</span>
              <div className="flex flex-wrap gap-1.5">
                {hashtags.map((tag) => (
                  <span 
                    key={tag} 
                    className="flex items-center space-x-1 px-2.5 py-1 bg-violet-600/5 dark:bg-violet-500/10 text-violet-600 dark:text-violet-400 rounded-lg text-[10.5px] font-extrabold font-mono border border-violet-500/10 shadow-3xs"
                  >
                    <Tag className="w-3 h-3 shrink-0" />
                    <span>{tag}</span>
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* REAL-TIME PERFORMANCE METRICS STAGE */}
          <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-white/5">
            <div className="flex items-center justify-between">
              <span className="text-[9.5px] text-slate-400 uppercase font-black tracking-widest font-mono flex items-center space-x-1.5">
                <Activity className="w-3.5 h-3.5 text-violet-650" />
                <span>Real-Time Engagement Distribution</span>
              </span>

              {/* Status metrics tags */}
              {loadingMetrics ? (
                <span className="flex items-center space-x-1.5 text-[10px] text-slate-400 font-bold font-mono">
                  <svg className="animate-spin h-3.5 w-3.5 text-violet-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  <span>Refreshing...</span>
                </span>
              ) : (
                <span className="flex items-center space-x-1 text-[10px] text-emerald-500 font-bold font-mono bg-emerald-500/10 px-2 py-0.5 rounded-lg border border-emerald-500/20 active:scale-95 transition-transform">
                  <span className="relative flex h-1.5 w-1.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500"></span>
                  </span>
                  <span>Active Live Sync</span>
                </span>
              )}
            </div>

            {/* Real-time Refresh Control Bar (No Sandbox) */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 bg-slate-50 dark:bg-zinc-950/40 rounded-2xl border border-slate-200/55 dark:border-white/5 shadow-xs">
              <div className="flex items-center space-x-2.5">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75 animate-duration-1000"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
                <div className="min-w-0">
                  <p className="text-[10px] font-black font-mono text-slate-800 dark:text-zinc-200 leading-none">AUTO REFRESH (2 MINS)</p>
                  <p className="text-[8.5px] text-slate-400 font-mono mt-0.5">Fetching live metrics directly from Facebook/Instagram APIs</p>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <button
                  onClick={() => triggerEngagementSync()}
                  disabled={loadingMetrics}
                  className="flex items-center space-x-1.5 px-3 py-1.5 bg-violet-605 hover:bg-violet-750 disabled:opacity-50 text-white font-black uppercase text-[10px] tracking-wider rounded-xl cursor-pointer transition active:scale-95 shadow-sm"
                >
                  <svg className={`h-3.5 w-3.5 ${loadingMetrics ? 'animate-spin' : ''}`} fill="none" viewBox="0 0 24 24">
                    <path fill="currentColor" d="M12 4V1L8 5l4 4V6c3.31 0 6 2.69 6 6 0 1.01-.25 1.97-.7 2.8l1.46 1.46C19.54 15.03 20 13.57 20 12c0-4.42-3.58-8-8-8zm0 14c-3.31 0-6-2.69-6-6 0-1.01.25-1.97.7-2.8L5.24 7.74C4.46 8.97 4 10.43 4 12c0 4.42 3.58 8 8 8v3l4-4-4-4v3z" />
                  </svg>
                  <span>Refresh metrics</span>
                </button>
              </div>
            </div>

            {loadingMetrics ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-3 animate-pulse">
                {[1, 2, 3, 4].map(idx => (
                  <div key={idx} className="h-20 bg-slate-100 dark:bg-white/2 rounded-2xl" />
                ))}
              </div>
            ) : metrics?.platforms && metrics.platforms.length > 0 ? (
              <div className="space-y-4 py-2">
                {metrics.platforms.map((p, idx) => {
                  const details = renderPlatformIconAndStyle(p.platform);
                  return (
                    <div key={idx} className="p-4 bg-slate-50/50 dark:bg-white/2 rounded-2xl border border-slate-200/60 dark:border-white/5 space-y-3.5 shadow-3xs">
                      {/* Platform header label */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          <span className={`w-6 h-6 rounded-md ${details.bg} flex items-center justify-center p-1 shadow-3xs`}>
                            {React.cloneElement(details.icon as React.ReactElement, { className: 'w-3.5 h-3.5 text-white' })}
                          </span>
                          <span className="text-xs font-black font-display text-slate-800 dark:text-zinc-200 capitalize">
                            {details.label} Performance
                          </span>
                        </div>
                        {p.isRealTime ? (
                          <span className="text-[8.5px] text-emerald-500 font-extrabold font-mono bg-emerald-500/10 px-1.5 py-0.5 rounded-md border border-emerald-500/20 uppercase tracking-wider">
                            Live API Sync
                          </span>
                        ) : (
                          <span className="text-[8.5px] text-zinc-400 font-extrabold font-mono bg-slate-100 dark:bg-zinc-850 px-1.5 py-0.5 rounded-md uppercase tracking-wider">
                            Real-time Ready
                          </span>
                        )}
                      </div>

                      {/* Performance Grid metrics */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-2.5">
                        {/* Likes */}
                        <div className="p-3 bg-white dark:bg-[#0c0c0e]/60 rounded-xl border border-slate-100 dark:border-white/2 hover:border-rose-300 dark:hover:border-rose-950/40 transition">
                          <div className="flex items-center justify-between">
                            <span className="text-[8.5px] text-slate-400 font-black tracking-widest font-mono uppercase">Likes</span>
                            <Heart className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                          </div>
                          <p className="text-base sm:text-lg font-black font-mono text-slate-905 dark:text-white mt-1">
                            {p.likes.toLocaleString()}
                          </p>
                        </div>

                        {/* Comments */}
                        <div className="p-3 bg-white dark:bg-[#0c0c0e]/60 rounded-xl border border-slate-100 dark:border-white/2 hover:border-violet-300 dark:hover:border-violet-950/40 transition">
                          <div className="flex items-center justify-between">
                            <span className="text-[8.5px] text-slate-400 font-black tracking-widest font-mono uppercase">Comments</span>
                            <MessageSquare className="w-3.5 h-3.5 text-violet-500 shrink-0" />
                          </div>
                          <p className="text-base sm:text-lg font-black font-mono text-slate-905 dark:text-white mt-1">
                            {p.comments.toLocaleString()}
                          </p>
                        </div>

                        {/* Shares */}
                        <div className="p-3 bg-white dark:bg-[#0c0c0e]/60 rounded-xl border border-slate-100 dark:border-white/2 hover:border-blue-300 dark:hover:border-blue-950/40 transition">
                          <div className="flex items-center justify-between">
                            <span className="text-[8.5px] text-slate-400 font-black tracking-widest font-mono uppercase">Shares</span>
                            <Share2 className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                          </div>
                          <p className="text-base sm:text-lg font-black font-mono text-slate-905 dark:text-white mt-1">
                            {p.shares.toLocaleString()}
                          </p>
                        </div>

                        {/* Views */}
                        <div className="p-3 bg-white dark:bg-[#0c0c0e]/60 rounded-xl border border-slate-100 dark:border-white/2 hover:border-emerald-300 dark:hover:border-emerald-950/40 transition">
                          <div className="flex items-center justify-between">
                            <span className="text-[8.5px] text-slate-400 font-black tracking-widest font-mono uppercase">Views</span>
                            <Eye className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                          </div>
                          <p className="text-base sm:text-lg font-black font-mono text-slate-905 dark:text-white mt-1">
                            {p.views.toLocaleString()}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-3">
                {/* Fallback to simple dashboard metrics if no target platform entries found */}
                {/* Likes card */}
                <div className="p-4 rounded-2xl border border-slate-100 dark:border-white/5 bg-slate-50/20 dark:bg-white/2 shadow-3xs flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-slate-400 uppercase font-black tracking-widest font-mono">Reaction Feed</span>
                    <Heart className="w-4 h-4 text-rose-500" />
                  </div>
                  <div className="mt-3">
                    <span className="text-xl sm:text-2xl font-black font-display text-slate-900 dark:text-white leading-none">
                      {(metrics?.likes || 0).toLocaleString()}
                    </span>
                    <p className="text-[9px] text-slate-400 font-mono mt-0.5 font-bold uppercase">Dynamic likes</p>
                  </div>
                </div>

                {/* Comments card */}
                <div className="p-4 rounded-2xl border border-slate-100 dark:border-white/5 bg-slate-50/20 dark:bg-white/2 shadow-3xs flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-slate-400 uppercase font-black tracking-widest font-mono">Commentary</span>
                    <MessageSquare className="w-4 h-4 text-violet-500" />
                  </div>
                  <div className="mt-3">
                    <span className="text-xl sm:text-2xl font-black font-display text-slate-900 dark:text-white leading-none">
                      {(metrics?.comments || 0).toLocaleString()}
                    </span>
                    <p className="text-[9px] text-slate-400 font-mono mt-0.5 font-bold uppercase">Dynamic replies</p>
                  </div>
                </div>

                {/* Shares card */}
                <div className="p-4 rounded-2xl border border-slate-100 dark:border-white/5 bg-slate-50/20 dark:bg-white/2 shadow-3xs flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-slate-400 uppercase font-black tracking-widest font-mono">Distribution</span>
                    <Share2 className="w-4 h-4 text-blue-500" />
                  </div>
                  <div className="mt-3">
                    <span className="text-xl sm:text-2xl font-black font-display text-slate-900 dark:text-white leading-none">
                      {(metrics?.shares || 0).toLocaleString()}
                    </span>
                    <p className="text-[9px] text-slate-400 font-mono mt-0.5 font-bold uppercase">Live shares</p>
                  </div>
                </div>

                {/* Impressions card */}
                <div className="p-4 rounded-2xl border border-slate-100 dark:border-white/5 bg-slate-50/20 dark:bg-white/2 shadow-3xs flex flex-col justify-between">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-slate-400 uppercase font-black tracking-widest font-mono">Impressions</span>
                    <Eye className="w-4 h-4 text-emerald-500" />
                  </div>
                  <div className="mt-3">
                    <span className="text-xl sm:text-2xl font-black font-display text-slate-900 dark:text-white leading-none">
                      {(metrics?.views || 0).toLocaleString()}
                    </span>
                    <p className="text-[9px] text-slate-400 font-mono mt-0.5 font-bold uppercase">Dynamic views</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Dynamic post links if published */}
        {post.status === 'published' && (
          <div className="shrink-0 p-3.5 sm:p-4 bg-slate-50 dark:bg-white/[0.03] border-t border-slate-100 dark:border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <span className="text-[10px] text-slate-400 font-bold font-mono">LIVE PUBLISHED CAMPAIGN</span>
            <div className="flex flex-wrap items-center gap-2">
              {post.platforms?.map((plat) => {
                const details = renderPlatformIconAndStyle(plat);
                return (
                  <a
                    key={plat}
                    href={post.mediaUrl || '#'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center space-x-1 px-3 py-1.5 rounded-lg text-[10px] bg-white dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 font-bold shadow-3xs hover:border hover:text-slate-950 dark:hover:text-white border border-slate-200 dark:border-white/10 cursor-pointer"
                  >
                    <span>View on {details.label}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                );
              })}
            </div>
          </div>
        )}
      </motion.div>
    </div>,
    document.body
  );
}
