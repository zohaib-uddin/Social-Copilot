import fs from 'fs';
import path from 'path';

export interface TikTokPublishResult {
  success: boolean;
  platformPostId?: string;
  error?: string;
  status?: string;
}

/**
 * Utility to resolve media source into a clean binary Buffer.
 * Supports public URL downloads or local file reads from uploads/public path.
 */
async function resolveMediaBuffer(mediaFile: string): Promise<{ buffer: Buffer; contentType: string }> {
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
        console.log(`[TikTok Resolve] Found local uploaded file on disk: ${resPath}`);
        const buffer = fs.readFileSync(resPath);
        const contentType = resPath.endsWith('.webm') ? 'video/webm' : 'video/mp4';
        return { buffer, contentType };
      }
    }
  }

  // Fallback to standard Remote public HTTP URL download
  console.log(`[TikTok Resolve] Downloading remote media asset: ${mediaFile}`);
  const downloadRes = await fetch(mediaFile);
  if (!downloadRes.ok) {
    throw new Error(`Failed to download media file from URL: ${mediaFile}`);
  }
  const contentType = downloadRes.headers.get('content-type') || 'video/mp4';
  const arrayBuffer = await downloadRes.arrayBuffer();
  return {
    buffer: Buffer.from(arrayBuffer),
    contentType,
  };
}

/**
 * Publishes a video to TikTok via chunked upload (push_by_file method)
 */
export async function publishTikTokVideo(
  accessToken: string,
  videoFile: string,
  title: string,
  description: string,
  privacyLevel: 'PUBLIC_TO_EVERYONE' | 'MUTUAL_FOLLOW_FRIENDS' | 'SELF_ONLY' = 'PUBLIC_TO_EVERYONE',
  options: {
    disableDuet?: boolean;
    disableComment?: boolean;
    disableStitch?: boolean;
    videoCoverTimestampMs?: number;
  } = {}
): Promise<TikTokPublishResult> {
  if (!accessToken) {
    return { success: false, error: 'Access token is required to publish to TikTok.' };
  }

  console.log(`[TikTok Publish] Resolving video file buffer for path/URL: ${videoFile}`);
  let videoBuffer: Buffer;
  let contentType = 'video/mp4';

  try {
    const resolved = await resolveMediaBuffer(videoFile);
    videoBuffer = resolved.buffer;
    contentType = resolved.contentType;
  } catch (err: any) {
    return { success: false, error: `Failed to resolve video media: ${err.message}` };
  }

  const videoSize = videoBuffer.length;
  
  // TikTok Content Posting API rules:
  // - Single chunk (<= 64MB): chunk_size MUST equal video_size and total_chunk_count = 1
  // - Multi-chunk (> 64MB): chunk_size between 5MB and 64MB, total_chunk_count = Math.floor(video_size / chunk_size),
  //   and the final chunk carries any remaining bytes (up to 128MB).
  const SINGLE_CHUNK_MAX = 64 * 1024 * 1024;
  const DEFAULT_CHUNK_SIZE = 10 * 1024 * 1024;
  let chunkSize: number;
  let totalChunks: number;

  if (videoSize <= SINGLE_CHUNK_MAX) {
    chunkSize = videoSize;
    totalChunks = 1;
    console.log(`[TikTok Publish] Using single-chunk upload (<=64MB): chunk_size = ${chunkSize}`);
  } else {
    chunkSize = DEFAULT_CHUNK_SIZE;
    totalChunks = Math.floor(videoSize / chunkSize);
    console.log(`[TikTok Publish] Using multi-chunk upload (>64MB): chunk_size = ${chunkSize}, total_chunks = ${totalChunks}`);
  }

  console.log(`[TikTok Publish] Video size: ${videoSize} bytes, Chunk size: ${chunkSize} bytes, Total Chunk Count: ${totalChunks}`);

  // Step 1: Initialize Video Upload
  const initUrl = 'https://open.tiktokapis.com/v2/post/publish/video/init/';
  let currentPrivacyLevel = privacyLevel;
  const initPayload = {
    post_info: {
      title: title.substring(0, 150),
      description: description.substring(0, 2200),
      privacy_level: currentPrivacyLevel,
      disable_duet: !!options.disableDuet,
      disable_comment: !!options.disableComment,
      disable_stitch: !!options.disableStitch,
      video_cover_timestamp_ms: options.videoCoverTimestampMs ?? 1000,
    },
    source_info: {
      source: 'FILE_UPLOAD',
      video_size: videoSize,
      chunk_size: chunkSize,
      total_chunk_count: totalChunks,
    },
  };

  console.log('[TikTok Publish] Initializing publication stream on TikTok API...');
  let initData: any;
  try {
    let initRes = await fetch(initUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(initPayload),
    });

    let bodyText = await initRes.text();
    let resJson: any = {};
    try {
      resJson = JSON.parse(bodyText);
    } catch (e) {}

    // Check if we hit the unaudited client warning
    const isUnauditedError = 
      (resJson?.error?.code === 'unaudited_client_can_only_post_to_private_accounts') ||
      (bodyText && bodyText.includes('unaudited_client_can_only_post_to_private_accounts'));

    // Step A: If we hit public share rejection and privacy was PUBLIC_TO_EVERYONE, let's retry with MUTUAL_FOLLOW_FRIENDS (Friends)
    if (isUnauditedError && currentPrivacyLevel === 'PUBLIC_TO_EVERYONE') {
      console.log(`[TikTok Publish] Client is unaudited and public share was rejected. Retrying automatically with 'MUTUAL_FOLLOW_FRIENDS' (Friends) privacy level...`);
      currentPrivacyLevel = 'MUTUAL_FOLLOW_FRIENDS';
      initPayload.post_info.privacy_level = 'MUTUAL_FOLLOW_FRIENDS';

      initRes = await fetch(initUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(initPayload),
      });

      bodyText = await initRes.text();
      try {
        resJson = JSON.parse(bodyText);
      } catch (e) {}
    }

    // Step B: If we still suffer from the sandbox/private account constraint, fall back to SELF_ONLY
    const isStillUnaudited = 
      (resJson?.error?.code === 'unaudited_client_can_only_post_to_private_accounts') ||
      (bodyText && bodyText.includes('unaudited_client_can_only_post_to_private_accounts'));

    if (isStillUnaudited && currentPrivacyLevel !== 'SELF_ONLY') {
      console.log(`[TikTok Publish] Friends setting still rejected or restricted on private accounts. Retrying automatically with 'SELF_ONLY' (Only Me)...`);
      currentPrivacyLevel = 'SELF_ONLY';
      initPayload.post_info.privacy_level = 'SELF_ONLY';

      initRes = await fetch(initUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(initPayload),
      });

      bodyText = await initRes.text();
      try {
        resJson = JSON.parse(bodyText);
      } catch (e) {}
    }

    if (!initRes.ok) {
      console.error('[TikTok Publish Init Error response]:', bodyText);
      const isStillUnaudited = 
        (resJson?.error?.code === 'unaudited_client_can_only_post_to_private_accounts') ||
        (bodyText && bodyText.includes('unaudited_client_can_only_post_to_private_accounts'));

      if (isStillUnaudited) {
        return {
          success: false,
          error: `TikTok App Sandbox Limitation: Your TikTok Developer application is currently unaudited (in staging/sandbox mode). Due to TikTok's API security restrictions, you can only publish videos to TikTok creator accounts that are set to 'Private Account' in their TikTok mobile app settings. To fix this: (1) Open TikTok on your mobile phone, (2) Go to Profile -> Settings and Privacy -> Privacy, (3) Toggle 'Private Account' to ON, then (4) Try publishing again!`,
        };
      }
      return { success: false, error: `Upload initialization failed (HTTP ${initRes.status}): ${bodyText}` };
    }

    if (resJson.error && resJson.error.code !== 'ok') {
      if (resJson.error.code === 'unaudited_client_can_only_post_to_private_accounts') {
        return {
          success: false,
          error: `TikTok App Sandbox Limitation: Your TikTok Developer application is currently unaudited (in staging/sandbox mode). Due to TikTok's API security restrictions, you can only publish videos to TikTok creator accounts that are set to 'Private Account' in their TikTok mobile app settings. To fix this: (1) Open TikTok on your mobile phone, (2) Go to Profile -> Settings and Privacy -> Privacy, (3) Toggle 'Private Account' to ON, then (4) Try publishing again!`,
        };
      }
      return {
        success: false,
        error: `TikTok API code rejection: ${resJson.error.message} (${resJson.error.code})`,
      };
    }

    initData = resJson.data;
  } catch (initErr: any) {
    console.error('[TikTok Publish Init exception]', initErr);
    return { success: false, error: `Init request failed: ${initErr?.message || initErr}` };
  }

  const { publish_id, upload_url } = initData || {};
  if (!publish_id || !upload_url) {
    return { success: false, error: 'TikTok API init response did not return publish_id or upload_url.' };
  }

  console.log(`[TikTok Publish] Init successful. Publish ID: ${publish_id}. Uploading chunks now...`);

  // Step 2: Upload Video File in Chunks
  for (let i = 0; i < totalChunks; i++) {
    const start = i * chunkSize;
    // Include any remainder bytes in the final chunk (TikTok requires Math.floor total_chunk_count)
    const end = i === totalChunks - 1 ? videoSize : (i + 1) * chunkSize;
    const chunkBuffer = videoBuffer.subarray(start, end);

    console.log(`[TikTok Publish] Uploading chunk ${i + 1}/${totalChunks} (bytes ${start}-${end - 1} of ${videoSize})`);

    let chunkUploadSuccess = false;
    let uploadErrorMsg = '';

    // Retry loop for each chunk
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const uploadRes = await fetch(upload_url, {
          method: 'PUT',
          headers: {
            'Content-Type': contentType,
            'Content-Range': `bytes ${start}-${end - 1}/${videoSize}`,
            'Content-Length': String(chunkBuffer.length),
          },
          body: chunkBuffer,
        });

        if (uploadRes.status === 200 || uploadRes.status === 201 || uploadRes.status === 206 || uploadRes.status === 204) {
          chunkUploadSuccess = true;
          break;
        } else {
          const text = await uploadRes.text();
          uploadErrorMsg = `HTTP ${uploadRes.status}: ${text}`;
          console.warn(`[TikTok Publish] Chunk ${i + 1} upload failed on attempt ${attempt}. Detail: ${uploadErrorMsg}`);
        }
      } catch (err: any) {
        uploadErrorMsg = err?.message || String(err);
        console.warn(`[TikTok Publish] Exception on chunk ${i + 1} upload attempt ${attempt}. Error: ${uploadErrorMsg}`);
      }

      if (attempt < 3) {
        // Simple backoff
        await new Promise((resolve) => setTimeout(resolve, attempt * 1500));
      }
    }

    if (!chunkUploadSuccess) {
      return { success: false, error: `Chunk ${i + 1}/${totalChunks} upload failed after 3 attempts. Error: ${uploadErrorMsg}` };
    }
  }

  console.log('[TikTok Publish] All video chunks uploaded successfully. Starting publish status polling...');

  // Step 3: Check Publish Status
  const statusFetchUrl = 'https://open.tiktokapis.com/v2/post/publish/status/fetch/';
  let attempts = 0;
  const maxAttempts = 60; // 60 attempts * 10 seconds = 10 minutes timeout
  let isReady = false;
  let lastStatus = 'UNKNOWN';
  let failReason = '';

  while (attempts < maxAttempts) {
    attempts++;
    console.log(`[TikTok Publish] Poll #${attempts}: Querying status for publish_id: ${publish_id}`);

    try {
      const statusRes = await fetch(statusFetchUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ publish_id }),
      });

      if (!statusRes.ok) {
        const text = await statusRes.text();
        console.warn(`[TikTok Publish Status Warning] Failed status poll #${attempts}: HTTP ${statusRes.status}. Output: ${text}`);
      } else {
        const resJson = await statusRes.json();
        if (resJson.error && resJson.error.code !== 'ok') {
          console.warn(`[TikTok Publish Status API Warning] Code ${resJson.error.code}: ${resJson.error.message}`);
        } else {
          const statusResult = resJson.data || {};
          const status = (statusResult.publish_status || '').toUpperCase();
          failReason = statusResult.fail_reason || '';
          lastStatus = status;

          console.log(`[TikTok Publish Status Output] Status is: ${status}`);

          // Personal Sandbox accounts route videos into user developer sandbox account inbox ("SEND_TO_USER_INBOX")
          // Production apps or verified users will get "PUBLISH_COMPLETE"
          if (status === 'PUBLISH_COMPLETE' || status === 'SEND_TO_USER_INBOX') {
            isReady = true;
            break;
          } else if (status === 'FAILED') {
            return {
              success: false,
              status: 'FAILED',
              error: `TikTok video processing pipeline failed: ${failReason || 'Format conversion/decoding issue or Community Guidelines block.'}`,
            };
          }
        }
      }
    } catch (pollErr: any) {
      console.warn(`[TikTok Publish Status Exception] attempt #${attempts}:`, pollErr);
    }

    // Wait 10 seconds before next fetch
    await new Promise((resolve) => setTimeout(resolve, 10000));
  }

  if (isReady) {
    console.log(`[TikTok Publish] Video upload/processing finalized successfully with status: ${lastStatus}`);
    // Sandbox uses publish_id if no specific platform video_id is provided
    return {
      success: true,
      platformPostId: publish_id,
      status: lastStatus,
    };
  } else {
    return {
      success: false,
      status: lastStatus,
      error: `TikTok processing timed out in pending state after ${maxAttempts} status checks (last state: ${lastStatus}).`,
    };
  }
}
