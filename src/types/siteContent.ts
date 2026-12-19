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

export interface HangingTilesConfig {
  enabled: boolean;
  icons: Record<string, string>;
}

/** Admin-managed custom embed snippet (e.g. a chat widget <script> tag). */
export interface CustomScriptConfig {
  enabled: boolean;
  code: string;
}
