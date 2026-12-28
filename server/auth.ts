import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { rateLimit } from 'express-rate-limit';
import { pool } from './db.js';

export const SESSION_COOKIE_NAME = 'tectonic_admin_session';
const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 hours

export function getAuthSecret(): string {
  return (
    process.env.AUTH_SECRET ||
    process.env.ADMIN_SESSION_SECRET ||
    crypto.createHash('sha256').update(process.env.DATABASE_URL || 'tectonic-fallback').digest('hex')
  );
}

export interface AdminUserPayload {
  uid: number;
  email: string;
  name: string;
  role: string;
  exp: number;
}

export const loginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { ok: false, error: 'Too many login attempts. Please wait 15 minutes.' },
});

export async function authenticateAdmin(
  emailInput: string,
  passwordInput: string,
): Promise<Omit<AdminUserPayload, 'exp'> | null> {
  const email = emailInput.trim().toLowerCase();
  if (!email || !passwordInput) return null;

  const res = await pool.query<{
    id: number;
    email: string;
    password_hash: string;
    name: string | null;
    role: string | null;
    is_active: boolean | null;
  }>(
    `SELECT id, email, password_hash, name, role, is_active
     FROM public.users
     WHERE lower(email) = $1
     LIMIT 1`,
    [email],
  );

  const user = res.rows[0];
  if (!user || user.is_active === false) {
    // Burn a bcrypt compare so unknown emails take the same time as a
    // wrong password (no account-enumeration timing signal).
    await bcrypt.compare(
      passwordInput,
      '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy',
    ).catch(() => false);
    return null;
  }

  const valid = await bcrypt.compare(passwordInput, user.password_hash);
  if (!valid) return null;

  await pool.query(`UPDATE public.users SET last_login = NOW() WHERE id = $1`, [user.id]).catch(() => {});

  return {
    uid: user.id,
    email: user.email,
    name: user.name || 'Admin',
    role: user.role || 'admin',
  };
}

export async function authenticatePortalUser(
  emailInput: string,
  passwordInput: string,
): Promise<Omit<AdminUserPayload, 'exp'> | null> {
  const adminUser = await authenticateAdmin(emailInput, passwordInput);
  if (adminUser) return adminUser;

  const email = emailInput.trim().toLowerCase();
  if (!email || !passwordInput) return null;

  try {
    const internRes = await pool.query<{
      id: number;
      email: string;
      password_hash: string;
      full_name: string;
      status: string | null;
    }>(
      `SELECT id, email, password_hash, full_name, status
       FROM public.intern_profiles
       WHERE lower(email) = $1
       LIMIT 1`,
      [email],
    );
    const intern = internRes.rows[0];
    if (!intern || intern.status === 'Inactive') return null;

    const valid = await bcrypt.compare(passwordInput, intern.password_hash);
    if (!valid) return null;

    await pool
      .query(`UPDATE public.intern_profiles SET last_login = NOW() WHERE id = $1`, [intern.id])
      .catch(() => {});

    return {
      uid: intern.id,
      email: intern.email,
      name: intern.full_name,
      role: 'intern',
    };
  } catch {
    return null;
  }
}

export function signSessionToken(user: Omit<AdminUserPayload, 'exp'>): string {
  const payload: AdminUserPayload = {
    ...user,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', getAuthSecret()).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token: string | undefined): AdminUserPayload | null {
  if (!token || !token.includes('.')) return null;
  const [encoded, sig] = token.split('.');
  if (!encoded || !sig) return null;

  const expectedSig = crypto.createHmac('sha256', getAuthSecret()).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as AdminUserPayload;
    if (!parsed || typeof parsed.uid !== 'number' || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function parseCookieHeader(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    out[key] = decodeURIComponent(val);
  }
  return out;
}

export function setSessionCookie(res: Response, token: string): void {
  const isProd = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);
  res.cookie(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    path: '/',
    maxAge: SESSION_TTL_SECONDS * 1000,
  });
}

export function clearSessionCookie(res: Response): void {
  res.clearCookie(SESSION_COOKIE_NAME, { path: '/' });
}

export interface AuthenticatedRequest extends Request {
  adminUser?: AdminUserPayload;
}

export function requireAdminAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): void {
  const cookies = parseCookieHeader(req.headers.cookie);
  const token = cookies[SESSION_COOKIE_NAME];
  const session = verifySessionToken(token);
  if (!session || session.role === 'intern') {
    res.status(401).json({ ok: false, error: 'Admin authentication required.' });
    return;
  }
  req.adminUser = session;
  next();
}
