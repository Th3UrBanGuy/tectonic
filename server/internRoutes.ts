import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { Router, type Response } from 'express';
import { pool } from './db.js';
import {
  clearSessionCookie,
  loginRateLimiter,
  parseCookieHeader,
  requireAdminAuth,
  SESSION_COOKIE_NAME,
  setSessionCookie,
  signSessionToken,
  verifySessionToken,
  type AuthenticatedRequest,
} from './auth.js';
import { sanitizePlainText } from './security.js';
import { checkLoginLock, clientIp, recordLoginAttempt } from './loginGuard.js';
import { analyzeCvWithGemini } from './cvAnalyzer.js';
import { makeUploadChunkHandler, makeUploadHandler } from './uploadHandler.js';
import { PUBLIC_UPLOAD_ALLOWED_TYPES } from '../src/utils/imageUploadCore.js';
import { contactRateLimiter } from './security.js';
import { invalidateBootstrapCache, warmBootstrapCache } from './bootstrapCache.js';

export const internRouter = Router();

internRouter.use((req, res, next) => {
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) && req.path.startsWith('/admin/wings')) {
    res.on('finish', () => {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        invalidateBootstrapCache();
        warmBootstrapCache();
      }
    });
  }
  next();
});

let tablesReadyPromise: Promise<void> | null = null;

export async function ensureInternTables(): Promise<void> {
  if (!tablesReadyPromise) {
    tablesReadyPromise = pool
      .query(
        `
        CREATE TABLE IF NOT EXISTS public.internship_applications (
          id SERIAL PRIMARY KEY,
          reference_code TEXT NOT NULL UNIQUE,
          full_name TEXT NOT NULL,
          email TEXT NOT NULL,
          phone TEXT NOT NULL,
          institution TEXT,
          department TEXT,
          preferred_wing TEXT NOT NULL DEFAULT 'CODEX',
          track TEXT NOT NULL DEFAULT 'Full-Stack Engineering',
          portfolio_url TEXT,
          attachment_url TEXT,
          attachment_name TEXT,
          motivation TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'Pending',
          created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );
        ALTER TABLE public.internship_applications
          ADD COLUMN IF NOT EXISTS attachment_url TEXT,
          ADD COLUMN IF NOT EXISTS attachment_name TEXT,
          ADD COLUMN IF NOT EXISTS cohort TEXT DEFAULT 'Cohort 01',
          ADD COLUMN IF NOT EXISTS date_of_birth TEXT,
          ADD COLUMN IF NOT EXISTS blood_group TEXT,
          ADD COLUMN IF NOT EXISTS nid_or_birth_cert TEXT,
          ADD COLUMN IF NOT EXISTS address TEXT,
          ADD COLUMN IF NOT EXISTS father_name TEXT,
          ADD COLUMN IF NOT EXISTS father_occupation TEXT,
          ADD COLUMN IF NOT EXISTS father_phone TEXT,
          ADD COLUMN IF NOT EXISTS father_nid TEXT,
          ADD COLUMN IF NOT EXISTS mother_name TEXT,
          ADD COLUMN IF NOT EXISTS mother_occupation TEXT,
          ADD COLUMN IF NOT EXISTS mother_phone TEXT,
          ADD COLUMN IF NOT EXISTS mother_nid TEXT,
          ADD COLUMN IF NOT EXISTS interest_keywords TEXT,
          ADD COLUMN IF NOT EXISTS photo_url TEXT;

        CREATE TABLE IF NOT EXISTS public.intern_profiles (
          id SERIAL PRIMARY KEY,
          intern_code TEXT NOT NULL UNIQUE,
          username TEXT NOT NULL UNIQUE,
          full_name TEXT NOT NULL,
          email TEXT NOT NULL UNIQUE,
          phone TEXT,
          password_hash TEXT NOT NULL,
          wing TEXT NOT NULL DEFAULT 'Tect0nic',
          track TEXT NOT NULL DEFAULT 'Full-Stack Engineering',
          cohort TEXT DEFAULT 'Cohort 01',
          institution TEXT,
          portfolio_url TEXT,
          avatar_url TEXT,
          role_title TEXT NOT NULL DEFAULT 'Engineering Intern',
          status TEXT NOT NULL DEFAULT 'Active',
          application_id INTEGER REFERENCES public.internship_applications(id) ON DELETE SET NULL,
          created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP,
          last_login TIMESTAMP WITHOUT TIME ZONE
        );
        ALTER TABLE public.intern_profiles
          ADD COLUMN IF NOT EXISTS avatar_url TEXT,
          ADD COLUMN IF NOT EXISTS cohort TEXT DEFAULT 'Cohort 01',
          ADD COLUMN IF NOT EXISTS profile_slug TEXT,
          ADD COLUMN IF NOT EXISTS bio TEXT,
          ADD COLUMN IF NOT EXISTS skills JSONB DEFAULT '[]'::jsonb,
          ADD COLUMN IF NOT EXISTS cv_url TEXT,
          ADD COLUMN IF NOT EXISTS cv_name TEXT,
          ADD COLUMN IF NOT EXISTS ai_overview JSONB DEFAULT '{}'::jsonb,
          ADD COLUMN IF NOT EXISTS public_sections JSONB DEFAULT '{"bio":false,"phone":false,"institution":false,"portfolio_url":false,"skills":false,"projects":false,"experience":false,"showcase":false,"achievements":false}'::jsonb,
          ADD COLUMN IF NOT EXISTS institution_email TEXT,
          ADD COLUMN IF NOT EXISTS tectomail_email TEXT,
          ADD COLUMN IF NOT EXISTS company_review TEXT,
          ADD COLUMN IF NOT EXISTS company_review_updated_at TIMESTAMP WITHOUT TIME ZONE;

        CREATE TABLE IF NOT EXISTS public.intern_showcase_items (
          id SERIAL PRIMARY KEY,
          intern_id INTEGER NOT NULL REFERENCES public.intern_profiles(id) ON DELETE CASCADE,
          kind TEXT NOT NULL DEFAULT 'showcase',
          title TEXT NOT NULL,
          subtitle TEXT,
          description TEXT,
          image_url TEXT,
          link_url TEXT,
          tags JSONB DEFAULT '[]'::jsonb,
          item_date TEXT,
          is_public BOOLEAN NOT NULL DEFAULT FALSE,
          created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS public.intern_documents (
          id SERIAL PRIMARY KEY,
          intern_id INTEGER NOT NULL REFERENCES public.intern_profiles(id) ON DELETE CASCADE,
          kind TEXT NOT NULL DEFAULT 'document',
          title TEXT NOT NULL,
          body TEXT NOT NULL DEFAULT '',
          file_url TEXT,
          file_name TEXT,
          issued_by TEXT NOT NULL DEFAULT 'Tectonic Leadership',
          issued_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS public.notifications (
          id SERIAL PRIMARY KEY,
          audience TEXT NOT NULL DEFAULT 'admin',
          intern_id INTEGER REFERENCES public.intern_profiles(id) ON DELETE CASCADE,
          title TEXT NOT NULL,
          body TEXT NOT NULL DEFAULT '',
          link TEXT,
          is_read BOOLEAN NOT NULL DEFAULT false,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
        CREATE INDEX IF NOT EXISTS notifications_audience_time
          ON public.notifications (audience, created_at DESC);

        CREATE TABLE IF NOT EXISTS public.intern_company_recognitions (
          id SERIAL PRIMARY KEY,
          intern_id INTEGER NOT NULL REFERENCES public.intern_profiles(id) ON DELETE CASCADE,
          kind TEXT NOT NULL DEFAULT 'award',
          title TEXT NOT NULL,
          message TEXT NOT NULL,
          issued_by TEXT NOT NULL DEFAULT 'Tect0nic Leadership',
          badge_label TEXT,
          image_url TEXT,
          issued_at TIMESTAMP WITHOUT TIME ZONE DEFAULT CURRENT_TIMESTAMP
        );
        `,
      )
      .then(() => undefined)
      .catch((err) => {
        // Never cache a failed migration (e.g. DB not ready at startup) —
        // the next request must retry instead of 500ing forever.
        tablesReadyPromise = null;
        throw err;
      });
  }
  return tablesReadyPromise;
}

export async function createNotification(input: {
  audience: 'admin' | 'intern';
  internId?: number | null;
  title: string;
  body?: string;
  link?: string;
}): Promise<void> {
  try {
    await ensureInternTables();
    await pool.query(
      `INSERT INTO public.notifications (audience, intern_id, title, body, link)
       VALUES ($1, $2, $3, $4, $5)`,
      [
        input.audience,
        input.internId ?? null,
        input.title.slice(0, 200),
        (input.body || '').slice(0, 600),
        input.link || null,
      ],
    );
  } catch {
    // Notifications must never break the main action.
  }
}

const DEFAULT_TRACKS_BY_WING: Record<string, string[]> = {
  Tect0nic: [
    'Full-Stack Product Engineering',
    'AI & Systems Architecture',
    'Growth, Branding & Operations',
    'UI/UX & Motion Design',
  ],
  CODEX: [
    'Frontend & React/Next.js',
    'Backend & Distributed APIs',
    'Cloud DevOps & SaaS',
    'UI/UX & Product Interfaces',
  ],
  'Logic Lab': [
    'Embedded IoT & Firmware',
    'Autonomous Robotics & ROS',
    'Computer Vision & Edge AI',
    'Mechatronics & PCB Prototyping',
  ],
};

async function getTracksByWing(): Promise<Record<string, string[]>> {
  const [wingsRes, setRes] = await Promise.all([
    pool.query(`SELECT team_name, name FROM public.wings ORDER BY id ASC`),
    pool.query(`SELECT value FROM public.site_settings WHERE key = 'internship_tracks' LIMIT 1`),
  ]);

  let saved: Record<string, string[]> = {};
  try {
    if (setRes.rows[0]?.value) saved = JSON.parse(setRes.rows[0].value);
  } catch {
    saved = {};
  }

  const result: Record<string, string[]> = {
    Tect0nic:
      Array.isArray(saved.Tect0nic) && saved.Tect0nic.length > 0
        ? saved.Tect0nic
        : DEFAULT_TRACKS_BY_WING.Tect0nic,
  };

  for (const w of wingsRes.rows) {
    const label = String(w.team_name || w.name || '').trim();
    if (!label) continue;
    const savedList = saved[label];
    result[label] =
      Array.isArray(savedList) && savedList.length > 0
        ? savedList
        : DEFAULT_TRACKS_BY_WING[label] || ['Software Engineering', 'R&D & Prototyping'];
  }

  return result;
}

function safeUrl(input: unknown, allowDataUrl = false): string {
  if (typeof input !== 'string') return '';
  const t = input.trim();
  if (t.startsWith('https://') || t.startsWith('http://') || t.startsWith('/api/media/')) return t.slice(0, 1000);
  if (allowDataUrl && t.startsWith('data:') && t.length <= 2_100_000) return t;
  return '';
}

/** Applicant photo: uploaded image data URL only, size-capped. */
function safePhotoUrl(input: unknown): string {
  if (typeof input !== 'string') return '';
  const t = input.trim();
  if (t.startsWith('https://') || t.startsWith('http://') || t.startsWith('/api/media/')) {
    return t.slice(0, 1000);
  }
  if (t.length > 700_000) return '';
  return /^data:image\/(jpeg|png|webp);base64,/.test(t) ? t : '';
}

function makeUsername(name: string, idNum: number): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')
    .slice(0, 14);
  return `${base || 'intern'}${idNum}`;
}

export function makeInternSlug(name: string, cohort = 'Cohort 01'): string {
  const namePart =
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'intern';
  const digits = cohort.match(/\d+/)?.[0];
  const cohortSuffix = digits
    ? digits.padStart(2, '0')
    : cohort
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || '01';
  return `${namePart}-${cohortSuffix}`;
}

async function ensureUniqueInternSlug(
  name: string,
  cohort: string,
  excludeId?: number,
): Promise<string> {
  const base = makeInternSlug(name, cohort);
  let candidate = base;
  let counter = 2;
  while (true) {
    const res = await pool.query(
      `SELECT id FROM public.intern_profiles WHERE profile_slug = $1 ${
        excludeId ? 'AND id <> $2' : ''
      } LIMIT 1`,
      excludeId ? [candidate, excludeId] : [candidate],
    );
    if (res.rows.length === 0) return candidate;
    candidate = `${base}-${counter++}`;
  }
}

function generateTempPassword(): string {
  return `Tec#${crypto.randomBytes(4).toString('hex')}`;
}

interface InternshipConfig {
  isOpen: boolean;
  activeCohort: string;
  cohorts: string[];
}

const DEFAULT_INTERNSHIP_CONFIG: InternshipConfig = {
  isOpen: true,
  activeCohort: 'Cohort 01',
  cohorts: ['Cohort 01'],
};

async function getInternshipConfig(): Promise<InternshipConfig> {
  const res = await pool.query(
    `SELECT value FROM public.site_settings WHERE key = 'internship_config' LIMIT 1`,
  );
  let parsed: Partial<InternshipConfig> = {};
  try {
    if (res.rows[0]?.value) parsed = JSON.parse(res.rows[0].value);
  } catch {
    parsed = {};
  }
  const cohorts =
    Array.isArray(parsed.cohorts) && parsed.cohorts.length > 0
      ? parsed.cohorts.map((c) => sanitizePlainText(c, 80)).filter(Boolean)
      : DEFAULT_INTERNSHIP_CONFIG.cohorts;
  const activeCohort =
    sanitizePlainText(parsed.activeCohort, 80) || cohorts[0] || 'Cohort 01';
  if (!cohorts.includes(activeCohort)) cohorts.unshift(activeCohort);
  return {
    isOpen: typeof parsed.isOpen === 'boolean' ? parsed.isOpen : true,
    activeCohort,
    cohorts,
  };
}

async function saveInternshipConfig(cfg: InternshipConfig): Promise<InternshipConfig> {
  const cohorts = Array.from(
    new Set(cfg.cohorts.map((c) => sanitizePlainText(c, 80)).filter(Boolean)),
  );
  if (cohorts.length === 0) cohorts.push('Cohort 01');
  const activeCohort = sanitizePlainText(cfg.activeCohort, 80) || cohorts[0];
  if (!cohorts.includes(activeCohort)) cohorts.unshift(activeCohort);
  const clean: InternshipConfig = {
    isOpen: Boolean(cfg.isOpen),
    activeCohort,
    cohorts,
  };

  const existing = await pool.query(
    `SELECT id FROM public.site_settings WHERE key = 'internship_config' LIMIT 1`,
  );
  if (existing.rows.length > 0) {
    await pool.query(
      `UPDATE public.site_settings SET value = $1, updated_at = NOW() WHERE key = 'internship_config'`,
      [JSON.stringify(clean)],
    );
  } else {
    await pool.query(
      `INSERT INTO public.site_settings (key, value, type, description) VALUES ('internship_config', $1, 'json', 'Internship program open/closed toggle and cohorts list')`,
      [JSON.stringify(clean)],
    );
  }
  invalidatePublicInternshipsCache();
  return clean;
}

// ─── Public Internship Directory & Wing Tracks (Fast Cached Read Path) ────────

interface PublicInternshipsPayload {
  ok: true;
  isOpen: boolean;
  activeCohort: string;
  cohorts: string[];
  interns: Array<{
    id: number;
    profile_slug: string;
    full_name: string;
    email: string;
    avatar_url: string | null;
    cohort: string;
  }>;
  reviews: Array<{
    id: number;
    profile_slug: string;
    full_name: string;
    avatar_url: string | null;
    cohort: string;
    wing: string;
    track: string;
    role_title: string;
    company_review: string;
    company_review_updated_at: string | null;
  }>;
  tracksByWing: Record<string, string[]>;
}

let publicCache: { data: PublicInternshipsPayload; expiresAt: number } | null = null;
const publicProfileCache = new Map<string, { data: unknown; expiresAt: number }>();

export function invalidatePublicInternshipsCache(): void {
  publicCache = null;
  publicProfileCache.clear();
}

async function fetchPublicInternshipsPayload(): Promise<PublicInternshipsPayload> {
  const [internsRes, wingsRes, settingsRes] = await Promise.all([
    pool.query(
      `SELECT id, profile_slug, full_name, email,
              CASE WHEN avatar_url LIKE 'data:%' THEN ('/api/internships/avatar/' || id) ELSE avatar_url END AS avatar_url,
              COALESCE(NULLIF(cohort, ''), 'Cohort 01') AS cohort,
              wing, track, role_title, company_review, company_review_updated_at
       FROM public.intern_profiles
       WHERE COALESCE(status, 'Active') = 'Active'
       ORDER BY id ASC`,
    ),
    pool.query(`SELECT team_name, name FROM public.wings ORDER BY id ASC`),
    pool.query(
      `SELECT key, value FROM public.site_settings WHERE key IN ('internship_tracks', 'internship_config')`,
    ),
  ]);

  let savedTracks: Record<string, string[]> = {};
  let parsedConfig: Partial<InternshipConfig> = {};
  for (const row of settingsRes.rows) {
    try {
      if (row.key === 'internship_tracks' && row.value) savedTracks = JSON.parse(row.value);
      if (row.key === 'internship_config' && row.value) parsedConfig = JSON.parse(row.value);
    } catch {
      // ignore malformed JSON
    }
  }

  const cohorts =
    Array.isArray(parsedConfig.cohorts) && parsedConfig.cohorts.length > 0
      ? parsedConfig.cohorts.map((c) => sanitizePlainText(c, 80)).filter(Boolean)
      : [...DEFAULT_INTERNSHIP_CONFIG.cohorts];
  const activeCohort =
    sanitizePlainText(parsedConfig.activeCohort, 80) || cohorts[0] || 'Cohort 01';
  if (!cohorts.includes(activeCohort)) cohorts.unshift(activeCohort);
  const isOpen = typeof parsedConfig.isOpen === 'boolean' ? parsedConfig.isOpen : true;

  const tracksByWing: Record<string, string[]> = {
    Tect0nic:
      Array.isArray(savedTracks.Tect0nic) && savedTracks.Tect0nic.length > 0
        ? savedTracks.Tect0nic
        : DEFAULT_TRACKS_BY_WING.Tect0nic,
  };
  for (const w of wingsRes.rows) {
    const label = String(w.team_name || w.name || '').trim();
    if (!label) continue;
    const list = savedTracks[label];
    tracksByWing[label] =
      Array.isArray(list) && list.length > 0
        ? list
        : DEFAULT_TRACKS_BY_WING[label] || ['Software Engineering', 'R&D & Prototyping'];
  }

  const cohortSet = new Set<string>(cohorts);
  for (const row of internsRes.rows) {
    if (row.cohort) cohortSet.add(String(row.cohort));
  }

  const interns = internsRes.rows.map((r) => ({
    id: r.id,
    profile_slug: r.profile_slug || makeInternSlug(r.full_name, r.cohort),
    full_name: r.full_name,
    email: r.email,
    avatar_url: r.avatar_url,
    cohort: r.cohort,
  }));

  const reviews = internsRes.rows
    .filter((r) => typeof r.company_review === 'string' && r.company_review.trim().length > 0)
    .map((r) => ({
      id: r.id,
      profile_slug: r.profile_slug || makeInternSlug(r.full_name, r.cohort),
      full_name: r.full_name,
      avatar_url: r.avatar_url,
      cohort: r.cohort,
      wing: r.wing,
      track: r.track,
      role_title: r.role_title,
      company_review: r.company_review,
      company_review_updated_at: r.company_review_updated_at,
    }));

  return {
    ok: true,
    isOpen,
    activeCohort,
    cohorts: Array.from(cohortSet),
    interns,
    reviews,
    tracksByWing,
  };
}

internRouter.get('/internships/public', async (_req, res, next) => {
  try {
    if (publicCache && Date.now() < publicCache.expiresAt) {
      res.setHeader('Cache-Control', 'public, max-age=15, stale-while-revalidate=60');
      res.json(publicCache.data);
      return;
    }

    let payload: PublicInternshipsPayload;
    try {
      payload = await fetchPublicInternshipsPayload();
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === '42P01' || code === '42703') {
        await ensureInternTables();
        payload = await fetchPublicInternshipsPayload();
      } else {
        throw err;
      }
    }

    publicCache = { data: payload, expiresAt: Date.now() + 30_000 };
    res.setHeader('Cache-Control', 'public, max-age=15, stale-while-revalidate=60');
    res.json(payload);
  } catch (err) {
    next(err);
  }
});

internRouter.get('/internships/avatar/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).end();
      return;
    }
    const r = await pool.query(
      `SELECT avatar_url FROM public.intern_profiles WHERE id = $1 LIMIT 1`,
      [id],
    );
    const url = r.rows[0]?.avatar_url as string | null;
    if (!url) {
      res.status(404).end();
      return;
    }
    const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/.exec(url);
    if (match) {
      const buf = Buffer.from(match[2], 'base64');
      res.setHeader('Content-Type', match[1]);
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.send(buf);
      return;
    }
    res.redirect(302, url);
  } catch (err) {
    next(err);
  }
});

internRouter.get('/internships/media/:itemId', async (req, res, next) => {
  try {
    const itemId = Number(req.params.itemId);
    if (!Number.isInteger(itemId) || itemId <= 0) {
      res.status(400).end();
      return;
    }
    const r = await pool.query(
      `SELECT image_url FROM public.intern_showcase_items WHERE id = $1 LIMIT 1`,
      [itemId],
    );
    const url = r.rows[0]?.image_url as string | null;
    if (!url) {
      res.status(404).end();
      return;
    }
    const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/.exec(url);
    if (match) {
      const buf = Buffer.from(match[2], 'base64');
      res.setHeader('Content-Type', match[1]);
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.send(buf);
      return;
    }
    res.redirect(302, url);
  } catch (err) {
    next(err);
  }
});

internRouter.get('/internships/public/:id', async (req, res, next) => {
  try {
    const rawParam = sanitizePlainText(req.params.id, 100).toLowerCase();
    if (!rawParam) {
      res.status(400).json({ ok: false, error: 'Invalid intern identifier.' });
      return;
    }

    const cached = publicProfileCache.get(rawParam);
    if (cached && Date.now() < cached.expiresAt) {
      res.setHeader('Cache-Control', 'public, max-age=30, stale-while-revalidate=120');
      res.json(cached.data);
      return;
    }

    const isNumeric = /^\d+$/.test(rawParam);
    const selectSql = `SELECT id, profile_slug, full_name, email, phone,
                CASE WHEN avatar_url LIKE 'data:%' THEN ('/api/internships/avatar/' || id) ELSE avatar_url END AS avatar_url,
                COALESCE(NULLIF(cohort, ''), 'Cohort 01') AS cohort, wing, track, role_title, institution, portfolio_url,
                bio, skills, ai_overview, public_sections, company_review, company_review_updated_at
         FROM public.intern_profiles
         WHERE COALESCE(status, 'Active') = 'Active'`;

    const queryByIdentifier = async () => {
      if (isNumeric) {
        return pool.query(`${selectSql} AND id = $1 LIMIT 1`, [Number(rawParam)]);
      }
      const direct = await pool.query(`${selectSql} AND lower(profile_slug) = $1 LIMIT 1`, [
        rawParam,
      ]);
      if (direct.rows.length > 0) return direct;
      // Fallback for legacy rows before profile_slug was backfilled
      const allActive = await pool.query(selectSql);
      const matched = allActive.rows.find(
        (x) => makeInternSlug(x.full_name, x.cohort || 'Cohort 01') === rawParam,
      );
      return { rows: matched ? [matched] : [] };
    };

    let r;
    try {
      r = await queryByIdentifier();
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === '42P01' || code === '42703') {
        await ensureInternTables();
        r = await queryByIdentifier();
      } else {
        throw err;
      }
    }
    if (r.rows.length === 0) {
      res.status(404).json({ ok: false, error: 'Intern profile not found.' });
      return;
    }

    const row = r.rows[0];
    const pub = (row.public_sections && typeof row.public_sections === 'object'
      ? row.public_sections
      : {}) as Record<string, unknown>;
    const ai = (row.ai_overview && typeof row.ai_overview === 'object'
      ? row.ai_overview
      : {}) as Record<string, unknown>;

    const [itemsRes, recogRes] = await Promise.all([
      pool.query(
        `SELECT id, kind, title, subtitle, description,
                CASE WHEN image_url LIKE 'data:%' THEN ('/api/internships/media/' || id) ELSE image_url END AS image_url,
                link_url, tags, item_date, created_at
         FROM public.intern_showcase_items
         WHERE intern_id = $1 AND is_public = TRUE
         ORDER BY id DESC`,
        [row.id],
      ),
      pool.query(
        `SELECT id, kind, title, message, issued_by, badge_label, image_url, issued_at
         FROM public.intern_company_recognitions
         WHERE intern_id = $1
         ORDER BY issued_at DESC`,
        [row.id],
      ),
    ]);

    const skillsMap =
      pub.skillsMap && typeof pub.skillsMap === 'object'
        ? (pub.skillsMap as Record<string, boolean>)
        : null;
    const rawSkills = Array.isArray(row.skills) ? (row.skills as string[]) : [];
    const publicSkills = skillsMap
      ? rawSkills.filter((s) => skillsMap[s] === true)
      : pub.skills
        ? rawSkills
        : [];

    const rawProjects = Array.isArray(ai.projects)
      ? (ai.projects as Array<Record<string, unknown>>)
      : [];
    const publicProjects = rawProjects.filter((p) =>
      typeof p.is_public === 'boolean' ? p.is_public : Boolean(pub.projects),
    );

    const rawExp = Array.isArray(ai.experience)
      ? (ai.experience as Array<Record<string, unknown>>)
      : [];
    const publicExperience = rawExp.filter((ex) =>
      typeof ex.is_public === 'boolean' ? ex.is_public : Boolean(pub.experience),
    );

    const rawAiAch = Array.isArray(ai.achievements)
      ? (ai.achievements as Array<Record<string, unknown>>)
      : [];
    const publicAiAchievements = rawAiAch.filter((a) =>
      typeof a.is_public === 'boolean' ? a.is_public : Boolean(pub.achievements),
    );

    const publicShowcase = itemsRes.rows.filter((x) => x.kind !== 'achievement');
    const publicAchievements = itemsRes.rows.filter((x) => x.kind === 'achievement');

    const profileSlug = row.profile_slug || makeInternSlug(row.full_name, row.cohort || 'Cohort 01');
    const responsePayload = {
      ok: true,
      profile: {
        id: row.id,
        profile_slug: profileSlug,
        full_name: row.full_name,
        email: row.email,
        avatar_url: row.avatar_url,
        cohort: row.cohort || 'Cohort 01',
        wing: row.wing,
        track: row.track,
        role_title: row.role_title,
        phone: pub.phone ? row.phone : null,
        institution: pub.institution ? row.institution : null,
        portfolio_url: pub.portfolio_url ? row.portfolio_url : null,
        bio: pub.bio ? row.bio || '' : null,
        skills: publicSkills.length > 0 ? publicSkills : null,
        projects: publicProjects.length > 0 ? publicProjects : null,
        experience: publicExperience.length > 0 ? publicExperience : null,
        aiAchievements: publicAiAchievements.length > 0 ? publicAiAchievements : null,
        showcaseItems: publicShowcase,
        achievementItems: publicAchievements,
        // Mandatory Company-issued recognitions & Tect0nic Journey Review
        companyRecognitions: recogRes.rows,
        companyReview: row.company_review || null,
        companyReviewUpdatedAt: row.company_review_updated_at || null,
      },
    };
    const expiresAt = Date.now() + 60_000;
    publicProfileCache.set(rawParam, { data: responsePayload, expiresAt });
    publicProfileCache.set(profileSlug.toLowerCase(), { data: responsePayload, expiresAt });
    publicProfileCache.set(String(row.id), { data: responsePayload, expiresAt });
    res.setHeader('Cache-Control', 'public, max-age=30, stale-while-revalidate=120');
    res.json(responsePayload);
  } catch (err) {
    next(err);
  }
});

// ─── Public Internship Admission Application ─────────────────────────────────

internRouter.post('/internships/apply', async (req, res, next) => {
  try {
    await ensureInternTables();
    const config = await getInternshipConfig();
    if (!config.isOpen) {
      res.status(403).json({
        ok: false,
        error: 'Internship applications are currently closed by administration.',
      });
      return;
    }

    const b = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const fullName = sanitizePlainText(b.fullName, 120);
    const email = sanitizePlainText(b.email, 160).toLowerCase();
    const phone = sanitizePlainText(b.phone, 32);
    const address = sanitizePlainText(b.address, 240);
    const dateOfBirth = sanitizePlainText(b.dateOfBirth, 32);
    const bloodGroup = sanitizePlainText(b.bloodGroup, 12);
    const nidOrBirthCert = sanitizePlainText(b.nidOrBirthCert, 64);
    const fatherName = sanitizePlainText(b.fatherName, 120);
    const fatherOccupation = sanitizePlainText(b.fatherOccupation, 120);
    const fatherPhone = sanitizePlainText(b.fatherPhone, 32);
    const fatherNid = sanitizePlainText(b.fatherNid, 64);
    const motherName = sanitizePlainText(b.motherName, 120);
    const motherOccupation = sanitizePlainText(b.motherOccupation, 120);
    const motherPhone = sanitizePlainText(b.motherPhone, 32);
    const motherNid = sanitizePlainText(b.motherNid, 64);
    const institution = sanitizePlainText(b.institution, 160);
    const department = sanitizePlainText(b.department, 120);
    const cohort = sanitizePlainText(b.cohort, 80) || config.activeCohort;
    const preferredWing = sanitizePlainText(b.preferredWing, 80) || 'Tect0nic';
    const track = sanitizePlainText(b.track, 80) || 'Full-Stack Product Engineering';
    const portfolioUrl = safeUrl(b.portfolioUrl);
    const attachmentUrl = safeUrl(b.attachmentUrl, true);
    const attachmentName = sanitizePlainText(b.attachmentName, 120);
    const photoUrl = safePhotoUrl(b.photoUrl);
    const interestKeywords = sanitizePlainText(b.interestKeywords, 120);
    const motivation = sanitizePlainText(b.motivation, 2000);

    if (fullName.length < 2) {
      res.status(400).json({ ok: false, error: 'Full name is required.' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      res.status(400).json({ ok: false, error: 'Valid email address is required.' });
      return;
    }
    if (phone.length < 6) {
      res.status(400).json({ ok: false, error: 'Valid contact / WhatsApp number is required.' });
      return;
    }
    if (!dateOfBirth) {
      res.status(400).json({ ok: false, error: 'Date of birth is required.' });
      return;
    }
    if (!bloodGroup) {
      res.status(400).json({ ok: false, error: 'Blood group is required.' });
      return;
    }
    if (nidOrBirthCert.length < 5) {
      res.status(400).json({
        ok: false,
        error: 'NID or Birth Certificate number is required for safety verification.',
      });
      return;
    }
    if (fatherName.length < 2 || fatherOccupation.length < 2 || fatherPhone.length < 6) {
      res.status(400).json({
        ok: false,
        error: "Father's name, occupation, and contact number are required.",
      });
      return;
    }
    if (motherName.length < 2 || motherOccupation.length < 2 || motherPhone.length < 6) {
      res.status(400).json({
        ok: false,
        error: "Mother's name, occupation, and contact number are required.",
      });
      return;
    }
    if (interestKeywords.length < 2) {
      res.status(400).json({
        ok: false,
        error: 'Please enter 2-3 words describing why you want to join.',
      });
      return;
    }
    if (motivation.length < 10) {
      res.status(400).json({
        ok: false,
        error: 'Please share a brief note about your skills & goals (min 10 chars).',
      });
      return;
    }

    const tempRef = `INT-${new Date().getFullYear()}-${crypto.randomInt(1000, 9999)}`;
    const inserted = await pool.query(
      `INSERT INTO public.internship_applications
        (reference_code, full_name, email, phone, address, date_of_birth, blood_group, nid_or_birth_cert,
         father_name, father_occupation, father_phone, father_nid,
         mother_name, mother_occupation, mother_phone, mother_nid,
         institution, department, cohort, preferred_wing, track, portfolio_url, attachment_url, attachment_name,
         interest_keywords, motivation, photo_url, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26, $27, 'Pending')
       RETURNING id, reference_code, full_name, email, phone, cohort, preferred_wing, track, attachment_name, status, created_at`,
      [
        tempRef,
        fullName,
        email,
        phone,
        address || null,
        dateOfBirth,
        bloodGroup,
        nidOrBirthCert,
        fatherName,
        fatherOccupation,
        fatherPhone,
        fatherNid || null,
        motherName,
        motherOccupation,
        motherPhone,
        motherNid || null,
        institution || null,
        department || null,
        cohort,
        preferredWing,
        track,
        portfolioUrl || null,
        attachmentUrl || null,
        attachmentName || null,
        interestKeywords,
        motivation,
        photoUrl || null,
      ],
    );

    await createNotification({
      audience: 'admin',
      title: `New internship application — ${fullName}`,
      body: `${track} · ${preferredWing} · ${cohort}`,
      link: '/login',
    });

    res.status(201).json({
      ok: true,
      application: inserted.rows[0],
    });
  } catch (err) {
    next(err);
  }
});

// ─── Intern Self-Activation (Email + Approved Reference Code -> Set Password) ─

internRouter.post('/auth/intern-activate', loginRateLimiter, async (req, res, next) => {
  try {
    await ensureInternTables();
    const b = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const email = sanitizePlainText(b.email, 160).toLowerCase();
    const referenceCode = sanitizePlainText(b.referenceCode, 40).toUpperCase();
    const newPassword = typeof b.password === 'string' ? b.password : '';

    if (!email || !referenceCode || newPassword.length < 6) {
      res.status(400).json({
        ok: false,
        error: 'Email, Admission Reference Code, and a password (min 6 chars) are required.',
      });
      return;
    }

    const ip = clientIp(req);
    const lock = await checkLoginLock(email, ip);
    if (lock.locked) {
      res.status(429).json({
        ok: false,
        error: `Too many failed attempts. Try again in ${lock.retryAfterMinutes} minute${lock.retryAfterMinutes === 1 ? '' : 's'}.`,
        retryAfterMinutes: lock.retryAfterMinutes,
      });
      return;
    }

    const appRes = await pool.query(
      `SELECT * FROM public.internship_applications WHERE lower(email) = $1 AND upper(reference_code) = $2 LIMIT 1`,
      [email, referenceCode],
    );
    const appRow = appRes.rows[0];
    if (!appRow || appRow.status !== 'Approved') {
      await recordLoginAttempt(email, ip, false);
      res.status(403).json({
        ok: false,
        error: 'Application not found or not yet approved by an administrator.',
      });
      return;
    }

    const hash = await bcrypt.hash(newPassword, 10);
    const existingIntern = await pool.query(
      `SELECT * FROM public.intern_profiles WHERE lower(email) = $1 LIMIT 1`,
      [email],
    );

    let internRow;
    if (existingIntern.rows.length > 0) {
      const upd = await pool.query(
        `UPDATE public.intern_profiles SET password_hash = $2, last_login = NOW() WHERE id = $1 RETURNING *`,
        [existingIntern.rows[0].id, hash],
      );
      internRow = upd.rows[0];
    } else {
      const countRes = await pool.query(`SELECT COUNT(*)::int AS cnt FROM public.intern_profiles`);
      const nextNum = (countRes.rows[0]?.cnt || 0) + 1;
      const internCode = `TEC-INT-${String(nextNum).padStart(3, '0')}`;
      const username = makeUsername(appRow.full_name, nextNum);

      const ins = await pool.query(
        `INSERT INTO public.intern_profiles
          (intern_code, username, full_name, email, phone, password_hash, wing, track, institution, portfolio_url, application_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
         RETURNING *`,
        [
          internCode,
          username,
          appRow.full_name,
          email,
          appRow.phone,
          hash,
          appRow.preferred_wing,
          appRow.track,
          appRow.institution,
          appRow.portfolio_url,
          appRow.id,
        ],
      );
      internRow = ins.rows[0];
    }

    const token = signSessionToken({
      uid: internRow.id,
      email: internRow.email,
      name: internRow.full_name,
      role: 'intern',
    });
    setSessionCookie(res, token);
    res.json({
      ok: true,
      user: {
        id: internRow.id,
        email: internRow.email,
        name: internRow.full_name,
        role: 'intern',
      },
    });
  } catch (err) {
    next(err);
  }
});

// ─── Intern Portal Self-Service (/api/intern/me) ─────────────────────────────

function getInternSession(req: AuthenticatedRequest, res: Response) {
  const cookies = parseCookieHeader(req.headers.cookie);
  const session = verifySessionToken(cookies[SESSION_COOKIE_NAME]);
  if (!session || session.role !== 'intern') {
    res.status(401).json({ ok: false, error: 'Intern authentication required.' });
    return null;
  }
  return session;
}

const INTERN_SELECT_COLS = `
  id, intern_code, username, profile_slug, full_name, email, phone, wing, track, cohort,
  institution, portfolio_url, avatar_url, bio, skills, cv_name, ai_overview,
  public_sections, company_review, company_review_updated_at,
  role_title, status, created_at, last_login
`;

internRouter.get('/intern/me', async (req: AuthenticatedRequest, res: Response, next) => {
  try {
    await ensureInternTables();
    const session = getInternSession(req, res);
    if (!session) return;

    const [r, itemsRes, recogRes, docsRes, notifRes] = await Promise.all([
      pool.query(
        `SELECT ${INTERN_SELECT_COLS} FROM public.intern_profiles WHERE id = $1 LIMIT 1`,
        [session.uid],
      ),
      pool.query(
        `SELECT id, intern_id, kind, title, subtitle, description, image_url, link_url, tags, item_date, is_public, created_at
         FROM public.intern_showcase_items
         WHERE intern_id = $1
         ORDER BY id DESC`,
        [session.uid],
      ),
      pool.query(
        `SELECT id, intern_id, kind, title, message, issued_by, badge_label, image_url, issued_at
         FROM public.intern_company_recognitions
         WHERE intern_id = $1
         ORDER BY issued_at DESC`,
        [session.uid],
      ),
      pool.query(
        `SELECT id, intern_id, kind, title, body, file_url, file_name, issued_by, issued_at
         FROM public.intern_documents
         WHERE intern_id = $1
         ORDER BY issued_at DESC`,
        [session.uid],
      ),
      pool.query(
        `SELECT id, title, body, link, is_read, created_at
         FROM public.notifications
         WHERE audience = 'intern' AND intern_id = $1
         ORDER BY created_at DESC
         LIMIT 30`,
        [session.uid],
      ),
    ]);

    if (r.rows.length === 0) {
      clearSessionCookie(res);
      res.status(404).json({ ok: false, error: 'Intern profile not found.' });
      return;
    }
    res.json({
      ok: true,
      profile: r.rows[0],
      showcaseItems: itemsRes.rows,
      companyRecognitions: recogRes.rows,
      documents: docsRes.rows,
      notifications: notifRes.rows,
    });
  } catch (err) {
    next(err);
  }
});

internRouter.post(
  '/intern/notifications/read',
  async (req: AuthenticatedRequest, res: Response, next) => {
    try {
      await ensureInternTables();
      const session = getInternSession(req, res);
      if (!session) return;
      await pool.query(
        `UPDATE public.notifications SET is_read = true
          WHERE audience = 'intern' AND intern_id = $1 AND is_read = false`,
        [session.uid],
      );
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  },
);

internRouter.get('/admin/notifications', requireAdminAuth, async (_req, res, next) => {
  try {
    await ensureInternTables();
    const notifRes = await pool.query(
      `SELECT id, title, body, link, is_read, created_at
         FROM public.notifications
        WHERE audience = 'admin'
        ORDER BY created_at DESC
        LIMIT 30`,
    );
    res.json({
      ok: true,
      notifications: notifRes.rows,
      unread: notifRes.rows.filter((n) => !n.is_read).length,
    });
  } catch (err) {
    next(err);
  }
});

internRouter.post('/admin/notifications/read', requireAdminAuth, async (_req, res, next) => {
  try {
    await ensureInternTables();
    await pool.query(
      `UPDATE public.notifications SET is_read = true WHERE audience = 'admin' AND is_read = false`,
    );
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

internRouter.put('/intern/me', async (req: AuthenticatedRequest, res: Response, next) => {
  try {
    await ensureInternTables();
    const session = getInternSession(req, res);
    if (!session) return;

    const b = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const phone = sanitizePlainText(b.phone, 32);
    const institution = typeof b.institution === 'string' ? sanitizePlainText(b.institution, 160) : undefined;
    const portfolioUrl = safeUrl(b.portfolio_url);
    const avatarUrl = safeUrl(b.avatar_url, true);
    const bio = typeof b.bio === 'string' ? sanitizePlainText(b.bio, 1500) : undefined;
    const companyReview =
      typeof b.company_review === 'string' ? sanitizePlainText(b.company_review, 2000) : undefined;
    const skills = Array.isArray(b.skills)
      ? b.skills.map((s) => sanitizePlainText(s, 50)).filter(Boolean).slice(0, 30)
      : undefined;

    let publicSections: Record<string, unknown> | undefined;
    if (b.public_sections && typeof b.public_sections === 'object') {
      const ps = b.public_sections as Record<string, unknown>;
      const rawMap =
        ps.skillsMap && typeof ps.skillsMap === 'object'
          ? (ps.skillsMap as Record<string, unknown>)
          : undefined;
      const skillsMap: Record<string, boolean> = {};
      if (rawMap) {
        for (const [k, v] of Object.entries(rawMap)) {
          const key = sanitizePlainText(k, 50);
          if (key) skillsMap[key] = Boolean(v);
        }
      }
      publicSections = {
        bio: Boolean(ps.bio),
        phone: Boolean(ps.phone),
        institution: Boolean(ps.institution),
        portfolio_url: Boolean(ps.portfolio_url),
        skills: Boolean(ps.skills),
        projects: Boolean(ps.projects),
        experience: Boolean(ps.experience),
        showcase: Boolean(ps.showcase),
        achievements: Boolean(ps.achievements),
        ...(rawMap ? { skillsMap } : {}),
      };
    }

    const aiOverview =
      b.ai_overview && typeof b.ai_overview === 'object'
        ? JSON.stringify(b.ai_overview)
        : null;

    const newPassword = typeof b.newPassword === 'string' ? b.newPassword : '';

    if (newPassword && newPassword.length < 6) {
      res.status(400).json({ ok: false, error: 'New password must be at least 6 characters.' });
      return;
    }

    const passwordHash = newPassword ? await bcrypt.hash(newPassword, 10) : null;

    await pool.query(
      `UPDATE public.intern_profiles
       SET phone = $2,
           institution = COALESCE($3, institution),
           portfolio_url = $4,
           avatar_url = COALESCE($5, avatar_url),
           bio = COALESCE($6, bio),
           skills = COALESCE($7::jsonb, skills),
           public_sections = COALESCE($8::jsonb, public_sections),
           ai_overview = COALESCE($9::jsonb, ai_overview),
           company_review = COALESCE($10, company_review),
           company_review_updated_at = CASE WHEN $10 IS NOT NULL THEN NOW() ELSE company_review_updated_at END,
           password_hash = COALESCE($11, password_hash)
       WHERE id = $1`,
      [
        session.uid,
        phone || null,
        institution !== undefined ? institution || null : null,
        portfolioUrl || null,
        avatarUrl || null,
        bio !== undefined ? bio : null,
        skills !== undefined ? JSON.stringify(skills) : null,
        publicSections !== undefined ? JSON.stringify(publicSections) : null,
        aiOverview,
        companyReview !== undefined ? companyReview : null,
        passwordHash,
      ],
    );

    const updated = await pool.query(
      `SELECT ${INTERN_SELECT_COLS} FROM public.intern_profiles WHERE id = $1`,
      [session.uid],
    );
    invalidatePublicInternshipsCache();
    res.json({ ok: true, profile: updated.rows[0] });
  } catch (err) {
    next(err);
  }
});

// Hosted uploads: images are processed small in the browser; documents up
// to 15MB arrive chunked (serverless body limit) and land on Urban Cloud
// or the local media store. Intern surface needs an intern session; the
// public surface (internship CV attach) is rate-limited + type-allowlisted.
const internUploadSurface = {
  ownerKey: (req: AuthenticatedRequest) => {
    const cookies = parseCookieHeader(req.headers.cookie);
    const session = verifySessionToken(cookies[SESSION_COOKIE_NAME]);
    return `intern:${session?.uid ?? 'anon'}`;
  },
};
const requireInternUpload = (req: AuthenticatedRequest, res: Response, next: () => void) => {
  if (!getInternSession(req, res)) return;
  next();
};
internRouter.post('/intern/upload', requireInternUpload, makeUploadHandler(internUploadSurface));
internRouter.post('/intern/upload/chunk', requireInternUpload, makeUploadChunkHandler(internUploadSurface));

const publicUploadSurface = {
  ownerKey: (req: { ip?: string }) => `public:${req.ip || 'unknown'}`,
  allowedTypes: PUBLIC_UPLOAD_ALLOWED_TYPES,
};
internRouter.post('/public/upload', contactRateLimiter, makeUploadHandler(publicUploadSurface));
internRouter.post('/public/upload/chunk', contactRateLimiter, makeUploadChunkHandler(publicUploadSurface));

internRouter.post('/intern/analyze-cv', async (req: AuthenticatedRequest, res: Response, next) => {
  try {
    await ensureInternTables();
    const session = getInternSession(req, res);
    if (!session) return;

    const b = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    let fileDataUrl = safeUrl(b.fileDataUrl, true);
    let fileName = sanitizePlainText(b.fileName, 140) || 'cv.pdf';
    // Large CVs are hosted first (chunked upload) and analyzed by URL:
    // fetch only from our own media store or Urban Cloud, never arbitrary.
    const fileUrl = safeUrl(b.fileUrl);
    if (!fileDataUrl && fileUrl) {
      const mediaMatch = /^\/api\/media\/([a-f0-9]{64})$/.exec(fileUrl);
      const cloudMatch = /^https?:\/\/osama\.totalh\.net\/files\//.test(fileUrl);
      if (mediaMatch) {
        const { fetchMedia } = await import('./mediaStore.js');
        const media = await fetchMedia(mediaMatch[1]);
        if (media) {
          fileDataUrl = `data:${media.contentType};base64,${media.bytes.toString('base64')}`;
        }
      } else if (cloudMatch) {
        const fetched = await fetch(fileUrl).catch(() => null);
        if (fetched?.ok) {
          const buf = Buffer.from(await fetched.arrayBuffer());
          if (buf.length <= 15 * 1024 * 1024) {
            const mime = fetched.headers.get('content-type') || 'application/pdf';
            fileDataUrl = `data:${mime};base64,${buf.toString('base64')}`;
          }
        }
      }
      if (fileDataUrl) {
        // Store the hosted URL on the profile, not the bulky data URL.
        (b as Record<string, unknown>).__hostedCvUrl = fileUrl;
      }
    }

    if (!fileDataUrl) {
      const existing = await pool.query(
        `SELECT cv_url, cv_name FROM public.intern_profiles WHERE id = $1 LIMIT 1`,
        [session.uid],
      );
      fileDataUrl = existing.rows[0]?.cv_url || '';
      fileName = existing.rows[0]?.cv_name || fileName;
    }

    if (!fileDataUrl) {
      res.status(400).json({ ok: false, error: 'Please upload a CV file (PDF, DOCX, TXT, or Image).' });
      return;
    }

    let parsed;
    try {
      parsed = await analyzeCvWithGemini(fileDataUrl, fileName);
    } catch (aiErr) {
      const msg = aiErr instanceof Error ? aiErr.message : 'Gemini CV analysis failed.';
      const statusCode = msg.includes('GEMINI_API_KEY') ? 503 : 422;
      res.status(statusCode).json({ ok: false, error: msg });
      return;
    }

    await pool.query(
      `UPDATE public.intern_profiles
       SET cv_url = $2,
           cv_name = $3,
           bio = COALESCE(NULLIF($4, ''), bio),
           skills = CASE WHEN jsonb_array_length($5::jsonb) > 0 THEN $5::jsonb ELSE skills END,
           institution = COALESCE(NULLIF(institution, ''), NULLIF($6, '')),
           portfolio_url = COALESCE(NULLIF(portfolio_url, ''), NULLIF($7, '')),
           ai_overview = $8::jsonb
       WHERE id = $1`,
      [
        session.uid,
        (b as Record<string, unknown>).__hostedCvUrl || fileDataUrl,
        fileName,
        parsed.bio,
        JSON.stringify(parsed.skills),
        parsed.institution || '',
        parsed.portfolio_url || '',
        JSON.stringify(parsed),
      ],
    );

    const updated = await pool.query(
      `SELECT ${INTERN_SELECT_COLS} FROM public.intern_profiles WHERE id = $1`,
      [session.uid],
    );
    res.json({ ok: true, profile: updated.rows[0], analysis: parsed });
  } catch (err) {
    next(err);
  }
});

internRouter.post('/intern/showcase', async (req: AuthenticatedRequest, res: Response, next) => {
  try {
    await ensureInternTables();
    const session = getInternSession(req, res);
    if (!session) return;

    const b = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const kind = b.kind === 'achievement' ? 'achievement' : 'showcase';
    const title = sanitizePlainText(b.title, 140);
    const subtitle = sanitizePlainText(b.subtitle, 160);
    const description = sanitizePlainText(b.description, 1500);
    const imageUrl = safeUrl(b.image_url, true);
    const linkUrl = safeUrl(b.link_url);
    const itemDate = sanitizePlainText(b.item_date, 40);
    const tags = Array.isArray(b.tags)
      ? b.tags.map((t) => sanitizePlainText(t, 40)).filter(Boolean).slice(0, 8)
      : [];
    const isPublic = Boolean(b.is_public);

    if (title.length < 2) {
      res.status(400).json({ ok: false, error: 'Title is required.' });
      return;
    }

    const ins = await pool.query(
      `INSERT INTO public.intern_showcase_items
        (intern_id, kind, title, subtitle, description, image_url, link_url, tags, item_date, is_public)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9, $10)
       RETURNING *`,
      [
        session.uid,
        kind,
        title,
        subtitle || null,
        description || null,
        imageUrl || null,
        linkUrl || null,
        JSON.stringify(tags),
        itemDate || null,
        isPublic,
      ],
    );
    invalidatePublicInternshipsCache();
    res.status(201).json({ ok: true, item: ins.rows[0] });
  } catch (err) {
    next(err);
  }
});

internRouter.patch('/intern/showcase/:itemId', async (req: AuthenticatedRequest, res: Response, next) => {
  try {
    await ensureInternTables();
    const session = getInternSession(req, res);
    if (!session) return;

    const itemId = Number(req.params.itemId);
    if (!Number.isInteger(itemId) || itemId <= 0) {
      res.status(400).json({ ok: false, error: 'Invalid item ID.' });
      return;
    }

    const b = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const isPublic = typeof b.is_public === 'boolean' ? b.is_public : null;
    const title = typeof b.title === 'string' ? sanitizePlainText(b.title, 140) : null;
    const description =
      typeof b.description === 'string' ? sanitizePlainText(b.description, 1500) : null;

    const upd = await pool.query(
      `UPDATE public.intern_showcase_items
       SET is_public = COALESCE($3, is_public),
           title = COALESCE(NULLIF($4, ''), title),
           description = COALESCE($5, description)
       WHERE id = $1 AND intern_id = $2
       RETURNING *`,
      [itemId, session.uid, isPublic, title, description],
    );
    if (upd.rows.length === 0) {
      res.status(404).json({ ok: false, error: 'Showcase item not found.' });
      return;
    }
    invalidatePublicInternshipsCache();
    res.json({ ok: true, item: upd.rows[0] });
  } catch (err) {
    next(err);
  }
});

internRouter.delete('/intern/showcase/:itemId', async (req: AuthenticatedRequest, res: Response, next) => {
  try {
    await ensureInternTables();
    const session = getInternSession(req, res);
    if (!session) return;

    const itemId = Number(req.params.itemId);
    const del = await pool.query(
      `DELETE FROM public.intern_showcase_items WHERE id = $1 AND intern_id = $2 RETURNING id`,
      [itemId, session.uid],
    );
    if (del.rows.length === 0) {
      res.status(404).json({ ok: false, error: 'Showcase item not found.' });
      return;
    }
    invalidatePublicInternshipsCache();
    res.json({ ok: true, deletedId: itemId });
  } catch (err) {
    next(err);
  }
});

// ─── Admin: Create & Delete Wings ────────────────────────────────────────────

internRouter.post('/admin/wings', requireAdminAuth, async (req, res, next) => {
  try {
    const b = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const teamName = sanitizePlainText(b.team_name || b.name, 80);
    if (!teamName) {
      res.status(400).json({ ok: false, error: 'Wing name is required.' });
      return;
    }
    const slugBase = teamName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const slug = sanitizePlainText(b.slug, 60) || `${slugBase}-${Date.now().toString().slice(-4)}`;
    const tagline = sanitizePlainText(b.team_subtitle || b.tagline, 120) || 'Specialized Wing';
    const purpose =
      sanitizePlainText(b.team_purpose || b.description, 1500) ||
      `${teamName} is an engineering wing within Tect0nic.`;
    const techStack = Array.isArray(b.tech_stack)
      ? b.tech_stack.map((x) => sanitizePlainText(x, 40)).filter(Boolean)
      : ['TypeScript', 'Node.js'];
    const features = Array.isArray(b.features)
      ? b.features.map((x) => sanitizePlainText(x, 80)).filter(Boolean)
      : ['Custom Engineering', 'R&D'];

    const ins = await pool.query(
      `INSERT INTO public.wings
        (slug, name, tagline, description, icon_name, color_theme, tech_stack, features, team_name, team_subtitle, team_purpose, team_timeline, team_achievements)
       VALUES ($1, $2, $3, $4, 'Code', 'text-cyan-500', $5::jsonb, $6::jsonb, $7, $8, $9, '[]'::jsonb, '[]'::jsonb)
       RETURNING *`,
      [
        slug,
        teamName,
        tagline,
        purpose,
        JSON.stringify(techStack),
        JSON.stringify(features),
        teamName,
        tagline,
        purpose,
      ],
    );

    res.status(201).json({ ok: true, wing: ins.rows[0] });
  } catch (err) {
    next(err);
  }
});

internRouter.delete('/admin/wings/:id', requireAdminAuth, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ ok: false, error: 'Invalid wing ID.' });
      return;
    }
    const del = await pool.query(`DELETE FROM public.wings WHERE id = $1 RETURNING id`, [id]);
    if (del.rows.length === 0) {
      res.status(404).json({ ok: false, error: 'Wing not found.' });
      return;
    }
    res.json({ ok: true, deletedId: id });
  } catch (err) {
    next(err);
  }
});

// ─── Admin: Internship Applications & Intern Accounts ────────────────────────

internRouter.get('/admin/internships', requireAdminAuth, async (_req, res, next) => {
  try {
    await ensureInternTables();
    const [apps, interns, tracksByWing, config, recognitions, documents] = await Promise.all([
      pool.query(`SELECT * FROM public.internship_applications ORDER BY created_at DESC LIMIT 100`),
      pool.query(
        `SELECT id, intern_code, username, full_name, email, phone, wing, track, COALESCE(NULLIF(cohort, ''), 'Cohort 01') AS cohort, institution, portfolio_url, avatar_url, role_title, status, application_id, created_at, last_login
         FROM public.intern_profiles
         ORDER BY id DESC`,
      ),
      getTracksByWing(),
      getInternshipConfig(),
      pool.query(`SELECT * FROM public.intern_company_recognitions ORDER BY issued_at DESC`),
      pool.query(`SELECT * FROM public.intern_documents ORDER BY issued_at DESC`),
    ]);
    res.json({
      ok: true,
      applications: apps.rows,
      interns: interns.rows,
      tracksByWing,
      config,
      recognitions: recognitions.rows,
      documents: documents.rows,
    });
  } catch (err) {
    next(err);
  }
});

internRouter.put('/admin/internships/config', requireAdminAuth, async (req, res, next) => {
  try {
    await ensureInternTables();
    const b = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const current = await getInternshipConfig();
    const saved = await saveInternshipConfig({
      isOpen: typeof b.isOpen === 'boolean' ? b.isOpen : current.isOpen,
      activeCohort:
        typeof b.activeCohort === 'string' && b.activeCohort.trim()
          ? b.activeCohort.trim()
          : current.activeCohort,
      cohorts: Array.isArray(b.cohorts) ? (b.cohorts as string[]) : current.cohorts,
    });
    res.json({ ok: true, config: saved });
  } catch (err) {
    next(err);
  }
});


// Rename a cohort everywhere it is stored as text (config + profiles +
// applications), so renaming "Cohort 01" never orphans existing interns.
internRouter.post('/admin/internships/cohorts/rename', requireAdminAuth, async (req, res, next) => {
  try {
    await ensureInternTables();
    const b = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const from = sanitizePlainText(b.from, 80);
    const to = sanitizePlainText(b.to, 80);
    if (!from || !to) {
      res.status(400).json({ ok: false, error: 'Both current and new cohort names are required.' });
      return;
    }
    const current = await getInternshipConfig();
    if (!current.cohorts.includes(from)) {
      res.status(404).json({ ok: false, error: 'Cohort not found.' });
      return;
    }
    if (to !== from && current.cohorts.includes(to)) {
      res.status(409).json({ ok: false, error: 'A cohort with that name already exists.' });
      return;
    }
    const saved = await saveInternshipConfig({
      isOpen: current.isOpen,
      activeCohort: current.activeCohort === from ? to : current.activeCohort,
      cohorts: current.cohorts.map((c) => (c === from ? to : c)),
    });
    const profiles = await pool.query(
      `UPDATE public.intern_profiles SET cohort = $1 WHERE cohort = $2`,
      [to, from],
    );
    const applications = await pool
      .query(`UPDATE public.internship_applications SET cohort = $1 WHERE cohort = $2`, [to, from])
      .catch(() => ({ rowCount: 0 }));
    res.json({
      ok: true,
      config: saved,
      updatedInterns: profiles.rowCount || 0,
      updatedApplications: applications.rowCount || 0,
    });
  } catch (err) {
    next(err);
  }
});

// Delete a cohort only when nobody is in it; otherwise rename/reassign first.
internRouter.post('/admin/internships/cohorts/delete', requireAdminAuth, async (req, res, next) => {
  try {
    await ensureInternTables();
    const b = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const name = sanitizePlainText(b.name, 80);
    const current = await getInternshipConfig();
    if (!name || !current.cohorts.includes(name)) {
      res.status(404).json({ ok: false, error: 'Cohort not found.' });
      return;
    }
    if (current.cohorts.length <= 1) {
      res.status(400).json({ ok: false, error: 'At least one cohort must remain.' });
      return;
    }
    const countRes = await pool.query(
      `SELECT COUNT(*)::int AS cnt FROM public.intern_profiles WHERE cohort = $1`,
      [name],
    );
    if ((countRes.rows[0]?.cnt || 0) > 0) {
      res.status(409).json({
        ok: false,
        error: `${countRes.rows[0].cnt} intern(s) are in this cohort. Rename it or move them first.`,
      });
      return;
    }
    const cohorts = current.cohorts.filter((c) => c !== name);
    const saved = await saveInternshipConfig({
      isOpen: current.isOpen,
      activeCohort: current.activeCohort === name ? cohorts[0] : current.activeCohort,
      cohorts,
    });
    res.json({ ok: true, config: saved });
  } catch (err) {
    next(err);
  }
});

internRouter.put('/admin/internships/tracks', requireAdminAuth, async (req, res, next) => {
  try {
    await ensureInternTables();
    const b = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const rawMap = (b.tracksByWing && typeof b.tracksByWing === 'object'
      ? b.tracksByWing
      : {}) as Record<string, unknown>;

    const cleaned: Record<string, string[]> = {};
    for (const [wingName, list] of Object.entries(rawMap)) {
      const key = sanitizePlainText(wingName, 80);
      if (!key || !Array.isArray(list)) continue;
      const tracks = list.map((t) => sanitizePlainText(t, 80)).filter(Boolean);
      if (tracks.length > 0) cleaned[key] = tracks;
    }

    const existing = await pool.query(
      `SELECT id FROM public.site_settings WHERE key = 'internship_tracks' LIMIT 1`,
    );
    if (existing.rows.length > 0) {
      await pool.query(
        `UPDATE public.site_settings SET value = $1, updated_at = NOW() WHERE key = 'internship_tracks'`,
        [JSON.stringify(cleaned)],
      );
    } else {
      await pool.query(
        `INSERT INTO public.site_settings (key, value, type, description) VALUES ('internship_tracks', $1, 'json', 'Per-wing engineering tracks for internship admission')`,
        [JSON.stringify(cleaned)],
      );
    }

    invalidatePublicInternshipsCache();
    const merged = await getTracksByWing();
    res.json({ ok: true, tracksByWing: merged });
  } catch (err) {
    next(err);
  }
});

internRouter.post(
  '/admin/internships/:id/approve',
  requireAdminAuth,
  async (req, res, next) => {
    try {
      await ensureInternTables();
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ ok: false, error: 'Invalid application ID.' });
        return;
      }

      const appRes = await pool.query(
        `UPDATE public.internship_applications SET status = 'Approved' WHERE id = $1 RETURNING *`,
        [id],
      );
      const appRow = appRes.rows[0];
      if (!appRow) {
        res.status(404).json({ ok: false, error: 'Application not found.' });
        return;
      }

      const b = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
      const customPassword = typeof b.password === 'string' && b.password.length >= 6 ? b.password : '';
      const plainPassword = customPassword || generateTempPassword();
      const hash = await bcrypt.hash(plainPassword, 10);

      const existing = await pool.query(
        `SELECT * FROM public.intern_profiles WHERE lower(email) = lower($1) LIMIT 1`,
        [appRow.email],
      );

      let internRow;
      const targetCohort = appRow.cohort || 'Cohort 01';
      if (existing.rows.length > 0) {
        const slug =
          existing.rows[0].profile_slug ||
          (await ensureUniqueInternSlug(appRow.full_name, targetCohort, existing.rows[0].id));
        const upd = await pool.query(
          `UPDATE public.intern_profiles SET password_hash = $2, status = 'Active', cohort = COALESCE(NULLIF($3, ''), cohort), profile_slug = COALESCE(profile_slug, $4), avatar_url = COALESCE(avatar_url, $5) WHERE id = $1
           RETURNING id, intern_code, username, profile_slug, full_name, email, phone, wing, track, cohort, role_title, status`,
          [existing.rows[0].id, hash, targetCohort, slug, appRow.photo_url || null],
        );
        internRow = upd.rows[0];
      } else {
        const countRes = await pool.query(`SELECT COUNT(*)::int AS cnt FROM public.intern_profiles`);
        const nextNum = (countRes.rows[0]?.cnt || 0) + 1;
        const internCode = `TEC-INT-${String(nextNum).padStart(3, '0')}`;
        const username = makeUsername(appRow.full_name, nextNum);
        const profileSlug = await ensureUniqueInternSlug(appRow.full_name, targetCohort);

        const ins = await pool.query(
          `INSERT INTO public.intern_profiles
            (intern_code, username, profile_slug, full_name, email, phone, password_hash, wing, track, cohort, institution, portfolio_url, application_id, avatar_url)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
           RETURNING id, intern_code, username, profile_slug, full_name, email, phone, wing, track, cohort, role_title, status`,
          [
            internCode,
            username,
            profileSlug,
            appRow.full_name,
            appRow.email.toLowerCase(),
            appRow.phone,
            hash,
            appRow.preferred_wing,
            appRow.track,
            targetCohort,
            appRow.institution,
            appRow.portfolio_url,
            appRow.id,
            appRow.photo_url || null,
          ],
        );
        internRow = ins.rows[0];
      }

      await createNotification({
        audience: 'intern',
        internId: internRow.id,
        title: 'Welcome to Tectonic — your internship is approved',
        body: `Your intern ID is ${internRow.intern_code}. Your appointment letter and ID card are in your portal.`,
        link: '/intern',
      });

      // Auto-analyze uploaded CV from application using Gemini AI (if configured)
      let aiAnalyzed = false;
      if (appRow.attachment_url && process.env.GEMINI_API_KEY) {
        try {
          const parsed = await analyzeCvWithGemini(
            appRow.attachment_url,
            appRow.attachment_name || 'cv.pdf',
          );
          await pool.query(
            `UPDATE public.intern_profiles
             SET cv_url = $2,
                 cv_name = $3,
                 bio = COALESCE(NULLIF($4, ''), bio),
                 skills = CASE WHEN jsonb_array_length($5::jsonb) > 0 THEN $5::jsonb ELSE skills END,
                 institution = COALESCE(NULLIF(institution, ''), NULLIF($6, '')),
                 portfolio_url = COALESCE(NULLIF(portfolio_url, ''), NULLIF($7, '')),
                 ai_overview = $8::jsonb
             WHERE id = $1`,
            [
              internRow.id,
              appRow.attachment_url,
              appRow.attachment_name || 'cv.pdf',
              parsed.bio,
              JSON.stringify(parsed.skills),
              parsed.institution || '',
              parsed.portfolio_url || '',
              JSON.stringify(parsed),
            ],
          );
          aiAnalyzed = true;
        } catch {
          // Graceful fallback: approval still succeeds even if Gemini fails
        }
      }

      invalidatePublicInternshipsCache();
      res.json({
        ok: true,
        application: appRow,
        intern: internRow,
        generatedPassword: plainPassword,
        aiAnalyzed,
      });
    } catch (err) {
      next(err);
    }
  },
);

internRouter.patch('/admin/internships/:id', requireAdminAuth, async (req, res, next) => {
  try {
    await ensureInternTables();
    const id = Number(req.params.id);
    const b = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const status = ['Pending', 'Approved', 'Rejected'].includes(String(b.status))
      ? String(b.status)
      : 'Pending';

    const upd = await pool.query(
      `UPDATE public.internship_applications SET status = $2 WHERE id = $1 RETURNING *`,
      [id, status],
    );
    if (upd.rows.length === 0) {
      res.status(404).json({ ok: false, error: 'Application not found.' });
      return;
    }
    res.json({ ok: true, application: upd.rows[0] });
  } catch (err) {
    next(err);
  }
});

internRouter.post('/admin/interns', requireAdminAuth, async (req, res, next) => {
  try {
    await ensureInternTables();
    const b = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const fullName = sanitizePlainText(b.full_name, 120);
    const email = sanitizePlainText(b.email, 160).toLowerCase();
    const wing = sanitizePlainText(b.wing, 80) || 'Tect0nic';
    const track = sanitizePlainText(b.track, 80) || 'Full-Stack Product Engineering';
    const config = await getInternshipConfig();
    const cohort = sanitizePlainText(b.cohort, 80) || config.activeCohort;
    const roleTitle = sanitizePlainText(b.role_title, 80) || 'Engineering Intern';
    const plainPassword =
      typeof b.password === 'string' && b.password.length >= 6
        ? b.password
        : generateTempPassword();

    if (!fullName || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      res.status(400).json({ ok: false, error: 'Valid name and email are required.' });
      return;
    }

    const hash = await bcrypt.hash(plainPassword, 10);
    const countRes = await pool.query(`SELECT COUNT(*)::int AS cnt FROM public.intern_profiles`);
    const nextNum = (countRes.rows[0]?.cnt || 0) + 1;
    const internCode = `TEC-INT-${String(nextNum).padStart(3, '0')}`;
    const username = sanitizePlainText(b.username, 40) || makeUsername(fullName, nextNum);
    const profileSlug = await ensureUniqueInternSlug(fullName, cohort);

    const ins = await pool.query(
      `INSERT INTO public.intern_profiles
        (intern_code, username, profile_slug, full_name, email, password_hash, wing, track, cohort, role_title)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING id, intern_code, username, profile_slug, full_name, email, wing, track, cohort, role_title, status, created_at`,
      [internCode, username, profileSlug, fullName, email, hash, wing, track, cohort, roleTitle],
    );

    invalidatePublicInternshipsCache();
    res.status(201).json({
      ok: true,
      intern: ins.rows[0],
      generatedPassword: plainPassword,
    });
  } catch (err) {
    next(err);
  }
});

internRouter.patch('/admin/interns/:id', requireAdminAuth, async (req, res, next) => {
  try {
    await ensureInternTables();
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ ok: false, error: 'Invalid intern ID.' });
      return;
    }
    const b = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const fullName = typeof b.full_name === 'string' ? sanitizePlainText(b.full_name, 120) : null;
    const wing = typeof b.wing === 'string' ? sanitizePlainText(b.wing, 80) : null;
    const track = typeof b.track === 'string' ? sanitizePlainText(b.track, 80) : null;
    const roleTitle = typeof b.role_title === 'string' ? sanitizePlainText(b.role_title, 80) : null;
    const cohort = typeof b.cohort === 'string' ? sanitizePlainText(b.cohort, 80) : null;
    const status =
      typeof b.status === 'string' && ['Active', 'Inactive', 'Alumni'].includes(b.status)
        ? b.status
        : null;
    const cleanEmail = (v: unknown) => {
      if (typeof v !== 'string') return null;
      const email = v.trim().toLowerCase();
      return email === '' || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) ? email : null;
    };
    const institutionEmail = cleanEmail(b.institution_email);
    const tectomailEmail = cleanEmail(b.tectomail_email);

    let generatedPassword: string | undefined;
    let passwordHash: string | null = null;
    if (b.resetPassword === true || (typeof b.password === 'string' && b.password.length >= 6)) {
      generatedPassword =
        typeof b.password === 'string' && b.password.length >= 6
          ? b.password
          : generateTempPassword();
      passwordHash = await bcrypt.hash(generatedPassword, 10);
    }

    const upd = await pool.query(
      `UPDATE public.intern_profiles
       SET full_name = COALESCE(NULLIF($2, ''), full_name),
           wing = COALESCE(NULLIF($3, ''), wing),
           track = COALESCE(NULLIF($4, ''), track),
           role_title = COALESCE(NULLIF($5, ''), role_title),
           cohort = COALESCE(NULLIF($6, ''), cohort),
           status = COALESCE($7, status),
           password_hash = COALESCE($8, password_hash),
           institution_email = COALESCE($9, institution_email),
           tectomail_email = COALESCE($10, tectomail_email)
       WHERE id = $1
       RETURNING id, intern_code, username, profile_slug, full_name, email, institution_email, tectomail_email, wing, track, cohort, role_title, status`,
      [id, fullName, wing, track, roleTitle, cohort, status, passwordHash, institutionEmail, tectomailEmail],
    );
    if (upd.rows.length === 0) {
      res.status(404).json({ ok: false, error: 'Intern not found.' });
      return;
    }
    invalidatePublicInternshipsCache();
    res.json({ ok: true, intern: upd.rows[0], generatedPassword });
  } catch (err) {
    next(err);
  }
});


// Allot a Tectomail mailbox to an intern and sync it with Tecto ID:
// finds the intern's Tecto ID account by their account email, creates the
// mailbox there (which also links the address to that account), then
// records it here so Tecto ID login matches by tectomail too.
internRouter.post('/admin/interns/:id/allot-tectomail', requireAdminAuth, async (req, res, next) => {
  try {
    await ensureInternTables();
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ ok: false, error: 'Invalid intern ID.' });
      return;
    }
    const b = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const internRes = await pool.query(
      `SELECT id, username, email, tectomail_email FROM public.intern_profiles WHERE id = $1`,
      [id],
    );
    const intern = internRes.rows[0];
    if (!intern) {
      res.status(404).json({ ok: false, error: 'Intern not found.' });
      return;
    }
    const requested = typeof b.address === 'string' ? b.address.trim().toLowerCase() : '';
    const local = (requested.split('@')[0] || String(intern.username || '')).replace(
      /[^a-z0-9._-]/g,
      '',
    );
    if (!local) {
      res.status(400).json({ ok: false, error: 'Mailbox name is required.' });
      return;
    }
    const tectomail = `${local}@tect0nic.com`;

    const { getTectoAdminToken } = await import('./secretSettings.js');
    const adminToken = await getTectoAdminToken();
    const issuer = (process.env.TECTO_ID_ISSUER || 'https://id.tect0nic.com').replace(/\/$/, '');
    if (!adminToken) {
      // No service token configured yet: record the allotment here so login
      // matching works; mailbox creation in Tecto ID stays a manual step.
      await pool.query(`UPDATE public.intern_profiles SET tectomail_email = $1 WHERE id = $2`, [
        tectomail,
        id,
      ]);
      res.json({
        ok: true,
        tectomail,
        synced: false,
        note: 'Recorded here. Add the Tecto ID admin token in Admin Settings to auto-create the mailbox.',
      });
      return;
    }

    const headers = {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    };
    const usersRes = await fetch(
      `${issuer}/api/v1/users?query=${encodeURIComponent(intern.email)}&limit=5`,
      { headers },
    );
    const usersJson = (await usersRes.json().catch(() => null)) as {
      users?: { id: string; email: string }[];
    } | null;
    const tectoUser = usersJson?.users?.find(
      (u) => u.email?.toLowerCase() === String(intern.email).toLowerCase(),
    );
    if (!tectoUser) {
      res.status(404).json({
        ok: false,
        error: `No Tecto ID account found for ${intern.email}. Ask the intern to create/sign in to Tecto ID with that email first.`,
      });
      return;
    }
    const boxRes = await fetch(`${issuer}/api/v1/mailboxes`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        userId: tectoUser.id,
        address: local,
        domain: 'tect0nic.com',
        role: 'team',
        confirm: true,
      }),
    });
    const boxJson = (await boxRes.json().catch(() => null)) as {
      mailbox?: unknown;
      error?: string;
    } | null;
    if (!boxRes.ok) {
      res.status(502).json({
        ok: false,
        error: boxJson?.error || `Tecto ID mailbox creation failed (HTTP ${boxRes.status}).`,
      });
      return;
    }
    await pool.query(`UPDATE public.intern_profiles SET tectomail_email = $1 WHERE id = $2`, [
      tectomail,
      id,
    ]);
    res.json({ ok: true, tectomail, synced: true });
  } catch (err) {
    next(err);
  }
});

internRouter.delete('/admin/interns/:id', requireAdminAuth, async (req, res, next) => {
  try {
    await ensureInternTables();
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ ok: false, error: 'Invalid intern ID.' });
      return;
    }
    const del = await pool.query(`DELETE FROM public.intern_profiles WHERE id = $1 RETURNING id`, [id]);
    if (del.rows.length === 0) {
      res.status(404).json({ ok: false, error: 'Intern not found.' });
      return;
    }
    invalidatePublicInternshipsCache();
    res.json({ ok: true, deletedId: id });
  } catch (err) {
    next(err);
  }
});

internRouter.post('/admin/interns/:id/documents', requireAdminAuth, async (req, res, next) => {
  try {
    await ensureInternTables();
    const internId = Number(req.params.id);
    if (!Number.isInteger(internId) || internId <= 0) {
      res.status(400).json({ ok: false, error: 'Invalid intern ID.' });
      return;
    }
    const b = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const kindRaw = sanitizePlainText(b.kind, 40).toLowerCase();
    const kind = ['appointment', 'certificate', 'document'].includes(kindRaw)
      ? kindRaw
      : 'document';
    const title = sanitizePlainText(b.title, 200);
    const body = sanitizePlainText(b.body, 6000);
    const fileUrl = safeUrl(b.fileUrl, true);
    const fileName = sanitizePlainText(b.fileName, 160);
    if (title.length < 3) {
      res.status(400).json({ ok: false, error: 'Document title is required.' });
      return;
    }
    const inserted = await pool.query(
      `INSERT INTO public.intern_documents (intern_id, kind, title, body, file_url, file_name, issued_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        internId,
        kind,
        title,
        body,
        fileUrl || null,
        fileName || null,
        sanitizePlainText(b.issuedBy, 120) || 'Tectonic Leadership',
      ],
    );
    await createNotification({
      audience: 'intern',
      internId,
      title: `New ${kind} issued — ${title}`,
      body: 'Open your intern portal to view it in Documents.',
      link: '/intern',
    });
    res.status(201).json({ ok: true, document: inserted.rows[0] });
  } catch (err) {
    next(err);
  }
});

internRouter.delete(
  '/admin/interns/:id/documents/:docId',
  requireAdminAuth,
  async (req, res, next) => {
    try {
      await ensureInternTables();
      const internId = Number(req.params.id);
      const docId = Number(req.params.docId);
      await pool.query(`DELETE FROM public.intern_documents WHERE id = $1 AND intern_id = $2`, [
        docId,
        internId,
      ]);
      res.json({ ok: true });
    } catch (err) {
      next(err);
    }
  },
);

internRouter.post('/admin/interns/:id/recognitions', requireAdminAuth, async (req, res, next) => {
  try {
    await ensureInternTables();
    const internId = Number(req.params.id);
    if (!Number.isInteger(internId) || internId <= 0) {
      res.status(400).json({ ok: false, error: 'Invalid intern ID.' });
      return;
    }

    const b = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const kind = b.kind === 'note' ? 'note' : 'award';
    const title = sanitizePlainText(b.title, 140);
    const message = sanitizePlainText(b.message, 1500);
    const issuedBy = sanitizePlainText(b.issued_by, 120) || 'Tect0nic Leadership';
    const badgeLabel = sanitizePlainText(b.badge_label, 60);
    const imageUrl = safeUrl(b.image_url, true);

    if (title.length < 2 || message.length < 3) {
      res.status(400).json({ ok: false, error: 'Title and message are required.' });
      return;
    }

    const ins = await pool.query(
      `INSERT INTO public.intern_company_recognitions
        (intern_id, kind, title, message, issued_by, badge_label, image_url)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [internId, kind, title, message, issuedBy, badgeLabel || null, imageUrl || null],
    );
    invalidatePublicInternshipsCache();
    res.status(201).json({ ok: true, recognition: ins.rows[0] });
  } catch (err) {
    next(err);
  }
});

internRouter.delete(
  '/admin/interns/:id/recognitions/:recId',
  requireAdminAuth,
  async (req, res, next) => {
    try {
      await ensureInternTables();
      const internId = Number(req.params.id);
      const recId = Number(req.params.recId);
      const del = await pool.query(
        `DELETE FROM public.intern_company_recognitions WHERE id = $1 AND intern_id = $2 RETURNING id`,
        [recId, internId],
      );
      if (del.rows.length === 0) {
        res.status(404).json({ ok: false, error: 'Recognition not found.' });
        return;
      }
      invalidatePublicInternshipsCache();
      res.json({ ok: true, deletedId: recId });
    } catch (err) {
      next(err);
    }
  },
);
