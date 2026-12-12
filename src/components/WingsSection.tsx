import { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  FileText,
  Trophy,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { type TectonicWing, type WingMarkVariant } from '../data/wingsData';
import { useSiteData } from '../context/SiteDataContext';
import { computeFloatingLogoMotion, stepWingIndex } from '../utils/wingGeometry';
import { TectonicBrandLogo } from './TectonicBrandLogo';
import { CustomButtonsBar } from './CustomButtonsBar';

/**
 * Pure borderless sculptural wing emblems rendered directly onto the canvas.
 * Supports arbitrary wing additions via `markVariant`.
 */
function WingLogoEmblem({
  variant,
  accentColor,
  sizeClass = 'h-[144px] w-[144px] sm:h-[188px] sm:w-[188px]',
  inverted = false,
}: {
  variant: WingMarkVariant;
  accentColor: string;
  sizeClass?: string;
  inverted?: boolean;
}) {
  const primaryInk = inverted ? '#F8F7F4' : 'var(--tc-ink)';
  const midInk = inverted ? '#C8C6BF' : 'var(--tc-muted)';
  const softInk = inverted ? 'rgba(248,247,244,0.34)' : 'var(--tc-border)';

  if (variant === 'robo') {
    // Robo Avengers: Sleek aerodynamic rotor-wing geometric mark
    return (
      <svg
        viewBox="0 0 220 220"
        fill="none"
        aria-hidden="true"
        className={`${sizeClass} overflow-visible drop-shadow-[0_18px_28px_rgba(0,0,0,0.14)]`}
      >
        {/* Outer sweeping rotor wing blade */}
        <path
          d="M 46 168 C 72 146, 114 96, 198 34 C 176 82, 134 128, 72 162 Z"
          fill={primaryInk}
        />
        {/* Secondary mid aero wing */}
        <path
          d="M 38 148 C 66 122, 108 82, 174 58 C 148 94, 108 128, 56 150 Z"
          fill={midInk}
        />
        {/* Inner telemetry vane */}
        <path
          d="M 34 126 C 60 104, 96 78, 142 74 C 118 98, 84 120, 44 134 Z"
          fill={softInk}
        />
        {/* Autonomous sensor node & leading filament */}
        <path
          d="M 48 166 C 88 130, 136 86, 194 37"
          stroke={accentColor}
          strokeWidth="3.4"
          strokeLinecap="round"
        />
        <circle cx="44" cy="168" r="6" fill={accentColor} />
        <circle cx="44" cy="168" r="11" stroke={accentColor} strokeWidth="1.4" opacity="0.45" />
      </svg>
    );
  }

  if (variant === 'crest') {
    return (
      <svg
        viewBox="0 0 220 220"
        fill="none"
        aria-hidden="true"
        className={`${sizeClass} overflow-visible drop-shadow-[0_18px_28px_rgba(0,0,0,0.14)]`}
      >
        <path
          d="M 110 176 C 72 136, 40 94, 24 44 C 66 64, 92 104, 110 156 C 128 104, 154 64, 196 44 C 180 94, 148 136, 110 176 Z"
          fill={primaryInk}
        />
        <path
          d="M 110 162 L 110 52"
          stroke={accentColor}
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <circle cx="110" cy="176" r="5" fill={accentColor} />
      </svg>
    );
  }

  if (variant === 'delta') {
    return (
      <svg
        viewBox="0 0 220 220"
        fill="none"
        aria-hidden="true"
        className={`${sizeClass} overflow-visible drop-shadow-[0_18px_28px_rgba(0,0,0,0.14)]`}
      >
        <path
          d="M 34 156 L 186 58 L 138 158 L 96 132 Z"
          fill={primaryInk}
        />
        <path
          d="M 34 156 L 186 58"
          stroke={accentColor}
          strokeWidth="3.4"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  // Default: CODEX — Sweeping architectural code-pinion wing emblem
  return (
    <svg
      viewBox="0 0 220 220"
      fill="none"
      aria-hidden="true"
      className={`${sizeClass} overflow-visible drop-shadow-[0_18px_28px_rgba(0,0,0,0.14)]`}
    >
      {/* Outer sweeping primary pinion */}
      <path
        d="M 174 168 C 148 146, 106 96, 22 34 C 44 82, 86 128, 148 162 Z"
        fill={primaryInk}
      />
      {/* Secondary mid pinion */}
      <path
        d="M 182 148 C 154 122, 112 82, 46 58 C 72 94, 112 128, 164 150 Z"
        fill={midInk}
      />
      {/* Inner covert lift feather */}
      <path
        d="M 186 126 C 160 104, 124 78, 78 74 C 102 98, 136 120, 176 134 Z"
        fill={softInk}
      />
      {/* Surgical leading-edge quill filament */}
      <path
        d="M 172 166 C 132 130, 84 86, 26 37"
        stroke={accentColor}
        strokeWidth="3.4"
        strokeLinecap="round"
      />
      {/* Anchor apex pivot */}
      <circle cx="176" cy="168" r="5" fill={accentColor} />
    </svg>
  );
}

interface WingsSectionProps {
  onNavigateCompany?: () => void;
  onNavigateContact?: () => void;
}

export function WingsSection({ onNavigateCompany, onNavigateContact }: WingsSectionProps) {
  const { wings: TECTONIC_WINGS } = useSiteData();
  const prefersReducedMotion = useReducedMotion();

  const [isMobile, setIsMobile] = useState(false);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [overviewOpen, setOverviewOpen] = useState(false);
  const [activeWingIndex, setActiveWingIndex] = useState(0);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toastText, setToastText] = useState<string | null>(null);

  useEffect(() => {
    const syncViewport = () => setIsMobile(window.innerWidth < 768);
    syncViewport();
    window.addEventListener('resize', syncViewport);
    return () => window.removeEventListener('resize', syncViewport);
  }, []);

  const openWingOverview = (index: number) => {
    setActiveWingIndex(index);
    setOverviewOpen(true);
  };

  const closeWingOverview = () => {
    setOverviewOpen(false);
  };

  const stepActiveWing = (delta: 1 | -1) => {
    setActiveWingIndex((prev) => stepWingIndex(prev, TECTONIC_WINGS.length, delta));
  };

  useEffect(() => {
    if (!overviewOpen) {
      document.body.style.overflow = '';
      return;
    }

    document.body.style.overflow = 'hidden';

    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeWingOverview();
      } else if (event.key === 'ArrowRight') {
        stepActiveWing(1);
      } else if (event.key === 'ArrowLeft') {
        stepActiveWing(-1);
      }
    };

    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKey);
    };
  }, [overviewOpen]);

  const activeWing: TectonicWing = TECTONIC_WINGS[activeWingIndex] || TECTONIC_WINGS[0];

  const handleCopyBrief = async () => {
    const brief = `${activeWing.name} (${activeWing.teamType}) — ${activeWing.mission} · Hall of Fame: ${activeWing.hallOfFame}`;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(brief);
      }
    } catch {
      // Clipboard may be restricted in non-HTTPS contexts
    }
    setCopiedId(activeWing.id);
    window.setTimeout(() => setCopiedId((curr) => (curr === activeWing.id ? null : curr)), 1800);
    setToastText(`${activeWing.name} overview copied`);
    window.setTimeout(() => {
      setToastText((curr) => (curr === `${activeWing.name} overview copied` ? null : curr));
    }, 2000);
  };

  return (
    <>
      <section
        id="wings"
        aria-labelledby="wings-heading"
        className="relative overflow-x-clip border-t border-[var(--tc-border)] bg-[var(--tc-band)] py-20 text-[var(--tc-ink)] transition-colors duration-300 sm:py-28 lg:py-32"
      >
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          {/* Minimal Editorial Masthead */}
          <div className="text-center">
            <p className="font-mono text-[11px] tracking-[0.12em] text-[var(--tc-muted)] uppercase">
              Sub-Agencies · {String(TECTONIC_WINGS.length).padStart(2, '0')} Official Teams
            </p>

            <h2
              id="wings-heading"
              className="mt-2 font-normal text-[20px] leading-none text-[var(--tc-ink)] sm:text-[26px]"
            >
              Our two core
              <span className="mt-2 block font-['Michroma',sans-serif] text-[clamp(28px,4.8vw,62px)] leading-[1.06] font-normal tracking-[0.045em] text-[var(--tc-ink)] uppercase [-webkit-text-stroke:0.8px_currentColor] [paint-order:stroke_fill]">
                WINGS
              </span>
            </h2>

            <p className="mx-auto mt-3 max-w-md text-[14.5px] leading-relaxed font-normal text-[var(--tc-muted)] sm:text-[15.5px]">
              Select a wing emblem to explore its mission, capabilities, and journey.
            </p>
          </div>

          {/* Pure Borderless Auto-Scaling Floating Wing Logos (Zero outer borders or cards) */}
          <div className="mx-auto mt-14 flex max-w-[960px] flex-wrap items-center justify-center gap-x-12 gap-y-14 sm:mt-20 sm:gap-x-28 sm:gap-y-16">
            {TECTONIC_WINGS.map((wing, idx) => {
              const floatParams = computeFloatingLogoMotion(idx, TECTONIC_WINGS.length);
              const isHovered = hoveredIndex === idx;

              return (
                <div key={wing.id} className="relative flex flex-col items-center">
                  <motion.button
                    type="button"
                    onClick={() => openWingOverview(idx)}
                    onPointerEnter={(e) => {
                      if (e.pointerType !== 'touch') setHoveredIndex(idx);
                    }}
                    onPointerLeave={(e) => {
                      if (e.pointerType !== 'touch') setHoveredIndex(null);
                    }}
                    onFocus={() => setHoveredIndex(idx)}
                    onBlur={() => setHoveredIndex(null)}
                    aria-label={`Open full overview for ${wing.name} — ${wing.teamType}`}
                    whileHover={prefersReducedMotion ? undefined : { scale: 1.07, y: -10 }}
                    whileTap={prefersReducedMotion ? undefined : { scale: 0.96 }}
                    transition={{ type: 'spring', stiffness: 280, damping: 22 }}
                    className="group relative flex cursor-pointer touch-manipulation flex-col items-center border-0 bg-transparent p-2 shadow-none outline-none focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-[var(--tc-accent)]"
                  >
                    <motion.div
                      animate={
                        prefersReducedMotion
                          ? undefined
                          : {
                              y: floatParams.floatY,
                              rotate: floatParams.floatRotate,
                            }
                      }
                      transition={
                        prefersReducedMotion
                          ? undefined
                          : {
                              duration: floatParams.durationSec,
                              delay: floatParams.delaySec,
                              repeat: Infinity,
                              ease: 'easeInOut',
                            }
                      }
                      className="will-change-transform"
                    >
                      <WingLogoEmblem
                        variant={wing.markVariant}
                        accentColor={wing.accentColor}
                      />
                    </motion.div>

                    {/* Soft Ambient Ground Shadow */}
                    <motion.div
                      aria-hidden="true"
                      animate={
                        prefersReducedMotion
                          ? undefined
                          : {
                              scaleX: [0.92, 1.05, 0.92],
                              opacity: [0.16, 0.09, 0.16],
                            }
                      }
                      transition={
                        prefersReducedMotion
                          ? undefined
                          : {
                              duration: floatParams.durationSec,
                              delay: floatParams.delaySec,
                              repeat: Infinity,
                              ease: 'easeInOut',
                            }
                      }
                      className="mt-2 h-2.5 w-24 rounded-full bg-black blur-[6px] sm:w-28"
                    />

                    <span className="mt-5 block font-['Michroma',sans-serif] text-[15px] tracking-[0.05em] text-[var(--tc-ink)] uppercase transition-colors group-hover:text-[var(--tc-accent)] [-webkit-text-stroke:0.4px_currentColor] [paint-order:stroke_fill] sm:text-[17px]">
                      {wing.name}
                    </span>

                    <span className="mt-1 block font-mono text-[10.5px] tracking-[0.06em] text-[var(--tc-muted)] uppercase">
                      {isHovered ? 'Open Full Overview →' : `${wing.badge} · ${wing.teamType}`}
                    </span>
                  </motion.button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Quiet Minimal Footer */}
        <footer className="mx-auto mt-20 max-w-[1200px] border-t border-[var(--tc-border)] px-4 pt-8 sm:mt-28 sm:px-6">
          <div className="flex flex-col items-start justify-between gap-4 text-xs text-[var(--tc-muted)] sm:flex-row sm:items-center">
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
                  window.history.pushState(null, '', '/');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="hover:text-[var(--tc-ink)]"
              >
                Overview
              </a>
              <a
                href="/projects"
                onClick={(e) => {
                  e.preventDefault();
                  window.history.pushState(null, '', '/projects');
                  document.querySelector('#projects')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="hover:text-[var(--tc-ink)]"
              >
                Projects
              </a>
              <a
                href="/wings"
                onClick={(e) => {
                  e.preventDefault();
                  window.history.pushState(null, '', '/wings');
                  document.querySelector('#wings')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="hover:text-[var(--tc-ink)]"
              >
                Wings
              </a>
              <a
                href="/company"
                onClick={(e) => {
                  if (onNavigateCompany) {
                    e.preventDefault();
                    onNavigateCompany();
                  }
                }}
                className="hover:text-[var(--tc-ink)]"
              >
                Company
              </a>
              <a
                href="/contact"
                onClick={(e) => {
                  if (onNavigateContact) {
                    e.preventDefault();
                    onNavigateContact();
                  }
                }}
                className="hover:text-[var(--tc-ink)]"
              >
                Contact
              </a>
              <a
                href="/internship"
                onClick={(e) => {
                  e.preventDefault();
                  window.history.pushState(null, '', '/internship');
                  window.dispatchEvent(new PopStateEvent('popstate'));
                  window.scrollTo({ top: 0, behavior: 'auto' });
                }}
                className="hover:text-[var(--tc-ink)]"
              >
                Internship
              </a>
              <a
                href="/admin"
                onClick={(e) => {
                  e.preventDefault();
                  window.history.pushState(null, '', '/admin');
                  window.dispatchEvent(new PopStateEvent('popstate'));
                  window.scrollTo({ top: 0, behavior: 'auto' });
                }}
                className="hover:text-[var(--tc-ink)]"
              >
                Portal
              </a>
              <span className="whitespace-nowrap opacity-70">© 2026</span>
            </div>
          </div>
        </footer>
      </section>

      {/* Full Visual Overview Modal / Drawer (Triggered on Clicking Any Floating Wing Logo) */}
      <AnimatePresence>
        {overviewOpen && (
          <motion.div
            key="wing-overview-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={closeWingOverview}
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-[3px] md:items-stretch md:bg-transparent md:backdrop-blur-none"
          >
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-labelledby="wing-overview-title"
              onClick={(event) => event.stopPropagation()}
              initial={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : isMobile
                    ? { y: '100%' }
                    : { opacity: 0, scale: 0.985 }
              }
              animate={
                prefersReducedMotion
                  ? { opacity: 1 }
                  : isMobile
                    ? { y: 0 }
                    : { opacity: 1, scale: 1 }
              }
              exit={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : isMobile
                    ? { y: '100%' }
                    : { opacity: 0, scale: 0.985 }
              }
              transition={
                prefersReducedMotion
                  ? { duration: 0.16 }
                  : isMobile
                    ? { type: 'spring', stiffness: 330, damping: 34 }
                    : { duration: 0.28, ease: [0.16, 1, 0.3, 1] }
              }
              style={{ backgroundColor: activeWing.sheetBg }}
              className="relative flex max-h-[94svh] w-full flex-col overflow-hidden rounded-t-3xl text-[#111111] shadow-2xl transition-[background-color] duration-300 md:h-full md:max-h-none md:rounded-none"
            >
              {/* Mobile Top App Bar */}
              <div className="flex h-[54px] shrink-0 items-center justify-between border-b border-black/10 px-4 md:hidden">
                <div className="flex min-w-0 items-center gap-2 font-mono text-[11px] font-semibold text-[#111111] tabular-nums">
                  <span>
                    {activeWing.code} / {String(TECTONIC_WINGS.length).padStart(2, '0')}
                  </span>
                  <span aria-hidden="true" className="text-black/35">
                    ·
                  </span>
                  <span className="truncate font-sans text-xs font-semibold">
                    {activeWing.name}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={closeWingOverview}
                  aria-label="Close wing overview"
                  className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#111111] text-white active:scale-95"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Desktop Top-Right Close Button */}
              <button
                type="button"
                onClick={closeWingOverview}
                aria-label="Close wing overview"
                className="fixed top-6 right-6 z-20 hidden h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-[#111111] text-white transition-transform hover:scale-105 md:inline-flex focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111]"
              >
                <X className="h-4 w-4" />
              </button>

              {/* Main Scrollable Full Wing Overview */}
              <div className="flex-1 overflow-y-auto overscroll-contain px-4 pt-4 pb-8 md:grid md:grid-cols-12 md:items-start md:gap-12 md:px-[6vw] md:pt-16 md:pb-24">
                {/* Left / Top Visual Emblem Stage + Stats + Hall of Fame */}
                <div className="md:col-span-5 md:sticky md:top-10">
                  <motion.div
                    key={activeWing.id}
                    initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                    className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-black/10 bg-[#14161B] p-6 text-white shadow-[0_22px_48px_rgba(0,0,0,0.2)] sm:p-7"
                  >
                    {/* Top Label */}
                    <div className="flex items-center justify-between font-mono text-[10.5px] tracking-[0.08em] text-white/65 uppercase">
                      <span>{activeWing.badge}</span>
                      <span>{activeWing.teamType}</span>
                    </div>

                    {/* Visual Emblem with Architectural Orbit Rings */}
                    <div className="relative my-6 flex h-[170px] items-center justify-center sm:h-[220px]">
                      <svg
                        viewBox="0 0 320 320"
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 h-full w-full opacity-25"
                      >
                        <circle cx="160" cy="160" r="120" fill="none" stroke="white" strokeDasharray="3 6" />
                        <circle cx="160" cy="160" r="78" fill="none" stroke="white" strokeWidth="0.6" />
                        <line x1="20" y1="160" x2="300" y2="160" stroke="white" strokeWidth="0.5" />
                        <line x1="160" y1="20" x2="160" y2="300" stroke="white" strokeWidth="0.5" />
                      </svg>

                      <motion.div
                        animate={prefersReducedMotion ? undefined : { y: [-5, 5, -5] }}
                        transition={{ duration: 4.4, repeat: Infinity, ease: 'easeInOut' }}
                        className="relative z-10"
                      >
                        <WingLogoEmblem
                          variant={activeWing.markVariant}
                          accentColor={activeWing.accentColor}
                          sizeClass="h-[130px] w-[130px] sm:h-[168px] sm:w-[168px]"
                          inverted
                        />
                      </motion.div>
                    </div>

                    {/* 3 Verified Wing Stats */}
                    <div className="grid grid-cols-3 gap-3 border-t border-white/12 pt-5">
                      {activeWing.stats.map((stat) => (
                        <div key={stat.label}>
                          <div className="font-mono text-xl font-semibold text-white tabular-nums sm:text-2xl">
                            {stat.value}
                          </div>
                          <div className="mt-0.5 text-[11px] text-white/65">{stat.label}</div>
                        </div>
                      ))}
                    </div>

                    {/* Hall of Fame Highlight */}
                    <div className="mt-5 flex items-start gap-3 rounded-xl border border-white/12 bg-white/[0.04] p-3.5">
                      <Trophy
                        className="mt-0.5 h-4 w-4 shrink-0"
                        style={{ color: activeWing.accentColor }}
                        aria-hidden="true"
                      />
                      <div>
                        <div className="font-mono text-[10px] tracking-[0.08em] text-white/60 uppercase">
                          Hall of Fame
                        </div>
                        <div className="mt-0.5 text-[13px] font-medium text-white">
                          {activeWing.hallOfFame}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                </div>

                {/* Right / Bottom Editorial Overview: Mission, Capabilities, Stack, Journey Timeline */}
                <div className="mt-6 md:col-span-7 md:mt-0 md:max-w-[540px]">
                  <div className="hidden font-mono text-[11px] text-[#444444] uppercase tabular-nums md:block">
                    {activeWing.badge} · {activeWing.teamType}
                  </div>

                  <h3
                    id="wing-overview-title"
                    className="font-['Michroma',sans-serif] text-[24px] leading-[1.08] font-normal tracking-[0.03em] text-[#111111] uppercase sm:text-[30px] md:mt-2 md:text-[clamp(28px,3.1vw,40px)] [-webkit-text-stroke:0.65px_currentColor] [paint-order:stroke_fill]"
                  >
                    {activeWing.name}
                  </h3>

                  {/* Our Mission */}
                  <div className="mt-4 border-t border-black/12 pt-4">
                    <div className="font-mono text-[10.5px] font-semibold tracking-[0.08em] text-[#C81B64] uppercase">
                      Our Mission
                    </div>
                    <p className="mt-2 text-[15px] leading-relaxed font-normal text-[#222222] sm:text-[16px]">
                      &ldquo;{activeWing.mission}&rdquo;
                    </p>
                  </div>

                  {/* Core Capabilities & Technology Stack */}
                  <div className="mt-6 grid gap-6 border-y border-black/12 py-5 sm:grid-cols-2">
                    <div>
                      <div className="font-mono text-[10.5px] font-semibold tracking-[0.08em] text-[#555555] uppercase">
                        Core Capabilities
                      </div>
                      <ul className="mt-2.5 space-y-2">
                        {activeWing.capabilities.map((cap, capIdx) => (
                          <li key={cap} className="flex items-baseline gap-2.5 text-[13.5px] font-medium text-[#111111]">
                            <span className="font-mono text-[10px] font-semibold text-[#C81B64] tabular-nums">
                              0{capIdx + 1}
                            </span>
                            <span>{cap}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div>
                      <div className="font-mono text-[10.5px] font-semibold tracking-[0.08em] text-[#555555] uppercase">
                        Technology Stack
                      </div>
                      <div className="mt-2.5 flex flex-wrap gap-2">
                        {activeWing.techStack.map((tech) => (
                          <span
                            key={tech}
                            className="inline-flex items-center rounded-md border border-black/15 bg-white/75 px-2.5 py-1 font-mono text-[11px] font-semibold text-[#111111]"
                          >
                            {tech}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Journey Timeline */}
                  <div className="mt-6">
                    <div className="font-mono text-[10.5px] font-semibold tracking-[0.08em] text-[#555555] uppercase">
                      Journey Timeline
                    </div>
                    <ol className="mt-3 divide-y divide-black/10 border-y border-black/10">
                      {activeWing.timeline.map((entry, tIdx) => (
                        <li
                          key={`${entry.year}-${entry.milestone}-${tIdx}`}
                          className="flex items-baseline gap-4 py-3 text-[13.5px] text-[#111111]"
                        >
                          <span className="w-12 shrink-0 font-mono text-xs font-semibold text-[#C81B64] tabular-nums">
                            {entry.year}
                          </span>
                          <span className="font-medium">{entry.milestone}</span>
                        </li>
                      ))}
                    </ol>
                  </div>

                  {/* Segment-wise Wing Resources & Files */}
                  {(activeWing.resources?.websiteUrl ||
                    activeWing.resources?.docsUrl ||
                    activeWing.resources?.fileUrl) && (
                    <div className="mt-5 flex flex-wrap items-center gap-2">
                      {activeWing.resources.websiteUrl && (
                        <a
                          href={activeWing.resources.websiteUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#111111] px-4 py-1.5 font-mono text-[11px] font-semibold text-white transition-colors hover:bg-[#F0287A]"
                        >
                          <span>Wing Portal</span>
                          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      )}
                      {activeWing.resources.docsUrl && (
                        <a
                          href={activeWing.resources.docsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-black/20 bg-white/80 px-4 py-1.5 font-mono text-[11px] font-semibold text-[#111111] transition-colors hover:bg-white"
                        >
                          <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Docs</span>
                        </a>
                      )}
                      {activeWing.resources.fileUrl && (
                        <a
                          href={activeWing.resources.fileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          download={activeWing.resources.fileName || `${activeWing.name}-brief`}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-black/20 bg-white/80 px-4 py-1.5 font-mono text-[11px] font-semibold text-[#111111] transition-colors hover:bg-white"
                        >
                          <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{activeWing.resources.fileName || 'Attached File'}</span>
                        </a>
                      )}
                    </div>
                  )}

                  {activeWing.customButtons && activeWing.customButtons.length > 0 && (
                    <div className="mt-3">
                      <CustomButtonsBar
                        buttons={activeWing.customButtons}
                        onBeforeNavigate={closeWingOverview}
                      />
                    </div>
                  )}

                  {/* Desktop Action Row */}
                  <div className="mt-6 hidden flex-wrap items-center gap-3 md:flex">
                    <button
                      type="button"
                      onClick={handleCopyBrief}
                      className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full bg-[#111111] px-6 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#F0287A] whitespace-nowrap shrink-0"
                    >
                      {copiedId === activeWing.id ? (
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>
                        {copiedId === activeWing.id ? 'Wing Overview Copied' : `Copy ${activeWing.name} Overview`}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={closeWingOverview}
                      className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-full border border-black/20 bg-white/85 px-5 py-2.5 text-xs font-semibold text-[#111111] transition-colors hover:bg-white whitespace-nowrap shrink-0"
                    >
                      Back to Wings
                    </button>
                  </div>
                </div>
              </div>

              {/* Mobile Ergonomic Bottom Action Bar */}
              <div className="flex h-[62px] shrink-0 items-center gap-2.5 border-t border-black/10 bg-white/80 px-4 backdrop-blur-md md:hidden">
                <button
                  type="button"
                  onClick={() => stepActiveWing(-1)}
                  aria-label="Previous wing"
                  className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-black/15 bg-white text-[#111111]"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>

                <button
                  type="button"
                  onClick={handleCopyBrief}
                  className="inline-flex h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#111111] px-4 text-xs font-semibold text-white whitespace-nowrap"
                >
                  {copiedId === activeWing.id ? (
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>{copiedId === activeWing.id ? 'Overview Copied' : 'Copy Overview'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => stepActiveWing(1)}
                  aria-label="Next wing"
                  className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-black/15 bg-white text-[#111111]"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </div>

              {/* Desktop Bottom Centered Wing Dock */}
              <div className="fixed bottom-5 left-1/2 z-20 hidden -translate-x-1/2 items-center gap-2.5 rounded-full bg-white/85 px-3.5 py-2 shadow-lg backdrop-blur-md md:flex">
                <button
                  type="button"
                  onClick={() => stepActiveWing(-1)}
                  aria-label="Previous wing"
                  className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-black/15 bg-white text-[#111111] transition-colors hover:bg-[#111111] hover:text-white"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>

                {TECTONIC_WINGS.map((w, idx) => {
                  const isCurrent = idx === activeWingIndex;
                  return (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => setActiveWingIndex(idx)}
                      className={`cursor-pointer rounded-full px-3.5 py-1.5 font-mono text-[11px] font-semibold transition-colors whitespace-nowrap ${
                        isCurrent
                          ? 'bg-[#111111] text-white'
                          : 'text-[#444444] hover:text-[#111111]'
                      }`}
                    >
                      {w.code} · {w.name}
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => stepActiveWing(1)}
                  aria-label="Next wing"
                  className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-black/15 bg-white text-[#111111] transition-colors hover:bg-[#111111] hover:text-white"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom Toast Confirmation */}
      <div
        role="status"
        aria-live="polite"
        className={`pointer-events-none fixed bottom-20 left-1/2 z-[60] -translate-x-1/2 rounded-full bg-[#111111] px-4 py-2 text-xs font-medium text-white shadow-xl transition-all duration-300 ${
          toastText ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'
        }`}
      >
        {toastText}
      </div>
    </>
  );
}
