import type { Request } from 'express';
import { pool } from './db.js';

/**
 * Brute-force guard for portal logins (database-backed, so it holds
 * across serverless instances): failed attempts are recorded per
 * email + IP, and logins lock out progressively —
 *   5 failures (email+IP, 15 min)  -> locked 15 minutes
 *   10 failures (email, 15 min)    -> locked 30 minutes
 *   20 failures (IP, 15 min)       -> locked 30 minutes
 * A successful login clears the email's failure history.
 */

let tableReady: Promise<void> | null = null;

export async function ensureLoginGuardTable(): Promise<void> {
  if (tableReady) return tableReady;
  tableReady = pool
    .query(
      `CREATE TABLE IF NOT EXISTS public.login_attempts (
         id SERIAL PRIMARY KEY,
         email TEXT NOT NULL DEFAULT '',
         ip TEXT NOT NULL DEFAULT '',
         success BOOLEAN NOT NULL DEFAULT false,
         created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
       );
       CREATE INDEX IF NOT EXISTS login_attempts_email_time
         ON public.login_attempts (email, created_at DESC);
       CREATE INDEX IF NOT EXISTS login_attempts_ip_time
         ON public.login_attempts (ip, created_at DESC);`,
    )
    .then(() => undefined)
    .catch((err) => {
      tableReady = null;
      throw err;
    });
  return tableReady;
}

export function clientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  const first = Array.isArray(forwarded) ? forwarded[0] : forwarded?.split(',')[0];
  return (first || req.ip || '').trim().slice(0, 64);
}

export interface LoginLock {
  locked: boolean;
  retryAfterMinutes: number;
}

export async function checkLoginLock(emailRaw: string, ip: string): Promise<LoginLock> {
  const email = emailRaw.trim().toLowerCase().slice(0, 160);
  try {
    await ensureLoginGuardTable();
    const res = await pool.query<{
      pair_fails: number;
      email_fails: number;
      ip_fails: number;
      last_fail: string | null;
    }>(
      `SELECT
         COUNT(*) FILTER (WHERE email = $1 AND ip = $2)::int AS pair_fails,
         COUNT(*) FILTER (WHERE email = $1)::int AS email_fails,
         COUNT(*) FILTER (WHERE ip = $2)::int AS ip_fails,
         MAX(created_at) FILTER (WHERE email = $1 OR ip = $2) AS last_fail
       FROM public.login_attempts
       WHERE success = false AND created_at > NOW() - INTERVAL '15 minutes'`,
      [email, ip],
    );
    const row = res.rows[0];
    if (!row) return { locked: false, retryAfterMinutes: 0 };
    const lockMinutes =
      row.email_fails >= 10 || row.ip_fails >= 20 ? 30 : row.pair_fails >= 5 ? 15 : 0;
    if (!lockMinutes || !row.last_fail) return { locked: false, retryAfterMinutes: 0 };
    const unlockAt = new Date(row.last_fail).getTime() + lockMinutes * 60_000;
    const remaining = Math.ceil((unlockAt - Date.now()) / 60_000);
    return remaining > 0
      ? { locked: true, retryAfterMinutes: remaining }
      : { locked: false, retryAfterMinutes: 0 };
  } catch {
    // Guard storage unavailable: fail open to the rate limiter, never
    // lock everyone out because the guard table could not be read.
    return { locked: false, retryAfterMinutes: 0 };
  }
}

export async function recordLoginAttempt(
  emailRaw: string,
  ip: string,
  success: boolean,
): Promise<void> {
  const email = emailRaw.trim().toLowerCase().slice(0, 160);
  try {
    await ensureLoginGuardTable();
    if (success) {
      await pool.query(`DELETE FROM public.login_attempts WHERE email = $1 AND success = false`, [
        email,
      ]);
    }
    await pool.query(
      `INSERT INTO public.login_attempts (email, ip, success) VALUES ($1, $2, $3)`,
      [email, ip, success],
    );
    // Opportunistic cleanup keeps the table tiny.
    await pool.query(
      `DELETE FROM public.login_attempts WHERE created_at < NOW() - INTERVAL '7 days'`,
    );
  } catch {
    // Recording must never break a login.
  }
}

/** Small progressive delay after failures slows credential stuffing. */
export async function loginFailureDelay(emailRaw: string, ip: string): Promise<void> {
  const email = emailRaw.trim().toLowerCase().slice(0, 160);
  try {
    await ensureLoginGuardTable();
    const res = await pool.query<{ fails: number }>(
      `SELECT COUNT(*)::int AS fails FROM public.login_attempts
        WHERE success = false AND email = $1 AND ip = $2
          AND created_at > NOW() - INTERVAL '15 minutes'`,
      [email, ip],
    );
    const fails = res.rows[0]?.fails ?? 0;
    const delayMs = Math.min(4000, fails * 500);
    if (delayMs > 0) await new Promise((resolve) => setTimeout(resolve, delayMs));
  } catch {
    // ignore
  }
}
