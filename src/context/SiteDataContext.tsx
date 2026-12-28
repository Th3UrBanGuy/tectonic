import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { TECTONIC_PROJECTS, type TectonicProject } from '../data/projectsData';
import {
  ECOSYSTEM_PARTNERS,
  type ClientProfileDetail,
  type EcosystemPartner,
  type IndustryVertical,
} from '../data/clientsData';
import { TECTONIC_WINGS, type TectonicWing } from '../data/wingsData';
import {
  COMPANY_ABOUT,
  COMPANY_MEMBERS,
  COMPANY_PILLARS,
  type CompanyMember,
  type CompanyPillar,
} from '../data/companyData';
import { CONTACT_HQ } from '../utils/contactForm';
import type { CustomButtonSpec } from '../types/customButton';
import type { SpotlightPost } from '../types/spotlight';
import type {
  CustomScriptConfig,
  HangingTilesConfig,
  HeroBackgroundConfig,
  HomeSectionSetting,
  ItSupportPartner,
  NavbarConfig,
  Testimonial,
  SiteProduct,
} from '../types/siteContent';
import { DEFAULT_SPOTLIGHT_POSTS } from '../data/spotlightData';
import {
  DEFAULT_CUSTOM_SCRIPT_CONFIG,
  DEFAULT_HANGING_TILES_CONFIG,
  DEFAULT_HERO_BACKGROUND_CONFIG,
  DEFAULT_HOME_SECTIONS,
  DEFAULT_IT_SUPPORT_PARTNERS,
  DEFAULT_NAVBAR_CONFIG,
  sanitizeHeroBackgroundConfig,
  sanitizeHomeSections,
  sanitizeItSupportPartners,
  sanitizeTestimonials,
} from '../data/siteContentData';

export interface RoadmapItem {
  id: string;
  quarter: string;
  year: number;
  title: string;
  description: string;
  progress: number;
  status: string;
}

export interface SiteDataState {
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
  contact: typeof CONTACT_HQ;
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
    topBarBg?: string;
    topBarText?: string;
  };
  spotlight: SpotlightPost[];
  products: SiteProduct[];
  navbar: NavbarConfig;
  hangingTiles: HangingTilesConfig;
  heroBackground: HeroBackgroundConfig;
  homeSections: HomeSectionSetting[];
  itSupportPartners: ItSupportPartner[];
  testimonials: Testimonial[];
  customScript: CustomScriptConfig;
  source: 'fallback' | 'database';
  refresh: () => Promise<void>;
}

const INITIAL_SITE_DATA: SiteDataState = {
  projects: TECTONIC_PROJECTS,
  partners: ECOSYSTEM_PARTNERS,
  industries: [],
  clientProfiles: {},
  clientsHidden: [],
  wings: TECTONIC_WINGS,
  company: {
    about: COMPANY_ABOUT,
    pillars: COMPANY_PILLARS,
    members: COMPANY_MEMBERS,
    achievements: [],
    roadmap: [],
  },
  contact: CONTACT_HQ,
  hero: {
    tagline: 'Architecting Tomorrow',
    description:
      "Architecting tomorrow's infrastructure through integrated software development, robotics & automation, and enterprise consultancy services.",
  },
  themeDefaults: {
    presetId: 'archival-paper',
    bg: '#F4F4F0',
    accent: '#0F766E',
    cornerStyle: 'editorial',
    defaultHeroMode: 0,
    topBarBg: '#0B1220',
    topBarText: '#F8FAFC',
  },
  spotlight: DEFAULT_SPOTLIGHT_POSTS,
  products: [],
  navbar: DEFAULT_NAVBAR_CONFIG,
  hangingTiles: DEFAULT_HANGING_TILES_CONFIG,
  heroBackground: DEFAULT_HERO_BACKGROUND_CONFIG,
  homeSections: DEFAULT_HOME_SECTIONS,
  itSupportPartners: DEFAULT_IT_SUPPORT_PARTNERS,
  testimonials: [],
  customScript: DEFAULT_CUSTOM_SCRIPT_CONFIG,
  source: 'fallback',
  refresh: async () => {},
};

const SiteDataContext = createContext<SiteDataState>(INITIAL_SITE_DATA);

const BOOTSTRAP_CACHE_KEY = 'tectonic_bootstrap_v1';

type BootstrapPayload = Omit<SiteDataState, 'source' | 'refresh'>;

function mergeBootstrap(prev: SiteDataState, data: BootstrapPayload): SiteDataState {
  return {
    ...prev,
    projects: data.projects?.length ? data.projects : prev.projects,
    partners: data.partners?.length ? data.partners : prev.partners,
    industries: data.industries || prev.industries,
    clientProfiles: data.clientProfiles || prev.clientProfiles,
    clientsHidden: Array.isArray(data.clientsHidden) ? data.clientsHidden : prev.clientsHidden,
    wings: data.wings?.length ? data.wings : prev.wings,
    company: {
      about: data.company?.about || prev.company.about,
      pillars: data.company?.pillars?.length ? data.company.pillars : prev.company.pillars,
      members: data.company?.members?.length ? data.company.members : prev.company.members,
      achievements: data.company?.achievements || prev.company.achievements,
      roadmap: data.company?.roadmap || prev.company.roadmap,
    },
    contact: data.contact || prev.contact,
    hero: data.hero || prev.hero,
    themeDefaults: data.themeDefaults || prev.themeDefaults,
    spotlight: Array.isArray(data.spotlight) ? data.spotlight : prev.spotlight,
    products: Array.isArray(data.products) ? data.products : prev.products,
    navbar: data.navbar && Array.isArray(data.navbar.links) ? data.navbar : prev.navbar,
    hangingTiles:
      data.hangingTiles && typeof data.hangingTiles === 'object'
        ? {
            enabled: data.hangingTiles.enabled !== false,
            icons: { ...prev.hangingTiles.icons, ...(data.hangingTiles.icons || {}) },
            logos: { ...(data.hangingTiles.logos || {}) },
          }
        : prev.hangingTiles,
    // Always take the server value so switching it OFF stops the animation.
    heroBackground:
      data.heroBackground && typeof data.heroBackground === 'object'
        ? sanitizeHeroBackgroundConfig(data.heroBackground)
        : prev.heroBackground,
    homeSections: Array.isArray(data.homeSections)
      ? sanitizeHomeSections(data.homeSections)
      : prev.homeSections,
    // Database-driven; an empty array from the server hides the section.
    itSupportPartners: Array.isArray(data.itSupportPartners)
      ? sanitizeItSupportPartners(data.itSupportPartners)
      : prev.itSupportPartners,
    testimonials: Array.isArray(data.testimonials)
      ? sanitizeTestimonials(data.testimonials)
      : prev.testimonials,
    // Always take the server value so switching it OFF removes the snippet.
    customScript:
      data.customScript && typeof data.customScript === 'object'
        ? {
            enabled: data.customScript.enabled === true,
            code: typeof data.customScript.code === 'string' ? data.customScript.code : '',
          }
        : DEFAULT_CUSTOM_SCRIPT_CONFIG,
    source: 'database',
  };
}

function loadCachedBootstrap(): SiteDataState {
  if (typeof window === 'undefined') return INITIAL_SITE_DATA;
  try {
    const raw = localStorage.getItem(BOOTSTRAP_CACHE_KEY);
    if (!raw) return INITIAL_SITE_DATA;
    const parsed = JSON.parse(raw) as BootstrapPayload;
    if (parsed && typeof parsed === 'object') {
      return mergeBootstrap(INITIAL_SITE_DATA, parsed);
    }
  } catch {
    // Ignore storage read errors
  }
  return INITIAL_SITE_DATA;
}

export function SiteDataProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<SiteDataState>(loadCachedBootstrap);

  const hydrateFromDb = async (signal?: AbortSignal) => {
    try {
      const res = await fetch('/api/bootstrap', {
        signal,
        cache: 'no-cache',
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) return;
      const json = (await res.json()) as {
        ok?: boolean;
        data?: BootstrapPayload;
      };
      if (!json?.ok || !json.data) return;

      setState((prev) => mergeBootstrap(prev, json.data!));
      try {
        localStorage.setItem(BOOTSTRAP_CACHE_KEY, JSON.stringify(json.data));
      } catch {
        // Ignore storage quota errors
      }
    } catch {
      // Keep initial/cached state if API is offline or request aborted
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    hydrateFromDb(controller.signal);
    return () => controller.abort();
  }, []);

  const value: SiteDataState = {
    ...state,
    refresh: () => hydrateFromDb(),
  };

  return <SiteDataContext.Provider value={value}>{children}</SiteDataContext.Provider>;
}

export function useSiteData(): SiteDataState {
  return useContext(SiteDataContext);
}
