import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Building2,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Layers,
  MapPin,
  X,
} from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import {
  buildClientsFromProjects,
  CLIENT_SECTOR_FILTERS,
  type ClientMarkStyle,
  type ClientSectorGroup,
  type TectonicClient,
} from '../data/clientsData';
import { useSiteData } from '../context/SiteDataContext';
import { CustomButtonsBar } from './CustomButtonsBar';

interface ClientsSectionProps {
  onNavigateContact?: () => void;
}

const ACCORDION_WORD = 'CLIENTELE';

function ClientLogoMark({
  mark,
  accent,
  sizeClass = 'h-12 w-12',
}: {
  mark: ClientMarkStyle;
  accent: string;
  sizeClass?: string;
}) {
  switch (mark) {
    case 'skyline':
      return (
        <svg viewBox="0 0 36 36" fill="none" className={sizeClass} aria-hidden="true">
          <rect x="4" y="18" width="6" height="13" rx="1.2" fill="currentColor" opacity="0.35" />
          <rect x="13" y="11" width="6" height="20" rx="1.2" fill="currentColor" opacity="0.75" />
          <rect x="22" y="6" width="8" height="25" rx="1.2" fill={accent} />
          <path d="M4 31H32" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'titan':
      return (
        <svg viewBox="0 0 36 36" fill="none" className={sizeClass} aria-hidden="true">
          <polygon
            points="18,4 31,11.5 31,24.5 18,32 5,24.5 5,11.5"
            stroke="currentColor"
            strokeWidth="1.6"
            opacity="0.45"
          />
          <path d="M11 13H25M18 13V26" stroke={accent} strokeWidth="2.6" strokeLinecap="round" />
        </svg>
      );
    case 'opensource':
      return (
        <svg viewBox="0 0 36 36" fill="none" className={sizeClass} aria-hidden="true">
          <circle cx="18" cy="18" r="12" stroke="currentColor" strokeWidth="1.6" opacity="0.4" />
          <path
            d="M14 14L10 18L14 22M22 14L26 18L22 22M19.5 12.5L16.5 23.5"
            stroke={accent}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'focusflow':
      return (
        <svg viewBox="0 0 36 36" fill="none" className={sizeClass} aria-hidden="true">
          <rect x="5" y="6" width="11" height="11" rx="2.5" stroke="currentColor" strokeWidth="1.6" opacity="0.55" />
          <rect x="20" y="19" width="11" height="11" rx="2.5" stroke="currentColor" strokeWidth="1.6" opacity="0.55" />
          <rect x="20" y="6" width="11" height="11" rx="2.5" fill={accent} />
          <path d="M16 11.5H20M25.5 17V19" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'edutech':
      return (
        <svg viewBox="0 0 36 36" fill="none" className={sizeClass} aria-hidden="true">
          <circle cx="13" cy="18" r="7.5" stroke="currentColor" strokeWidth="1.6" opacity="0.5" />
          <circle cx="23" cy="18" r="7.5" stroke={accent} strokeWidth="1.8" />
          <circle cx="18" cy="18" r="2.2" fill="currentColor" />
        </svg>
      );
    case 'freshpick':
      return (
        <svg viewBox="0 0 36 36" fill="none" className={sizeClass} aria-hidden="true">
          <path
            d="M8 24C8 14.5 15 8 27 8C27 19.5 21 27 11 27"
            stroke={accent}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M8 27L21 14"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            opacity="0.65"
          />
        </svg>
      );
    case 'talentstream':
      return (
        <svg viewBox="0 0 36 36" fill="none" className={sizeClass} aria-hidden="true">
          <circle cx="18" cy="10" r="3.5" fill={accent} />
          <circle cx="9.5" cy="24.5" r="3" stroke="currentColor" strokeWidth="1.6" opacity="0.6" />
          <circle cx="26.5" cy="24.5" r="3" stroke="currentColor" strokeWidth="1.6" opacity="0.6" />
          <path
            d="M18 13.5V19M18 19L12 22.8M18 19L24 22.8"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            opacity="0.7"
          />
        </svg>
      );
    case 'inteledoc':
      return (
        <svg viewBox="0 0 36 36" fill="none" className={sizeClass} aria-hidden="true">
          <path
            d="M9 6H21L27 12V30H9V6Z"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
            opacity="0.55"
          />
          <path d="M13 17H23M13 21.5H20" stroke={accent} strokeWidth="2" strokeLinecap="round" />
          <circle cx="22.5" cy="25" r="2" fill={accent} />
        </svg>
      );
    case 'urban':
      return (
        <svg viewBox="0 0 36 36" fill="none" className={sizeClass} aria-hidden="true">
          <rect x="6" y="7" width="24" height="16" rx="2.5" stroke="currentColor" strokeWidth="1.6" opacity="0.55" />
          <path d="M11 13H19M11 17.5H15" stroke={accent} strokeWidth="2" strokeLinecap="round" />
          <circle cx="24" cy="15" r="2.2" fill={accent} />
          <path d="M12 28H24M18 23V28" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" opacity="0.6" />
        </svg>
      );
  }
}

export function ClientsSection({ onNavigateContact }: ClientsSectionProps) {
  const { projects, partners, industries, clientProfiles, clientsHidden } = useSiteData();
  const prefersReducedMotion = useReducedMotion();

  const [activeSector, setActiveSector] = useState<ClientSectorGroup>('All');
  const [activeIndex, setActiveIndex] = useState(0);
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < 640,
  );

  // Dedicated Client Profile Sheet (separate from Project Case Study Sheet)
  const [clientSheetOpen, setClientSheetOpen] = useState(false);
  const [sheetClientIndex, setSheetClientIndex] = useState(0);
  const [copiedClientId, setCopiedClientId] = useState<string | null>(null);

  const accRef = useRef<HTMLDivElement | null>(null);
  const panelRefs = useRef<(HTMLDivElement | null)[]>([]);
  const letterRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const closeSheetBtnRef = useRef<HTMLButtonElement | null>(null);

  const clients = useMemo(
    () => buildClientsFromProjects(projects, clientProfiles, clientsHidden),
    [projects, clientProfiles, clientsHidden],
  );

  const projectImageById = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of projects) {
      if (p.artwork.src) {
        map.set(p.id, p.artwork.src);
      }
    }
    return map;
  }, [projects]);

  const filteredClients = useMemo(
    () =>
      activeSector === 'All'
        ? clients
        : clients.filter((client) => client.sectorGroup === activeSector),
    [activeSector, clients],
  );

  const sectorCounts = useMemo(() => {
    const counts: Record<ClientSectorGroup, number> = {
      All: clients.length,
      'E-commerce': 0,
      Software: 0,
      'AI & Research': 0,
      'Productivity & Tools': 0,
    };
    for (const client of clients) {
      counts[client.sectorGroup] += 1;
    }
    return counts;
  }, [clients]);

  useEffect(() => {
    setActiveIndex(0);
  }, [activeSector]);

  useEffect(() => {
    const syncViewport = () => setIsMobile(window.innerWidth < 640);
    syncViewport();
    window.addEventListener('resize', syncViewport);
    return () => window.removeEventListener('resize', syncViewport);
  }, []);

  // Effect 7: measure each panel's live width every frame so its bottom letter
  // grows wide when expanded and condenses tall when squeezed (desktop/tablet).
  useEffect(() => {
    const acc = accRef.current;
    if (!acc || isMobile) return;

    const measCanvas = document.createElement('canvas');
    const measCtx = measCanvas.getContext('2d');
    if (!measCtx) return;

    let rafId = 0;

    const fit = () => {
      const H = acc.clientHeight || 520;
      for (let i = 0; i < filteredClients.length; i++) {
        const panel = panelRefs.current[i];
        const letterEl = letterRefs.current[i];
        if (!panel || !letterEl) continue;

        const w = panel.clientWidth;
        const ch = ACCORDION_WORD[i % ACCORDION_WORD.length];
        const size = Math.min(H * 0.4, Math.max(H * 0.14, w * 0.88));

        measCtx.font = `400 ${size}px "Archivo Black", Impact, sans-serif`;
        const naturalW = measCtx.measureText(ch).width || size * 0.6;
        const sx = Math.min(1.22, (w * 0.86) / Math.max(1, naturalW));

        letterEl.style.fontSize = `${size.toFixed(1)}px`;
        letterEl.style.transform = `translateX(-50%) scaleX(${sx.toFixed(3)})`;
      }
      rafId = requestAnimationFrame(fit);
    };

    rafId = requestAnimationFrame(fit);
    return () => cancelAnimationFrame(rafId);
  }, [filteredClients, isMobile]);

  useEffect(() => {
    if (!clientSheetOpen) return;
    document.body.style.overflow = 'hidden';
    closeSheetBtnRef.current?.focus();

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setClientSheetOpen(false);
      } else if (e.key === 'ArrowRight') {
        setSheetClientIndex((prev) => (prev + 1) % clients.length);
      } else if (e.key === 'ArrowLeft') {
        setSheetClientIndex((prev) => (prev - 1 + clients.length) % clients.length);
      }
    };

    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKey);
    };
  }, [clientSheetOpen, clients.length]);

  const openClientSheet = (client: TectonicClient) => {
    const globalIdx = clients.findIndex((c) => c.id === client.id);
    setSheetClientIndex(globalIdx >= 0 ? globalIdx : 0);
    setClientSheetOpen(true);
  };

  // Finger tracking like PC hover: panel under the finger becomes active.
  const trackFinger = (clientX: number, clientY: number) => {
    const el = document.elementFromPoint(clientX, clientY);
    const panel = el?.closest<HTMLElement>('[data-client-idx]');
    if (!panel) return;
    const idx = Number(panel.dataset.clientIdx);
    if (!Number.isNaN(idx)) setActiveIndex((prev) => (prev === idx ? prev : idx));
  };

  const handlePanelActivate = (idx: number, client: TectonicClient) => {
    if (isMobile && activeIndex !== idx) {
      setActiveIndex(idx);
      return;
    }
    setActiveIndex(idx);
    openClientSheet(client);
  };

  const handleInspectProject = (projectId: string) => {
    setClientSheetOpen(false);
    const projectsEl = document.querySelector('#projects');
    if (projectsEl) {
      projectsEl.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    }
    window.dispatchEvent(new CustomEvent('tectonic:inspect-project', { detail: { projectId } }));
  };

  const handleCopyClientBrief = async (client: TectonicClient) => {
    const line = `${client.name} (${client.category}, ${client.location}) — ${client.whatWeBuilt}`;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(line);
      }
    } catch {
      // Clipboard may be restricted
    }
    setCopiedClientId(client.id);
    window.setTimeout(() => {
      setCopiedClientId((curr) => (curr === client.id ? null : curr));
    }, 1800);
  };

  const sheetClient = clients[sheetClientIndex] || clients[0];

  return (
    <>
      <section
        id="clients"
        aria-labelledby="clients-heading"
        className="relative scroll-mt-16 border-t border-[var(--tc-border)] bg-[var(--tc-bg)] py-16 transition-colors duration-300 sm:py-22 lg:py-24"
      >
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          {/* Editorial Header + Sector Filter */}
          <div className="flex flex-col gap-6 pb-8 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-xl">
              <div className="font-mono text-[11px] font-semibold tracking-[0.12em] text-[var(--tc-accent-text)] uppercase">
                02 · Our Clients &amp; Partners
              </div>
              <h2
                id="clients-heading"
                className="mt-2 font-normal text-[20px] leading-none text-[var(--tc-ink)] sm:text-[24px]"
              >
                Trusted by
                <span className="mt-2 block font-['Michroma',sans-serif] text-[clamp(28px,4.4vw,52px)] leading-[1.06] font-normal tracking-[0.04em] text-[var(--tc-ink)] uppercase [-webkit-text-stroke:0.8px_currentColor] [paint-order:stroke_fill]">
                  CLIENTS
                </span>
              </h2>
              <p className="mt-3 text-[14px] leading-relaxed text-[var(--tc-muted)] sm:text-[15px]">
                Hover any card to see the client&apos;s logo, and click to view how we worked
                together and what we built.
              </p>
            </div>

            <div className="flex flex-col items-start gap-3 lg:items-end">
              <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] tracking-[0.08em] text-[var(--tc-muted)] uppercase tabular-nums">
                <span>{String(clients.length).padStart(2, '0')} Clients</span>
                <span aria-hidden="true" className="opacity-35">
                  ·
                </span>
                <span>{String(industries.length || 8).padStart(2, '0')} Industries</span>
              </div>

              <div
                role="tablist"
                aria-label="Filter clients by industry sector"
                className="flex flex-wrap gap-1.5"
              >
                {CLIENT_SECTOR_FILTERS.map((sector) => {
                  const isSelected = activeSector === sector;
                  return (
                    <button
                      key={sector}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      onClick={() => setActiveSector(sector)}
                      className={`inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 font-mono text-[11px] font-semibold transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--tc-accent)] ${
                        isSelected
                          ? 'border-[var(--tc-ink)] bg-[var(--tc-ink)] text-[var(--tc-bg)]'
                          : 'border-[var(--tc-border)] bg-[var(--tc-card)] text-[var(--tc-muted)] hover:border-[var(--tc-ink)] hover:text-[var(--tc-ink)]'
                      }`}
                    >
                      <span>{sector}</span>
                      <span className="opacity-65 tabular-nums">{sectorCounts[sector]}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Mobile Touch-Friendly Vertical Accordion (Normal flow — zero overlap/clipping) */}
        <div className="mx-auto max-w-[1360px] px-3 sm:hidden">
          <div
            style={{ borderRadius: 'var(--tc-radius)' }}
            className="flex touch-pan-y flex-col gap-2 overflow-hidden border border-[var(--tc-border)] bg-[var(--tc-bg)] p-2 shadow-[0_16px_40px_rgba(0,0,0,0.12)]"
            aria-label="Client showcase mobile list"
            onPointerDown={(e) => trackFinger(e.clientX, e.clientY)}
            onPointerMove={(e) => {
              if (e.pointerType !== 'mouse' && e.buttons === 0) return;
              trackFinger(e.clientX, e.clientY);
            }}
          >
            {filteredClients.map((client, idx) => {
              const isActive = idx === activeIndex;
              const imgSrc = projectImageById.get(client.projectId);

              return (
                <div
                  key={client.id}
                  data-client-idx={idx}
                  style={{
                    backgroundImage: isActive && imgSrc ? `url(${imgSrc})` : undefined,
                  }}
                  className={`relative overflow-hidden rounded-xl border transition-colors ${
                    isActive
                      ? 'border-white/20 bg-[#0b1a36] bg-cover bg-center text-[#F3EEE2]'
                      : 'border-[var(--tc-border)] bg-[#0f2347] text-[#F3EEE2]'
                  }`}
                >
                  {/* Tint overlay */}
                  <div
                    aria-hidden="true"
                    style={{
                      background: isActive
                        ? 'rgba(10, 14, 24, 0.78)'
                        : `linear-gradient(90deg, ${client.accent}33 0%, rgba(15,35,71,0.92) 100%)`,
                    }}
                    className="pointer-events-none absolute inset-0"
                  />

                  <button
                    type="button"
                    aria-expanded={isActive}
                    onClick={() => setActiveIndex(idx)}
                    className="relative z-[1] flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="shrink-0 font-mono text-[11px] font-semibold text-white/70 tabular-nums">
                        {client.index}
                      </span>
                      <span className="truncate font-['Archivo_Black',Impact,sans-serif] text-sm tracking-tight text-[#F3EEE2]">
                        {client.name}
                      </span>
                    </div>
                    <span className="shrink-0 rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 font-mono text-[10px] text-white/85">
                      {client.category}
                    </span>
                  </button>

                  <div
                    className="relative z-[1] grid transition-[grid-template-rows,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                    style={{
                      gridTemplateRows: isActive ? '1fr' : '0fr',
                      opacity: isActive ? 1 : 0,
                    }}
                    aria-hidden={!isActive}
                  >
                    <div className="min-h-0 overflow-hidden">
                    <div className="border-t border-white/15 px-4 pt-4 pb-5">
                      <div className="flex items-center gap-3.5">
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-white/20 bg-white/12 text-white backdrop-blur-md">
                          {client.logoUrl ? (
                            <img loading="lazy" decoding="async"
                              src={client.logoUrl}
                              alt={`${client.name} logo`}
                              className="h-10 w-10 object-contain"
                            />
                          ) : (
                            <ClientLogoMark
                              mark={client.mark}
                              accent={client.accent}
                              sizeClass="h-9 w-9"
                            />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="font-mono text-[11px] font-medium text-white/85">
                            {client.engagementType}
                          </div>
                          <div className="mt-0.5 font-mono text-[10px] text-white/65">
                            {client.location} · {client.year}
                          </div>
                        </div>
                      </div>

                      <p className="mt-3.5 text-[13px] leading-relaxed text-[#F3EEE2]/90">
                        {client.companyOverview}
                      </p>

                      <button
                        type="button"
                        onClick={() => openClientSheet(client)}
                        className="mt-4 inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-full border border-white/25 bg-white px-4 py-2 font-mono text-[11px] font-semibold text-[#111111] transition-colors active:scale-[0.99]"
                      >
                        <span>View Client Details</span>
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Effect 7 Image Accordion Stage (Tablet & Desktop Horizontal Accordion) */}
        <div className="mx-auto hidden max-w-[1360px] px-3 sm:block sm:px-6">
          <div
            ref={accRef}
            style={{ borderRadius: 'var(--tc-radius)' }}
            className="flex h-[560px] touch-pan-y flex-row gap-[3px] overflow-hidden border border-[var(--tc-border)] bg-[var(--tc-bg)] p-[3px] shadow-[0_24px_60px_rgba(0,0,0,0.14)] lg:h-[620px]"
            aria-label="Client showcase image accordion"
            onPointerDown={(e) => trackFinger(e.clientX, e.clientY)}
            onPointerMove={(e) => {
              if (e.pointerType !== 'mouse' && e.buttons === 0) return;
              trackFinger(e.clientX, e.clientY);
            }}
          >
            {filteredClients.map((client, idx) => {
              const isActive = idx === activeIndex;
              const imgSrc = projectImageById.get(client.projectId);
              const letter = ACCORDION_WORD[idx % ACCORDION_WORD.length];

              return (
                <div
                  key={client.id}
                  data-client-idx={idx}
                  ref={(el) => {
                    panelRefs.current[idx] = el;
                  }}
                  role="button"
                  tabIndex={0}
                  aria-expanded={isActive}
                  aria-label={`Open client profile for ${client.name} (${client.category})`}
                  onPointerEnter={() => setActiveIndex(idx)}
                  onFocus={() => setActiveIndex(idx)}
                  onClick={() => handlePanelActivate(idx, client)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      openClientSheet(client);
                    } else if (e.key === 'ArrowRight') {
                      e.preventDefault();
                      const next = (idx + 1) % filteredClients.length;
                      setActiveIndex(next);
                      panelRefs.current[next]?.focus();
                    } else if (e.key === 'ArrowLeft') {
                      e.preventDefault();
                      const prev = (idx - 1 + filteredClients.length) % filteredClients.length;
                      setActiveIndex(prev);
                      panelRefs.current[prev]?.focus();
                    }
                  }}
                  style={{
                    flexGrow: isActive ? (isMobile ? 5.6 : 6.2) : 1,
                    flexShrink: 1,
                    flexBasis: '0%',
                    backgroundImage: imgSrc ? `url(${imgSrc})` : undefined,
                    transition: prefersReducedMotion
                      ? 'none'
                      : 'flex-grow 0.7s cubic-bezier(0.65, 0.05, 0.25, 1)',
                  }}
                  className="group relative min-h-[44px] min-w-0 cursor-pointer overflow-hidden bg-[#0b1a36] bg-cover bg-center text-left text-[#F3EEE2] select-none focus-visible:outline-3 focus-visible:-outline-offset-4 focus-visible:outline-white sm:min-h-0"
                >
                  {/* Duotone multiply tint on squeezed panels; soft dark backdrop when expanded for logo contrast */}
                  <div
                    aria-hidden="true"
                    style={{
                      background: isActive
                        ? 'rgba(10, 14, 24, 0.68)'
                        : `linear-gradient(180deg, ${client.accent} 0%, #0f2347 100%)`,
                      opacity: isActive ? 1 : 0.88,
                      transition: prefersReducedMotion ? 'none' : 'opacity 0.6s ease, background 0.6s ease',
                    }}
                    className={`pointer-events-none absolute inset-0 ${isActive ? '' : 'mix-blend-multiply'}`}
                  />

                  {/* Top & bottom contrast vignette */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(6,16,40,0.52)_0%,transparent_34%,transparent_54%,rgba(6,16,40,0.75)_100%)]"
                  />

                  {/* Horizontal label on squeezed mobile strips */}
                  <div
                    aria-hidden="true"
                    style={{
                      opacity: isActive ? 0 : 0.94,
                      transition: prefersReducedMotion ? 'none' : 'opacity 0.25s ease',
                    }}
                    className="pointer-events-none absolute inset-x-4 top-1/2 z-[2] flex -translate-y-1/2 items-center justify-between gap-3 sm:hidden"
                  >
                    <span className="truncate font-mono text-[11px] font-semibold tracking-[0.06em] text-[#F3EEE2]">
                      {client.index} · {client.name}
                    </span>
                    <span className="shrink-0 font-mono text-[10px] text-[#F3EEE2]/75">
                      {client.category}
                    </span>
                  </div>

                  {/* Vertical rotated label on squeezed tablet/desktop strips */}
                  <span
                    aria-hidden="true"
                    style={{
                      writingMode: 'vertical-rl',
                      transform: 'translateX(-50%) rotate(180deg)',
                      opacity: isActive ? 0 : 0.92,
                      transition: prefersReducedMotion ? 'none' : 'opacity 0.35s ease',
                    }}
                    className="pointer-events-none absolute top-4 left-1/2 z-[2] hidden font-mono text-[13px] font-medium tracking-[0.06em] text-[#F3EEE2] whitespace-nowrap sm:block"
                  >
                    {client.index} · {client.name}
                  </span>

                  {/* Expanded Client Logo Showcase (Big Logo + Company Identity) */}
                  <div
                    style={{
                      opacity: isActive ? 1 : 0,
                      transform: isActive ? 'scale(1)' : 'scale(0.92)',
                      transition: prefersReducedMotion
                        ? 'none'
                        : isActive
                          ? 'opacity 0.4s ease 0.2s, transform 0.55s cubic-bezier(0.22,1,0.36,1) 0.2s'
                          : 'opacity 0.2s ease, transform 0.35s ease',
                    }}
                    className="pointer-events-none absolute inset-x-5 top-6 z-[2] flex flex-col items-start sm:inset-x-8 sm:top-8"
                  >
                    <div className="flex items-center gap-2 font-mono text-[10.5px] font-semibold tracking-[0.1em] text-white/75 uppercase">
                      <span>{client.index}</span>
                      <span>·</span>
                      <span>{client.category}</span>
                      <span>·</span>
                      <span>{client.location}</span>
                    </div>

                    {/* Big Client Logo Emblem */}
                    <div className="mt-4 flex items-center gap-4 sm:gap-5">
                      <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border border-white/20 bg-white/12 text-white shadow-[0_18px_40px_rgba(0,0,0,0.35)] backdrop-blur-md sm:h-24 sm:w-24">
                        {client.logoUrl ? (
                          <img loading="lazy" decoding="async"
                            src={client.logoUrl}
                            alt={`${client.name} logo`}
                            className="h-14 w-14 object-contain"
                          />
                        ) : (
                          <ClientLogoMark
                            mark={client.mark}
                            accent={client.accent}
                            sizeClass="h-12 w-12 sm:h-14 sm:w-14"
                          />
                        )}
                      </div>

                      <div className="min-w-0">
                        <h3 className="font-['Archivo_Black',Impact,sans-serif] text-[clamp(22px,2.4vw,36px)] leading-[1.02] font-normal tracking-[-0.01em] text-[#F3EEE2]">
                          {client.name}
                        </h3>
                        <div className="mt-1.5 font-mono text-[11px] font-medium text-white/85 sm:text-xs">
                          {client.engagementType}
                        </div>
                      </div>
                    </div>

                    <p className="mt-4 line-clamp-3 max-w-[440px] text-[12.5px] leading-relaxed text-[#F3EEE2]/85 sm:text-[13.5px]">
                      {client.companyOverview}
                    </p>

                    <span className="pointer-events-auto mt-4 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/50 px-4 py-1.5 font-mono text-[10.5px] font-semibold text-white backdrop-blur-sm transition-colors group-hover:border-white group-hover:bg-white group-hover:text-[#111111]">
                      <span>View Client Details</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </div>

                  {/* Giant bottom letter that scales live with its panel (tablet/desktop) */}
                  <span
                    ref={(el) => {
                      letterRefs.current[idx] = el;
                    }}
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-[-0.06em] left-1/2 z-[2] hidden origin-bottom font-['Archivo_Black',Impact,sans-serif] leading-[0.8] font-normal text-[#F3EEE2] whitespace-nowrap sm:block"
                  >
                    {letter}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Cloud & Infrastructure Ecosystem + Industries Strip (DB-driven) */}
        <div className="mx-auto mt-8 max-w-[1200px] space-y-4 px-4 sm:px-6">
          <div
            style={{ borderRadius: 'var(--tc-radius)' }}
            className="flex flex-col gap-5 border border-[var(--tc-border)] bg-[var(--tc-surface)] p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between"
          >
            <div>
              <div className="font-mono text-[10px] font-semibold tracking-[0.12em] text-[var(--tc-muted)] uppercase">
                Cloud &amp; Infrastructure Partners
              </div>
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                {partners.map((partner) => (
                  <div
                    key={partner.id}
                    title={partner.description}
                    className="inline-flex items-center gap-2 rounded-full border border-[var(--tc-border)] bg-[var(--tc-card)] px-3 py-1.5 text-xs font-semibold text-[var(--tc-ink)]"
                  >
                    <span>{partner.name}</span>
                    <span className="font-mono text-[10px] font-normal text-[var(--tc-muted)]">
                      {partner.category}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {onNavigateContact && (
              <button
                type="button"
                onClick={onNavigateContact}
                className="inline-flex min-h-[42px] shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full bg-[var(--tc-ink)] px-5 py-2.5 text-xs font-semibold text-[var(--tc-bg)] transition-colors hover:bg-[var(--tc-accent)] hover:text-white whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--tc-accent)]"
              >
                <span>Become a Client</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          {industries.length > 0 && (
            <div
              style={{ borderRadius: 'var(--tc-radius)' }}
              className="border border-[var(--tc-border)] bg-[var(--tc-surface)] px-5 py-4 sm:px-6"
            >
              <div className="font-mono text-[10px] font-semibold tracking-[0.12em] text-[var(--tc-muted)] uppercase">
                Industries Served ({industries.length})
              </div>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {industries.map((ind) => (
                  <span
                    key={ind.id}
                    title={ind.description}
                    className="rounded-lg border border-[var(--tc-border)] bg-[var(--tc-card)] px-2.5 py-1 font-mono text-[11px] font-medium text-[var(--tc-ink)]"
                  >
                    {ind.name}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Dedicated Client Profile & Engagement Sheet (Phone-Optimized 3-Zone Flex Layout) */}
      {sheetClient && (
        <aside
          role="dialog"
          aria-modal="true"
          aria-hidden={!clientSheetOpen}
          inert={!clientSheetOpen}
          aria-label={`${sheetClient.name} client profile`}
          className={`fixed inset-0 z-50 flex flex-col bg-[#F3EEE2] text-[#111111] transition-[opacity,visibility] duration-300 ${
            clientSheetOpen
              ? 'visible pointer-events-auto opacity-100'
              : 'invisible pointer-events-none opacity-0'
          }`}
        >
          {/* Top Bar (Never overlaps scrolling content) */}
          <div className="flex shrink-0 items-center justify-between border-b border-black/10 bg-[#F3EEE2]/95 px-4 py-3 backdrop-blur-md sm:px-6">
            <span className="font-mono text-[11px] font-semibold tracking-[0.08em] text-[#555555] uppercase">
              Client Profile · {sheetClient.index} / {String(clients.length).padStart(2, '0')}
            </span>
            <button
              ref={closeSheetBtnRef}
              type="button"
              onClick={() => setClientSheetOpen(false)}
              aria-label="Close client profile sheet"
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-[#111111] text-white shadow-sm transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-6 sm:px-6 md:flex md:items-center md:justify-center md:px-[6vw] md:py-10">
            <div className="mx-auto grid w-full max-w-[960px] grid-cols-1 items-start gap-6 md:grid-cols-2 md:items-center md:gap-12">
              {/* Left Column: Client Logo & Identity Plate */}
              <div className="mx-auto flex w-full max-w-[380px] min-w-0 flex-col justify-between overflow-hidden rounded-2xl border border-black/10 bg-[#14161B] p-5 text-white shadow-[0_24px_50px_rgba(0,0,0,0.22)] sm:p-7 md:justify-self-end">
                <div className="flex items-center justify-between font-mono text-[10.5px] tracking-[0.1em] text-white/60 uppercase">
                  <span>
                    {sheetClient.index} / {String(clients.length).padStart(2, '0')}
                  </span>
                  <span>{sheetClient.year}</span>
                </div>

                <div className="my-5 flex flex-col items-center text-center sm:my-8">
                  <div
                    className="flex h-20 w-20 items-center justify-center rounded-2xl border border-white/15 bg-white/[0.06] shadow-inner sm:h-28 sm:w-28 sm:rounded-3xl"
                    style={{ boxShadow: `0 0 60px ${sheetClient.accent}33` }}
                  >
                    {sheetClient.logoUrl ? (
                      <img loading="lazy" decoding="async"
                        src={sheetClient.logoUrl}
                        alt={`${sheetClient.name} logo`}
                        className="h-14 w-14 object-contain sm:h-20 sm:w-20"
                      />
                    ) : (
                      <ClientLogoMark
                        mark={sheetClient.mark}
                        accent={sheetClient.accent}
                        sizeClass="h-12 w-12 sm:h-16 sm:w-16"
                      />
                    )}
                  </div>

                  <h3 className="mt-4 break-words font-['Archivo_Black',Impact,sans-serif] text-xl tracking-tight text-white sm:mt-6 sm:text-2xl">
                    {sheetClient.name}
                  </h3>
                  <div className="mt-1 font-mono text-[11px] text-white/70 sm:text-xs">
                    {sheetClient.engagementType}
                  </div>
                </div>

                <div className="space-y-2 border-t border-white/12 pt-3.5 font-mono text-[11px] text-white/75">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex shrink-0 items-center gap-1.5 text-white/50">
                      <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Sector
                    </span>
                    <span className="truncate text-right">{sheetClient.category}</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex shrink-0 items-center gap-1.5 text-white/50">
                      <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                      Location
                    </span>
                    <span className="truncate text-right">{sheetClient.location}</span>
                  </div>
                </div>
              </div>

              {/* Right Column: Focused Company Overview & Work Built Together */}
              <div className="mx-auto w-full max-w-[460px] min-w-0 text-left md:mx-0">
                <div className="font-mono text-[11px] font-semibold tracking-[0.08em] text-[#555555] uppercase">
                  Client Profile · {sheetClient.category}
                </div>

                <h3 className="mt-2 break-words font-['Archivo_Black',Impact,sans-serif] text-[clamp(24px,3.2vw,42px)] leading-[1.06] font-normal tracking-[-0.02em] text-[#111111]">
                  {sheetClient.name}
                </h3>

                <div className="mt-5 space-y-5">
                  <div>
                    <div className="font-mono text-[10px] font-semibold tracking-[0.1em] text-[#555555] uppercase">
                      What {sheetClient.name} Does
                    </div>
                    <p className="mt-1.5 text-[14px] leading-relaxed text-[#222222] sm:text-[14.5px]">
                      {sheetClient.companyOverview}
                    </p>
                  </div>

                  <div>
                    <div className="font-mono text-[10px] font-semibold tracking-[0.1em] text-[#555555] uppercase">
                      What We Built Together
                    </div>
                    <p className="mt-1.5 text-[14px] leading-relaxed text-[#222222] sm:text-[14.5px]">
                      {sheetClient.whatWeBuilt}
                    </p>
                  </div>
                </div>

                {/* Direct Live Work Link -> Opens Project Card */}
                <div className="mt-7 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
                  <button
                    type="button"
                    onClick={() => handleInspectProject(sheetClient.projectId)}
                    className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#111111] px-6 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#F0287A] sm:w-auto"
                  >
                    <span className="truncate">View Live Work ({sheetClient.projectTitle})</span>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleCopyClientBrief(sheetClient)}
                    className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-full border border-black/15 bg-white/75 px-4 py-2 text-xs font-semibold text-[#111111] transition-colors hover:bg-white sm:w-auto"
                  >
                    {copiedClientId === sheetClient.id ? (
                      <Check className="h-3.5 w-3.5 text-[#0F766E]" aria-hidden="true" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>{copiedClientId === sheetClient.id ? 'Copied' : 'Copy Brief'}</span>
                  </button>
                </div>

                {sheetClient.customButtons && sheetClient.customButtons.length > 0 && (
                  <div className="mt-3">
                    <CustomButtonsBar
                      buttons={sheetClient.customButtons}
                      onBeforeNavigate={() => setClientSheetOpen(false)}
                    />
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Bottom Pinned Client Stepper (Never overlaps content above) */}
          <div className="flex shrink-0 items-center justify-center border-t border-black/10 bg-[#F3EEE2]/95 px-4 py-3 backdrop-blur-md">
            <div className="flex max-w-full items-center gap-1.5 rounded-full border border-black/10 bg-white px-2.5 py-1.5 shadow-sm sm:gap-2 sm:px-3">
              <button
                type="button"
                onClick={() =>
                  setSheetClientIndex((prev) => (prev - 1 + clients.length) % clients.length)
                }
                aria-label="Previous client"
                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-black/15 bg-white text-[#111111] transition-colors hover:bg-[#111111] hover:text-white"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="truncate px-1.5 font-mono text-[10.5px] font-semibold text-[#111111] tabular-nums sm:px-2 sm:text-[11px]">
                {sheetClient.index} / {String(clients.length).padStart(2, '0')} · {sheetClient.name}
              </span>
              <button
                type="button"
                onClick={() => setSheetClientIndex((prev) => (prev + 1) % clients.length)}
                aria-label="Next client"
                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-black/15 bg-white text-[#111111] transition-colors hover:bg-[#111111] hover:text-white"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </aside>
      )}
    </>
  );
}
