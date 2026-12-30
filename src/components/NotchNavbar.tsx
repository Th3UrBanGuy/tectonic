import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, ChevronDown } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useSiteData } from '../context/SiteDataContext';
import type { SiteNavLink } from '../types/siteContent';
import { TectonicLogoMark } from './TectonicLogoMark';

type NavAnchor = '#top' | '#projects' | '#clients' | '#wings' | '#products';
type SubPage = 'company' | 'contact' | 'internship' | 'login' | 'spotlight' | 'portfolio';
type ActivePage = 'home' | SubPage | 'client' | 'notfound';

type ResolvedTarget =
  | { kind: 'home'; anchor: NavAnchor }
  | { kind: 'page'; page: SubPage }
  | { kind: 'external'; href: string };

const HOME_ANCHORS: Record<string, NavAnchor> = {
  '/': '#top',
  '#top': '#top',
  '/projects': '#projects',
  '#projects': '#projects',
  '/clients': '#clients',
  '#clients': '#clients',
  '/wings': '#wings',
  '#wings': '#wings',
  '/products': '#products',
  '#products': '#products',
};

const SUB_PAGES: SubPage[] = ['company', 'contact', 'internship', 'login', 'spotlight', 'portfolio'];

function resolveTarget(href: string): ResolvedTarget {
  const raw = href.trim();
  const lower = raw.toLowerCase();
  if (/^https?:\/\//i.test(raw)) return { kind: 'external', href: raw };
  if (HOME_ANCHORS[lower]) return { kind: 'home', anchor: HOME_ANCHORS[lower] };
  const path = lower.replace(/^\/+/, '').replace(/\/+$/, '');
  if ((SUB_PAGES as string[]).includes(path)) return { kind: 'page', page: path as SubPage };
  return { kind: 'external', href: raw.startsWith('/') ? raw : `/${raw}` };
}

function isExternalHref(href: string): boolean {
  return /^https?:\/\//i.test(href.trim());
}

interface NotchNavbarProps {
  activePage: ActivePage;
  onNavigateHome: (anchor?: NavAnchor) => void;
  onNavigatePage: (page: SubPage) => void;
  onPrefetch?: (page: ActivePage) => void;
}

/**
 * Floating "notch" navbar inspired by alphenex.com:
 * a dark top-attached tab with concave corners on desktop,
 * and a compact island that expands into a panel on mobile.
 * Brand, links and contact label come from site_settings (navbar_config).
 */
export function NotchNavbar({
  activePage,
  onNavigateHome,
  onNavigatePage,
  onPrefetch,
}: NotchNavbarProps) {
  const { navbar } = useSiteData();
  const [open, setOpen] = useState(false);
  const shellRef = useRef<HTMLDivElement | null>(null);
  const toggleRef = useRef<HTMLButtonElement | null>(null);

  const brandName = navbar?.brandName || 'Tectonic';
  const ctaLabel = navbar?.ctaLabel || 'Contact';
  const links = navbar?.links?.length ? navbar.links : [];
  const desktopLinks = links.filter((link) => !link.mobileOnly);

  const close = () => setOpen(false);

  useEffect(() => {
    close();
  }, [activePage]);

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const handle = () => {
      if (mq.matches) setOpen(false);
    };
    handle();
    mq.addEventListener('change', handle);
    return () => mq.removeEventListener('change', handle);
  }, []);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (event: PointerEvent) => {
      if (shellRef.current && !shellRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        toggleRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('pointerdown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const go = (link: SiteNavLink) => {
    const target = resolveTarget(link.href);
    if (target.kind === 'external') return;
    close();
    if (target.kind === 'page') {
      onNavigatePage(target.page);
    } else {
      onNavigateHome(target.anchor);
    }
  };

  const prefetch = (link: SiteNavLink) => {
    const target = resolveTarget(link.href);
    if (target.kind === 'page') onPrefetch?.(target.page);
  };

  const isCurrent = (link: SiteNavLink) => {
    const target = resolveTarget(link.href);
    if (target.kind === 'home') return activePage === 'home' && target.anchor === '#top';
    if (target.kind === 'page') return activePage === target.page;
    return false;
  };

  const externalProps = (link: SiteNavLink) => {
    if (!isExternalHref(link.href)) return {};
    return { target: '_blank' as const, rel: 'noopener noreferrer' };
  };

  return (
    <div
      ref={shellRef}
      className={`site-header-shell notch-shell${open ? ' is-open' : ''}`}
    >
      <AnimatePresence>
        {open && (
          <motion.button
            type="button"
            className="notch-scrim"
            aria-label="Close navigation"
            tabIndex={-1}
            onClick={close}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          />
        )}
      </AnimatePresence>

      <header
        className="site-header notch-header"
        onBlur={(event) => {
          if (!event.relatedTarget || !event.currentTarget.contains(event.relatedTarget as Node)) {
            close();
          }
        }}
      >
        <div className="notch-surface" aria-hidden="true" />

        <div className="notch-bar">
          <a
            href="/"
            className="site-header__brand notch-brand notch-lockup"
            aria-label={`${brandName} — Foundation of Future, go to overview`}
            onClick={(event) => {
              event.preventDefault();
              close();
              onNavigateHome('#top');
            }}
          >
            <TectonicLogoMark inverted height={28} />
          </a>

          <nav className="notch-primary" aria-label="Main navigation">
            {desktopLinks.map((link, index) => {
              const current = isCurrent(link);
              return (
                <div className="notch-nav-item" key={`${link.id}-${index}`}>
                  <span
                    className="notch-nav-highlight"
                    aria-hidden="true"
                    style={current ? { opacity: 1 } : undefined}
                  />
                  <a
                    href={link.href}
                    aria-current={current ? 'page' : undefined}
                    onMouseEnter={() => prefetch(link)}
                    onFocus={() => prefetch(link)}
                    onClick={
                      isExternalHref(link.href)
                        ? undefined
                        : (event) => {
                            event.preventDefault();
                            go(link);
                          }
                    }
                    {...externalProps(link)}
                  >
                    {link.label}
                  </a>
                </div>
              );
            })}
          </nav>

          <a
            href="/contact"
            className="notch-book notch-book--desktop"
            onMouseEnter={() => onPrefetch?.('contact')}
            onClick={(event) => {
              event.preventDefault();
              close();
              onNavigatePage('contact');
            }}
          >
            {ctaLabel}
            <ArrowUpRight size={15} aria-hidden="true" />
          </a>

          <button
            ref={toggleRef}
            type="button"
            className="notch-toggle"
            aria-label={open ? 'Close navigation menu' : 'Open navigation menu'}
            aria-controls="notch-mobile-navigation"
            aria-expanded={open}
            onClick={() => setOpen((prev) => !prev)}
          >
            <span />
            <span />
          </button>
        </div>

        <AnimatePresence>
          {open && (
            <motion.div
              id="notch-mobile-navigation"
              className="notch-mobile-panel"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="notch-mobile-panel__scroll">
                <nav className="notch-mobile-links" aria-label="Mobile navigation">
                  <div>
                    {links.map((link, index) => {
                      const current = isCurrent(link);
                      return (
                        <a
                          key={`${link.id}-${index}`}
                          href={link.href}
                          aria-current={current ? 'page' : undefined}
                          onClick={
                            isExternalHref(link.href)
                              ? undefined
                              : (event) => {
                                  event.preventDefault();
                                  go(link);
                                }
                          }
                          {...externalProps(link)}
                        >
                          <span>{link.label}</span>
                          <ChevronDown
                            size={15}
                            aria-hidden="true"
                            style={{ transform: 'rotate(-90deg)' }}
                          />
                        </a>
                      );
                    })}
                  </div>
                </nav>

                <a
                  href="/contact"
                  className="notch-book notch-book--mobile"
                  onClick={(event) => {
                    event.preventDefault();
                    close();
                    onNavigatePage('contact');
                  }}
                >
                  {ctaLabel}
                  <ArrowUpRight size={16} aria-hidden="true" />
                </a>

                <p className="notch-mobile-caption">
                  <i aria-hidden="true" />
                  {brandName.toUpperCase()} · FOUNDATION OF FUTURE
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>
    </div>
  );
}
