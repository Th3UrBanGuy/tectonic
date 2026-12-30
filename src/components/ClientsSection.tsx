import { useEffect, useMemo, useRef } from 'react';
import { ArrowUpRight, LifeBuoy } from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import { buildClientsFromProjects } from '../data/clientsData';
import { useSiteData } from '../context/SiteDataContext';

/**
 * Black logo marquee (owner pick 2026-12-31, Agora/Airbus style).
 * Previous accordion section backed up at
 * ~/workspace/tectonic-brand/clients-accordion-backup/ for later reuse.
 *
 * Logo upload: any logo given in admin (client logoUrl / IT-support
 * partner logoSrc) is auto-converted to white with a CSS filter
 * (grayscale + invert + mix-blend-screen, so even a white-background
 * logo loses its box on the black panel); hover/touch reveals the
 * original colours. Transparent PNG/SVG/WebP still works best.
 */

interface MarqueeLogo {
  id: string;
  name: string;
  logoSrc?: string;
  href?: string;
  projectId?: string;
}

function LogoItem({ logo, onOpen }: { logo: MarqueeLogo; onOpen: (l: MarqueeLogo) => void }) {
  return (
    <button
      type="button"
      onClick={() => onOpen(logo)}
      aria-label={logo.name}
      title={logo.name}
      className="group flex h-16 shrink-0 cursor-pointer items-center justify-center px-7 sm:h-20 sm:px-10"
    >
      {logo.logoSrc ? (
        <img
          loading="lazy"
          decoding="async"
          src={logo.logoSrc}
          alt={`${logo.name} logo`}
          draggable={false}
          className="max-h-10 w-auto max-w-[150px] object-contain opacity-90 mix-blend-screen [filter:grayscale(1)_invert(1)_brightness(1.15)] transition duration-500 group-hover:scale-105 group-hover:opacity-100 group-hover:[filter:none] sm:max-h-12 sm:max-w-[180px]"
        />
      ) : (
        <span className="text-lg font-extrabold tracking-tight whitespace-nowrap text-white/85 transition duration-500 group-hover:scale-105 group-hover:text-white sm:text-[22px]">
          {logo.name}
        </span>
      )}
    </button>
  );
}

function MarqueeRow({
  logos,
  direction,
  onOpen,
  speedRef,
  reduced,
}: {
  logos: MarqueeLogo[];
  direction: 1 | -1;
  onOpen: (l: MarqueeLogo) => void;
  speedRef: React.MutableRefObject<number>;
  reduced: boolean;
}) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const offsetRef = useRef(0);
  const dragRef = useRef<{ x: number; moved: boolean } | null>(null);

  // Repeat enough times that one half always covers the viewport.
  const repeated = useMemo(() => {
    const out: MarqueeLogo[] = [];
    while (out.length < Math.max(8, logos.length * 2)) out.push(...logos);
    return out;
  }, [logos]);

  useEffect(() => {
    if (reduced) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(50, now - last);
      last = now;
      const track = trackRef.current;
      if (track && !dragRef.current) {
        const half = track.scrollWidth / 2;
        offsetRef.current += direction * speedRef.current * dt * 0.045;
        if (half > 0) {
          if (offsetRef.current <= -half) offsetRef.current += half;
          if (offsetRef.current > 0) offsetRef.current -= half;
        }
        track.style.transform = `translate3d(${offsetRef.current}px,0,0)`;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [direction, reduced, speedRef]);

  return (
    <div
      className="overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]"
      onPointerDown={(e) => {
        dragRef.current = { x: e.clientX, moved: false };
      }}
      onPointerMove={(e) => {
        const drag = dragRef.current;
        const track = trackRef.current;
        if (!drag || !track || e.buttons === 0) return;
        const dx = e.clientX - drag.x;
        if (Math.abs(dx) > 2) drag.moved = true;
        drag.x = e.clientX;
        const half = track.scrollWidth / 2;
        offsetRef.current += dx;
        if (half > 0) {
          if (offsetRef.current <= -half) offsetRef.current += half;
          if (offsetRef.current > 0) offsetRef.current -= half;
        }
        track.style.transform = `translate3d(${offsetRef.current}px,0,0)`;
      }}
      onPointerUp={() => {
        dragRef.current = null;
      }}
      onPointerLeave={() => {
        dragRef.current = null;
      }}
    >
      <div ref={trackRef} className="flex w-max touch-pan-y will-change-transform">
        {[0, 1].map((half) => (
          <div key={half} className="flex shrink-0 items-center" aria-hidden={half === 1}>
            {repeated.map((logo, i) => (
              <LogoItem key={`${half}-${logo.id}-${i}`} logo={logo} onOpen={onOpen} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function ClientsSection({
  onNavigateContact,
}: {
  onNavigateContact?: () => void;
}) {
  const { projects, clientProfiles, clientsHidden, itSupportPartners } = useSiteData();
  const prefersReducedMotion = useReducedMotion() ?? false;
  const speedRef = useRef(1);
  const targetSpeedRef = useRef(1);

  const logos = useMemo<MarqueeLogo[]>(() => {
    const partners: MarqueeLogo[] = itSupportPartners
      .filter((p) => p.isActive !== false)
      .map((p) => ({
        id: `partner-${p.id}`,
        name: p.shortName || p.name,
        logoSrc: p.logoSrc || undefined,
        href: p.href || undefined,
      }));
    const clients = buildClientsFromProjects(projects, clientProfiles, clientsHidden).map(
      (c) => ({
        id: c.id,
        name: c.name,
        logoSrc: c.logoUrl || undefined,
        href: c.websiteUrl || undefined,
        projectId: c.projectId,
      }),
    );
    return [...partners, ...clients];
  }, [projects, clientProfiles, clientsHidden, itSupportPartners]);

  const supportPartners = itSupportPartners.filter((p) => p.isActive !== false);
  const rowA = logos.filter((_, i) => i % 2 === 0);
  const rowB = logos.filter((_, i) => i % 2 === 1);

  // Hover/touch eases speed down; page scroll velocity boosts it briefly.
  useEffect(() => {
    if (prefersReducedMotion) return;
    let raf = 0;
    let lastY = window.scrollY;
    const tick = () => {
      const y = window.scrollY;
      const boost = Math.min(2.5, Math.abs(y - lastY) / 40);
      lastY = y;
      const target = targetSpeedRef.current + boost;
      speedRef.current += (target - speedRef.current) * 0.06;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [prefersReducedMotion]);

  const openLogo = (logo: MarqueeLogo) => {
    if (logo.projectId) {
      document
        .querySelector('#projects')
        ?.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
      window.dispatchEvent(
        new CustomEvent('tectonic:inspect-project', { detail: { projectId: logo.projectId } }),
      );
    } else if (logo.href) {
      window.open(logo.href, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <section
      id="clients"
      aria-labelledby="clients-heading"
      className="relative scroll-mt-16 border-t border-[var(--tc-border)] bg-[var(--tc-bg)] py-14 transition-colors duration-300 sm:py-20"
    >
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
        <div className="font-mono text-[11px] font-semibold tracking-[0.12em] text-[var(--tc-accent-text)] uppercase">
          02 · Our Clients &amp; Partners
        </div>
        <h2
          id="clients-heading"
          className="mt-2 text-[20px] leading-none text-[var(--tc-ink)] sm:text-[24px]"
        >
          Trusted by
          <span className="mt-2 block font-['Michroma',sans-serif] text-[clamp(28px,4.4vw,52px)] leading-[1.06] tracking-[0.04em] uppercase">
            CLIENTS
          </span>
        </h2>
      </div>

      <div className="mt-8 w-full">
        <div
          className="w-full overflow-hidden bg-black py-6 sm:py-8"
          onPointerEnter={() => {
            targetSpeedRef.current = 0.15;
          }}
          onPointerLeave={() => {
            targetSpeedRef.current = 1;
          }}
          onTouchStart={() => {
            targetSpeedRef.current = 0.15;
          }}
          onTouchEnd={() => {
            targetSpeedRef.current = 1;
          }}
        >
          <MarqueeRow
            logos={rowA}
            direction={-1}
            onOpen={openLogo}
            speedRef={speedRef}
            reduced={prefersReducedMotion}
          />
          <MarqueeRow
            logos={rowB.length ? rowB : rowA}
            direction={1}
            onOpen={openLogo}
            speedRef={speedRef}
            reduced={prefersReducedMotion}
          />

          {/* IT-support highlight — lives inside the trusted panel, no extra section */}
          {(supportPartners.length > 0 || onNavigateContact) && (
            <div className="mx-auto mt-6 flex max-w-[1200px] flex-col items-center justify-between gap-4 px-4 sm:px-6 lg:flex-row">
              {supportPartners.length > 0 && (
                <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2 rounded-full border border-white/12 bg-white/[0.06] py-2 pr-4 pl-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-md">
                  <span className="inline-flex items-center gap-2 font-mono text-[10px] font-semibold tracking-[0.14em] text-teal-300 uppercase">
                    <span className="relative flex h-2 w-2">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-teal-300 opacity-60" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-teal-300" />
                    </span>
                    <LifeBuoy className="h-3.5 w-3.5" aria-hidden="true" />
                    Official IT Support
                  </span>
                  <span aria-hidden="true" className="hidden h-4 w-px bg-white/15 sm:block" />
                  <span className="inline-flex items-center gap-2.5">
                    {supportPartners.map((partner, i) => (
                      <span key={partner.id} className="inline-flex items-center gap-2.5">
                        {i > 0 && (
                          <span aria-hidden="true" className="text-[11px] font-light text-white/35">
                            ×
                          </span>
                        )}
                        <button
                          type="button"
                          title={partner.name}
                          aria-label={`${partner.name} — IT support partner`}
                          onClick={() =>
                            partner.href &&
                            window.open(partner.href, '_blank', 'noopener,noreferrer')
                          }
                          className="group inline-flex cursor-pointer items-center gap-2"
                        >
                          {partner.logoSrc && (
                            <img
                              loading="lazy"
                              decoding="async"
                              src={partner.logoSrc}
                              alt=""
                              draggable={false}
                              className="h-6 w-auto max-w-[72px] object-contain mix-blend-screen [filter:grayscale(1)_invert(1)_brightness(1.15)] transition duration-500 group-hover:[filter:none]"
                            />
                          )}
                          {/* Wide wordmark logos already carry the name */}
                          {!(partner.logoSrc && partner.logoWidth > partner.logoHeight * 1.6) && (
                            <span className="text-[13px] font-bold tracking-tight whitespace-nowrap text-white/90 transition group-hover:text-white">
                              {partner.shortName || partner.name}
                            </span>
                          )}
                        </button>
                      </span>
                    ))}
                  </span>
                </div>
              )}

              {onNavigateContact && (
                <button
                  type="button"
                  onClick={onNavigateContact}
                  className="inline-flex min-h-[42px] shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-semibold whitespace-nowrap text-black transition duration-300 hover:bg-teal-300 active:scale-[0.97]"
                >
                  <span>Become a Client</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
