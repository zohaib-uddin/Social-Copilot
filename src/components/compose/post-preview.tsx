import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Twitter, 
  Linkedin, 
  Instagram, 
  Youtube, 
  Heart, 
  MessageCircle, 
  Share2, 
  Repeat2, 
  Play, 
  Smartphone, 
  Wifi, 
  Battery, 
  Volume2, 
  Globe, 
  User, 
  Eye, 
  ThumbsUp, 
  ThumbsDown, 
  MessageSquare,
  Sparkles
} from 'lucide-react';

interface PostPreviewProps {
  content: string;
  mediaUrl: string | null;
  selectedPlatformIds: string[];
  userName?: string;
  avatarUrl?: string;
  postType?: string;
  connectedPlatforms?: string[];
  platformsList?: Array<{
    id: string;
    name: string;
    handle: string;
    platform: string;
    isConnected: boolean;
    avatarUrl: string;
    dbDetails?: any;
  }>;
}

export default function PostPreview({
  content,
  mediaUrl,
  selectedPlatformIds,
  userName = "Ryan Son",
  avatarUrl,
  postType = "community",
  platformsList = [],
}: PostPreviewProps) {
  const [activePreviewTab, setActivePreviewTab] = useState<'single' | 'all'>('single');
  const [activeSinglePlatform, setActiveSinglePlatform] = useState<'twitter' | 'linkedin' | 'instagram' | 'youtube' | 'facebook' | 'tiktok'>('twitter');

  // Compute available platforms based ONLY on those selected
  const selectedPlatforms = React.useMemo(() => {
    const selectedList = platformsList.filter(p => selectedPlatformIds.includes(p.id));
    const platforms = selectedList.map(p => {
      let plat = p.platform;
      if (plat === 'facebook_profile') plat = 'facebook';
      return plat;
    });
    return Array.from(new Set(platforms)) as Array<'twitter' | 'linkedin' | 'instagram' | 'youtube' | 'facebook' | 'tiktok'>;
  }, [selectedPlatformIds, platformsList]);

  const availablePlatforms = selectedPlatforms.length > 0 
    ? selectedPlatforms 
    : (['twitter', 'linkedin', 'facebook', 'instagram', 'youtube', 'tiktok'] as const);

  // Auto-switch preview tab to the newly selected platform
  React.useEffect(() => {
    if (selectedPlatformIds.length > 0) {
      const firstId = selectedPlatformIds[selectedPlatformIds.length - 1];
      const selectedAccount = platformsList.find(p => p.id === firstId);
      if (selectedAccount) {
        let platformKey = selectedAccount.platform;
        if (platformKey === 'facebook_profile') platformKey = 'facebook';
        if (['twitter', 'linkedin', 'instagram', 'youtube', 'facebook', 'tiktok'].includes(platformKey)) {
          setActiveSinglePlatform(platformKey as any);
        }
      }
    }
  }, [selectedPlatformIds, platformsList]);

  // Ensure activeSinglePlatform is within availablePlatforms
  React.useEffect(() => {
    if (availablePlatforms.length > 0 && !availablePlatforms.includes(activeSinglePlatform)) {
      setActiveSinglePlatform(availablePlatforms[0]);
    }
  }, [availablePlatforms, activeSinglePlatform]);

  // Dynamically resolve avatar and name for active single platform tab
  const getPlatformDetails = (plat: 'twitter' | 'linkedin' | 'instagram' | 'youtube' | 'facebook' | 'tiktok') => {
    // 1. Search if any selected account has this platform
    const selectedOfPlat = platformsList.find(p => selectedPlatformIds.includes(p.id) && (
      (plat === 'facebook' && (p.platform === 'facebook' || p.platform === 'facebook_profile')) ||
      (plat === p.platform)
    ));
    if (selectedOfPlat) return selectedOfPlat;

    // 2. Fallback to any connected account of this platform
    const connectedOfPlat = platformsList.find(p => p.platform === plat || (plat === 'facebook' && p.platform === 'facebook_profile'));
    if (connectedOfPlat) return connectedOfPlat;

    // 3. System default fallback
    return {
      name: userName,
      avatarUrl: avatarUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(userName)}&background=7c3aed&color=fff&bold=true`,
      platform: plat,
    };
  };

  const currentPlatDets = getPlatformDetails(activeSinglePlatform);
  const activeName = currentPlatDets.name;
  const activeAvatar = currentPlatDets.avatarUrl;
  const isActivePlatProfile = currentPlatDets.platform === 'facebook_profile';

  const defaultTextPrompt = "Type some draft copy on the left pane or ask Copilot to populate... Your interactive real-time visual mockup preview will render here!";

  // Detect content sections
  let previewTitle = "";
  let previewDescription = "";
  if (content && content.includes("📌 Title:")) {
    const titleRegex = /📌 Title:\s*([^\n]+)/;
    const descRegex = /📝 Description:\s*([\s\S]+)/;
    
    const titleMatch = content.match(titleRegex);
    const descMatch = content.match(descRegex);
    
    previewTitle = titleMatch ? titleMatch[1] : "";
    previewDescription = descMatch ? descMatch[1] : content;
  } else {
    previewDescription = content;
  }

  return (
    <div className="sticky top-20 space-y-4 select-none" id="live-preview-panel-container">
      {/* Platform Mockup preview header */}
      <div className="flex items-center justify-between pb-1.5 font-sans">
        <div>
          <h3 className="font-display font-medium text-xs text-slate-400 dark:text-zinc-505 uppercase tracking-widest">
            Render Preview
          </h3>
          <p className="text-[10px] text-slate-500 dark:text-zinc-400">
            Realtime sandbox mockup feed projection
          </p>
        </div>

        {/* Tab switch button */}
        <div className="flex items-center bg-slate-100 dark:bg-zinc-800 p-1 rounded-xl border border-slate-200/40 dark:border-white/5">
          <button
            onClick={() => setActivePreviewTab('single')}
            className={`px-3 py-1 text-[10px] font-extrabold rounded-lg transition-all cursor-pointer ${
              activePreviewTab === 'single'
                ? 'bg-white dark:bg-[#1a1a1e] text-slate-905 dark:text-white shadow-xs'
                : 'text-slate-400 dark:text-zinc-505 hover:text-slate-705'
            }`}
          >
            Preview
          </button>
          <button
            onClick={() => setActivePreviewTab('all')}
            className={`px-3 py-1 text-[10px] font-extrabold rounded-lg transition-all cursor-pointer ${
              activePreviewTab === 'all'
                ? 'bg-white dark:bg-[#1a1a1e] text-slate-905 dark:text-white shadow-xs'
                : 'text-slate-400 dark:text-zinc-505 hover:text-slate-705'
            }`}
          >
            All Platforms
          </button>
        </div>
      </div>

      {/* Main Preview Screen */}
      <div className="rounded-2xl border border-slate-200/50 dark:border-white/10 overflow-hidden bg-slate-50/70 dark:bg-black/20 p-5 min-h-[380px] flex flex-col justify-between font-sans">
        
        {/* Single platform toggle navigation when tab 'Preview' is active */}
        {activePreviewTab === 'single' && (
          <div className="flex items-center space-x-2 border-b border-slate-200/40 dark:border-white/5 pb-3.5 mb-4 overflow-x-auto scrollbar-none">
            {availablePlatforms.map((plat) => {
              const isActive = activeSinglePlatform === plat;
              const labelMap = { 
                twitter: 'X / Twitter', 
                linkedin: 'LinkedIn', 
                facebook: 'Facebook', 
                instagram: 'Instagram', 
                youtube: 'YouTube',
                tiktok: 'TikTok'
              };
              
              return (
                <button
                  key={plat}
                  onClick={() => setActiveSinglePlatform(plat)}
                  className={`px-2.5 py-1 rounded-lg text-[9px] font-extrabold border transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-violet-600 border-violet-600 text-white shadow-sm shadow-violet-600/20'
                      : 'bg-white/55 dark:bg-white/5 border-slate-200/30 dark:border-white/5 text-slate-500 dark:text-zinc-400 hover:text-slate-800'
                  }`}
                >
                  {labelMap[plat]}
                </button>
              );
            })}
          </div>
        )}

        <div className="flex-1 flex flex-col justify-center">
          <AnimatePresence mode="wait">
            {activePreviewTab === 'single' ? (
              /* SINGLE PLATFORM FEED LAYOUT */
              <motion.div
                key={`single-${activeSinglePlatform}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="w-full flex justify-center"
              >
                {activeSinglePlatform === 'twitter' && (
                  /* TWITTER CARD FEED MOCKUP */
                  <div className="bg-white dark:bg-zinc-955 rounded-2xl border border-slate-200/80 dark:border-white/10 p-4 shadow-sm text-left font-sans w-full max-w-md">
                    <div className="flex items-start space-x-3">
                      {activeAvatar ? (
                        <img src={activeAvatar} className="w-9 h-9 rounded-full object-cover border border-slate-205" referrerPolicy="no-referrer" />
                      ) : (
                        <div className="w-9 h-9 rounded-full bg-violet-100 dark:bg-violet-955/40 border border-violet-500/10 text-violet-605 dark:text-violet-300 flex items-center justify-center font-bold text-xs shrink-0 font-mono">
                          {activeName.substring(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center space-x-1">
                          <span className="font-extrabold text-xs text-slate-900 dark:text-white truncate hover:underline">
                            {activeName}
                          </span>
                          <span className="text-[10px] text-slate-400 truncate">
                            @{activeName.toLowerCase().replace(' ', '')} · 1m
                          </span>
                        </div>
                        
                        <p className="text-xs text-slate-850 dark:text-zinc-200 mt-1.5 whitespace-pre-line leading-relaxed font-normal">
                          {previewDescription || defaultTextPrompt}
                        </p>

                        {/* Card attached image */}
                        {mediaUrl && (
                          <div className="mt-3.5 rounded-xl overflow-hidden border border-slate-200 dark:border-white/10 max-h-56">
                            <img src={mediaUrl} alt="Twitter post visual preview" className="w-full h-full object-cover animate-fade-in" />
                          </div>
                        )}

                        {/* Twitter post footer icons */}
                        <div className="flex items-center justify-between text-slate-400 dark:text-zinc-505 mt-4 max-w-sm pl-1">
                          <span className="flex items-center space-x-1.5 hover:text-sky-505 transition cursor-pointer text-[10px]">
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>1.0K</span>
                          </span>
                          <span className="flex items-center space-x-1.5 hover:text-emerald-505 transition cursor-pointer text-[10px]">
                            <Repeat2 className="w-3.5 h-3.5" />
                            <span>1.0K</span>
                          </span>
                          <span className="flex items-center space-x-1.5 hover:text-rose-505 transition cursor-pointer text-[10px]">
                            <Heart className="w-3.5 h-3.5" />
                            <span>1.2K</span>
                          </span>
                          <span className="flex items-center space-x-1.5 hover:text-violet-505 transition cursor-pointer text-[10px]">
                            <Share2 className="w-3.5 h-3.5" />
                            <span>1.0K</span>
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
                {activeSinglePlatform === 'linkedin' && (
                  /* LINKEDIN POST CARD MOCKUP */
                  <div className="bg-white dark:bg-zinc-955 rounded-2xl border border-slate-200/80 dark:border-white/10 p-5.5 shadow-sm text-left font-sans w-full max-w-md">
                    <div className="flex items-center justify-between pb-3.5 border-b border-slate-100/30 dark:border-white/5 mb-3.5">
                      <div className="flex items-center space-x-3">
                        {activeAvatar ? (
                          <img src={activeAvatar} className="w-9 h-9 rounded-full object-cover border border-slate-250" referrerPolicy="no-referrer" />
                        ) : (
                          <div className="w-9 h-9 rounded-full bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-zinc-200 flex items-center justify-center font-bold text-xs shrink-0 font-mono">
                            {activeName.substring(0, 2).toUpperCase()}
                          </div>
                        )}
                        <div>
                          <span className="block font-bold text-xs text-slate-955 dark:text-white leading-tight hover:underline">
                            {activeName}
                          </span>
                          <span className="block text-[9px] text-slate-500 max-w-[150px] truncate leading-normal">
                            SaaS Architect & Copilot Operator
                          </span>
                          <span className="block text-[9px] text-slate-400 mt-0.5">
                            Just now · 🌎
                          </span>
                        </div>
                      </div>
                    </div>

                    <p className="text-[11px] text-slate-800 dark:text-zinc-200 leading-relaxed font-normal whitespace-pre-line">
                      {previewDescription || defaultTextPrompt}
                    </p>

                    {/* attached image */}
                    {mediaUrl && (
                      <div className="mt-3.5 rounded-lg overflow-hidden border border-slate-200 dark:border-white/10 max-h-52 bg-slate-950">
                        <img src={mediaUrl} alt="LinkedIn rich post preview" className="w-full h-full object-cover animate-fade-in" />
                      </div>
                    )}

                    {/* LinkedIn Footer stats */}
                    <div className="flex items-center justify-between text-[10px] text-slate-405 dark:text-zinc-505 mt-4 border-t border-slate-100/30 dark:border-white/5 pt-3.5">
                      <span className="flex items-center space-x-1.5 hover:text-blue-505 transition cursor-pointer font-bold">
                        👍 Like (1.2K)
                      </span>
                      <span className="flex items-center space-x-1.5 hover:text-emerald-505 transition cursor-pointer font-bold">
                        💬 Comment (1K)
                      </span>
                      <span className="flex items-center space-x-1.5 hover:text-violet-505 transition cursor-pointer font-bold">
                        🔁 Share (1K)
                      </span>
                    </div>
                  </div>
                )}

                {activeSinglePlatform === 'instagram' && (
                  /* INSTAGRAM POST / REEL MOCKUP */
                  postType === 'reel' ? (
                    /* REEL HIGH-FIDELITY MOBILE VIEW */
                    <div className="relative w-72 h-[480px] bg-black rounded-[36px] overflow-hidden border-[6px] border-zinc-800 dark:border-zinc-900 shadow-2xl text-left flex flex-col justify-between text-white font-sans">
                      {/* Top status bar indicator */}
                      <div className="p-3 px-6 flex justify-between items-center text-[10px] text-white/95 z-20 font-bold tracking-tight bg-gradient-to-b from-black/55 to-transparent">
                        <span>10:30 AM</span>
                        <div className="flex items-center space-x-1">
                          <Wifi className="w-3 h-3" />
                          <Battery className="w-3.5 h-3.5" />
                        </div>
                      </div>

                      {/* Video background layer */}
                      <div className="absolute inset-0 z-0">
                        {mediaUrl ? (
                          <div className="w-full h-full relative">
                            {mediaUrl.includes("data:image/") || mediaUrl.includes(".png") || mediaUrl.includes(".jpg") || mediaUrl.includes(".jpeg") || mediaUrl.includes(".webp") ? (
                              <img src={mediaUrl} alt="Reel visual" className="w-full h-full object-cover" />
                            ) : (
                              <video src={mediaUrl} className="w-full h-full object-cover" autoPlay loop muted />
                            )}
                            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/25" />
                          </div>
                        ) : (
                          <div className="w-full h-full bg-slate-900 flex flex-col items-center justify-center p-6 text-center space-y-2">
                            <Sparkles className="w-8 h-8 text-pink-500 animate-pulse" />
                            <span className="text-[11px] font-black text-zinc-300 uppercase tracking-widest leading-normal">Instagram Reel</span>
                            <p className="text-[9px] text-zinc-500">Provide an attached portrait asset to display preview</p>
                          </div>
                        )}
                      </div>

                      {/* Floating actions right rail */}
                      <div className="absolute right-3.5 bottom-12 z-20 flex flex-col items-center space-y-4">
                        <div className="flex flex-col items-center cursor-pointer group">
                          <div className="p-2 bg-black/40 rounded-full hover:bg-black/60 transition">
                            <Heart className="w-5 h-5 text-white stroke-[2.5]" />
                          </div>
                          <span className="text-[9px] font-bold mt-1 text-white shadow-sm">1.8K</span>
                        </div>

                        <div className="flex flex-col items-center cursor-pointer">
                          <div className="p-2 bg-black/40 rounded-full hover:bg-black/60 transition">
                            <MessageCircle className="w-5 h-5 text-white" />
                          </div>
                          <span className="text-[9px] font-bold mt-1 text-white shadow-sm">1.0K</span>
                        </div>

                        <div className="flex flex-col items-center cursor-pointer">
                          <div className="p-2 bg-black/40 rounded-full hover:bg-black/60 transition">
                            <Share2 className="w-5 h-5 text-white" />
                          </div>
                        </div>

                        <div className="w-7 h-7 rounded-sm border-2 border-white/80 overflow-hidden bg-white/20 animate-spin z-20">
                          {mediaUrl && <img src={mediaUrl} className="w-full h-full object-cover" />}
                        </div>
                      </div>

                      {/* Bottom details block text overlays */}
                      <div className="p-5 pb-6 bg-gradient-to-t from-black/90 to-transparent z-10 w-full text-slate-100">
                        <div className="flex items-center space-x-2">
                          {activeAvatar ? (
                            <img src={activeAvatar} className="w-7 h-7 rounded-full object-cover border border-white/20" referrerPolicy="no-referrer" />
                          ) : (
                            <div className="w-7 h-7 rounded-full bg-pink-600 flex items-center justify-center font-bold text-[9px] border border-white/25">
                              {activeName.substring(0, 2).toUpperCase()}
                            </div>
                          )}
                          <span className="text-xs font-black tracking-tight">{activeName.toLowerCase().replace(' ', '_')}</span>
                          <span className="text-[9px] font-black px-1.5 py-0.5 bg-white/20 rounded-md border border-white/10 uppercase leading-none">Follow</span>
                        </div>

                        <p className="text-[10px] mt-2 leading-relaxed text-zinc-200 line-clamp-3 font-normal font-sans">
                          {previewDescription || "No dynamic reel caption entered..."}
                        </p>

                        <div className="flex items-center space-x-1.5 mt-3 text-[9px] font-bold text-zinc-400 bg-white/10 w-max px-2 py-0.5 rounded-lg border border-white/5">
                          <Volume2 className="w-3 h-3 text-pink-500" />
                          <span>Muffled Synth Track - Original Audio</span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    /* INSTAGRAM SQUARE POST FEED MOCKUP */
                    <div className="bg-white dark:bg-zinc-950 rounded-2xl border border-slate-200/80 dark:border-white/10 overflow-hidden shadow-sm text-left max-w-xs mx-auto font-sans w-full">
                      {/* Header */}
                      <div className="p-3.5 flex items-center space-x-2.5">
                        <div className="w-7.5 h-7.5 rounded-full bg-gradient-to-tr from-yellow-500 via-pink-500 to-purple-600 p-0.5 shrink-0 flex items-center justify-center">
                          {activeAvatar ? (
                            <img src={activeAvatar} className="w-full h-full rounded-full object-cover border border-white/5" referrerPolicy="no-referrer" />
                          ) : (
                            <div className="w-full h-full rounded-full bg-white dark:bg-zinc-900 flex items-center justify-center text-[10px] font-extrabold text-slate-905 dark:text-white font-mono leading-none">
                              {activeName.substring(0, 2).toUpperCase()}
                            </div>
                          )}
                        </div>
                        <span className="text-[11px] font-bold text-slate-955 dark:text-white hover:underline">
                          {activeName.toLowerCase().replace(' ', '_')}
                        </span>
                      </div>

                      {/* Image space (Required for IG layout, else center a beautiful layout placeholder) */}
                      <div className="aspect-square bg-slate-100 dark:bg-zinc-90 w-full border-y border-slate-201 dark:border-white/5 relative flex items-center justify-center overflow-hidden">
                        {mediaUrl ? (
                          <img src={mediaUrl} alt="Instagram visual layout post" className="w-full h-full object-cover animate-fade-in" />
                        ) : (
                          <div className="flex flex-col items-center space-y-1.5 text-slate-400 text-center p-6">
                            <Sparkles className="w-6 h-6 text-pink-400 animate-pulse" />
                            <span className="text-[10px] font-bold">Visual Feed Post Placeholder</span>
                          </div>
                        )}
                      </div>

                      {/* Caption area */}
                      <div className="p-4 space-y-1.5 font-sans">
                        <div className="flex items-center space-x-4 pb-1 text-slate-900 dark:text-white">
                          <Heart className="w-5 h-5 hover:text-rose-500 transition cursor-pointer" />
                          <MessageCircle className="w-5 h-5 hover:text-blue-505 transition cursor-pointer" />
                          <Share2 className="w-5 h-5 hover:text-violet-505 transition cursor-pointer" />
                        </div>
                        
                        <div className="text-[11px] font-bold text-slate-900 dark:text-white pb-0.5">
                          1,240 likes
                        </div>
                        
                        <div className="text-[11px] leading-relaxed">
                          <span className="font-bold text-slate-955 dark:text-white mr-1.5 hover:underline">
                            {activeName.toLowerCase().replace(' ', '_')}
                          </span>
                          <span className="text-slate-705 dark:text-zinc-350 whitespace-pre-line font-normal">
                            {previewDescription || "Add caption copy on the left panel..."}
                          </span>
                        </div>
                      </div>
                    </div>
                  )
                )}

                {activeSinglePlatform === 'facebook' && (
                  /* FACEBOOK PAGE MOCKUP FEED CARD */
                  <div className="bg-white dark:bg-zinc-955 rounded-2xl border border-slate-200/80 dark:border-white/10 p-5 shadow-sm text-left font-sans w-full max-w-md">
                    <div className="flex items-center justify-between pb-3.5 border-b border-slate-100/30 dark:border-white/5 mb-3.5">
                      <div className="flex items-center space-x-3.5">
                        {activeAvatar ? (
                          <img src={activeAvatar} className="w-9 h-9 rounded-full object-cover border border-slate-250" referrerPolicy="no-referrer" />
                        ) : (
                          <div className="w-9 h-9 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-xs shrink-0 select-none">
                            {activeName.substring(0, 2).toUpperCase()}
                          </div>
                        )}
                        <div>
                          <div className="flex items-center space-x-1.5">
                            <span className="font-extrabold text-xs text-slate-900 dark:text-white leading-tight hover:underline">
                              {activeName}
                            </span>
                            <span className={`px-1 py-0.2 rounded-sm text-[8px] font-mono font-black tracking-tight ${
                              isActivePlatProfile 
                                ? 'bg-violet-500/10 text-violet-500' 
                                : 'bg-blue-500/10 text-blue-500'
                            }`}>
                              {isActivePlatProfile ? 'Profile' : 'Page'}
                            </span>
                          </div>
                          <span className="block text-[9px] text-slate-404 mt-0.5">
                            Sponsored · 🌎
                          </span>
                        </div>
                      </div>
                    </div>

                    {postType === 'video' ? (
                      <div className="space-y-3">
                        <h4 className="text-xs font-bold text-slate-900 dark:text-white leading-relaxed">
                          {previewTitle || "Add vertical video title..."}
                        </h4>
                        
                        {/* Video Mock Player Component - Updated to 9:16 Reels ratio as requested */}
                        <div className="relative aspect-[9/16] max-h-[420px] rounded-xl bg-zinc-900 border border-slate-200/40 dark:border-white/5 flex items-center justify-center overflow-hidden w-full max-w-xs mx-auto">
                          {mediaUrl ? (
                            <div className="w-full h-full relative">
                              {mediaUrl.includes("data:image/") || mediaUrl.includes(".png") || mediaUrl.includes(".jpg") || mediaUrl.includes(".jpeg") ? (
                                <img src={mediaUrl} alt="FB Video" className="w-full h-full object-cover" />
                              ) : (
                                <video src={mediaUrl} className="w-full h-full object-cover" controls />
                              )}
                              <div className="absolute inset-0 flex items-center justify-center bg-black/25">
                                <span className="p-2.5 rounded-full bg-blue-600 text-white shadow-xl">
                                  <Play className="w-5 h-5 fill-white" />
                                </span>
                              </div>
                            </div>
                          ) : (
                            <div className="flex flex-col items-center space-y-1 text-slate-400">
                              <Play className="w-6 h-6 text-blue-500 animate-pulse" />
                              <span className="text-[10px] font-bold">Facebook Page Reel (9:16)</span>
                            </div>
                          )}
                        </div>

                        <p className="text-[11px] text-slate-700 dark:text-zinc-350 leading-relaxed max-h-24 overflow-y-auto whitespace-pre-line font-medium">
                          {previewDescription || "Provide video details caption on the left panel..."}
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <p className="text-[11px] text-slate-800 dark:text-zinc-200 leading-relaxed font-semibold whitespace-pre-line">
                          {previewDescription || defaultTextPrompt}
                        </p>

                        {mediaUrl && (
                          <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-white/10 max-h-56 bg-slate-105">
                            <img src={mediaUrl} alt="Facebook rich image post layout" className="w-full h-full object-cover" />
                          </div>
                        )}
                      </div>
                    )}

                    {/* Reactions Count Panel */}
                    <div className="text-[11px] text-slate-500 dark:text-zinc-400 font-medium px-1 mt-3 flex items-center justify-between">
                      <span>👍❤️ 1.5K reactions</span>
                      <span>1K comments · 1.1K shares</span>
                    </div>

                    {/* Facebook likes/reacts toolbar widget */}
                    <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-zinc-400 mt-2 border-t border-slate-100/30 dark:border-white/5 pt-2 px-1 font-bold">
                      <span className="flex items-center space-x-1.5 hover:text-blue-650 transition cursor-pointer">
                        👍 Like
                      </span>
                      <span className="flex items-center space-x-1.5 hover:text-blue-605 transition cursor-pointer">
                        💬 Comment
                      </span>
                      <span className="flex items-center space-x-1.5 hover:text-blue-650 transition cursor-pointer">
                        🔁 Share
                      </span>
                    </div>
                  </div>
                )}

                {activeSinglePlatform === 'youtube' && (
                  /* YOUTUBE ADVANCED PREVIEWS */
                  postType === 'short' ? (
                    /* YOUTUBE SHORTS HIGH-FIDELITY VIEWER */
                    <div className="relative w-72 h-[480px] bg-black rounded-[36px] overflow-hidden border-[6px] border-zinc-800 dark:border-zinc-900 shadow-2xl text-left flex flex-col justify-between text-white font-sans">
                      {/* Top mock header */}
                      <div className="p-3 px-6 flex justify-between items-center text-[10px] text-white/95 z-20 font-bold bg-gradient-to-b from-black/55 to-transparent">
                        <span>Shorts Player</span>
                        <div className="flex items-center space-x-1.5">
                          <Wifi className="w-3 h-3" />
                          <Battery className="w-3.5 h-3.5" />
                        </div>
                      </div>

                      {/* Video viewport background */}
                      <div className="absolute inset-0 z-0">
                        {mediaUrl ? (
                          <div className="w-full h-full relative">
                            {mediaUrl.includes("data:image/") || mediaUrl.includes(".png") || mediaUrl.includes(".jpg") || mediaUrl.includes(".jpeg") ? (
                              <img src={mediaUrl} alt="Short visual" className="w-full h-full object-cover" />
                            ) : (
                              <video src={mediaUrl} className="w-full h-full object-cover animate-fade-in" autoPlay loop muted />
                            )}
                            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/30" />
                          </div>
                        ) : (
                          <div className="w-full h-full bg-zinc-900 flex flex-col items-center justify-center p-6 text-center space-y-2">
                            <Play className="w-9 h-9 text-red-650 animate-pulse bg-white/10 p-2 rounded-full" />
                            <span className="text-[11px] font-black text-zinc-300 uppercase tracking-widest leading-normal">YouTube Shorts</span>
                            <p className="text-[9px] text-zinc-500">Provide an attached video in 9:16 format to load mockup player</p>
                          </div>
                        )}
                      </div>

                      {/* Vertical right side action panel */}
                      <div className="absolute right-3.5 bottom-12 z-20 flex flex-col items-center space-y-4">
                        <div className="flex flex-col items-center cursor-pointer group">
                          <div className="p-2.5 bg-white/10 rounded-full hover:bg-white/20 transition">
                            <ThumbsUp className="w-5 h-5 text-white" />
                          </div>
                          <span className="text-[9px] font-bold mt-1 text-white shadow-xs">1.2K</span>
                        </div>

                        <div className="flex flex-col items-center cursor-pointer">
                          <div className="p-2.5 bg-white/10 rounded-full hover:bg-white/20 transition">
                            <ThumbsDown className="w-5 h-5 text-white" />
                          </div>
                          <span className="text-[9px] font-bold mt-1 text-white shadow-xs">Dislike</span>
                        </div>

                        <div className="flex flex-col items-center cursor-pointer">
                          <div className="p-2.5 bg-white/10 rounded-full hover:bg-white/20 transition">
                            <MessageSquare className="w-5 h-5 text-white" />
                          </div>
                          <span className="text-[9px] font-bold mt-1 text-white shadow-xs">1.0K</span>
                        </div>

                        <div className="flex flex-col items-center cursor-pointer">
                          <div className="p-2.5 bg-white/10 rounded-full hover:bg-white/20 transition">
                            <Share2 className="w-5 h-5 text-white" />
                          </div>
                          <span className="text-[9px] font-bold mt-1 text-white shadow-xs">Share (1K)</span>
                        </div>
                      </div>

                      {/* Bottom overlay details */}
                      <div className="p-5 pb-6 bg-gradient-to-t from-black/95 to-transparent z-10 w-full text-slate-100">
                        <div className="flex items-center space-x-2">
                          {activeAvatar ? (
                            <img src={activeAvatar} className="w-7 h-7 rounded-full object-cover border border-white/20" referrerPolicy="no-referrer" />
                          ) : (
                            <div className="w-7 h-7 rounded-full bg-red-650 flex items-center justify-center font-bold text-[9px] border border-white/25">
                              {activeName.substring(0, 2).toUpperCase()}
                            </div>
                          )}
                          <span className="text-xs font-black tracking-tight hover:underline">@{activeName.toLowerCase().replace(' ', '')}</span>
                          <span className="text-[9px] font-black px-2 py-0.5 bg-red-650 text-white rounded-full leading-none">Subscribe</span>
                        </div>

                        <h4 className="text-xs font-bold mt-2 text-white line-clamp-1">
                          {previewTitle || "Untitled Short Hook"}
                        </h4>

                        <p className="text-[10px] mt-1 leading-relaxed text-zinc-300 line-clamp-2 font-normal font-sans">
                          {previewDescription || "No dynamic descriptions..."}
                        </p>
                      </div>
                    </div>
                  ) : postType === 'video' ? (
                    /* YOUTUBE LANDSCAPE VIDEO LARGE PLAYER MOCKUP */
                    <div className="bg-white dark:bg-zinc-950 rounded-2xl border border-slate-200/85 dark:border-white/10 overflow-hidden shadow-sm text-left font-sans w-full max-w-lg">
                      {/* Player viewport */}
                      <div className="relative aspect-video bg-zinc-900 border-b border-slate-150 dark:border-zinc-800 flex items-center justify-center overflow-hidden">
                        {mediaUrl ? (
                          <div className="w-full h-full relative">
                            {mediaUrl.includes("data:image/") || mediaUrl.includes(".png") || mediaUrl.includes(".jpg") || mediaUrl.includes(".jpeg") ? (
                              <img src={mediaUrl} alt="Landscape visual" className="w-full h-full object-cover animate-fade-in" />
                            ) : (
                              <video src={mediaUrl} className="w-full h-full object-cover" controls />
                            )}
                            {/* Centered glass-styled Play Icon overlay */}
                            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                              <div className="p-4 rounded-full bg-black/40 border border-white/20 backdrop-blur-md shadow-md text-white">
                                <Play className="w-6 h-6 fill-white" />
                              </div>
                            </div>
                            
                            {/* Bottom YouTube Red progress bar */}
                            <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/25 pointer-events-none">
                              <div className="w-2/5 h-full bg-red-600 shadow-md shadow-red-500/50" />
                            </div>
                          </div>
                        ) : (
                          <div className="w-full h-full bg-zinc-955 flex flex-col items-center justify-center p-6 text-center space-y-2">
                            <Play className="w-10 h-10 text-red-650 animate-pulse bg-white/15 p-2 rounded-full" />
                            <span className="text-[11px] font-black text-zinc-300 uppercase tracking-widest leading-normal">YouTube Landscape Video</span>
                            <p className="text-[9px] text-zinc-505">Provide an attached landscape companion video (16:9 ratio) to display video player widget</p>
                          </div>
                        )}
                      </div>

                      {/* Title & Metadata details footer */}
                      <div className="p-4 shadow-sm space-y-3 bg-white dark:bg-zinc-950">
                        <div>
                          <h4 className="text-sm font-extrabold text-slate-905 dark:text-white leading-snug">
                            {previewTitle || "Highlight core landscape presentation title..."}
                          </h4>
                          <span className="block text-[10px] text-slate-400 mt-1 font-mono font-bold leading-none">
                            1.2K views · Just published
                          </span>
                        </div>

                        {/* Channel panel info bar */}
                        <div className="flex justify-between items-center py-2 border-y border-slate-100/50 dark:border-white/5">
                          <div className="flex items-center space-x-2.5">
                            {activeAvatar ? (
                              <img src={activeAvatar} className="w-8 h-8 rounded-full object-cover border border-slate-250" referrerPolicy="no-referrer" />
                            ) : (
                              <div className="w-8 h-8 rounded-full bg-red-650 flex items-center justify-center text-white text-[10px] font-bold shrink-0">
                                {activeName.substring(0, 2).toUpperCase()}
                              </div>
                            )}
                            <div>
                              <span className="block text-xs font-bold text-slate-900 dark:text-white leading-normal">{activeName}</span>
                              <span className="block text-[9px] text-slate-404 leading-none">10.2K subscribers</span>
                            </div>
                            <button className="px-3 py-1.5 ml-2 bg-slate-905 dark:bg-white text-white dark:text-zinc-955 text-[10px] font-extrabold rounded-full cursor-not-allowed">
                              Subscribe
                            </button>
                          </div>

                          <div className="flex items-center space-x-1 font-extrabold">
                            <button className="p-1 px-2.5 rounded-l-full bg-slate-55 dark:bg-white/5 hover:bg-slate-100 text-[10px] font-bold text-slate-650 dark:text-zinc-300 flex items-center gap-1 cursor-pointer">
                              <ThumbsUp className="w-3.5 h-3.5 text-zinc-505" />
                              <span>1.5K</span>
                            </button>
                            <button className="p-1 px-2 rounded-r-full bg-slate-55 dark:bg-white/5 hover:bg-slate-100 border-l border-slate-205 dark:border-white/5 text-[10px] font-bold text-slate-650 dark:text-zinc-350 cursor-pointer font-bold">
                              <ThumbsDown className="w-3.5 h-3.5 text-zinc-505" />
                            </button>
                          </div>
                        </div>

                        <div className="p-3 bg-slate-55 dark:bg-white/2 rounded-xl text-[10px] text-slate-600 dark:text-zinc-400 leading-relaxed font-sans max-h-24 overflow-y-auto whitespace-pre-line font-medium border border-slate-200/40 dark:border-white/5">
                          {previewDescription || "No landscape description copy added. Describe what this presenting video is about on your left panel..."}
                        </div>
                      </div>
                    </div>
                  ) : (
                    /* YOUTUBE COMMUNITY FEED MOCKUP */
                    <div className="bg-white dark:bg-zinc-950 rounded-2xl border border-slate-200/80 dark:border-white/10 p-5 shadow-sm text-left font-sans w-full max-w-md">
                      <div className="flex items-center space-x-3 mb-3">
                        {activeAvatar ? (
                          <img src={activeAvatar} className="w-8 h-8 rounded-full object-cover border border-slate-250" referrerPolicy="no-referrer" />
                        ) : (
                          <div className="w-8 h-8 rounded-full bg-red-100 dark:bg-red-955/40 text-red-650 dark:text-red-305 flex items-center justify-center font-bold text-xs shrink-0 font-mono">
                            {activeName.substring(0, 2).toUpperCase()}
                          </div>
                        )}
                        <div>
                          <span className="block font-bold text-xs text-slate-955 dark:text-white hover:underline">
                            {activeName}
                          </span>
                          <span className="block text-[9px] text-slate-404">
                            10.2K subscribers · Community Post
                          </span>
                        </div>
                      </div>

                      <p className="text-[11px] text-slate-800 dark:text-zinc-200 leading-relaxed font-normal whitespace-pre-line">
                        {previewDescription || defaultTextPrompt}
                      </p>

                      {/* video/thumbnail block image */}
                      {mediaUrl && (
                        <div className="mt-3.5 aspect-video rounded-xl overflow-hidden border border-slate-210 dark:border-white/10 bg-slate-950 animate-fade-in">
                          <img src={mediaUrl} alt="YouTube thumbnail draft preview" className="w-full h-full object-cover" />
                        </div>
                      )}

                      <div className="flex items-center space-x-5 text-slate-400 dark:text-zinc-505 mt-4 border-t border-slate-100/30 dark:border-white/5 pt-3">
                        <span className="text-[10px] hover:text-red-500 transition cursor-pointer font-bold font-sans flex items-center gap-1.5 leading-none">
                          <ThumbsUp className="w-3.5 h-3.5 text-zinc-505" />
                          <span>1.2K</span>
                        </span>
                        <span className="text-[10px] hover:text-slate-800 dark:hover:text-white transition cursor-pointer font-bold font-sans flex items-center gap-1.5 leading-none font-black animate-none">
                          <ThumbsDown className="w-3.5 h-3.5 text-zinc-505" />
                        </span>
                        <span className="text-[10px] hover:text-slate-850 transition cursor-pointer font-bold font-sans flex items-center gap-1.5 leading-none">
                          <Share2 className="w-3.5 h-3.5 text-zinc-505" />
                          <span>1.0K</span>
                        </span>
                      </div>
                    </div>
                  )
                )}

                {activeSinglePlatform === 'tiktok' && (
                  /* TIKTOK HIGH-FIDELITY MOBILE VIEW MOCKUP */
                  <div className="relative w-72 h-[480px] bg-black rounded-[36px] overflow-hidden border-[6px] border-zinc-850 dark:border-zinc-900 shadow-2xl text-left flex flex-col justify-between text-white font-sans mx-auto">
                    {/* Top status bar indicator */}
                    <div className="p-3 px-6 flex justify-between items-center text-[10px] text-white/95 z-20 font-bold tracking-tight bg-gradient-to-b from-black/55 to-transparent">
                      <span>10:30 AM</span>
                      <div className="flex items-center space-x-1 font-bold">
                        <Wifi className="w-3.5 h-3.5" />
                        <Battery className="w-4 h-4" />
                      </div>
                    </div>

                    {/* Video background layer */}
                    <div className="absolute inset-0 z-0">
                      {mediaUrl ? (
                        <div className="w-full h-full relative">
                          {mediaUrl.includes("data:image/") || mediaUrl.includes(".png") || mediaUrl.includes(".jpg") || mediaUrl.includes(".jpeg") || mediaUrl.includes(".webp") ? (
                            <img src={mediaUrl} alt="TikTok visual" className="w-full h-full object-cover animate-fade-in animate-none" />
                          ) : (
                            <video src={mediaUrl} className="w-full h-full object-cover animate-fade-in animate-none" autoPlay loop muted />
                          )}
                          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/20" />
                        </div>
                      ) : (
                        <div className="w-full h-full bg-stone-900 flex flex-col items-center justify-center p-6 text-center space-y-4">
                          <Play className="w-10 h-10 text-cyan-405 animate-pulse bg-white/10 p-2 rounded-full" />
                          <span className="text-[11px] font-black text-cyan-450 uppercase tracking-widest leading-none">TikTok Video</span>
                          <p className="text-[9px] text-zinc-505">Provide an attached video to run live TikTok viewport mock</p>
                        </div>
                      )}
                    </div>

                    {/* Floating activities right bar */}
                    <div className="absolute right-3.5 bottom-12 z-20 flex flex-col items-center space-y-3.5 font-bold">
                      {/* Avatar with plus sign */}
                      <div className="relative mb-2 shrink-0">
                        {activeAvatar ? (
                          <img src={activeAvatar} className="w-9 h-9 rounded-full object-cover border-2 border-white" referrerPolicy="no-referrer" />
                        ) : (
                          <div className="w-9 h-9 rounded-full bg-cyan-600 border-2 border-white flex items-center justify-center font-bold text-xs">
                            {activeName.substring(0, 2).toUpperCase()}
                          </div>
                        )}
                        <span className="absolute -bottom-1 left-1/2 transform -translate-x-1/2 bg-red-520 text-white font-bold rounded-full w-4 h-4 flex items-center justify-center text-[10px] border border-white">
                          +
                        </span>
                      </div>

                      <div className="flex flex-col items-center cursor-pointer">
                        <div className="p-2.5 bg-black/45 hover:bg-black/60 rounded-full transition">
                          <Heart className="w-5 h-5 text-white fill-white" />
                        </div>
                        <span className="text-[9px] font-bold mt-1 text-white shadow-sm">12.5K</span>
                      </div>

                      <div className="flex flex-col items-center cursor-pointer">
                        <div className="p-2.5 bg-black/45 hover:bg-black/60 rounded-full transition">
                          <MessageCircle className="w-5 h-5 text-white fill-white" />
                        </div>
                        <span className="text-[9px] font-bold mt-1 text-white shadow-sm">1.0K</span>
                      </div>

                      <div className="flex flex-col items-center cursor-pointer">
                        <div className="p-2.5 bg-black/45 hover:bg-black/60 rounded-full transition">
                          <Share2 className="w-5 h-5 text-white fill-white" />
                        </div>
                        <span className="text-[9px] font-bold mt-1 text-white shadow-sm">1.2K</span>
                      </div>
                    </div>

                    {/* Bottom detail block overlays */}
                    <div className="p-5 pb-6 bg-gradient-to-t from-black/95 to-transparent z-10 w-full text-slate-105 font-medium leading-relaxed">
                      <div className="flex items-center space-x-1.5">
                        <span className="text-xs font-black tracking-tight hover:underline">@{activeName.toLowerCase().replace(' ', '_')}</span>
                      </div>

                      <p className="text-[10px] mt-2 text-zinc-200 line-clamp-3 font-normal font-sans">
                        {previewDescription || "Enter video title or tags on the left..."}
                      </p>

                      <div className="flex items-center space-x-1.5 mt-3 text-[9px] font-bold text-zinc-300 bg-black/50 w-max px-2.5 py-1 rounded-full border border-white/5 font-mono">
                        <Play className="w-2.5 h-2.5 text-cyan-400 rotate-90" />
                        <span>Original Sound - @{activeName.toLowerCase().replace(' ', '_')}</span>
                      </div>
                    </div>
                  </div>
                )}
              </motion.div>
            ) : (
              /* ALL PLATFORMS MULTI_MOCK GRID VISUAL */
              <motion.div
                key="all-platforms-grid"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                className="grid grid-cols-1 gap-4 text-left font-sans w-full max-w-md"
              >
                {availablePlatforms.includes('twitter') && (
                  /* Micro Twitter strip layout */
                  <div className="p-3 bg-white dark:bg-zinc-955 rounded-xl border border-slate-150 dark:border-white/5 flex items-center space-x-3.5">
                    <div className="bg-sky-500/10 p-2 rounded-lg text-sky-505 shrink-0">
                      <Twitter className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="block text-[10px] font-bold text-slate-400 dark:text-zinc-550 uppercase tracking-widest font-mono">Twitter / X Post</span>
                      <span className="block text-xs text-slate-855 dark:text-zinc-200 truncate mt-0.5 font-semibold">
                        {previewDescription || "(Empty platform content copy...)"}
                      </span>
                    </div>
                  </div>
                )}

                {availablePlatforms.includes('linkedin') && (
                  /* Micro LinkedIn strip layout */
                  <div className="p-3 bg-white dark:bg-zinc-955 rounded-xl border border-slate-150 dark:border-white/5 flex items-center space-x-3.5">
                    <div className="bg-blue-600/10 p-2 rounded-lg text-blue-605 shrink-0">
                      <Linkedin className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="block text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-widest font-mono">LinkedIn Update</span>
                      <span className="block text-xs text-slate-800 dark:text-zinc-200 truncate mt-0.5 font-semibold">
                        {previewDescription || "(Empty platform content copy...)"}
                      </span>
                    </div>
                  </div>
                )}

                {availablePlatforms.includes('instagram') && (
                  /* Micro Instagram strip layout */
                  <div className="p-3 bg-white dark:bg-zinc-955 rounded-xl border border-slate-150 dark:border-white/5 flex items-center space-x-3.5">
                    <div className="bg-pink-500/10 p-2 rounded-lg text-pink-505 shrink-0">
                      <Instagram className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="block text-[10px] font-bold text-slate-400 dark:text-zinc-505 uppercase tracking-widest font-mono">Instagram Story / Post</span>
                      <span className="block text-xs text-slate-855 dark:text-zinc-200 truncate mt-0.5 font-semibold">
                        {previewDescription || "(Empty platform content copy...)"}
                      </span>
                    </div>
                  </div>
                )}

                {availablePlatforms.includes('facebook') && (
                  /* Micro Facebook strip layout */
                  <div className="p-3 bg-white dark:bg-zinc-955 rounded-xl border border-slate-150 dark:border-white/5 flex items-center space-x-3.5">
                    <div className="bg-blue-600/10 p-2 rounded-lg text-blue-505 shrink-0">
                      <svg className="w-4 h-4 text-blue-600Fill" fill="currentColor" viewBox="0 0 24 24"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="block text-[10px] font-bold text-slate-400 dark:text-zinc-505 uppercase tracking-widest font-mono">Facebook Page Entry</span>
                      <span className="block text-xs text-slate-855 dark:text-zinc-200 truncate mt-0.5 font-semibold">
                        {previewDescription || "(Empty platform content copy...)"}
                      </span>
                    </div>
                  </div>
                )}

                {availablePlatforms.includes('youtube') && (
                  /* Micro YouTube strip layout */
                  <div className="p-3 bg-white dark:bg-zinc-955 rounded-xl border border-slate-150 dark:border-white/5 flex items-center space-x-3.5">
                    <div className="bg-red-600/10 p-2 rounded-lg text-red-605 shrink-0">
                      <Youtube className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="block text-[10px] font-bold text-slate-400 dark:text-zinc-505 uppercase tracking-widest font-mono">YouTube Broadcast</span>
                      <span className="block text-xs text-slate-855 dark:text-zinc-200 truncate mt-0.5 font-semibold">
                        {previewDescription || "(Empty platform content copy...)"}
                      </span>
                    </div>
                  </div>
                )}

                {availablePlatforms.includes('tiktok') && (
                  /* Micro TikTok strip layout */
                  <div className="p-3 bg-white dark:bg-zinc-955 rounded-xl border border-slate-150 dark:border-white/5 flex items-center space-x-3.5">
                    <div className="bg-cyan-600/10 p-2 rounded-lg text-cyan-505 shrink-0">
                      <svg className="w-4 h-4 text-cyan-500" fill="currentColor" viewBox="0 0 24 24"><path d="M12.525.02c1.31 0 2.568.324 3.676.896V5.3c-.92-.61-2.02-.976-3.21-.976s-2.29.366-3.21.976v4.385c.92-.61 2.02-.976 3.21-.976s2.29.366 3.21.976v6.027c-.83.475-1.785.748-2.806.748-3.037 0-5.5-2.463-5.5-5.5s2.463-5.5 5.5-5.5c1.021 0 1.976.273 2.806.748V.85c-.99-.54-2.12-.853-3.32-.853C6.72.013 2.02 4.712 2.02 10.513s4.7 10.5 10.5 10.5 10.5-4.7 10.5-10.5v-7.1c-.01-.1-.01-.2-.02-.3v-.1c-.01-.1-.02-.2-.03-.3v-.1c-.02-.1-.04-.2-.06-.3v-.1c-.03-.1-.06-.2-.09-.3v-.1c-.04-.1-.09-.2-.14-.29v-.1c-.05-.1-.1-.19-.15-.28v-.1c-.06-.1-.13-.19-.2-.28v-.1c-.07-.09-.15-.18-.23-.26v-.1c-.09-.08-.18-.16-.27-.23v-.1c-.1-.07-.2-.14-.3-.2v-.1c-.11-.06-.22-.12-.33-.17v-.1c-.12-.05-.24-.1-.36-.14H18c-.13-.04-.26-.07-.39-.1v-.1c-.13-.03-.27-.05-.41-.07v-.1c-.14-.02-.28-.03-.42-.04v-.1c-.14-.01-.29-.01-.43-.01v-.1H12.53z"/></svg>
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="block text-[10px] font-bold text-slate-400 dark:text-zinc-505 uppercase tracking-widest font-mono">TikTok Broadcast</span>
                      <span className="block text-xs text-slate-855 dark:text-zinc-200 truncate mt-0.5 font-semibold">
                        {previewDescription || "(Empty platform content copy...)"}
                      </span>
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Action prompt footer indicators inside preview screen */}
        <div className="pt-4 border-t border-slate-200/40 dark:border-white/5 flex items-center justify-between text-[10px] text-slate-400 dark:text-zinc-505">
          <span>Simulation Active</span>
          <span>Draft Version 1.2</span>
        </div>
      </div>
    </div>
  );
}
