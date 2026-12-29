import crypto from 'node:crypto';

/**
 * Urban Cloud client for osama.totalh.net (owner's file cloud), adapted from
 * the portfolio mechanism (liquid-glass-next src/lib/urbanCloud.ts):
 * solve the TinkerHost anti-bot (__test cookie), authenticate with the PIN,
 * upload into files/<folder>, return the public URL.
 *
 * Differences from the portfolio copy:
 * - PIN is passed in by the caller (admin Settings secret or env) — never
 *   hardcoded, never logged.
 * - The slowAES challenge is solved with node:crypto AES-CBC (no padding),
 *   verified byte-identical to slowAES decrypt(..., 2, ...) — no vendored JS.
 * - Every request has a timeout; failures throw typed errors so the upload
 *   route can fall back to the local media store.
 */

export const URBAN_CLOUD_URL = (process.env.URBAN_CLOUD_URL || 'http://osama.totalh.net').replace(/\/$/, '');
export const URBAN_CLOUD_FOLDER = (process.env.URBAN_CLOUD_FOLDER || 'tectonic').replace(/[^a-z0-9-_]/gi, '') || 'tectonic';

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126.0 Safari/537.36';
const TIMEOUT_MS = 15_000;

export class UrbanCloudError extends Error {
  auth: boolean;
  constructor(message: string, auth = false) {
    super(message);
    this.name = 'UrbanCloudError';
    this.auth = auth;
  }
}

function solveChallenge(html: string): string {
  const tokens = [...html.matchAll(/toNumbers\("([a-f0-9]+)"\)/g)].map((m) => m[1]);
  if (tokens.length < 3) throw new UrbanCloudError('Urban Cloud anti-bot challenge not found');
  const [key, iv, ciphertext] = tokens.map((t) => Buffer.from(t, 'hex'));
  const decipher = crypto.createDecipheriv(`aes-${key.length * 8}-cbc`, key, iv);
  decipher.setAutoPadding(false);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('hex');
}

function sessionId(headers: Headers): string {
  const match = (headers.get('set-cookie') || '').match(/PHPSESSID=([a-zA-Z0-9]+)/);
  return match?.[1] || '';
}

async function doAuthenticate(pin: string): Promise<string> {
  const challengeRes = await fetch(URBAN_CLOUD_URL, {
    headers: { 'User-Agent': UA },
    cache: 'no-store',
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const testCookie = solveChallenge(await challengeRes.text());

  const body = new URLSearchParams();
  body.set('auth_pin', pin);
  const authRes = await fetch(URBAN_CLOUD_URL, {
    method: 'POST',
    headers: {
      'User-Agent': UA,
      'Content-Type': 'application/x-www-form-urlencoded',
      Cookie: `__test=${testCookie}`,
    },
    body: body.toString(),
    cache: 'no-store',
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const sid = sessionId(authRes.headers);
  const authText = await authRes.text();
  if (!/status".*success/.test(authText) && !sid) {
    throw new UrbanCloudError('Urban Cloud PIN authentication failed', true);
  }
  return `__test=${testCookie};${sid ? ` PHPSESSID=${sid}` : ''}`;
}

// Short-lived cookie cache (keyed by PIN hash so a rotated PIN never reuses
// a stale session); concurrent callers share one authentication.
const AUTH_TTL_MS = 10 * 60 * 1000;
let cached: { pinHash: string; cookies: string; at: number } | null = null;
let authInFlight: Promise<string> | null = null;

function pinHash(pin: string): string {
  return crypto.createHash('sha256').update(pin).digest('hex');
}

export function invalidateUrbanCloudAuth(): void {
  cached = null;
}

async function authenticate(pin: string): Promise<string> {
  const hash = pinHash(pin);
  if (cached && cached.pinHash === hash && Date.now() - cached.at < AUTH_TTL_MS) {
    return cached.cookies;
  }
  if (authInFlight) return authInFlight;
  authInFlight = doAuthenticate(pin)
    .then((cookies) => {
      cached = { pinHash: hash, cookies, at: Date.now() };
      return cookies;
    })
    .finally(() => {
      authInFlight = null;
    });
  return authInFlight;
}

/** Verify a PIN without uploading (used by admin Settings save). */
export async function verifyUrbanCloudPin(pin: string): Promise<boolean> {
  try {
    await doAuthenticate(pin);
    return true;
  } catch {
    return false;
  }
}

function looksLikeAuthFailure(res: Response, data: { message?: unknown }): boolean {
  if (res.status === 401 || res.status === 403) return true;
  if ((res.headers.get('content-type') || '').includes('text/html')) return true;
  return /auth|log ?in|sign ?in|session|expired|unauthor|forbidden|invalid pin|cookie|__test/i.test(
    String(data?.message ?? ''),
  );
}

async function withAuthRetry<T>(pin: string, run: (cookies: string) => Promise<T>): Promise<T> {
  try {
    return await run(await authenticate(pin));
  } catch (err) {
    if (!(err instanceof UrbanCloudError) || !err.auth) throw err;
    invalidateUrbanCloudAuth();
    return run(await authenticate(pin));
  }
}

export interface UrbanCloudUploadResult {
  url: string;
  path: string;
  size: number;
}

export async function uploadToUrbanCloud(
  pin: string,
  buffer: Buffer,
  filename: string,
  mime: string,
  folder: string = URBAN_CLOUD_FOLDER,
): Promise<UrbanCloudUploadResult> {
  const safeFolder = folder.replace(/[^a-z0-9-_]/gi, '') || URBAN_CLOUD_FOLDER;
  const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, '_');
  return withAuthRetry(pin, async (cookies) => {
    const form = new FormData();
    form.append('files[]', new Blob([new Uint8Array(buffer)], { type: mime }), safeName);
    form.append('path', safeFolder);
    const res = await fetch(`${URBAN_CLOUD_URL}/?api=upload`, {
      method: 'POST',
      headers: { 'User-Agent': UA, Cookie: cookies },
      body: form,
      cache: 'no-store',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const data = (await res.json().catch(() => ({}))) as { status?: string; message?: string };
    if (data.status !== 'success') {
      throw new UrbanCloudError(
        data.message || 'Urban Cloud upload failed',
        looksLikeAuthFailure(res, data),
      );
    }
    return {
      url: `${URBAN_CLOUD_URL}/files/${safeFolder}/${encodeURIComponent(safeName)}`,
      path: `${safeFolder}/${safeName}`,
      size: buffer.length,
    };
  });
}

export async function deleteFromUrbanCloud(pin: string, pathInFolder: string): Promise<void> {
  const target = pathInFolder.replace(/^\//, '');
  return withAuthRetry(pin, async (cookies) => {
    const res = await fetch(`${URBAN_CLOUD_URL}/?api=delete`, {
      method: 'POST',
      headers: { 'User-Agent': UA, 'Content-Type': 'application/json', Cookie: cookies },
      body: JSON.stringify({ targets: [target] }),
      cache: 'no-store',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const data = (await res.json().catch(() => ({}))) as { status?: string; message?: string };
    if (data.status !== 'success') {
      throw new UrbanCloudError(
        data.message || 'Urban Cloud delete failed',
        looksLikeAuthFailure(res, data),
      );
    }
  });
}
