import React, { useRef, useState, useEffect, useCallback } from 'react';
import {
  Twitter,
  Linkedin,
  Instagram,
  Youtube,
  Send,
  Check,
  Globe,
  Info,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

export interface SocialNetwork {
  id: string;
  name: string;
  handle: string;
  platform: 'twitter' | 'linkedin' | 'instagram' | 'youtube' | 'facebook' | 'tiktok' | 'pinterest';
  isConnected: boolean;
  avatarUrl?: string;
  dbDetails?: any;
}

interface PlatformSelectorProps {
  selectedPlatforms: string[];
  onTogglePlatform: (platformId: string) => void;
  platformsList: SocialNetwork[];
  onConnectPlatform: (platformId: string) => void;
  onViewChannelDetails?: (platform: SocialNetwork) => void;
}

const iconMap = {
  twitter: <Twitter className="w-4 h-4 text-sky-505" />,
  linkedin: <Linkedin className="w-4 h-4 text-blue-650" />,
  instagram: <Instagram className="w-4 h-4 text-pink-505" />,
  youtube: <Youtube className="w-4 h-4 text-red-650" />,
  facebook: <Globe className="w-4 h-4 text-blue-705" />,
  tiktok: <Send className="w-4 h-4 text-black dark:text-white" />,
  pinterest: <Globe className="w-4 h-4 text-red-505" />,
};

export default function PlatformSelector({
  selectedPlatforms,
  onTogglePlatform,
  platformsList,
  onViewChannelDetails,
}: PlatformSelectorProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const connectedPlatforms = platformsList.filter((p) => p.isConnected);

  const updateScrollArrows = useCallback(() => {
    const el = scrollRef.current;
    if (!el) {
      setCanScrollLeft(false);
      setCanScrollRight(false);
      return;
    }
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    updateScrollArrows();
    const el = scrollRef.current;
    if (!el) return;

    const handleResize = () => updateScrollArrows();
    window.addEventListener('resize', handleResize);

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(handleResize);
      observer.observe(el);
    }

    const timer = setTimeout(updateScrollArrows, 150);
    return () => {
      window.removeEventListener('resize', handleResize);
      if (observer) observer.disconnect();
      clearTimeout(timer);
    };
  }, [connectedPlatforms.length, updateScrollArrows]);

  const scrollByAmount = (direction: 'left' | 'right') => {
    const el = scrollRef.current;
    if (!el) return;
    const offset = Math.max(240, el.clientWidth * 0.65);
    el.scrollBy({
      left: direction === 'left' ? -offset : offset,
      behavior: 'smooth',
    });
  };

  return (
    <div className="p-6 rounded-2xl glass-card border border-slate-200/40 dark:border-white/10 shadow-sm space-y-4" id="target-platforms-container">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-display font-bold text-xs text-slate-400 dark:text-zinc-505 uppercase tracking-wider">Target Platforms</h3>
          <p className="text-[11px] text-slate-505 dark:text-zinc-400 mt-0.5 font-sans">Choose where you want to dispatch your campaign content</p>
        </div>

        {connectedPlatforms.length > 0 && (
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => scrollByAmount('left')}
              disabled={!canScrollLeft}
              aria-label="Scroll accounts left"
              title="Scroll Left"
              className="p-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-zinc-900 text-slate-700 dark:text-zinc-200 hover:bg-violet-50 hover:text-violet-600 hover:border-violet-300 dark:hover:bg-violet-500/10 dark:hover:text-violet-300 disabled:opacity-35 disabled:cursor-not-allowed transition cursor-pointer shadow-xs"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollByAmount('right')}
              disabled={!canScrollRight}
              aria-label="Scroll accounts right"
              title="Scroll Right"
              className="p-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-zinc-900 text-slate-700 dark:text-zinc-200 hover:bg-violet-50 hover:text-violet-600 hover:border-violet-300 dark:hover:bg-violet-500/10 dark:hover:text-violet-300 disabled:opacity-35 disabled:cursor-not-allowed transition cursor-pointer shadow-xs"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      <div className="relative group">
        {canScrollLeft && (
          <button
            type="button"
            onClick={() => scrollByAmount('left')}
            aria-label="Previous accounts"
            className="flex items-center justify-center absolute left-1 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-white/95 dark:bg-zinc-900/95 border border-slate-200 dark:border-white/15 shadow-lg text-slate-700 dark:text-white hover:scale-105 hover:text-violet-600 transition cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        )}

        <div
          ref={scrollRef}
          onScroll={updateScrollArrows}
          className="flex items-center space-x-3 overflow-x-auto scroll-smooth pb-2 px-0.5 [scrollbar-width:thin]"
          id="platform-chips-scroll-row"
        >
          {connectedPlatforms.length === 0 ? (
            <div className="text-slate-400 dark:text-zinc-500 py-3 px-1 text-xs font-semibold flex items-center space-x-2">
              <Globe className="w-4 h-4 text-slate-400 animate-pulse" />
              <span>No connected channels available. Connect accounts first in the dashboard.</span>
            </div>
          ) : (
            connectedPlatforms.map((plat) => {
              const isSelected = selectedPlatforms.includes(plat.id);

              return (
                <div
                  key={plat.id}
                  className={`flex-shrink-0 flex items-center justify-between p-3.5 rounded-2xl border transition-all select-none ${
                    isSelected
                      ? 'border-violet-500 bg-violet-600/10 shadow-md shadow-violet-500/5 ring-1 ring-violet-500/30'
                      : 'border-slate-200 dark:border-white/10 bg-white dark:bg-zinc-900/50 hover:border-slate-300 dark:hover:border-white/25 cursor-pointer shadow-xs'
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    {/* Selectable click zone */}
                    <div className="flex items-center space-x-3 cursor-pointer" onClick={() => onTogglePlatform(plat.id)}>
                      <div className="relative w-10 h-10 rounded-xl overflow-hidden shrink-0 border border-slate-200 dark:border-white/10 shadow-xs flex items-center justify-center bg-white dark:bg-zinc-900">
                        {plat.dbDetails?.avatarUrl || plat.avatarUrl ? (
                          <img
                            src={plat.dbDetails?.avatarUrl || plat.avatarUrl}
                            alt={plat.dbDetails?.accountName || plat.name}
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          iconMap[plat.platform]
                        )}
                        <div className="absolute -bottom-1 -right-1 w-4.5 h-4.5 rounded-lg bg-white dark:bg-zinc-950 p-0.5 border border-slate-200 dark:border-zinc-800 flex items-center justify-center">
                          {iconMap[plat.platform]}
                        </div>
                      </div>

                      <div className="flex flex-col space-y-0.5">
                        <span className="block text-[11px] font-extrabold text-slate-900 dark:text-white leading-tight">
                          {plat.dbDetails?.accountName || plat.name}
                        </span>
                        <span className="block text-[9px] text-slate-400 dark:text-zinc-500 font-mono truncate max-w-[100px] leading-tight">
                          {plat.dbDetails?.customUrl || plat.handle}
                        </span>
                        {/* Connected badge */}
                        <span className="inline-flex mt-0.5 items-center w-max px-1.5 py-0.5 rounded-md bg-emerald-500/10 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-[8px] font-black uppercase tracking-wider leading-none">
                          <span className="w-1 h-1 rounded-full bg-emerald-550 dark:bg-emerald-400 mr-1 animate-pulse" />
                          Connected
                        </span>
                      </div>

                      <div className={`ml-2 w-5 h-5 rounded-full border flex items-center justify-center transition-all ${
                        isSelected
                          ? 'bg-violet-600 border-violet-600 text-white'
                          : 'border-slate-300 dark:border-white/15'
                      }`}>
                        {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                      </div>
                    </div>

                    {/* View Stats detail info button */}
                    <button
                      type="button"
                      onClick={() => onViewChannelDetails?.(plat)}
                      className="p-1 px-1.5 ml-1 rounded-lg border border-slate-100 dark:border-white/5 hover:bg-slate-50 dark:hover:bg-white/5 text-slate-400 dark:text-zinc-550 hover:text-slate-800 dark:hover:text-white transition cursor-pointer"
                      title="Channel Info & Analytics Summary"
                    >
                      <Info className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {canScrollRight && (
          <button
            type="button"
            onClick={() => scrollByAmount('right')}
            aria-label="Next accounts"
            className="flex items-center justify-center absolute right-1 top-1/2 -translate-y-1/2 z-10 w-8 h-8 rounded-full bg-white/95 dark:bg-zinc-900/95 border border-slate-200 dark:border-white/15 shadow-lg text-slate-700 dark:text-white hover:scale-105 hover:text-violet-600 transition cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
}
