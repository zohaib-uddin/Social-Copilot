import { v2 as cloudinary } from 'cloudinary';

let isConfigured = false;

function configureCloudinary() {
  if (!isConfigured) {
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;

    if (!cloudName || !apiKey || !apiSecret) {
      console.warn('[Cloudinary Setup Warning] Missing CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, or CLOUDINARY_API_SECRET. Cloudinary fallback operations will fail.');
      throw new Error('Cloudinary environment credentials are empty/not configured.');
    }

    cloudinary.config({
      cloud_name: cloudName,
      api_key: apiKey,
      api_secret: apiSecret,
      secure: true
    });
    isConfigured = true;
  }
}

/**
 * Uploads video to Cloudinary to procure a public CDN URL for APIs (like Instagram Reels) which enforce a public URL.
 * Supports passing either a local absolute file path or a raw video Buffer.
 */
export async function uploadVideo(
  filePathOrBuffer: string | Buffer
): Promise<{ url: string; publicId: string; duration?: number; format?: string }> {
  configureCloudinary();

  return new Promise((resolve, reject) => {
    const options = {
      resource_type: 'video' as const,
      folder: 'social_copilot/reels'
    };

    if (typeof filePathOrBuffer === 'string') {
      cloudinary.uploader.upload(filePathOrBuffer, options, (error, result) => {
        if (error) {
          console.error('[Cloudinary File Upload Error]', error);
          reject(new Error(error.message || 'Cloudinary upload command failed.'));
        } else if (result) {
          console.log('[Cloudinary File Upload Success] URL:', result.secure_url, 'Public ID:', result.public_id);
          resolve({
            url: result.secure_url,
            publicId: result.public_id,
            duration: result.duration,
            format: result.format
          });
        } else {
          reject(new Error('Empty result envelope returned from Cloudinary.'));
        }
      });
    } else {
      const stream = cloudinary.uploader.upload_stream(options, (error, result) => {
        if (error) {
          console.error('[Cloudinary Stream Upload Error]', error);
          reject(new Error(error.message || 'Cloudinary upload stream command failed.'));
        } else if (result) {
          console.log('[Cloudinary Stream Upload Success] URL:', result.secure_url, 'Public ID:', result.public_id);
          resolve({
            url: result.secure_url,
            publicId: result.public_id,
            duration: result.duration,
            format: result.format
          });
        } else {
          reject(new Error('Empty result envelope returned from Cloudinary.'));
        }
      });
      stream.end(filePathOrBuffer);
    }
  });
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
