/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { Mail, Menu, Phone, X } from 'lucide-react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { TectonicCanvasStage } from './components/TectonicCanvasStage';
import { TectonicInlineLoader, TectonicPreloader } from './components/TectonicPreloader';
import { TectonicBrandLogo } from './components/TectonicBrandLogo';
import {
  FloatingLanguageTranslator,
  useGoogleSiteTranslator,
} from './components/LanguageTranslator';
import { PwaInstallPrompt } from './components/PwaInstallPrompt';
import { SiteDataProvider, useSiteData } from './context/SiteDataContext';

const ProjectsFanSection = lazy(() =>
  import('./components/ProjectsFanSection').then((m) => ({ default: m.ProjectsFanSection })),
);
const ClientsSection = lazy(() =>
  import('./components/ClientsSection').then((m) => ({ default: m.ClientsSection })),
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
const InternshipPage = lazy(() =>
  import('./components/InternshipPage').then((m) => ({ default: m.InternshipPage })),
);

function prefetchRoute(page: ActivePage) {
  if (page === 'company') void import('./components/CompanyPage');
  if (page === 'contact') void import('./components/ContactPage');
  if (page === 'spotlight') void import('./components/SpotlightPage');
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

type NavAnchor = '#top' | '#projects' | '#clients' | '#wings';
type ActivePage = 'home' | 'company' | 'contact' | 'admin' | 'internship' | 'spotlight';

const ANCHOR_TO_PATH: Record<NavAnchor, string> = {
  '#top': '/',
  '#projects': '/projects',
  '#clients': '/clients',
  '#wings': '/wings',
};

const DESKTOP_NAV_LINKS: { label: string; href: string; anchor?: NavAnchor; page: ActivePage }[] = [
  { label: 'Overview', href: '/', anchor: '#top', page: 'home' },
  { label: 'Projects', href: '/projects', anchor: '#projects', page: 'home' },
  { label: 'Clients', href: '/clients', anchor: '#clients', page: 'home' },
  { label: 'Wings', href: '/wings', anchor: '#wings', page: 'home' },
  { label: 'Spotlight', href: '/spotlight', page: 'spotlight' },
  { label: 'Company', href: '/company', page: 'company' },
];

const MOBILE_NAV_LINKS: {
  label: string;
  href: string;
  anchor?: NavAnchor;
  page: ActivePage;
}[] = [
  ...DESKTOP_NAV_LINKS,
  { label: 'Internship', href: '/internship', page: 'internship' },
  { label: 'Contact', href: '/contact', page: 'contact' },
];

function resolvePageFromLocation(): ActivePage {
  if (typeof window === 'undefined') return 'home';
  const path = window.location.pathname.toLowerCase();
  const hash = window.location.hash.toLowerCase();
  if (path === '/admin' || path.startsWith('/admin/') || hash === '#admin') return 'admin';
  if (path === '/internship' || path.startsWith('/internship/') || hash.startsWith('#internship')) {
    return 'internship';
  }
  if (path === '/spotlight' || path.startsWith('/spotlight/') || hash === '#spotlight') {
    return 'spotlight';
  }
  if (path === '/company' || hash === '#company') return 'company';
  if (path === '/contact' || hash === '#contact') return 'contact';
  return 'home';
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

function SecondaryTopContactBar() {
  const { contact, themeDefaults } = useSiteData();
  const bg = themeDefaults.topBarBg || '#0B1220';
  const color = themeDefaults.topBarText || '#F8FAFC';

  return (
    <div
      className="border-b border-black/15 transition-colors duration-200"
      style={{ backgroundColor: bg, color }}
    >
      <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-2 px-3 py-1.5 font-mono text-[11px] sm:px-6 sm:text-xs">
        <a
          href={`tel:${contact.phoneDial}`}
          className="inline-flex min-h-[30px] items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3 py-1 font-bold tracking-tight whitespace-nowrap shadow-xs backdrop-blur-md transition-all hover:bg-white/25 active:scale-95"
        >
          <Phone className="h-3 w-3 shrink-0" aria-hidden="true" />
          <span>{contact.phone}</span>
        </a>
        <a
          href={`mailto:${contact.email}`}
          className="inline-flex min-h-[30px] items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3 py-1 font-bold tracking-tight whitespace-nowrap shadow-xs backdrop-blur-md transition-all hover:bg-white/25 active:scale-95"
        >
          <Mail className="h-3 w-3 shrink-0" aria-hidden="true" />
          <span className="max-w-[175px] truncate sm:max-w-none">{contact.email}</span>
        </a>
      </div>
    </div>
  );
}

export default function App() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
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
      if (next === 'company' || next === 'contact' || next === 'internship') {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    };

    // Support direct clean paths like /projects, /clients, /wings on initial load
    const initialPath = window.location.pathname.toLowerCase();
    if (initialPath === '/projects' || initialPath === '/clients' || initialPath === '/wings') {
      const targetId = `#${initialPath.slice(1)}`;
      window.setTimeout(() => {
        document.querySelector(targetId)?.scrollIntoView({ behavior: 'smooth' });
      }, 120);
    }

    window.addEventListener('hashchange', syncFromLocation);
    window.addEventListener('popstate', syncFromLocation);
    return () => {
      window.removeEventListener('hashchange', syncFromLocation);
      window.removeEventListener('popstate', syncFromLocation);
    };
  }, []);

  const navigateToSubPage = (
    page: 'company' | 'contact' | 'internship' | 'admin' | 'spotlight',
  ) => {
    setMobileMenuOpen(false);
    setActivePage(page);
    const targetPath = `/${page}`;
    if (window.location.pathname !== targetPath || window.location.hash) {
      window.history.pushState(null, '', targetPath);
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const navigateToHome = (anchor: NavAnchor = '#top') => {
    setMobileMenuOpen(false);
    const wasSubPage = activePage !== 'home';
    setActivePage('home');
    const targetPath = ANCHOR_TO_PATH[anchor] || '/';
    if (window.location.pathname !== targetPath || window.location.hash) {
      window.history.pushState(null, '', targetPath);
    }

    const scrollTarget = () => {
      if (anchor === '#top') {
        window.scrollTo({ top: 0, behavior: wasSubPage ? 'auto' : 'smooth' });
      } else {
        const el = document.querySelector(anchor);
        el?.scrollIntoView({ behavior: wasSubPage ? 'auto' : 'smooth' });
      }
    };

    if (wasSubPage) {
      window.requestAnimationFrame(() => window.requestAnimationFrame(scrollTarget));
    } else {
      scrollTarget();
    }
  };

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
        {/* Secondary Top Utility Bar (Phone & Email Only) */}
        <SecondaryTopContactBar />

        {/* Sticky Single-Row 3-Zone Top Bar */}
        <header className="sticky top-0 z-40 border-b border-[var(--tc-border)] bg-[var(--tc-header-bg)] backdrop-blur-md">
          <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-4 px-4 sm:h-[68px] sm:gap-6 sm:px-6">
            <a
              href="/"
              aria-label="TECTONIC — Foundation of Future, go to overview"
              onClick={(e) => {
                e.preventDefault();
                navigateToHome('#top');
              }}
              className="inline-flex items-center shrink-0 rounded-md py-1 transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--tc-accent)]"
            >
              <TectonicBrandLogo variant="header" />
            </a>

            <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6 lg:gap-7">
              {DESKTOP_NAV_LINKS.map((link) => {
                const isActive = link.page !== 'home' && activePage === link.page;
                return (
                  <a
                    key={link.href}
                    href={link.href}
                    onMouseEnter={() => prefetchRoute(link.page)}
                    onFocus={() => prefetchRoute(link.page)}
                    onClick={(e) => {
                      e.preventDefault();
                      if (link.page === 'company' || link.page === 'spotlight') {
                        navigateToSubPage(link.page);
                      } else {
                        navigateToHome(link.anchor || '#top');
                      }
                    }}
                    className={`text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'font-semibold text-[var(--tc-ink)]'
                        : 'text-[var(--tc-muted)] hover:text-[var(--tc-ink)]'
                    }`}
                  >
                    {link.label}
                  </a>
                );
              })}
            </nav>

            <div className="flex items-center gap-2 shrink-0 sm:gap-2.5">
              <a
                href="/contact"
                onMouseEnter={() => prefetchRoute('contact')}
                onClick={(e) => {
                  e.preventDefault();
                  navigateToSubPage('contact');
                }}
                aria-current={activePage === 'contact' ? 'page' : undefined}
                className="inline-flex items-center gap-2 rounded-full bg-[var(--tc-ink)] py-2 pr-2 pl-3.5 text-[11px] font-semibold text-[var(--tc-bg)] transition-colors hover:bg-[var(--tc-accent)] hover:text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--tc-accent)]"
              >
                <span>Contact</span>
                <span aria-hidden="true" className="h-[18px] w-[18px] rounded-full bg-[var(--tc-bg)]" />
              </a>

              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
                aria-expanded={mobileMenuOpen}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--tc-border)] bg-[var(--tc-card)] text-[var(--tc-ink)] md:hidden"
              >
                {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <AnimatePresence>
            {mobileMenuOpen && (
              <motion.nav
                aria-label="Mobile navigation"
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.18 }}
                className="border-t border-[var(--tc-border)] bg-[var(--tc-bg)] px-6 py-4 md:hidden"
              >
                <div className="flex flex-col gap-2">
                  {MOBILE_NAV_LINKS.map((link) => (
                    <a
                      key={link.href}
                      href={link.href}
                      onClick={(e) => {
                        e.preventDefault();
                        if (
                          link.page === 'company' ||
                          link.page === 'contact' ||
                          link.page === 'internship' ||
                          link.page === 'spotlight'
                        ) {
                          navigateToSubPage(link.page);
                        } else {
                          navigateToHome(link.anchor || '#top');
                        }
                      }}
                      className={`py-2 text-sm font-medium ${
                        link.page !== 'home' && activePage === link.page
                          ? 'font-semibold text-[var(--tc-ink)]'
                          : 'text-[var(--tc-muted)] hover:text-[var(--tc-ink)]'
                      }`}
                    >
                      {link.label}
                    </a>
                  ))}
                </div>
              </motion.nav>
            )}
          </AnimatePresence>
        </header>

        <main>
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
            ) : activePage === 'contact' ? (
              <ContactPage
                onNavigateHome={navigateToHome}
                onNavigateCompany={() => navigateToSubPage('company')}
              />
            ) : (
              <>
                <TectonicCanvasStage themeTokens={themeTokens} />
                <ProjectsFanSection />
                <ClientsSection onNavigateContact={() => navigateToSubPage('contact')} />
                <WingsSection
                  onNavigateCompany={() => navigateToSubPage('company')}
                  onNavigateContact={() => navigateToSubPage('contact')}
                />
                <SpotlightSection onOpenSpotlightPage={() => navigateToSubPage('spotlight')} />

                {/* Quiet Minimal Footer — Always at the very bottom */}
                <footer className="border-t border-[var(--tc-border)] bg-[var(--tc-bg)] py-8">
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
      </div>
    </MotionConfig>
    </SiteDataProvider>
  );
}
