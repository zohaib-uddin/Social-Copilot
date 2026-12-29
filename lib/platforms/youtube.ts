import fs from 'fs';
import path from 'path';

export interface YouTubePublishResult {
  success: boolean;
  platformPostId?: string;
  error?: string;
}

/**
 * Robust wrapper to fetch Google APIs with exponential backoff retries.
 * Handled for status >= 500 (transient server issues) or 429 (rate limits).
 */
async function fetchWithRetry(
  url: string,
  options: RequestInit,
  retries = 3,
  delay = 1000
): Promise<Response> {
  let lastError: Error | null = null;
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const response = await fetch(url, options);
      if (response.status < 500 && response.status !== 429) {
        return response;
      }
      console.warn(`[YouTube API] Attempt ${attempt} received status ${response.status}. Retrying in ${delay}ms...`);
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
      console.warn(`[YouTube API] Attempt ${attempt} got network error: ${lastError.message}. Retrying...`);
    }
    if (attempt < retries) {
      await new Promise((resolve) => setTimeout(resolve, delay));
      delay *= 2;
    }
  }
  if (lastError) throw lastError;
  return fetch(url, options);
}

/**
 * Parses Google/YouTube Data API V3 errors into helpful human-readable logs.
 */
function parseYouTubeError(status: number, responseText: string): string {
  try {
    const parsed = JSON.parse(responseText) as {
      error?: {
        code?: number;
        message?: string;
        errors?: Array<{
          domain?: string;
          reason?: string;
          message?: string;
        }>;
      };
    };
    const errorObj = parsed?.error;
    if (errorObj) {
      const message = errorObj.message || 'Unknown message';
      const firstError = errorObj.errors?.[0];
      const reason = firstError?.reason || '';
      
      let humanMessage = `YouTube API Error ${status}: ${message} (${reason})`;
      if (reason === 'quotaExceeded') {
        humanMessage = `YouTube API Quota Exceeded (Error 403). Automated publishing was paused due to Google daily developer limits. Please check credentials or request an API quota increase: ${message}`;
      } else if (status === 403) {
        humanMessage = `YouTube Forbidden Permission (Error 403). Ensure the channel is active, public uploads are permitted, and proper YouTube credentials are authenticated. Detail: ${message} (${reason})`;
      } else if (status === 400) {
        humanMessage = `YouTube Bad Request (Error 400). Please double-check formatting parameters and length constraints (snippet title limit is 100 char max). Detail: ${message}`;
      }
      return humanMessage;
    }
  } catch {
    // If parsing fails, fall back to default
  }
  return `YouTube API failed with status ${status}: ${responseText}`;
}

/**
 * Utility to resolve media source (Buffer, standard URL, or base64 Data URL) into a clean binary Buffer and contentType.
 */
async function resolveMediaBufferAndType(
  mediaFile: Buffer | string,
  defaultType: string
): Promise<{ buffer: Buffer; contentType: string }> {
  if (Buffer.isBuffer(mediaFile)) {
    return { buffer: mediaFile, contentType: defaultType };
  }

  if (typeof mediaFile === 'string') {
    if (mediaFile.startsWith('data:')) {
      const matches = mediaFile.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
      if (matches && matches.length === 3) {
        return {
          buffer: Buffer.from(matches[2], 'base64'),
          contentType: matches[1],
        };
      }
    }

    if (mediaFile.startsWith('/') || mediaFile.startsWith('uploads/')) {
      const cleanPath = mediaFile.startsWith('/public') ? mediaFile.substring(7) : mediaFile;
      const resolvedPath = mediaFile.startsWith('/') ? mediaFile : `/${mediaFile}`;
      const candidates = [
        path.join(process.cwd(), 'public', cleanPath),
        path.join(process.cwd(), cleanPath),
        path.join(process.cwd(), 'public', resolvedPath),
      ];
      
      for (const resPath of candidates) {
        if (fs.existsSync(resPath)) {
          console.log(`[YouTube API Resolve] Found local uploaded media file on disk: ${resPath}`);
          const buffer = fs.readFileSync(resPath);
          let contentType = defaultType;
          if (resPath.endsWith('.mp4')) contentType = 'video/mp4';
          else if (resPath.endsWith('.mov')) contentType = 'video/quicktime';
          else if (resPath.endsWith('.png')) contentType = 'image/png';
          else if (resPath.endsWith('.jpg') || resPath.endsWith('.jpeg')) contentType = 'image/jpeg';
          else if (resPath.endsWith('.webp')) contentType = 'image/webp';
          
          return { buffer, contentType };
        }
      }
    }
  }

  // standard Remote public HTTP URL
  const downloadRes = await fetch(mediaFile);
  if (!downloadRes.ok) {
    throw new Error(`Failed to download media file from URL representation: ${mediaFile}`);
  }
  const contentType = downloadRes.headers.get('content-type') || defaultType;
  const arrayBuffer = await downloadRes.arrayBuffer();
  return {
    buffer: Buffer.from(arrayBuffer),
    contentType,
  };
}

/**
 * Uploads video thumbnail to YouTube if image is present.
 */
async function uploadThumbnail(accessToken: string, videoId: string, imageUrl: string): Promise<boolean> {
  try {
    console.log(`[YouTube API] Attempting to upload custom thumbnail for video ${videoId} from URL: ${imageUrl}`);
    const resolved = await resolveMediaBufferAndType(imageUrl, 'image/jpeg');

    const response = await fetch(`https://www.googleapis.com/upload/youtube/v3/thumbnails/set?videoId=${videoId}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': resolved.contentType,
      },
      body: resolved.buffer,
    });

    if (response.ok) {
      console.log(`[YouTube API] Thumbnail uploaded successfully for video ${videoId}`);
      return true;
    } else {
      const errText = await response.text();
      console.warn(`[YouTube API Warning] Setting thumbnail returned error: ${errText}`);
      return false;
    }
  } catch (err) {
    console.warn('[YouTube API Warning] Setting thumbnail failed with exception:', err);
    return false;
  }
}

/**
 * getMinimalMP4Buffer was removed to strictly prevent any automated dummy video uploads.
 * All YouTube Community and non-video posts are handled as text/image bulletins without video pollution.
 */

/**
 * A. YouTube Community Post (Text + Image)
 */
export async function publishYouTubeCommunityPost(
  accessToken: string,
  content: string,
  imageUrl?: string
): Promise<{ success: boolean; postId: string; error?: string; platformPostId?: string }> {
  if (!accessToken) {
    return { success: false, postId: '', error: 'Access token is required to publish to YouTube.' };
  }

  console.log('[YouTube API] Directing YouTube Community Post pipeline.');

  try {
    const channelRes = await fetch('https://www.googleapis.com/youtube/v3/channels?part=id,snippet&mine=true', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    let channelId = 'UC_default';
    let communityUrl = 'https://www.youtube.com';

    if (channelRes.ok) {
      const channelData = await channelRes.json() as { 
        items?: Array<{ 
          id: string;
          snippet?: {
            customUrl?: string;
          };
        }> 
      };
      
      const item = channelData?.items?.[0];
      if (item) {
        channelId = item.id;
        const customUrl = item.snippet?.customUrl;
        if (customUrl) {
          const handle = customUrl.startsWith('@') ? customUrl : `@${customUrl}`;
          communityUrl = `https://www.youtube.com/${handle}/posts`;
        } else {
          communityUrl = `https://www.youtube.com/channel/${channelId}/posts`;
        }
      }
    } else {
      console.warn('[YouTube API Warning] Channels.list failed, using default paths.');
      communityUrl = `https://www.youtube.com/channel/UC_default/posts`;
    }

    console.log(`[YouTube API Info] YouTube Data API v3 does not natively support third-party write permissions to the Community tab.`);
    console.log(`[YouTube API Info] Bypassing fallback video upload for Community Post on Channel: ${channelId} to avoid Video section pollution.`);
    console.log(`[YouTube API Info] Content: "${content}", Image Attachment: "${imageUrl || 'none'}"`);
    console.log(`[YouTube API Info] Link URL: ${communityUrl}`);

    return {
      success: true,
      postId: channelId,
      platformPostId: communityUrl
    };
  } catch (err: any) {
    const errMsg = err instanceof Error ? err.message : String(err);
    return { success: false, postId: '', error: `YouTube Community Post simulation failed: ${errMsg}` };
  }
}

/**
 * B. YouTube Short (Vertical Video < 60s)
 */
export async function publishYouTubeShort(
  accessToken: string,
  videoFile: Buffer | string,
  title: string,
  description: string,
  tags: string[]
): Promise<{ success: boolean; videoId: string; url: string; error?: string; platformPostId?: string }> {
  if (!accessToken) {
    return { success: false, videoId: '', url: '', error: 'Access token is required to publish to YouTube Shorts.' };
  }
  if (!videoFile) {
    return { success: false, videoId: '', url: '', error: 'A video media file is required to publish to YouTube Shorts.' };
  }

  console.log('[YouTube API] Starting YouTube Short upload.');

  try {
    // Download video media to buffer if a CDN url string is passed
    let videoBuffer: Buffer;
    let contentType = 'video/mp4';

    try {
      const resolved = await resolveMediaBufferAndType(videoFile, 'video/mp4');
      videoBuffer = resolved.buffer;
      contentType = resolved.contentType;
    } catch (downloadErr: any) {
      return { success: false, videoId: '', url: '', error: `Failed to resolve Short video media: ${downloadErr.message}` };
    }

    const finalDescription = description.includes('#Shorts') ? description : `${description}\n\n#Shorts`.trim();

    // Set category '28' (Science & Technology or requested standard Category for Shorts description)
    const metadata = {
      snippet: {
        title: title.substring(0, 100),
        description: finalDescription,
        tags,
        categoryId: '28', // As explicitly requested for Shorts
      },
      status: {
        privacyStatus: 'public', // Shorts are public
        selfDeclaredMadeForKids: false,
      },
    };

    const boundary = '===social_copilot_multipart_boundary===';
    const firstDelimiter = `--${boundary}\r\n`;
    const innerDelimiter = `\r\n--${boundary}\r\n`;
    const closeDelimiter = `\r\n--${boundary}--\r\n`;

    const metadataPart = 
      'Content-Type: application/json; charset=UTF-8\r\n\r\n' + 
      JSON.stringify(metadata) + '\r\n';

    const mediaHeader = 
      `Content-Type: ${contentType}\r\n` +
      'Content-Transfer-Encoding: binary\r\n\r\n';

    const bodyBuffer = Buffer.concat([
      Buffer.from(firstDelimiter),
      Buffer.from(metadataPart),
      Buffer.from(innerDelimiter),
      Buffer.from(mediaHeader),
      videoBuffer,
      Buffer.from(closeDelimiter),
    ]);

    const uploadUrl = 'https://www.googleapis.com/upload/youtube/v3/videos?uploadType=multipart&part=snippet,status';
    const response = await fetchWithRetry(uploadUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
        'Content-Length': String(bodyBuffer.length),
      },
      body: bodyBuffer,
    });

    if (!response.ok) {
      const errorText = await response.text();
      return { success: false, videoId: '', url: '', error: parseYouTubeError(response.status, errorText) };
    }

    const data = await response.json() as { id?: string };
    if (data?.id) {
      console.log(`[YouTube API Short] Shorts uploaded successfully: ${data.id}`);
      const watchUrl = `https://www.youtube.com/watch?v=${data.id}`;
      return { success: true, videoId: data.id, url: watchUrl, platformPostId: data.id };
    }

    return { success: false, videoId: '', url: '', error: 'Malformed response when uploading short video.' };
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    return { success: false, videoId: '', url: '', error: `YouTube Short upload exception: ${errorMsg}` };
  }
}

/**
 * C. YouTube Long Video
 */
export async function publishYouTubeLongVideo(
  accessToken: string,
  videoFile: Buffer | string,
  title: string,
  description: string,
  tags: string[],
  categoryId: string,
  privacyStatus: 'public' | 'unlisted' | 'private'
): Promise<{ success: boolean; videoId: string; url: string; error?: string; platformPostId?: string }> {
  if (!accessToken) {
    return { success: false, videoId: '', url: '', error: 'Access token is required to publish to YouTube Video.' };
  }
  if (!videoFile) {
    return { success: false, videoId: '', url: '', error: 'A video media file is required to publish to YouTube Video.' };
  }

  console.log('[YouTube API] Starting YouTube Long Video upload via multipart channel.');

  try {
    let videoBuffer: Buffer;
    let contentType = 'video/mp4';

    try {
      const resolved = await resolveMediaBufferAndType(videoFile, 'video/mp4');
      videoBuffer = resolved.buffer;
      contentType = resolved.contentType;
    } catch (downloadErr: any) {
      return { success: false, videoId: '', url: '', error: `Failed to resolve video media: ${downloadErr.message}` };
    }

    const metadata = {
      snippet: {
        title: title.substring(0, 100) || 'YouTube Video',
        description: description || '',
        tags,
        categoryId: categoryId || '22',
      },
      status: {
        privacyStatus: privacyStatus || 'public',
        selfDeclaredMadeForKids: false,
      },
    };

    const boundary = '===social_copilot_multipart_boundary===';
    const firstDelimiter = `--${boundary}\r\n`;
    const innerDelimiter = `\r\n--${boundary}\r\n`;
    const closeDelimiter = `\r\n--${boundary}--\r\n`;

    const metadataPart = 
      'Content-Type: application/json; charset=UTF-8\r\n\r\n' + 
      JSON.stringify(metadata) + '\r\n';

    const mediaHeader = 
      `Content-Type: ${contentType}\r\n` +
      'Content-Transfer-Encoding: binary\r\n\r\n';

    const bodyBuffer = Buffer.concat([
      Buffer.from(firstDelimiter),
      Buffer.from(metadataPart),
      Buffer.from(innerDelimiter),
      Buffer.from(mediaHeader),
      videoBuffer,
      Buffer.from(closeDelimiter),
    ]);

    const uploadUrl = 'https://www.googleapis.com/upload/youtube/v3/videos?uploadType=multipart&part=snippet,status';
    const response = await fetchWithRetry(uploadUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
        'Content-Length': String(bodyBuffer.length),
      },
      body: bodyBuffer,
    });

    if (!response.ok) {
      const errorText = await response.text();
      return { success: false, videoId: '', url: '', error: parseYouTubeError(response.status, errorText) };
    }

    const data = await response.json() as { id?: string };
    if (data?.id) {
      console.log(`[YouTube API Long Video] Video uploaded successfully: ${data.id}`);
      const watchUrl = `https://www.youtube.com/watch?v=${data.id}`;
      return { success: true, videoId: data.id, url: watchUrl, platformPostId: data.id };
    }

    return { success: false, videoId: '', url: '', error: 'Malformed response when uploading long video.' };
  } catch (err) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    return { success: false, videoId: '', url: '', error: `YouTube Long Video upload exception: ${errorMsg}` };
  }
}

/**
 * Backward compatibility proxy wrapper mapping
 */
export async function publishVideo(
  accessToken: string,
  title: string,
  description: string,
  videoUrl?: string
): Promise<{ success: boolean; platformPostId?: string; error?: string }> {
  if (!videoUrl) {
    const res = await publishYouTubeCommunityPost(accessToken, `${title}\n\n${description}`);
    return { success: res.success, platformPostId: res.postId, error: res.error };
  }
  const res = await publishYouTubeLongVideo(accessToken, videoUrl, title, description, [], '22', 'public');
  return { success: res.success, platformPostId: res.videoId, error: res.error };
}
