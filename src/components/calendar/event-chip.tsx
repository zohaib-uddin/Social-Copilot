import React from 'react';
import { Twitter, Linkedin, Instagram, Facebook, Share2 } from 'lucide-react';
import { Post } from '../../types';

interface EventChipProps {
  post: Post;
  onClick: (e: any) => void;
  key?: React.Key | string | number;
}

export default function EventChip({ post, onClick }: EventChipProps) {
  // Helper to resolve colors and icon elements for platforms
  const getPlatformChipStyle = (platform: string) => {
    switch (platform) {
      case 'twitter':
        return {
          bg: 'bg-zinc-900/10 dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50 border-zinc-900/30 dark:border-white/10 hover:bg-zinc-200/50',
          dotBg: 'bg-zinc-950 dark:bg-white',
          icon: <Twitter className="w-2.5 h-2.5" />
        };
      case 'linkedin':
        return {
          bg: 'bg-sky-50 dark:bg-sky-950/20 text-[#004182] dark:text-sky-350 border-sky-200 dark:border-sky-900/40 hover:bg-sky-100/50',
          dotBg: 'bg-[#0A66C2]',
          icon: <Linkedin className="w-2.5 h-2.5" />
        };
      case 'instagram':
        return {
          bg: 'bg-fuchsia-50 dark:bg-fuchsia-950/20 text-fuchsia-805 dark:text-fuchsia-350 border-fuchsia-200 dark:border-fuchsia-900/40 hover:bg-fuchsia-100/50',
          dotBg: 'bg-pink-500',
          icon: <Instagram className="w-2.5 h-2.5" />
        };
      case 'facebook':
        return {
          bg: 'bg-blue-50 dark:bg-blue-950/20 text-blue-805 dark:text-blue-355 border-blue-200 dark:border-blue-900/40 hover:bg-blue-100/50',
          dotBg: 'bg-[#1877F2]',
          icon: <Facebook className="w-2.5 h-2.5" />
        };
      default:
        return {
          bg: 'bg-violet-50 dark:bg-violet-950/20 text-violet-805 dark:text-violet-350 border-violet-200 dark:border-violet-900/40 hover:bg-violet-100/50',
          dotBg: 'bg-violet-600',
          icon: <Share2 className="w-2.5 h-2.5" />
        };
    }
  };

  const primaryPlatform = post.platforms[0] || 'twitter';
  const style = getPlatformChipStyle(primaryPlatform);

  return (
    <button
      onClick={(e) => {
        e.stopPropagation();
        onClick(e);
      }}
      id={`event-chip-${post.id}`}
      className={`w-full text-left p-1 sm:p-1.5 rounded-lg border text-[10px] leading-tight font-sans transition-all flex items-center space-x-1.5 truncate shadow-2xs select-none cursor-pointer duration-150 transform hover:-translate-y-[0.5px] ${style.bg}`}
    >
      <div className="shrink-0 flex items-center justify-center opacity-85">
        {style.icon}
      </div>
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${
        post.status === 'published' ? 'bg-emerald-500' :
        post.status === 'failed' ? 'bg-rose-500 animate-pulse' :
        post.status === 'scheduled' ? 'bg-amber-500' :
        'bg-slate-400'
      }`} title={`Campaign State: ${post.status}`} />
      <span className="truncate flex-1 font-medium select-none">
        {post.content}
      </span>
      {post.platforms.length > 1 && (
        <span className="text-[7.5px] shrink-0 font-bold bg-white/60 dark:bg-black/30 px-1 py-0.5 rounded text-[8px] transform scale-90">
          +{post.platforms.length - 1}
        </span>
      )}
    </button>
  );
}
