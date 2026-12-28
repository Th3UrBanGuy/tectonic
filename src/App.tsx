/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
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

const ProductsSection = lazy(() =>
  import('./components/ProductsSection').then((m) => ({ default: m.ProductsSection })),
);
const ProjectsFanSection = lazy(() =>
  import('./components/ProjectsFanSection').then((m) => ({ default: m.ProjectsFanSection })),
);
const ClientsSection = lazy(() =>
  import('./components/ClientsSection').then((m) => ({ default: m.ClientsSection })),
);
const ItSupportSection = lazy(() =>
  import('./components/ItSupportSection').then((m) => ({ default: m.ItSupportSection })),
);
const TestimonialsSection = lazy(() =>
  import('./components/TestimonialsSection').then((m) => ({ default: m.TestimonialsSection })),
);
const WingsSection = lazy(() =>
  import('./components/WingsSection').then((m) => ({ default: m.WingsSection })),
);
const SpotlightSection = lazy(() =>
  import('./components/SpotlightSection').then((m) => ({ default: m.SpotlightSection })),
);
const SpotlightPage = lazy(() =>
  import('./components/SpotlightPage').then((m) => ({ default: m.SpotlightPage })),
);
const CompanyPage = lazy(() =>
  import('./components/CompanyPage').then((m) => ({ default: m.CompanyPage })),
);
const ContactPage = lazy(() =>
  import('./components/ContactPage').then((m) => ({ default: m.ContactPage })),
);
const AdminPortalPage = lazy(() =>
  import('./components/AdminPortalPage').then((m) => ({ default: m.AdminPortalPage })),
);
const LoginPage = lazy(() =>
  import('./components/LoginPage').then((m) => ({ default: m.LoginPage })),
);
const InternPortalPage = lazy(() =>
  import('./components/InternPortalPage').then((m) => ({ default: m.InternPortalPage })),
);
const InternshipPage = lazy(() =>
  import('./components/InternshipPage').then((m) => ({ default: m.InternshipPage })),
);
const ProjectsPage = lazy(() =>
  import('./components/ProjectsPage').then((m) => ({ default: m.ProjectsPage })),
);
const NotFoundPage = lazy(() =>
  import('./components/NotFoundPage').then((m) => ({ default: m.NotFoundPage })),
);

function prefetchRoute(page: ActivePage) {
  if (page === 'company') void import('./components/CompanyPage');
  if (page === 'contact') void import('./components/ContactPage');
  if (page === 'spotlight') void import('./components/SpotlightPage');
  if (page === 'portfolio') void import('./components/ProjectsPage');
  if (page === 'admin') void import('./components/AdminPortalPage');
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
  | 'admin'
  | 'login'
  | 'intern'
  | 'internship'
  | 'spotlight'
  | 'portfolio'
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
  if (path === '/admin' || path.startsWith('/admin/') || hash === '#admin') return 'admin';
  if (path === '/login') return 'login';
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
  admin: {
    title: 'Portal — TECTONIC',
    description: 'TECTONIC portal sign-in.',
  },
  login: {
    title: 'Sign In — TECTONIC',
    description: 'Sign in to the TECTONIC portal.',
  },
  intern: {
    title: 'Intern Portal — TECTONIC',
    description: 'Your TECTONIC intern portal: profile, ID card, documents and gallery.',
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
              return <ClientsSection key={section.id} onNavigateContact={onNavigateContact} />;
            case 'it-support':
              return <ItSupportSection key={section.id} />;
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
    page: 'company' | 'contact' | 'internship' | 'admin' | 'spotlight' | 'portfolio',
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
    const scrollTarget = (attempt = 0) => {
      if (anchor === '#top') {
        window.scrollTo({ top: 0, behavior: wasSubPage ? 'auto' : 'smooth' });
        return;
      }
      const el = document.querySelector(anchor);
      if (el) {
        el.scrollIntoView({ behavior: wasSubPage ? 'auto' : 'smooth' });
        return;
      }
      if (attempt < 25) window.setTimeout(() => scrollTarget(attempt + 1), 80);
    };

    if (wasSubPage) {
      window.requestAnimationFrame(() => window.requestAnimationFrame(() => scrollTarget(0)));
    } else {
      scrollTarget(0);
    }
  };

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
              <LoginPage onNavigateHome={() => navigateToHome('#top')} />
            ) : (
              <InternPortalPage onNavigateHome={() => navigateToHome('#top')} />
            )}
          </Suspense>
        </MotionConfig>
      </SiteDataProvider>
    );
  }

  if (activePage === 'admin') {
    return (
      <SiteDataProvider>
        <MotionConfig reducedMotion={theme.calmMotion ? 'always' : 'user'}>
          <Suspense
            fallback={<TectonicInlineLoader fullScreen isDark label="Opening Portal" />}
          >
            <AdminPortalPage onNavigateHome={() => navigateToHome('#top')} />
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
        <NotchNavbar
          activePage={activePage}
          onNavigateHome={navigateToHome}
          onNavigatePage={navigateToSubPage}
          onPrefetch={prefetchRoute}
        />

        <main className={activePage === 'home' ? undefined : 'pt-[48px] lg:pt-[52px]'}>
          <Suspense fallback={<TectonicInlineLoader isDark={themeTokens.isDark} />}>
            {activePage === 'internship' ? (
              <InternshipPage
                onNavigateHome={() => navigateToHome('#top')}
                onNavigatePortal={() => navigateToSubPage('admin')}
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
                      <span aria-hidden="true" className="opacity-35">
                        ·
                      </span>
                      <span>Powered by CODEX &amp; Robo Avengers.</span>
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
                        href="/admin"
                        onClick={(e) => {
                          e.preventDefault();
                          navigateToSubPage('admin');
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
        </main>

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
        <CustomScriptInjector />
      </div>
    </MotionConfig>
    </SiteDataProvider>
  );
}
