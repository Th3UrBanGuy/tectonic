import type {
  CustomScriptConfig,
  HangingTilesConfig,
  HeroBackgroundConfig,
  HeroBackgroundVariant,
  ItSupportPartner,
  NavbarConfig,
  HomeSectionId,
  HomeSectionSetting,
  Testimonial,
} from '../types/siteContent';

export const NAV_HREF_OPTIONS: { value: string; label: string }[] = [
  { value: '/', label: 'Home (top)' },
  { value: '/projects', label: 'Home · Projects section' },
  { value: '/clients', label: 'Home · Clients section' },
  { value: '/wings', label: 'Home · Wings section' },
  { value: '/products', label: 'Home · Products section' },
  { value: '/spotlight', label: 'Spotlight page' },
  { value: '/company', label: 'Company page' },
  { value: '/contact', label: 'Contact page' },
  { value: '/internship', label: 'Internship page' },
  { value: '/portfolio', label: 'Portfolio page (all projects)' },
  { value: '/login', label: 'Portal (login) page' },
];

export const DEFAULT_NAVBAR_CONFIG: NavbarConfig = {
  brandName: 'Tectonic',
  ctaLabel: 'Contact',
  links: [
    { id: 'overview', label: 'Overview', href: '/', mobileOnly: false },
    { id: 'projects', label: 'Projects', href: '/projects', mobileOnly: false },
    { id: 'clients', label: 'Clients', href: '/clients', mobileOnly: false },
    { id: 'wings', label: 'Wings', href: '/wings', mobileOnly: false },
    { id: 'spotlight', label: 'Spotlight', href: '/spotlight', mobileOnly: false },
    { id: 'company', label: 'Company', href: '/company', mobileOnly: false },
    { id: 'internship', label: 'Internship', href: '/internship', mobileOnly: true },
    { id: 'portal', label: 'Portal', href: '/login', mobileOnly: true },
  ],
};

export interface TileSlot {
  id: string;
  defaultIcon: string;
  accent: string;
  framed: boolean;
  wide: boolean;
  scale: number;
  /** Desktop / tablet position [x fraction, y fraction] */
  d: [number, number];
  /** Mobile position [x fraction, y fraction]; omit to hide on mobile */
  m?: [number, number];
  ms?: number;
}

export const TILE_SLOTS: TileSlot[] = [
  { id: 'radar', defaultIcon: 'radar', accent: '#0F766E', framed: true, wide: false, scale: 1, d: [0.08, 0.17], m: [0.12, 0.09], ms: 0.86 },
  { id: 'cpu', defaultIcon: 'cpu', accent: '#F0287A', framed: false, wide: false, scale: 1, d: [0.23, 0.12] },
  { id: 'brain', defaultIcon: 'brain-circuit', accent: '#7C3AED', framed: false, wide: false, scale: 1, d: [0.16, 0.27], m: [0.36, 0.13] },
  { id: 'chart', defaultIcon: 'chart-line', accent: '#2563EB', framed: false, wide: false, scale: 1, d: [0.05, 0.32], m: [0.58, 0.09], ms: 0.86 },
  { id: 'code', defaultIcon: 'code', accent: '#111418', framed: true, wide: true, scale: 1, d: [0.37, 0.13], m: [0.8, 0.14] },
  { id: 'bot', defaultIcon: 'bot', accent: '#F0287A', framed: true, wide: false, scale: 1, d: [0.63, 0.13] },
  { id: 'layers', defaultIcon: 'layers', accent: '#0F766E', framed: true, wide: false, scale: 1, d: [0.78, 0.18], m: [0.5, 0.24], ms: 0.86 },
  { id: 'clock', defaultIcon: 'clock', accent: '#D97706', framed: false, wide: false, scale: 1, d: [0.93, 0.24] },
  { id: 'rocket', defaultIcon: 'rocket', accent: '#2563EB', framed: true, wide: true, scale: 1, d: [0.57, 0.3] },
  { id: 'activity', defaultIcon: 'activity', accent: '#16A34A', framed: false, wide: false, scale: 1, d: [0.88, 0.13], m: [0.2, 0.23], ms: 0.86 },
];

export const TILE_ICON_OPTIONS: { key: string; label: string }[] = [
  { key: 'radar', label: 'Radar' },
  { key: 'cpu', label: 'CPU / Chip' },
  { key: 'brain-circuit', label: 'Brain Circuit' },
  { key: 'chart-line', label: 'Line Chart' },
  { key: 'code', label: 'Code' },
  { key: 'bot', label: 'Robot' },
  { key: 'layers', label: 'Layers' },
  { key: 'clock', label: 'Clock' },
  { key: 'rocket', label: 'Rocket' },
  { key: 'activity', label: 'Activity Pulse' },
  { key: 'smartphone', label: 'Smartphone' },
  { key: 'phone', label: 'Phone' },
  { key: 'video', label: 'Video Camera' },
  { key: 'calendar', label: 'Calendar' },
  { key: 'headphones', label: 'Headphones' },
  { key: 'message-circle', label: 'Chat Bubble' },
  { key: 'shield', label: 'Shield' },
  { key: 'database', label: 'Database' },
  { key: 'cloud', label: 'Cloud' },
  { key: 'globe', label: 'Globe' },
  { key: 'wifi', label: 'Wi-Fi' },
  { key: 'zap', label: 'Lightning' },
  { key: 'users', label: 'Users' },
  { key: 'mic', label: 'Microphone' },
  { key: 'camera', label: 'Camera' },
  { key: 'music', label: 'Music Note' },
  { key: 'mail', label: 'Mail' },
  { key: 'credit-card', label: 'Card' },
  { key: 'star', label: 'Star' },
  { key: 'settings', label: 'Gear' },
  { key: 'search', label: 'Search' },
  { key: 'lock', label: 'Lock' },
  { key: 'sparkles', label: 'Sparkles' },
  { key: 'monitor', label: 'Monitor' },
  { key: 'wallet', label: 'Wallet' },
  { key: 'bell', label: 'Bell' },
  { key: 'map-pin', label: 'Map Pin' },
  { key: 'compass', label: 'Compass' },
  { key: 'box', label: 'Box' },
  { key: 'gift', label: 'Gift' },
  { key: 'heart', label: 'Heart' },
  { key: 'book-open', label: 'Book' },
  { key: 'briefcase', label: 'Briefcase' },
  { key: 'terminal', label: 'Terminal' },
  { key: 'gauge', label: 'Gauge' },
  { key: 'pie-chart', label: 'Pie Chart' },
  { key: 'network', label: 'Network' },
  { key: 'server', label: 'Server' },
];

export const DEFAULT_CUSTOM_SCRIPT_CONFIG: CustomScriptConfig = {
  enabled: false,
  code: '',
};

export const DEFAULT_HANGING_TILES_CONFIG: HangingTilesConfig = {
  enabled: true,
  icons: Object.fromEntries(TILE_SLOTS.map((slot) => [slot.id, slot.defaultIcon])),
  logos: {},
};

/** A hanging-tile logo: hosted image URL, site path, or uploaded data URL. */
export function isValidTileLogo(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const v = value.trim();
  if (!v || v.length > 260_000) return false;
  return (
    v.startsWith('https://') ||
    v.startsWith('/') ||
    /^data:image\/(png|webp|jpeg|svg\+xml);base64,/.test(v)
  );
}

export function sanitizeHangingTilesConfig(input: unknown): HangingTilesConfig {
  const obj = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;
  const rawIcons =
    obj.icons && typeof obj.icons === 'object' ? (obj.icons as Record<string, unknown>) : {};
  const rawLogos =
    obj.logos && typeof obj.logos === 'object' ? (obj.logos as Record<string, unknown>) : {};
  const icons: Record<string, string> = {};
  const logos: Record<string, string> = {};
  for (const slot of TILE_SLOTS) {
    const icon = rawIcons[slot.id];
    icons[slot.id] =
      typeof icon === 'string' && TILE_ICON_OPTIONS.some((o) => o.key === icon)
        ? icon
        : slot.defaultIcon;
    const logo = rawLogos[slot.id];
    if (isValidTileLogo(logo)) logos[slot.id] = logo.trim();
  }
  return { enabled: obj.enabled !== false, icons, logos };
}

/** Admin-selectable hero background animations (single source of truth:
 *  admin dropdown + server allow-list both read this list). */
export const HERO_BACKGROUND_VARIANTS: {
  id: HeroBackgroundVariant;
  label: string;
  description: string;
}[] = [
  {
    id: 'tech-spiral',
    label: 'Tech Stack Spiral',
    description: 'Next.js, React, Node.js and the rest of the stack orbiting the hero wordmark.',
  },
  {
    id: 'aurora',
    label: 'Aurora Veil',
    description: 'Slow teal and violet aurora ribbons drifting behind the wordmark.',
  },
  {
    id: 'cosmos',
    label: 'Cosmos',
    description: 'A quiet starfield with gentle twinkle and rare shooting stars.',
  },
  {
    id: 'circuit-grid',
    label: 'Circuit Grid',
    description: 'A faint engineering grid with light pulses travelling the lines.',
  },
  {
    id: 'ember',
    label: 'Golden Ember',
    description: 'Warm golden particles rising slowly like sparks.',
  },
  {
    id: 'winter-snow',
    label: 'Winter Snow',
    description: 'Layered snowfall with soft bokeh depth over an icy glow.',
  },
  {
    id: 'sunrise',
    label: 'Sunrise',
    description: 'A layered dawn gradient with a soft sun arc on the horizon.',
  },
  {
    id: 'none',
    label: 'None',
    description: 'No background animation — clean hero.',
  },
];

export const DEFAULT_HERO_BACKGROUND_CONFIG: HeroBackgroundConfig = {
  enabled: true,
  variant: 'tech-spiral',
};

export function isKnownHeroBackgroundVariant(value: unknown): value is HeroBackgroundVariant {
  return HERO_BACKGROUND_VARIANTS.some((option) => option.id === value);
}

export function sanitizeHeroBackgroundConfig(input: unknown): HeroBackgroundConfig {
  const obj = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;
  return {
    enabled: obj.enabled !== false,
    variant: isKnownHeroBackgroundVariant(obj.variant)
      ? obj.variant
      : DEFAULT_HERO_BACKGROUND_CONFIG.variant,
  };
}

export function isKnownIconKey(key: string): boolean {
  return TILE_ICON_OPTIONS.some((option) => option.key === key);
}

export function isKnownNavHref(href: string): boolean {
  return NAV_HREF_OPTIONS.some((option) => option.value === href);
}


/** Seed/fallback IT-support partners. On deploy the server creates
 *  public.it_support_partners and seeds these rows automatically;
 *  after that the database (admin panel) is the source of truth. */
export const DEFAULT_IT_SUPPORT_PARTNERS: ItSupportPartner[] = [
  {
    id: 'entity-veterinary-hospital',
    name: 'Entity Veterinary Hospital',
    shortName: 'Entity',
    location: 'Chandanpura, Chawkbazar · Agrabad branch, Chattogram',
    description:
      'A well-equipped veterinary hospital for dogs and cats — diagnostics, surgery, vaccination and everyday pet care, run on one promise: feeling unconditional love.',
    highlights: ['Diagnostics & X-ray', 'Surgery & Spay/Neuter', 'Vaccination'],
    logoSrc: '/assets/clients/entity-veterinary-logo.webp',
    logoAlt: 'Entity Veterinary Hospital logo',
    logoWidth: 800,
    logoHeight: 285,
    logoPlate: 'none',
    glow: 'rgba(41, 171, 226, 0.45)',
    href: 'https://entityveterinary.com',
    linkLabel: 'entityveterinary.com',
    isActive: true,
  },
  {
    id: 'csvc',
    name: 'Chattogram Specialised Veterinary Care',
    shortName: 'CSVC',
    location: '2 No. Road, South Khulshi, Chattogram',
    description:
      "Chattogram's specialised 24/7 pet hospital — emergency and ICU care, a team of specialist doctors, digital X-ray and USG, advanced surgery, boarding and grooming under one roof.",
    highlights: ['24/7 Emergency & ICU', '12 Specialist Doctors', 'X-ray · USG · Endoscopy'],
    logoSrc: '/assets/clients/csvc-logo.webp',
    logoAlt: 'Chattogram Specialised Veterinary Care (CSVC) logo',
    logoWidth: 560,
    logoHeight: 584,
    logoPlate: 'disc',
    glow: 'rgba(13, 148, 136, 0.42)',
    href: 'https://www.facebook.com/csvcbd',
    linkLabel: 'CSVC on Facebook',
    isActive: true,
  },
];

const text = (v: unknown, max: number) =>
  typeof v === 'string' ? v.trim().slice(0, max) : '';

export function sanitizeItSupportPartner(input: unknown, index = 0): ItSupportPartner | null {
  const o = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;
  const name = text(o.name, 160);
  if (name.length < 2) return null;
  const slug =
    text(o.id, 80)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') ||
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') ||
    `partner-${index + 1}`;
  const logoSrc = isValidTileLogo(o.logoSrc) ? String(o.logoSrc).trim() : '';
  const hrefRaw = text(o.href, 500);
  const glowRaw = text(o.glow, 60);
  return {
    id: slug,
    name,
    shortName: text(o.shortName, 60) || name,
    location: text(o.location, 200),
    description: text(o.description, 600),
    highlights: (Array.isArray(o.highlights) ? o.highlights : [])
      .map((h) => text(h, 60))
      .filter(Boolean)
      .slice(0, 6),
    logoSrc,
    logoAlt: text(o.logoAlt, 160) || `${name} logo`,
    logoWidth: Math.min(2000, Math.max(1, Math.round(Number(o.logoWidth) || 800))),
    logoHeight: Math.min(2000, Math.max(1, Math.round(Number(o.logoHeight) || 600))),
    logoPlate: o.logoPlate === 'disc' ? 'disc' : 'none',
    glow: /^rgba?\([0-9.,\s%]+\)$/.test(glowRaw) ? glowRaw : 'rgba(13, 148, 136, 0.42)',
    href: hrefRaw.startsWith('https://') ? hrefRaw : '',
    linkLabel: text(o.linkLabel, 80) || 'Visit',
    isActive: o.isActive !== false,
  };
}

export function sanitizeItSupportPartners(input: unknown): ItSupportPartner[] {
  if (!Array.isArray(input)) return [];
  const seen = new Set<string>();
  const out: ItSupportPartner[] = [];
  input.slice(0, 24).forEach((item, i) => {
    const partner = sanitizeItSupportPartner(item, i);
    if (!partner || seen.has(partner.id)) return;
    seen.add(partner.id);
    out.push(partner);
  });
  return out;
}

export function sanitizeTestimonials(input: unknown): Testimonial[] {
  if (!Array.isArray(input)) return [];
  const seen = new Set<string>();
  const out: Testimonial[] = [];
  input.slice(0, 24).forEach((item, i) => {
    const o = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
    const quote = text(o.quote, 600);
    const authorName = text(o.authorName, 120);
    if (quote.length < 8 || authorName.length < 2) return;
    const id =
      text(o.id, 80)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || `testimonial-${i + 1}`;
    if (seen.has(id)) return;
    seen.add(id);
    out.push({
      id,
      quote,
      authorName,
      authorRole: text(o.authorRole, 120),
      organisation: text(o.organisation, 160),
      avatarSrc: isValidTileLogo(o.avatarSrc) ? String(o.avatarSrc).trim() : '',
      isActive: o.isActive !== false,
    });
  });
  return out;
}

export const HOME_SECTION_OPTIONS: { id: HomeSectionId; label: string; description: string }[] = [
  { id: 'hero', label: 'Hero (first screen)', description: 'The big TECTONIC wordmark, hanging tiles and background animation.' },
  { id: 'products', label: 'Products', description: 'Product cards section.' },
  { id: 'projects', label: 'Projects', description: 'Selected work / project fan.' },
  { id: 'clients', label: 'Clients', description: 'Trusted by Clients section.' },
  { id: 'testimonials', label: 'Testimonials', description: 'Client words (shows only when testimonials exist).' },
  { id: 'wings', label: 'Wings', description: 'Tectonic wings / teams section.' },
  { id: 'spotlight', label: 'Spotlight', description: 'Spotlight stories section.' },
  { id: 'contact-cta', label: 'Contact CTA (bottom panel)', description: 'Big black Have a project in mind panel at the very bottom. Turn off to hide it completely.' },
];

export const DEFAULT_HOME_SECTIONS: HomeSectionSetting[] = HOME_SECTION_OPTIONS.map((option) => ({
  id: option.id,
  enabled: true,
}));

/** Ordered, de-duplicated section list; unknown ids dropped, missing
 *  sections appended at the end (enabled) so new sections appear. */
export function sanitizeHomeSections(input: unknown): HomeSectionSetting[] {
  const valid = new Set(HOME_SECTION_OPTIONS.map((option) => option.id));
  const seen = new Set<HomeSectionId>();
  const out: HomeSectionSetting[] = [];
  if (Array.isArray(input)) {
    for (const item of input) {
      const o = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
      const id = o.id as HomeSectionId;
      if (!valid.has(id) || seen.has(id)) continue;
      seen.add(id);
      out.push({ id, enabled: o.enabled !== false });
    }
  }
  for (const option of HOME_SECTION_OPTIONS) {
    if (!seen.has(option.id)) out.push({ id: option.id, enabled: true });
  }
  return out;
}
