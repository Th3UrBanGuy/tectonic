import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import express, { type Request, type Response } from 'express';
import { pool } from './db.js';
import {
  getAuthSecret,
  parseCookieHeader,
  setSessionCookie,
  signSessionToken,
} from './auth.js';

/**
 * "Continue with Tecto ID" — OIDC authorization-code + PKCE login against
 * id.tect0nic.com (client: tectonic-site). After Tecto ID verifies the
 * person, the portal role is resolved here: existing site user -> their
 * role, intern profile -> intern, Tectonic org owner/admin in Tecto ID ->
 * admin. Anyone else is told they are not enrolled yet; Tecto ID alone
 * never grants portal access.
 */
export const tectoIdRouter = express.Router();

const ISSUER = (process.env.TECTO_ID_ISSUER || 'https://id.tect0nic.com').replace(/\/$/, '');
const CLIENT_ID = process.env.TECTO_ID_CLIENT_ID || 'tectonic-site';
const PENDING_COOKIE = 'tecto_oidc_pending';
const ALLOWED_HOSTS = new Set([
  'tect0nic.com',
  'www.tect0nic.com',
  'voice3.kalandar.me',
  '127.0.0.1:3137',
  'localhost:3137',
]);

async function clientSecret(): Promise<string> {
  const { getSecretSetting } = await import('./secretSettings.js');
  const fromDb = await getSecretSetting('tecto_id_client_secret').catch(() => '');
  return fromDb || process.env.TECTO_ID_CLIENT_SECRET || '';
}

function requestOrigin(req: Request): string | null {
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '');
  if (!ALLOWED_HOSTS.has(host)) return null;
  const proto = host.startsWith('127.0.0.1') || host.startsWith('localhost') ? 'http' : 'https';
  return `${proto}://${host}`;
}

function signPending(payload: Record<string, unknown>): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', getAuthSecret()).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyPending(token: string | undefined): Record<string, unknown> | null {
  if (!token || !token.includes('.')) return null;
  const [encoded, sig] = token.split('.');
  if (!encoded || !sig) return null;
  const expected = crypto.createHmac('sha256', getAuthSecret()).update(encoded).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as Record<
      string,
      unknown
    >;
    if (typeof parsed.exp !== 'number' || parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

interface Discovery {
  authorization_endpoint: string;
  token_endpoint: string;
  userinfo_endpoint: string;
  jwks_uri: string;
  issuer: string;
}

let discoveryCache: Discovery | null = null;
async function discovery(): Promise<Discovery> {
  if (!discoveryCache) {
    const res = await fetch(`${ISSUER}/.well-known/openid-configuration`);
    if (!res.ok) throw new Error(`Tecto ID discovery failed: ${res.status}`);
    const json = (await res.json()) as Discovery;
    if (json.issuer !== ISSUER) throw new Error('Tecto ID issuer mismatch');
    discoveryCache = json;
  }
  return discoveryCache;
}

let jwksCache: { kid?: string; [key: string]: unknown }[] | null = null;
async function verifyIdToken(jwt: string, nonce: string): Promise<Record<string, unknown>> {
  const [h, p, sig] = jwt.split('.');
  if (!h || !p || !sig) throw new Error('malformed id_token');
  const header = JSON.parse(Buffer.from(h, 'base64url').toString('utf8')) as {
    alg?: string;
    kid?: string;
  };
  const claims = JSON.parse(Buffer.from(p, 'base64url').toString('utf8')) as Record<
    string,
    unknown
  >;
  if (header.alg !== 'RS256') throw new Error('unexpected id_token alg');
  for (let attempt = 0; attempt < 2; attempt++) {
    if (!jwksCache) {
      const d = await discovery();
      const res = await fetch(d.jwks_uri);
      if (!res.ok) throw new Error(`Tecto ID JWKS failed: ${res.status}`);
      jwksCache = ((await res.json()) as { keys: typeof jwksCache }).keys;
    }
    const jwk = jwksCache?.find((k) => k.kid === header.kid);
    if (!jwk) {
      jwksCache = null;
      continue;
    }
    const key = crypto.createPublicKey({ key: jwk as crypto.JsonWebKey, format: 'jwk' });
    const ok = crypto
      .createVerify('RSA-SHA256')
      .update(`${h}.${p}`)
      .verify(key, Buffer.from(sig, 'base64url'));
    if (!ok) throw new Error('id_token signature invalid');
    break;
  }
  if (claims.iss !== ISSUER) throw new Error('id_token issuer mismatch');
  if (claims.aud !== CLIENT_ID) throw new Error('id_token audience mismatch');
  if (typeof claims.exp !== 'number' || claims.exp * 1000 < Date.now()) {
    throw new Error('id_token expired');
  }
  if (claims.nonce !== nonce) throw new Error('id_token nonce mismatch');
  return claims;
}

function safeNext(next: unknown): string {
  return typeof next === 'string' && next.startsWith('/') && !next.startsWith('//')
    ? next
    : '';
}

tectoIdRouter.get('/auth/tecto/login', async (req: Request, res: Response) => {
  const origin = requestOrigin(req);
  if (!origin || !(await clientSecret())) {
    res.redirect('/login?error=tecto-not-configured');
    return;
  }
  try {
    const d = await discovery();
    const state = crypto.randomBytes(24).toString('base64url');
    const nonce = crypto.randomBytes(24).toString('base64url');
    const verifier = crypto.randomBytes(48).toString('base64url');
    const challenge = crypto.createHash('sha256').update(verifier).digest('base64url');
    const pending = signPending({
      state,
      nonce,
      verifier,
      next: safeNext(req.query.next),
      exp: Date.now() + 10 * 60 * 1000,
    });
    res.cookie(PENDING_COOKIE, pending, {
      httpOnly: true,
      sameSite: 'lax',
      secure: origin.startsWith('https://'),
      path: '/api/auth/tecto',
      maxAge: 10 * 60 * 1000,
    });
    const auth = new URL(d.authorization_endpoint);
    auth.search = new URLSearchParams({
      client_id: CLIENT_ID,
      response_type: 'code',
      redirect_uri: `${origin}/api/auth/tecto/callback`,
      scope: 'openid profile email tecto',
      state,
      nonce,
      code_challenge: challenge,
      code_challenge_method: 'S256',
    }).toString();
    res.redirect(auth.toString());
  } catch (err) {
    console.error('[tecto-id] login start failed:', err);
    res.redirect('/login?error=tecto-unavailable');
  }
});

tectoIdRouter.get('/auth/tecto/callback', async (req: Request, res: Response) => {
  const fail = (code: string) => {
    res.clearCookie(PENDING_COOKIE, { path: '/api/auth/tecto' });
    res.redirect(`/login?error=${code}`);
  };
  const origin = requestOrigin(req);
  if (!origin || !(await clientSecret())) return fail('tecto-not-configured');
  if (typeof req.query.error === 'string') {
    return fail(req.query.error === 'access_denied' ? 'tecto-denied' : 'tecto-failed');
  }
  const cookies = parseCookieHeader(req.headers.cookie);
  const pending = verifyPending(cookies[PENDING_COOKIE]);
  if (!pending || pending.state !== req.query.state || typeof req.query.code !== 'string') {
    return fail('tecto-state');
  }
  try {
    const d = await discovery();
    const tokenRes = await fetch(d.token_endpoint, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code: req.query.code,
        redirect_uri: `${origin}/api/auth/tecto/callback`,
        code_verifier: String(pending.verifier),
        client_id: CLIENT_ID,
        client_secret: await clientSecret(),
      }),
    });
    const tokens = (await tokenRes.json().catch(() => ({}))) as {
      id_token?: string;
      access_token?: string;
      error?: string;
    };
    if (!tokenRes.ok || !tokens.id_token) {
      console.error('[tecto-id] token exchange failed:', tokens.error || tokenRes.status);
      return fail('tecto-failed');
    }
    const claims = await verifyIdToken(tokens.id_token, String(pending.nonce));
    if (tokens.access_token) {
      const ui = await fetch(d.userinfo_endpoint, {
        headers: { authorization: `Bearer ${tokens.access_token}` },
      });
      if (ui.ok) Object.assign(claims, (await ui.json()) as Record<string, unknown>);
    }

    const email = String(claims.email || '').trim().toLowerCase();
    const name = String(claims.name || 'Tectonic Member');
    const subId = String(claims.sub || '');
    if (!email || !subId) return fail('tecto-no-email');

    // Stable link: remember which Tecto ID account (sub) belongs to which
    // portal account, so later logins match by sub even if email changes.
    await pool
      .query(`ALTER TABLE public.users ADD COLUMN IF NOT EXISTS tecto_sub TEXT`)
      .catch(() => {});
    await pool
      .query(`ALTER TABLE public.intern_profiles ADD COLUMN IF NOT EXISTS tecto_sub TEXT`)
      .catch(() => {});
    await pool
      .query(
        `ALTER TABLE public.intern_profiles
         ADD COLUMN IF NOT EXISTS institution_email TEXT,
         ADD COLUMN IF NOT EXISTS tectomail_email TEXT`,
      )
      .catch(() => {});

    // Every email Tecto ID vouches for: primary + any linked addresses.
    const claimEmails = [
      email,
      ...(Array.isArray(claims.emails) ? claims.emails : []),
      ...(Array.isArray(claims.linked_emails) ? claims.linked_emails : []),
    ]
      .map((value) => String(value || '').trim().toLowerCase())
      .filter((value, index, all) => value.includes('@') && all.indexOf(value) === index);

    // 1) Existing site user keeps their stored role. Match by linked
    // Tecto ID sub first, then by same email — same person, same account,
    // never a duplicate.
    const userRes = await pool.query<{
      id: number;
      email: string;
      name: string | null;
      role: string | null;
      is_active: boolean | null;
    }>(
      `SELECT id, email, name, role, is_active FROM public.users
       WHERE tecto_sub = $2 OR lower(email) = ANY($1::text[])
       ORDER BY (tecto_sub = $2) DESC
       LIMIT 1`,
      [claimEmails, subId],
    );
    let sessionUser: { uid: number; email: string; name: string; role: string } | null = null;
    const existing = userRes.rows[0];
    if (existing && existing.is_active !== false) {
      sessionUser = {
        uid: existing.id,
        email: existing.email,
        name: existing.name || name,
        role: existing.role || 'admin',
      };
    }

    // 2) Intern profile -> intern portal.
    if (!sessionUser) {
      const internRes = await pool
        .query<{ id: number; email: string; full_name: string; status: string | null }>(
          `SELECT id, email, full_name, status FROM public.intern_profiles
           WHERE tecto_sub = $2
              OR lower(email) = ANY($1::text[])
              OR lower(COALESCE(institution_email, '')) = ANY($1::text[])
              OR lower(COALESCE(tectomail_email, '')) = ANY($1::text[])
           ORDER BY (tecto_sub = $2) DESC,
                    (lower(email) = ANY($1::text[])) DESC
           LIMIT 1`,
          [claimEmails, subId],
        )
        .catch(() => ({ rows: [] as never[] }));
      const intern = internRes.rows[0];
      if (intern && intern.status !== 'Inactive') {
        sessionUser = { uid: intern.id, email: intern.email, name: intern.full_name, role: 'intern' };
      }
    }

    // 3) Tectonic org owner/admin in Tecto ID -> admin (enrolled on first login).
    if (!sessionUser) {
      const orgs = Array.isArray(claims.organizations)
        ? (claims.organizations as { name?: string; role?: string }[])
        : [];
      const orgRole = String(claims.org_role || '');
      const isOrgAdmin =
        orgRole === 'owner' ||
        orgRole === 'admin' ||
        orgs.some((o) => o.role === 'owner' || o.role === 'admin');
      if (isOrgAdmin) {
        const randomHash = await bcrypt.hash(crypto.randomBytes(32).toString('hex'), 10);
        const inserted = await pool.query<{ id: number }>(
          `INSERT INTO public.users (email, password_hash, name, role, is_active)
           VALUES ($1, $2, $3, 'admin', true)
           ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name, is_active = true
           RETURNING id`,
          [email, randomHash, name],
        );
        sessionUser = { uid: inserted.rows[0].id, email, name, role: 'admin' };
      }
    }

    if (!sessionUser) return fail('tecto-not-enrolled');

    await pool
      .query(
        sessionUser.role === 'intern'
          ? `UPDATE public.intern_profiles SET last_login = NOW(), tecto_sub = $2 WHERE id = $1`
          : `UPDATE public.users SET last_login = NOW(), tecto_sub = $2 WHERE id = $1`,
        [sessionUser.uid, subId],
      )
      .catch(() => {});

    setSessionCookie(res, signSessionToken(sessionUser));
    res.clearCookie(PENDING_COOKIE, { path: '/api/auth/tecto' });
    const next = safeNext(pending.next);
    res.redirect(next || (sessionUser.role === 'intern' ? '/intern' : '/login'));
  } catch (err) {
    console.error('[tecto-id] callback failed:', err);
    return fail('tecto-failed');
  }
});
