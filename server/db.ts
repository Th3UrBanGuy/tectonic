import dns from 'node:dns';
import net from 'node:net';
import pg from 'pg';

// Ensure reliable IPv4 TLS connections to Neon pooler across Windows/ISP dual-stack setups
if (typeof dns.setDefaultResultOrder === 'function') dns.setDefaultResultOrder('ipv4first');
if (typeof net.setDefaultAutoSelectFamily === 'function') net.setDefaultAutoSelectFamily(false);

const { Pool } = pg;

const databaseUrl = process.env.DATABASE_URL?.trim();

export const pool = new Pool({
  connectionString: databaseUrl || 'postgresql://invalid:invalid@127.0.0.1:5432/invalid',
  ssl: databaseUrl && !databaseUrl.includes('127.0.0.1') && !databaseUrl.includes('localhost')
    ? { rejectUnauthorized: false }
    : undefined,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 15000,
});

pool.on('error', (err) => {
  console.error('[db] Unexpected idle client error:', err.message);
});

export async function checkDbHealth(): Promise<boolean> {
  if (!databaseUrl) return false;
  const res = await pool.query('SELECT 1 AS ok');
  return res.rows[0]?.ok === 1;
}

export async function closeDbPool(): Promise<void> {
  await pool.end();
}
