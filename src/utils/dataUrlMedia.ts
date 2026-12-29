import crypto from 'node:crypto';

/**
 * Inline `data:image/...;base64,...` URLs stored in the DB (leadership
 * photos, spotlight images, logos) bloat the public bootstrap payload —
 * measured 1.93MB of a 1.95MB response. The server rewrites them to
 * content-addressed `/api/media/<sha256>` URLs and serves the decoded
 * bytes from a media table with immutable caching, so the JSON stays
 * small and each image is downloaded once, ever.
 */

export interface ExtractedMedia {
  hash: string;
  contentType: string;
  base64: string;
}

const DATA_IMAGE_RE = /^data:(image\/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/=]+)$/;

export function mediaHash(contentType: string, base64: string): string {
  return crypto.createHash('sha256').update(contentType).update('\0').update(base64).digest('hex');
}

export function parseDataImageUrl(value: unknown): ExtractedMedia | null {
  if (typeof value !== 'string') return null;
  const match = DATA_IMAGE_RE.exec(value.trim());
  if (!match) return null;
  const [, contentType, base64] = match;
  return { hash: mediaHash(contentType, base64), contentType, base64 };
}

/**
 * Deep-walk a JSON-shaped payload, replacing every data:image URL with its
 * /api/media/<hash> URL. Returns the rewritten payload (mutated copy
 * semantics: objects/arrays are rebuilt only along changed paths is overkill
 * here — payload is freshly built per refresh) and the extracted media.
 */
export function replaceDataImageUrls<T>(payload: T): { payload: T; media: ExtractedMedia[] } {
  const media: ExtractedMedia[] = [];
  const seen = new Set<string>();

  const walk = (node: unknown): unknown => {
    if (typeof node === 'string') {
      const parsed = parseDataImageUrl(node);
      if (!parsed) return node;
      if (!seen.has(parsed.hash)) {
        seen.add(parsed.hash);
        media.push(parsed);
      }
      return `/api/media/${parsed.hash}`;
    }
    if (Array.isArray(node)) return node.map(walk);
    if (node && typeof node === 'object') {
      const out: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(node)) out[key] = walk(value);
      return out;
    }
    return node;
  };

  return { payload: walk(payload) as T, media };
}
