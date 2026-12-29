import React, { useState } from 'react';
import { Youtube, Users, Video, Eye, Globe, Calendar, Info, Trash2, ExternalLink, CheckCircle, AlertTriangle, X, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { useUser } from '@clerk/clerk-react';

export interface YouTubeChannelDetails {
  id: string;
  userId: string;
  platform: 'youtube';
  platformAccountId: string;
  accountName: string;
  avatarUrl: string | null;
  customUrl: string | null;
  description: string | null;
  subscriberCount: string | null;
  videoCount: string | null;
  viewCount: string | null;
  country: string | null;
  channelPublishedAt: string | Date | null;
  bannerUrl: string | null;
}

interface YouTubeAccountCardProps {
  userId?: string;
  isConnected: boolean;
  dbDetails: YouTubeChannelDetails | null;
  onRefresh: () => void;
}

export default function YouTubeAccountCard({
  userId: propUserId,
  isConnected,
  dbDetails,
  onRefresh,
}: YouTubeAccountCardProps) {
  const { user } = useUser();
  const userId = propUserId || user?.id || 'user_dev';

  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isDisconnecting, setIsDisconnecting] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefreshStats = async () => {
    setIsRefreshing(true);
    const toastId = toast.loading('Refreshing YouTube account data...');
    try {
      const res = await fetch('/api/accounts/refresh', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId,
          platform: 'youtube',
        }),
      });

      if (res.ok) {
        const payload = await res.json();
        if (payload.success) {
          toast.success('Stats refreshed successfully from platform API!', { id: toastId });
          onRefresh();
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

  // Triggering Google OAuth flow
  const handleConnect = () => {
    // Open in a popup or new window for smooth Oauth completion 
    const width = 600;
    const height = 700;
    const left = window.screen.width / 2 - width / 2;
    const top = window.screen.height / 2 - height / 2;

    const authWindow = window.open(
      `/api/oauth/youtube/authorize?userId=${userId}`,
      'youtube_oauth',
      `width=${width},height=${height},top=${top},left=${left},scrollbars=yes,status=yes`
    );

    // Listen for authentication completion messages
    const handleOauthMessage = (event: MessageEvent) => {
      // Accept local development or run.app origins
      if (!event.origin.endsWith('.run.app') && !event.origin.includes('localhost')) {
        return;
      }
      if (event.data?.type === 'OAUTH_AUTH_SUCCESS' && event.data?.platform === 'youtube') {
        toast.success('YouTube channel connected successfully!');
        onRefresh();
        window.removeEventListener('message', handleOauthMessage);
      } else if (event.data?.type === 'OAUTH_AUTH_ERROR') {
        toast.error(`Handshake failed: ${event.data.error || 'User cancelled consent'}`);
        window.removeEventListener('message', handleOauthMessage);
      }
    };

    window.addEventListener('message', handleOauthMessage);

    // Check periodically if window was closed
    const timer = setInterval(() => {
      if (!authWindow || authWindow.closed) {
        clearInterval(timer);
        onRefresh(); // always force reload to detect state change if fallback occurred
      }
    }, 1000);
  };

  // Disconnect & Revoke process
  const handleDisconnect = async () => {
    setIsDisconnecting(true);
    const toastId = toast.loading('Disconnecting channel & revoking API access tokens...');

    try {
      const response = await fetch('/api/accounts/disconnect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, platform: 'youtube' }),
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Failed to disconnect YouTube account.');
      }

      toast.success('Account disconnected successfully', { id: toastId });
      setIsConfirmOpen(false);
      onRefresh();
    } catch (err: any) {
      toast.error(err.message || 'Error occurred disconnecting.', { id: toastId });
    } finally {
      setIsDisconnecting(false);
    }
  };

  // Formatter for numbers
  const formatNumber = (numStr: string | null) => {
    if (!numStr) return '0';
    const num = parseInt(numStr, 10);
    if (isNaN(num)) return numStr;
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1) + 'M';
    }
    if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'K';
    }
    return num.toLocaleString();
  };

  return (
    <div 
      className="p-6 rounded-2xl bg-white dark:bg-zinc-900 border border-slate-200/55 dark:border-white/10 shadow-sm transition hover:shadow-md relative overflow-hidden" 
      id="youtube-custom-account-card-node"
    >
      {/* Red vertical accents line */}
      <div className="absolute top-0 left-0 bottom-0 w-1 bg-red-600" />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        
        {/* Left Side: Avatar and Info */}
        <div className="flex items-center space-x-4">
          <div className="w-14 h-14 rounded-2xl bg-zinc-50 dark:bg-zinc-800 p-0.5 border border-slate-150 dark:border-white/10 shrink-0 overflow-hidden relative">
            {isConnected && dbDetails?.avatarUrl ? (
              <img 
                src={dbDetails.avatarUrl} 
                alt="YouTube Channel Avatar" 
                className="w-full h-full object-cover rounded-xl"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="w-full h-full rounded-xl bg-red-500 flex items-center justify-center text-white">
                <Youtube className="w-7 h-7" />
              </div>
            )}
          </div>

          <div>
            <div className="flex items-center space-x-2">
              <h4 className="font-display font-black text-sm text-slate-900 dark:text-white leading-tight">
                {isConnected && dbDetails ? dbDetails.accountName : 'YouTube Channel'}
              </h4>
              {isConnected && (
                <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[9px] uppercase font-black bg-emerald-100 dark:bg-emerald-950/20 text-emerald-800 dark:text-emerald-400">
                  Active
                </span>
              )}
            </div>
            
            <p className="text-xs text-slate-500 dark:text-zinc-400 font-mono mt-0.5">
              {isConnected && dbDetails?.customUrl ? dbDetails.customUrl : '@not_connected'}
            </p>
          </div>
        </div>

        {/* Right Side: Action Button row */}
        <div className="flex items-center gap-2">
          {isConnected ? (
            <>
              <button
                type="button"
                onClick={() => setIsDetailsOpen(true)}
                className="px-3.5 py-2 rounded-xl text-xs font-bold border border-slate-205 dark:border-white/10 text-slate-700 dark:text-zinc-300 hover:text-slate-950 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-white/5 transition flex items-center space-x-1.5 cursor-pointer"
                title="View detailed channel metrics"
              >
                <Info className="w-3.5 h-3.5" />
                <span>View Details</span>
              </button>

              <button
                type="button"
                onClick={() => setIsConfirmOpen(true)}
                className="px-3.5 py-2 rounded-xl text-xs font-bold bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/20 dark:hover:bg-rose-900/30 text-rose-650 dark:text-rose-400 transition flex items-center space-x-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Disconnect</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={handleConnect}
              className="px-5 py-2 rounded-xl text-xs font-extrabold bg-red-600 hover:bg-red-750 text-white transition flex items-center space-x-1.5 cursor-pointer shadow-sm shadow-red-500/10"
            >
              <Youtube className="w-3.5 h-3.5" />
              <span>Connect Channel</span>
            </button>
          )}
        </div>
      </div>

      {/* Brief descriptive text if connected */}
      {isConnected && dbDetails?.description && (
        <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-4 leading-relaxed line-clamp-2 max-w-2xl">
          {dbDetails.description}
        </p>
      )}

      {/* Basic Metrics mini-row if connected */}
      {isConnected && dbDetails && (
        <div className="grid grid-cols-3 gap-4 bg-slate-50/70 dark:bg-white/1 rounded-xl p-3 border border-slate-150/40 dark:border-white/5 mt-4 text-center font-sans">
          <div>
            <span className="block text-[9px] uppercase font-bold text-slate-400 tracking-wider">Subscribers</span>
            <span className="block text-xs font-extrabold text-slate-900 dark:text-white mt-0.5">
              {formatNumber(dbDetails.subscriberCount)}
            </span>
          </div>
          <div>
            <span className="block text-[9px] uppercase font-bold text-slate-400 tracking-wider">Videos</span>
            <span className="block text-xs font-extrabold text-slate-900 dark:text-white mt-0.5">
              {formatNumber(dbDetails.videoCount)}
            </span>
          </div>
          <div>
            <span className="block text-[9px] uppercase font-bold text-slate-400 tracking-wider">Views</span>
            <span className="block text-xs font-extrabold text-slate-900 dark:text-white mt-0.5 font-mono">
              {formatNumber(dbDetails.viewCount)}
            </span>
          </div>
        </div>
      )}

      {/* DETAILS VIEW MODAL */}
      {isDetailsOpen && dbDetails && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4 animate-fade-in" 
          id="youtube-card-details-modal"
        >
          <div className="bg-white dark:bg-zinc-900 border border-slate-205 dark:border-white/10 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl relative">
            {/* Banner strip */}
            <div className="h-28 w-full bg-slate-900 overflow-hidden relative border-b border-slate-200 dark:border-white/5">
              {dbDetails.bannerUrl ? (
                <img 
                  src={dbDetails.bannerUrl} 
                  alt="Channel Banner background" 
                  className="w-full h-full object-cover" 
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="absolute inset-0 bg-gradient-to-r from-red-600/30 to-rose-700/50 flex items-center justify-center text-white/5 select-none">
                  <span className="font-display font-black tracking-widest text-4xl">YouTube Studio</span>
                </div>
              )}
            </div>

            {/* Close button x */}
            <button
              onClick={() => setIsDetailsOpen(false)}
              className="absolute top-3.5 right-3.5 p-1 rounded-full bg-black/45 text-white hover:bg-black/65 transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Profile Avatar and Info block */}
            <div className="p-6 pt-0 relative space-y-4">
              <div className="flex items-end space-x-4 -mt-10 relative z-10 pl-2">
                <div className="w-20 h-20 rounded-2xl bg-white dark:bg-zinc-850 p-1 border border-slate-100 dark:border-white/5 shadow-lg overflow-hidden shrink-0">
                  {dbDetails.avatarUrl ? (
                    <img 
                      src={dbDetails.avatarUrl} 
                      alt="Channel logo" 
                      className="w-full h-full object-cover rounded-xl" 
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-full h-full bg-red-550 flex items-center justify-center text-white text-2xl font-black">
                      YT
                    </div>
                  )}
                </div>
                <div className="pb-1">
                  <h3 className="font-display font-black text-lg text-slate-1000 dark:text-white leading-tight">
                    {dbDetails.accountName}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-zinc-400 font-mono">
                    {dbDetails.customUrl || '@no_handle'}
                  </p>
                </div>
              </div>

              {/* Description */}
              {dbDetails.description && (
                <div className="space-y-1 bg-slate-50/50 dark:bg-white/1 p-3.5 rounded-xl border border-slate-150/40 dark:border-white/5">
                  <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Channel Description</span>
                  <p className="text-xs text-slate-600 dark:text-zinc-300 leading-relaxed font-sans max-h-24 overflow-y-auto scrollbar-thin">
                    {dbDetails.description}
                  </p>
                </div>
              )}

              {/* Metrics block */}
              <div className="bg-slate-50 dark:bg-white/3 rounded-xl p-4 border border-slate-100 dark:border-white/5 grid grid-cols-3 gap-4 text-center font-sans">
                <div>
                  <span className="block text-[10px] uppercase font-bold text-slate-400 tracking-wider">Subscribers</span>
                  <span className="block text-md font-extrabold text-slate-900 dark:text-white mt-1">
                    {parseInt(dbDetails.subscriberCount || '0', 10).toLocaleString()}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] uppercase font-bold text-slate-400 tracking-wider">Total Videos</span>
                  <span className="block text-md font-extrabold text-slate-900 dark:text-white mt-1">
                    {parseInt(dbDetails.videoCount || '0', 10).toLocaleString()}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] uppercase font-bold text-slate-400 tracking-wider">Total Views</span>
                  <span className="block text-md font-extrabold text-slate-900 dark:text-white mt-1 font-mono">
                    {parseInt(dbDetails.viewCount || '0', 10).toLocaleString()}
                  </span>
                </div>
              </div>

              {/* Metadatas */}
              <div className="space-y-2 text-xs text-slate-600 dark:text-zinc-300 font-sans border-t border-slate-100 dark:border-white/5 pt-4">
                <div className="flex justify-between">
                  <span className="text-slate-400">Account status</span>
                  <span className="font-bold flex items-center text-emerald-600 dark:text-emerald-400">
                    <CheckCircle className="w-3.5 h-3.5 mr-1" /> Connected & Syncing
                  </span>
                </div>
                
                {dbDetails.country && (
                  <div className="flex justify-between">
                    <span className="text-slate-400">Country</span>
                    <span className="font-bold">{dbDetails.country}</span>
                  </div>
                )}

                {dbDetails.channelPublishedAt && (
                  <div className="flex justify-between">
                    <span className="text-slate-400">Creation Date</span>
                    <span className="font-bold font-mono">
                      {new Date(dbDetails.channelPublishedAt).toLocaleDateString(undefined, {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      })}
                    </span>
                  </div>
                )}
              </div>

              {/* Close Button Footer with Refresh Data option */}
              <div className="pt-3 border-t border-slate-100 dark:border-white/5 flex items-center justify-between gap-3 font-sans">
                <button
                  type="button"
                  disabled={isRefreshing}
                  onClick={handleRefreshStats}
                  className="px-4 py-2 bg-violet-605 hover:bg-violet-750 text-white rounded-xl text-xs font-black shadow-sm flex items-center gap-1.5 transition disabled:bg-violet-405 disabled:cursor-not-allowed cursor-pointer"
                >
                  {isRefreshing ? (
                    <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <RefreshCw className="w-3.5 h-3.5" />
                  )}
                  <span>Refresh Data</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsDetailsOpen(false)}
                  className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-bold text-slate-500 hover:text-slate-705 dark:hover:text-white transition cursor-pointer"
                >
                  Close Metrics
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* DISCONNECT CONFIRMATION MODAL */}
      {isConfirmOpen && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-4 animate-fade-in" 
          id="youtube-card-disconnect-confirmation-dialog"
        >
          <div className="bg-white dark:bg-zinc-900 border border-slate-205 dark:border-white/10 rounded-2xl w-full max-w-sm p-6 shadow-2xl space-y-4 text-center">
            <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-950/20 text-red-650 flex items-center justify-center mx-auto text-xl">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <div className="space-y-1.5">
              <h3 className="font-display font-black text-sm text-slate-900 dark:text-white">
                Disconnect YouTube Channel?
              </h3>
              <p className="text-xs leading-relaxed text-slate-500 dark:text-zinc-400 font-sans">
                Are you sure you want to disconnect <strong>{dbDetails?.accountName || 'this channel'}</strong>? This will revoke all access and remove your data.
              </p>
            </div>

            <div className="flex items-center space-x-3 pt-2">
              <button
                type="button"
                disabled={isDisconnecting}
                onClick={handleDisconnect}
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-750 disabled:bg-red-400 disabled:cursor-not-allowed text-white text-xs font-bold transition cursor-pointer"
              >
                {isDisconnecting ? 'Revoking...' : 'Yes, Disconnect'}
              </button>
              <button
                type="button"
                onClick={() => setIsConfirmOpen(false)}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-bold text-slate-500 dark:text-zinc-350 transition cursor-pointer hover:bg-slate-50 dark:hover:bg-white/5"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
