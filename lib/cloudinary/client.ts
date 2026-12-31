import { v2 as cloudinary } from 'cloudinary';

let isConfigured = false;

export function isCloudinaryConfigured(): boolean {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME?.trim() &&
    process.env.CLOUDINARY_API_KEY?.trim() &&
    process.env.CLOUDINARY_API_SECRET?.trim()
  );
}

function configureCloudinary() {
  if (!isConfigured) {
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
    const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
    const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

    if (!cloudName || !apiKey || !apiSecret) {
      console.warn('[Cloudinary Setup Warning] Missing CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, or CLOUDINARY_API_SECRET.');
      throw new Error('Cloudinary environment credentials are empty/not configured.');
    }

    cloudinary.config({
      cloud_name: cloudName,
      api_key: apiKey,
      api_secret: apiSecret,
      secure: true,
    });
    isConfigured = true;
  }
}

export interface CloudinaryUploadResult {
  url: string;
  publicId: string;
  duration?: number;
  format?: string;
  resourceType?: string;
}

/**
 * Uploads either an image or a video to Cloudinary and returns a permanent HTTPS URL.
 * Automatically uses chunked upload_large for local video files to handle larger clips reliably.
 */
export async function uploadMedia(
  filePathOrBuffer: string | Buffer,
  resourceType: 'image' | 'video' | 'auto' = 'auto',
  folder?: string
): Promise<CloudinaryUploadResult> {
  configureCloudinary();

  const targetFolder = folder || (resourceType === 'video' ? 'social_copilot/videos' : 'social_copilot/images');
  const options: Record<string, any> = {
    resource_type: resourceType,
    folder: targetFolder,
  };

  return new Promise((resolve, reject) => {
    const handleResult = (error: any, result: any) => {
      if (error) {
        console.error('[Cloudinary Upload Error]', error);
        reject(new Error(error.message || 'Cloudinary upload command failed.'));
      } else if (result?.secure_url) {
        console.log('[Cloudinary Upload Success] URL:', result.secure_url, 'Public ID:', result.public_id);
        resolve({
          url: result.secure_url,
          publicId: result.public_id,
          duration: result.duration,
          format: result.format,
          resourceType: result.resource_type,
        });
      } else {
        reject(new Error('Empty result envelope returned from Cloudinary.'));
      }
    };

    if (typeof filePathOrBuffer === 'string') {
      if (resourceType === 'video') {
        cloudinary.uploader.upload_large(
          filePathOrBuffer,
          { ...options, chunk_size: 6_000_000 },
          handleResult
        );
      } else {
        cloudinary.uploader.upload(filePathOrBuffer, options, handleResult);
      }
    } else {
      const stream = cloudinary.uploader.upload_stream(options, handleResult);
      stream.end(filePathOrBuffer);
    }
  });
}

/**
 * Uploads video to Cloudinary to procure a public CDN URL for APIs (like Instagram Reels, YouTube, TikTok).
 * Supports passing either a local absolute file path or a raw video Buffer.
 */
export async function uploadVideo(
  filePathOrBuffer: string | Buffer
): Promise<CloudinaryUploadResult> {
  return uploadMedia(filePathOrBuffer, 'video', 'social_copilot/reels');
}

/**
 * Deletes a video from Cloudinary by its public ID.
 */
export async function deleteVideo(publicId: string): Promise<boolean> {
  configureCloudinary();
  console.log(`[Cloudinary Cleanup] Attempting to remove asset: ${publicId}`);

  return new Promise((resolve) => {
    cloudinary.uploader.destroy(publicId, { resource_type: 'video' }, (error, result) => {
      if (error) {
        console.warn(`[Cloudinary Cleanup Warning] Failed to delete video ${publicId}:`, error);
        resolve(false);
      } else {
        console.log(`[Cloudinary Cleanup Success] Deleted video ${publicId}:`, result);
        resolve(true);
      }
    });
  });
}

// Retain compatibility alias for previously authored code if any references exist
export async function uploadVideoToCloudinary(filePathOrBuffer: string | Buffer): Promise<string> {
  const result = await uploadVideo(filePathOrBuffer);
  return result.url;
}
