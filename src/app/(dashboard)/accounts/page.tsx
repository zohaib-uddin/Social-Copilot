import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Globe, Users, Plus, ShieldCheck, ChevronDown, CheckCircle, AlertTriangle, ShieldX, Info, Loader2, Trash2, Facebook, Instagram, Link2, RefreshCw } from 'lucide-react';
import PlatformCard, { SocialAccountExtended } from '../../../components/accounts/platform-card';
import YouTubeAccountCard from '../../../../components/accounts/youtube-account-card';
import { useSafeUser } from '../../../lib/clerk-bridge';

const defaultPlatforms: Array<'youtube' | 'linkedin' | 'tiktok'> = [
  'youtube', 'linkedin', 'tiktok'
];

export default function SocialAccountsPage() {
  const { user, isLoaded } = useSafeUser();
  const userId = user?.id || 'user_dev';

  const [dbAccounts, setDbAccounts] = useState<SocialAccountExtended[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDropdownActive, setIsDropdownActive] = useState(false);
  const [refreshingPlatform, setRefreshingPlatform] = useState<string | null>(null);
  const [notification, setNotification] = useState<{
    type: 'success' | 'warning' | 'info';
    message: string;
  } | null>(null);

  const handleRefreshPlatform = async (platform: string) => {
    setRefreshingPlatform(platform);
    try {
      const res = await fetch('/api/accounts/refresh', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, platform }),
      });
      const payload = await res.json();
      if (res.ok && payload.success) {
        await fetchAccounts();
        setNotification({
          type: 'success',
          message: `Synced latest real stats for ${platform.replace('_', ' ').toUpperCase()}.`,
        });
      } else {
        setNotification({
          type: 'warning',
          message: payload.error || `Could not refresh ${platform} stats.`,
        });
      }
      setTimeout(() => setNotification(null), 4000);
    } catch (err: any) {
      setNotification({
        type: 'warning',
        message: err?.message || `Failed to refresh ${platform} stats.`,
      });
      setTimeout(() => setNotification(null), 4000);
    } finally {
      setRefreshingPlatform(null);
    }
  };

  // Fetch updated social connections from Neon DB
  const fetchAccounts = async () => {
    try {
      const emailParam = user?.emailAddresses?.[0]?.emailAddress ? `&email=${encodeURIComponent(user.emailAddresses[0].emailAddress)}` : '';
      const nameParam = (user?.fullName || user?.firstName) ? `&name=${encodeURIComponent(user.fullName || user.firstName || '')}` : '';
      const res = await fetch(`/api/accounts?userId=${userId}${emailParam}${nameParam}`);
      if (res.ok) {
        const payload = await res.json();
        if (payload.success) {
          setDbAccounts(payload.data);
        }
      }
    } catch (err) {
      console.error('[Accounts Page] Failed to fetch credentials:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isLoaded) {
      fetchAccounts();
    }
  }, [userId, isLoaded]);

  // Check for error and connection failure parameters on load
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const errorParam = params.get('error');
      const messageParam = params.get('message');
      
      if (errorParam === 'facebook_connection_failed') {
        setNotification({
          type: 'warning',
          message: `Meta connection failed: ${messageParam || 'Unknown Meta Authorization Error.'}`,
        });
        
        // Clean up URL query parameters
        const cleanUrl = window.location.pathname;
        window.history.replaceState({}, document.title, cleanUrl);
        
        setTimeout(() => setNotification(null), 8000);
      }
    }
  }, []);

  // Global listener for popup message channels
  useEffect(() => {
    const handleOAuthMessage = (event: MessageEvent) => {
      if (event.data?.type === 'OAUTH_AUTH_SUCCESS') {
        const platform = event.data?.platform;
        fetchAccounts();
        setNotification({
          type: 'success',
          message: `Elegantly synchronized your ${platform?.toUpperCase()} profile to standard production channels!`,
        });
        setTimeout(() => setNotification(null), 4500);
      } else if (event.data?.type === 'OAUTH_AUTH_ERROR') {
        setNotification({
          type: 'warning',
          message: `OAuth pipeline declined: ${event.data?.error || 'Integration verification failure.'}`,
        });
        setTimeout(() => setNotification(null), 5500);
      }
    };

    window.addEventListener('message', handleOAuthMessage);
    return () => window.removeEventListener('message', handleOAuthMessage);
  }, [userId]);

  // Populate actual list by merging db states with default matrices
  const accounts: SocialAccountExtended[] = defaultPlatforms.map((plat) => {
    const existing = dbAccounts.find((acc) => acc.platform === plat);
    if (existing) {
      return existing;
    }
    return {
      id: `placeholder_${plat}`,
      platform: plat,
      username: '',
      avatarUrl: '',
      followers: 0,
      averageReach: '',
      isConnected: false,
      status: 'disconnected',
      expiresAt: null,
    };
  });

  // Handle connects, disconnects, or reconnect triggers
  const handleConnectToggle = async (id: string, action: 'connect' | 'disconnect' | 'reconnect') => {
    const target = accounts.find((acc) => acc.id === id);
    if (!target) return;

    if (action === 'disconnect') {
      try {
        const res = await fetch('/api/accounts/disconnect', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            userId,
            platform: target.platform,
          }),
        });
        if (res.ok) {
          fetchAccounts();
          setNotification({
            type: 'info',
            message: `Successfully unlinked the @${target.username || target.platform} social profile from credentials matrix.`,
          });
        } else {
          throw new Error('API server rejection.');
        }
      } catch (err: any) {
        setNotification({
          type: 'warning',
          message: `Failed to unlink card: ${err?.message || err}`,
        });
      }
      setTimeout(() => setNotification(null), 4000);
    } else {
      // Connect / Reconnect triggers Authorization Popup Window
      const width = 620;
      const height = 720;
      const left = window.screen.width / 2 - width / 2;
      const top = window.screen.height / 2 - height / 2;

      const authPopup = window.open(
        `/api/oauth/${target.platform}/authorize?userId=${userId}`,
        `oauth_connect_${target.platform}`,
        `width=${width},height=${height},left=${left},top=${top},status=no,resizable=yes`
      );

      if (!authPopup) {
        setNotification({
          type: 'warning',
          message: 'Popup window blocked by the browser. Please allow popups to initiate social OAuth paths.',
        });
        setTimeout(() => setNotification(null), 5000);
      }
    }
  };

  const handleAddNewPlatform = (platform: 'twitter' | 'linkedin' | 'instagram' | 'facebook' | 'tiktok' | 'youtube') => {
    setIsDropdownActive(false);
    
    if (platform === 'facebook' || platform === 'instagram') {
      // Direct Meta Auth popup!
      const width = 620;
      const height = 720;
      const left = window.screen.width / 2 - width / 2;
      const top = window.screen.height / 2 - height / 2;

      const authPopup = window.open(
        `/api/oauth/facebook/authorize?userId=${userId}`,
        `oauth_connect_meta`,
        `width=${width},height=${height},left=${left},top=${top},status=no,resizable=yes`
      );

      if (!authPopup) {
        setNotification({
          type: 'warning',
          message: 'Popup window blocked by the browser. Please allow popups to initiate Meta OAuth.',
        });
        setTimeout(() => setNotification(null), 5000);
      }
      return;
    }

    const existing = accounts.find((acc) => acc.platform === platform);
    if (existing && existing.isConnected) {
      setNotification({
        type: 'warning',
        message: `An account for ${platform.toUpperCase()} is already connected. Reconnect or Disconnect first.`,
      });
      setTimeout(() => setNotification(null), 4000);
      return;
    }
    
    // Trigger OAuth linkage syncer 
    handleConnectToggle(existing?.id || `placeholder_${platform}`, 'connect');
  };

  const handleDeleteAccount = async (accountDbId: string, accountName: string) => {
    try {
      const res = await fetch(`/api/accounts?id=${accountDbId}&userId=${userId}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        fetchAccounts();
        setNotification({
          type: 'success',
          message: `Successfully disconnected and revoked connection for: ${accountName}`,
        });
      } else {
        const errorData = await res.json();
        throw new Error(errorData.error || 'Server rejected removal.');
      }
    } catch (err: any) {
      setNotification({
        type: 'warning',
        message: `Failed to disconnect account: ${err?.message || err}`,
      });
    }
    setTimeout(() => setNotification(null), 4000);
  };

  return (
    <div className="space-y-6 text-slate-900 dark:text-zinc-100 max-w-5xl mx-auto pb-10">
      
      {/* 1. Page Header Section */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-101 dark:border-white/5 pb-5 select-none">
        <div>
          <h1 className="text-xl font-black tracking-tight font-display text-slate-950 dark:text-white flex items-center gap-2">
            <Globe className="w-5 h-5 text-violet-550" />
            <span>Connected Accounts</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
            Manage your social media profiles and connection status pathways.
          </p>
        </div>

        {/* 1.B "+ Connect Channel" multi-dropdown selector */}
        <div className="relative self-start md:self-center">
          <button
            onClick={() => setIsDropdownActive(!isDropdownActive)}
            className="px-4 py-2.5 bg-gradient-to-r from-violet-605 to-indigo-600 text-white rounded-xl text-xs font-black shadow-md hover:shadow-violet-550/15 transition cursor-pointer flex items-center space-x-1.5"
            id="connect-accounts-dropdown-trigger"
          >
            <Plus className="w-4 h-4" />
            <span>Connect Channel</span>
            <ChevronDown className={`w-3.5 h-3.5 transition duration-155 ${isDropdownActive ? 'rotate-180' : ''}`} />
          </button>

          <AnimatePresence>
            {isDropdownActive && (
              <>
                <div 
                  className="fixed inset-0 z-10 cursor-pointer" 
                  onClick={() => setIsDropdownActive(false)} 
                />
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 8, scale: 0.96 }}
                  transition={{ duration: 0.15 }}
                  className="absolute right-0 mt-2 w-52 bg-white dark:bg-[#0c0c0e] rounded-2xl border border-slate-200 dark:border-white/5 shadow-xl p-2 z-20"
                >
                  <span className="block text-[9px] font-black uppercase text-slate-400 tracking-wider p-2 font-mono">
                    Select Channel
                  </span>
                  <div className="space-y-0.5">
                    <button
                      onClick={() => handleAddNewPlatform('youtube')}
                      className="w-full text-left px-3 py-2 text-xs font-bold text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-900 rounded-xl transition cursor-pointer"
                    >
                      YouTube Studio
                    </button>
                    <button
                      onClick={() => handleAddNewPlatform('linkedin')}
                      className="w-full text-left px-3 py-2 text-xs font-bold text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-900 rounded-xl transition cursor-pointer"
                    >
                      LinkedIn
                    </button>
                    <button
                      onClick={() => handleAddNewPlatform('instagram')}
                      className="w-full text-left px-3 py-2 text-xs font-bold text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-900 rounded-xl transition cursor-pointer"
                    >
                      Instagram Direct
                    </button>
                    <button
                      onClick={() => handleAddNewPlatform('facebook')}
                      className="w-full text-left px-3 py-2 text-xs font-bold text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-900 rounded-xl transition cursor-pointer"
                    >
                      Facebook Page
                    </button>
                    <button
                      onClick={() => handleAddNewPlatform('tiktok')}
                      className="w-full text-left px-3 py-2 text-xs font-bold text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-900 rounded-xl transition cursor-pointer"
                    >
                      TikTok Creative
                    </button>
                  </div>
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* 2. State & Operation Warnings/Feeds banner if present */}
      <AnimatePresence mode="popLayout">
        {notification && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className={`p-4 rounded-2xl border flex items-start space-x-3 text-xs leading-normal select-none shadow-xs transition-colors ${
              notification.type === 'success'
                ? 'bg-emerald-50/70 border-emerald-150 text-emerald-800 dark:bg-emerald-950/20 dark:border-emerald-900/30 dark:text-emerald-400'
                : notification.type === 'warning'
                ? 'bg-amber-50/70 border-amber-150 text-amber-800 dark:bg-amber-950/20 dark:border-amber-950/30 dark:text-amber-400'
                : 'bg-indigo-50/70 border-indigo-150 text-indigo-800 dark:bg-indigo-950/20 dark:border-indigo-950/30 dark:text-indigo-400'
            }`}
            id="accounts-operational-notification"
          >
            {notification.type === 'success' && <CheckCircle className="w-4.5 h-4.5 text-emerald-500 shrink-0 mt-0.5" />}
            {notification.type === 'warning' && <AlertTriangle className="w-4.5 h-4.5 text-amber-500 shrink-0 mt-0.5" />}
            {notification.type === 'info' && <Info className="w-4.5 h-4.5 text-indigo-500 shrink-0 mt-0.5" />}

            <div className="space-y-0.5 flex-1">
              <span className="font-extrabold capitalize text-[11px] block">
                {notification.type} Transaction
              </span>
              <p className="text-[11px] text-slate-600 dark:text-zinc-450 leading-relaxed font-medium">
                {notification.message}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 3. Meta (Facebook & Instagram) Brand Hub Integration Section */}
      <div className="bg-white dark:bg-[#121214] border border-slate-200/60 dark:border-white/5 rounded-3xl p-6 shadow-xs space-y-6" id="meta-brand-hub">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-100 dark:border-white/5 pb-4">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-blue-50 dark:bg-blue-950/20 text-blue-600 dark:text-blue-400 rounded-2xl border border-blue-50/50 dark:border-blue-900/10">
              <Facebook className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900 dark:text-zinc-100">Meta Channel Hub</h3>
              <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5">Link Facebook Pages and co-publish to Instagram Business profiles simultaneously.</p>
            </div>
          </div>
          <button
            onClick={() => handleAddNewPlatform('facebook')}
            className="self-start sm:self-center px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl text-xs font-black shadow-sm shadow-blue-600/10 hover:shadow-blue-600/15 transition cursor-pointer flex items-center space-x-2"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Connect Facebook & Instagram</span>
          </button>
        </div>

        {dbAccounts.filter(acc => acc.platform === 'facebook' || acc.platform === 'facebook_profile').length === 0 ? (
          <div className="text-center py-8">
            <p className="text-xs font-medium text-slate-400 dark:text-zinc-500 mb-1">No Meta brand resources are connected yet.</p>
            <p className="text-[10px] text-slate-500 dark:text-zinc-600">Connect Facebook to discover Pages and their associated Instagram business accounts.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* 3.1 Personal Facebook Profiles (enabled & normal on Accounts page) */}
            {dbAccounts.filter(acc => acc.platform === 'facebook_profile').map(profile => {
              const displayName = profile.displayName || profile.dbDetails?.displayName || profile.dbDetails?.accountName || profile.username;
              const rawHandle = profile.handle || profile.dbDetails?.customUrl || '';
              return (
              <div key={profile.id} className="border border-violet-100/60 dark:border-violet-500/10 rounded-2xl bg-gradient-to-r from-violet-500/5 via-indigo-500/5 to-transparent overflow-hidden">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-4 gap-4">
                  <div className="flex items-center space-x-3.5">
                    <img 
                      src={profile.avatarUrl || 'https://via.placeholder.com/150'} 
                      alt={displayName} 
                      className="w-10 h-10 rounded-full object-cover border border-violet-200 dark:border-violet-500/20"
                      referrerPolicy="no-referrer"
                    />
                    <div>
                      <div className="flex items-center space-x-2 flex-wrap">
                        <span className="text-xs font-extrabold text-slate-900 dark:text-zinc-100">{displayName}</span>
                        <span className="px-1.5 py-0.5 bg-violet-500/15 text-[9px] font-mono font-black text-violet-600 dark:text-violet-400 tracking-tight rounded-sm uppercase">Personal Profile</span>
                      </div>
                      <div className="flex items-center flex-wrap gap-x-2.5 gap-y-0.5 mt-0.5 text-[10px] text-slate-500 dark:text-zinc-400 font-mono">
                        <span>{rawHandle && !rawHandle.startsWith('http') ? rawHandle : (profile.dbDetails?.platformAccountId ? `ID: ${profile.dbDetails.platformAccountId}` : 'Facebook User')}</span>
                        <span>&bull;</span>
                        <span>{profile.followers > 0 ? `${profile.followers.toLocaleString()} friends` : 'Friends hidden by Meta API'}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 self-end sm:self-center">
                    <button
                      onClick={() => handleRefreshPlatform('facebook_profile')}
                      disabled={refreshingPlatform === 'facebook_profile'}
                      className="p-2 text-slate-400 hover:text-violet-600 hover:bg-violet-500/5 rounded-xl transition cursor-pointer disabled:opacity-50"
                      title="Refresh Profile Stats"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${refreshingPlatform === 'facebook_profile' ? 'animate-spin' : ''}`} />
                    </button>
                    <button
                      onClick={() => handleDeleteAccount(profile.id, displayName)}
                      className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-500/5 rounded-xl transition cursor-pointer"
                      title="Disconnect Facebook Profile"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
              );
            })}

            {/* 3.2 Facebook Pages & Instagram Profiles */}
            {dbAccounts.filter(acc => acc.platform === 'facebook').map(page => {
              const linkedIgs = dbAccounts.filter(
                ig => ig.platform === 'instagram' && ig.dbDetails?.pageId === page.dbDetails?.platformAccountId
              );
              const pageName = page.displayName || page.dbDetails?.displayName || page.dbDetails?.accountName || page.username;
              const pageHandle = page.handle && !page.handle.startsWith('http') ? page.handle : (page.dbDetails?.customUrl || '');
              const pageViews = parseInt(page.dbDetails?.viewCount || '0', 10) || 0;

              return (
                <div key={page.id} className="border border-slate-200/50 dark:border-white/5 rounded-2xl bg-slate-50/50 dark:bg-zinc-900/10 overflow-hidden">
                  {/* Facebook Page Bar */}
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between p-4 bg-slate-50/30 dark:bg-zinc-900/30 gap-4">
                    <div className="flex items-center space-x-3.5">
                      <img 
                        src={page.avatarUrl || 'https://via.placeholder.com/150'} 
                        alt={pageName} 
                        className="w-10 h-10 rounded-full object-cover border border-slate-200 dark:border-white/10"
                        referrerPolicy="no-referrer"
                      />
                      <div>
                        <div className="flex items-center space-x-2 flex-wrap">
                          <span className="text-xs font-bold text-slate-900 dark:text-zinc-100">{pageName}</span>
                          {pageHandle && (
                            <span className="text-[10px] font-mono text-blue-500">{pageHandle.startsWith('@') ? pageHandle : `@${pageHandle}`}</span>
                          )}
                          <span className="px-1.5 py-0.5 bg-blue-500/10 text-[9px] font-mono text-blue-500 tracking-tight rounded-sm">Page</span>
                        </div>
                        <div className="flex items-center flex-wrap gap-x-2.5 text-[10px] text-slate-500 dark:text-zinc-400 font-mono mt-0.5">
                          <span>{(page.followers || 0).toLocaleString()} followers</span>
                          <span>&bull;</span>
                          <span>{pageViews > 0 ? `${pageViews.toLocaleString()} views` : '0 views'}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 self-end sm:self-center">
                      <button
                        onClick={() => handleRefreshPlatform('facebook')}
                        disabled={refreshingPlatform === 'facebook'}
                        className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-500/5 rounded-xl transition cursor-pointer disabled:opacity-50"
                        title="Refresh Page Stats"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${refreshingPlatform === 'facebook' ? 'animate-spin' : ''}`} />
                      </button>
                      <button
                        onClick={() => handleDeleteAccount(page.id, pageName)}
                        className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-500/5 rounded-xl transition cursor-pointer"
                        title="Disconnect Facebook Page"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Nested Instagram Business Accounts */}
                  {linkedIgs.length > 0 && (
                    <div className="border-t border-slate-200/40 dark:border-white/5 p-4 bg-white/40 dark:bg-black/10 space-y-3">
                      <div className="text-[10px] font-bold text-zinc-450 dark:text-zinc-500 uppercase tracking-widest flex items-center space-x-1">
                        <Instagram className="w-3 h-3 text-pink-500 shrink-0" />
                        <span>Linked Instagram Profiles</span>
                      </div>
                      <div className="space-y-2">
                        {linkedIgs.map(ig => {
                          const igDisplayName = ig.displayName || ig.dbDetails?.displayName || ig.username;
                          const igHandle = (ig.dbDetails?.customUrl || ig.username || '').replace(/^@/, '');
                          const igPosts = parseInt(ig.dbDetails?.videoCount || '0', 10) || 0;
                          const igViews = parseInt(ig.dbDetails?.viewCount || '0', 10) || 0;
                          return (
                          <div key={ig.id} className="flex items-center justify-between p-3 bg-slate-50/40 dark:bg-zinc-950/20 border border-slate-200/30 dark:border-white/5 rounded-xl">
                            <div className="flex items-center space-x-3">
                              <img 
                                src={ig.avatarUrl || 'https://via.placeholder.com/150'} 
                                alt={igHandle} 
                                className="w-8 h-8 rounded-full object-cover border border-slate-200/50 dark:border-white/5"
                                referrerPolicy="no-referrer"
                              />
                              <div>
                                <div className="text-xs font-bold text-slate-900 dark:text-zinc-200 flex items-center flex-wrap gap-1.5">
                                  <span>{igDisplayName}</span>
                                  {igHandle && (
                                    <span className="text-[10px] font-mono text-pink-500">@{igHandle}</span>
                                  )}
                                  <span className="px-1 py-0.2 bg-pink-500/10 text-[8px] font-mono text-pink-500 tracking-tight rounded-sm">Business</span>
                                </div>
                                <div className="flex items-center flex-wrap gap-x-2 text-[9px] text-zinc-500 font-mono mt-0.5">
                                  <span>{(ig.followers || 0).toLocaleString()} followers</span>
                                  <span>&bull;</span>
                                  <span>{igPosts.toLocaleString()} posts</span>
                                  <span>&bull;</span>
                                  <span>{igViews > 0 ? `${igViews.toLocaleString()} views` : '0 views'}</span>
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => handleRefreshPlatform('instagram')}
                                disabled={refreshingPlatform === 'instagram'}
                                className="p-1.5 text-slate-400 hover:text-pink-500 hover:bg-pink-500/5 rounded-lg transition cursor-pointer disabled:opacity-50"
                                title="Refresh Instagram Stats"
                              >
                                <RefreshCw className={`w-3 h-3 ${refreshingPlatform === 'instagram' ? 'animate-spin' : ''}`} />
                              </button>
                              <button
                                onClick={() => handleDeleteAccount(ig.id, igHandle || igDisplayName)}
                                className="p-1.5 text-slate-400 hover:text-rose-500 hover:bg-rose-500/5 rounded-lg transition cursor-pointer"
                                title="Disconnect Instagram Account"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 4. Column representation of connected channels */}
      <div className="flex flex-col gap-6 w-full" id="connected-accounts-list">
        {accounts.map((acc) => 
          acc.platform === 'youtube' ? (
            <div className="w-full" key={acc.id}>
              <YouTubeAccountCard
                userId={userId}
                isConnected={acc.isConnected}
                dbDetails={(acc as any).dbDetails || null}
                onRefresh={fetchAccounts}
              />
            </div>
          ) : (
            <PlatformCard
              key={acc.id}
              account={acc}
              onConnectToggle={handleConnectToggle}
              onRefresh={fetchAccounts}
            />
          )
        )}
      </div>

      {/* 4. Security / Integrity footer panel */}
      <div className="p-5 border border-slate-200/50 dark:border-white/5 rounded-3xl bg-slate-50/10 dark:bg-white/1 select-none flex items-start gap-3.5">
        <div className="p-2 bg-indigo-50 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/30 text-indigo-605 dark:text-indigo-401 rounded-xl shrink-0">
          <Globe className="w-4 h-4" />
        </div>
        <div className="space-y-1">
          <h4 className="text-xs font-extrabold text-slate-850 dark:text-zinc-200">
            Secure OAuth Platform Connections
          </h4>
          <p className="text-[11px] text-slate-500 dark:text-zinc-400 leading-relaxed max-w-2xl">
            Social Copilot uses offical Graph APIs and secure OAuth 2.0 protocols to authenticate accounts without storing passwords. Access remains valid for 60 to 90 days depending on network guidelines, requiring token synchronization.
          </p>
        </div>
      </div>

    </div>
  );
}
