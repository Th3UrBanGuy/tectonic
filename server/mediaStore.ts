import { pool } from './db.js';
import type { ExtractedMedia } from '../src/utils/dataUrlMedia.js';

/**
 * Content-addressed image store backing GET /api/media/:hash.
 * Rows are created lazily from data: URLs found in the bootstrap payload,
 * so existing DB-stored images keep working with no migration step and
 * admin uploads (still saved as data URLs) are picked up automatically.
 */

let tableReady: Promise<void> | null = null;
const knownHashes = new Set<string>();

export function ensureMediaTable(): Promise<void> {
  if (tableReady) return tableReady;
  tableReady = pool
    .query(
      `CREATE TABLE IF NOT EXISTS public.media_blobs (
         hash TEXT PRIMARY KEY,
         content_type TEXT NOT NULL,
         bytes BYTEA NOT NULL,
         created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
       )`,
    )
    .then(() => undefined)
    .catch((err) => {
      tableReady = null;
      throw err;
    });
  return tableReady;
}

/** Persist any not-yet-known media; resolves only when all are stored. */
export async function persistMedia(media: ExtractedMedia[]): Promise<void> {
  const fresh = media.filter((item) => !knownHashes.has(item.hash));
  if (fresh.length === 0) return;
  await ensureMediaTable();
  await Promise.all(
    fresh.map((item) =>
      pool.query(
        `INSERT INTO public.media_blobs (hash, content_type, bytes)
         VALUES ($1, $2, decode($3, 'base64'))
         ON CONFLICT (hash) DO NOTHING`,
        [item.hash, item.contentType, item.base64],
      ),
    ),
  );
  for (const item of fresh) knownHashes.add(item.hash);
}

export async function fetchMedia(
  hash: string,
): Promise<{ contentType: string; bytes: Buffer } | null> {
  await ensureMediaTable();
  const res = await pool.query(
    `SELECT content_type, bytes FROM public.media_blobs WHERE hash = $1`,
    [hash],
  );
  const row = res.rows[0];
  if (!row) return null;
  knownHashes.add(hash);
  return { contentType: row.content_type as string, bytes: row.bytes as Buffer };
}
