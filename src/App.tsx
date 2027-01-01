/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Component, lazy, Suspense, useEffect, useMemo, useState } from 'react';
import type { ComponentType, ReactNode } from 'react';
import { MotionConfig } from 'motion/react';
import { TectonicCanvasStage } from './components/TectonicCanvasStage';
import { NotchNavbar } from './components/NotchNavbar';
import { FooterWordmark } from './components/FooterWordmark';
import { TectonicInlineLoader, TectonicPreloader } from './components/TectonicPreloader';
import { TectonicBrandLogo } from './components/TectonicBrandLogo';
import {
  FloatingLanguageTranslator,
  useGoogleSiteTranslator,
} from './components/LanguageTranslator';
import { PwaInstallPrompt } from './components/PwaInstallPrompt';
import { CustomScriptInjector } from './components/CustomScriptInjector';
import { SiteDataProvider, useSiteData } from './context/SiteDataContext';
/**
 * Lazy chunk loading that survives a new deployment: if the hashed chunk
 * from the previous build is gone (404 / MIME error), retry once, then
 * reload the page once to pick up the fresh index.html. Without this a
 * failed chunk unmounts the whole app and leaves a blank page until the
 * user manually refreshes.
 */
function lazyWithRetry<T extends ComponentType<any>>(
  load: () => Promise<{ default: T }>,
  name: string,
) {
  return lazy(async () => {
    try {
      return await load();
    } catch {
      try {
        return await load();
      } catch (err) {
        const key = `tectonic_chunk_reload_${name}`;
        if (!sessionStorage.getItem(key)) {
          sessionStorage.setItem(key, '1');
          window.location.reload();
          // Keep Suspense pending while the reload happens.
          return new Promise<{ default: T }>(() => undefined);
        }
        throw err;
      }
    }
  });
}

/** Last line of defence: never show a blank page on a render/chunk error. */
class PageErrorBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    const key = 'tectonic_error_reload';
    if (!sessionStorage.getItem(key)) {
      sessionStorage.setItem(key, '1');
      window.location.reload();
    }
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="mx-auto flex min-h-[50vh] w-full max-w-[640px] flex-col items-center justify-center px-6 pt-[76px] text-center">
        <p className="text-base font-semibold">Something did not load properly.</p>
        <p className="mt-2 text-sm opacity-70">Please reload the page to continue.</p>
        <button
          type="button"
          className="mt-6 rounded-full bg-black px-6 py-3 text-sm font-semibold text-white"
          onClick={() => {
            sessionStorage.removeItem('tectonic_error_reload');
            window.location.reload();
          }}
        >
          Reload
        </button>
      </div>
    );
  }
}


const ProductsSection = lazyWithRetry(() => import('./components/ProductsSection').then((m) => ({ default: m.ProductsSection })), 'ProductsSection');
const ProjectsFanSection = lazyWithRetry(() => import('./components/ProjectsFanSection').then((m) => ({ default: m.ProjectsFanSection })), 'ProjectsFanSection');
const ClientsSection = lazyWithRetry(() => import('./components/ClientsSection').then((m) => ({ default: m.ClientsSection })), 'ClientsSection');
const TestimonialsSection = lazyWithRetry(() => import('./components/TestimonialsSection').then((m) => ({ default: m.TestimonialsSection })), 'TestimonialsSection');
const WingsSection = lazyWithRetry(() => import('./components/WingsSection').then((m) => ({ default: m.WingsSection })), 'WingsSection');
const ContactCtaSection = lazyWithRetry(() => import('./components/ContactCtaSection').then((m) => ({ default: m.ContactCtaSection })), 'ContactCtaSection');
const SpotlightSection = lazyWithRetry(() => import('./components/SpotlightSection').then((m) => ({ default: m.SpotlightSection })), 'SpotlightSection');
const SpotlightPage = lazyWithRetry(() => import('./components/SpotlightPage').then((m) => ({ default: m.SpotlightPage })), 'SpotlightPage');
const CompanyPage = lazyWithRetry(() => import('./components/CompanyPage').then((m) => ({ default: m.CompanyPage })), 'CompanyPage');
const ContactPage = lazyWithRetry(() => import('./components/ContactPage').then((m) => ({ default: m.ContactPage })), 'ContactPage');
const AdminPortalPage = lazyWithRetry(() => import('./components/AdminPortalPage').then((m) => ({ default: m.AdminPortalPage })), 'AdminPortalPage');
const InternPortalPage = lazyWithRetry(() => import('./components/InternPortalPage').then((m) => ({ default: m.InternPortalPage })), 'InternPortalPage');
const InternshipPage = lazyWithRetry(() => import('./components/InternshipPage').then((m) => ({ default: m.InternshipPage })), 'InternshipPage');
const ProjectsPage = lazyWithRetry(() => import('./components/ProjectsPage').then((m) => ({ default: m.ProjectsPage })), 'ProjectsPage');
const ClientPage = lazyWithRetry(() => import('./components/ClientPage').then((m) => ({ default: m.ClientPage })), 'ClientPage');
const NotFoundPage = lazyWithRetry(() => import('./components/NotFoundPage').then((m) => ({ default: m.NotFoundPage })), 'NotFoundPage');
const VerifyPage = lazyWithRetry(() => import('./components/VerifyPage').then((m) => ({ default: m.VerifyPage })), 'VerifyPage');

function prefetchRoute(page: ActivePage) {
  if (page === 'company') void import('./components/CompanyPage');
  if (page === 'contact') void import('./components/ContactPage');
  if (page === 'spotlight') void import('./components/SpotlightPage');
  if (page === 'portfolio') void import('./components/ProjectsPage');
  if (page === 'login') void import('./components/AdminPortalPage');
  if (page === 'internship') {
    void import('./components/InternshipPage');
    void fetch('/api/internships/public').catch(() => undefined);
  }
}
import {
  applyThemeCssVariables,
  computeDerivedThemeTokens,
  loadSavedThemeConfig,
  saveThemeConfig,
  THEME_STORAGE_KEY,
  type TectonicThemeConfig,
} from './utils/themeSystem';

type NavAnchor = '#top' | '#projects' | '#clients' | '#wings' | '#products';
type ActivePage =
  | 'home'
  | 'company'
  | 'contact'
  | 'login'
  | 'intern'
  | 'internship'
  | 'spotlight'
  | 'portfolio'
  | 'client'
  | 'verify'
  | 'notfound';

const ANCHOR_TO_PATH: Record<NavAnchor, string> = {
  '#top': '/',
  '#projects': '/projects',
  '#clients': '/clients',
  '#wings': '/wings',
  '#products': '/products',
};

const HOME_SECTION_PATHS = ['/projects', '/clients', '/wings', '/products'];

function resolvePageFromLocation(): ActivePage {
  if (typeof window === 'undefined') return 'home';
  const rawPath = window.location.pathname.toLowerCase();
  const path = rawPath.length > 1 ? rawPath.replace(/\/+$/, '') : rawPath;
  const hash = window.location.hash.toLowerCase();
  if (path === '/login' || path.startsWith('/login/')) return 'login';
  if (path === '/intern' || path.startsWith('/intern/')) return 'intern';
  if (path === '/internship' || path.startsWith('/internship/') || hash.startsWith('#internship')) {
    return 'internship';
  }
  if (path === '/spotlight' || path.startsWith('/spotlight/') || hash === '#spotlight') {
    return 'spotlight';
  }
  if (path === '/portfolio' || path.startsWith('/portfolio/') || hash === '#portfolio') {
    return 'portfolio';
  }
  if (path === '/company' || hash === '#company') return 'company';
  if (path === '/contact' || hash === '#contact') return 'contact';
  if (path === '/verify' || path.startsWith('/verify/')) return 'verify';
  if (path.startsWith('/clients/')) return 'client';
  if (path === '/' || HOME_SECTION_PATHS.includes(path)) return 'home';
  return 'notfound';
}

interface RouteMeta {
  title: string;
  description: string;
}

const HOME_META: RouteMeta = {
  title: 'TECTONIC — Software, AI, Robotics & IoT Engineering',
  description:
    'TECTONIC is a software, AI, robotics, and IoT engineering company building web platforms, smart automation, and enterprise solutions.',
};

const ROUTE_META: Record<string, RouteMeta> = {
  '/projects': {
    title: 'Projects — TECTONIC',
    description: 'Selected software, AI, robotics, and IoT projects engineered by TECTONIC.',
  },
  '/clients': {
    title: 'Clients — TECTONIC',
    description: 'Clients and partners who build with TECTONIC.',
  },
  '/wings': {
    title: 'Wings — TECTONIC',
    description: 'The engineering wings of TECTONIC: software, robotics, and IoT delivery teams.',
  },
  '/products': {
    title: 'Products — TECTONIC',
    description: 'Products and platforms built by TECTONIC.',
  },
  company: {
    title: 'Company — TECTONIC',
    description:
      'About TECTONIC, a software, AI, robotics, and IoT engineering company based in Chattogram, Bangladesh.',
  },
  contact: {
    title: 'Contact — TECTONIC',
    description: 'Contact TECTONIC to discuss software, AI, robotics, or IoT engineering work.',
  },
  spotlight: {
    title: 'Spotlight — TECTONIC',
    description: 'Spotlight stories and updates from TECTONIC.',
  },
  portfolio: {
    title: 'Portfolio — TECTONIC',
    description: 'Every system TECTONIC has built: the full project portfolio.',
  },
  internship: {
    title: 'Internship — TECTONIC',
    description: 'Internship program at TECTONIC: apply to learn and build with the team.',
  },
  login: {
    title: 'Sign In — TECTONIC',
    description: 'Sign in to the TECTONIC portal.',
  },
  intern: {
    title: 'Intern Portal — TECTONIC',
    description: 'Your TECTONIC intern portal: profile, ID card, documents and gallery.',
  },
  verify: {
    title: 'Verified Identity — TECTONIC',
    description: 'Official Tectonic ID card verification. Scan the card QR to confirm the holder is a genuine Tectonic member.',
  },
  notfound: {
    title: 'Page Not Found — TECTONIC',
    description: 'The page you are looking for does not exist or may have moved.',
  },
};

function routeMetaForLocation(page: ActivePage): RouteMeta {
  if (page === 'home') {
    const path = window.location.pathname.toLowerCase().replace(/\/+$/, '') || '/';
    return ROUTE_META[path] ?? HOME_META;
  }
  return ROUTE_META[page] ?? HOME_META;
}

function applyRouteMeta(page: ActivePage) {
  if (typeof document === 'undefined') return;
  const meta = routeMetaForLocation(page);
  document.title = meta.title;
  const setMeta = (selector: string, value: string) => {
    document.querySelector<HTMLMetaElement>(selector)?.setAttribute('content', value);
  };
  setMeta('meta[name="description"]', meta.description);
  setMeta('meta[property="og:title"]', meta.title);
  setMeta('meta[property="og:description"]', meta.description);
  setMeta('meta[name="twitter:title"]', meta.title);
  setMeta('meta[name="twitter:description"]', meta.description);
}

function ThemeDefaultSync({
  onApplyDefault,
}: {
  onApplyDefault: (cfg: TectonicThemeConfig) => void;
}) {
  const { themeDefaults, source } = useSiteData();

  useEffect(() => {
    if (source !== 'database') return;
    const next: TectonicThemeConfig = {
      presetId: themeDefaults.presetId,
      bg: themeDefaults.bg,
      accent: themeDefaults.accent,
      cornerStyle: themeDefaults.cornerStyle,
      calmMotion: false,
    };
    onApplyDefault(next);
    saveThemeConfig(next);
  }, [source, themeDefaults, onApplyDefault]);

  return null;
}

/**
 * Homepage sections in the admin-chosen order
 * (Admin → Navbar, Tiles & Script → Homepage Sections).
 * Hidden sections are not rendered at all.
 */
function HomeSections({
  themeTokens,
  onNavigateContact,
  onNavigateCompany,
  onNavigatePortfolio,
  onNavigateSpotlight,
}: {
  themeTokens: ReturnType<typeof computeDerivedThemeTokens>;
  onNavigateContact: () => void;
  onNavigateCompany: () => void;
  onNavigatePortfolio: () => void;
  onNavigateSpotlight: () => void;
}) {
  const { homeSections } = useSiteData();
  return (
    <>
      {homeSections
        .filter((section) => section.enabled)
        .map((section) => {
          switch (section.id) {
            case 'hero':
              return <TectonicCanvasStage key={section.id} themeTokens={themeTokens} />;
            case 'products':
              return <ProductsSection key={section.id} />;
            case 'projects':
              return (
                <ProjectsFanSection key={section.id} onOpenAllProjects={onNavigatePortfolio} />
              );
            case 'clients':
              return <ClientsSection key={section.id} />;
            case 'testimonials':
              return <TestimonialsSection key={section.id} />;
            case 'wings':
              return (
                <WingsSection
                  key={section.id}
                  onNavigateCompany={onNavigateCompany}
                  onNavigateContact={onNavigateContact}
                />
              );
            case 'spotlight':
              return (
                <SpotlightSection key={section.id} onOpenSpotlightPage={onNavigateSpotlight} />
              );
            case 'contact-cta':
              return <ContactCtaSection key={section.id} onNavigateContact={onNavigateContact} />;
            default:
              return null;
          }
        })}
    </>
  );
}

export default function App() {
  const [activePage, setActivePage] = useState<ActivePage>(resolvePageFromLocation);
  const [theme, setTheme] = useState<TectonicThemeConfig>(loadSavedThemeConfig);
  const translator = useGoogleSiteTranslator();

  const themeTokens = useMemo(() => computeDerivedThemeTokens(theme), [theme]);

  useEffect(() => {
    applyThemeCssVariables(themeTokens);
  }, [themeTokens]);

  useEffect(() => {
    const syncFromLocation = () => {
      const next = resolvePageFromLocation();
      setActivePage(next);
      applyRouteMeta(next);
      if (
        next === 'company' ||
        next === 'contact' ||
        next === 'internship' ||
        next === 'portfolio' ||
        next === 'client' ||
        next === 'notfound'
      ) {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    };

    applyRouteMeta(resolvePageFromLocation());

    // Support direct clean paths like /projects, /clients, /wings on initial load
    const initialPath = window.location.pathname.toLowerCase();
    if (HOME_SECTION_PATHS.includes(initialPath)) {
      const targetId = `#${initialPath.slice(1)}`;
      const tryScroll = (attempt: number) => {
        const el = document.querySelector(targetId);
        if (el) {
          el.scrollIntoView({ behavior: attempt === 0 ? 'auto' : 'smooth' });
          return;
        }
        if (attempt < 25) window.setTimeout(() => tryScroll(attempt + 1), 80);
      };
      window.setTimeout(() => tryScroll(0), 120);
    }

    window.addEventListener('hashchange', syncFromLocation);
    window.addEventListener('popstate', syncFromLocation);
    return () => {
      window.removeEventListener('hashchange', syncFromLocation);
      window.removeEventListener('popstate', syncFromLocation);
    };
  }, []);

  const navigateToSubPage = (
    page: 'company' | 'contact' | 'internship' | 'login' | 'spotlight' | 'portfolio',
  ) => {
    setActivePage(page);
    const targetPath = `/${page}`;
    if (window.location.pathname !== targetPath || window.location.hash) {
      window.history.pushState(null, '', targetPath);
    }
    applyRouteMeta(page);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const navigateToHome = (anchor: NavAnchor = '#top') => {
    const wasSubPage = activePage !== 'home';
    setActivePage('home');
    const targetPath = ANCHOR_TO_PATH[anchor] || '/';
    if (window.location.pathname !== targetPath || window.location.hash) {
      window.history.pushState(null, '', targetPath);
    }
    applyRouteMeta('home');

    // Lazy home sections can mount a few frames after the page switch,
    // so keep retrying until the target section exists in the DOM.
    // On phones the closing mobile menu (exit animation + focused link
    // being unmounted) silently cancels the first smooth scroll, so
    // verify we actually moved and scroll again if we did not — unless
    // the user grabbed the page themselves in the meantime.
    let userTookOver = false;
    const markUser = () => {
      userTookOver = true;
    };
    window.addEventListener('touchmove', markUser, { passive: true, once: true });
    window.addEventListener('wheel', markUser, { passive: true, once: true });
    const cleanup = () => {
      window.removeEventListener('touchmove', markUser);
      window.removeEventListener('wheel', markUser);
    };

    const scrollTarget = (attempt = 0) => {
      const el = anchor === '#top' ? null : document.querySelector(anchor);
      if (anchor !== '#top' && !el) {
        if (attempt < 25) window.setTimeout(() => scrollTarget(attempt + 1), 80);
        else cleanup();
        return;
      }
      const startY = window.scrollY;
      if (el) {
        el.scrollIntoView({ behavior: wasSubPage ? 'auto' : 'smooth' });
      } else {
        window.scrollTo({ top: 0, behavior: wasSubPage ? 'auto' : 'smooth' });
      }
      // Verify after the menu exit animation (360ms) + scroll settle.
      window.setTimeout(() => {
        if (userTookOver) {
          cleanup();
          return;
        }
        const targetTop = el ? el.getBoundingClientRect().top : window.scrollY;
        const arrived = el ? Math.abs(targetTop) < 120 : window.scrollY < 4;
        const barelyMoved = Math.abs(window.scrollY - startY) < 8;
        if (!arrived && barelyMoved && attempt < 3) {
          scrollTarget(attempt + 1);
          return;
        }
        cleanup();
      }, 700);
    };

    if (wasSubPage) {
      window.requestAnimationFrame(() => window.requestAnimationFrame(() => scrollTarget(0)));
    } else {
      scrollTarget(0);
    }
  };

  if (activePage === 'verify') {
    return (
      <MotionConfig reducedMotion={theme.calmMotion ? 'always' : 'user'}>
        <Suspense
          fallback={
            <TectonicInlineLoader fullScreen isDark={themeTokens.isDark} label="Verifying Identity" />
          }
        >
          <VerifyPage
            id={window.location.pathname.replace(/^\/verify\/?/i, '').replace(/\/+$/, '')}
            isDark={themeTokens.isDark}
          />
        </Suspense>
      </MotionConfig>
    );
  }

  if (activePage === 'login' || activePage === 'intern') {
    return (
      <SiteDataProvider>
        <MotionConfig reducedMotion={theme.calmMotion ? 'always' : 'user'}>
          <Suspense
            fallback={
              <TectonicInlineLoader
                fullScreen
                isDark
                label={activePage === 'login' ? 'Opening Sign In' : 'Opening Intern Portal'}
              />
            }
          >
            {activePage === 'login' ? (
              <AdminPortalPage onNavigateHome={() => navigateToHome('#top')} />
            ) : (
              <InternPortalPage onNavigateHome={() => navigateToHome('#top')} />
            )}
          </Suspense>
        </MotionConfig>
      </SiteDataProvider>
    );
  }

  return (
    <SiteDataProvider>
    <ThemeDefaultSync onApplyDefault={setTheme} />
    <MotionConfig reducedMotion={theme.calmMotion ? 'always' : 'user'}>
      <TectonicPreloader isDark={themeTokens.isDark} />
      <div className="min-h-screen bg-[var(--tc-bg)] text-[var(--tc-ink)] transition-colors duration-200">
        {activePage !== 'internship' && (
          <NotchNavbar
            activePage={activePage}
            onNavigateHome={navigateToHome}
            onNavigatePage={navigateToSubPage}
            onPrefetch={prefetchRoute}
          />
        )}

        <main className={`tc-reveal ${activePage === 'home' || activePage === 'internship' ? '' : 'pt-[48px] lg:pt-[52px]'}`}>
          <PageErrorBoundary key={activePage}>
          <Suspense fallback={<TectonicInlineLoader isDark={themeTokens.isDark} />}>
            {activePage === 'internship' ? (
              <InternshipPage
                onNavigateHome={() => navigateToHome('#top')}
                onNavigatePortal={() => navigateToSubPage('login')}
              />
            ) : activePage === 'company' ? (
              <CompanyPage
                onNavigateHome={navigateToHome}
                onNavigateContact={() => navigateToSubPage('contact')}
              />
            ) : activePage === 'spotlight' ? (
              <SpotlightPage
                onNavigateHome={navigateToHome}
                onNavigateCompany={() => navigateToSubPage('company')}
                onNavigateContact={() => navigateToSubPage('contact')}
              />
            ) : activePage === 'portfolio' ? (
              <ProjectsPage
                onNavigateHome={navigateToHome}
                onNavigateContact={() => navigateToSubPage('contact')}
              />
            ) : activePage === 'contact' ? (
              <ContactPage
                onNavigateHome={navigateToHome}
                onNavigateCompany={() => navigateToSubPage('company')}
              />
            ) : activePage === 'client' ? (
              <ClientPage
                slug={window.location.pathname.toLowerCase().replace(/^\/clients\//, '').replace(/\/+$/, '')}
                onNavigateHome={navigateToHome}
              />
            ) : activePage === 'notfound' ? (
              <NotFoundPage
                onNavigateHome={() => navigateToHome('#top')}
                onNavigateContact={() => navigateToSubPage('contact')}
              />
            ) : (
              <>
                <HomeSections
                  themeTokens={themeTokens}
                  onNavigateContact={() => navigateToSubPage('contact')}
                  onNavigateCompany={() => navigateToSubPage('company')}
                  onNavigatePortfolio={() => navigateToSubPage('portfolio')}
                  onNavigateSpotlight={() => navigateToSubPage('spotlight')}
                />

                {/* Quiet Minimal Footer — Always at the very bottom */}
                <footer className="overflow-hidden border-t border-[var(--tc-border)] bg-[var(--tc-bg)] pt-8 pb-1">
                  <div className="mx-auto flex max-w-[1200px] flex-col items-start justify-between gap-4 px-4 text-xs text-[var(--tc-muted)] sm:flex-row sm:items-center sm:px-6">
                    <div className="flex flex-wrap items-center gap-3">
                      <TectonicBrandLogo variant="footer" />
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 font-mono text-[11px] sm:gap-5">
                      <a
                        href="/"
                        onClick={(e) => {
                          e.preventDefault();
                          navigateToHome('#top');
                        }}
                        className="hover:text-[var(--tc-ink)]"
                      >
                        Overview
                      </a>
                      <a
                        href="/projects"
                        onClick={(e) => {
                          e.preventDefault();
                          navigateToHome('#projects');
                        }}
                        className="hover:text-[var(--tc-ink)]"
                      >
                        Projects
                      </a>
                      <a
                        href="/wings"
                        onClick={(e) => {
                          e.preventDefault();
                          navigateToHome('#wings');
                        }}
                        className="hover:text-[var(--tc-ink)]"
                      >
                        Wings
                      </a>
                      <a
                        href="/spotlight"
                        onClick={(e) => {
                          e.preventDefault();
                          navigateToSubPage('spotlight');
                        }}
                        className="hover:text-[var(--tc-ink)]"
                      >
                        Spotlight
                      </a>
                      <a
                        href="/company"
                        onClick={(e) => {
                          e.preventDefault();
                          navigateToSubPage('company');
                        }}
                        className="hover:text-[var(--tc-ink)]"
                      >
                        Company
                      </a>
                      <a
                        href="/contact"
                        onClick={(e) => {
                          e.preventDefault();
                          navigateToSubPage('contact');
                        }}
                        className="hover:text-[var(--tc-ink)]"
                      >
                        Contact
                      </a>
                      <a
                        href="/internship"
                        onClick={(e) => {
                          e.preventDefault();
                          navigateToSubPage('internship');
                        }}
                        className="hover:text-[var(--tc-ink)]"
                      >
                        Internship
                      </a>
                      <a
                        href="/login"
                        onClick={(e) => {
                          e.preventDefault();
                          navigateToSubPage('login');
                        }}
                        className="hover:text-[var(--tc-ink)]"
                      >
                        Portal
                      </a>
                      <span className="whitespace-nowrap opacity-70">© 2026</span>
                    </div>
                  </div>
                  <FooterWordmark />
                </footer>
              </>
            )}
          </Suspense>
          </PageErrorBoundary>
        </main>

        {activePage !== 'internship' && (<>
        <FloatingLanguageTranslator
          activeLang={translator.activeLang}
          activeOption={translator.activeOption}
          isTranslating={translator.isTranslating}
          isCardOpen={translator.isCardOpen}
          setIsCardOpen={translator.setIsCardOpen}
          onSelectLanguage={translator.selectLanguage}
          onPrepare={translator.ensureGoogleTranslateScript}
        />
        <PwaInstallPrompt />
        </>)}
        <CustomScriptInjector />
      </div>
    </MotionConfig>
    </SiteDataProvider>
  );
}
