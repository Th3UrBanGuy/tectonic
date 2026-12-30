import bcrypt from 'bcryptjs';
import { Router, type Response } from 'express';
import { pool } from './db.js';
import {
  authenticatePortalUser,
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
import { getSecretSetting, getTectoAdminToken, getUrbanCloudPin, setSecretSetting } from './secretSettings.js';
import { uploadToUrbanCloud, verifyUrbanCloudPin, invalidateUrbanCloudAuth } from './urbanCloud.js';
import { makeUploadChunkHandler, makeUploadHandler } from './uploadHandler.js';
import { persistMedia } from './mediaStore.js';
import { storeUploadedImage, validateUploadDataUrl } from '../src/utils/imageUploadCore.js';
import {
  checkLoginLock,
  clientIp,
  loginFailureDelay,
  recordLoginAttempt,
} from './loginGuard.js';
import { invalidateBootstrapCache, warmBootstrapCache } from './bootstrapCache.js';
import {
  PRODUCT_SELECT_COLUMNS,
  ensureLeadershipGroupColumn,
  ensureProductImageColumn,
  ensureSpotlightTable,
  fetchItSupportPartners,
  fetchNavbarConfig,
  fetchTestimonials,
  replaceItSupportPartners,
  replaceTestimonials,
  mapProductRow,
  mapSpotlightRow,
} from './queries.js';
import {
  DEFAULT_HANGING_TILES_CONFIG,
  DEFAULT_NAVBAR_CONFIG,
  isKnownNavHref,
  sanitizeHangingTilesConfig,
  sanitizeHeroBackgroundConfig,
  sanitizeHomeSections,
} from '../src/data/siteContentData.js';
import type {
  CustomScriptConfig,
  HangingTilesConfig,
  HeroBackgroundConfig,
  NavbarConfig,
  SiteProduct,
} from '../src/types/siteContent.js';

export const adminRouter = Router();

adminRouter.use((req, res, next) => {
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method) && req.path.startsWith('/admin/')) {
    res.on('finish', () => {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        invalidateBootstrapCache();
        warmBootstrapCache();
      }
    });
  }
  next();
});

function safeUrl(input: unknown, allowDataUrl = false): string | undefined {
  if (typeof input !== 'string') return undefined;
  const trimmed = input.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://') || trimmed.startsWith('/')) {
    return trimmed.slice(0, 2000);
  }
  if (allowDataUrl && trimmed.startsWith('data:') && trimmed.length <= 2_100_000) {
    return trimmed;
  }
  return undefined;
}

const VALID_ACTION_TYPES = new Set([
  'external_url',
  'file_download',
  'scroll_section',
  'navigate_page',
  'inspect_project',
  'copy_text',
  'mailto',
]);

function sanitizeCustomButtons(input: unknown): Record<string, unknown>[] {
  if (!Array.isArray(input)) return [];
  const out: Record<string, unknown>[] = [];
  for (const item of input.slice(0, 8)) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const label = sanitizePlainText(obj.label, 48);
    const actionType =
      typeof obj.actionType === 'string' && VALID_ACTION_TYPES.has(obj.actionType)
        ? obj.actionType
        : 'external_url';
    const rawTarget = typeof obj.target === 'string' ? obj.target.trim() : '';
    if (!label || !rawTarget) continue;

    let target = '';
    if (actionType === 'external_url') {
      target = safeUrl(rawTarget) || '';
    } else if (actionType === 'file_download') {
      target = safeUrl(rawTarget, true) || '';
    } else {
      target = sanitizePlainText(rawTarget, 240);
    }
    if (!target) continue;

    out.push({
      id: sanitizePlainText(obj.id, 48) || `btn-${out.length + 1}`,
      label,
      actionType,
      target,
      fileName: sanitizePlainText(obj.fileName, 120) || undefined,
      variant: obj.variant === 'primary' ? 'primary' : 'secondary',
    });
  }
  return out;
}

interface ProductInput {
  id: number;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  category: string;
  accessModel: string;
  status: string;
  liveUrl: string;
  imageUrl: string;
  pricingLabel: string;
  highlights: string[];
  accentColor: string;
  featured: boolean;
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function sanitizeProductInput(input: unknown): ProductInput | null {
  if (!input || typeof input !== 'object') return null;
  const obj = input as Record<string, unknown>;
  const name = sanitizePlainText(obj.name, 80);
  if (!name) return null;
  const rawId = Number(obj.id);
  const highlights = Array.isArray(obj.highlights)
    ? obj.highlights
        .map((entry) => sanitizePlainText(entry, 160))
        .filter(Boolean)
        .slice(0, 8)
    : [];
  return {
    id: Number.isInteger(rawId) && rawId > 0 ? rawId : 0,
    slug: slugify(sanitizePlainText(obj.slug, 60)) || slugify(name) || `product-${Date.now()}`,
    name,
    tagline: sanitizePlainText(obj.tagline, 200),
    description: sanitizePlainText(obj.description, 800),
    category: sanitizePlainText(obj.category, 60) || 'Public Product',
    accessModel: sanitizePlainText(obj.accessModel, 40) || 'Subscription',
    status: sanitizePlainText(obj.status, 30) || 'Live',
    liveUrl: safeUrl(obj.liveUrl) || '',
    imageUrl: safeUrl(obj.imageUrl, true) || '',
    pricingLabel: sanitizePlainText(obj.pricingLabel, 80),
    highlights,
    accentColor: /^#[0-9a-fA-F]{3,8}$/.test(String(obj.accentColor || '').trim())
      ? String(obj.accentColor).trim()
      : '#0F766E',
    featured: obj.featured !== false,
  };
}

function sanitizeNavbarConfig(input: unknown): NavbarConfig {
  const obj = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;
  const links: NavbarConfig['links'] = [];
  if (Array.isArray(obj.links)) {
    for (const item of obj.links.slice(0, 10)) {
      if (!item || typeof item !== 'object') continue;
      const entry = item as Record<string, unknown>;
      const label = sanitizePlainText(entry.label, 24);
      const rawHref = typeof entry.href === 'string' ? entry.href.trim() : '';
      const href = isKnownNavHref(rawHref) ? rawHref : safeUrl(rawHref) || '';
      if (!label || !href) continue;
      const rawId = sanitizePlainText(entry.id, 40)
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-');
      links.push({
        id: rawId || `nav-${links.length + 1}`,
        label,
        href,
        mobileOnly: entry.mobileOnly === true,
      });
    }
  }
  return {
    brandName: sanitizePlainText(obj.brandName, 40) || 'Tectonic',
    ctaLabel: sanitizePlainText(obj.ctaLabel, 24) || 'Contact',
    links: links.length > 0 ? links : DEFAULT_NAVBAR_CONFIG.links,
  };
}

async function upsertSiteSetting(key: string, value: string, type = 'json', description = ''): Promise<void> {
  const existing = await pool.query(`SELECT id FROM public.site_settings WHERE key = $1 LIMIT 1`, [key]);
  if (existing.rows.length > 0) {
    await pool.query(
      `UPDATE public.site_settings SET value = $2, updated_at = NOW() WHERE key = $1`,
      [key, value],
    );
  } else {
    await pool.query(
      `INSERT INTO public.site_settings (key, value, type, description) VALUES ($1, $2, $3, $4)`,
      [key, value, type, description],
    );
  }
}


// ─── Tecto ID Admin Token (Settings, rotatable by owner) ────────────────────

adminRouter.get('/admin/tecto-token', requireAdminAuth, async (_req, res, next) => {
  try {
    const fromDb = await getSecretSetting('tecto_id_admin_token').catch(() => '');
    const token = fromDb || process.env.TECTO_ID_ADMIN_TOKEN || '';
    res.json({
      ok: true,
      configured: Boolean(token),
      source: fromDb ? 'settings' : token ? 'environment' : 'none',
      masked: token ? `${token.slice(0, 11)}…${token.slice(-4)}` : '',
    });
  } catch (err) {
    next(err);
  }
});

adminRouter.put('/admin/tecto-token', requireAdminAuth, async (req, res, next) => {
  try {
    const b = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const token = typeof b.token === 'string' ? b.token.trim() : '';
    if (token && token.length < 20) {
      res.status(400).json({ ok: false, error: 'That does not look like a Tecto ID token.' });
      return;
    }
    // Verify against Tecto ID before saving, so a wrong/expired token
    // never replaces a working one.
    let verifiedAs = '';
    if (token) {
      const issuer = (process.env.TECTO_ID_ISSUER || 'https://id.tect0nic.com').replace(/\/$/, '');
      const check = await fetch(`${issuer}/api/v1/status`, {
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => null);
      const json = check ? ((await check.json().catch(() => null)) as {
        me?: { email?: string; scopes?: string[] };
      } | null) : null;
      if (!check?.ok || !json?.me) {
        res.status(400).json({ ok: false, error: 'Tecto ID rejected this token. Nothing was saved.' });
        return;
      }
      if (!json.me.scopes?.includes('admin')) {
        res.status(400).json({
          ok: false,
          error: 'This token has no admin scope. Create one with admin scope in Tecto ID Developer panel.',
        });
        return;
      }
      verifiedAs = json.me.email || '';
    }
    await setSecretSetting(
      'tecto_id_admin_token',
      token,
      'Tecto ID admin token for tectomail allotment sync (encrypted)',
    );
    res.json({ ok: true, configured: Boolean(token), verifiedAs });
  } catch (err) {
    next(err);
  }
});


adminRouter.get('/admin/tecto-client-secret', requireAdminAuth, async (_req, res, next) => {
  try {
    const fromDb = await getSecretSetting('tecto_id_client_secret').catch(() => '');
    const secret = fromDb || process.env.TECTO_ID_CLIENT_SECRET || '';
    res.json({ ok: true, configured: Boolean(secret), source: fromDb ? 'settings' : secret ? 'environment' : 'none' });
  } catch (err) { next(err); }
});

adminRouter.put('/admin/tecto-client-secret', requireAdminAuth, async (req, res, next) => {
  try {
    const b = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const secret = typeof b.secret === 'string' ? b.secret.trim() : '';
    if (secret && secret.length < 16) {
      res.status(400).json({ ok: false, error: 'That does not look like a client secret.' });
      return;
    }
    await setSecretSetting('tecto_id_client_secret', secret, 'Tecto ID OIDC client secret (encrypted)');
    res.json({ ok: true, configured: Boolean(secret) });
  } catch (err) { next(err); }
});

// ─── Urban Cloud image hosting (admin uploads) ──────────────────────────────
// Uploaded images go to the owner's Urban Cloud (osama.totalh.net,
// files/tectonic) and the public URL is stored — same mechanism as the
// portfolio certificates. If the PIN is unset or the cloud is unreachable,
// the image is stored in media_blobs and served via /api/media/<hash>, so
// an upload is never lost.

adminRouter.get('/admin/urban-cloud-pin', requireAdminAuth, async (_req, res, next) => {
  try {
    const fromDb = await getSecretSetting('urban_cloud_pin').catch(() => '');
    const pin = fromDb || process.env.URBAN_CLOUD_PIN || '';
    res.json({
      ok: true,
      configured: Boolean(pin),
      source: fromDb ? 'settings' : pin ? 'environment' : 'none',
    });
  } catch (err) { next(err); }
});

adminRouter.put('/admin/urban-cloud-pin', requireAdminAuth, async (req, res, next) => {
  try {
    const b = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const pin = typeof b.pin === 'string' ? b.pin.trim() : '';
    if (pin && !(await verifyUrbanCloudPin(pin))) {
      res.status(400).json({ ok: false, error: 'Urban Cloud rejected this PIN. Nothing was saved.' });
      return;
    }
    await setSecretSetting('urban_cloud_pin', pin, 'Urban Cloud PIN for admin image uploads (encrypted)');
    invalidateUrbanCloudAuth();
    res.json({ ok: true, configured: Boolean(pin) });
  } catch (err) { next(err); }
});

adminRouter.post(
  '/admin/upload',
  requireAdminAuth,
  makeUploadHandler({ ownerKey: () => 'admin' }),
);
adminRouter.post(
  '/admin/upload/chunk',
  requireAdminAuth,
  makeUploadChunkHandler({ ownerKey: () => 'admin' }),
);

// ─── Auth Routes ─────────────────────────────────────────────────────────────

adminRouter.get('/auth/me', (req: AuthenticatedRequest, res: Response) => {
  const cookies = parseCookieHeader(req.headers.cookie);
  const session = verifySessionToken(cookies[SESSION_COOKIE_NAME]);
  if (!session) {
    res.json({ ok: true, authenticated: false, user: null });
    return;
  }
  res.json({
    ok: true,
    authenticated: true,
    user: { id: session.uid, email: session.email, name: session.name, role: session.role },
  });
});

adminRouter.post('/auth/login', loginRateLimiter, async (req, res, next) => {
  try {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const email = typeof body.email === 'string' ? body.email : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const ip = clientIp(req);

    const lock = await checkLoginLock(email, ip);
    if (lock.locked) {
      res.status(429).json({
        ok: false,
        error: `Too many failed login attempts. Try again in ${lock.retryAfterMinutes} minute${lock.retryAfterMinutes === 1 ? '' : 's'}.`,
        retryAfterMinutes: lock.retryAfterMinutes,
      });
      return;
    }

    const user = await authenticatePortalUser(email, password);
    if (!user) {
      await recordLoginAttempt(email, ip, false);
      await loginFailureDelay(email, ip);
      res.status(401).json({ ok: false, error: 'Invalid email or password.' });
      return;
    }
    await recordLoginAttempt(email, ip, true);

    const token = signSessionToken(user);
    setSessionCookie(res, token);
    res.json({ ok: true, user });
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/auth/logout', (_req, res) => {
  clearSessionCookie(res);
  res.json({ ok: true });
});

// ─── Protected Admin Overview & CRUD ─────────────────────────────────────────

adminRouter.get('/admin/overview', requireAdminAuth, async (_req, res, next) => {
  try {
    await ensureLeadershipGroupColumn();
    await ensureProductImageColumn();
    const [projects, wings, leadership, settings, contacts, countsRes, productsRes, navbarConfig] =
      await Promise.all([
      pool.query(
        `SELECT id, title, slug, category, client_name, challenge_desc, solution_desc, impact_desc, approach_desc, image_url, featured, results_metrics
         FROM public.projects
         ORDER BY COALESCE(NULLIF(regexp_replace(slug, '[^0-9]', '', 'g'), '')::int, id) ASC, id ASC`,
      ),
      pool.query(
        `SELECT id, slug, name, tagline, description, tech_stack, features, team_name, team_subtitle, team_purpose, team_timeline, team_achievements
         FROM public.wings
         ORDER BY id ASC`,
      ),
      pool.query(
        `SELECT id, name, role, bio, image_url, social_links, order_index, member_group
         FROM public.leadership
         ORDER BY order_index ASC, id ASC`,
      ),
      pool.query(`SELECT key, value FROM public.site_settings`),
      pool.query(
        `SELECT id, name, email, phone, subject, message, COALESCE(status, 'New') AS status, created_at
         FROM public.contact_submissions
         ORDER BY created_at DESC
         LIMIT 50`,
      ),
      pool.query(
        `SELECT
           (SELECT COUNT(*)::int FROM public.partners WHERE COALESCE(is_active, true) = true) AS partners_count,
           (SELECT COUNT(*)::int FROM public.industries) AS industries_count,
           (SELECT COUNT(*)::int FROM public.users WHERE COALESCE(is_active, true) = true) AS users_count`,
      ),
      pool.query(
        `SELECT ${PRODUCT_SELECT_COLUMNS}
         FROM public.products
         ORDER BY order_index ASC, id ASC`,
      ),
      fetchNavbarConfig(),
    ]);

    const settingsMap: Record<string, string> = {};
    for (const r of settings.rows) {
      settingsMap[r.key] = r.value;
    }

    let clientsProfiles: Record<string, unknown> = {};
    try {
      if (settingsMap.clients_profiles) clientsProfiles = JSON.parse(settingsMap.clients_profiles);
    } catch {
      clientsProfiles = {};
    }

    let clientsHidden: string[] = [];
    try {
      const parsed = settingsMap.clients_hidden ? JSON.parse(settingsMap.clients_hidden) : [];
      if (Array.isArray(parsed)) clientsHidden = parsed.filter((x) => typeof x === 'string');
    } catch {
      clientsHidden = [];
    }

    let wingsResources: Record<string, unknown> = {};
    try {
      if (settingsMap.wings_resources) wingsResources = JSON.parse(settingsMap.wings_resources);
    } catch {
      wingsResources = {};
    }

    let homeContent: Record<string, unknown> = {};
    try {
      if (settingsMap.home_content) homeContent = JSON.parse(settingsMap.home_content);
    } catch {
      homeContent = {};
    }

    const products: SiteProduct[] = productsRes.rows.map((row) =>
      mapProductRow(row as Record<string, unknown>),
    );
    const navbar: NavbarConfig = navbarConfig || DEFAULT_NAVBAR_CONFIG;

    let hangingTiles: HangingTilesConfig = DEFAULT_HANGING_TILES_CONFIG;
    try {
      if (settingsMap.hanging_tiles_config) {
        const parsed = JSON.parse(settingsMap.hanging_tiles_config);
        if (parsed && typeof parsed === 'object') {
          hangingTiles = sanitizeHangingTilesConfig(parsed);
        }
      }
    } catch {
      hangingTiles = DEFAULT_HANGING_TILES_CONFIG;
    }

    let heroBackground: HeroBackgroundConfig = sanitizeHeroBackgroundConfig(null);
    try {
      if (settingsMap.hero_background_config) {
        heroBackground = sanitizeHeroBackgroundConfig(
          JSON.parse(settingsMap.hero_background_config),
        );
      }
    } catch {
      heroBackground = sanitizeHeroBackgroundConfig(null);
    }

    let homeSections = sanitizeHomeSections(null);
    try {
      if (settingsMap.home_sections_config) {
        homeSections = sanitizeHomeSections(JSON.parse(settingsMap.home_sections_config));
      }
    } catch {
      homeSections = sanitizeHomeSections(null);
    }

    let customScript: CustomScriptConfig = { enabled: false, code: '' };
    try {
      if (settingsMap.custom_script_config) {
        const parsed = JSON.parse(settingsMap.custom_script_config);
        if (parsed && typeof parsed === 'object') {
          customScript = {
            enabled: parsed.enabled === true,
            code: typeof parsed.code === 'string' ? parsed.code : '',
          };
        }
      }
    } catch {
      customScript = { enabled: false, code: '' };
    }

    res.json({
      ok: true,
      data: {
        projects: projects.rows,
        wings: wings.rows,
        wingsResources,
        leadership: leadership.rows,
        clientsProfiles,
        clientsHidden,
        contacts: contacts.rows,
        counts: countsRes.rows[0] || { partners_count: 6, industries_count: 8, users_count: 4 },
        hero: {
          tagline: settingsMap.site_tagline || 'Architecting Tomorrow',
          description:
            ((homeContent.hero as Record<string, unknown> | undefined)?.description as string) || '',
          customButtons:
            ((homeContent.hero as Record<string, unknown> | undefined)?.customButtons as unknown[]) || [],
        },
        products,
        navbar,
        hangingTiles,
        heroBackground,
        homeSections,
        customScript,
        itSupportPartners: await fetchItSupportPartners(false).catch(() => []),
        testimonials: await fetchTestimonials(false).catch(() => []),
      },
    });
    // products/navbar come from public.products and menus/menu_items
  } catch (err) {
    next(err);
  }
});

// ─── Projects CRUD ───────────────────────────────────────────────────────────

adminRouter.post('/admin/projects', requireAdminAuth, async (req, res, next) => {
  try {
    const b = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const title = sanitizePlainText(b.title, 120);
    if (!title) {
      res.status(400).json({ ok: false, error: 'Project title is required.' });
      return;
    }

    const maxSlugRes = await pool.query(
      `SELECT COALESCE(MAX(NULLIF(regexp_replace(slug, '[^0-9]', '', 'g'), '')::int), 0) AS mx
       FROM public.projects`,
    );
    const nextSlug =
      sanitizePlainText(b.slug, 40) || String(Number(maxSlugRes.rows[0]?.mx || 0) + 1);
    const category = sanitizePlainText(b.category, 60) || 'Software';
    const clientName = sanitizePlainText(b.client_name, 120) || 'Tectonic Client';
    const challenge = sanitizePlainText(b.challenge_desc, 1500);
    const solution = sanitizePlainText(b.solution_desc, 1500);
    const impact = sanitizePlainText(b.impact_desc, 1500);
    const approach = sanitizePlainText(b.approach_desc, 1500);
    const imageUrl = safeUrl(b.image_url, true) || null;

    const metricsObj = {
      liveUrl: safeUrl(b.liveUrl) || '',
      docsUrl: safeUrl(b.docsUrl) || '',
      repoUrl: safeUrl(b.repoUrl) || '',
      architectureFileUrl: safeUrl(b.architectureFileUrl, true) || '',
      architectureFileName: sanitizePlainText(b.architectureFileName, 120),
      mobileScreenshot: safeUrl(b.mobileScreenshot, true) || '',
      mobileScreenshot2: safeUrl(b.mobileScreenshot2, true) || '',
      pcScreenshot: safeUrl(b.pcScreenshot, true) || '',
      previewNormalUrl: safeUrl(b.previewNormalUrl) || '',
      previewAdminUrl: safeUrl(b.previewAdminUrl) || '',
      customButtons: sanitizeCustomButtons(b.customButtons),
    };

    const inserted = await pool.query(
      `INSERT INTO public.projects
        (title, slug, category, client_name, challenge_desc, solution_desc, impact_desc, approach_desc, image_url, featured, results_metrics, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, true, $10::jsonb, NOW())
       RETURNING *`,
      [
        title,
        nextSlug,
        category,
        clientName,
        challenge,
        solution,
        impact,
        approach || null,
        imageUrl,
        JSON.stringify(metricsObj),
      ],
    );

    res.status(201).json({ ok: true, project: inserted.rows[0] });
  } catch (err) {
    next(err);
  }
});

adminRouter.put('/admin/projects/:id', requireAdminAuth, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ ok: false, error: 'Invalid project ID.' });
      return;
    }

    const b = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const title = sanitizePlainText(b.title, 120);
    if (!title) {
      res.status(400).json({ ok: false, error: 'Project title is required.' });
      return;
    }

    const category = sanitizePlainText(b.category, 60) || 'Software';
    const clientName = sanitizePlainText(b.client_name, 120) || 'Tectonic Client';
    const challenge = sanitizePlainText(b.challenge_desc, 1500);
    const solution = sanitizePlainText(b.solution_desc, 1500);
    const impact = sanitizePlainText(b.impact_desc, 1500);
    const approach = sanitizePlainText(b.approach_desc, 1500);
    const imageUrl = safeUrl(b.image_url, true) || null;

    const existingMetricsRes = await pool.query(
      `SELECT results_metrics FROM public.projects WHERE id = $1`,
      [id],
    );
    const existingMetrics =
      existingMetricsRes.rows[0]?.results_metrics &&
      typeof existingMetricsRes.rows[0].results_metrics === 'object'
        ? (existingMetricsRes.rows[0].results_metrics as Record<string, unknown>)
        : {};
    const metricsObj = {
      ...existingMetrics,
      liveUrl: safeUrl(b.liveUrl) || '',
      docsUrl: safeUrl(b.docsUrl) || '',
      repoUrl: safeUrl(b.repoUrl) || '',
      architectureFileUrl: safeUrl(b.architectureFileUrl, true) || '',
      architectureFileName: sanitizePlainText(b.architectureFileName, 120),
      mobileScreenshot: safeUrl(b.mobileScreenshot, true) || '',
      mobileScreenshot2: safeUrl(b.mobileScreenshot2, true) || '',
      pcScreenshot: safeUrl(b.pcScreenshot, true) || '',
      previewNormalUrl: safeUrl(b.previewNormalUrl) || '',
      previewAdminUrl: safeUrl(b.previewAdminUrl) || '',
      customButtons: sanitizeCustomButtons(b.customButtons),
    };

    const updated = await pool.query(
      `UPDATE public.projects
       SET title = $2,
           category = $3,
           client_name = $4,
           challenge_desc = $5,
           solution_desc = $6,
           impact_desc = $7,
           approach_desc = $8,
           image_url = $9,
           results_metrics = $10::jsonb,
           updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [
        id,
        title,
        category,
        clientName,
        challenge,
        solution,
        impact,
        approach || null,
        imageUrl,
        JSON.stringify(metricsObj),
      ],
    );

    if (updated.rows.length === 0) {
      res.status(404).json({ ok: false, error: 'Project not found.' });
      return;
    }
    res.json({ ok: true, project: updated.rows[0] });
  } catch (err) {
    next(err);
  }
});

adminRouter.delete('/admin/projects/:id', requireAdminAuth, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ ok: false, error: 'Invalid project ID.' });
      return;
    }
    const del = await pool.query(`DELETE FROM public.projects WHERE id = $1 RETURNING id`, [id]);
    if (del.rows.length === 0) {
      res.status(404).json({ ok: false, error: 'Project not found.' });
      return;
    }
    res.json({ ok: true, deletedId: id });
  } catch (err) {
    next(err);
  }
});

// ─── Clients Profiles (stored in site_settings.clients_profiles) ─────────────

adminRouter.put('/admin/clients', requireAdminAuth, async (req, res, next) => {
  try {
    const b = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const profiles = (b.profiles && typeof b.profiles === 'object' ? b.profiles : {}) as Record<
      string,
      Record<string, unknown>
    >;

    const cleaned: Record<string, Record<string, unknown>> = {};
    for (const [key, val] of Object.entries(profiles)) {
      if (!val || typeof val !== 'object') continue;
      cleaned[key.trim().toLowerCase()] = {
        name: sanitizePlainText(val.name, 120),
        location: sanitizePlainText(val.location, 100),
        engagementType: sanitizePlainText(val.engagementType, 120),
        companyOverview: sanitizePlainText(val.companyOverview, 1200),
        whatWeBuilt: sanitizePlainText(val.whatWeBuilt, 1200),
        logoUrl: safeUrl(val.logoUrl, true) || '',
        websiteUrl: safeUrl(val.websiteUrl) || '',
        deliverables: Array.isArray(val.deliverables)
          ? val.deliverables.map((x) => sanitizePlainText(x, 160)).filter(Boolean)
          : [],
        customButtons: sanitizeCustomButtons(val.customButtons),
      };
    }

    await upsertSiteSetting(
      'clients_profiles',
      JSON.stringify(cleaned),
      'json',
      'Client company profiles & custom logos',
    );

    const hidden = Array.isArray(b.hidden)
      ? [...new Set(b.hidden.map((x) => sanitizePlainText(x, 120).toLowerCase()).filter(Boolean))]
      : [];
    await upsertSiteSetting(
      'clients_hidden',
      JSON.stringify(hidden),
      'json',
      'Clients removed from the public site by admin',
    );

    res.json({ ok: true, clientsProfiles: cleaned, clientsHidden: hidden });
  } catch (err) {
    next(err);
  }
});

// ─── Wings Update + Segment Resources ────────────────────────────────────────

adminRouter.put('/admin/wings/:id', requireAdminAuth, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ ok: false, error: 'Invalid wing ID.' });
      return;
    }

    const b = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const name = sanitizePlainText(b.name, 100);
    const tagline = sanitizePlainText(b.tagline, 120);
    const description = sanitizePlainText(b.description, 800);
    const teamName = sanitizePlainText(b.team_name, 80);
    const teamSubtitle = sanitizePlainText(b.team_subtitle, 100);
    const teamPurpose = sanitizePlainText(b.team_purpose, 1500);
    const techStack = Array.isArray(b.tech_stack)
      ? b.tech_stack.map((x) => sanitizePlainText(x, 40)).filter(Boolean)
      : [];
    const features = Array.isArray(b.features)
      ? b.features.map((x) => sanitizePlainText(x, 80)).filter(Boolean)
      : [];
    const achievements = Array.isArray(b.team_achievements)
      ? b.team_achievements.map((x) => sanitizePlainText(x, 160)).filter(Boolean)
      : [];

    const updated = await pool.query(
      `UPDATE public.wings
       SET name = $2,
           tagline = $3,
           description = $4,
           team_name = $5,
           team_subtitle = $6,
           team_purpose = $7,
           tech_stack = $8::jsonb,
           features = $9::jsonb,
           team_achievements = $10::jsonb,
           updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [
        id,
        name,
        tagline,
        description,
        teamName,
        teamSubtitle,
        teamPurpose,
        JSON.stringify(techStack),
        JSON.stringify(features),
        JSON.stringify(achievements),
      ],
    );

    if (updated.rows.length === 0) {
      res.status(404).json({ ok: false, error: 'Wing not found.' });
      return;
    }

    const wingSlug = String(updated.rows[0].slug || id);
    const resourcesInput = (b.resources && typeof b.resources === 'object' ? b.resources : {}) as Record<
      string,
      unknown
    >;

    const existingSet = await pool.query(
      `SELECT value FROM public.site_settings WHERE key = 'wings_resources' LIMIT 1`,
    );
    let wingsResMap: Record<string, unknown> = {};
    try {
      if (existingSet.rows[0]?.value) wingsResMap = JSON.parse(existingSet.rows[0].value);
    } catch {
      wingsResMap = {};
    }

    wingsResMap[wingSlug] = {
      logoUrl: safeUrl(resourcesInput.logoUrl, true) || '',
      websiteUrl: safeUrl(resourcesInput.websiteUrl) || '',
      docsUrl: safeUrl(resourcesInput.docsUrl) || '',
      fileUrl: safeUrl(resourcesInput.fileUrl, true) || '',
      fileName: sanitizePlainText(resourcesInput.fileName, 120),
      customButtons: sanitizeCustomButtons(b.customButtons),
    };

    await upsertSiteSetting(
      'wings_resources',
      JSON.stringify(wingsResMap),
      'json',
      'Segment-wise wing URLs and attached files',
    );

    res.json({ ok: true, wing: updated.rows[0], wingsResources: wingsResMap });
  } catch (err) {
    next(err);
  }
});

// ─── Leadership Members (Core + Management) ─────────────────────────────────
// Core = the 4 co-founders. Management = managers / team members added from
// admin. Both render in the same card style on the Company page.

function parseMemberGroup(value: unknown): 'core' | 'management' {
  return value === 'management' ? 'management' : 'core';
}

function memberSocialLinks(b: Record<string, unknown>): Record<string, unknown> {
  const socialLinks: Record<string, unknown> = {};
  const website = safeUrl(b.website) || '';
  if (website) socialLinks.website = website;
  const customButtons = sanitizeCustomButtons(b.customButtons);
  if (customButtons.length > 0) socialLinks.customButtons = customButtons;
  const handle = sanitizePlainText(b.handle, 60);
  if (handle) socialLinks.handle = handle.startsWith('@') ? handle : `@${handle}`;
  const focus = sanitizePlainText(b.focus, 120);
  if (focus) socialLinks.focus = focus;
  const quote = sanitizePlainText(b.quote, 200);
  if (quote) socialLinks.quote = quote;
  return socialLinks;
}

adminRouter.post('/admin/leadership', requireAdminAuth, async (req, res, next) => {
  try {
    await ensureLeadershipGroupColumn();
    const b = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const name = sanitizePlainText(b.name, 100);
    const role = sanitizePlainText(b.role, 80);
    if (!name || !role) {
      res.status(400).json({ ok: false, error: 'Name and role are required.' });
      return;
    }
    const group = parseMemberGroup(b.member_group ?? b.group);
    const created = await pool.query(
      `INSERT INTO public.leadership
         (name, role, bio, social_links, image_url, member_group, order_index, created_at, updated_at)
       VALUES ($1, $2, $3, $4::jsonb, $5, $6,
               COALESCE((SELECT MAX(order_index) FROM public.leadership WHERE member_group = $6), -1) + 1,
               NOW(), NOW())
       RETURNING *`,
      [
        name,
        role,
        sanitizePlainText(b.bio, 500),
        JSON.stringify(memberSocialLinks(b)),
        safeUrl(b.image_url, true) || null,
        group,
      ],
    );
    res.status(201).json({ ok: true, member: created.rows[0] });
  } catch (err) {
    next(err);
  }
});

adminRouter.put('/admin/leadership/:id', requireAdminAuth, async (req, res, next) => {
  try {
    await ensureLeadershipGroupColumn();
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ ok: false, error: 'Invalid member ID.' });
      return;
    }

    const b = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const name = sanitizePlainText(b.name, 100);
    const role = sanitizePlainText(b.role, 80);
    const bio = sanitizePlainText(b.bio, 500);
    const imageUrl = safeUrl(b.image_url, true);
    const group = parseMemberGroup(b.member_group ?? b.group);

    const updated = await pool.query(
      `UPDATE public.leadership
       SET name = $2,
           role = $3,
           bio = $4,
           social_links = $5::jsonb,
           image_url = COALESCE($6, image_url),
           member_group = $7,
           updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [id, name, role, bio, JSON.stringify(memberSocialLinks(b)), imageUrl || null, group],
    );

    if (updated.rows.length === 0) {
      res.status(404).json({ ok: false, error: 'Member not found.' });
      return;
    }
    res.json({ ok: true, member: updated.rows[0] });
  } catch (err) {
    next(err);
  }
});

adminRouter.delete('/admin/leadership/:id', requireAdminAuth, async (req, res, next) => {
  try {
    await ensureLeadershipGroupColumn();
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ ok: false, error: 'Invalid member ID.' });
      return;
    }
    // Core co-founders are never deletable from admin; management members are.
    const deleted = await pool.query(
      `DELETE FROM public.leadership
       WHERE id = $1 AND member_group = 'management'
       RETURNING id`,
      [id],
    );
    if (deleted.rows.length === 0) {
      res.status(403).json({
        ok: false,
        error: 'Only management members can be deleted. Core members are protected.',
      });
      return;
    }
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// ─── Hero & Roadmap Settings ─────────────────────────────────────────────────

adminRouter.put('/admin/settings/hero', requireAdminAuth, async (req, res, next) => {
  try {
    const b = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const tagline = sanitizePlainText(b.tagline, 120);
    const description = sanitizePlainText(b.description, 400);

    if (tagline) {
      await upsertSiteSetting('site_tagline', tagline, 'text', 'Site tagline');
    }

    const homeRes = await pool.query(
      `SELECT value FROM public.site_settings WHERE key = 'home_content' LIMIT 1`,
    );
    let homeObj: Record<string, unknown> = {};
    try {
      if (homeRes.rows[0]?.value) homeObj = JSON.parse(homeRes.rows[0].value);
    } catch {
      homeObj = {};
    }
    const prevHero = (homeObj.hero && typeof homeObj.hero === 'object' ? homeObj.hero : {}) as Record<
      string,
      unknown
    >;
    const customButtons = sanitizeCustomButtons(b.customButtons);
    homeObj.hero = { ...prevHero, description, customButtons };
    await upsertSiteSetting('home_content', JSON.stringify(homeObj), 'json', 'Home page content');

    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

adminRouter.put('/admin/settings/theme', requireAdminAuth, async (req, res, next) => {
  try {
    const b = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const presetId = sanitizePlainText(b.presetId, 60) || 'archival-paper';
    const bg = /^#[0-9a-fA-F]{3,8}$/.test(String(b.bg || '').trim())
      ? String(b.bg).trim()
      : '#F4F4F0';
    const accent = /^#[0-9a-fA-F]{3,8}$/.test(String(b.accent || '').trim())
      ? String(b.accent).trim()
      : '#0F766E';
    const cornerStyle =
      b.cornerStyle === 'sharp' || b.cornerStyle === 'soft' ? b.cornerStyle : 'editorial';
    const defaultHeroMode = b.defaultHeroMode === 1 ? 1 : b.defaultHeroMode === 2 ? 2 : 0;
    const topBarBg = /^#[0-9a-fA-F]{3,8}$/.test(String(b.topBarBg || '').trim())
      ? String(b.topBarBg).trim()
      : '#0B1220';
    const topBarText = /^#[0-9a-fA-F]{3,8}$/.test(String(b.topBarText || '').trim())
      ? String(b.topBarText).trim()
      : '#F8FAFC';

    const payload = { presetId, bg, accent, cornerStyle, defaultHeroMode, topBarBg, topBarText };
    await upsertSiteSetting(
      'theme_defaults',
      JSON.stringify(payload),
      'json',
      'Admin-configured primary default theme & hero surface mode',
    );
    res.json({ ok: true, themeDefaults: payload });
  } catch (err) {
    next(err);
  }
});

// Syncs the admin product form with public.products (inserts, updates, removes omitted).
adminRouter.put('/admin/products', requireAdminAuth, async (req, res, next) => {
  try {
    const b = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    await ensureProductImageColumn();
    const list = Array.isArray(b.products) ? b.products.slice(0, 50) : [];
    const existingRes = await pool.query<{ id: number; slug: string }>(
      `SELECT id, slug FROM public.products`,
    );
    const existingIds = new Set(existingRes.rows.map((row) => Number(row.id)));
    const takenSlugs = new Set(existingRes.rows.map((row) => String(row.slug)));
    const keptIds: number[] = [];

    for (const raw of list) {
      const item = sanitizeProductInput(raw);
      if (!item) continue;
      const own = existingRes.rows.find((row) => Number(row.id) === item.id);
      if (own) takenSlugs.delete(String(own.slug));
      let slug = item.slug;
      let suffix = 2;
      while (takenSlugs.has(slug)) {
        slug = `${item.slug}-${suffix}`;
        suffix += 1;
      }
      takenSlugs.add(slug);

      const values = [
        slug,
        item.name,
        item.tagline,
        item.description,
        item.category,
        item.accessModel,
        item.status,
        item.liveUrl || null,
        item.imageUrl || null,
        item.pricingLabel,
        JSON.stringify(item.highlights),
        item.accentColor,
        item.featured,
        keptIds.length,
      ];

      let savedRow: Record<string, unknown> | undefined;
      if (item.id > 0 && existingIds.has(item.id)) {
        const updated = await pool.query(
          `UPDATE public.products
           SET slug=$2, name=$3, tagline=$4, description=$5, category=$6, access_model=$7,
               status=$8, live_url=$9, image_url=$10, pricing_label=$11, highlights=$12::jsonb,
               accent_color=$13, featured=$14, order_index=$15, updated_at=NOW()
           WHERE id=$1
           RETURNING ${PRODUCT_SELECT_COLUMNS}`,
          [item.id, ...values],
        );
        savedRow = updated.rows[0];
      } else {
        const inserted = await pool.query(
          `INSERT INTO public.products
            (slug, name, tagline, description, category, access_model, status, live_url, image_url,
             pricing_label, highlights, accent_color, featured, order_index)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11::jsonb,$12,$13,$14)
           RETURNING ${PRODUCT_SELECT_COLUMNS}`,
          values,
        );
        savedRow = inserted.rows[0];
      }
      if (savedRow) keptIds.push(Number(savedRow.id));
    }

    if (keptIds.length > 0) {
      await pool.query(`DELETE FROM public.products WHERE NOT (id = ANY($1::int[]))`, [keptIds]);
    } else {
      await pool.query(`DELETE FROM public.products`);
    }

    const products: SiteProduct[] = keptIds.length
      ? (
          await pool.query(
            `SELECT ${PRODUCT_SELECT_COLUMNS} FROM public.products ORDER BY order_index ASC, id ASC`,
          )
        ).rows.map((row) => mapProductRow(row as Record<string, unknown>))
      : [];
    res.json({ ok: true, products });
  } catch (err) {
    next(err);
  }
});

// Syncs brand/CTA (site_settings.navbar_config) and nav links (menus/menu_items, navbar_main).
adminRouter.put('/admin/settings/navbar', requireAdminAuth, async (req, res, next) => {
  try {
    const b = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const navbar = sanitizeNavbarConfig(b);

    const menuRes = await pool.query<{ id: number }>(
      `SELECT id FROM public.menus WHERE location_slug = 'navbar_main' LIMIT 1`,
    );
    let menuId = Number(menuRes.rows[0]?.id || 0);
    if (!menuId) {
      const created = await pool.query<{ id: number }>(
        `INSERT INTO public.menus (location_slug, name, description)
         VALUES ('navbar_main', 'Main Navbar', 'Primary site navigation') RETURNING id`,
      );
      menuId = Number(created.rows[0].id);
    }

    const itemsRes = await pool.query<{ id: number }>(
      `SELECT id FROM public.menu_items WHERE menu_id = $1`,
      [menuId],
    );
    const existingIds = new Set(itemsRes.rows.map((row) => Number(row.id)));
    const keptIds: number[] = [];

    for (let index = 0; index < navbar.links.length; index += 1) {
      const link = navbar.links[index];
      const numericId = Number(link.id);
      const isExternal = /^https?:\/\//i.test(link.href);
      const iconName = link.mobileOnly ? 'mobile-only' : null;
      let savedRow: { id: number } | undefined;
      if (Number.isInteger(numericId) && existingIds.has(numericId)) {
        const updated = await pool.query<{ id: number }>(
          `UPDATE public.menu_items
           SET label=$2, path=$3, icon_name=$4, is_external=$5, order_index=$6,
               updated_at=CURRENT_TIMESTAMP
           WHERE id=$1
           RETURNING id`,
          [numericId, link.label, link.href, iconName, isExternal, index + 1],
        );
        savedRow = updated.rows[0];
      } else {
        const inserted = await pool.query<{ id: number }>(
          `INSERT INTO public.menu_items (menu_id, label, path, icon_name, is_external, order_index)
           VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`,
          [menuId, link.label, link.href, iconName, isExternal, index + 1],
        );
        savedRow = inserted.rows[0];
      }
      if (savedRow) keptIds.push(Number(savedRow.id));
    }

    if (keptIds.length > 0) {
      await pool.query(
        `DELETE FROM public.menu_items WHERE menu_id = $1 AND NOT (id = ANY($2::int[]))`,
        [menuId, keptIds],
      );
    } else {
      await pool.query(`DELETE FROM public.menu_items WHERE menu_id = $1`, [menuId]);
    }

    await upsertSiteSetting(
      'navbar_config',
      JSON.stringify({ brandName: navbar.brandName, ctaLabel: navbar.ctaLabel }),
      'json',
      'Navbar brand name and contact button label',
    );

    const fresh = await fetchNavbarConfig();
    res.json({ ok: true, navbar: fresh || navbar });
  } catch (err) {
    next(err);
  }
});

adminRouter.put('/admin/settings/hanging-tiles', requireAdminAuth, async (req, res, next) => {
  try {
    const b = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const hangingTiles = sanitizeHangingTilesConfig(b);
    await upsertSiteSetting(
      'hanging_tiles_config',
      JSON.stringify(hangingTiles),
      'json',
      'Hero hanging tiles on/off switch and per-tile icon choice',
    );
    res.json({ ok: true, hangingTiles });
  } catch (err) {
    next(err);
  }
});

adminRouter.put('/admin/settings/it-support-partners', requireAdminAuth, async (req, res, next) => {
  try {
    const b = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const itSupportPartners = await replaceItSupportPartners(b.partners);
    res.json({ ok: true, itSupportPartners });
  } catch (err) {
    next(err);
  }
});

adminRouter.put('/admin/settings/testimonials', requireAdminAuth, async (req, res, next) => {
  try {
    const b = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const testimonials = await replaceTestimonials(b.testimonials);
    res.json({ ok: true, testimonials });
  } catch (err) {
    next(err);
  }
});

/** One-click database backup export (JSON) for the admin. */
adminRouter.get('/admin/backup/export', requireAdminAuth, async (_req, res, next) => {
  try {
    const tables = [
      'site_settings',
      'it_support_partners',
      'testimonials',
      'spotlight_posts',
      'internship_applications',
      'intern_profiles',
      'intern_documents',
      'intern_showcase_items',
      'intern_company_recognitions',
      'contact_submissions',
      'projects',
      'wings',
      'leadership',
      'products',
    ];
    const dump: Record<string, unknown> = {
      exportedAt: new Date().toISOString(),
      source: 'tect0nic.com admin backup',
      tables: {},
    };
    for (const table of tables) {
      try {
        const result = await pool.query(`SELECT * FROM public.${table}`);
        (dump.tables as Record<string, unknown>)[table] = result.rows;
      } catch {
        (dump.tables as Record<string, unknown>)[table] = null;
      }
    }
    res.setHeader('Content-Type', 'application/json');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="tectonic-backup-${new Date().toISOString().slice(0, 10)}.json"`,
    );
    res.send(JSON.stringify(dump, null, 2));
  } catch (err) {
    next(err);
  }
});

adminRouter.put('/admin/settings/home-sections', requireAdminAuth, async (req, res, next) => {
  try {
    const b = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const homeSections = sanitizeHomeSections(b.sections);
    await upsertSiteSetting(
      'home_sections_config',
      JSON.stringify(homeSections),
      'json',
      'Homepage section visibility and order',
    );
    res.json({ ok: true, homeSections });
  } catch (err) {
    next(err);
  }
});

adminRouter.put('/admin/settings/hero-background', requireAdminAuth, async (req, res, next) => {
  try {
    const heroBackground = sanitizeHeroBackgroundConfig(req.body);
    await upsertSiteSetting(
      'hero_background_config',
      JSON.stringify(heroBackground),
      'json',
      'Hero background animation on/off switch and variant choice',
    );
    res.json({ ok: true, heroBackground });
  } catch (err) {
    next(err);
  }
});

// Admin-only trusted embed snippet (e.g. Tectobox widget). Stored raw by
// design: only an authenticated admin can set it, and it is only served to
// visitors while enabled (see fetchBootstrapData).
adminRouter.put('/admin/settings/custom-script', requireAdminAuth, async (req, res, next) => {
  try {
    const b = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const code = typeof b.code === 'string' ? b.code.slice(0, 20000) : '';
    const customScript: CustomScriptConfig = { enabled: b.enabled === true, code };
    await upsertSiteSetting(
      'custom_script_config',
      JSON.stringify(customScript),
      'json',
      'Admin custom embed script snippet and on/off switch',
    );
    res.json({ ok: true, customScript });
  } catch (err) {
    next(err);
  }
});


// ─── Company & Contact content (fully admin-dynamic) ────────────────────────

adminRouter.get('/admin/company', requireAdminAuth, async (_req, res, next) => {
  try {
    const settings = await pool.query(
      `SELECT key, value FROM public.site_settings WHERE key IN ('company_content','contact_info')`,
    );
    const map: Record<string, unknown> = {};
    for (const row of settings.rows) {
      try { map[row.key] = JSON.parse(row.value); } catch { map[row.key] = {}; }
    }
    const missions = await pool
      .query(`SELECT id, title, description, order_index FROM public.company_missions ORDER BY order_index ASC, id ASC`)
      .catch(() => ({ rows: [] as unknown[] }));
    const roadmap = await pool
      .query(`SELECT id, quarter, year, title, description, progress, status FROM public.roadmap_items ORDER BY order_index ASC, id ASC`)
      .catch(() => ({ rows: [] as unknown[] }));
    res.json({ ok: true, company: map.company_content || {}, contact: map.contact_info || {}, missions: missions.rows, roadmap: roadmap.rows });
  } catch (err) { next(err); }
});

adminRouter.put('/admin/company', requireAdminAuth, async (req, res, next) => {
  try {
    const b = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, any>;
    const cleanStats = Array.isArray(b.stats)
      ? b.stats.map((x: any) => ({ label: sanitizePlainText(x?.label, 60), value: sanitizePlainText(x?.value, 60) })).filter((x: any) => x.label || x.value)
      : [];
    const achievements = Array.isArray(b.achievements)
      ? b.achievements.map((x: any) => ({ title: sanitizePlainText(x?.title, 160), issuer: sanitizePlainText(x?.issuer, 160), year: sanitizePlainText(x?.year, 20) })).filter((x: any) => x.title)
      : [];
    const company = {
      content: {
        hero: {
          badge: sanitizePlainText(b.eyebrow, 80),
          title: { prefix: sanitizePlainText(b.headlinePrefix, 80), highlight: sanitizePlainText(b.headlineHighlight, 80) },
          description: sanitizePlainText(b.lead, 600),
        },
        mission: { text1: sanitizePlainText(b.story, 1500), highlight: '', text2: '' },
        stats: cleanStats,
      },
      achievements,
    };
    const contact = {
      address: {
        street: sanitizePlainText(b.city, 120),
        sector: sanitizePlainText(b.country, 80),
        coordinates: sanitizePlainText(b.coordinates, 80),
      },
      contact: { email: sanitizePlainText(b.email, 160), phone: sanitizePlainText(b.phone, 40) },
      socials: {
        facebook: safeUrl(b.facebook) || '',
        linkedin: safeUrl(b.linkedin) || '',
        whatsapp: safeUrl(b.whatsapp) || '',
      },
    };
    await upsertSiteSetting('company_content', JSON.stringify(company), 'json', 'Company page content');
    await upsertSiteSetting('contact_info', JSON.stringify(contact), 'json', 'Contact details & socials');

    if (Array.isArray(b.missions)) {
      await pool.query(`DELETE FROM public.company_missions`).catch(() => {});
      let i = 0;
      for (const m of b.missions) {
        const title = sanitizePlainText(m?.title, 160);
        if (!title) continue;
        await pool.query(
          `INSERT INTO public.company_missions (title, description, order_index) VALUES ($1,$2,$3)`,
          [title, sanitizePlainText(m?.description, 600), i++],
        ).catch(() => {});
      }
    }
    res.json({ ok: true });
  } catch (err) { next(err); }
});

adminRouter.post('/admin/roadmap', requireAdminAuth, async (req, res, next) => {
  try {
    const b = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const title = sanitizePlainText(b.title, 120);
    if (!title) { res.status(400).json({ ok: false, error: 'Title required.' }); return; }
    const inserted = await pool.query(
      `INSERT INTO public.roadmap_items (quarter, year, title, description, progress, status, order_index)
       VALUES ($1,$2,$3,$4,$5,$6, COALESCE((SELECT MAX(order_index) FROM public.roadmap_items),-1)+1) RETURNING *`,
      [sanitizePlainText(b.quarter, 40) || 'Q1', Number(b.year) || 2026, title,
       sanitizePlainText(b.description, 500), Math.max(0, Math.min(100, Number(b.progress) || 0)),
       sanitizePlainText(b.status, 40) || 'SCHEDULED'],
    );
    res.status(201).json({ ok: true, item: inserted.rows[0] });
  } catch (err) { next(err); }
});

adminRouter.delete('/admin/roadmap/:id', requireAdminAuth, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const del = await pool.query(`DELETE FROM public.roadmap_items WHERE id = $1 RETURNING id`, [id]);
    if (!del.rows.length) { res.status(404).json({ ok: false, error: 'Roadmap item not found.' }); return; }
    res.json({ ok: true, deletedId: id });
  } catch (err) { next(err); }
});

adminRouter.put('/admin/roadmap/:id', requireAdminAuth, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ ok: false, error: 'Invalid roadmap ID.' });
      return;
    }
    const b = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const quarter = sanitizePlainText(b.quarter, 40);
    const title = sanitizePlainText(b.title, 120);
    const description = sanitizePlainText(b.description, 500);
    const status = sanitizePlainText(b.status, 40);
    const progress = Math.max(0, Math.min(100, Number(b.progress) || 0));

    const updated = await pool.query(
      `UPDATE public.roadmap_items
       SET quarter = $2, title = $3, description = $4, progress = $5, status = $6, updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [id, quarter, title, description, progress, status],
    );

    if (updated.rows.length === 0) {
      res.status(404).json({ ok: false, error: 'Roadmap item not found.' });
      return;
    }
    res.json({ ok: true, item: updated.rows[0] });
  } catch (err) {
    next(err);
  }
});

// ─── Dedicated Contact Submissions Inbox Endpoints ───────────────────────────

adminRouter.get('/admin/contacts', requireAdminAuth, async (_req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT id, name, email, phone, subject, message, COALESCE(status, 'New') AS status, read_at, created_at
       FROM public.contact_submissions
       ORDER BY created_at DESC
       LIMIT 100`,
    );
    res.json({ ok: true, contacts: result.rows });
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/admin/contacts/:id', requireAdminAuth, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ ok: false, error: 'Invalid contact ID.' });
      return;
    }
    const b = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const rawStatus = typeof b.status === 'string' ? b.status : 'Reviewed';
    const status = ['New', 'Reviewed', 'Archived'].includes(rawStatus) ? rawStatus : 'Reviewed';

    const updated = await pool.query(
      `UPDATE public.contact_submissions
       SET status = $2,
           read_at = CASE WHEN $2 = 'New' THEN NULL ELSE COALESCE(read_at, NOW()) END
       WHERE id = $1
       RETURNING id, name, email, phone, subject, message, status, read_at, created_at`,
      [id, status],
    );
    if (updated.rows.length === 0) {
      res.status(404).json({ ok: false, error: 'Submission not found.' });
      return;
    }
    res.json({ ok: true, contact: updated.rows[0] });
  } catch (err) {
    next(err);
  }
});

adminRouter.delete('/admin/contacts/:id', requireAdminAuth, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ ok: false, error: 'Invalid contact ID.' });
      return;
    }
    const del = await pool.query(`DELETE FROM public.contact_submissions WHERE id = $1 RETURNING id`, [
      id,
    ]);
    if (del.rows.length === 0) {
      res.status(404).json({ ok: false, error: 'Submission not found.' });
      return;
    }
    res.json({ ok: true, deletedId: id });
  } catch (err) {
    next(err);
  }
});

// ─── Admin Self-Service Account Center ─────────────────────────────────────────
adminRouter.get('/admin/account', requireAdminAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const uid = req.adminUser?.uid;
    const result = await pool.query<{
      id: number;
      email: string;
      name: string | null;
      role: string | null;
      last_login: string | null;
      created_at: string | null;
    }>(
      `SELECT id, email, name, role, last_login, created_at
       FROM public.users
       WHERE id = $1
       LIMIT 1`,
      [uid],
    );
    const row = result.rows[0];
    if (!row) {
      res.status(404).json({ ok: false, error: 'Account not found.' });
      return;
    }
    res.json({
      ok: true,
      account: {
        uid: row.id,
        email: row.email,
        name: row.name || 'Admin',
        role: row.role || 'admin',
        lastLogin: row.last_login,
        createdAt: row.created_at,
      },
    });
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/admin/account/profile', requireAdminAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const uid = req.adminUser?.uid;
    const b = (req.body || {}) as Record<string, unknown>;
    const name = sanitizePlainText(b.name, 100);
    const email = sanitizePlainText(b.email, 160).toLowerCase();

    if (name.length < 2) {
      res.status(400).json({ ok: false, error: 'Name must be at least 2 characters.' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      res.status(400).json({ ok: false, error: 'Please provide a valid email address.' });
      return;
    }

    const dup = await pool.query(`SELECT id FROM public.users WHERE lower(email) = $1 AND id <> $2 LIMIT 1`, [
      email,
      uid,
    ]);
    if (dup.rows.length > 0) {
      res.status(409).json({ ok: false, error: 'That email is already in use by another account.' });
      return;
    }

    const updated = await pool.query<{ id: number; email: string; name: string; role: string }>(
      `UPDATE public.users
       SET name = $2, email = $3
       WHERE id = $1
       RETURNING id, email, name, role`,
      [uid, name, email],
    );
    const row = updated.rows[0];
    if (!row) {
      res.status(404).json({ ok: false, error: 'Account not found.' });
      return;
    }

    const nextUser = {
      uid: row.id,
      email: row.email,
      name: row.name || 'Admin',
      role: row.role || 'admin',
    };
    const token = signSessionToken(nextUser);
    setSessionCookie(res, token);

    res.json({ ok: true, user: nextUser });
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/admin/account/password', requireAdminAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const uid = req.adminUser?.uid;
    const b = (req.body || {}) as Record<string, unknown>;
    const currentPassword = typeof b.currentPassword === 'string' ? b.currentPassword : '';
    const newPassword = typeof b.newPassword === 'string' ? b.newPassword : '';

    if (!currentPassword) {
      res.status(400).json({ ok: false, error: 'Current password is required.' });
      return;
    }
    if (newPassword.length < 6 || newPassword.length > 128) {
      res.status(400).json({ ok: false, error: 'New password must be between 6 and 128 characters.' });
      return;
    }

    const userRes = await pool.query<{ id: number; password_hash: string }>(
      `SELECT id, password_hash FROM public.users WHERE id = $1 LIMIT 1`,
      [uid],
    );
    const row = userRes.rows[0];
    if (!row) {
      res.status(404).json({ ok: false, error: 'Account not found.' });
      return;
    }

    const valid = await bcrypt.compare(currentPassword, row.password_hash);
    if (!valid) {
      res.status(401).json({ ok: false, error: 'Current password is incorrect.' });
      return;
    }

    const nextHash = await bcrypt.hash(newPassword, 10);
    await pool.query(`UPDATE public.users SET password_hash = $2 WHERE id = $1`, [uid, nextHash]);

    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

// ─── Full Organization Account Center (Admins, Management & Interns) ──────────
adminRouter.get('/admin/accounts/directory', requireAdminAuth, async (_req, res, next) => {
  try {
    const [adminsRes, internsRes, bioRes] = await Promise.all([
      pool.query<{
        id: number;
        email: string;
        name: string | null;
        role: string | null;
        is_active: boolean | null;
        last_login: string | null;
        created_at: string | null;
      }>(
        `SELECT id, email, name, role, is_active, last_login, created_at
         FROM public.users
         ORDER BY id ASC`,
      ),
      pool.query<{
        id: number;
        full_name: string;
        email: string;
        cohort: string | null;
        wing: string | null;
        track: string | null;
        status: string | null;
        intern_code: string | null;
        last_login: string | null;
      }>(
        `SELECT id, full_name, email, cohort, wing, track, status, intern_code, last_login
         FROM public.intern_profiles
         ORDER BY id DESC`,
      ),
      pool
        .query<{ user_role: string; user_id: number; cnt: number }>(
          `SELECT user_role, user_id, COUNT(*)::int AS cnt
           FROM public.portal_biometric_credentials
           GROUP BY user_role, user_id`,
        )
        .catch(() => ({ rows: [] as Array<{ user_role: string; user_id: number; cnt: number }> })),
    ]);

    const bioMap = new Map<string, number>();
    for (const row of bioRes.rows) {
      bioMap.set(`${row.user_role}:${row.user_id}`, row.cnt);
    }

    res.json({
      ok: true,
      admins: adminsRes.rows.map((a) => ({
        id: a.id,
        email: a.email,
        name: a.name || 'Admin',
        role: a.role || 'admin',
        isActive: a.is_active !== false,
        lastLogin: a.last_login,
        createdAt: a.created_at,
        biometricCount: bioMap.get(`admin:${a.id}`) || bioMap.get(`${a.role}:${a.id}`) || 0,
      })),
      interns: internsRes.rows.map((i) => ({
        id: i.id,
        name: i.full_name,
        email: i.email,
        cohortCode: i.cohort || '01',
        preferredWing: i.wing || 'Tect0nic',
        track: i.track || '',
        status: i.status || 'Active',
        portalEnabled: (i.status || 'Active') === 'Active',
        referenceCode: i.intern_code || '',
        lastLogin: i.last_login,
        biometricCount: bioMap.get(`intern:${i.id}`) || 0,
      })),
    });
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/admin/accounts/admins', requireAdminAuth, async (req, res, next) => {
  try {
    const b = (req.body || {}) as Record<string, unknown>;
    const name = sanitizePlainText(b.name, 100);
    const email = sanitizePlainText(b.email, 160).toLowerCase();
    const role = sanitizePlainText(b.role, 40) || 'admin';
    const password = typeof b.password === 'string' ? b.password : '';

    if (name.length < 2) {
      res.status(400).json({ ok: false, error: 'Name must be at least 2 characters.' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      res.status(400).json({ ok: false, error: 'Valid email is required.' });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ ok: false, error: 'Password must be between 6 and 128 characters.' });
      return;
    }

    const exists = await pool.query(`SELECT id FROM public.users WHERE lower(email) = $1 LIMIT 1`, [
      email,
    ]);
    if (exists.rows.length > 0) {
      res.status(409).json({ ok: false, error: 'An account with that email already exists.' });
      return;
    }

    const hash = await bcrypt.hash(password, 10);
    const ins = await pool.query<{ id: number; email: string; name: string; role: string; is_active: boolean }>(
      `INSERT INTO public.users (email, password_hash, name, role, is_active)
       VALUES ($1, $2, $3, $4, true)
       RETURNING id, email, name, role, is_active`,
      [email, hash, name, role],
    );

    res.status(201).json({ ok: true, admin: ins.rows[0] });
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/admin/accounts/admins/:id', requireAdminAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ ok: false, error: 'Invalid account ID.' });
      return;
    }
    const b = (req.body || {}) as Record<string, unknown>;
    const name = sanitizePlainText(b.name, 100);
    const email = sanitizePlainText(b.email, 160).toLowerCase();
    const role = sanitizePlainText(b.role, 40) || 'admin';
    const isActive = b.isActive !== false;

    if (!isActive && req.adminUser?.uid === id) {
      res.status(400).json({ ok: false, error: 'You cannot deactivate your own active session account.' });
      return;
    }
    if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      res.status(400).json({ ok: false, error: 'Valid name and email are required.' });
      return;
    }

    const updated = await pool.query(
      `UPDATE public.users
       SET name = $2, email = $3, role = $4, is_active = $5
       WHERE id = $1
       RETURNING id, email, name, role, is_active`,
      [id, name, email, role, isActive],
    );
    if (updated.rows.length === 0) {
      res.status(404).json({ ok: false, error: 'Account not found.' });
      return;
    }
    res.json({ ok: true, admin: updated.rows[0] });
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/admin/accounts/admins/:id/reset-password', requireAdminAuth, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ ok: false, error: 'Invalid account ID.' });
      return;
    }
    const b = (req.body || {}) as Record<string, unknown>;
    const newPassword = typeof b.newPassword === 'string' ? b.newPassword : '';
    if (newPassword.length < 6 || newPassword.length > 128) {
      res.status(400).json({ ok: false, error: 'New password must be between 6 and 128 characters.' });
      return;
    }
    const hash = await bcrypt.hash(newPassword, 10);
    const upd = await pool.query(`UPDATE public.users SET password_hash = $2 WHERE id = $1 RETURNING id`, [
      id,
      hash,
    ]);
    if (upd.rows.length === 0) {
      res.status(404).json({ ok: false, error: 'Account not found.' });
      return;
    }
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/admin/accounts/interns/:id/reset-password', requireAdminAuth, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ ok: false, error: 'Invalid intern ID.' });
      return;
    }
    const b = (req.body || {}) as Record<string, unknown>;
    const newPassword = typeof b.newPassword === 'string' ? b.newPassword : '';
    if (newPassword.length < 6 || newPassword.length > 128) {
      res.status(400).json({ ok: false, error: 'New password must be between 6 and 128 characters.' });
      return;
    }
    const hash = await bcrypt.hash(newPassword, 10);
    const upd = await pool.query(
      `UPDATE public.intern_profiles
       SET password_hash = $2, status = 'Active'
       WHERE id = $1
       RETURNING id`,
      [id, hash],
    );
    if (upd.rows.length === 0) {
      res.status(404).json({ ok: false, error: 'Intern account not found.' });
      return;
    }
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/admin/accounts/interns/:id/status', requireAdminAuth, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ ok: false, error: 'Invalid intern ID.' });
      return;
    }
    const b = (req.body || {}) as Record<string, unknown>;
    const status = sanitizePlainText(b.status, 30) || 'Active';
    const upd = await pool.query(
      `UPDATE public.intern_profiles
       SET status = $2
       WHERE id = $1
       RETURNING id, status`,
      [id, status],
    );
    if (upd.rows.length === 0) {
      res.status(404).json({ ok: false, error: 'Intern account not found.' });
      return;
    }
    res.json({ ok: true, intern: upd.rows[0] });
  } catch (err) {
    next(err);
  }
});

adminRouter.delete('/admin/accounts/biometrics/:role/:id', requireAdminAuth, async (req, res, next) => {
  try {
    const role = sanitizePlainText(req.params.role, 30);
    const id = Number(req.params.id);
    if (!role || !Number.isInteger(id) || id <= 0) {
      res.status(400).json({ ok: false, error: 'Invalid biometric target.' });
      return;
    }
    const del = await pool.query(
      `DELETE FROM public.portal_biometric_credentials WHERE user_id = $1 AND user_role = $2`,
      [id, role],
    );
    res.json({ ok: true, cleared: del.rowCount || 0 });
  } catch (err) {
    next(err);
  }
});

// ─── Spotlight CRUD ──────────────────────────────────────────────────────────

const VALID_SPOTLIGHT_CATEGORIES = new Set([
  'News',
  'Facebook',
  'Partnership',
  'Announcement',
  'Blog',
]);

const VALID_EMBED_KINDS = new Set(['news', 'facebook', 'link']);

function cleanTrackingParams(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    for (const key of ['fbclid', 'gclid', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_content']) {
      parsed.searchParams.delete(key);
    }
    return parsed.toString();
  } catch {
    return rawUrl;
  }
}

function sanitizeSpotlightGallery(input: unknown): string[] {
  if (!Array.isArray(input)) return [];
  const out: string[] = [];
  for (const item of input.slice(0, 12)) {
    const url = safeUrl(item, true);
    if (url) out.push(url);
  }
  return out;
}

function sanitizeSpotlightEmbeds(input: unknown): Record<string, unknown>[] {
  if (!Array.isArray(input)) return [];
  const out: Record<string, unknown>[] = [];
  for (let i = 0; i < Math.min(input.length, 10); i++) {
    const item = input[i];
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const rawUrl = safeUrl(obj.url);
    if (!rawUrl) continue;
    const url = cleanTrackingParams(rawUrl);
    const kind =
      typeof obj.kind === 'string' && VALID_EMBED_KINDS.has(obj.kind) ? obj.kind : 'news';
    const title = sanitizePlainText(obj.title, 200) || url;
    const sourceName = sanitizePlainText(obj.sourceName, 120) || 'External Source';
    const excerpt = sanitizePlainText(obj.excerpt, 400);
    const id = sanitizePlainText(obj.id, 60) || `embed-${Date.now()}-${i}`;
    out.push({
      id,
      kind,
      title,
      sourceName,
      url,
      excerpt: excerpt || undefined,
      embedHtml: Boolean(obj.embedHtml),
    });
  }
  return out;
}

function makeSpotlightSlug(title: string, customSlug?: unknown): string {
  const manual = sanitizePlainText(customSlug, 80)
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (manual) return manual;
  const ascii = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  const suffix = Date.now().toString(36);
  return ascii ? `${ascii}-${suffix}` : `spotlight-${suffix}`;
}

adminRouter.get('/admin/spotlight', requireAdminAuth, async (_req, res, next) => {
  try {
    await ensureSpotlightTable();
    const result = await pool.query(
      `SELECT id, slug, title, category, summary, body, cover_image_url, published_date, featured, embeds, gallery, updated_at
       FROM public.spotlight_posts
       ORDER BY featured DESC, published_date DESC, id DESC`,
    );
    res.json({
      ok: true,
      posts: result.rows.map((r) => mapSpotlightRow(r as Record<string, unknown>)),
    });
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/admin/spotlight', requireAdminAuth, async (req, res, next) => {
  try {
    await ensureSpotlightTable();
    const b = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const title = sanitizePlainText(b.title, 220);
    if (!title) {
      res.status(400).json({ ok: false, error: 'Spotlight title is required.' });
      return;
    }

    const category =
      typeof b.category === 'string' && VALID_SPOTLIGHT_CATEGORIES.has(b.category)
        ? b.category
        : 'News';
    const summary = sanitizePlainText(b.summary, 600);
    const body = typeof b.body === 'string' ? b.body.trim().slice(0, 12000) : '';
    const coverImageUrl = safeUrl(b.coverImageUrl, true) || null;
    const publishedDate =
      sanitizePlainText(b.publishedDate, 32) || new Date().toISOString().slice(0, 10);
    const featured = Boolean(b.featured);
    const embeds = sanitizeSpotlightEmbeds(b.embeds);
    const slug = makeSpotlightSlug(title, b.slug);

    const inserted = await pool.query(
      `INSERT INTO public.spotlight_posts
        (slug, title, category, summary, body, cover_image_url, published_date, featured, embeds, gallery, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, $10::jsonb, NOW())
       RETURNING id, slug, title, category, summary, body, cover_image_url, published_date, featured, embeds, gallery, updated_at`,
      [
        slug,
        title,
        category,
        summary,
        body,
        coverImageUrl,
        publishedDate,
        featured,
        JSON.stringify(embeds),
        JSON.stringify(sanitizeSpotlightGallery(b.gallery)),
      ],
    );

    res.status(201).json({
      ok: true,
      post: mapSpotlightRow(inserted.rows[0] as Record<string, unknown>),
    });
  } catch (err) {
    next(err);
  }
});

adminRouter.put('/admin/spotlight/:id', requireAdminAuth, async (req, res, next) => {
  try {
    await ensureSpotlightTable();
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ ok: false, error: 'Invalid spotlight post ID.' });
      return;
    }

    const b = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const title = sanitizePlainText(b.title, 220);
    if (!title) {
      res.status(400).json({ ok: false, error: 'Spotlight title is required.' });
      return;
    }

    const category =
      typeof b.category === 'string' && VALID_SPOTLIGHT_CATEGORIES.has(b.category)
        ? b.category
        : 'News';
    const summary = sanitizePlainText(b.summary, 600);
    const body = typeof b.body === 'string' ? b.body.trim().slice(0, 12000) : '';
    const coverImageUrl = safeUrl(b.coverImageUrl, true) || null;
    const publishedDate =
      sanitizePlainText(b.publishedDate, 32) || new Date().toISOString().slice(0, 10);
    const featured = Boolean(b.featured);
    const embeds = sanitizeSpotlightEmbeds(b.embeds);

    const updated = await pool.query(
      `UPDATE public.spotlight_posts
       SET title = $1,
           category = $2,
           summary = $3,
           body = $4,
           cover_image_url = $5,
           published_date = $6,
           featured = $7,
           embeds = $8::jsonb,
           gallery = $9::jsonb,
           updated_at = NOW()
       WHERE id = $10
       RETURNING id, slug, title, category, summary, body, cover_image_url, published_date, featured, embeds, gallery, updated_at`,
      [
        title,
        category,
        summary,
        body,
        coverImageUrl,
        publishedDate,
        featured,
        JSON.stringify(embeds),
        JSON.stringify(sanitizeSpotlightGallery(b.gallery)),
        id,
      ],
    );

    if (updated.rows.length === 0) {
      res.status(404).json({ ok: false, error: 'Spotlight post not found.' });
      return;
    }

    res.json({
      ok: true,
      post: mapSpotlightRow(updated.rows[0] as Record<string, unknown>),
    });
  } catch (err) {
    next(err);
  }
});

adminRouter.delete('/admin/spotlight/:id', requireAdminAuth, async (req, res, next) => {
  try {
    await ensureSpotlightTable();
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      res.status(400).json({ ok: false, error: 'Invalid spotlight post ID.' });
      return;
    }

    const del = await pool.query(`DELETE FROM public.spotlight_posts WHERE id = $1 RETURNING id`, [id]);
    if (del.rows.length === 0) {
      res.status(404).json({ ok: false, error: 'Spotlight post not found.' });
      return;
    }

    res.json({ ok: true, deletedId: id });
  } catch (err) {
    next(err);
  }
});
