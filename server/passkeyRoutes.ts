import crypto from 'node:crypto';
import { Router, type Response } from 'express';
import { pool } from './db.js';
import {
  loginRateLimiter,
  parseCookieHeader,
  SESSION_COOKIE_NAME,
  setSessionCookie,
  signSessionToken,
  verifySessionToken,
  type AuthenticatedRequest,
} from './auth.js';
import { sanitizePlainText } from './security.js';

export const passkeyRouter = Router();

const CHALLENGE_COOKIE_NAME = 'tectonic_webauthn_challenge';
let tableReadyPromise: Promise<void> | null = null;

async function ensurePasskeyTable(): Promise<void> {
  if (!tableReadyPromise) {
    tableReadyPromise = pool
      .query(
        `
        CREATE TABLE IF NOT EXISTS public.portal_biometric_credentials (
          id SERIAL PRIMARY KEY,
          user_role TEXT NOT NULL,
          user_id INTEGER NOT NULL,
          user_email TEXT NOT NULL,
          credential_id TEXT NOT NULL UNIQUE,
          public_key_spki TEXT NOT NULL,
          fp_visitor_id TEXT,
          device_name TEXT NOT NULL DEFAULT 'Biometric Device',
          sign_count BIGINT NOT NULL DEFAULT 0,
          created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
          last_used_at TIMESTAMP WITHOUT TIME ZONE
        );
        `,
      )
      .then(() => undefined)
      .catch((err) => {
        tableReadyPromise = null;
        throw err;
      });
  }
  return tableReadyPromise;
}

function getAuthenticatedSession(req: AuthenticatedRequest, res: Response) {
  const cookies = parseCookieHeader(req.headers.cookie);
  const session = verifySessionToken(cookies[SESSION_COOKIE_NAME]);
  if (!session) {
    res.status(401).json({ ok: false, error: 'Authentication required.' });
    return null;
  }
  return session;
}

function setChallengeCookie(res: Response, challenge: string, uid?: number): void {
  const secret = process.env.AUTH_SECRET || process.env.DATABASE_URL || 'tectonic-dev-secret';
  const payload = Buffer.from(
    JSON.stringify({ challenge, uid: uid || 0, exp: Date.now() + 5 * 60_000 }),
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  const isProd = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);
  res.cookie(CHALLENGE_COOKIE_NAME, `${payload}.${sig}`, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    maxAge: 5 * 60_000,
    path: '/',
  });
}

function verifyChallengeCookie(
  req: AuthenticatedRequest,
  expectedChallenge: string,
): { valid: boolean; uid?: number } {
  const cookies = parseCookieHeader(req.headers.cookie);
  const raw = cookies[CHALLENGE_COOKIE_NAME];
  if (!raw || !raw.includes('.')) return { valid: false };
  const [payload, sig] = raw.split('.');
  const secret = process.env.AUTH_SECRET || process.env.DATABASE_URL || 'tectonic-dev-secret';
  const expectedSig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  if (sig !== expectedSig) return { valid: false };
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      challenge?: string;
      uid?: number;
      exp?: number;
    };
    if (!parsed.exp || Date.now() > parsed.exp) return { valid: false };
    if (parsed.challenge !== expectedChallenge) return { valid: false };
    return { valid: true, uid: parsed.uid };
  } catch {
    return { valid: false };
  }
}

function getRpId(req: AuthenticatedRequest): string {
  const forwardedHost = String(req.headers['x-forwarded-host'] || '').split(',')[0].trim();
  const host = forwardedHost || String(req.headers.host || 'localhost');
  return host.split(':')[0] || 'localhost';
}

// ─── List & Delete Registered Biometric Devices ──────────────────────────────

passkeyRouter.get('/auth/passkey/list', async (req: AuthenticatedRequest, res: Response, next) => {
  try {
    await ensurePasskeyTable();
    const session = getAuthenticatedSession(req, res);
    if (!session) return;

    const r = await pool.query(
      `SELECT id, device_name, fp_visitor_id, created_at, last_used_at
       FROM public.portal_biometric_credentials
       WHERE user_role = $1 AND user_id = $2
       ORDER BY created_at DESC`,
      [session.role, session.uid],
    );
    res.json({ ok: true, credentials: r.rows });
  } catch (err) {
    next(err);
  }
});

passkeyRouter.delete(
  '/auth/passkey/:id',
  async (req: AuthenticatedRequest, res: Response, next) => {
    try {
      await ensurePasskeyTable();
      const session = getAuthenticatedSession(req, res);
      if (!session) return;

      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ ok: false, error: 'Invalid credential ID.' });
        return;
      }

      const del = await pool.query(
        `DELETE FROM public.portal_biometric_credentials
         WHERE id = $1 AND user_role = $2 AND user_id = $3
         RETURNING id`,
        [id, session.role, session.uid],
      );
      if (del.rows.length === 0) {
        res.status(404).json({ ok: false, error: 'Biometric credential not found.' });
        return;
      }
      res.json({ ok: true, deletedId: id });
    } catch (err) {
      next(err);
    }
  },
);

// ─── Registration (Authenticated Admin or Intern -> "Add Fingerprint") ───────

passkeyRouter.post(
  '/auth/passkey/register-options',
  async (req: AuthenticatedRequest, res: Response, next) => {
    try {
      await ensurePasskeyTable();
      const session = getAuthenticatedSession(req, res);
      if (!session) return;

      const existing = await pool.query(
        `SELECT credential_id FROM public.portal_biometric_credentials
         WHERE user_role = $1 AND user_id = $2`,
        [session.role, session.uid],
      );

      const challenge = crypto.randomBytes(32).toString('base64url');
      setChallengeCookie(res, challenge, session.uid);

      res.json({
        ok: true,
        options: {
          challenge,
          rp: {
            name: 'Tect0nic Portal',
            id: getRpId(req),
          },
          user: {
            id: Buffer.from(`${session.role}:${session.uid}`).toString('base64url'),
            name: session.email,
            displayName: `${session.name} (${session.role})`,
          },
          pubKeyCredParams: [
            { type: 'public-key', alg: -7 },
            { type: 'public-key', alg: -257 },
          ],
          timeout: 60_000,
          attestation: 'none',
          authenticatorSelection: {
            authenticatorAttachment: 'platform',
            userVerification: 'required',
            residentKey: 'preferred',
          },
          excludeCredentials: existing.rows.map((r) => ({
            type: 'public-key',
            id: r.credential_id,
          })),
        },
      });
    } catch (err) {
      next(err);
    }
  },
);

passkeyRouter.post(
  '/auth/passkey/register-verify',
  async (req: AuthenticatedRequest, res: Response, next) => {
    try {
      await ensurePasskeyTable();
      const session = getAuthenticatedSession(req, res);
      if (!session) return;

      const b = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
      const credentialId = sanitizePlainText(b.credentialId, 512);
      const clientDataJSONB64 = typeof b.clientDataJSON === 'string' ? b.clientDataJSON : '';
      const publicKeySpki = typeof b.publicKeySpki === 'string' ? b.publicKeySpki : '';
      const fpVisitorId = sanitizePlainText(b.fpVisitorId, 120);
      const deviceName = sanitizePlainText(b.deviceName, 120) || 'Fingerprint / Biometric Key';

      if (!credentialId || !clientDataJSONB64 || !publicKeySpki) {
        res.status(400).json({ ok: false, error: 'Missing WebAuthn registration payload.' });
        return;
      }

      const clientData = JSON.parse(
        Buffer.from(clientDataJSONB64, 'base64url').toString('utf8'),
      ) as { type?: string; challenge?: string };

      if (clientData.type !== 'webauthn.create' || !clientData.challenge) {
        res.status(400).json({ ok: false, error: 'Invalid WebAuthn registration type.' });
        return;
      }

      const check = verifyChallengeCookie(req, clientData.challenge);
      if (!check.valid || check.uid !== session.uid) {
        res.status(400).json({ ok: false, error: 'Expired or invalid biometric challenge.' });
        return;
      }

      // Validate that publicKeySpki is a valid SPKI key
      crypto.createPublicKey({
        key: Buffer.from(publicKeySpki, 'base64'),
        format: 'der',
        type: 'spki',
      });

      const ins = await pool.query(
        `INSERT INTO public.portal_biometric_credentials
          (user_role, user_id, user_email, credential_id, public_key_spki, fp_visitor_id, device_name)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         ON CONFLICT (credential_id) DO UPDATE
           SET public_key_spki = EXCLUDED.public_key_spki,
               fp_visitor_id = EXCLUDED.fp_visitor_id,
               device_name = EXCLUDED.device_name
         RETURNING id, device_name, fp_visitor_id, created_at, last_used_at`,
        [
          session.role,
          session.uid,
          session.email.toLowerCase(),
          credentialId,
          publicKeySpki,
          fpVisitorId || null,
          deviceName,
        ],
      );

      res.clearCookie(CHALLENGE_COOKIE_NAME, { path: '/' });
      res.status(201).json({ ok: true, credential: ins.rows[0] });
    } catch (err) {
      next(err);
    }
  },
);

// ─── Login (Public Portal Login with Fingerprint) ────────────────────────────

passkeyRouter.post(
  '/auth/passkey/login-options',
  loginRateLimiter,
  async (req: AuthenticatedRequest, res: Response, next) => {
    try {
      await ensurePasskeyTable();
      const b = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
      const email = sanitizePlainText(b.email, 160).toLowerCase();
      const fpVisitorId = sanitizePlainText(b.fpVisitorId, 120);

      let rows: Array<{ credential_id: string }> = [];
      if (email) {
        const r = await pool.query(
          `SELECT credential_id FROM public.portal_biometric_credentials WHERE lower(user_email) = $1`,
          [email],
        );
        rows = r.rows;
      } else if (fpVisitorId) {
        const r = await pool.query(
          `SELECT credential_id FROM public.portal_biometric_credentials WHERE fp_visitor_id = $1`,
          [fpVisitorId],
        );
        rows = r.rows;
      }

      if (rows.length === 0 && (email || fpVisitorId)) {
        res.status(404).json({
          ok: false,
          error:
            'No fingerprint registered for this account/device yet. Sign in with password first and click "Add Fingerprint" in Settings.',
        });
        return;
      }

      const challenge = crypto.randomBytes(32).toString('base64url');
      setChallengeCookie(res, challenge);

      res.json({
        ok: true,
        options: {
          challenge,
          rpId: getRpId(req),
          timeout: 60_000,
          userVerification: 'required',
          allowCredentials: rows.map((r) => ({
            type: 'public-key',
            id: r.credential_id,
          })),
        },
      });
    } catch (err) {
      next(err);
    }
  },
);

passkeyRouter.post(
  '/auth/passkey/login-verify',
  loginRateLimiter,
  async (req: AuthenticatedRequest, res: Response, next) => {
    try {
      await ensurePasskeyTable();
      const b = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
      const credentialId = sanitizePlainText(b.credentialId, 512);
      const clientDataJSONB64 = typeof b.clientDataJSON === 'string' ? b.clientDataJSON : '';
      const authenticatorDataB64 =
        typeof b.authenticatorData === 'string' ? b.authenticatorData : '';
      const signatureB64 = typeof b.signature === 'string' ? b.signature : '';

      if (!credentialId || !clientDataJSONB64 || !authenticatorDataB64 || !signatureB64) {
        res.status(400).json({ ok: false, error: 'Incomplete biometric assertion.' });
        return;
      }

      const clientDataBuf = Buffer.from(clientDataJSONB64, 'base64url');
      const clientData = JSON.parse(clientDataBuf.toString('utf8')) as {
        type?: string;
        challenge?: string;
      };

      if (clientData.type !== 'webauthn.get' || !clientData.challenge) {
        res.status(400).json({ ok: false, error: 'Invalid WebAuthn assertion type.' });
        return;
      }

      const check = verifyChallengeCookie(req, clientData.challenge);
      if (!check.valid) {
        res.status(401).json({ ok: false, error: 'Expired or invalid biometric challenge.' });
        return;
      }

      const credRes = await pool.query(
        `SELECT * FROM public.portal_biometric_credentials WHERE credential_id = $1 LIMIT 1`,
        [credentialId],
      );
      if (credRes.rows.length === 0) {
        res.status(401).json({ ok: false, error: 'Unrecognized biometric credential.' });
        return;
      }
      const cred = credRes.rows[0];

      // Cryptographically verify WebAuthn assertion signature:
      // signedData = authenticatorData || SHA256(clientDataJSON)
      const authDataBuf = Buffer.from(authenticatorDataB64, 'base64url');
      const clientDataHash = crypto.createHash('sha256').update(clientDataBuf).digest();
      const signedData = Buffer.concat([authDataBuf, clientDataHash]);
      const sigBuf = Buffer.from(signatureB64, 'base64url');

      const publicKey = crypto.createPublicKey({
        key: Buffer.from(cred.public_key_spki, 'base64'),
        format: 'der',
        type: 'spki',
      });

      const isVerified = crypto.verify('sha256', signedData, publicKey, sigBuf);
      if (!isVerified) {
        res.status(401).json({ ok: false, error: 'Biometric signature verification failed.' });
        return;
      }

      // Resolve user account (admin/staff in public.users or intern in public.intern_profiles)
      let userObj: { id: number; email: string; name: string; role: string } | null = null;

      if (cred.user_role !== 'intern') {
        const adm = await pool.query<{
          id: number;
          email: string;
          name: string | null;
          role: string | null;
          is_active: boolean | null;
        }>(
          `SELECT id, email, name, role, is_active
           FROM public.users
           WHERE id = $1
           LIMIT 1`,
          [cred.user_id],
        );
        const row = adm.rows[0];
        if (row && row.is_active !== false) {
          userObj = {
            id: row.id,
            email: row.email,
            name: row.name || 'Admin',
            role: row.role || 'admin',
          };
          await pool.query(`UPDATE public.users SET last_login = NOW() WHERE id = $1`, [row.id]).catch(() => {});
        }
      } else {
        const intRes = await pool.query(
          `SELECT id, email, full_name, status FROM public.intern_profiles WHERE id = $1 LIMIT 1`,
          [cred.user_id],
        );
        if (intRes.rows[0] && intRes.rows[0].status === 'Active') {
          userObj = {
            id: intRes.rows[0].id,
            email: intRes.rows[0].email,
            name: intRes.rows[0].full_name,
            role: 'intern',
          };
          await pool.query(`UPDATE public.intern_profiles SET last_login = NOW() WHERE id = $1`, [
            userObj.id,
          ]);
        }
      }

      if (!userObj) {
        res.status(401).json({ ok: false, error: 'Account is inactive or not found.' });
        return;
      }

      await pool.query(
        `UPDATE public.portal_biometric_credentials SET last_used_at = NOW() WHERE id = $1`,
        [cred.id],
      );

      res.clearCookie(CHALLENGE_COOKIE_NAME, { path: '/' });
      const token = signSessionToken({
        uid: userObj.id,
        email: userObj.email,
        name: userObj.name,
        role: userObj.role,
      });
      setSessionCookie(res, token);
      res.json({ ok: true, user: userObj });
    } catch (err) {
      next(err);
    }
  },
);
