import React, { useState, useEffect } from 'react';
import { useSafeUser } from '../../../lib/clerk-bridge';
import { motion, AnimatePresence } from 'motion/react';
import { fromZonedTime, formatInTimeZone } from 'date-fns-tz';
import { Save, Send, Sparkles, AlertCircle, ArrowLeft, CheckCircle2, Video, Film, MessageSquare, Image, RefreshCw } from 'lucide-react';
import PlatformSelector, { SocialNetwork } from '../../../components/compose/platform-selector';
import SchedulePicker from '../../../components/compose/schedule-picker';
import PostPreview from '../../../components/compose/post-preview';
import AiImageEditor from '../../../components/compose/ai-image-editor';
import { toast } from 'sonner';

export default function ComposePage() {
  const { user } = useSafeUser();
  const userId = user?.id || 'user_dev';

  // Target Platforms State loaded from backend
  const [platformsList, setPlatformsList] = useState<SocialNetwork[]>([]);
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>([]);
  const [loadingAccounts, setLoadingAccounts] = useState(true);

  // Copywriting content states
  const [postContent, setPostContent] = useState('');

  // Media Attachment states
  const [mediaUrl, setMediaUrl] = useState<string | null>(null);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [isAiEditorOpen, setIsAiEditorOpen] = useState(false);

  // Calendar Schedulers states
  const [isScheduled, setIsScheduled] = useState(() => {
    try {
      if (typeof window !== 'undefined') {
        const cached = sessionStorage.getItem('social-copilot-compose-init');
        if (cached) {
          const parsed = JSON.parse(cached);
          return parsed.isScheduled !== undefined ? parsed.isScheduled : false;
        }
      }
    } catch (e) {
      console.error(e);
    }
    return false;
  });
  const [scheduleDate, setScheduleDate] = useState(() => {
    try {
      if (typeof window !== 'undefined') {
        const cached = sessionStorage.getItem('social-copilot-compose-init');
        if (cached) {
          const parsed = JSON.parse(cached);
          if (parsed.date) return parsed.date;
        }
      }
      return formatInTimeZone(new Date(), 'Asia/Karachi', 'yyyy-MM-dd');
    } catch (e) {
      return '2026-06-01';
    }
  });
  const [scheduleTime, setScheduleTime] = useState(() => {
    try {
      if (typeof window !== 'undefined') {
        const cached = sessionStorage.getItem('social-copilot-compose-init');
        if (cached) {
          const parsed = JSON.parse(cached);
          if (parsed.time) return parsed.time;
        }
      }
    } catch (e) {}
    return '10:00';
  });

  // Trigger feedback alerts
  const [actionNotice, setActionNotice] = useState<{ type: 'draft' | 'publish'; details: string } | null>(null);

  // High Fidelity Post Formatter Format Choice State
  // Valid types: community (YT space), short (YT), video (YT), reel (IG), post (IG)
  const [postType, setPostType] = useState<string>('community');

  // Video Advanced Attributes
  const [ytTitle, setYtTitle] = useState('');
  const [ytDescription, setYtDescription] = useState('');
  const [ytTags, setYtTags] = useState('');
  const [ytCategory, setYtCategory] = useState('22'); // default: People & Blogs
  const [ytVisibility, setYtVisibility] = useState<'public' | 'private' | 'unlisted'>('public');

  // TikTok Specific parameter states
  const [tkPrivacyLevel, setTkPrivacyLevel] = useState<'PUBLIC_TO_EVERYONE' | 'SELF_ONLY' | 'MUTUAL_FOLLOW_FRIENDS'>('PUBLIC_TO_EVERYONE');
  const [tkDisableDuet, setTkDisableDuet] = useState(false);
  const [tkDisableComment, setTkDisableComment] = useState(false);
  const [tkDisableStitch, setTkDisableStitch] = useState(false);
  const [tkVideoCoverTimestampMs, setTkVideoCoverTimestampMs] = useState(1000);

  // Client-Side Analytical State Keys
  const [videoAspectRatio, setVideoAspectRatio] = useState<string>('');
  const [videoDuration, setVideoDuration] = useState<number>(0);
  const [videoSize, setVideoSize] = useState<number>(0);
  const [imageAspectRatio, setImageAspectRatio] = useState<string>('');
  const [validationError, setValidationError] = useState<string | null>(null);

  const [ytFileUploading, setYtFileUploading] = useState(false);

  // 1. Load active connected accounts dynamically
  const fetchAccounts = async () => {
    setLoadingAccounts(true);
    try {
      const res = await fetch(`/api/social-accounts?userId=${userId}`);
      if (res.ok) {
        const data = await res.json();
        if (data.success && data.accounts) {
          // Keep only accounts marked as connected
          const dbConnected = data.accounts.filter((a: any) => a.isConnected === true);
          const formatted = dbConnected.map((dbAcct: any) => {
            const platformNameMap = {
              twitter: 'Twitter / X',
              linkedin: 'LinkedIn',
              instagram: 'Instagram',
              youtube: 'YouTube',
              facebook: 'Facebook Page',
              facebook_profile: 'Facebook Profile',
              tiktok: 'TikTok',
              pinterest: 'Pinterest'
            };
            return {
              id: dbAcct.id.toString(),
              name: platformNameMap[dbAcct.platform as keyof typeof platformNameMap] || dbAcct.platform,
              handle: dbAcct.customUrl || dbAcct.accountName || `@${dbAcct.platform}_user`,
              platform: dbAcct.platform,
              isConnected: true,
              avatarUrl: dbAcct.avatarUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(dbAcct.accountName || '')}&background=7c3aed&color=fff&bold=true`,
              dbDetails: dbAcct,
            };
          });
          setPlatformsList(formatted);
          // DO NOT auto-select any accounts! Let user select them manually.
          setSelectedPlatforms([]);
        }
      }
    } catch (err) {
      console.error('[Sync Accounts failed]', err);
      toast.error('Failed to synchronize connected platforms feed.');
    } finally {
      setLoadingAccounts(false);
    }
  };

  useEffect(() => {
    fetchAccounts();
  }, [userId]);

  useEffect(() => {
    try {
      if (typeof window !== 'undefined') {
        const cached = sessionStorage.getItem('social-copilot-compose-init');
        if (cached) {
          const parsed = JSON.parse(cached);
          if (parsed.isScheduled !== undefined) {
            setIsScheduled(parsed.isScheduled);
          }
          if (parsed.date) {
            setScheduleDate(parsed.date);
          }
          if (parsed.time) {
            setScheduleTime(parsed.time);
          }
        }
      }
    } catch (e) {
      console.error(e);
    }
  }, []);

  // Determine which plat formats are selected
  const isYoutubeChosen = selectedPlatforms.some(id => platformsList.find(p => p.id === id)?.platform === 'youtube');
  const isInstagramChosen = selectedPlatforms.some(id => platformsList.find(p => p.id === id)?.platform === 'instagram');
  const isTikTokChosen = selectedPlatforms.some(id => platformsList.find(p => p.id === id)?.platform === 'tiktok');
  const isFacebookChosen = selectedPlatforms.some(id => {
    const plat = platformsList.find(p => p.id === id)?.platform;
    return plat === 'facebook';
  });

  // Reactively initialize chosen formats so appropriate fields are shown instantly
  useEffect(() => {
    if (isYoutubeChosen) {
      if (postType !== 'community' && postType !== 'short' && postType !== 'video') {
        setPostType('community');
      }
    } else if (isTikTokChosen) {
      if (postType !== 'reel' && postType !== 'short') {
        setPostType('reel');
      }
    } else if (isFacebookChosen) {
      if (postType !== 'post' && postType !== 'video') {
        setPostType('post');
      }
    } else if (isInstagramChosen) {
      if (postType !== 'post' && postType !== 'reel') {
        setPostType('post');
      }
    }
  }, [isYoutubeChosen, isFacebookChosen, isInstagramChosen, isTikTokChosen, postType]);

  // Reusable ImageKit Direct Uploader System designed to bypass sandbox 413 reverse-proxy payload limits
  const uploadToImageKit = async (file: File): Promise<string> => {
    try {
      // 1. Try high-performance client-side direct upload
      const authRes = await fetch('/api/media/auth');
      if (!authRes.ok) {
        throw new Error(`Failed to retrieve CDN storage authorization credentials. Status: ${authRes.status}`);
      }

      const text = await authRes.text();
      if (text.trim().startsWith('<')) {
        console.warn('[ImageKit Auth GET Failed] Server returned HTML payload instead of credentials. Sample:', text.slice(0, 300));
        let errorContext = 'Server returned HTML instead of API credentials.';
        if (text.includes('clerk') || text.includes('sign-in') || text.includes('Sign In')) {
          errorContext += ' (Possible Clerk authentication required or redirect occurred)';
        } else if (text.includes('ImageKit environment variables are missing')) {
          errorContext += ' (ImageKit credentials might be missing in .env)';
        }
        throw new Error(`${errorContext} Proceeding to server-side backup uploader.`);
      }

      const authData = JSON.parse(text);
      if (authData.localMode || !authData.signature) {
        throw new Error('Local storage mode fallback active on localhost. Moving to server-side backup uploader.');
      }
      const { signature, expire, token, publicKey } = authData;

      const performImageKitUpload = async (folderPath: string): Promise<string> => {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('fileName', file.name || `media_${Date.now()}`);
        formData.append('publicKey', publicKey);
        formData.append('signature', signature);
        formData.append('expire', expire.toString());
        formData.append('token', token);
        formData.append('folder', folderPath);

        const uploadRes = await fetch('https://upload.imagekit.io/api/v1/files/upload', {
          method: 'POST',
          body: formData,
        });

        if (!uploadRes.ok) {
          const errText = await uploadRes.text();
          let errorParsed = 'ImageKit storage issue';
          try {
            const errJson = JSON.parse(errText);
            errorParsed = errJson.message || errorParsed;
          } catch {}
          throw new Error(`CDN direct upload rejected asset: ${errorParsed}.`);
        }

        const uploadData = await uploadRes.json();
        const uploadedUrl = uploadData.url;

        // Perform client-side verification
        try {
          const verifyRes = await fetch(uploadedUrl, { method: 'HEAD' }).catch(() => null);
          if (verifyRes && verifyRes.status === 403) {
            console.warn(`[Client ImageKit Verification] URL ${uploadedUrl} returned 403. Retrying root folder '/'...`);
            if (folderPath !== '/') {
              return await performImageKitUpload('/');
            }
          }
        } catch (verifyErr) {
          console.warn('[Client ImageKit Verify] Verification request failed, proceeding anyway:', verifyErr);
        }

        return uploadedUrl;
      };

      return await performImageKitUpload('/social_copilot');
    } catch (clientErr: any) {
      console.warn('[CDN Direct Upload Bypassed/Failed, invoking secure server-side backup uploader]:', clientErr);

      // 2. Fall back to secure server-side multipart FormData upload (highly performant, avoids base64 limits)
      const serverFormData = new FormData();
      serverFormData.append('file', file);

      const serverRes = await fetch('/api/media/upload', {
        method: 'POST',
        body: serverFormData,
      });

      if (!serverRes.ok) {
        const errorText = await serverRes.text();
        throw new Error(`Fallback upload failed with status ${serverRes.status}: ${errorText}`);
      }

      const serverData = await serverRes.json();
      if (serverData.success && serverData.mediaAsset?.url) {
        console.log('[Media Upload Complete via Server Fallback] URL:', serverData.mediaAsset.url);
        return serverData.mediaAsset.url;
      } else {
        throw new Error(serverData.error || 'Server-side media handler failed to register asset.');
      }
    }
  };

  // Handle aspect ratio & parameters analysis on file selection
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setVideoFile(null);
    setValidationError(null);
    setYtFileUploading(true);
    const toastId = toast.loading('Uploading photo directly to secure CDN storage...');

    try {
      // 1. Locally analyze aspect ratio using modern URL object to avoid reading massive base64
      const objectUrl = URL.createObjectURL(file);
      const img = new window.Image();
      img.onload = () => {
        const width = img.width;
        const height = img.height;
        const ratio = width / height;

        let ratioText = 'Unknown';
        if (Math.abs(ratio - 1) < 0.05) ratioText = '1:1';
        else if (Math.abs(ratio - (9 / 16)) < 0.05) ratioText = '9:16';
        else if (Math.abs(ratio - (4 / 5)) < 0.05) ratioText = '4:5';
        else if (Math.abs(ratio - (16 / 9)) < 0.05) ratioText = '16:9';
        else ratioText = `${width}:${height}`;

        setImageAspectRatio(ratioText);
        URL.revokeObjectURL(objectUrl);
      };
      img.src = objectUrl;

      // 2. Upload file directly to ImageKit safely
      const cdnUrl = await uploadToImageKit(file);
      setMediaUrl(cdnUrl);
      toast.success('Visual image uploaded and optimized successfully!', { id: toastId });
    } catch (err: any) {
      console.error('[Image Upload Error]', err);
      toast.error(err.message || 'Failed to upload image.', { id: toastId });
    } finally {
      setYtFileUploading(false);
    }
  };

  const handleVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setValidationError(null);
    setYtFileUploading(true);
    setVideoSize(file.size);
    const toastId = toast.loading('Processing video locally...');

    try {
      // 1. Locally analyze duration, aspect ratio using temporary URL
      const videoUrl = URL.createObjectURL(file);
      const videoElement = document.createElement('video');
      videoElement.preload = 'metadata';
      videoElement.src = videoUrl;

      await new Promise<void>((resolve) => {
        videoElement.onloadedmetadata = () => {
          const duration = videoElement.duration || 0;
          const width = videoElement.videoWidth || 0;
          const height = videoElement.videoHeight || 0;
          const ratio = width / height;

          let ratioText = 'Unknown';
          if (Math.abs(ratio - (9 / 16)) < 0.05) ratioText = '9:16';
          else if (Math.abs(ratio - (16 / 9)) < 0.05) ratioText = '16:9';
          else ratioText = `${width}:${height}`;

          setVideoDuration(duration);
          setVideoAspectRatio(ratioText);

          // Perform reactive format validations
          if (postType === 'short' || postType === 'reel') {
            if (ratioText !== '9:16') {
              setValidationError(`Aspect ratio ${ratioText} is incompatible with vertical feeds (Requires 9:16).`);
            }
            if (duration > 60) {
              setValidationError(`Clips exceeding 60s (${Math.round(duration)}s) cannot be uploaded as Shorts or Reels.`);
            }
          } else if (postType === 'video') {
            if (ratioText !== '16:9' && ratioText !== 'Unknown') {
              setValidationError(`Atypical landscape aspect ratio (${ratioText}). Standard 16:9 is recommended.`);
            }
          }
          resolve();
        };

        videoElement.onerror = () => {
          setValidationError('Warning: Failed to extract local metadata from video file, continuing upload...');
          resolve();
        };
      });

      // 2. Safely revoke previous preview URL if it was a local object URL to avoid leaks
      if (mediaUrl && mediaUrl.startsWith('blob:')) {
        try {
          URL.revokeObjectURL(mediaUrl);
        } catch (_) {}
      }

      setVideoFile(file);
      setMediaUrl(videoUrl);
      toast.success('Video loaded successfully for custom platform direct publishing!', { id: toastId });
    } catch (err: any) {
      console.error('[Video Load Error]', err);
      toast.error(err.message || 'Failed to process local video.', { id: toastId });
    } finally {
      setYtFileUploading(false);
    }
  };

  // Re-run validation reactively on options changed
  useEffect(() => {
    if (mediaUrl) {
      if (postType === 'short' || postType === 'reel') {
        if (videoAspectRatio && videoAspectRatio !== '9:16') {
          setValidationError(`Aspect ratio of ${videoAspectRatio} is incompatible with vertical target formatting (Strictly requires 9:16).`);
        } else if (videoDuration > 60) {
          setValidationError(`Video duration (${Math.round(videoDuration)}s) exceeds 60s maximum limit.`);
        } else {
          setValidationError(null);
        }
      } else if (postType === 'video') {
        if (videoAspectRatio && videoAspectRatio !== '16:9') {
          setValidationError(`Atypical landscape aspect ratio of ${videoAspectRatio}. 16:9 is highly recommended.`);
        } else {
          setValidationError(null);
        }
      } else {
        setValidationError(null);
      }
    } else {
      setValidationError(null);
    }
  }, [postType, videoAspectRatio, videoDuration, mediaUrl]);

  const handleTogglePlatformSelection = (id: string) => {
    const target = platformsList.find(p => p.id === id);
    if (target?.platform === 'facebook_profile') {
      toast.info('Facebook personal profiles are disabled for publishing. Please select a Facebook Page instead.');
      return;
    }
    setSelectedPlatforms((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
    );
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const formatFileSize = (bytes: number) => {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  // 2. Draft Storage Endpoint Sync
  const handleSaveDraft = async () => {
    const publishablePlatforms = selectedPlatforms.filter(
      (id) => platformsList.find((p) => p.id === id)?.platform !== 'facebook_profile'
    );
    if (publishablePlatforms.length === 0) {
      toast.error('Please select at least one social channel to archive draft copy.');
      return;
    }

    const isTikTokSelected = publishablePlatforms.some(id => platformsList.find(p => p.id === id)?.platform === 'tiktok');
    const hasVideoFormat = postType === 'short' || postType === 'reel' || postType === 'video' || isTikTokSelected;
    const finalContent = hasVideoFormat ? `${ytTitle}\n\n${ytDescription}`.trim() : postContent.trim();

    if (!finalContent && !mediaUrl) {
      toast.error('Empty campaigns cannot be archived. Add text copy or a visual asset.');
      return;
    }

    if (hasVideoFormat && !mediaUrl) {
      toast.error('A companion video upload is strictly required for active video format paths.');
      return;
    }

    const toastId = toast.loading('Archiving campaign draft in database...');
    try {
      const tagsArray = ytTags ? ytTags.split(',').map((t) => t.trim()).filter(Boolean) : [];

      let res;
      if (videoFile) {
        const formData = new FormData();
        formData.append('userId', userId);
        formData.append('content', finalContent);
        formData.append('status', 'draft');
        formData.append('platforms', JSON.stringify(publishablePlatforms));
        formData.append('postType', isTikTokSelected ? 'video_post' : postType);
        formData.append('videoDuration', (hasVideoFormat ? Math.round(videoDuration || 30) : 0).toString());
        formData.append('metadataJson', JSON.stringify({
          title: ytTitle,
          description: ytDescription,
          tags: tagsArray,
          categoryId: ytCategory,
          privacyStatus: ytVisibility,
          aspectRatio: postType === 'community' ? imageAspectRatio : videoAspectRatio,
          ...(isTikTokSelected ? {
            privacy_level: tkPrivacyLevel,
            disable_duet: tkDisableDuet,
            disable_comment: tkDisableComment,
            disable_stitch: tkDisableStitch,
            video_cover_timestamp_ms: tkVideoCoverTimestampMs,
          } : {}),
        }));
        formData.append('file', videoFile);

        res = await fetch('/api/posts', {
          method: 'POST',
          body: formData,
        });
      } else {
        res = await fetch('/api/posts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId: userId,
            content: finalContent,
            status: 'draft',
            platforms: publishablePlatforms,
            mediaUrl: mediaUrl,
            postType: isTikTokSelected ? 'video_post' : postType,
            videoDuration: hasVideoFormat ? Math.round(videoDuration || 30) : null,
            metadataJson: {
              title: ytTitle,
              description: ytDescription,
              tags: tagsArray,
              categoryId: ytCategory,
              privacyStatus: ytVisibility,
              aspectRatio: postType === 'community' ? imageAspectRatio : videoAspectRatio,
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
      }

      if (!res.ok) {
        let errMsg = 'Failed to sync draft database rows.';
        try {
          const contentType = res.headers.get('content-type');
          if (contentType && contentType.includes('application/json')) {
            const errData = await res.json();
            errMsg = errData.error || errMsg;
          } else {
            const rawText = await res.text();
            if (res.status === 413) {
              errMsg = 'File is too large to upload! Google Cloud has a strict load balancer transfer limit of 32MB. Please optimize or compress your video first.';
            } else {
              errMsg = rawText || errMsg;
            }
          }
        } catch {
          if (res.status === 413) {
            errMsg = 'File is too large to upload! (Max upload size is limited to 20MB due to server limits).';
          }
        }
        throw new Error(errMsg);
      }

      toast.success('Your social copilot draft has been archived securely!', { id: toastId });
      
      // Clean states
      setPostContent('');
      setMediaUrl(null);
      setVideoFile(null);
      setYtTitle('');
      setYtDescription('');
      setYtTags('');
      setVideoAspectRatio('');
      setVideoDuration(0);
      setVideoSize(0);
      setImageAspectRatio('');
      setValidationError(null);
      setSelectedPlatforms([]);
    } catch (e: any) {
      console.error('[Draft Error]', e);
      toast.error(e.message || 'Failed to write draft database logs.', { id: toastId });
    }
  };

  // 3. Campaign Dispatch Trigger
  const handlePublishNow = async () => {
    const publishablePlatforms = selectedPlatforms.filter(
      (id) => platformsList.find((p) => p.id === id)?.platform !== 'facebook_profile'
    );
    if (publishablePlatforms.length === 0) {
      toast.error('Select at least one connected target profile to publish campaign.');
      return;
    }

    const isTikTokSelected = publishablePlatforms.some(id => platformsList.find(p => p.id === id)?.platform === 'tiktok');
    const hasVideoFormat = postType === 'short' || postType === 'reel' || postType === 'video' || isTikTokSelected;
    const finalContent = hasVideoFormat ? `${ytTitle}\n\n${ytDescription}`.trim() : postContent.trim();

    if (!finalContent && !mediaUrl) {
      toast.error('Enter a valid caption, community details, or title to post.');
      return;
    }

    if (hasVideoFormat && !mediaUrl) {
      toast.error('A companion video upload is strictly required for active video format paths.');
      return;
    }

    if (validationError && (postType === 'short' || postType === 'reel')) {
      toast.error(`Format validation unresolved: ${validationError}`);
      return;
    }

    if (isScheduled) {
      const targetPkDate = fromZonedTime(`${scheduleDate}T${scheduleTime}:00`, 'Asia/Karachi');
      const nowPkDate = new Date();
      if (targetPkDate.getTime() <= nowPkDate.getTime()) {
        toast.error('Strict constraint failed: Please pick a future date and time for scheduling.');
        return;
      }
    }

    const modeLabel = isScheduled ? 'Scheduling campaign launch...' : 'Disbursing social posts globally...';
    const toastId = toast.loading(modeLabel);

    try {
      const scheduledTime = isScheduled ? fromZonedTime(`${scheduleDate}T${scheduleTime}:00`, 'Asia/Karachi').toISOString() : null;
      const tagsArray = ytTags ? ytTags.split(',').map((t) => t.trim()).filter(Boolean) : [];

      let res;
      if (videoFile) {
        const formData = new FormData();
        formData.append('userId', userId);
        formData.append('content', finalContent);
        formData.append('status', isScheduled ? 'scheduled' : 'published');
        if (isScheduled && scheduledTime) {
          formData.append('scheduledTime', scheduledTime);
        }
        formData.append('platforms', JSON.stringify(publishablePlatforms));
        formData.append('postType', isTikTokSelected ? 'video_post' : postType);
        formData.append('videoDuration', (hasVideoFormat ? Math.round(videoDuration || 30) : 0).toString());
        formData.append('metadataJson', JSON.stringify({
          title: ytTitle,
          description: ytDescription,
          tags: tagsArray,
          categoryId: ytCategory,
          privacyStatus: ytVisibility,
          aspectRatio: postType === 'community' ? imageAspectRatio : videoAspectRatio,
          ...(isTikTokSelected ? {
            privacy_level: tkPrivacyLevel,
            disable_duet: tkDisableDuet,
            disable_comment: tkDisableComment,
            disable_stitch: tkDisableStitch,
            video_cover_timestamp_ms: tkVideoCoverTimestampMs,
          } : {}),
        }));
        formData.append('file', videoFile);

        res = await fetch('/api/posts', {
          method: 'POST',
          body: formData,
        });
      } else {
        res = await fetch('/api/posts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId: userId,
            content: finalContent,
            status: isScheduled ? 'scheduled' : 'published',
            scheduledTime,
            platforms: publishablePlatforms,
            mediaUrl: mediaUrl,
            postType: isTikTokSelected ? 'video_post' : postType,
            videoDuration: hasVideoFormat ? Math.round(videoDuration || 30) : null,
            metadataJson: {
              title: ytTitle,
              description: ytDescription,
              tags: tagsArray,
              categoryId: ytCategory,
              privacyStatus: ytVisibility,
              aspectRatio: postType === 'community' ? imageAspectRatio : videoAspectRatio,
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
      }

      if (!res.ok) {
        let errMsg = 'Endpoint rejected dispatch event.';
        try {
          const contentType = res.headers.get('content-type');
          if (contentType && contentType.includes('application/json')) {
            const errData = await res.json();
            errMsg = errData.error || errMsg;
          } else {
            const rawText = await res.text();
            if (res.status === 413) {
              errMsg = 'File is too large to upload! Google Cloud has a strict load balancer transfer limit of 32MB. Please optimize or compress your video first.';
            } else {
              errMsg = rawText || errMsg;
            }
          }
        } catch {
          if (res.status === 413) {
            errMsg = 'File is too large to upload! (Max upload size is limited to 20MB due to server limits).';
          }
        }
        throw new Error(errMsg);
      }

      const resultData = await res.json().catch(() => ({}));
      const successLabel = isScheduled
        ? `Post successfully scheduled for ${scheduleDate} at ${scheduleTime}!`
        : resultData?.dispatchMode === 'direct_fallback'
          ? 'Post saved! Publishing directly to selected platforms in the background — check All Posts shortly.'
          : 'SaaS Post successfully dispatched to all chosen platforms!';

      toast.success(successLabel, { id: toastId });

      // Clean states
      setPostContent('');
      setMediaUrl(null);
      setVideoFile(null);
      setYtTitle('');
      setYtDescription('');
      setYtTags('');
      setVideoAspectRatio('');
      setVideoDuration(0);
      setVideoSize(0);
      setImageAspectRatio('');
      setValidationError(null);
      setSelectedPlatforms([]);
      if (typeof window !== 'undefined') {
        try {
          sessionStorage.removeItem('social-copilot-compose-init');
        } catch (err) {}
      }
    } catch (e: any) {
      console.error('[Publish Error]', e);
      toast.error(e.message || 'Dispatch event failed to execute successfully.', { id: toastId });
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12 relative animate-fade-in text-slate-900 dark:text-slate-100" id="compose-post-root-container">
      
      {/* 1. Page Header navigation row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-150/50 dark:border-white/5 font-sans">
        <div>
          <h2 className="font-display font-black text-2xl sm:text-3xl text-slate-900 dark:text-white leading-tight flex items-center space-x-2">
            <span>Create Post</span>
          </h2>
          <p className="text-[11px] sm:text-xs text-slate-500 dark:text-zinc-400 mt-1">
            Craft, validate cross-platform aspect formats, and disperse content across active networks.
          </p>
        </div>

        {/* Action button groupings */}
        <div className="flex items-center space-x-2.5">
          <button
            onClick={handleSaveDraft}
            className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white/15 hover:bg-white/20 dark:bg-white/3 dark:hover:bg-white/5 text-xs text-slate-700 dark:text-zinc-350 font-bold hover:text-slate-900 dark:hover:text-white transition flex items-center space-x-1.5 cursor-pointer shadow-xs"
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
            <span>{isScheduled ? 'Schedule' : 'Publish Now'}</span>
          </button>
        </div>
      </div>

      {loadingAccounts ? (
        <div className="h-40 flex flex-col items-center justify-center space-y-2">
          <RefreshCw className="w-5 h-5 text-violet-500 animate-spin" />
          <span className="text-xs text-slate-500">Loading linked social accounts...</span>
        </div>
      ) : (
        /* 2. Responsive Editor Grid Layout (Left Content Input, Right Visual Preview) */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 relative">
          
          {/* Left Side Editors Block (8 Cols) */}
          <div className="lg:col-span-7 space-y-6">
            
            {/* Target platform selector chips wrapper */}
            <PlatformSelector
              selectedPlatforms={selectedPlatforms}
              onTogglePlatform={handleTogglePlatformSelection}
              platformsList={platformsList}
              onConnectPlatform={() => {}}
            />

            {/* Custom Interactive Post Type Selectors per chosen channel */}
            {isYoutubeChosen && (
              <div className="p-5 rounded-2xl bg-white dark:bg-zinc-950/40 border border-slate-200/50 dark:border-white/10 space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-black text-slate-400 dark:text-zinc-500 uppercase tracking-wider font-mono">YouTube Post Format</span>
                  <span className="text-[10px] bg-red-500/15 text-red-500 px-2.5 py-0.5 rounded-full font-bold">Active Format Settings</span>
                </div>
                <div className="grid grid-cols-3 gap-2.5">
                  <button
                    onClick={() => setPostType('community')}
                    className={`p-3.5 rounded-xl border flex flex-col items-center justify-center text-center space-y-2 transition-all cursor-pointer ${
                      postType === 'community'
                        ? 'border-red-500 bg-red-500/5 text-red-600 dark:text-red-400'
                        : 'border-slate-200 dark:border-white/5 hover:bg-slate-50 hover:dark:bg-white/1 text-slate-500'
                    }`}
                  >
                    <MessageSquare className="w-5 h-5" />
                    <span className="text-[11px] font-black">Community</span>
                  </button>

                  <button
                    onClick={() => setPostType('short')}
                    className={`p-3.5 rounded-xl border flex flex-col items-center justify-center text-center space-y-2 transition-all cursor-pointer ${
                      postType === 'short'
                        ? 'border-red-500 bg-red-500/5 text-red-600 dark:text-red-400'
                        : 'border-slate-200 dark:border-white/5 hover:bg-slate-50 hover:dark:bg-white/1 text-slate-500'
                    }`}
                  >
                    <Film className="w-5 h-5" />
                    <span className="text-[11px] font-black">Shorts Clip</span>
                  </button>

                  <button
                    onClick={() => setPostType('video')}
                    className={`p-3.5 rounded-xl border flex flex-col items-center justify-center text-center space-y-2 transition-all cursor-pointer ${
                      postType === 'video'
                        ? 'border-red-500 bg-red-500/5 text-red-600 dark:text-red-400'
                        : 'border-slate-200 dark:border-white/5 hover:bg-slate-50 hover:dark:bg-white/1 text-slate-500'
                    }`}
                  >
                    <Video className="w-5 h-5" />
                    <span className="text-[11px] font-black">Landscape Video</span>
                  </button>
                </div>
              </div>
            )}

            {isFacebookChosen && !isYoutubeChosen && (
              <div className="p-5 rounded-2xl bg-white dark:bg-zinc-950/40 border border-slate-200/50 dark:border-white/10 space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-black text-slate-400 dark:text-zinc-500 uppercase tracking-wider font-mono">Facebook Post Format</span>
                  <span className="text-[10px] bg-blue-500/15 text-blue-500 px-2.5 py-0.5 rounded-full font-bold">Active Format Settings</span>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    onClick={() => setPostType('post')}
                    className={`p-3.5 rounded-xl border flex flex-col items-center justify-center text-center space-y-2 transition-all cursor-pointer ${
                      postType === 'post'
                        ? 'border-blue-500 bg-blue-500/5 text-blue-650 dark:text-blue-400'
                        : 'border-slate-200 dark:border-white/5 hover:bg-slate-50 hover:dark:bg-white/1 text-slate-500'
                    }`}
                  >
                    <Image className="w-5 h-5" />
                    <span className="text-[11px] font-black">Feed Post / Status</span>
                  </button>

                  <button
                    onClick={() => setPostType('video')}
                    className={`p-3.5 rounded-xl border flex flex-col items-center justify-center text-center space-y-2 transition-all cursor-pointer ${
                      postType === 'video'
                        ? 'border-blue-500 bg-blue-500/5 text-blue-650 dark:text-blue-400'
                        : 'border-slate-200 dark:border-white/5 hover:bg-slate-50 hover:dark:bg-white/1 text-slate-500'
                    }`}
                  >
                    <Video className="w-5 h-5" />
                    <span className="text-[11px] font-black">Landscape Video</span>
                  </button>
                </div>
              </div>
            )}

            {isInstagramChosen && !isYoutubeChosen && !isFacebookChosen && (
              <div className="p-5 rounded-2xl bg-white dark:bg-zinc-950/40 border border-slate-200/50 dark:border-white/10 space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-black text-slate-400 dark:text-zinc-500 uppercase tracking-wider font-mono">Instagram Post Format</span>
                  <span className="text-[10px] bg-pink-550/15 text-pink-500 px-2.5 py-0.5 rounded-full font-bold">Active Format Settings</span>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    onClick={() => setPostType('post')}
                    className={`p-3.5 rounded-xl border flex flex-col items-center justify-center text-center space-y-2 transition-all cursor-pointer ${
                      postType === 'post'
                        ? 'border-pink-500 bg-pink-500/5 text-pink-600 dark:text-pink-400'
                        : 'border-slate-200 dark:border-white/5 hover:bg-slate-50 hover:dark:bg-white/1 text-slate-500'
                    }`}
                  >
                    <Image className="w-5 h-5" />
                    <span className="text-[11px] font-black">Feed Post</span>
                  </button>

                  <button
                    onClick={() => setPostType('reel')}
                    className={`p-3.5 rounded-xl border flex flex-col items-center justify-center text-center space-y-2 transition-all cursor-pointer ${
                      postType === 'reel'
                        ? 'border-pink-500 bg-pink-500/5 text-pink-600 dark:text-pink-400'
                        : 'border-slate-200 dark:border-white/5 hover:bg-slate-50 hover:dark:bg-white/1 text-slate-500'
                    }`}
                  >
                    <Film className="w-5 h-5" />
                    <span className="text-[11px] font-black">Reels Clip</span>
                  </button>
                </div>
              </div>
            )}

            {/* DYNAMIC COMPOSER FIELDS */}
            {postType === 'community' ? (
              <div className="p-6 rounded-2xl bg-white dark:bg-[#0c0c0e]/40 border border-slate-200/50 dark:border-white/10 shadow-sm space-y-4" id="community-post-fields">
                <div className="space-y-1.5">
                  <label className="block text-xs font-black text-slate-705 dark:text-zinc-350">Content Message (Required)</label>
                  <textarea
                    value={postContent}
                    onChange={(e) => setPostContent(e.target.value)}
                    placeholder="Provide draft content copy for this YouTube Community update..."
                    className="w-full px-4.5 py-3 text-xs bg-slate-50 dark:bg-white/3 rounded-xl border border-slate-200 dark:border-white/10 outline-none focus:border-red-500 transition leading-relaxed font-semibold h-32"
                    required
                  />
                </div>
                
                <div className="space-y-1.5">
                  <label className="block text-xs font-black text-slate-705 dark:text-zinc-350">Community Attachment Image (Optional)</label>
                  <div className="media-upload">
                    <input
                      type="file"
                      id="youtube-image-pickup"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                    {!mediaUrl ? (
                      <label
                        htmlFor="youtube-image-pickup"
                        className="border-2 border-dashed rounded-2xl p-8 border-slate-300 dark:border-white/10 bg-slate-50/50 dark:bg-white/1 hover:bg-slate-100/40 hover:dark:bg-white/3 flex flex-col items-center justify-center text-center cursor-pointer h-32 select-none"
                      >
                        {ytFileUploading ? (
                          <span className="block text-xs font-bold text-slate-700 dark:text-zinc-400 animate-pulse">Reading Image Dimensions...</span>
                        ) : (
                          <>
                            <span className="block text-xs font-bold text-slate-800 dark:text-zinc-250">Drop image here or click to select</span>
                            <span className="block text-[10px] text-slate-400 mt-1">Accepts JPG, PNG, WEBP (Supports automated 1:1, 4:5 scaling detection)</span>
                          </>
                        )}
                      </label>
                    ) : (
                      <div className="rounded-2xl border border-slate-250 dark:border-white/15 overflow-hidden bg-black/10 p-3 h-48 flex flex-col items-center justify-center relative">
                        <img src={mediaUrl} className="h-full object-contain max-h-36 rounded-lg" alt="Uploaded Preview" />
                        <div className="mt-2 text-[10px] text-slate-500 font-mono flex gap-4 items-center">
                          <span>Detected Aspect Ratio: <strong>{imageAspectRatio || 'Detecting...'}</strong></span>
                          <span>|</span>
                          <button onClick={() => { setMediaUrl(null); setImageAspectRatio(''); }} className="text-red-500 font-bold hover:underline">Clear Attachment</button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ) : (postType === 'short' || postType === 'reel') ? (
              <div className="p-6 rounded-2xl bg-white dark:bg-[#0c0c0e]/40 border border-slate-200/50 dark:border-white/10 shadow-sm space-y-4" id="vertical-video-fields">
                <div className="space-y-1.5">
                  <label className="block text-xs font-black text-slate-705 dark:text-zinc-350">Video File (Required)</label>
                  <div className="video-upload">
                    <input
                      type="file"
                      id="vertical-video-pickup"
                      accept="video/*"
                      onChange={handleVideoUpload}
                      className="hidden"
                      required
                    />
                    {!mediaUrl ? (
                      <label
                        htmlFor="vertical-video-pickup"
                        className="border-2 border-dashed rounded-2xl p-8 border-slate-300 dark:border-white/10 bg-slate-50/50 dark:bg-white/1 hover:bg-slate-100/40 hover:dark:bg-white/3 flex flex-col items-center justify-center text-center cursor-pointer h-32 select-none"
                      >
                        {ytFileUploading ? (
                          <span className="block text-xs font-bold text-slate-700 dark:text-zinc-400 animate-pulse">Analyzing Video Parameters...</span>
                        ) : (
                          <>
                            <span className="block text-xs font-bold text-slate-800 dark:text-zinc-250">Drop vertical content here or click to browse</span>
                            <span className="block text-[10px] text-slate-400 mt-1">Requires 9:16 aspect ratio & under 60 seconds duration</span>
                          </>
                        )}
                      </label>
                    ) : (
                      <div className="rounded-2xl border border-slate-250 dark:border-white/15 overflow-hidden bg-black/15 p-4 space-y-3">
                        <video src={mediaUrl} controls className="max-h-40 mx-auto rounded-lg object-contain" />
                        <div className="p-3 bg-slate-50 dark:bg-white/2 rounded-xl text-[11px] font-sans space-y-1.5 border border-slate-200/55 dark:border-white/5">
                          <div className="flex justify-between">
                            <span className="text-slate-500">Duration Limit:</span>
                            <span className="font-bold font-mono text-slate-800 dark:text-zinc-100">{formatDuration(videoDuration)} (Max 60 MB limit)</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-slate-500">Detected Ratio:</span>
                            <span className={`font-bold font-mono ${videoAspectRatio === '9:16' ? 'text-emerald-505' : 'text-red-500'}`}>{videoAspectRatio || 'Validating...'}</span>
                          </div>
                          {validationError && (
                            <div className="text-red-500 font-extrabold flex items-center space-x-1.5 bg-red-500/10 p-2 rounded-lg mt-1 border border-red-500/20">
                              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                              <span>{validationError}</span>
                            </div>
                          )}
                          <div className="pt-2 text-right">
                            <button onClick={() => { setMediaUrl(null); setVideoAspectRatio(''); setVideoDuration(0); }} className="text-red-500 font-bold hover:underline">Remove Video</button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between items-center text-xs font-black text-slate-705 dark:text-zinc-350">
                    <label>Title (Required, max 100 character limit)</label>
                    <span className="font-mono text-slate-400">{ytTitle.length}/100</span>
                  </div>
                  <input
                    type="text"
                    value={ytTitle}
                    onChange={(e) => setYtTitle(e.target.value)}
                    maxLength={100}
                    placeholder="Highlight core vertical dynamic video hook here..."
                    className="w-full px-4 py-2.5 text-xs bg-slate-50 dark:bg-white/3 rounded-xl border border-slate-200 dark:border-white/10 outline-none focus:border-violet-500 transition font-bold"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-black text-slate-705 dark:text-zinc-350">Description Details</label>
                  <textarea
                    value={ytDescription}
                    onChange={(e) => setYtDescription(e.target.value)}
                    rows={3}
                    placeholder="Add copy links, relevant references, hashtags and team credits..."
                    className="w-full px-4 py-2.5 text-xs bg-slate-50 dark:bg-white/3 rounded-xl border border-slate-200 dark:border-white/10 outline-none focus:border-violet-500 transition leading-relaxed font-semibold font-sans"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-black text-slate-705 dark:text-zinc-350">Tags (comma-separated)</label>
                  <input
                    type="text"
                    value={ytTags}
                    onChange={(e) => setYtTags(e.target.value)}
                    placeholder="shorts, reels, creative, tutorial"
                    className="w-full px-4 py-2.5 text-xs bg-slate-50 dark:bg-white/3 rounded-xl border border-slate-200 dark:border-white/10 outline-none focus:border-violet-500 transition font-mono"
                  />
                </div>
              </div>
            ) : postType === 'video' ? (
              <div className="p-6 rounded-2xl bg-white dark:bg-[#0c0c0e]/40 border border-slate-200/50 dark:border-white/10 shadow-sm space-y-4" id="long-video-fields">
                <div className="space-y-1.5">
                  <label className="block text-xs font-black text-slate-705 dark:text-zinc-350">Landscape Video (Required)</label>
                  <div className="video-upload">
                    <input
                      type="file"
                      id="standard-video-pickup"
                      accept="video/*"
                      onChange={handleVideoUpload}
                      className="hidden"
                      required
                    />
                    {!mediaUrl ? (
                      <label
                        htmlFor="standard-video-pickup"
                        className="border-2 border-dashed rounded-2xl p-8 border-slate-300 dark:border-white/10 bg-slate-50/50 dark:bg-white/1 hover:bg-slate-100/40 hover:dark:bg-white/3 flex flex-col items-center justify-center text-center cursor-pointer h-32 select-none"
                      >
                        {ytFileUploading ? (
                          <span className="block text-xs font-bold text-slate-700 dark:text-zinc-400 animate-pulse">Running Aspect Validation...</span>
                        ) : (
                          <>
                            <span className="block text-xs font-bold text-slate-800 dark:text-zinc-250">Drop landscape video here or click to select</span>
                            <span className="block text-[10px] text-slate-405 mt-1">Accepts standard YouTube high-definition landscape file format (16:9 ratio)</span>
                          </>
                        )}
                      </label>
                    ) : (
                      <div className="rounded-2xl border border-slate-250 dark:border-white/15 overflow-hidden bg-black/15 p-4 space-y-3">
                        <video src={mediaUrl} controls className="max-h-40 mx-auto rounded-lg object-contain" />
                        <div className="p-3 bg-slate-50 dark:bg-white/2 rounded-xl text-[11px] font-sans flex justify-between border border-slate-150 dark:border-white/5 items-center">
                          <div className="text-slate-500">
                            <span>Length: <strong>{formatDuration(videoDuration)}</strong></span>
                            <span className="mx-2">|</span>
                            <span>Scale: <strong>{videoAspectRatio}</strong></span>
                            <span className="mx-2">|</span>
                            <span>Size: <strong>{formatFileSize(videoSize)}</strong></span>
                          </div>
                          <button onClick={() => { setMediaUrl(null); setVideoAspectRatio(''); }} className="text-red-500 font-bold hover:underline">Remove</button>
                        </div>
                        {validationError && (
                          <div className="text-yellow-605 font-extrabold flex items-center space-x-1.5 bg-yellow-500/10 p-2 rounded-lg text-[10px] border border-yellow-550/20">
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>{validationError}</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-black text-slate-705 dark:text-zinc-350">Title (Required, max 100 char limit)</label>
                  <input
                    type="text"
                    value={ytTitle}
                    onChange={(e) => setYtTitle(e.target.value)}
                    maxLength={100}
                    placeholder="Specify target high-attention landscape title..."
                    className="w-full px-4 py-2.5 text-xs bg-slate-50 dark:bg-white/3 rounded-xl border border-slate-200 dark:border-white/10 outline-none focus:border-violet-500 transition font-bold"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-black text-slate-705 dark:text-zinc-350">Description</label>
                  <textarea
                    value={ytDescription}
                    onChange={(e) => setYtDescription(e.target.value)}
                    rows={4}
                    placeholder="Detailed landscape presentation description copy index targets..."
                    className="w-full px-4 py-2.5 text-xs bg-slate-50 dark:bg-white/3 rounded-xl border border-slate-200 dark:border-white/10 outline-none focus:border-violet-500 transition leading-relaxed font-semibold font-sans"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-black text-slate-705 dark:text-zinc-350">Tags</label>
                  <input
                    type="text"
                    value={ytTags}
                    onChange={(e) => setYtTags(e.target.value)}
                    placeholder="marketing, tutorials, design, development"
                    className="w-full px-4 py-2.5 text-xs bg-slate-50 dark:bg-white/3 rounded-xl border border-slate-200 dark:border-white/10 outline-none focus:border-violet-500 transition font-mono"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-black text-slate-705 dark:text-zinc-305">Category ID</label>
                    <select 
                      value={ytCategory} 
                      onChange={(e) => setYtCategory(e.target.value)}
                      className="w-full px-4 py-2.5 text-xs bg-slate-50 dark:bg-zinc-900/60 border border-slate-200 dark:border-white/10 rounded-xl outline-none"
                    >
                      <option value="22">People & Blogs</option>
                      <option value="28">Science & Technology</option>
                      <option value="20">Gaming</option>
                      <option value="10">Music</option>
                      <option value="17">Sports</option>
                      <option value="24">Entertainment</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs font-black text-slate-705 dark:text-zinc-355">Visibility Mode</label>
                    <select 
                      value={ytVisibility} 
                      onChange={(e) => setYtVisibility(e.target.value as any)}
                      className="w-full px-4 py-2.5 text-xs bg-slate-50 dark:bg-zinc-900/60 border border-slate-200 dark:border-white/10 rounded-xl outline-none"
                    >
                      <option value="public">Public</option>
                      <option value="unlisted">Unlisted</option>
                      <option value="private">Private</option>
                    </select>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-6 rounded-2xl bg-white dark:bg-[#0c0c0e]/40 border border-slate-200/50 dark:border-white/10 shadow-sm space-y-4" id="fallback-standard-fields">
                <div className="space-y-1.5">
                  <label className="block text-xs font-black text-slate-705 dark:text-zinc-350 font-sans">Content Caption (Required)</label>
                  <textarea
                    value={postContent}
                    onChange={(e) => setPostContent(e.target.value)}
                    placeholder="Write a catchy presentation hook for your LinkedIn or Twitter feed..."
                    className="w-full px-4.5 py-3 text-xs bg-slate-50 dark:bg-white/3 rounded-xl border border-slate-200 dark:border-white/10 outline-none focus:border-violet-500 transition leading-relaxed font-semibold h-32"
                    required
                  />
                </div>
                
                <div className="space-y-1.5">
                  <label className="block text-xs font-black text-slate-705 dark:text-zinc-350">Attachment Media</label>
                  <div className="media-upload">
                    <input
                      type="file"
                      id="standard-image-pickup"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                    {!mediaUrl ? (
                      <label
                        htmlFor="standard-image-pickup"
                        className="border-2 border-dashed rounded-2xl p-8 border-slate-300 dark:border-white/10 bg-slate-50/50 dark:bg-white/1 hover:bg-slate-100/40 hover:dark:bg-white/3 flex flex-col items-center justify-center text-center cursor-pointer h-32 select-none"
                      >
                        {ytFileUploading ? (
                          <span className="block text-xs font-bold text-slate-705 dark:text-zinc-400 animate-pulse">Uploading asset files...</span>
                        ) : (
                          <>
                            <span className="block text-xs font-bold text-slate-800 dark:text-zinc-250">Select image attachment to attach</span>
                            <span className="block text-[10px] text-slate-400 mt-1">Accepts PNG, JPG formats</span>
                          </>
                        )}
                      </label>
                    ) : (
                      <div className="rounded-2xl border border-slate-250 dark:border-white/15 overflow-hidden bg-black/10 p-3 h-48 flex flex-col items-center justify-center relative">
                        <img src={mediaUrl} className="h-full object-contain max-h-36 rounded-lg" alt="Uploaded Preview" />
                        <div className="mt-2 text-[10px] text-slate-500 font-mono flex gap-4 items-center">
                          <span>Detected Aspect Ratio: <strong>{imageAspectRatio || 'Detecting...'}</strong></span>
                          <span>|</span>
                          <button onClick={() => { setMediaUrl(null); setImageAspectRatio(''); }} className="text-red-500 font-bold hover:underline">Remove Attachment</button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* TikTok-Specific Parameters Panel */}
            {selectedPlatforms.some((id) => platformsList.find((p) => p.id === id)?.platform === 'tiktok') && (
              <div className="p-6 rounded-2xl bg-white dark:bg-[#0c0c0e]/40 border border-slate-200/50 dark:border-white/10 shadow-sm space-y-4" id="tiktok-settings-panel">
                <div className="flex items-center space-x-2 text-zinc-900 dark:text-white font-bold text-xs">
                  <span className="text-sm">🎵</span>
                  <span className="uppercase tracking-wider">TikTok Custom Controls</span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-zinc-405">
                  Configure privacy visibility and duet/stitch restrictions for automated TikTok posts.
                </p>

                <div className="space-y-4 font-sans text-xs">
                  {/* Privacy Level selection */}
                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-black text-slate-705 dark:text-zinc-300">Audience Privacy Visibility</label>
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
                    <label className="block text-[11px] font-black text-slate-705 dark:text-zinc-300">Video Cover Thumbnail frame (ms)</label>
                    <input
                      type="number"
                      min={0}
                      step={500}
                      value={tkVideoCoverTimestampMs}
                      onChange={(e) => setTkVideoCoverTimestampMs(Math.max(0, parseInt(e.target.value, 10) || 0))}
                      className="w-full max-w-[200px] px-3 py-2 bg-slate-50 dark:bg-white/3 rounded-xl border border-slate-200 dark:border-white/10 outline-none focus:border-violet-500 font-mono"
                    />
                    <p className="text-[10px] text-slate-405">Specify timestamp offset in milliseconds.</p>
                  </div>

                  {/* Interaction Checkboxes */}
                  <div className="pt-2 border-t border-slate-150 dark:border-white/5 space-y-2.5">
                    <label className="block text-[11px] font-black text-slate-705 dark:text-zinc-350">Disable Interactions</label>
                    
                    <div className="flex flex-col sm:flex-row sm:space-x-6 space-y-2 sm:space-y-0">
                      <label className="flex items-center space-x-2.5 cursor-pointer selection:bg-transparent">
                        <input
                          type="checkbox"
                          checked={tkDisableComment}
                          onChange={(e) => setTkDisableComment(e.target.checked)}
                          className="w-4 h-4 rounded border-slate-300 text-violet-605 focus:ring-violet-500 dark:bg-zinc-900 dark:border-white/10"
                        />
                        <span className="text-[11px] font-medium text-slate-650 dark:text-zinc-350">Disable Comments</span>
                      </label>

                      <label className="flex items-center space-x-2.5 cursor-pointer selection:bg-transparent">
                        <input
                          type="checkbox"
                          checked={tkDisableDuet}
                          onChange={(e) => setTkDisableDuet(e.target.checked)}
                          className="w-4 h-4 rounded border-slate-300 text-violet-605 focus:ring-violet-500 dark:bg-zinc-900 dark:border-white/10"
                        />
                        <span className="text-[11px] font-medium text-slate-650 dark:text-zinc-350">Disable Duet</span>
                      </label>

                      <label className="flex items-center space-x-2.5 cursor-pointer selection:bg-transparent">
                        <input
                          type="checkbox"
                          checked={tkDisableStitch}
                          onChange={(e) => setTkDisableStitch(e.target.checked)}
                          className="w-4 h-4 rounded border-slate-300 text-violet-605 focus:ring-violet-500 dark:bg-zinc-900 dark:border-white/10"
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
          <div className="lg:col-span-12 xl:col-span-5">
            {(() => {
              const firstSelId = selectedPlatforms[0];
              const activePlat = platformsList.find(p => p.id === firstSelId);
              return (
                <PostPreview
                  content={
                    (postType === 'short' || postType === 'reel' || postType === 'video')
                      ? (ytTitle || ytDescription ? `📌 Title: ${ytTitle}\n\n📝 Description: ${ytDescription}` : '')
                      : postContent
                  }
                  mediaUrl={mediaUrl}
                  selectedPlatformIds={selectedPlatforms}
                  userName={activePlat ? activePlat.name : (user?.fullName || "Ryan Son")}
                  avatarUrl={activePlat ? activePlat.avatarUrl : undefined}
                  postType={postType}
                  connectedPlatforms={platformsList.map((p) => p.platform)}
                  platformsList={platformsList}
                />
              );
            })()}
          </div>
        </div>
      )}

    </div>
  );
}
