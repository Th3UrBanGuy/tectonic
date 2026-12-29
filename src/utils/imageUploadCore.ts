import { mediaHash as mediaHashFor, type ExtractedMedia } from './dataUrlMedia.js';

/**
 * Pure core of POST /api/admin/upload, kept dependency-injected so the
 * validation + cloud/fallback decision is unit-testable without a DB or
 * the real Urban Cloud. The route wires in the actual cloud uploader,
 * media-store persistence, and PIN lookup.
 */

export const UPLOAD_MAX_BYTES = 15 * 1024 * 1024;
export const UPLOAD_IMAGE_MAX_BYTES = 8 * 1024 * 1024;

export const UPLOAD_ALLOWED_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/avif': 'avif',
  'image/svg+xml': 'svg',
  'application/pdf': 'pdf',
  'application/msword': 'doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'text/markdown': 'md',
  'text/plain': 'txt',
  'application/zip': 'zip',
  'application/x-zip-compressed': 'zip',
};

/** Types the public internship-apply upload may accept (CV attachments). */
export const PUBLIC_UPLOAD_ALLOWED_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'application/pdf': 'pdf',
  'application/msword': 'doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'application/zip': 'zip',
  'application/x-zip-compressed': 'zip',
};

const DATA_URL_RE = /^data:([a-zA-Z0-9.+-]+\/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/=]+)$/;

/** Parse any base64 data URL into content-addressed media (docs included). */
export function parseDataUrl(value: unknown): ExtractedMedia | null {
  if (typeof value !== 'string') return null;
  const match = DATA_URL_RE.exec(value.trim());
  if (!match) return null;
  const [, contentType, base64] = match;
  // Reuse the image hash helper via a synthetic parse is not possible for
  // docs; hash is computed in dataUrlMedia from contentType + base64.
  return { hash: mediaHashFor(contentType, base64), contentType, base64 };
}


export type UploadValidation =
  | { ok: true; media: ExtractedMedia; bytes: number; ext: string }
  | { ok: false; status: number; error: string };

export function validateUploadDataUrl(
  dataUrl: unknown,
  allowedTypes: Record<string, string> = UPLOAD_ALLOWED_TYPES,
): UploadValidation {
  const media = parseDataUrl(dataUrl);
  if (!media) {
    return { ok: false, status: 400, error: 'Expected a base64 data URL.' };
  }
  const ext = allowedTypes[media.contentType];
  if (!ext) {
    return { ok: false, status: 400, error: `Unsupported file type: ${media.contentType}` };
  }
  const bytes = Math.floor((media.base64.length * 3) / 4);
  const maxBytes = media.contentType.startsWith('image/')
    ? UPLOAD_IMAGE_MAX_BYTES
    : UPLOAD_MAX_BYTES;
  if (bytes > maxBytes) {
    return {
      ok: false,
      status: 413,
      error: `File too large (max ${Math.round(maxBytes / (1024 * 1024))} MB).`,
    };
  }
  if (bytes === 0) {
    return { ok: false, status: 400, error: 'Empty file.' };
  }
  return { ok: true, media, bytes, ext };
}

/** Chunked upload: one base64 slice of a larger data URL. */
export interface UploadChunk {
  uploadId: string;
  index: number;
  total: number;
  header: string;
  data: string;
}

export const UPLOAD_CHUNK_MAX_CHARS = 2_000_000;
export const UPLOAD_CHUNK_MAX_TOTAL = 16;

export function validateUploadChunk(
  body: unknown,
): { ok: true; chunk: UploadChunk } | { ok: false; status: number; error: string } {
  const b = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  const uploadId = typeof b.uploadId === 'string' ? b.uploadId : '';
  const index = typeof b.index === 'number' ? b.index : -1;
  const total = typeof b.total === 'number' ? b.total : -1;
  const header = typeof b.header === 'string' ? b.header : '';
  const data = typeof b.data === 'string' ? b.data : '';
  if (!/^[A-Za-z0-9-]{8,64}$/.test(uploadId)) {
    return { ok: false, status: 400, error: 'Invalid upload id.' };
  }
  if (!Number.isInteger(total) || total < 1 || total > UPLOAD_CHUNK_MAX_TOTAL) {
    return { ok: false, status: 400, error: 'Invalid chunk count.' };
  }
  if (!Number.isInteger(index) || index < 0 || index >= total) {
    return { ok: false, status: 400, error: 'Invalid chunk index.' };
  }
  if (!/^data:[a-zA-Z0-9.+-]+\/[a-zA-Z0-9.+-]+;base64,$/.test(header)) {
    return { ok: false, status: 400, error: 'Invalid data URL header.' };
  }
  if (!data || data.length > UPLOAD_CHUNK_MAX_CHARS || !/^[A-Za-z0-9+/=]+$/.test(data)) {
    return { ok: false, status: 400, error: 'Invalid chunk data.' };
  }
  return { ok: true, chunk: { uploadId, index, total, header, data } };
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
