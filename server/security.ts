import cors from 'cors';
import type { NextFunction, Request, Response } from 'express';
import { rateLimit } from 'express-rate-limit';
import helmet from 'helmet';

const DEFAULT_ORIGINS = [
  'http://localhost:3000',
  'http://localhost:3001',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:3001',
];

function parseAllowedOrigins(): string[] {
  const list = [...DEFAULT_ORIGINS];
  if (process.env.VERCEL_URL) {
    list.push(`https://${process.env.VERCEL_URL}`);
  }
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    list.push(`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`);
  }
  const raw = process.env.ALLOWED_ORIGINS;
  if (raw) {
    for (const item of raw.split(',')) {
      const trimmed = item.trim();
      if (trimmed && !list.includes(trimmed)) list.push(trimmed);
    }
  }
  return list;
}

export const securityHeaders = helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false,
});

export const corsMiddleware = cors((req, callback) => {
  const origin = req.headers.origin;
  if (!origin) {
    callback(null, { origin: true, credentials: true });
    return;
  }
  try {
    const originHost = new URL(origin).host;
    const reqHost = req.headers['x-forwarded-host'] || req.headers.host;
    if (reqHost && originHost === String(reqHost).split(',')[0].trim()) {
      callback(null, {
        origin: true,
        credentials: true,
        methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization'],
        maxAge: 600,
      });
      return;
    }
  } catch {
    // Fall through to allowlist check
  }

  const allowed = parseAllowedOrigins();
  if (allowed.includes(origin)) {
    callback(null, {
      origin: true,
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
      maxAge: 600,
    });
    return;
  }

  callback(new Error('Origin not allowed by CORS policy'));
});

export const apiRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: { ok: false, error: 'Too many requests, please try again shortly.' },
});

export const contactRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    ok: false,
    error: 'Too many contact submissions from this IP. Please try again in 15 minutes.',
  },
});

/** Strip angle brackets & control characters to neutralize stored XSS payloads */
export function sanitizePlainText(input: unknown, maxLen: number): string {
  if (typeof input !== 'string') return '';
  return input
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^[+\d][\d\s()-]{6,19}$/;

export interface ValidatedContactPayload {
  name: string;
  email: string;
  phone: string | null;
  subject: string;
  message: string;
}

export function validateAndSanitizeContactBody(
  body: Record<string, unknown>,
): { ok: true; data: ValidatedContactPayload } | { ok: false; error: string } {
  const name = sanitizePlainText(body.name, 100);
  const email = sanitizePlainText(body.email, 160).toLowerCase();
  const phoneRaw = sanitizePlainText(body.phone, 24);
  const wing = sanitizePlainText(body.wing, 40) || 'General Inquiry';
  const scope = sanitizePlainText(body.scope, 80);
  const message = sanitizePlainText(body.message, 2000);

  if (name.length < 2) {
    return { ok: false, error: 'Name must be at least 2 characters.' };
  }
  if (!EMAIL_RE.test(email)) {
    return { ok: false, error: 'Please provide a valid email address.' };
  }
  if (phoneRaw.length > 0 && !PHONE_RE.test(phoneRaw)) {
    return { ok: false, error: 'Please provide a valid phone number.' };
  }
  if (message.length < 10) {
    return { ok: false, error: 'Message must be at least 10 characters.' };
  }

  const subject = scope ? `${wing} — ${scope}` : wing;
  return {
    ok: true,
    data: {
      name,
      email,
      phone: phoneRaw.length > 0 ? phoneRaw : null,
      subject: subject.slice(0, 140),
      message,
    },
  };
}

export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  console.error('[api-error]', err.message);
  if (err.message.includes('CORS')) {
    res.status(403).json({ ok: false, error: 'Forbidden origin.' });
    return;
  }
  res.status(500).json({ ok: false, error: 'Internal server error.' });
}
