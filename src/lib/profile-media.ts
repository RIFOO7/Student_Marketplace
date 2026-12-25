import { PHOTO_DATA_URL_MAX_LENGTH } from './constants';

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
const MAX_RAW_BYTES = 8 * 1024 * 1024; // 8 MB

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not read image file. Please try a different photo.'));
    };
    img.src = objectUrl;
  });
}

/**
 * Center-crops and compresses an uploaded image to a compact square JPEG data URL
 * so profile avatars render cleanly and fit safely within Firestore size limits.
 */
export async function compressAvatarFile(file: File): Promise<string> {
  if (!ALLOWED_TYPES.has(file.type)) {
    throw new Error('Please upload a JPG, PNG, or WebP image.');
  }
  if (file.size > MAX_RAW_BYTES) {
    throw new Error('Image is too large. Please choose a photo under 8 MB.');
  }

  const img = await loadImageFromFile(file);
  const side = Math.min(img.naturalWidth || img.width, img.naturalHeight || img.height);
  const sx = Math.max(0, Math.floor(((img.naturalWidth || img.width) - side) / 2));
  const sy = Math.max(0, Math.floor(((img.naturalHeight || img.height) - side) / 2));

  const sizes = [160, 128, 96];
  const qualities = [0.8, 0.68, 0.56, 0.45];

  for (const dim of sizes) {
    const canvas = document.createElement('canvas');
    canvas.width = dim;
    canvas.height = dim;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Your browser does not support image resizing.');
    }
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, dim, dim);
    ctx.drawImage(img, sx, sy, side, side, 0, 0, dim, dim);

    for (const quality of qualities) {
      const dataUrl = canvas.toDataURL('image/jpeg', quality);
      if (dataUrl.length <= PHOTO_DATA_URL_MAX_LENGTH) {
        return dataUrl;
      }
    }
  }

  throw new Error('Could not compress this image small enough. Please pick a simpler photo.');
}

export const TASK_IMAGE_MAX_LENGTH = 64000;

/**
 * Resizes an uploaded task or proof image while preserving aspect ratio
 * so previews remain legible and stay safely within Firestore limits.
 */
export async function compressTaskImageFile(file: File): Promise<{ dataUrl: string; sizeLabel: string }> {
  if (!ALLOWED_TYPES.has(file.type)) {
    throw new Error('Please upload a JPG, PNG, or WebP image.');
  }
  if (file.size > MAX_RAW_BYTES) {
    throw new Error('Image is too large. Please choose a photo under 8 MB.');
  }

  const img = await loadImageFromFile(file);
  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;
  const maxDims = [640, 520, 420, 320];
  const qualities = [0.76, 0.64, 0.52, 0.42];

  for (const maxDim of maxDims) {
    const scale = Math.min(1, maxDim / Math.max(srcW, srcH));
    const width = Math.max(1, Math.round(srcW * scale));
    const height = Math.max(1, Math.round(srcH * scale));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Your browser does not support image resizing.');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    for (const quality of qualities) {
      const dataUrl = canvas.toDataURL('image/jpeg', quality);
      if (dataUrl.length <= TASK_IMAGE_MAX_LENGTH) {
        const kb = Math.max(1, Math.round((dataUrl.length * 0.75) / 1024));
        return { dataUrl, sizeLabel: `${kb} KB` };
      }
    }
  }

  throw new Error('Could not compress this image small enough. Please choose a simpler photo.');
}
