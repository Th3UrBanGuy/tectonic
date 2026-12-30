/** A row of public.products, shown in the home Products section. */
export interface SiteProduct {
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
  orderIndex: number;
}

export interface SiteNavLink {
  id: string;
  label: string;
  href: string;
  mobileOnly: boolean;
}

export interface NavbarConfig {
  brandName: string;
  ctaLabel: string;
  links: SiteNavLink[];
}

/** Hero background animation variants. Add new ids here + one registry
 *  entry in HeroBackground.tsx + one option in HERO_BACKGROUND_VARIANTS. */
export type HeroBackgroundVariant =
  | 'tech-spiral'
  | 'aurora'
  | 'cosmos'
  | 'circuit-grid'
  | 'ember'
  | 'winter-snow'
  | 'sunrise'
  | 'none';

export interface HeroBackgroundConfig {
  enabled: boolean;
  variant: HeroBackgroundVariant;
}

export interface HangingTilesConfig {
  enabled: boolean;
  icons: Record<string, string>;
  /** Optional transparent logo per tile slot; when set it hangs instead of the icon. */
  logos?: Record<string, string>;
}

/** One IT-support partner card (database-driven, admin-editable). */
export interface ItSupportPartner {
  id: string;
  name: string;
  shortName: string;
  location: string;
  description: string;
  highlights: string[];
  logoSrc: string;
  logoAlt: string;
  logoWidth: number;
  logoHeight: number;
  /** 'disc' floats the logo on a white disc (marks designed on white);
      'none' floats a transparent mark directly. */
  logoPlate: 'none' | 'disc';
  glow: string;
  href: string;
  linkLabel: string;
  isActive?: boolean;
}

/** One client testimonial (database-driven, admin-editable). */
export interface Testimonial {
  id: string;
  quote: string;
  authorName: string;
  authorRole: string;
  organisation: string;
  avatarSrc: string;
  isActive?: boolean;
}

/** Homepage section ids the admin can show/hide and reorder. */
export type HomeSectionId =
  | 'hero'
  | 'products'
  | 'projects'
  | 'clients'
  | 'testimonials'
  | 'wings'
  | 'spotlight'
  | 'contact-cta';

export interface HomeSectionSetting {
  id: HomeSectionId;
  enabled: boolean;
}

/** Admin-managed custom embed snippet (e.g. a chat widget <script> tag). */
export interface CustomScriptConfig {
  enabled: boolean;
  code: string;
}
