import type { ChatAttachment } from '../types/domain';

export const MAX_CHAT_FILE_BYTES = 10 * 1024 * 1024;
export const INLINE_ATTACHMENT_MAX_BYTES = 450 * 1024;
export const FILE_CHUNK_RAW_BYTES = 512 * 1024;
export const MAX_CHAT_IMAGE_RAW_BYTES = 10 * 1024 * 1024;
export const MAX_VOICE_SECONDS = 60;

const ALLOWED_DOC_MIMES = new Set([
  'application/pdf',
  'application/zip',
  'application/x-zip-compressed',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'text/plain',
  'text/csv',
]);

const EXT_TO_DOC_MIME: Record<string, string> = {
  pdf: 'application/pdf',
  zip: 'application/zip',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  ppt: 'application/vnd.ms-powerpoint',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  txt: 'text/plain',
  csv: 'text/csv',
};

export function resolveDocMimeType(file: File): string {
  const raw = (file.type || '').toLowerCase();
  if (ALLOWED_DOC_MIMES.has(raw)) return raw;
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  return EXT_TO_DOC_MIME[ext] || '';
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function isSupportedImageFile(file: File): boolean {
  const t = (file.type || '').toLowerCase();
  if (['image/jpeg', 'image/jpg', 'image/png', 'image/webp'].includes(t)) return true;
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  return ['jpg', 'jpeg', 'png', 'webp'].includes(ext);
}

export function resolveImageMimeType(file: File): string {
  const t = (file.type || '').toLowerCase();
  if (t === 'image/jpg') return 'image/jpeg';
  if (['image/jpeg', 'image/png', 'image/webp'].includes(t)) return t;
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  if (ext === 'png') return 'image/png';
  if (ext === 'webp') return 'image/webp';
  return 'image/jpeg';
}

export function isSupportedDocFile(file: File): boolean {
  return Boolean(resolveDocMimeType(file));
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read file data.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read file.'));
    reader.readAsDataURL(blob);
  });
}

function uint8ToBase64(bytes: Uint8Array): string {
  let binary = '';
  const step = 0x8000;
  for (let i = 0; i < bytes.length; i += step) {
    const slice = bytes.subarray(i, i + step);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

function base64ToUint8(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function sliceFileIntoBase64Chunks(file: File): Promise<string[]> {
  if (file.size === 0) {
    throw new Error('This file is empty.');
  }
  if (file.size > MAX_CHAT_FILE_BYTES) {
    throw new Error('File is too large (max 10 MB).');
  }
  const chunks: string[] = [];
  for (let offset = 0; offset < file.size; offset += FILE_CHUNK_RAW_BYTES) {
    const slice = file.slice(offset, offset + FILE_CHUNK_RAW_BYTES);
    const buffer = await slice.arrayBuffer();
    chunks.push(uint8ToBase64(new Uint8Array(buffer)));
  }
  return chunks;
}

export function reassembleBase64ChunksToBlob(chunks: string[], mimeType: string): Blob {
  const parts = chunks.map((b64) => {
    const arr = base64ToUint8(b64);
    return arr.buffer.slice(arr.byteOffset, arr.byteOffset + arr.byteLength) as ArrayBuffer;
  });
  return new Blob(parts, { type: mimeType || 'application/octet-stream' });
}

export function compressChatImage(file: File): Promise<ChatAttachment> {
  return new Promise((resolve, reject) => {
    if (!isSupportedImageFile(file)) {
      reject(new Error('Please select a JPG, PNG, or WebP image.'));
      return;
    }
    if (file.size > MAX_CHAT_IMAGE_RAW_BYTES) {
      reject(new Error('Image is too large (max 10 MB).'));
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const maxDim = 960;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        const scale = Math.min(maxDim / width, maxDim / height);
        width = Math.max(1, Math.round(width * scale));
        height = Math.max(1, Math.round(height * scale));
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Could not process image.'));
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);

      let quality = 0.78;
      let dataUrl = canvas.toDataURL('image/jpeg', quality);
      while (dataUrl.length > 520_000 && quality > 0.35) {
        quality -= 0.12;
        dataUrl = canvas.toDataURL('image/jpeg', quality);
      }
      if (dataUrl.length > 680_000) {
        reject(new Error('Image could not be compressed enough to send. Try a smaller photo.'));
        return;
      }
      resolve({
        name: file.name.slice(0, 150) || 'photo.jpg',
        type: 'image',
        mimeType: resolveImageMimeType(file),
        sizeLabel: formatFileSize(file.size),
        sizeBytes: file.size,
        url: dataUrl,
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not load that image.'));
    };
    img.src = objectUrl;
  });
}

export async function readChatDocument(file: File): Promise<{ attachment: ChatAttachment; needsChunkUpload: boolean }> {
  const mime = resolveDocMimeType(file);
  if (!mime) {
    throw new Error('Supported files: PDF, DOC/DOCX, XLS/XLSX, PPT/PPTX, TXT, CSV, ZIP, or JPG/PNG/WebP images (max 10 MB).');
  }
  if (file.size <= 0) {
    throw new Error('This file appears to be empty.');
  }
  if (file.size > MAX_CHAT_FILE_BYTES) {
    throw new Error('File is too large (max 10 MB).');
  }
  if (file.size <= INLINE_ATTACHMENT_MAX_BYTES) {
    const url = await blobToDataUrl(file);
    if (url.length <= 680_000) {
      return {
        needsChunkUpload: false,
        attachment: {
          name: file.name.slice(0, 150) || 'document',
          type: 'file',
          mimeType: mime,
          sizeLabel: formatFileSize(file.size),
          sizeBytes: file.size,
          url,
        },
      };
    }
  }
  const chunkCount = Math.ceil(file.size / FILE_CHUNK_RAW_BYTES);
  return {
    needsChunkUpload: true,
    attachment: {
      name: file.name.slice(0, 150) || 'document',
      type: 'file',
      mimeType: mime,
      sizeLabel: formatFileSize(file.size),
      sizeBytes: file.size,
      chunkCount,
      url: '',
    },
  };
}

export interface ModerationResult {
  allowed: boolean;
  category:
    | 'safe'
    | 'nudity_or_explicit'
    | 'personal_sensitive_info'
    | 'violence_or_harm'
    | 'harassment_or_hate';
  reason: string;
  scanned: boolean;
}

export async function checkChatImageSafety(attachment: ChatAttachment): Promise<ModerationResult> {
  // Always allow locally validated images if the optional backend moderation endpoint isn't running (e.g. static Netlify hosting)
  const fallbackAllow: ModerationResult = {
    allowed: true,
    category: 'safe',
    reason: '',
    scanned: false,
  };

  if (!attachment.url.startsWith('data:image/')) {
    return fallbackAllow;
  }

  try {
    const commaIdx = attachment.url.indexOf(',');
    const base64Data = commaIdx >= 0 ? attachment.url.slice(commaIdx + 1) : attachment.url;

    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 8000);
    let response: Response;
    try {
      response = await fetch('/api/moderate-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mimeType: attachment.mimeType,
          dataBase64: base64Data,
        }),
        signal: controller.signal,
      });
    } finally {
      window.clearTimeout(timer);
    }

    const contentType = response.headers.get('content-type') || '';
    if (!response.ok || !contentType.includes('application/json')) {
      return fallbackAllow;
    }

    const data = (await response.json().catch(() => null)) as
      | (Omit<ModerationResult, 'scanned'> & { error?: string })
      | null;

    if (!data || typeof data.allowed !== 'boolean') {
      return fallbackAllow;
    }

    return {
      allowed: data.allowed,
      category: data.category,
      reason: data.reason || '',
      scanned: true,
    };
  } catch {
    return fallbackAllow;
  }
}

export function pickSupportedAudioMime(): string {
  if (typeof MediaRecorder === 'undefined') return '';
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
    'audio/ogg',
  ];
  for (const mime of candidates) {
    if (MediaRecorder.isTypeSupported(mime)) return mime;
  }
  return '';
}

export function formatDuration(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem < 10 ? '0' : ''}${rem}`;
}
