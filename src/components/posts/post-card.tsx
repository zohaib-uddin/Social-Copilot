import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Linkedin, 
  MoreHorizontal, 
  Calendar, 
  Trash2, 
  Edit3, 
  Clock, 
  Share2, 
  TrendingUp,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Globe
} from 'lucide-react';
import { Post } from '../../types';
import StatusBadge from './status-badge';
import { FacebookIcon, TiktokIcon, YouTubeIcon, InstagramIcon, LinkedInIcon } from './post-detail-modal';
import { isVideoMedia, getVideoThumbnailUrl, getVideoPreviewSrc, handleVideoFirstFrameSeek } from '../../lib/media-utils';

interface PostCardProps {
  key?: string | number;
  post: Post;
  onDelete?: (id: string) => void;
  onEdit?: (post: Post) => void;
  onReschedule?: (post: Post) => void;
  onViewDetails?: (post: Post) => void; // Click to drilldown details
}

export default function PostCard({ post, onDelete, onEdit, onReschedule, onViewDetails }: PostCardProps) {
  const [showActions, setShowActions] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [posterError, setPosterError] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  // Helper to map platform names to badges with official colors
  const getPlatformIcon = (platform: string) => {
    const norm = platform.toLowerCase();
    if (norm.includes('facebook')) {
      return (
        <span 
          key={platform} 
          className="w-7 h-7 rounded-lg bg-[#1877F2] text-white flex items-center justify-center shadow-xs" 
          title="Facebook Brand Campaign"
        >
          <FacebookIcon className="w-3.5 h-3.5 text-white" />
        </span>
      );
    }
    if (norm.includes('instagram')) {
      return (
        <span 
          key={platform} 
          className="w-7 h-7 rounded-lg bg-gradient-to-tr from-yellow-500 via-pink-500 to-purple-600 text-white flex items-center justify-center shadow-xs" 
          title="Instagram Media Asset"
        >
          <InstagramIcon className="w-3.5 h-3.5 text-white" />
        </span>
      );
    }
    if (norm.includes('youtube')) {
      return (
        <span 
          key={platform} 
          className="w-7 h-7 rounded-lg bg-[#FF0000] text-white flex items-center justify-center shadow-xs" 
          title="YouTube Video Release"
        >
          <YouTubeIcon className="w-3.5 h-3.5 text-white" />
        </span>
      );
    }
    if (norm.includes('tiktok')) {
      return (
        <span 
          key={platform} 
          className="w-7 h-7 rounded-lg bg-black border border-white/10 text-white flex items-center justify-center shadow-xs" 
          title="TikTok Video Link"
        >
          <TiktokIcon className="w-3.5 h-3.5 text-white" />
        </span>
      );
    }
    if (norm.includes('linkedin')) {
      return (
        <span 
          key={platform} 
          className="w-7 h-7 rounded-lg bg-[#0A66C2] text-white flex items-center justify-center shadow-xs" 
          title="LinkedIn Corporate Feed"
        >
          <LinkedInIcon className="w-3.5 h-3.5 text-white" />
        </span>
      );
    }

    return (
      <span 
        key={platform} 
        className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center shadow-xs"
        title={`${platform} Integration`}
      >
        <Share2 className="w-3.5 h-3.5 text-white" />
      </span>
    );
  };

  // Human-readable date parsing
  const formatScheduledTime = (timeStr?: string) => {
    if (!timeStr) return 'Not scheduled';
    const dateObj = new Date(timeStr);
    return dateObj.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const handlePlayToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!videoRef.current) return;
    if (isPlaying) {
      videoRef.current.pause();
      setIsPlaying(false);
    } else {
      videoRef.current.play().catch(err => console.warn(err));
      setIsPlaying(true);
    }
  };

  const handleMuteToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!videoRef.current) return;
    videoRef.current.muted = !videoRef.current.muted;
    setIsMuted(videoRef.current.muted);
  };

  // Accurately detect video vs image posts (never treat image uploads under /uploads/ as video)
  const isVideo = isVideoMedia(post.mediaUrl, post.postType);
  const videoPosterUrl = isVideo && !posterError ? getVideoThumbnailUrl(post.mediaUrl) : undefined;

  // Design bento format labels
  const getFormatBadge = () => {
    const type = post.postType || 'text_post';
    let label = 'Post';
    let colorClass = 'bg-slate-100 text-slate-700 dark:bg-zinc-800 dark:text-zinc-300';
    
    if (type === 'reel') {
      label = 'Reel';
      colorClass = 'bg-pink-100 text-pink-700 dark:bg-pink-950/30 dark:text-pink-400';
    } else if (type === 'short') {
      label = 'Short';
      colorClass = 'bg-red-100 text-red-700 dark:bg-red-950/30 dark:text-red-400';
    } else if (type === 'video') {
      label = 'Video';
      colorClass = 'bg-blue-100 text-blue-700 dark:bg-blue-950/30 dark:text-blue-400';
    } else if (type === 'story') {
      label = 'Story';
      colorClass = 'bg-amber-100 text-amber-700 dark:bg-amber-950/30 dark:text-amber-400';
    } else if (type === 'community_post') {
      label = 'Community';
      colorClass = 'bg-violet-100 text-violet-700 dark:bg-violet-950/30 dark:text-violet-400';
    } else {
      return null;
    }
    
    return (
      <span className={`px-2 py-0.5 rounded-md text-[9px] font-mono font-black uppercase tracking-wider ${colorClass}`}>
        {label}
      </span>
    );
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      whileHover={{ y: -5, boxShadow: '0 20px 25px -5px rgb(0 0 0 / 0.05), 0 8px 10px -6px rgb(0 0 0 / 0.05)' }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
      onClick={() => onViewDetails && onViewDetails(post)}
      className="bg-white dark:bg-[#0c0c0e] border border-slate-200/60 dark:border-white/5 rounded-2xl overflow-hidden shadow-xs relative flex flex-col justify-between cursor-pointer"
      id={`post-card-${post.id}`}
    >
      <div>
        {/* Card Header Profile Icons and Status badge */}
        <div className="p-4 flex items-center justify-between border-b border-slate-50 dark:border-white/5 bg-slate-50/20 dark:bg-white/3">
          <div className="flex items-center space-x-1.5">
            {post.platforms.filter(plat => plat !== 'twitter').map((platform) => {
              const targets = (post as any).targets || [];
              const target = targets.find((t: any) => t.platform === platform);
              const platformPostId = target?.platformPostId;

              // Helper to resolve URL depending on whether it is direct URL or segment ID
              const getTargetUrl = () => {
                if (!platformPostId) return null;
                if (platformPostId.startsWith('http://') || platformPostId.startsWith('https://')) {
                  return platformPostId;
                }
                switch (platform) {
                  case 'linkedin':
                    return `https://www.linkedin.com/feed/update/urn:li:share:${platformPostId}`;
                  case 'instagram':
                    return `https://www.instagram.com/p/${platformPostId}`;
                  case 'facebook':
                    return `https://www.facebook.com/${platformPostId}`;
                  case 'youtube':
                    return `https://www.youtube.com/watch?v=${platformPostId}`;
                  default:
                    return null;
                }
              };

              const targetUrl = getTargetUrl();

              if (post.status === 'published' && targetUrl) {
                return (
                  <a
                    key={platform}
                    href={targetUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="hover:scale-110 active:scale-95 transition cursor-pointer shrink-0 inline-block focus:outline-hidden"
                    title={`View published post on ${platform}`}
                  >
                    {getPlatformIcon(platform)}
                  </a>
                );
              }

              return getPlatformIcon(platform);
            })}
          </div>
          
          <div className="flex items-center space-x-2">
            {getFormatBadge()}
            <StatusBadge status={post.status} />
          </div>
        </div>

        {/* Card Media Preview (if attached) */}
        {post.mediaUrl && (
          <div 
            onClick={(e) => {
              if (isVideo) {
                e.stopPropagation();
                handlePlayToggle(e);
              }
            }}
            className="relative aspect-video w-full overflow-hidden bg-slate-100 dark:bg-zinc-900 border-b border-slate-101 dark:border-white/5 group"
          >
            {isVideo ? (
              <div className="relative w-full h-full bg-slate-900">
                {videoPosterUrl && !isPlaying ? (
                  <img
                    src={videoPosterUrl}
                    alt="Video cover"
                    className="w-full h-full object-cover select-none"
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    onError={() => setPosterError(true)}
                  />
                ) : (
                  <video
                    ref={videoRef}
                    src={getVideoPreviewSrc(post.mediaUrl, Boolean(videoPosterUrl))}
                    poster={videoPosterUrl}
                    autoPlay={isPlaying}
                    playsInline
                    loop
                    muted={isMuted}
                    onLoadedMetadata={handleVideoFirstFrameSeek}
                    className="w-full h-full object-cover select-none"
                    preload="auto"
                  />
                )}
                
                {/* Play/Pause Overlay in center */}
                <div 
                  onClick={(e) => {
                    e.stopPropagation();
                    if (videoPosterUrl && !isPlaying) {
                      setIsPlaying(true);
                      requestAnimationFrame(() => {
                        videoRef.current?.play().catch(err => console.warn(err));
                      });
                    } else {
                      handlePlayToggle(e);
                    }
                  }}
                  className={`absolute inset-0 flex items-center justify-center bg-gradient-to-t from-black/45 via-black/15 to-transparent transition duration-200 cursor-pointer ${
                    isPlaying ? 'opacity-0 group-hover:opacity-100' : 'opacity-100'
                  }`}
                >
                  <button
                    type="button"
                    aria-label={isPlaying ? 'Pause video' : 'Play video'}
                    className="p-3 rounded-full bg-white/25 backdrop-blur-md text-white border border-white/30 shadow-lg hover:scale-110 active:scale-95 transition"
                  >
                    {isPlaying ? <Pause className="w-5 h-5 fill-white text-white" /> : <Play className="w-5 h-5 fill-white text-white ml-0.5" />}
                  </button>
                </div>

                {/* Video badge in top-left */}
                {!isPlaying && (
                  <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-black/55 backdrop-blur-xs text-[9px] font-mono font-bold uppercase tracking-wider text-white border border-white/15">
                    Video
                  </span>
                )}

                {/* Mute/Unmute in corner */}
                {isPlaying && (
                  <button
                    type="button"
                    onClick={handleMuteToggle}
                    className="absolute bottom-2.5 right-2 text-white bg-black/60 hover:bg-black/80 backdrop-blur-xs p-1.5 rounded-lg border border-white/10 opacity-0 group-hover:opacity-100 transition z-10 cursor-pointer"
                  >
                    {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  </button>
                )}
              </div>
            ) : imgError ? (
              <div className="w-full h-full flex flex-col items-center justify-center bg-slate-100 dark:bg-zinc-900 text-slate-400 dark:text-zinc-500 p-4 text-center">
                <Globe className="w-6 h-6 mb-1.5 opacity-60" />
                <span className="text-[11px] font-bold">Image preview unavailable</span>
              </div>
            ) : (
              <img 
                src={post.mediaUrl} 
                alt="Social Media Asset" 
                className="w-full h-full object-cover select-none transition-transform duration-300 hover:scale-105 animate-fade-in" 
                loading="lazy"
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
              />
            )}
          </div>
        )}

        {/* Card Main Body Content text content */}
        <div className="p-4">
          <p className="text-xs sm:text-[13px] text-slate-700 dark:text-zinc-300 font-sans leading-relaxed tracking-normal line-clamp-4">
            {post.content}
          </p>

          {/* Social Platform Performance Indicator if Published */}
          {post.status === 'published' && post.engagement && (
            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-white/5 flex items-center gap-3 text-[10px] sm:text-xs font-mono font-bold text-slate-500 dark:text-zinc-400">
              <span className="flex items-center space-x-1">
                <TrendingUp className="w-3.5 h-3.5 text-emerald-500" />
                <span className="text-emerald-555 dark:text-emerald-400">{(post.engagement.likes + post.engagement.shares + post.engagement.comments).toLocaleString()} engagements</span>
              </span>
              <span className="w-1.5 h-1.5 rounded-full bg-slate-200 dark:bg-zinc-800" />
              <span>{post.engagement.impressions.toLocaleString()} views</span>
            </div>
          )}
        </div>
      </div>

      {/* Footer Details and Dropdowns Actions row */}
      <div 
        onClick={(e) => e.stopPropagation()} 
        className="p-4 pt-2 border-t border-slate-101 dark:border-white/5 bg-slate-50/10 dark:bg-white/2 flex items-center justify-between mt-auto"
      >
        <div className="flex items-center space-x-1.5 text-slate-400 dark:text-zinc-500">
          <Calendar className="w-3.5 h-3.5 text-slate-401 shrink-0" />
          <span className="text-[10px] font-mono leading-none tracking-tight">
            {post.status === 'published' ? 'Published' : 'Starts'}: {formatScheduledTime(post.scheduledTime)}
          </span>
        </div>

        {/* Dropdowns controls */}
        <div className="relative">
          <button
            onClick={() => setShowActions(!showActions)}
            id={`post-card-actions-btn-${post.id}`}
            className="p-1.5 rounded-lg border border-slate-200 dark:border-white/10 text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-zinc-900 transition shrink-0 cursor-pointer"
          >
            <MoreHorizontal className="w-4 h-4" />
          </button>

          <AnimatePresence>
            {showActions && (
              <>
                <div 
                  className="fixed inset-0 z-40 pointer-events-auto cursor-pointer" 
                  onClick={() => setShowActions(false)} 
                />
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 10 }}
                  transition={{ duration: 0.15 }}
                  className="absolute right-0 bottom-full mb-2 w-40 bg-white dark:bg-[#111114] border border-slate-200 dark:border-white/10 rounded-xl shadow-xl p-1.5 z-50 text-left"
                >
                  {onEdit && (
                    <button
                      onClick={() => { onEdit(post); setShowActions(false); }}
                      className="w-full text-left p-2 rounded-lg text-xs font-semibold text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-white/5 flex items-center space-x-2 cursor-pointer transition"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-slate-400" />
                      <span>Edit Post</span>
                    </button>
                  )}
                  {onReschedule && post.status !== 'published' && (
                    <button
                      onClick={() => { onReschedule(post); setShowActions(false); }}
                      className="w-full text-left p-2 rounded-lg text-xs font-semibold text-slate-705 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-white/5 flex items-center space-x-2 cursor-pointer transition"
                    >
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      <span>Reschedule</span>
                    </button>
                  )}
                  {onDelete && (
                    <button
                      onClick={() => { onDelete(post.id); setShowActions(false); }}
                      className="w-full text-left p-2 rounded-lg text-xs font-bold text-red-500 hover:bg-red-50/50 dark:hover:bg-red-950/20 flex items-center space-x-2 cursor-pointer transition"
                    >
                      <Trash2 className="w-3.5 h-3.5 text-red-500" />
                      <span>Delete Post</span>
                    </button>
                  )}
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.div>
  );
}
