import type { Request, Response } from 'express';
import { pool } from './db.js';
import { persistMedia } from './mediaStore.js';
import { getUrbanCloudPin } from './secretSettings.js';
import { uploadToUrbanCloud } from './urbanCloud.js';
import {
  storeUploadedImage,
  validateUploadChunk,
  validateUploadDataUrl,
  UPLOAD_ALLOWED_TYPES,
} from '../src/utils/imageUploadCore.js';

/**
 * Shared hosted-upload handlers (admin / intern / public surfaces).
 * Files land on Urban Cloud when a PIN is configured, else in the local
 * media store served at /api/media/<hash> — an upload is never lost.
 *
 * Large documents arrive as base64 chunks (Vercel serverless request
 * bodies cap ~4.5MB): chunks are parked in upload_chunks (scoped by
 * owner key so surfaces/users cannot mix), reassembled on the final
 * chunk, hosted, then deleted. Stale chunks are swept opportunistically.
 */

let chunkTableReady: Promise<void> | null = null;

function ensureChunkTable(): Promise<void> {
  if (chunkTableReady) return chunkTableReady;
  chunkTableReady = pool
    .query(
      `CREATE TABLE IF NOT EXISTS public.upload_chunks (
         owner_key TEXT NOT NULL,
         upload_id TEXT NOT NULL,
         chunk_index INTEGER NOT NULL,
         total INTEGER NOT NULL,
         header TEXT NOT NULL,
         data TEXT NOT NULL,
         created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
         PRIMARY KEY (owner_key, upload_id, chunk_index)
       )`,
    )
    .then(() => undefined)
    .catch((err) => {
      chunkTableReady = null;
      throw err;
    });
  return chunkTableReady;
}

async function hostDataUrl(
  dataUrl: unknown,
  allowedTypes: Record<string, string>,
  res: Response,
): Promise<void> {
  const validation = validateUploadDataUrl(dataUrl, allowedTypes);
  if (!validation.ok) {
    res.status(validation.status).json({ ok: false, error: validation.error });
    return;
  }
  const outcome = await storeUploadedImage(validation.media, validation.ext, {
    getPin: getUrbanCloudPin,
    uploadToCloud: (pin, buffer, filename, mime) => uploadToUrbanCloud(pin, buffer, filename, mime),
    persistFallback: async (media) => {
      await persistMedia([media]);
      return `/api/media/${media.hash}`;
    },
  });
  res.json({ ok: true, url: outcome.url, hosted: outcome.hosted, size: outcome.size });
}

export interface UploadSurface {
  /** Scope key for chunk ownership, e.g. `admin`, `intern:42`, `public:<ip>`. */
  ownerKey: (req: Request) => string;
  allowedTypes?: Record<string, string>;
}

/** POST handler: single-request upload { dataUrl, name? }. */
export function makeUploadHandler(surface: UploadSurface) {
  return async (req: Request, res: Response, next: (err?: unknown) => void) => {
    try {
      const b = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
      await hostDataUrl(b.dataUrl, surface.allowedTypes || UPLOAD_ALLOWED_TYPES, res);
    } catch (err) {
      next(err);
    }
  };
}

/** POST handler: one chunk { uploadId, index, total, header, data }. */
export function makeUploadChunkHandler(surface: UploadSurface) {
  return async (req: Request, res: Response, next: (err?: unknown) => void) => {
    try {
      const validation = validateUploadChunk(req.body);
      if (!validation.ok) {
        res.status(validation.status).json({ ok: false, error: validation.error });
        return;
      }
      const { chunk } = validation;
      const ownerKey = surface.ownerKey(req);
      await ensureChunkTable();
      // Sweep abandoned uploads (older than 1 hour) opportunistically.
      await pool
        .query(`DELETE FROM public.upload_chunks WHERE created_at < NOW() - INTERVAL '1 hour'`)
        .catch(() => undefined);
      await pool.query(
        `INSERT INTO public.upload_chunks (owner_key, upload_id, chunk_index, total, header, data)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT (owner_key, upload_id, chunk_index) DO UPDATE SET data = EXCLUDED.data`,
        [ownerKey, chunk.uploadId, chunk.index, chunk.total, chunk.header, chunk.data],
      );
      if (chunk.index < chunk.total - 1) {
        res.json({ ok: true, received: chunk.index + 1, total: chunk.total });
        return;
      }
      const rows = await pool.query(
        `SELECT chunk_index, header, data FROM public.upload_chunks
          WHERE owner_key = $1 AND upload_id = $2 ORDER BY chunk_index ASC`,
        [ownerKey, chunk.uploadId],
      );
      await pool
        .query(`DELETE FROM public.upload_chunks WHERE owner_key = $1 AND upload_id = $2`, [
          ownerKey,
          chunk.uploadId,
        ])
        .catch(() => undefined);
      if (rows.rows.length !== chunk.total) {
        res.status(400).json({ ok: false, error: 'Upload incomplete — please retry.' });
        return;
      }
      const dataUrl = rows.rows[0].header + rows.rows.map((r) => r.data).join('');
      await hostDataUrl(dataUrl, surface.allowedTypes || UPLOAD_ALLOWED_TYPES, res);
    } catch (err) {
      next(err);
    }
  };
}
