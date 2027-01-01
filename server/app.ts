import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { checkDbHealth } from './db.js';
import { getCachedBootstrap, warmBootstrapCache } from './bootstrapCache.js';
import { fetchMedia } from './mediaStore.js';
import {
  ensureItSupportPartnersTable,
  ensureSpotlightTable,
  ensureTestimonialsTable,
  insertContactSubmission,
} from './queries.js';
import { adminRouter } from './adminRoutes.js';
import { ensureIdCardTables, idCardRouter } from './idCardRoutes.js';
import { ensureInternTables, internRouter } from './internRoutes.js';
import { ensureLoginGuardTable } from './loginGuard.js';
import { passkeyRouter } from './passkeyRoutes.js';
import { tectoIdRouter } from './tectoIdRoutes.js';
import { aiCrawlerPageMiddleware, aiSeoRouter } from './aiSeoRoutes.js';
import {
  apiRateLimiter,
  contactRateLimiter,
  corsMiddleware,
  errorHandler,
  securityHeaders,
  validateAndSanitizeContactBody,
} from './security.js';

export const app = express();

app.disable('x-powered-by');
app.set('trust proxy', 1);

app.use(securityHeaders);
app.use(corsMiddleware);
app.use(express.json({ limit: '8mb' }));

// Content-addressed images extracted from DB data: URLs. Immutable: the
// hash is the content, so browsers/CDN cache for a year and revalidation
// is a cheap 304. Defined before the API rate limiter — static assets
// should not consume API budget.
app.get('/api/media/:hash', async (req, res, next) => {
  try {
    const hash = String(req.params.hash || '');
    if (!/^[a-f0-9]{64}$/.test(hash)) {
      res.status(404).json({ ok: false, error: 'Not found' });
      return;
    }
    const etag = `"${hash}"`;
    res.setHeader('ETag', etag);
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    if (req.headers['if-none-match'] === etag) {
      res.status(304).end();
      return;
    }
    const media = await fetchMedia(hash);
    if (!media) {
      // Bootstrap may not have run on this instance yet; warm it so the
      // blob is extracted, then retry once.
      await getCachedBootstrap().catch(() => undefined);
      const retry = await fetchMedia(hash);
      if (!retry) {
        res.setHeader('Cache-Control', 'public, max-age=60');
        res.status(404).json({ ok: false, error: 'Not found' });
        return;
      }
      res.setHeader('Content-Type', retry.contentType);
      res.setHeader('Content-Length', String(retry.bytes.length));
      res.send(retry.bytes);
      return;
    }
    res.setHeader('Content-Type', media.contentType);
    res.setHeader('Content-Length', String(media.bytes.length));
    res.send(media.bytes);
  } catch (err) {
    next(err);
  }
});

app.use('/api', apiRateLimiter);

app.get('/api/health', async (_req, res, next) => {
  try {
    const dbOk = await checkDbHealth();
    res.json({ ok: true, db: dbOk ? 'connected' : 'degraded' });
  } catch (err) {
    next(err);
  }
});

// Deploy-time database update: create any new tables/columns and seed
// default rows automatically on startup (idempotent — existing data is
// never overwritten), so a deploy needs no manual migration step.
void Promise.allSettled([
  ensureInternTables(),
  ensureLoginGuardTable(),
  ensureItSupportPartnersTable(),
  ensureTestimonialsTable(),
  ensureSpotlightTable(),
  ensureIdCardTables(),
]).then((results) => {
  for (const result of results) {
    if (result.status === 'rejected') {
      console.error('[db-migrate] startup migration failed:', result.reason);
    }
  }
});

// Pre-warm bootstrap cache on startup
warmBootstrapCache();

app.get('/api/bootstrap', async (req, res, next) => {
  try {
    const cached = await getCachedBootstrap();
    res.setHeader('ETag', cached.etag);
    res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=300');
    res.setHeader('Vary', 'Accept-Encoding');

    if (req.headers['if-none-match'] === cached.etag) {
      res.status(304).end();
      return;
    }

    const acceptEncoding = String(req.headers['accept-encoding'] || '');
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    if (acceptEncoding.includes('gzip')) {
      res.setHeader('Content-Encoding', 'gzip');
      res.send(cached.gzipBuffer);
      return;
    }

    res.send(cached.jsonBuffer);
  } catch (err) {
    next(err);
  }
});

app.post('/api/contact', contactRateLimiter, async (req, res, next) => {
  try {
    const parsed = validateAndSanitizeContactBody(
      (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>,
    );
    if (!parsed.ok) {
      res.status(400).json({ ok: false, error: parsed.error });
      return;
    }

    const result = await insertContactSubmission(parsed.data);
    res.status(201).json({
      ok: true,
      referenceId: result.referenceId,
    });
  } catch (err) {
    next(err);
  }
});

app.use('/api', adminRouter);
app.use('/api', idCardRouter);
app.use('/api', internRouter);
app.use('/api', passkeyRouter);
app.use('/api', tectoIdRouter);
app.use(aiSeoRouter);
app.use(aiCrawlerPageMiddleware);

// Serve built frontend in non-Vercel Node production when dist/ exists
if (!process.env.VERCEL && process.env.NODE_ENV === 'production') {
  const distDir = path.resolve(import.meta.dirname, '..', 'dist');
  if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    // Express 5 (path-to-regexp v8) requires a named wildcard.
    // Known SPA routes get 200; anything else still serves the app shell
    // (which renders the not-found view) but with a real 404 status.
    const knownRoute =
      /^\/(projects|clients|wings|products|company|contact)?\/?$|^\/(admin|login|intern|internship|spotlight|portfolio|clients|verify)(\/.*)?$/;
    app.get('/{*splat}', (req, res) => {
      if (!knownRoute.test(req.path.toLowerCase())) res.status(404);
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }
}

app.use(errorHandler);
