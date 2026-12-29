import crypto from 'node:crypto';
import zlib from 'node:zlib';
import { fetchBootstrapData } from './queries.js';
import { persistMedia } from './mediaStore.js';
import { replaceDataImageUrls } from '../src/utils/dataUrlMedia.js';

export interface CachedBootstrapEntry {
  jsonBuffer: Buffer;
  gzipBuffer: Buffer;
  etag: string;
  freshUntil: number;
  staleUntil: number;
}

const FRESH_TTL_MS = 3_000; // 3s fresh across serverless instances
const STALE_TTL_MS = 8_000; // 8s stale-while-revalidate window

let entry: CachedBootstrapEntry | null = null;
let inflightRefresh: Promise<CachedBootstrapEntry> | null = null;

async function refreshBootstrapCache(): Promise<CachedBootstrapEntry> {
  if (inflightRefresh) return inflightRefresh;

  inflightRefresh = (async () => {
    try {
      const rawData = await fetchBootstrapData();
      // Rewrite inline base64 images to /api/media/<hash> URLs (was ~1.93MB
      // of the 1.95MB payload). Persist first; on any failure serve the
      // original payload so images never break.
      let data: unknown = rawData;
      try {
        const replaced = replaceDataImageUrls(rawData);
        await persistMedia(replaced.media);
        data = replaced.payload;
      } catch (err) {
        console.error('[bootstrap] media rewrite failed, serving inline:', err);
      }
      const jsonStr = JSON.stringify({ ok: true, data });
      const jsonBuffer = Buffer.from(jsonStr, 'utf8');
      const gzipBuffer = zlib.gzipSync(jsonBuffer, { level: 6 });
      const etag = `"${crypto.createHash('sha1').update(jsonBuffer).digest('hex').slice(0, 16)}"`;
      const now = Date.now();
      entry = {
        jsonBuffer,
        gzipBuffer,
        etag,
        freshUntil: now + FRESH_TTL_MS,
        staleUntil: now + STALE_TTL_MS,
      };
      return entry;
    } finally {
      inflightRefresh = null;
    }
  })();

  return inflightRefresh;
}

export async function getCachedBootstrap(): Promise<CachedBootstrapEntry> {
  const now = Date.now();
  if (entry && now < entry.freshUntil) {
    return entry;
  }
  if (entry && now < entry.staleUntil) {
    // Serve stale immediately in <1ms and revalidate in background
    void refreshBootstrapCache().catch(() => undefined);
    return entry;
  }
  return refreshBootstrapCache();
}

export function invalidateBootstrapCache(): void {
  entry = null;
}

export function warmBootstrapCache(): void {
  void refreshBootstrapCache().catch(() => undefined);
}
