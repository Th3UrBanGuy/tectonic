import { parseDataImageUrl, type ExtractedMedia } from './dataUrlMedia.js';

/**
 * Pure core of POST /api/admin/upload, kept dependency-injected so the
 * validation + cloud/fallback decision is unit-testable without a DB or
 * the real Urban Cloud. The route wires in the actual cloud uploader,
 * media-store persistence, and PIN lookup.
 */

export const UPLOAD_MAX_BYTES = 8 * 1024 * 1024;

export const UPLOAD_ALLOWED_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/avif': 'avif',
  'image/svg+xml': 'svg',
};

export type UploadValidation =
  | { ok: true; media: ExtractedMedia; bytes: number; ext: string }
  | { ok: false; status: number; error: string };

export function validateUploadDataUrl(dataUrl: unknown): UploadValidation {
  const media = parseDataImageUrl(dataUrl);
  if (!media) {
    return { ok: false, status: 400, error: 'Expected a base64 image data URL.' };
  }
  const ext = UPLOAD_ALLOWED_TYPES[media.contentType];
  if (!ext) {
    return { ok: false, status: 400, error: `Unsupported image type: ${media.contentType}` };
  }
  const bytes = Math.floor((media.base64.length * 3) / 4);
  if (bytes > UPLOAD_MAX_BYTES) {
    return {
      ok: false,
      status: 413,
      error: `Image too large (max ${Math.round(UPLOAD_MAX_BYTES / (1024 * 1024))}MB).`,
    };
  }
  if (bytes === 0) {
    return { ok: false, status: 400, error: 'Empty image.' };
  }
  return { ok: true, media, bytes, ext };
}

export interface UploadDeps {
  /** PIN from admin Settings/env; empty string = cloud not configured. */
  getPin: () => Promise<string>;
  uploadToCloud: (
    pin: string,
    buffer: Buffer,
    filename: string,
    mime: string,
  ) => Promise<{ url: string }>;
  /** Persist into media_blobs; returns the /api/media/<hash> URL. */
  persistFallback: (media: ExtractedMedia) => Promise<string>;
}

export interface UploadOutcome {
  url: string;
  hosted: 'urban-cloud' | 'media';
  size: number;
}

/**
 * Try Urban Cloud first (when a PIN is configured); on any cloud failure
 * fall back to the local media store so an upload is never lost.
 * Filename is content-hash based, so re-uploading the same image dedupes.
 */
export async function storeUploadedImage(
  media: ExtractedMedia,
  ext: string,
  deps: UploadDeps,
): Promise<UploadOutcome> {
  const buffer = Buffer.from(media.base64, 'base64');
  const pin = await deps.getPin().catch(() => '');
  if (pin) {
    try {
      const filename = `tectonic-${media.hash.slice(0, 24)}.${ext}`;
      const cloud = await deps.uploadToCloud(pin, buffer, filename, media.contentType);
      return { url: cloud.url, hosted: 'urban-cloud', size: buffer.length };
    } catch {
      // fall through to local media store
    }
  }
  const url = await deps.persistFallback(media);
  return { url, hosted: 'media', size: buffer.length };
}
