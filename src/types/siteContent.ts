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
export type HeroBackgroundVariant = 'tech-spiral' | 'none';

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

/** Admin-managed custom embed snippet (e.g. a chat widget <script> tag). */
export interface CustomScriptConfig {
  enabled: boolean;
  code: string;
}
