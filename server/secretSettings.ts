import crypto from 'node:crypto';
import { pool } from './db.js';
import { getAuthSecret } from './auth.js';

// Admin-managed secrets (e.g. the Tecto ID admin token) stored encrypted in
// site_settings so the owner can rotate them from the admin panel without
// touching deployment env vars. AES-256-GCM, key derived from AUTH_SECRET.

function key(): Buffer {
  return crypto.createHash('sha256').update(`tectonic-secret-settings:${getAuthSecret()}`).digest();
}

export function encryptSecret(plain: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key(), iv);
  const enc = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `enc:v1:${iv.toString('base64url')}:${tag.toString('base64url')}:${enc.toString('base64url')}`;
}

export function decryptSecret(stored: string): string {
  const parts = stored.split(':');
  if (parts.length !== 5 || parts[0] !== 'enc' || parts[1] !== 'v1') return '';
  try {
    const decipher = crypto.createDecipheriv(
      'aes-256-gcm',
      key(),
      Buffer.from(parts[2], 'base64url'),
    );
    decipher.setAuthTag(Buffer.from(parts[3], 'base64url'));
    return Buffer.concat([
      decipher.update(Buffer.from(parts[4], 'base64url')),
      decipher.final(),
    ]).toString('utf8');
  } catch {
    return '';
  }
}

export async function getSecretSetting(name: string): Promise<string> {
  const res = await pool.query(`SELECT value FROM public.site_settings WHERE key = $1 LIMIT 1`, [
    name,
  ]);
  const stored = res.rows[0]?.value;
  return typeof stored === 'string' ? decryptSecret(stored) : '';
}

export async function setSecretSetting(
  name: string,
  plain: string,
  description: string,
): Promise<void> {
  const value = plain ? encryptSecret(plain) : '';
  const existing = await pool.query(`SELECT id FROM public.site_settings WHERE key = $1 LIMIT 1`, [
    name,
  ]);
  if (existing.rows.length > 0) {
    await pool.query(`UPDATE public.site_settings SET value = $2, updated_at = NOW() WHERE key = $1`, [
      name,
      value,
    ]);
  } else {
    await pool.query(
      `INSERT INTO public.site_settings (key, value, type, description) VALUES ($1, $2, 'secret', $3)`,
      [name, value, description],
    );
  }
}

/** DB-stored token wins; env var is the fallback/bootstrap. */
export async function getTectoAdminToken(): Promise<string> {
  const fromDb = await getSecretSetting('tecto_id_admin_token').catch(() => '');
  return fromDb || process.env.TECTO_ID_ADMIN_TOKEN || '';
}

/** Urban Cloud PIN for admin image uploads; Settings wins, env fallback. */
export async function getUrbanCloudPin(): Promise<string> {
  const fromDb = await getSecretSetting('urban_cloud_pin').catch(() => '');
  return fromDb || process.env.URBAN_CLOUD_PIN || '';
}
