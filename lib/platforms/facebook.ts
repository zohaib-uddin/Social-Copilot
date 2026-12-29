import { db } from '../db';
import { socialAccounts } from '../db/schema';
import { eq, and } from 'drizzle-orm';
import { decrypt } from '../oauth/crypto';
import { getAppUrl } from '../oauth/config';
import path from 'path';
import fs from 'fs';

export interface PublishResult {
  success: boolean;
  platformPostId?: string;
  error?: string;
}

/**
 * Converts a relative or localhost media URL into a fully-qualified public URL.
 */
function getAbsoluteMediaUrl(url: string | null | undefined): string {
  if (!url) return '';
  if (url.startsWith('/')) {
    return `${getAppUrl()}${url}`;
  }
  if (url.includes('localhost:') || url.includes('127.0.0.1:')) {
    const publicUrl = getAppUrl();
    try {
      const parts = new URL(url);
      return `${publicUrl}${parts.pathname}${parts.search}`;
    } catch (_) {
      return url.replace(/^https?:\/\/[^\/]+/, publicUrl);
    }
  }
  return url;
}

/**
 * Parsers nested error objects returned by Facebook Graph API.
 */
function parseMetaError(errText: string): string {
  try {
    const parsed = JSON.parse(errText);
    if (parsed.error) {
      const msg = parsed.error.error_user_msg || parsed.error.message || '';
      const code = parsed.error.code ? ` (Code: ${parsed.error.code})` : '';
      return `${msg}${code}`;
    }
  } catch (_) {}
  return errText;
}

/**
 * Helper to prepare and perform a Meta Graph API video upload.
 * Respects "Include file_url parameter only if a public URL is available, otherwise use source parameter with the actual file buffer."
 */
async function uploadFacebookVideoDirect(
  accessToken: string,
  targetId: string,
  content: string,
  mediaUrl: string,
  title?: string
): Promise<string> {
  const apiVersion = process.env.META_API_VERSION || 'v25.0';
  const absoluteMediaUrl = getAbsoluteMediaUrl(mediaUrl);

  const isPublicUrl = absoluteMediaUrl.startsWith('https://') &&
                      !absoluteMediaUrl.includes('localhost') &&
                      !absoluteMediaUrl.includes('127.0.0.1') &&
                      !absoluteMediaUrl.includes('192.168.');

  if (isPublicUrl) {
    try {
      console.log(`[FB Video Upload] Trying URL-based upload via file_url for target ${targetId}`);
      const res = await fetch(`https://graph.facebook.com/${apiVersion}/${targetId}/videos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          access_token: accessToken,
          file_url: absoluteMediaUrl,
          title: title || '',
          description: content || '',
        }),
      });

      if (res.ok) {
        const resData = await res.json();
        const videoId = resData.id || resData.video_id;
        if (videoId) return videoId;
      }
      const errText = await res.text();
      console.warn(`[FB Video URL upload failed, fallback to binary] Error:`, errText);
    } catch (urlErr) {
      console.warn('[FB Video URL upload exception, fallback to binary]:', urlErr);
    }
  }

  // Direct Binary multipart/form-data fallback
  console.log(`[FB Video Upload] Performing direct binary upload for target ${targetId}`);
  let fileBuffer: Buffer;
  let fileName = 'video.mp4';
  let mimeType = 'video/mp4';

  if (mediaUrl.startsWith('http://') || mediaUrl.startsWith('https://')) {
    const fileRes = await fetch(mediaUrl);
    if (!fileRes.ok) {
      throw new Error(`Failed to fetch media from URL for direct upload: ${mediaUrl}`);
    }
    const arrayBuffer = await fileRes.arrayBuffer();
    fileBuffer = Buffer.from(arrayBuffer);
    fileName = mediaUrl.split('/').pop()?.split('?')[0] || 'video.mp4';
    mimeType = fileRes.headers.get('content-type') || 'video/mp4';
  } else {
    const cleanMediaUrl = mediaUrl.startsWith('/') ? mediaUrl : `/${mediaUrl}`;
    const localPath = path.join(process.cwd(), 'public', cleanMediaUrl);
    if (fs.existsSync(localPath)) {
      fileBuffer = fs.readFileSync(localPath);
      fileName = mediaUrl.split('/').pop() || 'video.mp4';
    } else {
      const localPathRoot = path.join(process.cwd(), cleanMediaUrl);
      if (fs.existsSync(localPathRoot)) {
        fileBuffer = fs.readFileSync(localPathRoot);
        fileName = mediaUrl.split('/').pop() || 'video.mp4';
      } else {
        throw new Error(`Local file not found for direct Facebook video upload: ${localPath}`);
      }
    }
  }

  const formData = new FormData();
  const fileBlob = new Blob([fileBuffer], { type: mimeType });
  formData.append('source', fileBlob, fileName);
  formData.append('access_token', accessToken);
  if (title) {
    formData.append('title', title);
  }
  formData.append('description', content || '');

  const res = await fetch(`https://graph.facebook.com/${apiVersion}/${targetId}/videos`, {
    method: 'POST',
    body: formData,
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Facebook direct video binary upload rejected: ${parseMetaError(errText)}`);
  }

  const resData = await res.json();
  const videoId = resData.id || resData.video_id;
  if (!videoId) {
    throw new Error('Success status from Facebook binary upload, but Video ID is missing.');
  }
  return videoId;
}

/**
 * Publishes content directly to a connected Facebook Page using Meta Graph API.
 */
export async function publishFacebookPost(
  userId: string,
  platformAccountId: string,
  content: string,
  mediaUrl?: string | null,
  postType?: string | null
): Promise<PublishResult> {
  try {
    // 1. Fetch Page Access Token from Database
    const [account] = await db
      .select()
      .from(socialAccounts)
      .where(
        and(
          eq(socialAccounts.userId, userId),
          eq(socialAccounts.platform, 'facebook'),
          eq(socialAccounts.platformAccountId, platformAccountId),
          eq(socialAccounts.isConnected, true)
        )
      );

    if (!account) {
      return { success: false, error: 'Connected Facebook Page not found or unlinked.' };
    }

    const pageAccessToken = decrypt(account.accessToken);
    const pageId = account.platformAccountId;
    const apiVersion = process.env.META_API_VERSION || 'v25.0';

    // 2. Validate Character Limits (Facebook max is incredibly generous, but let's check)
    if (content.length > 63206) {
      return { success: false, error: 'Facebook post content exceeds maximum character limit of 63,206.' };
    }

    const absoluteMediaUrl = mediaUrl ? getAbsoluteMediaUrl(mediaUrl) : null;

    // Determine if media is video or image
    const isVideo = absoluteMediaUrl && (
      absoluteMediaUrl.toLowerCase().match(/\.(mp4|mov|webm|m4v|avi|mkv)$/i) ||
      postType === 'video' ||
      postType === 'reel'
    );

    const isImage = absoluteMediaUrl && !isVideo && (
      absoluteMediaUrl.toLowerCase().match(/\.(png|jpg|jpeg|webp|gif|svg)$/i) ||
      postType === 'image' ||
      postType === 'story'
    );

    let endpoint = `https://graph.facebook.com/${apiVersion}/${pageId}/feed`;
    let bodyParams: Record<string, any> = {
      access_token: pageAccessToken,
    };

    if (isVideo) {
      console.log(`[FB Publish] Triggering high-performance video handler for page ${pageId}`);
      try {
        const videoId = await uploadFacebookVideoDirect(
          pageAccessToken,
          pageId,
          content,
          mediaUrl || '',
          ''
        );
        return { success: true, platformPostId: videoId };
      } catch (err: any) {
        return { success: false, error: err.message || 'Facebook direct video upload failed' };
      }
    } else if (isImage) {
      // Post photo
      endpoint = `https://graph.facebook.com/${apiVersion}/${pageId}/photos`;
      bodyParams = {
        ...bodyParams,
        url: absoluteMediaUrl,
        message: content,
      };
    } else {
      // Post normal feed message
      endpoint = `https://graph.facebook.com/${apiVersion}/${pageId}/feed`;
      bodyParams = {
        ...bodyParams,
        message: content,
      };
    }

    console.log(`[FB Publish] Sending request to "${endpoint}" for Page ${pageId}`);

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(bodyParams),
    });

    if (!res.ok) {
      const errText = await res.text();
      console.error('[FB Publish Failure] Meta returned error:', errText);
      return { success: false, error: `Meta API rejected request: ${parseMetaError(errText)}` };
    }

    const resData = await res.json();
    const platformPostId = resData.id || resData.post_id;

    console.log('[FB Publish Success] Dispatched successfully, Meta ID:', platformPostId);
    return { success: true, platformPostId };
  } catch (err: any) {
    console.error('[FB Publish Exception]', err);
    return { success: false, error: err?.message || 'Unexpected Facebook publishing failure.' };
  }
}

/**
 * Conforming direct Facebook posting function for Senior Developer specifications.
 */
export async function publishFacebookPostDirect(
  pageAccessToken: string,
  pageId: string,
  message: string,
  imageUrl?: string
): Promise<string> {
  const apiVersion = process.env.META_API_VERSION || 'v25.0';
  let endpoint = `https://graph.facebook.com/${apiVersion}/${pageId}/feed`;
  let bodyParams: Record<string, any> = {
    access_token: pageAccessToken,
  };

  if (imageUrl) {
    const absoluteMediaUrl = getAbsoluteMediaUrl(imageUrl);
    endpoint = `https://graph.facebook.com/${apiVersion}/${pageId}/photos`;
    bodyParams.url = absoluteMediaUrl;
    bodyParams.message = message;
  } else {
    bodyParams.message = message;
  }

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(bodyParams),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Meta API rejected Facebook Post direct publish: ${parseMetaError(errText)}`);
  }

  const resData = await res.json();
  const idValue = resData.id || resData.post_id;
  if (!idValue) {
    throw new Error('Meta API successful status but response ID is missing.');
  }
  return idValue;
}

/**
 * Conforming direct Facebook video function for Senior Developer specifications.
 */
export async function publishFacebookVideo(
  pageAccessToken: string,
  pageId: string,
  title: string,
  description: string,
  videoUrl: string
): Promise<string> {
  return await uploadFacebookVideoDirect(
    pageAccessToken,
    pageId,
    description,
    videoUrl,
    title
  );
}

/**
 * Publishes content directly to a user's personal Facebook Profile using Meta Graph API.
 */
export async function publishFacebookProfilePost(
  userId: string,
  platformAccountId: string,
  content: string,
  mediaUrl?: string | null,
  postType?: string | null
): Promise<PublishResult> {
  try {
    // 1. Fetch User Access Token from Database
    const [account] = await db
      .select()
      .from(socialAccounts)
      .where(
        and(
          eq(socialAccounts.userId, userId),
          eq(socialAccounts.platform, 'facebook_profile'),
          eq(socialAccounts.platformAccountId, platformAccountId),
          eq(socialAccounts.isConnected, true)
        )
      );

    if (!account) {
      return { success: false, error: 'Connected Facebook Profile not found or unlinked.' };
    }

    const userAccessToken = decrypt(account.accessToken);
    const apiVersion = process.env.META_API_VERSION || 'v25.0';

    // Validate limit
    if (content.length > 50000) {
      return { success: false, error: 'Content exceeds personal profile publishing bounds.' };
    }

    const absoluteMediaUrl = mediaUrl ? getAbsoluteMediaUrl(mediaUrl) : null;

    const isVideo = absoluteMediaUrl && (
      absoluteMediaUrl.toLowerCase().match(/\.(mp4|mov|webm|m4v|avi|mkv)$/i) ||
      postType === 'video' ||
      postType === 'reel'
    );

    const isImage = absoluteMediaUrl && !isVideo;

    let endpoint = `https://graph.facebook.com/${apiVersion}/me/feed`;
    let bodyParams: Record<string, any> = {
      access_token: userAccessToken,
    };

    if (isVideo) {
      console.log(`[FB Profile Publish] Uploading video binary directly to profile 'me'`);
      try {
        const videoId = await uploadFacebookVideoDirect(
          userAccessToken,
          'me',
          content,
          mediaUrl || '',
          ''
        );
        return { success: true, platformPostId: videoId };
      } catch (err: any) {
        return { success: false, error: err.message || 'Facebook Profile video upload failed' };
      }
    } else if (isImage) {
      endpoint = `https://graph.facebook.com/${apiVersion}/me/photos`;
      bodyParams = {
        ...bodyParams,
        url: absoluteMediaUrl,
        message: content,
      };
    } else {
      bodyParams.message = content;
    }

    console.log(`[FB Profile Publish] Sending request to "${endpoint}"`);

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(bodyParams),
    });

    if (!res.ok) {
      const errText = await res.text();
      console.error('[FB Profile Publish Failure] Meta returned error:', errText);
      return { success: false, error: `Meta API profile post rejected: ${parseMetaError(errText)}` };
    }

    const resData = await res.json();
    const platformPostId = resData.id || resData.post_id;

    return { success: true, platformPostId };
  } catch (err: any) {
    console.error('[FB Profile Publish Exception]', err);
    return { success: false, error: err?.message || 'Unexpected Facebook Profile publishing failure.' };
  }
}
