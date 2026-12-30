import { pool } from './db.js';
import type { ValidatedContactPayload } from './security.js';
import type { TectonicProject, VectorPattern } from '../src/data/projectsData.js';
import type { TectonicWing, WingMarkVariant } from '../src/data/wingsData.js';
import type {
  ClientProfileDetail,
  EcosystemPartner,
  IndustryVertical,
} from '../src/data/clientsData.js';
import type { CompanyMember, CompanyPillar } from '../src/data/companyData.js';
import type { CustomButtonSpec } from '../src/types/customButton.js';
import type { SpotlightCategory, SpotlightEmbed, SpotlightPost } from '../src/types/spotlight.js';
import { DEFAULT_SPOTLIGHT_POSTS } from '../src/data/spotlightData.js';
import type {
  CustomScriptConfig,
  HangingTilesConfig,
  HeroBackgroundConfig,
  HomeSectionSetting,
  ItSupportPartner,
  NavbarConfig,
  Testimonial,
  SiteProduct,
} from '../src/types/siteContent.js';
import {
  DEFAULT_HANGING_TILES_CONFIG,
  DEFAULT_IT_SUPPORT_PARTNERS,
  sanitizeHangingTilesConfig,
  sanitizeHeroBackgroundConfig,
  sanitizeItSupportPartners,
  sanitizeHomeSections,
  sanitizeTestimonials,
} from '../src/data/siteContentData.js';

const PROJECT_PALETTES: {
  sheetBg: string;
  bgGradient: string;
  accent: string;
  vectorPattern: VectorPattern;
}[] = [
  {
    sheetBg: '#f4c9b4',
    bgGradient: 'linear-gradient(155deg, #1b2845 0%, #274060 100%)',
    accent: '#3A9AD9',
    vectorPattern: 'wave',
  },
  {
    sheetBg: '#d7e7f2',
    bgGradient: 'linear-gradient(155deg, #16181d 0%, #2c3038 100%)',
    accent: '#E8B51A',
    vectorPattern: 'pulse',
  },
  {
    sheetBg: '#f2ded0',
    bgGradient: 'linear-gradient(155deg, #102a24 0%, #245c4b 100%)',
    accent: '#3C873A',
    vectorPattern: 'grid',
  },
  {
    sheetBg: '#d6e3f4',
    bgGradient: 'linear-gradient(155deg, #1b1d22 0%, #32363f 100%)',
    accent: '#F08A2A',
    vectorPattern: 'orbit',
  },
  {
    sheetBg: '#e4dcf2',
    bgGradient: 'linear-gradient(155deg, #1f172b 0%, #37284d 100%)',
    accent: '#A78BFA',
    vectorPattern: 'helix',
  },
  {
    sheetBg: '#dce8e0',
    bgGradient: 'linear-gradient(155deg, #11221c 0%, #1d3a30 100%)',
    accent: '#48C78E',
    vectorPattern: 'lattice',
  },
  {
    sheetBg: '#d9e3f0',
    bgGradient: 'linear-gradient(155deg, #101828 0%, #1d2939 100%)',
    accent: '#38BDF8',
    vectorPattern: 'prism',
  },
  {
    sheetBg: '#f4d9e3',
    bgGradient: 'linear-gradient(155deg, #27131d 0%, #4b1d33 100%)',
    accent: '#F0287A',
    vectorPattern: 'mesh',
  },
  {
    sheetBg: '#f6e4b8',
    bgGradient: 'linear-gradient(155deg, #241914 0%, #442c20 100%)',
    accent: '#FB923C',
    vectorPattern: 'beacon',
  },
];

function slugifyId(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function makeInitials(title: string): string {
  const words = title.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  return title.slice(0, 2).toUpperCase();
}

function inferTechStack(category: string, solution: string): string[] {
  const text = `${category} ${solution}`.toLowerCase();
  const stack: string[] = [];
  if (text.includes('next.js') || text.includes('nextjs')) stack.push('Next.js');
  if (text.includes('react')) stack.push('React');
  if (text.includes('node')) stack.push('Node.js');
  if (text.includes('django')) stack.push('Django');
  if (text.includes('python')) stack.push('Python');
  if (text.includes('qdrant')) stack.push('Qdrant');
  if (text.includes('bullmq')) stack.push('BullMQ');
  if (text.includes('redis')) stack.push('Redis');
  if (text.includes('firebase')) stack.push('Firebase');
  if (text.includes('exchangerate')) stack.push('ExchangeRate API');
  if (text.includes('stripe')) stack.push('Stripe');
  if (text.includes('google generative ai') || text.includes('gemini')) stack.push('Google GenAI');
  if (text.includes('llm')) stack.push('LLMs');
  if (text.includes('canvas')) stack.push('Canvas API');
  if (text.includes('typescript')) stack.push('TypeScript');
  if (stack.length >= 2) return stack.slice(0, 4);
  return ['Next.js', 'TypeScript', 'Node.js', 'PostgreSQL'];
}

function extractHeadlineMetric(impact: string, category: string): string {
  const pct = impact.match(/(\d+(?:\.\d+)?%)/)?.[1];
  if (pct) {
    if (impact.toLowerCase().includes('reduced')) return `-${pct} Time`;
    return `${pct} Score`;
  }
  const plusCount = impact.match(/(\d+\+)/)?.[1];
  if (plusCount) return `${plusCount} Active`;
  if (impact.toLowerCase().includes('bullmq')) return 'Async RAG';
  if (impact.toLowerCase().includes('exchangerate')) return 'Live Sync';
  if (impact.toLowerCase().includes('google generative ai')) return 'Live AI';
  return category;
}

function safeJsonParse<T>(raw: string | null | undefined): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export interface RoadmapItem {
  id: string;
  quarter: string;
  year: number;
  title: string;
  description: string;
  progress: number;
  status: string;
}

export interface DbBootstrapPayload {
  projects: TectonicProject[];
  partners: EcosystemPartner[];
  industries: IndustryVertical[];
  clientProfiles: Record<string, ClientProfileDetail>;
  clientsHidden: string[];
  wings: TectonicWing[];
  company: {
    about: {
      eyebrow: string;
      headline: string;
      lead: string;
      story: string;
      stats: { label: string; value: string }[];
    };
    pillars: CompanyPillar[];
    members: CompanyMember[];
    achievements: { title: string; issuer: string; year: string }[];
    roadmap: RoadmapItem[];
  };
  contact: {
    city: string;
    coordinates: string;
    email: string;
    phone: string;
    phoneDial: string;
    whatsappHref: string;
    facebookHref: string;
    linkedinHref: string;
  };
  hero: {
    tagline: string;
    description: string;
    customButtons?: CustomButtonSpec[];
  };
  themeDefaults: {
    presetId: string;
    bg: string;
    accent: string;
    cornerStyle: 'sharp' | 'editorial' | 'soft';
    defaultHeroMode: 0 | 1 | 2;
    topBarBg: string;
    topBarText: string;
  };
  spotlight: SpotlightPost[];
  products: SiteProduct[];
  navbar?: NavbarConfig;
  hangingTiles?: HangingTilesConfig;
  heroBackground?: HeroBackgroundConfig;
  customScript?: CustomScriptConfig;
  itSupportPartners?: ItSupportPartner[];
  testimonials?: Testimonial[];
  homeSections?: HomeSectionSetting[];
}

let siteContentSeeded: Promise<void> | null = null;

/**
 * Make sure the admin-editable home content (products, navbar, hanging tiles)
 * exists in site_settings. Existing rows are never overwritten.
 */
async function ensureSiteContentSeeded(): Promise<void> {
  if (siteContentSeeded) return siteContentSeeded;
  siteContentSeeded = (async () => {
    const defaults: [string, string, string][] = [
      [
        'navbar_config',
        JSON.stringify({ brandName: 'Tectonic', ctaLabel: 'Contact' }),
        'Navbar brand name and contact button label (links live in menus/menu_items)',
      ],
      [
        'hanging_tiles_config',
        JSON.stringify(DEFAULT_HANGING_TILES_CONFIG),
        'Hero hanging tiles on/off switch and per-tile icon choice',
      ],
    ];
    for (const [key, value, description] of defaults) {
      await pool.query(
        `INSERT INTO public.site_settings (key, value, type, description)
         SELECT $1, $2, 'json', $3
         WHERE NOT EXISTS (SELECT 1 FROM public.site_settings WHERE key = $1)`,
        [key, value, description],
      );
    }
  })().catch((err) => {
    siteContentSeeded = null;
    throw err;
  });
  return siteContentSeeded;
}

let spotlightTableReady: Promise<void> | null = null;

export async function ensureSpotlightTable(): Promise<void> {
  if (spotlightTableReady) return spotlightTableReady;
  spotlightTableReady = (async () => {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS public.spotlight_posts (
        id SERIAL PRIMARY KEY,
        slug TEXT NOT NULL UNIQUE,
        title TEXT NOT NULL,
        category TEXT NOT NULL DEFAULT 'News',
        summary TEXT NOT NULL DEFAULT '',
        body TEXT NOT NULL DEFAULT '',
        cover_image_url TEXT,
        published_date TEXT NOT NULL DEFAULT '',
        featured BOOLEAN NOT NULL DEFAULT false,
        embeds JSONB NOT NULL DEFAULT '[]'::jsonb,
        gallery JSONB NOT NULL DEFAULT '[]'::jsonb,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    // Seed code-defined default posts once each. A seed log records which
    // defaults were already inserted, so a post deleted later from the
    // admin panel is never resurrected, while a newly added default post
    // still reaches databases that already hold older posts.
    await pool.query(
      `ALTER TABLE public.spotlight_posts ADD COLUMN IF NOT EXISTS gallery JSONB NOT NULL DEFAULT '[]'::jsonb`,
    );
    await pool.query(`
      CREATE TABLE IF NOT EXISTS public.spotlight_seed_log (
        slug TEXT PRIMARY KEY,
        seeded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    for (const post of DEFAULT_SPOTLIGHT_POSTS) {
      const logged = await pool.query(
        `INSERT INTO public.spotlight_seed_log (slug) VALUES ($1)
         ON CONFLICT (slug) DO NOTHING
         RETURNING slug`,
        [post.slug],
      );
      if (logged.rowCount === 0) continue;
      await pool.query(
        `INSERT INTO public.spotlight_posts
          (slug, title, category, summary, body, cover_image_url, published_date, featured, embeds, gallery)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, $10::jsonb)
         ON CONFLICT (slug) DO NOTHING`,
        [
          post.slug,
          post.title,
          post.category,
          post.summary,
          post.body,
          post.coverImageUrl || null,
          post.publishedDate,
          Boolean(post.featured),
          JSON.stringify(post.embeds || []),
          JSON.stringify(post.gallery || []),
        ],
      );
    }
  })().catch((err) => {
    spotlightTableReady = null;
    throw err;
  });
  return spotlightTableReady;
}

const VALID_SPOTLIGHT_CATEGORIES = new Set<SpotlightCategory>([
  'News',
  'Facebook',
  'Partnership',
  'Announcement',
  'Blog',
]);

export function mapSpotlightRow(row: Record<string, unknown>): SpotlightPost {
  const rawCategory = String(row.category || 'News') as SpotlightCategory;
  const category: SpotlightCategory = VALID_SPOTLIGHT_CATEGORIES.has(rawCategory) ? rawCategory : 'News';
  const rawEmbeds = Array.isArray(row.embeds) ? (row.embeds as SpotlightEmbed[]) : [];
  return {
    id: String(row.id ?? ''),
    slug: String(row.slug ?? ''),
    title: String(row.title ?? ''),
    category,
    summary: String(row.summary ?? ''),
    body: String(row.body ?? ''),
    coverImageUrl: row.cover_image_url ? String(row.cover_image_url) : undefined,
    gallery: Array.isArray(row.gallery)
      ? (row.gallery as unknown[]).filter((g): g is string => typeof g === 'string' && g.length > 0)
      : [],
    publishedDate: String(row.published_date ?? ''),
    featured: Boolean(row.featured),
    embeds: rawEmbeds,
    updatedAt: row.updated_at ? String(row.updated_at) : undefined,
  };
}

export function mapProductRow(row: Record<string, unknown>): SiteProduct {
  const rawHighlights = Array.isArray(row.highlights) ? (row.highlights as unknown[]) : [];
  return {
    id: Number(row.id || 0),
    slug: String(row.slug || ''),
    name: String(row.name || ''),
    tagline: String(row.tagline || ''),
    description: String(row.description || ''),
    category: String(row.category || ''),
    accessModel: String(row.access_model || 'Subscription'),
    status: String(row.status || 'Live'),
    liveUrl: row.live_url ? String(row.live_url) : '',
    imageUrl: row.image_url ? String(row.image_url) : '',
    pricingLabel: String(row.pricing_label || ''),
    highlights: rawHighlights.map(String).filter(Boolean),
    accentColor: /^#[0-9a-fA-F]{3,8}$/.test(String(row.accent_color || '')) ? String(row.accent_color) : '#0F766E',
    featured: row.featured !== false,
    orderIndex: Number(row.order_index || 0),
  };
}

let productImageColumnReady: Promise<void> | null = null;
export async function ensureProductImageColumn(): Promise<void> {
  if (productImageColumnReady) return productImageColumnReady;
  productImageColumnReady = pool.query(
    `ALTER TABLE public.products ADD COLUMN IF NOT EXISTS image_url TEXT`,
  ).then(() => undefined).catch((err) => { productImageColumnReady = null; throw err; });
  return productImageColumnReady;
}

export const PRODUCT_SELECT_COLUMNS =
  'id, slug, name, tagline, description, category, access_model, status, live_url, image_url, pricing_label, highlights, accent_color, featured, order_index';

/** Navbar links come from menus/menu_items (navbar_main); brand and CTA from site_settings.navbar_config. */
export async function fetchNavbarConfig(): Promise<NavbarConfig | undefined> {
  const [menuRes, settingRes] = await Promise.all([
    pool.query(
      `SELECT mi.id, mi.label, mi.path, mi.icon_name
       FROM public.menus m
       JOIN public.menu_items mi ON mi.menu_id = m.id
       WHERE m.location_slug = 'navbar_main'
       ORDER BY mi.order_index ASC, mi.id ASC`,
    ),
    pool.query(`SELECT value FROM public.site_settings WHERE key = 'navbar_config' LIMIT 1`),
  ]);
  const cfg = safeJsonParse<{ brandName?: string; ctaLabel?: string }>(settingRes.rows[0]?.value);
  const links = menuRes.rows.map((row) => ({
    id: String(row.id),
    label: String(row.label || ''),
    href: String(row.path || ''),
    mobileOnly: String(row.icon_name || '') === 'mobile-only',
  }));
  const validLinks = links.filter((link) => link.label && link.href);
  if (validLinks.length === 0) return undefined;
  return {
    brandName: cfg?.brandName || 'Tectonic',
    ctaLabel: cfg?.ctaLabel || 'Contact',
    links: validLinks,
  };
}

let itSupportTableReady: Promise<void> | null = null;

/**
 * Deploy-time database update: creates public.it_support_partners if it
 * does not exist yet and seeds the default partners once (only when the
 * table is empty — admin edits are never overwritten). Runs as part of
 * the first bootstrap after every deploy, so no manual migration step.
 */
export async function ensureItSupportPartnersTable(): Promise<void> {
  if (itSupportTableReady) return itSupportTableReady;
  itSupportTableReady = (async () => {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS public.it_support_partners (
        id SERIAL PRIMARY KEY,
        slug TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL,
        short_name TEXT NOT NULL DEFAULT '',
        location TEXT NOT NULL DEFAULT '',
        description TEXT NOT NULL DEFAULT '',
        highlights JSONB NOT NULL DEFAULT '[]'::jsonb,
        logo_src TEXT NOT NULL DEFAULT '',
        logo_alt TEXT NOT NULL DEFAULT '',
        logo_width INTEGER NOT NULL DEFAULT 800,
        logo_height INTEGER NOT NULL DEFAULT 600,
        logo_plate TEXT NOT NULL DEFAULT 'none',
        glow TEXT NOT NULL DEFAULT 'rgba(13, 148, 136, 0.42)',
        href TEXT NOT NULL DEFAULT '',
        link_label TEXT NOT NULL DEFAULT 'Visit',
        is_active BOOLEAN NOT NULL DEFAULT true,
        order_index INTEGER NOT NULL DEFAULT 0,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    const countRes = await pool.query<{ cnt: number }>(
      `SELECT COUNT(*)::int AS cnt FROM public.it_support_partners`,
    );
    if ((countRes.rows[0]?.cnt ?? 0) === 0) {
      for (const [index, partner] of DEFAULT_IT_SUPPORT_PARTNERS.entries()) {
        await pool.query(
          `INSERT INTO public.it_support_partners
            (slug, name, short_name, location, description, highlights, logo_src, logo_alt,
             logo_width, logo_height, logo_plate, glow, href, link_label, is_active, order_index)
           VALUES ($1,$2,$3,$4,$5,$6::jsonb,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)
           ON CONFLICT (slug) DO NOTHING`,
          [
            partner.id,
            partner.name,
            partner.shortName,
            partner.location,
            partner.description,
            JSON.stringify(partner.highlights),
            partner.logoSrc,
            partner.logoAlt,
            partner.logoWidth,
            partner.logoHeight,
            partner.logoPlate,
            partner.glow,
            partner.href,
            partner.linkLabel,
            partner.isActive !== false,
            index,
          ],
        );
      }
    }
  })().catch((err) => {
    itSupportTableReady = null;
    throw err;
  });
  return itSupportTableReady;
}

function mapItSupportPartnerRow(row: Record<string, unknown>): ItSupportPartner {
  return {
    id: String(row.slug ?? ''),
    name: String(row.name ?? ''),
    shortName: String(row.short_name ?? ''),
    location: String(row.location ?? ''),
    description: String(row.description ?? ''),
    highlights: Array.isArray(row.highlights) ? row.highlights.map(String) : [],
    logoSrc: String(row.logo_src ?? ''),
    logoAlt: String(row.logo_alt ?? ''),
    logoWidth: Number(row.logo_width || 800),
    logoHeight: Number(row.logo_height || 600),
    logoPlate: row.logo_plate === 'disc' ? 'disc' : 'none',
    glow: String(row.glow ?? 'rgba(13, 148, 136, 0.42)'),
    href: String(row.href ?? ''),
    linkLabel: String(row.link_label ?? 'Visit'),
    isActive: row.is_active !== false,
  };
}

export async function fetchItSupportPartners(
  activeOnly = true,
): Promise<ItSupportPartner[]> {
  await ensureItSupportPartnersTable();
  await ensureProductImageColumn();
  await ensureTestimonialsTable();
  const res = await pool.query(
    `SELECT slug, name, short_name, location, description, highlights, logo_src, logo_alt,
            logo_width, logo_height, logo_plate, glow, href, link_label, is_active
       FROM public.it_support_partners
      ${activeOnly ? 'WHERE is_active = true' : ''}
      ORDER BY order_index ASC, id ASC`,
  );
  return sanitizeItSupportPartners(res.rows.map((r) => mapItSupportPartnerRow(r)));
}

/** Admin save: replace the whole partner list atomically. */
export async function replaceItSupportPartners(
  input: unknown,
): Promise<ItSupportPartner[]> {
  await ensureItSupportPartnersTable();
  const partners = sanitizeItSupportPartners(input);
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(`DELETE FROM public.it_support_partners`);
    for (const [index, partner] of partners.entries()) {
      await client.query(
        `INSERT INTO public.it_support_partners
          (slug, name, short_name, location, description, highlights, logo_src, logo_alt,
           logo_width, logo_height, logo_plate, glow, href, link_label, is_active, order_index, updated_at)
         VALUES ($1,$2,$3,$4,$5,$6::jsonb,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,NOW())`,
        [
          partner.id,
          partner.name,
          partner.shortName,
          partner.location,
          partner.description,
          JSON.stringify(partner.highlights),
          partner.logoSrc,
          partner.logoAlt,
          partner.logoWidth,
          partner.logoHeight,
          partner.logoPlate,
          partner.glow,
          partner.href,
          partner.linkLabel,
          partner.isActive !== false,
          index,
        ],
      );
    }
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw err;
  } finally {
    client.release();
  }
  return fetchItSupportPartners(false);
}

let testimonialsTableReady: Promise<void> | null = null;

/** Deploy-time: testimonial table auto-created (no seed — only real
 *  client words, added from the admin panel, are ever shown). */
export async function ensureTestimonialsTable(): Promise<void> {
  if (testimonialsTableReady) return testimonialsTableReady;
  testimonialsTableReady = pool
    .query(
      `CREATE TABLE IF NOT EXISTS public.testimonials (
         id SERIAL PRIMARY KEY,
         slug TEXT NOT NULL UNIQUE,
         quote TEXT NOT NULL,
         author_name TEXT NOT NULL,
         author_role TEXT NOT NULL DEFAULT '',
         organisation TEXT NOT NULL DEFAULT '',
         avatar_src TEXT NOT NULL DEFAULT '',
         is_active BOOLEAN NOT NULL DEFAULT true,
         order_index INTEGER NOT NULL DEFAULT 0,
         created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
         updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
       )`,
    )
    .then(() => undefined)
    .catch((err) => {
      testimonialsTableReady = null;
      throw err;
    });
  return testimonialsTableReady;
}

function mapTestimonialRow(row: Record<string, unknown>): Testimonial {
  return {
    id: String(row.slug ?? ''),
    quote: String(row.quote ?? ''),
    authorName: String(row.author_name ?? ''),
    authorRole: String(row.author_role ?? ''),
    organisation: String(row.organisation ?? ''),
    avatarSrc: String(row.avatar_src ?? ''),
    isActive: row.is_active !== false,
  };
}

export async function fetchTestimonials(activeOnly = true): Promise<Testimonial[]> {
  await ensureTestimonialsTable();
  const res = await pool.query(
    `SELECT slug, quote, author_name, author_role, organisation, avatar_src, is_active
       FROM public.testimonials
      ${activeOnly ? 'WHERE is_active = true' : ''}
      ORDER BY order_index ASC, id ASC`,
  );
  return sanitizeTestimonials(res.rows.map((r) => mapTestimonialRow(r)));
}

export async function replaceTestimonials(input: unknown): Promise<Testimonial[]> {
  await ensureTestimonialsTable();
  const testimonials = sanitizeTestimonials(input);
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(`DELETE FROM public.testimonials`);
    for (const [index, item] of testimonials.entries()) {
      await client.query(
        `INSERT INTO public.testimonials
          (slug, quote, author_name, author_role, organisation, avatar_src, is_active, order_index, updated_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,NOW())`,
        [
          item.id,
          item.quote,
          item.authorName,
          item.authorRole,
          item.organisation,
          item.avatarSrc,
          item.isActive !== false,
          index,
        ],
      );
    }
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK').catch(() => undefined);
    throw err;
  } finally {
    client.release();
  }
  return fetchTestimonials(false);
}

let leadershipGroupReady: Promise<void> | null = null;

/** Core (4 co-founders) vs Management team members share the leadership table. */
export async function ensureLeadershipGroupColumn(): Promise<void> {
  if (leadershipGroupReady) return leadershipGroupReady;
  leadershipGroupReady = pool
    .query(
      `ALTER TABLE public.leadership
         ADD COLUMN IF NOT EXISTS member_group TEXT NOT NULL DEFAULT 'core',
         ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
         ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`,
    )
    .then(() => undefined)
    .catch((err) => {
      leadershipGroupReady = null;
      throw err;
    });
  return leadershipGroupReady;
}

export async function fetchBootstrapData(): Promise<DbBootstrapPayload> {
  await ensureLeadershipGroupColumn();
  await ensureSpotlightTable();
  await ensureSiteContentSeeded();
  await ensureItSupportPartnersTable();
  await ensureProductImageColumn();
  await ensureTestimonialsTable();
  const [
    projectsRes,
    wingsRes,
    leadershipRes,
    partnersRes,
    settingsRes,
    socialsRes,
    missionsRes,
    industriesRes,
    roadmapRes,
    spotlightRes,
    productsRes,
    navbar,
    itSupportRes,
    testimonialsRes,
  ] = await Promise.all([
    pool.query(
      `SELECT id, title, slug, category, client_name, challenge_desc, solution_desc, impact_desc, approach_desc, image_url, completion_date, updated_at, results_metrics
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
    pool.query(
      `SELECT id, name, category, description, since_date, order_index
       FROM public.partners
       WHERE COALESCE(is_active, true) = true
       ORDER BY order_index ASC, id ASC`,
    ),
    pool.query(`SELECT key, value FROM public.site_settings`),
    pool.query(
      `SELECT platform_name, url
       FROM public.social_platforms
       WHERE COALESCE(is_active, true) = true
       ORDER BY order_index ASC`,
    ),
    pool.query(
      `SELECT id, title, description, order_index
       FROM public.company_missions
       ORDER BY order_index ASC, id ASC`,
    ),
    pool.query(
      `SELECT id, slug, name, description, order_index
       FROM public.industries
       ORDER BY order_index ASC, id ASC`,
    ),
    pool.query(
      `SELECT id, quarter, year, title, description, progress, status, order_index
       FROM public.roadmap_items
       ORDER BY order_index ASC, id ASC`,
    ),
    pool.query(
      `SELECT id, slug, title, category, summary, body, cover_image_url, published_date, featured, embeds, gallery, updated_at
       FROM public.spotlight_posts
       ORDER BY featured DESC, published_date DESC, id DESC`,
    ),
    pool.query(
      `SELECT ${PRODUCT_SELECT_COLUMNS}
       FROM public.products
       ORDER BY order_index ASC, id ASC`,
    ),
    fetchNavbarConfig(),
    pool.query(
      `SELECT slug, name, short_name, location, description, highlights, logo_src, logo_alt,
              logo_width, logo_height, logo_plate, glow, href, link_label, is_active
         FROM public.it_support_partners
        WHERE is_active = true
        ORDER BY order_index ASC, id ASC`,
    ),
    pool.query(
      `SELECT slug, quote, author_name, author_role, organisation, avatar_src, is_active
         FROM public.testimonials
        WHERE is_active = true
        ORDER BY order_index ASC, id ASC`,
    ),
  ]);

  const settingsMap = new Map<string, string>();
  for (const row of settingsRes.rows) {
    settingsMap.set(row.key, row.value);
  }

  const homeSettings = safeJsonParse<{
    hero?: { description?: string; customButtons?: CustomButtonSpec[] };
  }>(settingsMap.get('home_content'));

  const companySettings = safeJsonParse<{
    content?: {
      hero?: { badge?: string; title?: { prefix?: string; highlight?: string }; description?: string };
      stats?: { label: string; value: string }[];
      mission?: { text1?: string; highlight?: string; text2?: string };
    };
    achievements?: { title: string; issuer: string; year: string }[];
  }>(settingsMap.get('company_content'));

  const contactSettings = safeJsonParse<{
    address?: { street?: string; sector?: string; coordinates?: string };
    contact?: { email?: string; phone?: string };
    socials?: { facebook?: string; linkedin?: string; whatsapp?: string };
  }>(settingsMap.get('contact_info'));

  const clientProfiles =
    safeJsonParse<Record<string, ClientProfileDetail>>(settingsMap.get('clients_profiles')) || {};
  const clientsHidden =
    safeJsonParse<string[]>(settingsMap.get('clients_hidden'))?.filter(
      (x): x is string => typeof x === 'string',
    ) || [];

  const products: SiteProduct[] = productsRes.rows.map((row) =>
    mapProductRow(row as Record<string, unknown>),
  );
  const hangingTiles = sanitizeHangingTilesConfig(
    safeJsonParse<HangingTilesConfig>(settingsMap.get('hanging_tiles_config')),
  );
  const heroBackground = sanitizeHeroBackgroundConfig(
    safeJsonParse<HeroBackgroundConfig>(settingsMap.get('hero_background_config')),
  );
  const homeSections = sanitizeHomeSections(
    safeJsonParse<HomeSectionSetting[]>(settingsMap.get('home_sections_config')),
  );
  const rawCustomScript = safeJsonParse<CustomScriptConfig>(
    settingsMap.get('custom_script_config'),
  );
  // Only ship the snippet to visitors while it is switched on.
  const customScript: CustomScriptConfig =
    rawCustomScript?.enabled && typeof rawCustomScript.code === 'string' && rawCustomScript.code.trim()
      ? { enabled: true, code: rawCustomScript.code.slice(0, 20000) }
      : { enabled: false, code: '' };

  // 1. Map projects
  const projects: TectonicProject[] = projectsRes.rows.map((row, idx) => {
    const palette = PROJECT_PALETTES[idx % PROJECT_PALETTES.length];
    const indexStr = String(idx + 1).padStart(2, '0');
    const yearStr = row.completion_date
      ? String(new Date(row.completion_date).getFullYear())
      : row.updated_at
        ? String(new Date(row.updated_at).getFullYear())
        : '2026';

    const challenge = String(row.challenge_desc || '').trim();
    const solution = String(row.solution_desc || '').trim();
    const impact = String(row.impact_desc || '').trim();
    const approach = String(row.approach_desc || '').trim();
    const category = String(row.category || 'Software').trim();
    const techStack = inferTechStack(category, solution);

    const metrics =
      row.results_metrics && typeof row.results_metrics === 'object'
        ? (row.results_metrics as Record<string, unknown>)
        : {};
    const slug = String(row.slug || idx + 1);
    const liveUrl =
      typeof metrics.liveUrl === 'string' && metrics.liveUrl.trim()
        ? metrics.liveUrl.trim()
        : typeof metrics.live === 'string' && metrics.live.trim()
          ? metrics.live.trim()
          : `https://tect0nic.com/portfolio/${slug}`;
    const docsUrl =
      typeof metrics.docsUrl === 'string' && metrics.docsUrl.trim()
        ? metrics.docsUrl.trim()
        : typeof metrics.docs === 'string' && metrics.docs.trim()
          ? metrics.docs.trim()
          : undefined;
    const repoUrl =
      typeof metrics.repoUrl === 'string' && metrics.repoUrl.trim()
        ? metrics.repoUrl.trim()
        : typeof metrics.githubUrl === 'string' && metrics.githubUrl.trim()
          ? metrics.githubUrl.trim()
          : undefined;
    const architectureFileUrl =
      typeof metrics.architectureFileUrl === 'string' && metrics.architectureFileUrl.trim()
        ? metrics.architectureFileUrl.trim()
        : undefined;
    const architectureFileName =
      typeof metrics.architectureFileName === 'string' && metrics.architectureFileName.trim()
        ? metrics.architectureFileName.trim()
        : undefined;

    return {
      id: slugifyId(row.title || `project-${row.id}`),
      index: indexStr,
      client: String(row.client_name || 'Tectonic Client'),
      title: String(row.title),
      category,
      year: yearStr,
      duration: 'Production',
      headlineMetric: extractHeadlineMetric(impact, category),
      summary: challenge || solution || impact,
      architectureNote: approach ? `${solution} ${approach}`.trim() : solution || challenge,
      outcomeNote: impact || solution,
      sheetBg: palette.sheetBg,
      techStack,
      outcomes: [
        { label: 'Category', value: category },
        { label: 'Metric', value: extractHeadlineMetric(impact, category) },
        { label: 'Delivery', value: 'Live in Prod' },
      ],
      artwork: {
        kind: row.image_url ? 'photo' : 'vector',
        src: row.image_url || undefined,
        alt: `${row.title} — ${row.client_name || 'Tectonic'}`,
        bgGradient: palette.bgGradient,
        accent: palette.accent,
        glyphLabel: makeInitials(String(row.title)),
        vectorPattern: palette.vectorPattern,
      },
      links: {
        liveUrl,
        previewNormalUrl: typeof metrics.previewNormalUrl === 'string' && metrics.previewNormalUrl.trim() ? metrics.previewNormalUrl.trim() : undefined,
        previewAdminUrl: typeof metrics.previewAdminUrl === 'string' && metrics.previewAdminUrl.trim() ? metrics.previewAdminUrl.trim() : undefined,
        docsUrl,
        repoUrl,
        architectureFileUrl,
        architectureFileName,
      },
      screenshots: {
        mobile: [metrics.mobileScreenshot, metrics.mobileScreenshot2].filter((v): v is string => typeof v === 'string' && !!v.trim()).map((v) => v.trim()).slice(0, 2),
        pc: typeof metrics.pcScreenshot === 'string' && metrics.pcScreenshot.trim() ? metrics.pcScreenshot.trim() : undefined,
      },
      customButtons: Array.isArray(metrics.customButtons)
        ? (metrics.customButtons as CustomButtonSpec[])
        : undefined,
    };
  });

  // 2. Map partners & industries
  const partners: EcosystemPartner[] = partnersRes.rows.map((row) => ({
    id: slugifyId(row.name),
    name: String(row.name),
    category: String(row.category || 'Technology'),
    description: row.description ? String(row.description) : undefined,
    since: row.since_date ? String(new Date(row.since_date).getFullYear()) : '2024',
  }));

  const industries: IndustryVertical[] = industriesRes.rows.map((row) => ({
    id: String(row.id),
    slug: String(row.slug),
    name: String(row.name),
    description: String(row.description || ''),
  }));

  const wingsResourcesMap =
    safeJsonParse<
      Record<
        string,
        {
          websiteUrl?: string;
          docsUrl?: string;
          fileUrl?: string;
          fileName?: string;
          customButtons?: CustomButtonSpec[];
        }
      >
    >(settingsMap.get('wings_resources')) || {};

  // 3. Map wings
  const wings: TectonicWing[] = wingsRes.rows.map((row, idx) => {
    const slug = String(row.slug || '').toLowerCase();
    const markVariant: WingMarkVariant = slug.includes('robo') ? 'robo' : 'codex';
    const techStack = Array.isArray(row.tech_stack) ? row.tech_stack.map(String) : [];
    const features = Array.isArray(row.features) ? row.features.map(String) : [];
    const rawTimeline = Array.isArray(row.team_timeline) ? row.team_timeline : [];
    const timeline = rawTimeline.map((item: { year?: string; event?: string }) => ({
      year: String(item.year || '2025'),
      milestone: String(item.event || ''),
    }));
    const rawAchievements = Array.isArray(row.team_achievements)
      ? row.team_achievements.map(String)
      : [];
    const wingId = `wing-${slug || row.id}`;

    return {
      id: wingId,
      code: String(idx + 1).padStart(2, '0'),
      name: String(row.team_name || row.name),
      badge: 'Official Team',
      teamType: String(row.team_subtitle || row.tagline || 'Engineering Wing'),
      markVariant,
      stats: [
        { label: 'Achievements', value: `${Math.max(1, rawAchievements.length)}+` },
        { label: 'Technologies', value: String(techStack.length) },
        { label: 'Milestones', value: String(timeline.length) },
      ],
      mission: String(row.team_purpose || row.description || ''),
      capabilities: features,
      techStack,
      timeline,
      hallOfFame: rawAchievements[0] || String(row.description || ''),
      accentColor: markVariant === 'robo' ? '#3A9AD9' : '#F0287A',
      sheetBg: markVariant === 'robo' ? '#E3EAF0' : '#EAE6DD',
      resources: wingsResourcesMap[wingId] || wingsResourcesMap[slug] || undefined,
      customButtons:
        wingsResourcesMap[wingId]?.customButtons || wingsResourcesMap[slug]?.customButtons,
    };
  });

  // 4. Map leadership -> CompanyMember (preserving exact portrait crop grid)
  const memberColors = ['#38BDF8', '#A78BFA', '#FB923C', '#34D399'];
  const portraitCrops = [
    { x: 24, y: 14, width: 390, height: 386 },
    { x: 482, y: 14, width: 390, height: 386 },
    { x: 942, y: 14, width: 390, height: 386 },
    { x: 1402, y: 14, width: 390, height: 386 },
  ];

  const groupCounters: Record<string, number> = {};
  const members: CompanyMember[] = leadershipRes.rows.map((row) => {
    const group = row.member_group === 'management' ? 'management' : 'core';
    const idx = groupCounters[group] ?? 0;
    groupCounters[group] = idx + 1;
    const socialLinks =
      row.social_links && typeof row.social_links === 'object'
        ? (row.social_links as Record<string, unknown>)
        : {};
    const website =
      typeof socialLinks.website === 'string' && socialLinks.website.trim()
        ? socialLinks.website.trim()
        : undefined;

    const rawImg = typeof row.image_url === 'string' ? row.image_url.trim() : '';
    const imageUrl =
      rawImg.startsWith('data:') || rawImg.startsWith('https://') || rawImg.startsWith('http://')
        ? rawImg
        : undefined;

    const quote =
      typeof socialLinks.quote === 'string' && socialLinks.quote.trim()
        ? socialLinks.quote.trim()
        : String(row.bio || '');
    const focus =
      typeof socialLinks.focus === 'string' && socialLinks.focus.trim()
        ? socialLinks.focus.trim()
        : group === 'management'
          ? 'Management · Tectonic'
          : idx % 2 === 0
            ? 'Executive & Strategy · Tectonic'
            : 'Engineering & Delivery · Tectonic';
    const handle =
      typeof socialLinks.handle === 'string' && socialLinks.handle.trim()
        ? socialLinks.handle.trim()
        : undefined;

    return {
      id: `${slugifyId(row.name)}-${row.id}`,
      group,
      handle,
      name: String(row.name),
      role: String(row.role).toUpperCase(),
      quote: `“${quote}”`,
      roleColor: memberColors[idx % memberColors.length],
      wingFocus: focus,
      bio: String(row.bio || ''),
      imageUrl,
      website,
      customButtons: Array.isArray(socialLinks.customButtons)
        ? (socialLinks.customButtons as CustomButtonSpec[])
        : undefined,
      portraitCrop: portraitCrops[idx % portraitCrops.length],
    };
  });

  const pillars: CompanyPillar[] = missionsRes.rows.map((row, idx) => ({
    index: String(idx + 1).padStart(2, '0'),
    title: String(row.title),
    description: String(row.description || ''),
  }));

  const roadmap: RoadmapItem[] = roadmapRes.rows.map((row) => ({
    id: String(row.id),
    quarter: String(row.quarter || ''),
    year: Number(row.year || 2026),
    title: String(row.title),
    description: String(row.description || ''),
    progress: Number(row.progress || 0),
    status: String(row.status || 'SCHEDULED'),
  }));

  const socialMap = new Map<string, string>();
  for (const row of socialsRes.rows) {
    socialMap.set(String(row.platform_name).toLowerCase(), String(row.url));
  }

  const city = contactSettings?.address
    ? `${contactSettings.address.street || 'Chattogram'}, ${contactSettings.address.sector || 'Bangladesh'}`
    : 'Chattogram, Bangladesh';

  return {
    projects,
    partners,
    industries,
    clientProfiles,
    clientsHidden,
    wings,
    company: {
      about: {
        eyebrow: companySettings?.content?.hero?.badge || 'HUMAN-CENTRIC TECHNOLOGY',
        headline: companySettings?.content?.hero?.title
          ? `${companySettings.content.hero.title.prefix || 'THE ARCHITECTS'} ${companySettings.content.hero.title.highlight || 'OF TOMORROW'}`
          : 'THE ARCHITECTS OF TOMORROW',
        lead:
          companySettings?.content?.hero?.description ||
          'Tectonic unifies software, security, and robotics into a singular evolutionary force.',
        story: companySettings?.content?.mission
          ? `${companySettings.content.mission.text1 || ''} ${companySettings.content.mission.highlight || ''} ${companySettings.content.mission.text2 || ''}`.trim()
          : 'Every Tectonic innovation is designed to be scalable, secure, and sustainable.',
        stats: companySettings?.content?.stats || [
          { label: 'Founded', value: '2025' },
          { label: 'Wings', value: String(wings.length) },
          { label: 'Projects', value: `${projects.length}+` },
          { label: 'Members', value: String(members.length) },
        ],
      },
      pillars,
      members,
      achievements: companySettings?.achievements || [],
      roadmap,
    },
    contact: {
      city,
      coordinates: contactSettings?.address?.coordinates || 'Lat: 22.3569° N, 91.7832° E',
      email: contactSettings?.contact?.email || 'support@tect0nic.com',
      phone: contactSettings?.contact?.phone || '+8801624124830',
      phoneDial: contactSettings?.contact?.phone || '+8801624124830',
      whatsappHref:
        socialMap.get('whatsapp') ||
        contactSettings?.socials?.whatsapp ||
        'https://wa.me/+8801624124830',
      facebookHref:
        socialMap.get('facebook') ||
        contactSettings?.socials?.facebook ||
        'https://www.facebook.com/tectonic.official',
      linkedinHref:
        socialMap.get('linkedin') ||
        contactSettings?.socials?.linkedin ||
        'https://www.linkedin.com/company/tect0nic',
    },
    hero: {
      tagline: settingsMap.get('site_tagline') || 'Architecting Tomorrow',
      description:
        homeSettings?.hero?.description ||
        "Architecting tomorrow's infrastructure. We bridge the gap between human potential and machine intelligence.",
      customButtons: Array.isArray(homeSettings?.hero?.customButtons)
        ? homeSettings.hero.customButtons
        : undefined,
    },
    themeDefaults: (() => {
      const raw = safeJsonParse<{
        presetId?: string;
        bg?: string;
        accent?: string;
        cornerStyle?: 'sharp' | 'editorial' | 'soft';
        defaultHeroMode?: number;
        topBarBg?: string;
        topBarText?: string;
      }>(settingsMap.get('theme_defaults'));
      return {
        presetId: raw?.presetId || 'archival-paper',
        bg: raw?.bg || '#F4F4F0',
        accent: raw?.accent || '#0F766E',
        cornerStyle:
          raw?.cornerStyle === 'sharp' || raw?.cornerStyle === 'soft'
            ? raw.cornerStyle
            : 'editorial',
        defaultHeroMode: (raw?.defaultHeroMode === 1 ? 1 : raw?.defaultHeroMode === 2 ? 2 : 0) as
          | 0
          | 1
          | 2,
        topBarBg: raw?.topBarBg || '#0B1220',
        topBarText: raw?.topBarText || '#F8FAFC',
      };
    })(),
    spotlight: spotlightRes.rows.map((r) => mapSpotlightRow(r as Record<string, unknown>)),
    products,
    navbar,
    hangingTiles,
    heroBackground,
    homeSections,
    customScript,
    itSupportPartners: sanitizeItSupportPartners(
      itSupportRes.rows.map((r) => mapItSupportPartnerRow(r as Record<string, unknown>)),
    ),
    testimonials: sanitizeTestimonials(
      testimonialsRes.rows.map((r) => mapTestimonialRow(r as Record<string, unknown>)),
    ),
  };
}

export async function insertContactSubmission(
  payload: ValidatedContactPayload,
): Promise<{ id: number; referenceId: string }> {
  const res = await pool.query<{ id: number }>(
    `INSERT INTO public.contact_submissions (name, email, phone, subject, message, status)
     VALUES ($1, $2, $3, $4, $5, 'New')
     RETURNING id`,
    [payload.name, payload.email, payload.phone, payload.subject, payload.message],
  );
  const id = res.rows[0].id;
  return {
    id,
    referenceId: `TEC-${String(id).padStart(4, '0')}`,
  };
}
