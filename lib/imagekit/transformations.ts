/**
 * Appends transformation parameters to an ImageKit URL.
 * It detects if there are already query parameters and formats correctly.
 */
function appendTransform(url: string, transform: string): string {
  if (!url) return '';
  
  // Clean up any existing ImageKit transformation query parameter to prevent conflict
  const parsedUrl = new URL(url);
  parsedUrl.searchParams.set('tr', transform);
  return parsedUrl.toString();
}

/**
 * Removes background using ImageKit AI Background Removal.
 */
export function removeBackground(url: string): string {
  return appendTransform(url, 'ai-bg-remove');
}

/**
 * Retouches image with varying intensities using ImageKit AI Retouch.
 */
export function retouch(url: string, intensity: 'low' | 'medium' | 'high' = 'medium'): string {
  return appendTransform(url, `ai-retouch:intensity-${intensity}`);
}

/**
 * Upscales the image with factors 2 or 4 using ImageKit AI Upscaling.
 */
export function upscale(url: string, factor: 2 | 4 = 2): string {
  return appendTransform(url, `ai-upscale:factor-${factor}`);
}

/**
 * Focuses on key elements and crops to target aspect ratio.
 */
export function smartCrop(url: string, aspect: '1:1' | '16:9' | '4:5' = '1:1'): string {
  const arMap = {
    '1:1': '1-1',
    '16:9': '16-9',
    '4:5': '4-5',
  };
  const arParam = arMap[aspect] || '1-1';
  return appendTransform(url, `cm-extract_focus,ar-${arParam}`);
}

/**
 * Applies a combined object of transformations of the format:
 * { type: 'original' | 'removeBg' | 'retouch' | 'upscale' | 'smartCrop', value?: any }
 */
export interface TransformationConfig {
  type: 'original' | 'removeBg' | 'retouch' | 'upscale' | 'smartCrop';
  intensity?: 'low' | 'medium' | 'high';
  factor?: 2 | 4;
  aspect?: '1:1' | '16:9' | '4:5';
}

export function applyTransformation(url: string, config: TransformationConfig): string {
  // If original URL contains query params from earlier transforms, strip standard ?tr=
  try {
    const parsed = new URL(url);
    parsed.searchParams.delete('tr');
    url = parsed.toString();
  } catch (e) {
    // ignore
  }

  switch (config.type) {
    case 'removeBg':
      return removeBackground(url);
    case 'retouch':
      return retouch(url, config.intensity || 'medium');
    case 'upscale':
      return upscale(url, config.factor || 2);
    case 'smartCrop':
      return smartCrop(url, config.aspect || '1:1');
    case 'original':
    default:
      return url;
  }
}
