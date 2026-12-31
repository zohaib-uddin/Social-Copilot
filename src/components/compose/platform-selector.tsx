import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Check,
  Globe,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Lock,
} from 'lucide-react';
import { FacebookIcon, TiktokIcon, YouTubeIcon, InstagramIcon, LinkedInIcon } from '../posts/post-detail-modal';

export interface SocialNetwork {
  id: string;
  name: string;
  handle: string;
  platform: string;
  isConnected: boolean;
  avatarUrl?: string;
  dbDetails?: any;
}

interface PlatformSelectorProps {
  selectedPlatforms: string[];
  onTogglePlatform: (platformId: string) => void;
  platformsList: SocialNetwork[];
  onConnectPlatform: (platformId: string) => void;
}

const iconMap: Record<string, React.ReactNode> = {
  linkedin: <LinkedInIcon className="w-3.5 h-3.5 text-[#0A66C2]" />,
  instagram: <InstagramIcon className="w-3.5 h-3.5 text-pink-500" />,
  youtube: <YouTubeIcon className="w-3.5 h-3.5 text-red-600" />,
  facebook: <FacebookIcon className="w-3.5 h-3.5 text-blue-700" />,
  facebook_profile: <Globe className="w-3.5 h-3.5 text-violet-600" />,
  tiktok: <TiktokIcon className="w-3.5 h-3.5 text-black dark:text-white" />,
  pinterest: <Globe className="w-3.5 h-3.5 text-red-500" />,
};

export default function PlatformSelector({
  selectedPlatforms,
  onTogglePlatform,
  platformsList,
}: PlatformSelectorProps) {
  const [isOpen, setIsOpen] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const facebookPages = platformsList.filter((p) => p.platform === 'facebook' && p.isConnected);
  const instagramAccounts = platformsList.filter((p) => p.platform === 'instagram' && p.isConnected);
  const facebookProfiles = platformsList.filter((p) => p.platform === 'facebook_profile' && p.isConnected);
  const otherAccounts = platformsList.filter(
    (p) =>
      p.platform !== 'facebook_profile' &&
      p.platform !== 'facebook' &&
      p.platform !== 'instagram' &&
      p.isConnected
  );

  // Show selectable channels first (FB Pages, IG, YouTube, TikTok, LinkedIn), then disabled FB Profile at end
  const orderedAccounts = [
    ...facebookPages,
    ...instagramAccounts,
    ...otherAccounts,
    ...facebookProfiles,
  ];

  // Only selectable Meta destinations (FB Pages + IG Business). Personal FB Profile is view-only on Compose.
  const metaAccountIds = [...facebookPages, ...instagramAccounts].map((p) => p.id);
  const totalConnected = orderedAccounts.length;
  const selectedMetaCount = selectedPlatforms.filter((id) => metaAccountIds.includes(id)).length;
  const totalMetaCount = metaAccountIds.length;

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
    const timer = setTimeout(updateScrollArrows, 120);
    return () => {
      window.removeEventListener('resize', handleResize);
      if (observer) observer.disconnect();
      clearTimeout(timer);
    };
  }, [orderedAccounts.length, isOpen, updateScrollArrows]);

  const scrollByAmount = (direction: 'left' | 'right') => {
    const el = scrollRef.current;
    if (!el) return;
    const offset = Math.max(220, el.clientWidth * 0.65);
    el.scrollBy({
      left: direction === 'left' ? -offset : offset,
      behavior: 'smooth',
    });
  };

  const handleToggleSelectAllMeta = () => {
    const allMetaSelected = selectedMetaCount === totalMetaCount && totalMetaCount > 0;
    if (allMetaSelected) {
      metaAccountIds.forEach((id) => {
        if (selectedPlatforms.includes(id)) {
          onTogglePlatform(id);
        }
      });
    } else {
      metaAccountIds.forEach((id) => {
        if (!selectedPlatforms.includes(id)) {
          onTogglePlatform(id);
        }
      });
    }
  };

  const renderAccountCard = (acct: SocialNetwork) => {
    const isPersonalProfile = acct.platform === 'facebook_profile';
    const isSelected = !isPersonalProfile && selectedPlatforms.includes(acct.id);
    const platformLabel = isPersonalProfile
      ? 'FB Profile'
      : acct.platform === 'facebook'
        ? 'FB Page'
        : acct.platform.toUpperCase();

    const displayName = acct.dbDetails?.displayName || acct.dbDetails?.accountName || acct.name;
    const rawHandle = acct.dbDetails?.customUrl || acct.handle || '';
    const formattedHandle = rawHandle
      ? rawHandle.startsWith('http') || rawHandle.startsWith('@')
        ? rawHandle
        : `@${rawHandle}`
      : isPersonalProfile
        ? 'Personal Timeline'
        : '';

    const badgeColor = isPersonalProfile
      ? 'bg-slate-200 dark:bg-zinc-800 text-slate-500 dark:text-zinc-400'
      : acct.platform === 'facebook'
        ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400'
        : acct.platform === 'instagram'
          ? 'bg-pink-500/10 text-pink-600 dark:text-pink-400'
          : acct.platform === 'youtube'
            ? 'bg-red-500/10 text-red-600 dark:text-red-400'
            : acct.platform === 'tiktok'
              ? 'bg-slate-200 dark:bg-white/10 text-slate-800 dark:text-white'
              : 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400';

    return (
      <div
        key={acct.id}
        onClick={isPersonalProfile ? undefined : () => onTogglePlatform(acct.id)}
        aria-disabled={isPersonalProfile}
        title={
          isPersonalProfile
            ? 'Facebook personal profiles cannot be published to via Meta Graph API. Please select a Facebook Page instead.'
            : `${displayName} (${platformLabel})`
        }
        className={`shrink-0 w-[215px] sm:w-[235px] flex items-center justify-between gap-2.5 p-3 rounded-xl border transition-all select-none snap-start ${
          isPersonalProfile
            ? 'border-slate-200/70 dark:border-white/5 bg-slate-100/70 dark:bg-zinc-900/25 opacity-60 cursor-not-allowed'
            : isSelected
              ? 'border-violet-500 bg-violet-600/5 dark:bg-violet-500/10 text-slate-900 dark:text-zinc-100 shadow-xs ring-1 ring-violet-500/30 cursor-pointer'
              : 'border-slate-200/70 dark:border-white/10 bg-slate-50/70 dark:bg-zinc-900/40 hover:border-violet-400/50 dark:hover:border-violet-500/40 cursor-pointer'
        }`}
      >
        <div className="flex items-center space-x-2.5 min-w-0 flex-1">
          <div className="relative shrink-0">
            {acct.avatarUrl || acct.dbDetails?.avatarUrl ? (
              <img
                src={acct.avatarUrl || acct.dbDetails?.avatarUrl}
                alt={displayName}
                className={`w-9 h-9 rounded-xl object-cover border border-slate-200 dark:border-white/10 ${
                  isPersonalProfile ? 'grayscale-[35%]' : ''
                }`}
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="w-9 h-9 rounded-xl bg-violet-100 dark:bg-violet-950/40 border border-violet-500/10 text-violet-700 dark:text-violet-300 flex items-center justify-center font-bold text-xs shrink-0 font-mono">
                {displayName.substring(0, 2).toUpperCase()}
              </div>
            )}
            <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-md bg-white dark:bg-zinc-900 p-0.5 shadow-xs flex items-center justify-center border border-slate-200/60 dark:border-white/10">
              {iconMap[acct.platform] || <Globe className="w-3 h-3" />}
            </div>
          </div>

          <div className="min-w-0 leading-tight flex-1">
            <span className="block text-[11px] font-bold truncate text-slate-900 dark:text-white">
              {displayName}
            </span>
            <div className="flex items-center gap-1 mt-0.5 flex-wrap">
              <span className={`px-1 py-0.5 rounded-xs text-[7px] font-mono font-black uppercase leading-none ${badgeColor}`}>
                {platformLabel}
              </span>
              {isPersonalProfile && (
                <span className="inline-flex items-center gap-0.5 px-1 py-0.5 rounded-xs text-[7px] font-mono font-bold uppercase leading-none bg-amber-500/15 text-amber-700 dark:text-amber-400">
                  <Lock className="w-2 h-2" />
                  View Only
                </span>
              )}
            </div>
            {formattedHandle && (
              <span className="block text-[9px] text-slate-400 font-mono truncate mt-0.5">
                {formattedHandle}
              </span>
            )}
          </div>
        </div>

        {isPersonalProfile ? (
          <div className="w-5 h-5 rounded-full border border-slate-300 dark:border-white/10 bg-slate-200/70 dark:bg-zinc-800 flex items-center justify-center shrink-0">
            <Lock className="w-2.5 h-2.5 text-slate-400" />
          </div>
        ) : (
          <div
            className={`w-5 h-5 rounded-full border flex items-center justify-center transition-all shrink-0 ${
              isSelected
                ? 'bg-violet-600 border-violet-600 text-white'
                : 'border-slate-300 dark:border-white/15 bg-white dark:bg-transparent'
            }`}
          >
            {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#151518] border border-slate-200/50 dark:border-white/10 shadow-sm space-y-3.5"
      id="target-platforms-container"
    >
      {/* Top Action Bar */}
      <div
        className="flex items-center justify-between gap-2 cursor-pointer"
        onClick={() => setIsOpen(!isOpen)}
      >
        <div className="flex items-center space-x-2.5 min-w-0">
          <div className="p-2 rounded-xl bg-violet-500/10 text-violet-600 dark:text-violet-400 shrink-0">
            <Globe className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
          </div>
          <div className="min-w-0">
            <h3 className="font-display font-bold text-xs text-slate-900 dark:text-zinc-200 uppercase tracking-widest leading-none truncate">
              Publish Destinations
            </h3>
            <p className="text-[10px] text-slate-500 dark:text-zinc-400 mt-1 truncate">
              Scroll left or right to select connected accounts
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2 shrink-0">
          {selectedPlatforms.length > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-violet-500/15 text-violet-600 dark:text-violet-400 text-[10px] font-black">
              {selectedPlatforms.length} active
            </span>
          )}
          <button
            type="button"
            aria-label={isOpen ? 'Collapse destinations' : 'Expand destinations'}
            className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-white/5 transition-all"
          >
            {isOpen ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
          </button>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden space-y-3 pt-1"
          >
            {totalConnected === 0 ? (
              <div className="text-slate-500 dark:text-zinc-400 py-4 flex flex-wrap items-center gap-1.5 text-[11px] font-medium leading-normal">
                <Globe className="w-4 h-4 text-slate-400" />
                <span>No connected channels available. Link your accounts first in the</span>
                <a href="/accounts" className="text-violet-600 dark:text-violet-400 font-extrabold hover:underline">
                  Connected Accounts tab
                </a>
              </div>
            ) : (
              <>
                {/* Helper header row: Select All Meta + Scroll Controls */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
                  <div className="flex items-center gap-2 text-[10px] text-slate-500 dark:text-zinc-400 font-mono">
                    <Sparkles className="w-3.5 h-3.5 text-violet-500 shrink-0" />
                    <span className="font-bold uppercase tracking-wider">
                      {totalConnected} Connected
                    </span>
                    {totalMetaCount > 0 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleToggleSelectAllMeta();
                        }}
                        className="ml-1 px-2 py-0.5 rounded-md bg-violet-500/10 text-violet-600 dark:text-violet-400 hover:bg-violet-500/20 font-black transition cursor-pointer"
                      >
                        {selectedMetaCount === totalMetaCount ? 'Deselect All Meta' : 'Select All Meta'}
                      </button>
                    )}
                  </div>

                  {/* Desktop/Mobile Arrow Scroll Controls */}
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => scrollByAmount('left')}
                      disabled={!canScrollLeft}
                      aria-label="Scroll accounts left"
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-zinc-900 text-slate-600 dark:text-zinc-300 hover:bg-violet-50 hover:text-violet-600 hover:border-violet-300 dark:hover:bg-violet-500/10 dark:hover:text-violet-300 disabled:opacity-35 disabled:cursor-not-allowed transition cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollByAmount('right')}
                      disabled={!canScrollRight}
                      aria-label="Scroll accounts right"
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-zinc-900 text-slate-600 dark:text-zinc-300 hover:bg-violet-50 hover:text-violet-600 hover:border-violet-300 dark:hover:bg-violet-500/10 dark:hover:text-violet-300 disabled:opacity-35 disabled:cursor-not-allowed transition cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Single-Row Horizontal Scrollable Accounts Carousel */}
                <div className="relative group">
                  {/* Left floating scroll arrow */}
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
                    className="flex flex-nowrap items-stretch gap-2.5 overflow-x-auto scroll-smooth snap-x snap-mandatory pb-2 px-0.5 [scrollbar-width:thin]"
                  >
                    {orderedAccounts.map(renderAccountCard)}
                  </div>

                  {/* Right floating scroll arrow */}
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

                {facebookProfiles.length > 0 && (
                  <p className="text-[9.5px] text-amber-700 dark:text-amber-400/90 flex items-center gap-1.5 pt-0.5">
                    <Lock className="w-3 h-3 shrink-0" />
                    <span>Personal Facebook Profile is view-only on Create Post (Meta API only supports publishing to Facebook Pages).</span>
                  </p>
                )}
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
