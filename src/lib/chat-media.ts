import type { ChatAttachment } from '../types/domain';

export const MAX_CHAT_FILE_BYTES = 450 * 1024;
export const MAX_CHAT_IMAGE_RAW_BYTES = 10 * 1024 * 1024;
export const MAX_VOICE_SECONDS = 60;

const ALLOWED_DOC_MIMES = new Set([
  'application/pdf',
  'application/zip',
  'application/x-zip-compressed',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'text/plain',
  'text/csv',
]);

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function isSupportedImageFile(file: File): boolean {
  return ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'].includes(file.type.toLowerCase());
}

export function isSupportedDocFile(file: File): boolean {
  return ALLOWED_DOC_MIMES.has(file.type.toLowerCase());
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

export function compressChatImage(file: File): Promise<ChatAttachment> {
  return new Promise((resolve, reject) => {
    if (!isSupportedImageFile(file)) {
      reject(new Error('Please select a JPG, PNG, or WebP image.'));
      return;
    }
    if (file.size > MAX_CHAT_IMAGE_RAW_BYTES) {
      reject(new Error('Image is too large (max 10 MB before compression).'));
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
      const approxBytes = Math.round((dataUrl.length * 3) / 4);
      resolve({
        name: file.name.slice(0, 150) || 'photo.jpg',
        type: 'image',
        mimeType: 'image/jpeg',
        sizeLabel: formatFileSize(approxBytes),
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

export async function readChatDocument(file: File): Promise<ChatAttachment> {
  if (!isSupportedDocFile(file)) {
    throw new Error('Supported files: PDF, DOC/DOCX, XLSX, PPTX, TXT, CSV, ZIP, or JPG/PNG/WebP images.');
  }
  if (file.size > MAX_CHAT_FILE_BYTES) {
    throw new Error('Document is too large (max 450 KB for chat attachments).');
  }
  const url = await blobToDataUrl(file);
  if (url.length > 680_000) {
    throw new Error('Document exceeds chat attachment size limit.');
  }
  return {
    name: file.name.slice(0, 150) || 'document',
    type: 'file',
    mimeType: file.type.toLowerCase(),
    sizeLabel: formatFileSize(file.size),
    url,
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
}

export async function checkChatImageSafety(attachment: ChatAttachment): Promise<ModerationResult> {
  const commaIdx = attachment.url.indexOf(',');
  const base64Data = commaIdx >= 0 ? attachment.url.slice(commaIdx + 1) : attachment.url;

  const response = await fetch('/api/moderate-image', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      mimeType: attachment.mimeType,
      dataBase64: base64Data,
    }),
  });

  const data = (await response.json().catch(() => null)) as
    | (ModerationResult & { error?: string })
    | null;

  if (!response.ok || !data || typeof data.allowed !== 'boolean') {
    throw new Error(
      data?.error || 'Could not verify image safety right now. Image was not sent.',
    );
  }
  return {
    allowed: data.allowed,
    category: data.category,
    reason: data.reason || '',
  };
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
