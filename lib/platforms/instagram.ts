import { db } from '../db';
import { socialAccounts } from '../db/schema';
import { eq, and } from 'drizzle-orm';
import { decrypt } from '../oauth/crypto';
import { getAppUrl } from '../oauth/config';
import path from 'path';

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
 * Publishes content directly to a connected Instagram Business account using Meta Graph API.
 * Uses the official 3-step async publishing pipeline:
 * 1. Create Media Container -> 2. Check Processing Status -> 3. Publish Media Container
 */
export async function publishInstagramPost(
  userId: string,
  platformAccountId: string,
  content: string,
  mediaUrl?: string | null,
  postType?: string | null
): Promise<PublishResult> {
  let cloudinaryPublicId: string | null = null;
  try {
    // 1. Fetch Instagram Account Credentials from Database
    const [account] = await db
      .select()
      .from(socialAccounts)
      .where(
        and(
          eq(socialAccounts.userId, userId),
          eq(socialAccounts.platform, 'instagram'),
          eq(socialAccounts.platformAccountId, platformAccountId),
          eq(socialAccounts.isConnected, true)
        )
      );

    if (!account) {
      return { success: false, error: 'Connected Instagram account not found or unlinked.' };
    }

    // Instagram uses the connected Facebook Page access token for authentication
    const pageAccessToken = decrypt(account.accessToken);
    const igUserId = account.platformAccountId;
    const apiVersion = process.env.META_API_VERSION || 'v27.0';

    // 2. Validate Platform Guard Limits
    if (!mediaUrl) {
      return { success: false, error: 'Instagram requires a media file (Image/Video) to publish any content.' };
    }

    if (content.length > 2200) {
      return { success: false, error: 'Instagram captions are capped at 2,200 characters.' };
    }

    let absoluteMediaUrl = getAbsoluteMediaUrl(mediaUrl);
    const normalizedTypeCheck = (postType || '').toLowerCase();
    const isVideo =
      /\.(mp4|mov|webm|m4v|avi|mkv)(?:\?|$)/i.test(absoluteMediaUrl) ||
      absoluteMediaUrl.includes('/video/upload/') ||
      normalizedTypeCheck === 'video' ||
      normalizedTypeCheck === 'reel' ||
      normalizedTypeCheck === 'short' ||
      normalizedTypeCheck === 'video_post';

    if (isVideo && mediaUrl && (mediaUrl.startsWith('/') || mediaUrl.startsWith('public') || !mediaUrl.startsWith('http'))) {
      console.log(`[Instagram Video Publish] Staged local video detected: ${mediaUrl}. Uploading to Cloudinary first...`);
      try {
        const { uploadVideo } = await import('../cloudinary/client');
        let fullLocalPath = mediaUrl;
        if (mediaUrl.startsWith('/')) {
          fullLocalPath = path.join(process.cwd(), 'public', mediaUrl);
        } else if (mediaUrl.startsWith('public/')) {
          fullLocalPath = path.join(process.cwd(), mediaUrl);
        } else {
          fullLocalPath = path.join(process.cwd(), 'public', 'uploads', mediaUrl);
        }
        
        const cloudRes = await uploadVideo(fullLocalPath);
        console.log(`[Instagram Video Publish] Uploaded successfully to Cloudinary: ${cloudRes.url}`);
        absoluteMediaUrl = cloudRes.url;
        cloudinaryPublicId = cloudRes.publicId;
      } catch (cloudErr: any) {
        console.error('[Instagram Video Publish] Cloudinary routing error occurred:', cloudErr);
        return { success: false, error: `Cloudinary upload failed for Instagram: ${cloudErr.message || cloudErr}` };
      }
    }

    const isImage = !isVideo;

    // Define correct parameters based on Post Type (Feed post, Reel, Story)
    const normalizedPostType = (postType || '').toLowerCase();
    
    let containerPayload: Record<string, any> = {
      access_token: pageAccessToken,
      caption: content,
    };

    if (normalizedPostType === 'story') {
      containerPayload = {
        access_token: pageAccessToken,
        media_type: 'STORIES',
      };
      if (isImage) {
        containerPayload.image_url = absoluteMediaUrl;
      } else {
        containerPayload.video_url = absoluteMediaUrl;
      }
    } else if (normalizedPostType === 'reel' || (isVideo && normalizedPostType !== 'story')) {
      // Reels and video feed posts
      containerPayload = {
        access_token: pageAccessToken,
        media_type: 'REELS',
        video_url: absoluteMediaUrl,
        caption: content,
        share_to_feed: true,
      };
    } else {
      // Standard image feed post
      containerPayload = {
        access_token: pageAccessToken,
        image_url: absoluteMediaUrl,
        caption: content,
      };
    }

    console.log(`[IG Container Creation] Posting payload to /${igUserId}/media :`, containerPayload);

    // Step A. Create Media Container
    const containerRes = await fetch(`https://graph.facebook.com/${apiVersion}/${igUserId}/media`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(containerPayload),
    });

    if (!containerRes.ok) {
      const errText = await containerRes.text();
      console.error('[IG Container Fail] Response:', errText);
      return { success: false, error: `Instagram Media creation failed: ${parseMetaError(errText)}` };
    }

    const { id: containerId } = await containerRes.json();
    console.log(`[IG Container Success] Spawned container: ${containerId}`);

    // Step B. For Reels/Videos/Stories, poll status container to see if conversion is finished
    if (isVideo || normalizedPostType === 'story') {
      console.log(`[IG Status Checker] Starting status checks on container: ${containerId}`);
      let attempts = 0;
      let isReady = false;
      let lastErrorMessage = '';
      
      while (attempts < 45) { // Poll up to 360 seconds (6 minutes)
        await new Promise((resolve) => setTimeout(resolve, 8000)); // wait 8 seconds
        attempts++;
 
        try {
          const statusRes = await fetch(`https://graph.facebook.com/${apiVersion}/${containerId}?fields=status_code&access_token=${pageAccessToken}`);
          
          if (!statusRes.ok) {
            console.warn(`[IG Status Warning] Failed to poll status (HTTP ${statusRes.status})`);
            continue;
          }
 
          const statusData = await statusRes.json();
          const statusCode = (statusData.status_code || '').toUpperCase();
 
          console.log(`[IG Status Poll #${attempts}] status_code: ${statusCode}`);
 
          if (statusCode === 'FINISHED' || statusCode === 'READY') {
            isReady = true;
            break;
          } else if (statusCode === 'ERROR' || statusCode === 'FAILED') {
            return {
              success: false,
              error: `Meta processing pipeline failed: Codec mismatch, format validation failed, or duration issue.`,
            };
          }
        } catch (pollErr: any) {
          console.warn('[IG Poll Exception]', pollErr);
        }
      }
 
      if (!isReady) {
        return { success: false, error: `Instagram video compilation timed out (exceeded container processing limit). Last error: ${lastErrorMessage || 'None'}` };
      }
    } else {
      // Small buffer for static images to guarantee sync
      await new Promise((resolve) => setTimeout(resolve, 3000));
    }

    // Step C. Publish Media Container
    console.log(`[IG Publish] Triggering media_publish for container ${containerId}`);
    
    const publishRes = await fetch(`https://graph.facebook.com/${apiVersion}/${igUserId}/media_publish`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        access_token: pageAccessToken,
        creation_id: containerId,
      }),
    });

    if (!publishRes.ok) {
      const errText = await publishRes.text();
      console.error('[IG Publish Fail] Response:', errText);
      return { success: false, error: `Instagram Media final publish failed: ${parseMetaError(errText)}` };
    }

    const publishData = await publishRes.json();
    const platformPostId = publishData.id;

    console.log('[IG Publish Success] Published successfully, ID:', platformPostId);
    return { success: true, platformPostId };
  } catch (err: any) {
    console.error('[IG Publish Exception]', err);
    return { success: false, error: err?.message || 'Unexpected Instagram publishing failure.' };
  } finally {
    if (cloudinaryPublicId) {
      try {
        const { deleteVideo } = await import('../cloudinary/client');
        await deleteVideo(cloudinaryPublicId);
      } catch (cleanupErr) {
        console.error('[Instagram Video Publish Cleanup Fail]', cleanupErr);
      }
    }
  }
}

/**
 * Conforming direct Instagram post function for Senior Developer specifications.
 */
export async function publishInstagramPostDirect(
  instagramAccessToken: string,
  instagramId: string,
  caption: string,
  imageUrl: string
): Promise<string> {
  const apiVersion = process.env.META_API_VERSION || 'v27.0';
  const absoluteMediaUrl = getAbsoluteMediaUrl(imageUrl);

  // Step 1: Create Media Container
  const containerRes = await fetch(`https://graph.facebook.com/${apiVersion}/${instagramId}/media`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      access_token: instagramAccessToken,
      image_url: absoluteMediaUrl,
      caption,
    }),
  });

  if (!containerRes.ok) {
    const errText = await containerRes.text();
    throw new Error(`Instagram direct container creation failed: ${parseMetaError(errText)}`);
  }

  const { id: containerId } = await containerRes.json();

  // Buffer wait for short processing
  await new Promise((resolve) => setTimeout(resolve, 3000));

  // Step 2: Publish Media Container
  const publishRes = await fetch(`https://graph.facebook.com/${apiVersion}/${instagramId}/media_publish`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      access_token: instagramAccessToken,
      creation_id: containerId,
    }),
  });

  if (!publishRes.ok) {
    const errText = await publishRes.text();
    throw new Error(`Instagram direct media publish failed: ${parseMetaError(errText)}`);
  }

  const { id: mediaId } = await publishRes.json();
  if (!mediaId) {
    throw new Error('Instagram publish succeeded but output ID is missing.');
  }
  return mediaId;
}

/**
 * Conforming direct Instagram Reel function for Senior Developer specifications.
 */
export async function publishInstagramReel(
  instagramAccessToken: string,
  instagramId: string,
  caption: string,
  videoUrl: string
): Promise<string> {
  const apiVersion = process.env.META_API_VERSION || 'v27.0';
  let absoluteMediaUrl = getAbsoluteMediaUrl(videoUrl);
  let cloudinaryPublicId: string | null = null;

  try {
    if (videoUrl && (videoUrl.startsWith('/') || videoUrl.startsWith('public') || !videoUrl.startsWith('http'))) {
      console.log(`[Instagram Direct Reel] Staged local video detected: ${videoUrl}. Uploading to Cloudinary first...`);
      try {
        const { uploadVideo } = await import('../cloudinary/client');
        let fullLocalPath = videoUrl;
        if (videoUrl.startsWith('/')) {
          fullLocalPath = path.join(process.cwd(), 'public', videoUrl);
        } else if (videoUrl.startsWith('public/')) {
          fullLocalPath = path.join(process.cwd(), videoUrl);
        } else {
          fullLocalPath = path.join(process.cwd(), 'public', 'uploads', videoUrl);
        }
        const cloudRes = await uploadVideo(fullLocalPath);
        absoluteMediaUrl = cloudRes.url;
        cloudinaryPublicId = cloudRes.publicId;
      } catch (cloudErr: any) {
        console.error('[Instagram Direct Reel] Cloudinary upload during direct reel publish failed:', cloudErr);
        throw new Error(`Cloudinary upload failed: ${cloudErr.message || cloudErr}`);
      }
    }

    // Step 1: Create Reel Container
    const containerRes = await fetch(`https://graph.facebook.com/${apiVersion}/${instagramId}/media`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        access_token: instagramAccessToken,
        media_type: 'REELS',
        video_url: absoluteMediaUrl,
        caption,
        share_to_feed: true,
      }),
    });

    if (!containerRes.ok) {
      const errText = await containerRes.text();
      throw new Error(`Instagram direct reel container creation failed: ${parseMetaError(errText)}`);
    }

    const { id: containerId } = await containerRes.json();

    // Step 2: Check container status every 8 seconds until FINISHED (up to 6 minutes)
    let attempts = 0;
    let isReady = false;
    let lastErrorMessage = '';

    while (attempts < 45) {
      await new Promise((resolve) => setTimeout(resolve, 8000));
      attempts++;

      try {
        const statusRes = await fetch(`https://graph.facebook.com/${apiVersion}/${containerId}?fields=status_code&access_token=${instagramAccessToken}`);
        if (!statusRes.ok) {
          console.warn(`[IG Direct Reel Poll Warning] Failed to poll status (HTTP ${statusRes.status})`);
          continue;
        }

        const statusData = await statusRes.json();
        const statusCode = (statusData.status_code || '').toUpperCase();

        console.log(`[IG Direct Reel Status Poll #${attempts}] status_code: ${statusCode}`);

        if (statusCode === 'FINISHED' || statusCode === 'READY') {
          isReady = true;
          break;
        } else if (statusCode === 'ERROR' || statusCode === 'FAILED') {
          throw new Error(`Instagram Reel decoding failed: Codec mismatch, format validation failed, or duration issue.`);
        }
      } catch (pollErr: any) {
        console.warn('[IG Direct Reel Poll Exception]', pollErr);
        if (pollErr.message && pollErr.message.includes('Instagram Reel decoding failed')) {
          throw pollErr;
        }
      }
    }

    if (!isReady) {
      throw new Error(`Instagram Reel container processing timed out. Last error: ${lastErrorMessage || 'None'}`);
    }

    // Step 3: Publish Media Container
    const publishRes = await fetch(`https://graph.facebook.com/${apiVersion}/${instagramId}/media_publish`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        access_token: instagramAccessToken,
        creation_id: containerId,
      }),
    });

    if (!publishRes.ok) {
      const errText = await publishRes.text();
      throw new Error(`Instagram direct reel media publish failed: ${parseMetaError(errText)}`);
    }

    const { id: mediaId } = await publishRes.json();
    if (!mediaId) {
      throw new Error('Instagram Reel publish succeeded but output ID is missing.');
    }
    return mediaId;
  } finally {
    if (cloudinaryPublicId) {
      try {
        const { deleteVideo } = await import('../cloudinary/client');
        await deleteVideo(cloudinaryPublicId);
      } catch (cleanupErr) {
        console.error('[Instagram Direct Reel Cleanup Fail]', cleanupErr);
      }
    }
  }
}
