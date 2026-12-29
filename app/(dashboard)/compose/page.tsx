import React, { useState } from 'react';
import { fromZonedTime } from 'date-fns-tz';
import { Save, Send, Sparkles, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import PlatformSelector, { SocialNetwork } from '../../../components/compose/platform-selector';
import CaptionEditor from '../../../components/compose/caption-editor';
import MediaUploader from '../../../components/compose/media-uploader';
import SchedulePicker from '../../../components/compose/schedule-picker';
import PostPreview from '../../../components/compose/post-preview';
import AiImageEditor from '../../../components/compose/ai-image-editor';
import YouTubeAccountCard from '../../../components/accounts/youtube-account-card';

export default function ComposePage() {
  // Target Platforms State
  const [platformsList, setPlatformsList] = useState<SocialNetwork[]>([
    { id: 'plat-1', name: 'Twitter / X', handle: '@ryanson_co', platform: 'twitter', isConnected: false },
    { id: 'plat-2', name: 'LinkedIn', handle: 'ryan-son-co', platform: 'linkedin', isConnected: false },
    { id: 'plat-3', name: 'Instagram', handle: '@ryanson_co', platform: 'instagram', isConnected: false },
    { id: 'plat-4', name: 'YouTube', handle: 'ryansonstudio', platform: 'youtube', isConnected: false },
    { id: 'plat-5', name: 'TikTok', handle: '@ryanson_raw', platform: 'tiktok', isConnected: false },
    { id: 'plat-6', name: 'Facebook', handle: 'ryansonbrand', platform: 'facebook', isConnected: false },
    { id: 'plat-7', name: 'Pinterest', handle: '@ryanspins', platform: 'pinterest', isConnected: false },
  ]);

  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>([]);

  // Copywriting content states
  const [postContent, setPostContent] = useState('');

  // Media Attachment states
  const [mediaUrl, setMediaUrl] = useState<string | null>(null);
  const [mediaAssetId, setMediaAssetId] = useState<string | null>(null);
  const [composedMediaType, setComposedMediaType] = useState<'image' | 'video' | null>(null);
  const [isAiEditorOpen, setIsAiEditorOpen] = useState(false);

  // Calendar Schedulers states
  const [isScheduled, setIsScheduled] = useState(false);
  const [scheduleDate, setScheduleDate] = useState('2026-05-30');
  const [scheduleTime, setScheduleTime] = useState('10:00');

  // YouTube post type selector state
  const [ytPostType, setYtPostType] = useState<'community_post' | 'short' | 'video'>('video');

  // YouTube advanced state variables mapping to database metadataJson
  const [ytTitle, setYtTitle] = useState('');
  const [ytDescription, setYtDescription] = useState('');
  const [ytTags, setYtTags] = useState('');
  const [ytCategory, setYtCategory] = useState('22'); // default to People & Blogs
  const [ytVisibility, setYtVisibility] = useState<'public' | 'private' | 'unlisted'>('public');
  const [ytVideoDuration, setYtVideoDuration] = useState<number | null>(null);
  const [ytFileUploading, setYtFileUploading] = useState(false);

  // TikTok Specific parameter states
  const [tkPrivacyLevel, setTkPrivacyLevel] = useState<'PUBLIC_TO_EVERYONE' | 'SELF_ONLY' | 'MUTUAL_FOLLOW_FRIENDS'>('PUBLIC_TO_EVERYONE');
  const [tkDisableDuet, setTkDisableDuet] = useState(false);
  const [tkDisableComment, setTkDisableComment] = useState(false);
  const [tkDisableStitch, setTkDisableStitch] = useState(false);
  const [tkVideoCoverTimestampMs, setTkVideoCoverTimestampMs] = useState(1000);

  // Trigger feedback alerts
  const [actionNotice, setActionNotice] = useState<{ type: 'draft' | 'publish'; details: string } | null>(null);

  // Connected account detail and confirmation dialog states
  const [selectedDetailPlatform, setSelectedDetailPlatform] = useState<SocialNetwork | null>(null);
  const [isDisconnectConfirmOpen, setIsDisconnectConfirmOpen] = useState(false);

  // Sync connected platforms status with database on mount
  React.useEffect(() => {
    async function fetchAccounts() {
      try {
        const res = await fetch('/api/social-accounts');
        if (res.ok) {
          const data = await res.json();
          if (data.success && data.accounts) {
            const activeIds: string[] = [];
            setPlatformsList((prev) =>
              prev.map((plat) => {
                const dbAcct = data.accounts.find((a: any) => a.platform === plat.platform);
                if (dbAcct) {
                  activeIds.push(plat.id);
                  return {
                    ...plat,
                    isConnected: true,
                    handle: dbAcct.customUrl || dbAcct.accountName || plat.handle,
                    dbDetails: dbAcct,
                  };
                }
                if (plat.platform === 'youtube') {
                  return { ...plat, isConnected: false, dbDetails: null };
                }
                return plat;
              })
            );
            // Auto-select actually connected accounts for direct compose usability
            if (activeIds.length > 0) {
              setSelectedPlatforms(activeIds);
            }
          }
        }
      } catch (err) {
        console.error('[Sync Social accounts failed]', err);
      }
    }
    fetchAccounts();
  }, []);

  const handleConfirmDisconnect = async () => {
    if (!selectedDetailPlatform) return;
    
    const toastId = toast.loading(`Unlinking ${selectedDetailPlatform.name} channel...`);
    try {
      const response = await fetch('/api/social-accounts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ platform: selectedDetailPlatform.platform }),
      });

      if (!response.ok) {
        throw new Error('Failed to unlink channel.');
      }

      toast.success(`${selectedDetailPlatform.name} has been disconnected successfully.`, { id: toastId });
      
      setPlatformsList((prev) =>
        prev.map((p) => {
          if (p.platform === selectedDetailPlatform.platform) {
            return { ...p, isConnected: false, dbDetails: null };
          }
          return p;
        })
      );
      
      setSelectedPlatforms((prev) => prev.filter((id) => id !== selectedDetailPlatform.id));
      setIsDisconnectConfirmOpen(false);
      setSelectedDetailPlatform(null);
    } catch (err: any) {
      toast.error(err.message || 'Error occurred while disconnecting.', { id: toastId });
    }
  };

  // Click selectors toggle connection
  const handleTogglePlatformSelection = (id: string) => {
    setSelectedPlatforms((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
    );
  };

  const handleConnectUnlinkedPlatform = (id: string) => {
    setPlatformsList((prev) =>
      prev.map((plat) => {
        if (plat.id === id) {
          return { ...plat, isConnected: true };
        }
        return plat;
      })
    );
    setSelectedPlatforms((prev) => [...prev, id]);
  };

  // Save drafts as drafts in Postgres
  const handleSaveDraft = async () => {
    const activePlatformNames = selectedPlatforms
      .map((id) => platformsList.find((p) => p.id === id)?.platform)
      .filter(Boolean) as string[];

    const isYoutubeSelected = activePlatformNames.includes('youtube');
    const isTikTokSelected = activePlatformNames.includes('tiktok');
    
    // Validation
    const contentToPost = isYoutubeSelected && ytPostType !== 'community_post'
      ? `${ytTitle}\n${ytDescription}`.trim()
      : postContent.trim();

    if (!contentToPost && !mediaUrl) {
      toast.error('Please specify visual titles, media attachments, or complete copywriting draft copy before saving.');
      return;
    }

    if (isYoutubeSelected && ytPostType !== 'community_post' && !mediaUrl) {
      toast.error('A video upload is strictly required for YouTube shorts or standard video posts.');
      return;
    }

    if (isTikTokSelected && !mediaUrl) {
      toast.error('A video upload is strictly required for TikTok publishes.');
      return;
    }

    const toastId = toast.loading('Archiving post as a Draft...');
    try {
      const tagsArray = ytTags ? ytTags.split(',').map(t => t.trim()).filter(Boolean) : [];

      const response = await fetch('/api/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: contentToPost,
          status: 'draft',
          platforms: activePlatformNames,
          mediaUrl,
          postType: isYoutubeSelected ? ytPostType : (isTikTokSelected ? 'video_post' : 'text_post'),
          videoDuration: isYoutubeSelected && ytPostType === 'short' ? (ytVideoDuration || 30) : null,
          metadataJson: {
            ...(isYoutubeSelected ? {
              tags: tagsArray,
              categoryId: ytCategory,
              privacyStatus: ytVisibility,
              title: ytTitle,
              description: ytDescription,
            } : {}),
            ...(isTikTokSelected ? {
              privacy_level: tkPrivacyLevel,
              disable_duet: tkDisableDuet,
              disable_comment: tkDisableComment,
              disable_stitch: tkDisableStitch,
              video_cover_timestamp_ms: tkVideoCoverTimestampMs,
            } : {}),
          },
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to archive draft.');
      }

      toast.success('Your post has been successfully archived in your drafts library!', { id: toastId });
      setPostContent('');
      setMediaUrl(null);
      setMediaAssetId(null);
      setYtTitle('');
      setYtDescription('');
      setYtTags('');
    } catch (err: any) {
      console.error('[Draft Archiving Failed]:', err);
      toast.error(err.message || 'Error occurred while saving draft.', { id: toastId });
    }
  };

  // Dispatch campaign live postings and schedules
  const handlePublishNow = async () => {
    const activePlatformNames = selectedPlatforms
      .map((id) => platformsList.find((p) => p.id === id)?.platform)
      .filter(Boolean) as string[];

    const isYoutubeSelected = activePlatformNames.includes('youtube');
    const isTikTokSelected = activePlatformNames.includes('tiktok');

    // Validation
    const contentToPost = isYoutubeSelected && ytPostType !== 'community_post'
      ? `${ytTitle}\n${ytDescription}`.trim()
      : postContent.trim();

    if (!contentToPost && !mediaUrl) {
      toast.error('Please write some content or upload media to publish.');
      return;
    }

    if (isYoutubeSelected && ytPostType !== 'community_post' && !mediaUrl) {
      toast.error('A video file must be uploaded before publishing a YouTube video or Short.');
      return;
    }

    if (isTikTokSelected && !mediaUrl) {
      toast.error('A video file must be uploaded before publishing on TikTok.');
      return;
    }

    const toastId = toast.loading(isScheduled ? 'Scheduling release...' : 'Disbursing post instantly...');
    try {
      let scheduledTime: string | null = null;
      if (isScheduled) {
        const zoneStr = `${scheduleDate}T${scheduleTime}:00`;
        scheduledTime = fromZonedTime(zoneStr, 'Asia/Karachi').toISOString();
      }
      const tagsArray = ytTags ? ytTags.split(',').map(t => t.trim()).filter(Boolean) : [];

      const response = await fetch('/api/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: contentToPost,
          status: isScheduled ? 'scheduled' : 'published',
          scheduledTime,
          platforms: activePlatformNames,
          mediaUrl,
          postType: isYoutubeSelected ? ytPostType : (isTikTokSelected ? 'video_post' : (composedMediaType === 'video' ? 'video_post' : 'text_post')),
          videoDuration: isYoutubeSelected && ytPostType === 'short' ? (ytVideoDuration || 30) : null,
          metadataJson: {
            ...(isYoutubeSelected ? {
              tags: tagsArray,
              categoryId: ytCategory,
              privacyStatus: ytVisibility,
              title: ytTitle,
              description: ytDescription,
            } : {}),
            ...(isTikTokSelected ? {
              privacy_level: tkPrivacyLevel,
              disable_duet: tkDisableDuet,
              disable_comment: tkDisableComment,
              disable_stitch: tkDisableStitch,
              video_cover_timestamp_ms: tkVideoCoverTimestampMs,
            } : {}),
          },
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to dispatch campaign.');
      }

      const label = isScheduled
        ? `SaaS Post successfully queued in campaign indexes for ${scheduleDate} at ${scheduleTime}!`
        : 'SaaS Campaign officially dispatched instantly to all active targets!';
      
      toast.success(label, { id: toastId });
      setPostContent('');
      setMediaUrl(null);
      setMediaAssetId(null);
      setYtTitle('');
      setYtDescription('');
      setYtTags('');
    } catch (err: any) {
      console.error('[Campaign Dispatch Failed]:', err);
      toast.error(err.message || 'Error occurred while processing campaign.', { id: toastId });
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12 relative text-slate-900 dark:text-slate-100" id="compose-post-root-container">
      
      {/* 1. Page Header navigation row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-150/50 dark:border-white/5 font-sans">
        <div>
          <h2 className="font-display font-black text-2xl sm:text-3.5xl text-slate-900 dark:text-white leading-tight flex items-center space-x-2">
            <span>Create Post</span>
          </h2>
          <p className="text-[11px] sm:text-xs text-slate-500 dark:text-zinc-400 mt-1">
            Craft, fine-tune with AI edge tools, and bundle visual coordinates across prime networks
          </p>
        </div>

        {/* Action button groupings */}
        <div className="flex items-center space-x-2.5">
          <button
            onClick={handleSaveDraft}
            className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white/15 hover:bg-white/20 dark:bg-white/3 dark:hover:bg-white/5 text-xs text-slate-700 dark:text-zinc-350 font-bold hover:text-slate-905 dark:hover:text-white transition flex items-center space-x-1.5 cursor-pointer shadow-xs"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Draft</span>
          </button>

          <button
            onClick={handlePublishNow}
            id="compose-publish-primary-btn"
            className="px-4.5 py-2.5 rounded-xl bg-violet-605 hover:bg-violet-750 text-white text-xs font-extrabold shadow-lg shadow-violet-500/15 flex items-center space-x-1.5 transition cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{isScheduled ? 'Schedule Release' : 'Publish Now'}</span>
          </button>
        </div>
      </div>

      {/* 2. Responsive Editor Grid Layout (Left Content Input, Right Visual Preview) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 relative">
        
        {/* Left Side Editors Block (7 Cols) */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* YouTube account management card */}
          {platformsList.find(p => p.platform === 'youtube')?.isConnected && (
            <div className="space-y-2">
              <h3 className="font-display font-bold text-xs text-slate-400 dark:text-zinc-500 uppercase tracking-wider">Channel Integration</h3>
              <YouTubeAccountCard
                isConnected={true}
                dbDetails={platformsList.find(p => p.platform === 'youtube')?.dbDetails || null}
                onRefresh={async () => {
                  try {
                    const res = await fetch('/api/social-accounts');
                    if (res.ok) {
                      const data = await res.json();
                      if (data.success && data.accounts) {
                        setPlatformsList((prev) =>
                          prev.map((plat) => {
                            const dbAcct = data.accounts.find((a: any) => a.platform === plat.platform);
                            if (dbAcct) {
                              return {
                                ...plat,
                                isConnected: true,
                                handle: dbAcct.customUrl || dbAcct.accountName || plat.handle,
                                dbDetails: dbAcct,
                              };
                            }
                            return { ...plat, isConnected: false, dbDetails: null };
                          })
                        );
                      }
                    }
                  } catch (err) {
                    console.error('[Refresh Accounts failed]', err);
                  }
                }}
              />
            </div>
          )}

          {/* Target platform selector chips wrapper */}
          <PlatformSelector
            selectedPlatforms={selectedPlatforms}
            onTogglePlatform={handleTogglePlatformSelection}
            platformsList={platformsList.filter(p => p.isConnected)}
            onConnectPlatform={handleConnectUnlinkedPlatform}
            onViewChannelDetails={setSelectedDetailPlatform}
          />

          {/* YouTube-Specific Format Selector */}
          {selectedPlatforms.some((id) => platformsList.find((p) => p.id === id)?.platform === 'youtube') && (
            <div className="p-4 px-5 bg-red-50/40 dark:bg-red-950/10 rounded-xl border border-red-200/45 dark:border-red-900/15 space-y-3" id="youtube-specific-format-selector-card">
              <div className="flex items-center space-x-2 text-red-650 dark:text-red-400 font-bold text-xs">
                <span className="text-sm">📺</span>
                <span>Select YouTube Content Format</span>
              </div>
              <p className="text-[10px] text-slate-500 dark:text-zinc-400">
                Choose how this post will publish on your connected YouTube channel:
              </p>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() => setYtPostType('community_post')}
                  className={`p-3 rounded-xl border text-left cursor-pointer transition flex flex-col justify-between space-y-2 ${
                    ytPostType === 'community_post'
                      ? 'bg-white dark:bg-zinc-900 border-red-550 shadow-xs ring-1 ring-red-500'
                      : 'bg-white/50 dark:bg-black/20 border-slate-200 dark:border-white/5 hover:bg-white dark:hover:bg-zinc-905'
                  }`}
                >
                  <div className="space-y-0.5">
                    <span className="block font-sans font-extrabold text-[11px] text-slate-905 dark:text-white">Community Post</span>
                    <span className="block text-[9px] text-slate-500 dark:text-zinc-405 leading-snug">
                      Text message with an optional image bulletin.
                    </span>
                  </div>
                  <span className="text-[8px] uppercase font-mono font-bold text-red-650 tracking-wider">BULLETIN</span>
                </button>

                <button
                  type="button"
                  onClick={() => setYtPostType('short')}
                  className={`p-3 rounded-xl border text-left cursor-pointer transition flex flex-col justify-between space-y-2 ${
                    ytPostType === 'short'
                      ? 'bg-white dark:bg-zinc-900 border-red-550 shadow-xs ring-1 ring-red-500'
                      : 'bg-white/50 dark:bg-black/20 border-slate-200 dark:border-white/5 hover:bg-white dark:hover:bg-zinc-905'
                  }`}
                >
                  <div className="space-y-0.5">
                    <span className="block font-sans font-extrabold text-[11px] text-slate-905 dark:text-white">YouTube Short</span>
                    <span className="block text-[9px] text-slate-500 dark:text-zinc-405 leading-snug">
                      Vertical video under 60s with public status.
                    </span>
                  </div>
                  <span className="text-[8px] uppercase font-mono font-bold text-red-650 tracking-wider">SHORTS</span>
                </button>

                <button
                  type="button"
                  onClick={() => setYtPostType('video')}
                  className={`p-3 rounded-xl border text-left cursor-pointer transition flex flex-col justify-between space-y-2 ${
                    ytPostType === 'video'
                      ? 'bg-white dark:bg-zinc-900 border-red-550 shadow-xs ring-1 ring-red-500'
                      : 'bg-white/55 dark:bg-black/20 border-slate-200 border-dashed dark:border-white/5 hover:bg-white dark:hover:bg-zinc-905'
                  }`}
                >
                  <div className="space-y-0.5">
                    <span className="block font-sans font-extrabold text-[11px] text-slate-905 dark:text-white">Long Video</span>
                    <span className="block text-[9px] text-slate-500 dark:text-zinc-405 leading-snug">
                      Standard landscape video and rich SEO.
                    </span>
                  </div>
                  <span className="text-[8px] uppercase font-mono font-bold text-red-650 tracking-wider">LANDSCAPE</span>
                </button>
              </div>
            </div>
          )}

          {/* DYNAMIC FIELD RENDERING BASED ON YOUTUBE POST TYPE */}
          {selectedPlatforms.some((id) => platformsList.find((p) => p.id === id)?.platform === 'youtube') && (ytPostType === 'short' || ytPostType === 'video') ? (
            <div className="space-y-6" id="youtube-shorts-or-video-fields-container">
              
              {/* Custom Video Uploader */}
              <div className="p-6 rounded-2xl bg-white dark:bg-zinc-950/85 border border-slate-205 dark:border-white/10 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-display font-bold text-xs text-slate-400 dark:text-zinc-500 uppercase tracking-wider">Video Upload</h3>
                    <p className="text-[11px] text-slate-500 dark:text-zinc-405 mt-0.5 font-sans">Select standard MP4/MOV vertical/horizontal files (&lt; 50MB)</p>
                  </div>
                  {mediaUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setMediaUrl(null);
                        setMediaAssetId(null);
                        setYtVideoDuration(null);
                      }}
                      className="text-[11px] text-rose-500 hover:text-rose-605 font-bold cursor-pointer transition flex items-center space-x-1"
                    >
                      <span>Clear Media</span>
                    </button>
                  )}
                </div>

                <div className="relative font-sans">
                  <input
                    type="file"
                    id="youtube-video-file-pickup-input"
                    accept="video/*"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;

                      if (!file.type.startsWith('video/')) {
                        toast.error('Only valid MP4, MOV, or WEBM video files are accepted.');
                        return;
                      }

                      setYtFileUploading(true);
                      const toastId = toast.loading('Syncing and uploading large video file...');

                      // Try parsing video duration using HTML5 elements for validation checks
                      try {
                        const tempVideo = document.createElement('video');
                        tempVideo.src = URL.createObjectURL(file);
                        tempVideo.onloadedmetadata = () => {
                          setYtVideoDuration(Math.round(tempVideo.duration));
                        };
                      } catch (vErr) {
                        console.warn('Failed capturing video metadata:', vErr);
                      }

                      const formData = new FormData();
                      formData.append('file', file);

                      try {
                        const res = await fetch('/api/media/upload', {
                          method: 'POST',
                          body: formData,
                        });
                        if (!res.ok) {
                          throw new Error('Upload server exception');
                        }
                        const data = await res.json();
                        if (data.success && data.mediaAsset) {
                          setMediaUrl(data.mediaAsset.url);
                          setMediaAssetId(data.mediaAsset.id);
                          toast.success('Video transferred & indexed successfully on CDN!', { id: toastId });
                        } else {
                          throw new Error('Invalid upload payload returned');
                        }
                      } catch (err: any) {
                        toast.error('Failed uploading video to CDN.', { id: toastId });
                      } finally {
                        setYtFileUploading(false);
                      }
                    }}
                    className="hidden"
                  />

                  {!mediaUrl ? (
                    <label
                      htmlFor="youtube-video-file-pickup-input"
                      className="border-2 border-dashed rounded-2xl p-8 border-slate-300 dark:border-white/10 bg-slate-50/50 dark:bg-white/1 hover:bg-slate-100/40 hover:dark:bg-white/3 flex flex-col items-center justify-center text-center cursor-pointer h-40 select-none"
                    >
                      {ytFileUploading ? (
                        <div className="space-y-1">
                          <span className="block text-xs font-bold text-slate-700 animate-pulse">Syncing video segments...</span>
                          <span className="block text-[9px] text-slate-400">Uploading and generating secure CDN delivery pipeline</span>
                        </div>
                      ) : (
                        <>
                          <span className="block text-xs font-bold text-slate-805 dark:text-zinc-200">Local PC/Mobile Video Upload</span>
                          <p className="text-[10px] text-slate-405 mt-1 max-w-xs leading-normal">
                            Click to select standard vertical/landscape clips. Vertical videos under 60 seconds automatically show on the YouTube Shorts shelf.
                          </p>
                        </>
                      )}
                    </label>
                  ) : (
                    <div className="rounded-2xl border border-slate-250 dark:border-white/10 overflow-hidden bg-black p-1.5 h-48 flex items-center justify-center relative">
                      <video src={mediaUrl} className="w-full h-full object-contain" controls />
                    </div>
                  )}
                </div>
              </div>

              {/* YouTube Advanced SEO & Titles Panel */}
              <div className="p-6 rounded-2xl bg-white dark:bg-zinc-950/85 border border-slate-205 dark:border-white/10 shadow-sm space-y-4">
                <div className="space-y-1">
                  <h3 className="font-display font-bold text-xs text-slate-400 dark:text-zinc-500 uppercase tracking-wider">Video Metadata</h3>
                  <p className="text-[11px] text-slate-550 dark:text-zinc-405">Optimize titles, descriptions, and tag arrays for YouTube search</p>
                </div>

                <div className="space-y-4.5 font-sans text-xs">
                  {/* Title */}
                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-black text-slate-700 dark:text-zinc-300">Video Title (Required)</label>
                    <input
                      type="text"
                      maxLength={100}
                      value={ytTitle}
                      onChange={(e) => setYtTitle(e.target.value)}
                      placeholder="Input highly catchy taglines (Required)"
                      className="w-full px-4.5 py-3 bg-slate-50 dark:bg-white/3 rounded-xl border border-slate-200 dark:border-white/10 outline-none focus:border-red-500 transition font-bold"
                    />
                    <div className="flex justify-between items-center text-[10px] text-slate-400">
                      <span>YouTube search ranking highly values accurate title keywords.</span>
                      <span>{ytTitle.length}/100</span>
                    </div>
                  </div>

                  {/* Description */}
                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-black text-slate-700 dark:text-zinc-300">Video Description</label>
                    <textarea
                      rows={4}
                      value={ytDescription}
                      onChange={(e) => setYtDescription(e.target.value)}
                      placeholder="Introduce detailed insights, affiliate links, and channel context"
                      className="w-full px-4.5 py-3 bg-slate-50 dark:bg-white/3 rounded-xl border border-slate-200 dark:border-white/10 outline-none focus:border-red-500 transition leading-relaxed font-bold animate-pulse-none"
                    />
                  </div>

                  {/* Tags */}
                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-black text-slate-700 dark:text-zinc-300">Tags (Comma-Separated)</label>
                    <input
                      type="text"
                      value={ytTags}
                      onChange={(e) => setYtTags(e.target.value)}
                      placeholder="news, blog, funny, coding, tech"
                      className="w-full px-4.5 py-3 bg-slate-50 dark:bg-white/3 rounded-xl border border-slate-200 dark:border-white/10 outline-none focus:border-red-500 transition font-mono"
                    />
                    <p className="text-[10px] text-slate-405">Separate indexes explicitly with commas configuration</p>
                  </div>

                  {/* Special fields ONLY for Standard Video format */}
                  {ytPostType === 'video' && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100 dark:border-white/5">
                      {/* Category */}
                      <div className="space-y-1.5">
                        <label className="block text-[11px] font-black text-slate-700 dark:text-zinc-300">Channel Category</label>
                        <select
                          value={ytCategory}
                          onChange={(e) => setYtCategory(e.target.value)}
                          className="w-full px-4 py-2.5 bg-slate-50 dark:bg-zinc-900 rounded-xl border border-slate-200 dark:border-white/10 outline-none font-bold"
                        >
                          <option value="22">People & Blogs (22)</option>
                          <option value="20">Gaming (20)</option>
                          <option value="10">Music (10)</option>
                          <option value="27">Education (27)</option>
                          <option value="28">Science & Technology (28)</option>
                          <option value="23">Comedy (23)</option>
                          <option value="24">Entertainment (24)</option>
                        </select>
                      </div>

                      {/* Privacy / Visibility */}
                      <div className="space-y-1.5">
                        <label className="block text-[11px] font-black text-slate-700 dark:text-zinc-300">Visibility Status</label>
                        <div className="flex items-center space-x-2">
                          {(['public', 'unlisted', 'private'] as const).map((status) => (
                            <button
                              key={status}
                              type="button"
                              onClick={() => setYtVisibility(status)}
                              className={`flex-1 py-2.5 rounded-xl text-xs uppercase font-extrabold border transition ${
                                ytVisibility === status
                                  ? 'bg-red-600/10 dark:bg-red-950/20 text-red-650 dark:text-red-400 border-red-500 shadow-xs'
                                  : 'bg-slate-50 dark:bg-white/1 text-slate-500 border-slate-200 dark:border-white/5 hover:bg-slate-100'
                              }`}
                            >
                              {status}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <>
              {/* Core TextArea with AI Assistant Bar tool */}
              <CaptionEditor
                content={postContent}
                onChangeContent={setPostContent}
              />

              {/* Media Attach and drag zone */}
              <MediaUploader
                mediaUrl={mediaUrl}
                onUploadSuccess={(url, id, type) => {
                  setMediaUrl(url);
                  setMediaAssetId(id);
                  setComposedMediaType(type || 'image');
                }}
                onClearMedia={() => {
                  setMediaUrl(null);
                  setMediaAssetId(null);
                  setComposedMediaType(null);
                }}
                onTriggerAiEditor={() => setIsAiEditorOpen(true)}
              />
            </>
          )}

          {/* TikTok-Specific Parameters Panel */}
          {selectedPlatforms.some((id) => platformsList.find((p) => p.id === id)?.platform === 'tiktok') && (
            <div className="p-6 rounded-2xl bg-white dark:bg-zinc-950/85 border border-slate-205 dark:border-white/10 shadow-sm space-y-4" id="tiktok-settings-panel">
              <div className="flex items-center space-x-2 text-zinc-900 dark:text-white font-bold text-xs">
                <span className="text-sm">🎵</span>
                <span className="uppercase tracking-wider">TikTok Custom Controls</span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                Configure privacy visibility and duet/stitch restrictions for automated TikTok posts.
              </p>

              <div className="space-y-4 font-sans text-xs">
                {/* Privacy Level selection */}
                <div className="space-y-1.5">
                  <label className="block text-[11px] font-black text-slate-700 dark:text-zinc-300">Audience Privacy Visibility</label>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                    {[
                      { value: 'PUBLIC_TO_EVERYONE', label: 'Everyone (Public)' },
                      { value: 'MUTUAL_FOLLOW_FRIENDS', label: 'Friends (Mutuals)' },
                      { value: 'SELF_ONLY', label: 'Only Me (Private)' }
                    ].map((item) => (
                      <button
                        key={item.value}
                        type="button"
                        onClick={() => setTkPrivacyLevel(item.value as any)}
                        className={`py-2 px-3 rounded-xl border text-center font-bold text-[11px] transition cursor-pointer ${
                          tkPrivacyLevel === item.value
                            ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-950 border-transparent shadow-xs'
                            : 'bg-slate-50 dark:bg-white/1 text-slate-650 dark:text-zinc-400 border-slate-200 dark:border-white/5 hover:bg-slate-100'
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Cover Timestamp Selection */}
                <div className="space-y-1.5">
                  <label className="block text-[11px] font-black text-slate-700 dark:text-zinc-300">Video Cover Thumbnail frame (ms)</label>
                  <input
                    type="number"
                    min={0}
                    step={500}
                    value={tkVideoCoverTimestampMs}
                    onChange={(e) => setTkVideoCoverTimestampMs(Math.max(0, parseInt(e.target.value, 10) || 0))}
                    className="w-full max-w-[200px] px-3 py-2 bg-slate-50 dark:bg-white/3 rounded-xl border border-slate-200 dark:border-white/10 outline-none focus:border-violet-500 font-mono"
                  />
                  <p className="text-[10px] text-slate-400">Specify timestamp offset in milliseconds.</p>
                </div>

                {/* Interaction Checkboxes */}
                <div className="pt-2 border-t border-slate-150 dark:border-white/5 space-y-2.5">
                  <label className="block text-[11px] font-black text-slate-700 dark:text-zinc-350">Disable Interactions</label>
                  
                  <div className="flex flex-col sm:flex-row sm:space-x-6 space-y-2 sm:space-y-0">
                    <label className="flex items-center space-x-2.5 cursor-pointer selection:bg-transparent">
                      <input
                        type="checkbox"
                        checked={tkDisableComment}
                        onChange={(e) => setTkDisableComment(e.target.checked)}
                        className="w-4 h-4 rounded border-slate-300 text-violet-600 focus:ring-violet-500 dark:bg-zinc-900 dark:border-white/10"
                      />
                      <span className="text-[11px] font-medium text-slate-650 dark:text-zinc-350">Disable Comments</span>
                    </label>

                    <label className="flex items-center space-x-2.5 cursor-pointer selection:bg-transparent">
                      <input
                        type="checkbox"
                        checked={tkDisableDuet}
                        onChange={(e) => setTkDisableDuet(e.target.checked)}
                        className="w-4 h-4 rounded border-slate-300 text-violet-600 focus:ring-violet-500 dark:bg-zinc-900 dark:border-white/10"
                      />
                      <span className="text-[11px] font-medium text-slate-650 dark:text-zinc-350">Disable Duet</span>
                    </label>

                    <label className="flex items-center space-x-2.5 cursor-pointer selection:bg-transparent">
                      <input
                        type="checkbox"
                        checked={tkDisableStitch}
                        onChange={(e) => setTkDisableStitch(e.target.checked)}
                        className="w-4 h-4 rounded border-slate-300 text-violet-600 focus:ring-violet-500 dark:bg-zinc-900 dark:border-white/10"
                      />
                      <span className="text-[11px] font-medium text-slate-650 dark:text-zinc-350">Disable Stitch</span>
                    </label>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Dates select Picker toggle slider */}
          <SchedulePicker
            isScheduled={isScheduled}
            onToggleSchedule={setIsScheduled}
            scheduleDate={scheduleDate}
            onChangeDate={setScheduleDate}
            scheduleTime={scheduleTime}
            onChangeTime={setScheduleTime}
          />

        </div>

        {/* Right Side Visual Live Feed Projection Panel (5 Cols) */}
        <div className="lg:col-span-5">
          <PostPreview
            content={
              selectedPlatforms.some((id) => platformsList.find((p) => p.id === id)?.platform === 'youtube') &&
              (ytPostType === 'short' || ytPostType === 'video')
                ? (ytTitle || ytDescription ? `📌 Title: ${ytTitle}\n📝 Description: ${ytDescription}` : '')
                : postContent
            }
            mediaUrl={mediaUrl}
            selectedPlatformIds={selectedPlatforms}
            postType={
              selectedPlatforms.some((id) => platformsList.find((p) => p.id === id)?.platform === 'youtube') 
                ? ytPostType 
                : selectedPlatforms.some((id) => platformsList.find((p) => p.id === id)?.platform === 'tiktok')
                  ? 'reel'
                  : 'text_post'
            }
            platformsList={platformsList}
          />
        </div>
      </div>

      {/* 3. Neural tuning dialog Modal */}
      {mediaUrl && (
        <AiImageEditor
          isOpen={isAiEditorOpen}
          onClose={() => setIsAiEditorOpen(false)}
          imageUrl={mediaUrl}
          mediaAssetId={mediaAssetId}
          onSave={setMediaUrl}
        />
      )}

      {/* 4. Connected Account Statistics Modal */}
      {selectedDetailPlatform && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4 animate-fade-in" id="account-statistics-modal">
          <div className="bg-white dark:bg-zinc-900 border border-slate-200/50 dark:border-white/10 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl relative">
            
            {/* Banner block */}
            <div className="h-28 w-full bg-slate-900 overflow-hidden relative border-b border-slate-200 dark:border-white/5">
              {selectedDetailPlatform.dbDetails?.bannerUrl ? (
                <img src={selectedDetailPlatform.dbDetails.bannerUrl} alt="Channel Banner" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
              ) : (
                <div className="absolute inset-0 bg-gradient-to-r from-red-600/30 to-rose-650/40 flex items-center justify-center text-white/10 select-none">
                  <span className="font-display font-black tracking-widest text-4xl">Copilot Channels</span>
                </div>
              )}
            </div>

            {/* Close Button top-right */}
            <button
              onClick={() => setSelectedDetailPlatform(null)}
              className="absolute top-3.5 right-3.5 p-1 rounded-full bg-black/40 text-white hover:bg-black/60 transition cursor-pointer"
            >
              ✕
            </button>

            {/* Profile Meta info block */}
            <div className="p-6 pt-0 relative space-y-5">
              <div className="flex items-end space-x-4 -mt-10 relative z-10 pl-2">
                <div className="w-20 h-20 rounded-2xl bg-white dark:bg-zinc-850 p-1 border border-slate-100 dark:border-white/5 shadow-lg overflow-hidden shrink-0">
                  {selectedDetailPlatform.dbDetails?.avatarUrl ? (
                    <img src={selectedDetailPlatform.dbDetails.avatarUrl} alt="Profile" className="w-full h-full object-cover rounded-xl" referrerPolicy="no-referrer" />
                  ) : (
                    <div className="w-full h-full bg-red-600 flex items-center justify-center text-white text-2xl font-black">
                      {selectedDetailPlatform.name.substring(0,1)}
                    </div>
                  )}
                </div>
                <div className="pb-1">
                  <h3 className="font-display font-black text-lg text-slate-900 dark:text-white leading-tight">
                    {selectedDetailPlatform.name}
                  </h3>
                  <p className="text-xs text-slate-550 dark:text-zinc-400 font-mono">
                    {selectedDetailPlatform.handle}
                  </p>
                </div>
              </div>

              {/* Statistics Grid */}
              <div className="bg-slate-50 dark:bg-white/1 rounded-xl p-4 border border-slate-100 dark:border-white/5 grid grid-cols-3 gap-4 text-center font-sans">
                <div>
                  <span className="block text-[10px] uppercase font-bold text-slate-400 tracking-wider">Subscribers</span>
                  <span className="block text-sm font-extrabold text-slate-900 dark:text-white mt-1">
                    {selectedDetailPlatform.dbDetails?.subscriberCount || '24.5K'}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] uppercase font-bold text-slate-400 tracking-wider">Videos</span>
                  <span className="block text-sm font-extrabold text-slate-900 dark:text-white mt-1">
                    {selectedDetailPlatform.dbDetails?.videoCount || '154'}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] uppercase font-bold text-slate-400 tracking-wider">Total Views</span>
                  <span className="block text-sm font-extrabold text-slate-900 dark:text-white mt-1 font-mono">
                    {selectedDetailPlatform.dbDetails?.viewCount || '2.8M'}
                  </span>
                </div>
              </div>

              {/* Advanced channel metadata details list */}
              <div className="space-y-2.5 text-xs text-slate-650 dark:text-zinc-305 font-sans border-t border-slate-100 dark:border-white/5 pt-4">
                <div className="flex justify-between">
                  <span className="text-slate-450">Account status</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">● Active Connection</span>
                </div>
                {selectedDetailPlatform.dbDetails?.country && (
                  <div className="flex justify-between">
                    <span className="text-slate-450">Country</span>
                    <span className="font-bold">{selectedDetailPlatform.dbDetails.country}</span>
                  </div>
                )}
                {selectedDetailPlatform.dbDetails?.channelPublishedAt && (
                  <div className="flex justify-between">
                    <span className="text-slate-450">Channel Created</span>
                    <span className="font-bold font-mono">
                      {new Date(selectedDetailPlatform.dbDetails.channelPublishedAt).toLocaleDateString()}
                    </span>
                  </div>
                )}
                {selectedDetailPlatform.dbDetails?.customUrl && (
                  <div className="flex justify-between">
                    <span className="text-slate-450">Custom URL</span>
                    <span className="font-bold font-mono text-red-500">
                      {selectedDetailPlatform.dbDetails.customUrl}
                    </span>
                  </div>
                )}
              </div>

              {/* Action buttons footer */}
              <div className="flex items-center space-x-3 pt-3 border-t border-slate-100 dark:border-white/5">
                <button
                  type="button"
                  onClick={() => setIsDisconnectConfirmOpen(true)}
                  className="flex-1 py-2.5 rounded-xl bg-red-50 hover:bg-red-105 dark:bg-red-950/20 dark:hover:bg-red-900/30 text-red-650 dark:text-red-400 font-bold text-xs transition cursor-pointer"
                >
                  Disconnect Channel
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedDetailPlatform(null)}
                  className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-bold text-slate-500 hover:text-slate-700 dark:hover:text-white transition cursor-pointer"
                >
                  Close
                </button>
              </div>

            </div>
          </div>
        </div>
      )}

      {/* 5. Serious Disconnect Warning Confirmation Dialog card */}
      {isDisconnectConfirmOpen && selectedDetailPlatform && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 backdrop-blur-xs p-4 animate-fade-in" id="disconnect-confirmation-dialog-container">
          <div className="bg-white dark:bg-zinc-900 border border-slate-200/50 dark:border-white/10 rounded-2xl w-full max-w-sm p-6 shadow-2xl space-y-5">
            <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-955/35 flex items-center justify-center text-red-600 shrink-0 text-xl font-bold">
              ⚠️
            </div>
            
            <div className="space-y-1.5">
              <h3 className="font-display font-black text-sm text-slate-905 dark:text-white">
                Disconnect {selectedDetailPlatform.name}?
              </h3>
              <p className="text-xs leading-relaxed text-slate-505 dark:text-zinc-400 font-sans">
                Are you absolutely sure you want to unlink your {selectedDetailPlatform.name} channel from Social Copilot? 
                This will instantly pause any scheduled auto-releases and remove active publishing permissions.
              </p>
            </div>

            <div className="flex items-center space-x-3">
              <button
                type="button"
                onClick={handleConfirmDisconnect}
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-750 text-white text-xs font-bold transition cursor-pointer"
              >
                Yes, Disconnect
              </button>
              <button
                type="button"
                onClick={() => setIsDisconnectConfirmOpen(false)}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-bold text-slate-505 dark:text-zinc-350 transition cursor-pointer hover:bg-slate-55 dark:hover:bg-white/5"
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
