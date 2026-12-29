import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Check, 
  Globe, 
  ChevronDown, 
  ChevronUp, 
  UserCheck,
  Building2,
  Sparkles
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
  youtube: <YouTubeIcon className="w-3.5 h-3.5 text-red-650" />,
  facebook: <FacebookIcon className="w-3.5 h-3.5 text-blue-700" />,
  facebook_profile: <Globe className="w-3.5 h-3.5 text-violet-600" />,
  tiktok: <TiktokIcon className="w-3.5 h-3.5 text-black dark:text-white" />,
  pinterest: <Globe className="w-3.5 h-3.5 text-red-500" />,
};

type MetaGroup = 'facebook_profile' | 'facebook' | 'instagram';

export default function PlatformSelector({
  selectedPlatforms,
  onTogglePlatform,
  platformsList,
}: PlatformSelectorProps) {
  const [isOpen, setIsOpen] = useState(true);

  // Group accounts
  const facebookProfiles = platformsList.filter(p => p.platform === 'facebook_profile' && p.isConnected);
  const facebookPages = platformsList.filter(p => p.platform === 'facebook' && p.isConnected);
  const instagramAccounts = platformsList.filter(p => p.platform === 'instagram' && p.isConnected);
  
  const metaAccountIds = [...facebookProfiles, ...facebookPages, ...instagramAccounts].map(p => p.id);
  const otherAccounts = platformsList.filter(p => 
    p.platform !== 'facebook_profile' && 
    p.platform !== 'facebook' && 
    p.platform !== 'instagram' && 
    p.isConnected
  );

  const totalConnected = platformsList.filter(p => p.isConnected).length;
  const selectedMetaCount = selectedPlatforms.filter(id => metaAccountIds.includes(id)).length;
  const totalMetaCount = metaAccountIds.length;

  const handleToggleSelectAllMeta = () => {
    const allMetaSelected = selectedMetaCount === totalMetaCount && totalMetaCount > 0;
    if (allMetaSelected) {
      // Deselect all meta channels
      metaAccountIds.forEach(id => {
        if (selectedPlatforms.includes(id)) {
          onTogglePlatform(id);
        }
      });
    } else {
      // Select all meta channels that are not already selected
      metaAccountIds.forEach(id => {
        if (!selectedPlatforms.includes(id)) {
          onTogglePlatform(id);
        }
      });
    }
  };

  const renderAccountRow = (acct: SocialNetwork) => {
    const isSelected = selectedPlatforms.includes(acct.id);
    const platformLabel = acct.platform === 'facebook_profile' 
      ? 'FB Profile' 
      : acct.platform === 'facebook' 
        ? 'FB Page' 
        : acct.platform.toUpperCase();

    return (
      <div
        key={acct.id}
        onClick={() => onTogglePlatform(acct.id)}
        className={`flex items-center justify-between p-3 rounded-xl border transition-all cursor-pointer select-none ${
          isSelected
            ? 'border-violet-500 bg-violet-600/5 dark:bg-violet-500/10 text-slate-900 dark:text-zinc-100 shadow-xs'
            : 'border-slate-100 dark:border-white/5 bg-slate-50/50 dark:bg-zinc-900/40 hover:border-slate-205 dark:hover:border-white/10'
        }`}
      >
        <div className="flex items-center space-x-3 min-w-0">
          <div className="relative shrink-0">
            {acct.avatarUrl || acct.dbDetails?.avatarUrl ? (
              <img
                src={acct.avatarUrl || acct.dbDetails?.avatarUrl}
                alt={acct.name}
                className="w-9 h-9 rounded-xl object-cover border border-slate-200 dark:border-white/5"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="w-9 h-9 rounded-xl bg-violet-55 dark:bg-violet-950/40 border border-violet-500/10 text-violet-605 dark:text-violet-300 flex items-center justify-center font-bold text-xs shrink-0 font-mono">
                {acct.name.substring(0, 2).toUpperCase()}
              </div>
            )}
            <div className="absolute -bottom-1 -right-1 w-4 h-4 rounded-md bg-white dark:bg-zinc-900 p-0.5 shadow-xs flex items-center justify-center border border-slate-200/50 dark:border-white/5">
              {iconMap[acct.platform] || <Globe className="w-3 h-3" />}
            </div>
          </div>
          
          <div className="min-w-0 leading-tight">
            <div className="flex items-center space-x-1.5">
              <span className="block text-[11px] font-bold truncate dark:text-white">
                {acct.dbDetails?.accountName || acct.name}
              </span>
              <span className={`px-1 rounded-xs text-[7px] font-mono font-black uppercase ${
                acct.platform === 'facebook_profile' 
                  ? 'bg-violet-500/10 text-violet-500' 
                  : acct.platform === 'facebook'
                    ? 'bg-blue-500/10 text-blue-500'
                    : 'bg-pink-500/10 text-pink-500'
              }`}>
                {platformLabel}
              </span>
            </div>
            <span className="block text-[9px] text-slate-400 font-mono truncate">
              {acct.dbDetails?.customUrl || acct.handle}
            </span>
          </div>
        </div>

        <div className={`w-4.5 h-4.5 rounded-full border flex items-center justify-center transition-all shrink-0 ${
          isSelected 
            ? 'bg-violet-600 border-violet-600 text-white' 
            : 'border-slate-250 dark:border-white/10'
        }`}>
          {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
        </div>
      </div>
    );
  };

  return (
    <div className="p-5.5 rounded-2xl bg-white dark:bg-[#151518] border border-slate-200/40 dark:border-white/10 shadow-sm space-y-4" id="target-platforms-container">
      {/* Redesigned Collapsible Top Action Bar */}
      <div className="flex items-center justify-between cursor-pointer" onClick={() => setIsOpen(!isOpen)}>
        <div className="flex items-center space-x-2.5">
          <div className="p-2 rounded-xl bg-violet-500/10 text-violet-600 dark:text-violet-400">
            <Globe className="w-4.5 h-4.5 animate-pulse" />
          </div>
          <div>
            <h3 className="font-display font-bold text-xs text-slate-905 dark:text-zinc-200 uppercase tracking-widest leading-none">
              Publish Destinations
            </h3>
            <p className="text-[10px] text-slate-500 dark:text-zinc-400 mt-1">
              Select channels to queue for simultaneous publishing
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          {selectedPlatforms.length > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-violet-500/15 text-violet-600 dark:text-violet-400 text-[10px] font-black">
              {selectedPlatforms.length} active
            </span>
          )}
          <button className="p-1 rounded-lg hover:bg-slate-50 dark:hover:bg-white/5 transition-all">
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
            className="overflow-hidden space-y-5 pt-1.5"
          >
            {totalConnected === 0 ? (
              <div className="text-slate-450 dark:text-zinc-500 py-4 flex items-center space-x-2 text-[11px] font-medium leading-normal animate-pulse select-none">
                <Globe className="w-4 h-4 text-slate-400 dark:text-zinc-650" />
                <span>No connected channels available. Link your accounts first in the </span>
                <a href="/accounts" className="text-violet-600 dark:text-violet-400 font-extrabold hover:underline">
                  Connected Accounts tab
                </a>
              </div>
            ) : (
              <div className="space-y-4">
                {/* 1. Meta Ecosystem Hierarchy Section */}
                {(facebookProfiles.length > 0 || facebookPages.length > 0 || instagramAccounts.length > 0) && (
                  <div className="p-4 rounded-xl bg-slate-50/50 dark:bg-black/15 border border-slate-100 dark:border-white/5 space-y-3.5">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-150/50 dark:border-white/5">
                      <div className="flex items-center space-x-2">
                        <Sparkles className="w-3.5 h-3.5 text-violet-500" />
                        <span className="text-[10px] font-black text-slate-400 dark:text-zinc-400 uppercase tracking-wider font-mono">
                          Meta Product Hierarchy
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={handleToggleSelectAllMeta}
                        className="text-[9px] font-black text-violet-600 dark:text-violet-400 hover:underline leading-none cursor-pointer"
                      >
                        {selectedMetaCount === totalMetaCount ? 'Deselect All Meta' : 'Select All Meta'}
                      </button>
                    </div>

                    {/* Hierarchy Subgroups */}
                    <div className="space-y-3.5 pl-1">
                      {/* Subgroups 1A: Facebook personal profiles */}
                      {facebookProfiles.length > 0 && (
                        <div className="space-y-1.5">
                          <div className="flex items-center space-x-1.5 text-slate-400 dark:text-zinc-500 mb-1">
                            <UserCheck className="w-3 h-3 text-violet-500" />
                            <span className="text-[9px] font-bold uppercase tracking-widest font-mono">Facebook Profile</span>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {facebookProfiles.map(renderAccountRow)}
                          </div>
                        </div>
                      )}

                      {/* Subgroups 1B: Facebook business pages */}
                      {facebookPages.length > 0 && (
                        <div className="space-y-1.5">
                          <div className="flex items-center space-x-1.5 text-slate-400 dark:text-zinc-500 mb-1">
                            <Building2 className="w-3 h-3 text-blue-500" />
                            <span className="text-[9px] font-bold uppercase tracking-widest font-mono">Facebook Pages</span>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {facebookPages.map(renderAccountRow)}
                          </div>
                        </div>
                      )}

                      {/* Subgroups 1C: Linked Instagram Profiles */}
                      {instagramAccounts.length > 0 && (
                        <div className="space-y-1.5">
                          <div className="flex items-center space-x-1.5 text-slate-400 dark:text-zinc-500 mb-1">
                            <InstagramIcon className="w-3 h-3 text-pink-500" />
                            <span className="text-[9px] font-bold uppercase tracking-widest font-mono">Instagram Accounts</span>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {instagramAccounts.map(renderAccountRow)}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* 2. Other Outlets Section */}
                {otherAccounts.length > 0 && (
                  <div className="space-y-2.5">
                    <span className="block text-[10px] font-black text-slate-400 dark:text-zinc-500 uppercase tracking-wider font-mono">
                      Other Integrated Networks
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {otherAccounts.map(renderAccountRow)}
                    </div>
                  </div>
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
