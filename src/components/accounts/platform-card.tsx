import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { Twitter, Linkedin, Instagram, Facebook, Youtube, Music, ShieldCheck, RefreshCw, AlertCircle, Users, Activity, Loader2, Info, Eye, X, Power, Trash2, Calendar, Globe, CheckCircle } from 'lucide-react';
import ConnectButton from './connect-button';
import { toast } from 'sonner';
import { useSafeUser } from '../../lib/clerk-bridge';

export interface SocialAccountExtended {
  id: string;
  platform: 'twitter' | 'linkedin' | 'instagram' | 'facebook' | 'facebook_profile' | 'tiktok' | 'youtube';
  username: string;
  displayName?: string;
  handle?: string;
  accountName?: string;
  avatarUrl: string;
  followers: number;
  averageReach?: string;
  isConnected: boolean;
  status: 'active' | 'outdated' | 'disconnected';
  expiresAt?: string | Date | null;
  dbDetails?: any;
}

interface PlatformCardProps {
  key?: string;
  account: SocialAccountExtended;
  onConnectToggle: (id: string, action: 'connect' | 'disconnect' | 'reconnect') => void;
  onRefresh?: () => void;
}

export default function PlatformCard({ account, onConnectToggle, onRefresh }: PlatformCardProps) {
  const { user } = useSafeUser();
  const userId = user?.id || 'user_dev';

  const [internalLoading, setInternalLoading] = useState(false);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const getPlatformIcon = (platform: string) => {
    switch (platform.toLowerCase()) {
      case 'twitter':
        return (
          <div className="p-3 bg-zinc-950 dark:bg-white text-white dark:text-zinc-950 rounded-2xl shrink-0 border border-white/10 dark:border-zinc-200">
            <Twitter className="w-5 h-5" />
          </div>
        );
      case 'linkedin':
        return (
          <div className="p-3 bg-blue-600 text-white rounded-2xl shrink-0">
            <Linkedin className="w-5 h-5" />
          </div>
        );
      case 'instagram':
        return (
          <div className="p-3 bg-gradient-to-tr from-yellow-500 via-pink-500 to-purple-600 text-white rounded-2xl shrink-0">
            <Instagram className="w-5 h-5" />
          </div>
        );
      case 'facebook':
        return (
          <div className="p-3 bg-blue-700 text-white rounded-2xl shrink-0">
            <Facebook className="w-5 h-5" />
          </div>
        );
      case 'youtube':
        return (
          <div className="p-3 bg-red-600 text-white rounded-2xl shrink-0">
            <Youtube className="w-5 h-5" />
          </div>
        );
      case 'tiktok':
        return (
          <div className="p-3 bg-slate-900 border border-white/10 text-white rounded-2xl shrink-0">
            <Music className="w-5 h-5" />
          </div>
        );
      default:
        return (
          <div className="p-3 bg-slate-900 text-white rounded-2xl shrink-0">
            <Activity className="w-5 h-5" />
          </div>
        );
    }
  };

  const getPlatformAccentColor = (platform: string) => {
    switch (platform.toLowerCase()) {
      case 'twitter':
        return 'group-hover:border-zinc-500 dark:group-hover:border-zinc-300';
      case 'linkedin':
        return 'group-hover:border-blue-500/55 dark:group-hover:border-blue-500/70';
      case 'instagram':
        return 'group-hover:border-pink-500/55 dark:group-hover:border-purple-500/70';
      case 'facebook':
        return 'group-hover:border-blue-600/55 dark:group-hover:border-blue-600/70';
      case 'youtube':
        return 'group-hover:border-red-500/55 dark:group-hover:border-red-500/70';
      case 'tiktok':
        return 'group-hover:border-cyan-400/55 dark:group-hover:border-teal-400/70';
      default:
        return 'group-hover:border-violet-500/55 dark:group-hover:border-violet-500/70';
    }
  };

  const isExpiringSoon = account.expiresAt && (new Date(account.expiresAt).getTime() - Date.now() < 7 * 24 * 60 * 60 * 1000);

  const statusBadge = () => {
    if (account.status === 'active' && !isExpiringSoon) {
      return (
        <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900/30">
          <ShieldCheck className="w-3 h-3 mr-0.5" />
          <span>Active</span>
        </span>
      );
    }
    if (account.status === 'outdated' || isExpiringSoon) {
      return (
        <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400 border border-amber-100 dark:border-amber-900/30 animate-pulse">
          <AlertCircle className="w-3 h-3 mr-0.5" />
          <span>Expires Soon</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-slate-100 text-slate-500 dark:bg-zinc-800 dark:text-zinc-400 border border-slate-205 dark:border-white/5">
        <span>Disconnected</span>
      </span>
    );
  };

  const handleActionClick = () => {
    setInternalLoading(true);
    const actionType = account.status === 'active' ? 'disconnect' : account.status === 'outdated' ? 'reconnect' : 'connect';
    
    if (actionType === 'disconnect') {
      setIsConfirmOpen(true);
      setInternalLoading(false);
    } else {
      onConnectToggle(account.id, actionType);
      setTimeout(() => {
        setInternalLoading(false);
      }, 1500);
    }
  };

  const handleDisconnectConfirm = () => {
    setIsConfirmOpen(false);
    onConnectToggle(account.id, 'disconnect');
  };

  const handleRefreshStats = async () => {
    setIsRefreshing(true);
    const toastId = toast.loading(`Refreshing ${account.platform} account data...`);
    try {
      const res = await fetch('/api/accounts/refresh', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId: userId,
          platform: account.platform,
        }),
      });

      if (res.ok) {
        const payload = await res.json();
        if (payload.success) {
          toast.success('Stats refreshed successfully from platform API!', { id: toastId });
          if (onRefresh) onRefresh();
        } else {
          throw new Error(payload.error || 'Server rejected request');
        }
      } else {
        throw new Error('API server rejection');
      }
    } catch (err: any) {
      toast.error(`Refresh failed: ${err?.message || err}`, { id: toastId });
    } finally {
      setIsRefreshing(false);
    }
  };

  const dbDetails = account.dbDetails || {};
  const isTikTok = account.platform === 'tiktok';
  const description = isTikTok ? (dbDetails.bio || 'No TikTok bio provided.') : (dbDetails.description || `Connected ${account.platform} handle in secondary visual publishing networks.`);
  const postCount = dbDetails.videoCount || '0';
  const realViews = parseInt(dbDetails.viewCount || '0', 10) || 0;
  const realLikes = parseInt(dbDetails.likesCount || '0', 10) || 0;
  const totalViews = isTikTok ? (realViews > 0 ? String(realViews) : String(realLikes)) : (dbDetails.viewCount || '0');
  const resolvedDisplayName = account.displayName || dbDetails.displayName || dbDetails.accountName || account.username;
  const resolvedHandle = (account.handle || dbDetails.customUrl || account.username || '').replace(/^@/, '');
  const bannerUrl = dbDetails.bannerUrl;

  return (
    <motion.div
      whileHover={{ y: -3 }}
      className={`group relative bg-white dark:bg-[#0c0c0e]/60 rounded-3xl border border-slate-200/60 dark:border-white/5 p-5 flex flex-col justify-between transition-all duration-300 shadow-xs ${getPlatformAccentColor(
        account.platform
      )}`}
      id={`platform-card-${account.id}`}
    >
      <div className="space-y-4">
        {/* Top Header Row of Platform badge */}
        <div className="flex items-start justify-between font-sans">
          <div className="flex items-center space-x-3.5">
            {account.isConnected && account.avatarUrl ? (
              <div className="relative shrink-0 select-none">
                <img 
                  src={account.avatarUrl} 
                  alt={`${account.username}'s avatar`} 
                  className="w-11 h-11 rounded-xl object-cover border border-slate-200 dark:border-white/10" 
                  referrerPolicy="no-referrer"
                />
                <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-md bg-white p-0.5 shadow-sm dark:bg-[#0c0c0e] flex items-center justify-center border border-slate-200/50 dark:border-white/5">
                  {account.platform === 'youtube' && <Youtube className="w-3.5 h-3.5 text-red-600" />}
                  {account.platform === 'twitter' && <Twitter className="w-3.5 h-3.5 text-black dark:text-white" />}
                  {account.platform === 'linkedin' && <Linkedin className="w-3.5 h-3.5 text-blue-600" />}
                  {account.platform === 'instagram' && <Instagram className="w-3.5 h-3.5 text-pink-500" />}
                  {account.platform === 'facebook' && <Facebook className="w-3.5 h-3.5 text-blue-700" />}
                  {account.platform === 'tiktok' && <Music className="w-3.5 h-3.5 text-black dark:text-white" />}
                </div>
              </div>
            ) : (
              getPlatformIcon(account.platform)
            )}
            <div className="min-w-0">
              <span className="block text-xs text-slate-400 font-bold capitalize font-mono shrink-0">
                {account.platform} Studio
              </span>
              <span className="block text-sm font-black text-slate-850 dark:text-white truncate max-w-[180px]">
                {account.isConnected ? (resolvedDisplayName || `@${resolvedHandle}`) : 'Not Linked'}
              </span>
              {account.isConnected && resolvedHandle && resolvedHandle !== resolvedDisplayName && (
                <span className="block text-[10px] font-mono text-slate-400 truncate max-w-[180px]">
                  @{resolvedHandle}
                </span>
              )}
            </div>
          </div>
          {statusBadge()}
        </div>

        {/* Account Analytics Sub-Stats snippet */}
        <div className="p-3 bg-slate-50 dark:bg-zinc-900/40 border border-slate-150/40 dark:border-white/2 rounded-2xl space-y-2 select-none font-sans">
          <div className="flex items-center justify-between">
            <span className="text-[10px] text-slate-400 dark:text-zinc-500 font-bold font-mono uppercase tracking-wider flex items-center gap-1">
              <Users className="w-3 h-3 text-slate-400" />
              <span>Followers</span>
            </span>
            <span className="text-xs font-black font-mono text-slate-800 dark:text-zinc-200">
              {account.isConnected ? (account.followers || 0).toLocaleString() : '—'}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[10px] text-slate-400 dark:text-zinc-500 font-bold font-mono uppercase tracking-wider flex items-center gap-1">
              <Activity className="w-3 h-3 text-slate-400" />
              <span>{isTikTok && realViews === 0 ? 'Total Likes' : 'Avg Views'}</span>
            </span>
            <span className="text-xs font-black font-mono text-slate-800 dark:text-zinc-200">
              {account.isConnected
                ? isTikTok && realViews === 0
                  ? realLikes.toLocaleString()
                  : account.averageReach || 'N/A'
                : '—'}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-5 pt-3 border-t border-slate-100 dark:border-white/3 font-sans">
        {account.isConnected && (
          <button
            type="button"
            onClick={() => setIsDetailsOpen(true)}
            className="w-full mb-2 py-2 px-4 rounded-xl border border-slate-200/80 dark:border-white/10 text-slate-700 dark:text-zinc-300 hover:text-slate-950 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-white/5 transition flex items-center justify-center space-x-1.5 cursor-pointer text-xs font-bold"
          >
            <Info className="w-3.5 h-3.5" />
            <span>View Details</span>
          </button>
        )}

        <ConnectButton
          isConnected={account.isConnected}
          status={account.status}
          onClick={handleActionClick}
          isLoading={internalLoading}
        />
      </div>

      {/* DISCONNECT CONFIRMATION MODAL */}
      <AnimatePresence>
        {isConfirmOpen && typeof document !== 'undefined' && createPortal(
          <div 
            className="fixed inset-0 z-[9990] flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-4" 
            id={`${account.platform}-platform-card-disconnect-dialog`}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-white/10 rounded-2xl w-full max-w-sm p-6 shadow-2xl space-y-4 text-center font-sans"
            >
              <div className="w-12 h-12 rounded-full bg-rose-100 dark:bg-rose-950/20 text-rose-650 flex items-center justify-center mx-auto text-xl">
                <AlertCircle className="w-6 h-6" />
              </div>

              <div className="space-y-1.5">
                <h3 className="font-display font-black text-sm text-slate-900 dark:text-white">
                  Disconnect {account.platform.toUpperCase()} Account?
                </h3>
                <p className="text-xs leading-relaxed text-slate-500 dark:text-zinc-400">
                  Are you sure you want to disconnect <strong>@{account.username || account.platform}</strong>? This will revoke all access and remove your data.
                </p>
              </div>

              <div className="flex items-center space-x-3 pt-2">
                <button
                  type="button"
                  onClick={handleDisconnectConfirm}
                  className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-750 text-white text-xs font-bold transition cursor-pointer"
                >
                  Yes, Disconnect
                </button>
                <button
                  type="button"
                  onClick={() => setIsConfirmOpen(false)}
                  className="flex-1 py-2 rounded-xl border border-slate-205 dark:border-white/10 text-xs font-bold text-slate-500 dark:text-zinc-350 transition cursor-pointer hover:bg-slate-50 dark:hover:bg-white/5"
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          </div>,
          document.body
        )}
      </AnimatePresence>

      {/* COMPREHENSIVE VIEW DETAILS MODAL */}
      <AnimatePresence>
        {isDetailsOpen && typeof document !== 'undefined' && createPortal(
          <div 
            className="fixed inset-0 z-[9990] flex items-center justify-center bg-black/85 backdrop-blur-sm p-3 sm:p-4" 
            id={`${account.platform}-platform-card-details-modal`}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white dark:bg-[#0c0c0e] border border-slate-200 dark:border-white/10 rounded-2xl w-full max-w-lg max-h-[92dvh] overflow-y-auto shadow-2xl relative font-sans"
            >
              {/* Profile banner / Cover image */}
              <div className="h-28 w-full bg-slate-950 overflow-hidden relative border-b border-slate-200 dark:border-white/5">
                {bannerUrl ? (
                  <img 
                    src={bannerUrl} 
                    alt="Account display cover background" 
                    className="w-full h-full object-cover" 
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="absolute inset-0 bg-gradient-to-r from-violet-600/30 to-indigo-700/50 flex items-center justify-center text-white/5 select-none">
                    <span className="font-display font-black tracking-widest text-4xl uppercase">{account.platform} Studio</span>
                  </div>
                )}
              </div>

              {/* Close Button x */}
              <button
                onClick={() => setIsDetailsOpen(false)}
                className="absolute top-3.5 right-3.5 p-1 rounded-full bg-black/45 text-white hover:bg-black/65 transition cursor-pointer z-20"
              >
                <X className="w-4 h-4" />
              </button>

              {/* Avatar, Identity and stats details */}
              <div className="p-6 pt-0 relative space-y-4 font-sans">
                <div className="flex items-end space-x-4 -mt-10 relative z-10 pl-2">
                  <div className="w-20 h-20 rounded-2xl bg-white dark:bg-zinc-800 p-1 border border-slate-100 dark:border-white/5 shadow-lg overflow-hidden shrink-0">
                    <img 
                      src={account.avatarUrl} 
                      alt="Profile Avatar" 
                      className="w-full h-full object-cover rounded-xl" 
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <div className="pb-1">
                    <h3 className="font-display font-black text-lg text-slate-900 dark:text-white leading-tight flex items-center gap-1.5 animate-pulse-none">
                      <span>{isTikTok ? (dbDetails.displayName || account.username || 'TikTok Creator') : (dbDetails.accountName || account.username || account.platform)}</span>
                      {isTikTok && dbDetails.isVerified && (
                        <ShieldCheck className="w-4 h-4 text-cyan-405 shrink-0" title="Verified Creator" />
                      )}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-zinc-500 font-mono">
                      @{account.username || 'connected_profile'}
                    </p>
                  </div>
                </div>

                {/* Profile Description */}
                <div className="space-y-1 bg-slate-50/50 dark:bg-white/1 p-3.5 rounded-xl border border-slate-150/40 dark:border-white/5">
                  <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider block">Bio / Description</span>
                  <p className="text-xs text-slate-600 dark:text-zinc-350 leading-relaxed max-h-24 overflow-y-auto scrollbar-thin">
                    {description}
                  </p>
                </div>

                {/* Statistics Grid */}
                <div className="bg-slate-50 dark:bg-white/3 rounded-xl p-4 border border-slate-150/50 dark:border-white/5 grid grid-cols-3 gap-4 text-center">
                  <div>
                    <span className="block text-[10px] uppercase font-semibold text-slate-400 tracking-wider">Followers</span>
                    <span className="block text-md font-black text-slate-950 dark:text-white mt-1 font-mono">
                      {(account.followers || 0).toLocaleString()}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[10px] uppercase font-semibold text-slate-400 tracking-wider">
                      {isTikTok ? 'Videos' : 'Posts Count'}
                    </span>
                    <span className="block text-md font-black text-slate-950 dark:text-white mt-1 font-mono">
                      {parseInt(postCount, 10).toLocaleString()}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[10px] uppercase font-semibold text-slate-400 tracking-wider">
                      {isTikTok && realViews === 0 ? 'Likes' : 'Total Views'}
                    </span>
                    <span className="block text-md font-black text-slate-950 dark:text-white mt-1 font-mono">
                      {parseInt(totalViews, 10).toLocaleString()}
                    </span>
                  </div>
                </div>

                {/* Grid Details (Country, Join Date, Connection Status) */}
                <div className="space-y-2 text-xs text-slate-605 dark:text-zinc-350 border-t border-slate-100 dark:border-white/5 pt-4">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Connection Status</span>
                    <span className="font-bold flex items-center text-emerald-605 dark:text-emerald-400">
                      <CheckCircle className="w-3.5 h-3.5 mr-1" /> Active & Syncing
                    </span>
                  </div>

                  {isTikTok && dbDetails.profileDeepLink && (
                    <div className="flex justify-between">
                      <span className="text-slate-405">TikTok profile</span>
                      <a 
                        href={dbDetails.profileDeepLink} 
                        target="_blank" 
                        rel="noopener noreferrer" 
                        className="font-bold text-violet-605 hover:underline flex items-center gap-1"
                      >
                        <span>View profile web</span>
                        <Globe className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  )}

                  {dbDetails.country && (
                    <div className="flex justify-between">
                      <span className="text-slate-400">Country/Region</span>
                      <span className="font-bold">{dbDetails.country}</span>
                    </div>
                  )}

                  {dbDetails.channelPublishedAt && (
                    <div className="flex justify-between">
                      <span className="text-slate-400">Join Date</span>
                      <span className="font-bold font-mono">
                        {new Date(dbDetails.channelPublishedAt).toLocaleDateString(undefined, {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric'
                        })}
                      </span>
                    </div>
                  )}

                  {account.expiresAt && (
                    <div className="flex justify-between">
                      <span className="text-slate-400">Token Remains valid until</span>
                      <span className="font-bold font-mono text-zinc-400">
                        {new Date(account.expiresAt).toLocaleDateString(undefined, {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric'
                        })}
                      </span>
                    </div>
                  )}
                </div>

                {/* Footer and Refresh Button Row */}
                <div className="pt-3 border-t border-slate-100 dark:border-white/5 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    disabled={isRefreshing}
                    onClick={handleRefreshStats}
                    className="px-4 py-2 bg-violet-605 text-white rounded-xl text-xs font-black shadow-sm flex items-center gap-1.5 transition hover:bg-violet-750 disabled:bg-violet-405 disabled:cursor-not-allowed cursor-pointer"
                  >
                    {isRefreshing ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <RefreshCw className="w-3.5 h-3.5" />
                    )}
                    <span>Refresh Stats</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsDetailsOpen(false)}
                    className="px-4 py-2 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-bold text-slate-500 hover:text-slate-705 dark:hover:text-white transition cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            </motion.div>
          </div>,
          document.body
        )}
      </AnimatePresence>
    </motion.div>
  );
}
