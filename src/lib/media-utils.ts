import type React from 'react';

/**
 * Shared helpers for accurately distinguishing images from videos
 * and generating cover thumbnail URLs so image posts never render
 * as blank black video boxes and videos display a real preview frame.
 */

const IMAGE_EXTENSIONS = /\.(jpg|jpeg|png|webp|gif|avif|bmp|svg|heic|heif)$/i;
const VIDEO_EXTENSIONS = /\.(mp4|mov|webm|m4v|ogg|ogv|avi|mkv|3gp|mpeg|mpg)$/i;

function stripQueryAndHash(url: string): string {
  return url.split('#')[0].split('?')[0].trim();
}

export function isVideoMedia(url?: string | null, postType?: string | null): boolean {
  if (!url) return false;

  const trimmed = url.trim();
  const lower = trimmed.toLowerCase();
  const cleanPath = stripQueryAndHash(lower);

  // 1. Explicit image indicators always win over generic path/type guesses
  if (lower.startsWith('data:image/')) return false;
  if (lower.includes('/image/upload/')) return false;
  if (IMAGE_EXTENSIONS.test(cleanPath)) return false;

  // 2. Explicit video indicators
  if (lower.startsWith('data:video/')) return true;
  if (lower.includes('/video/upload/')) return true;
  if (lower.includes('/video/')) return true;
  if (VIDEO_EXTENSIONS.test(cleanPath)) return true;
  if (lower.includes('imagekit.io') && (lower.includes('f-mp4') || lower.includes('f-webm'))) return true;

  // 3. Only if URL has no clear media extension, fall back to postType
  const cleanType = (postType || '').toLowerCase();
  return ['video', 'reel', 'short', 'video_post'].includes(cleanType);
}

export function getVideoThumbnailUrl(url?: string | null): string | undefined {
  if (!url) return undefined;
  const trimmed = url.trim();
  const lower = trimmed.toLowerCase();

  // Cloudinary supports instant first-frame JPG poster generation
  if (lower.includes('res.cloudinary.com') && lower.includes('/video/upload/')) {
    const [baseWithQuery, hash] = trimmed.split('#');
    const [base, query] = baseWithQuery.split('?');
    const transformed = base
      .replace('/video/upload/', '/video/upload/so_0,f_jpg,q_auto/')
      .replace(/\.(mp4|mov|webm|m4v|ogg|ogv|avi|mkv)$/i, '.jpg');
    const finalUrl = query ? `${transformed}?${query}` : transformed;
    return hash ? finalUrl : finalUrl;
  }

  return undefined;
}

export function getVideoPreviewSrc(url: string, hasPoster: boolean): string {
  if (!url || hasPoster) return url;
  if (url.includes('#t=')) return url;
  return `${url}#t=0.5`;
}

export function handleVideoFirstFrameSeek(e: React.SyntheticEvent<HTMLVideoElement>) {
  const video = e.currentTarget;
  try {
    if (video.readyState >= 1 && video.currentTime === 0) {
      const target = Number.isFinite(video.duration) && video.duration > 0
        ? Math.min(0.5, Math.max(0.1, video.duration * 0.1))
        : 0.1;
      video.currentTime = target;
    }
  } catch {
    // Ignore seek errors on streaming/cross-origin sources
  }
}

export function formatCompactNumber(num: number): string {
  if (!Number.isFinite(num) || num <= 0) return '0';
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1).replace(/\.0$/, '')}k`;
  return Math.round(num).toLocaleString();
}
