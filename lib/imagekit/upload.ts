import { getImageKitClient } from './client';

export type ImageKitUploadResult = {
  url: string;
  fileId: string;
  thumbnailUrl: string;
  name: string;
};

/**
 * Uploads a Web API File object to ImageKit using the system private/public key.
 * Converts the file to an ArrayBuffer -> Buffer for compliant SDK delivery.
 */
export async function uploadFile(file: File, userId: string): Promise<ImageKitUploadResult> {
  const imagekit = getImageKitClient();

  // Convert File to Buffer
  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  let folder = `/social_copilot/${userId}`;
  let response;

  try {
    response = await imagekit.upload({
      file: buffer,
      fileName: file.name || `media_${Date.now()}`,
      folder: folder,
      useUniqueFileName: true,
      isPrivateFile: false,
    });

    // Verification step
    const verifyRes = await fetch(response.url, { method: 'HEAD' }).catch(() => null);
    if (verifyRes && verifyRes.status === 403) {
      console.warn(`[ImageKit Helper Verification] URL ${response.url} returned 403. Retrying root folder '/'...`);
      response = await imagekit.upload({
        file: buffer,
        fileName: file.name || `media_${Date.now()}`,
        folder: '/',
        useUniqueFileName: true,
        isPrivateFile: false,
      });
    }
  } catch (err) {
    console.warn(`[ImageKit Helper Upload Error] Folder ${folder} failed. Falling back to root '/'`, err);
    response = await imagekit.upload({
      file: buffer,
      fileName: file.name || `media_${Date.now()}`,
      folder: '/',
      useUniqueFileName: true,
      isPrivateFile: false,
    });
  }

  return {
    url: response.url,
    fileId: response.fileId,
    thumbnailUrl: response.thumbnailUrl || `${response.url}?tr=w-300`,
    name: response.name,
  };
}
