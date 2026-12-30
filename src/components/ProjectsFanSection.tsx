import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Globe,
  LayoutDashboard,
  Monitor,
  Play,
  RefreshCw,
  Smartphone,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useSiteData } from '../context/SiteDataContext';
import {
  computeFanCardGeometry,
  computeSpiralCardPose,
  DECK_BATCH_SIZE,
  FAN_SPREAD,
  getBatchForProjectIndex,
  getBatchSlice,
  stepBatchIndex,
  stepDeckIndex,
} from '../utils/fanDeck';
import { ProjectCardArtwork } from './ProjectCardArtwork';

type SheetView = 'mobile' | 'pc' | 'live' | 'preview-normal' | 'preview-admin';

function padTwo(value: number): string {
  return String(value).padStart(2, '0');
}

export function ProjectsFanSection({
  onOpenAllProjects,
}: {
  onOpenAllProjects?: () => void;
} = {}) {
  const { projects: TECTONIC_PROJECTS } = useSiteData();
  const sectionRef = useRef<HTMLElement | null>(null);
  const swipeOriginRef = useRef<{ x: number; y: number; at: number } | null>(null);
  const sheetSwipeRef = useRef<{ x: number; y: number } | null>(null);
  // Tap vs drag bookkeeping. A tap/click on a card OPENS it (one tap,
  // phone and PC alike); only a real drag across the deck or a page
  // scroll suppresses the release click. Distance-based, never
  // slot-change-based: mobile card centres sit 26px apart, so natural
  // finger drift during a tap crossed a slot boundary and the old
  // slot-change guard silently ate the click (card enlarged, never opened).
  const pointerDownRef = useRef<{ x: number; y: number; at: number } | null>(null);
  const dragMovedRef = useRef(false);
  const prefersReducedMotion = useReducedMotion();

  const [revealed, setRevealed] = useState(false);
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < 640,
  );
  const [staggerActive, setStaggerActive] = useState(true);

  // 5-card batch pagination + spiral transition direction
  const [batchIndex, setBatchIndex] = useState(0);
  const [spiralDir, setSpiralDir] = useState<1 | -1>(1);
  const [hoveredSlot, setHoveredSlot] = useState<number | null>(null);

  // Project Detail Sheet state
  const [sheetOpen, setSheetOpen] = useState(false);
  const [activeProjectIndex, setActiveProjectIndex] = useState(0);
  const [sheetView, setSheetView] = useState<SheetView>('mobile');

  useEffect(() => {
    // 640 = Tailwind sm: breakpoint where card size changes; geometry,
    // pointer math and CSS must agree or phone/tablet slots misalign.
    const syncViewport = () => setIsMobile(window.innerWidth < 640);
    syncViewport();
    window.addEventListener('resize', syncViewport);
    return () => window.removeEventListener('resize', syncViewport);
  }, []);

  // Preload photo card assets so spiral batch transitions render without decode stutter
  useEffect(() => {
    for (const p of TECTONIC_PROJECTS) {
      if (p.artwork.kind === 'photo' && p.artwork.src) {
        const img = new Image();
        img.src = p.artwork.src;
      }
    }
  }, [TECTONIC_PROJECTS]);

  useEffect(() => {
    if (!sheetOpen) return;
    const y = window.scrollY;
    const b = document.body.style;
    const prev = { position: b.position, top: b.top, left: b.left, right: b.right, overflow: b.overflow };
    b.position = 'fixed'; b.top = `-${y}px`; b.left = '0'; b.right = '0'; b.overflow = 'hidden';
    return () => {
      Object.assign(b, prev);
      window.scrollTo(0, y);
    };
  }, [sheetOpen]);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setRevealed(true);
        }
      },
      { threshold: 0.14 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Only stagger card springs briefly during reveal or batch swap, never during hover/pick
  useEffect(() => {
    setStaggerActive(true);
    const timer = window.setTimeout(() => setStaggerActive(false), 700);
    return () => window.clearTimeout(timer);
  }, [batchIndex, revealed]);

  const currentBatch = useMemo(
    () => getBatchSlice(TECTONIC_PROJECTS, batchIndex, DECK_BATCH_SIZE),
    [TECTONIC_PROJECTS, batchIndex],
  );

  const sheetBatch = useMemo(() => {
    const activeBatchIdx = getBatchForProjectIndex(activeProjectIndex, DECK_BATCH_SIZE);
    return getBatchSlice(TECTONIC_PROJECTS, activeBatchIdx, DECK_BATCH_SIZE);
  }, [TECTONIC_PROJECTS, activeProjectIndex]);

  const handleStepBatch = (delta: 1 | -1) => {
    setHoveredSlot(null);
    setSpiralDir(delta);
    setBatchIndex((prev) => stepBatchIndex(prev, currentBatch.totalBatches, delta));
  };

  const handleSelectBatch = (targetBatch: number) => {
    if (targetBatch === batchIndex) return;
    setHoveredSlot(null);
    setSpiralDir(targetBatch > batchIndex ? 1 : -1);
    setBatchIndex(targetBatch);
  };

  // Sheet opens on pointerup; the click that follows lands on the
  // freshly-mounted backdrop and would instantly close it (phone tap
  // bug). Backdrop clicks within 450ms of opening are that echo.
  const sheetOpenedAtRef = useRef(0);
  const openProjectSheet = (globalIndex: number) => {
    sheetOpenedAtRef.current = Date.now();
    setActiveProjectIndex(globalIndex);
    setSheetView('mobile');
    setSheetOpen(true);
  };
  const handleBackdropClick = () => {
    if (Date.now() - sheetOpenedAtRef.current < 450) return;
    closeProjectSheet();
  };

  const closeProjectSheet = () => {
    const targetBatch = getBatchForProjectIndex(activeProjectIndex, DECK_BATCH_SIZE);
    if (targetBatch !== batchIndex) {
      setSpiralDir(targetBatch > batchIndex ? 1 : -1);
      setBatchIndex(targetBatch);
    }
    setSheetOpen(false);
  };

  const stepActiveProject = (delta: 1 | -1) => {
    setActiveProjectIndex((prev) => stepDeckIndex(prev, TECTONIC_PROJECTS.length, delta));
  };

  useEffect(() => {
    const handleInspectProject = (event: Event) => {
      const customEvent = event as CustomEvent<{ projectId?: string }>;
      const targetId = customEvent.detail?.projectId;
      if (!targetId) return;
      const idx = TECTONIC_PROJECTS.findIndex((p) => p.id === targetId);
      if (idx === -1) return;
      const targetBatch = getBatchForProjectIndex(idx, DECK_BATCH_SIZE);
      sheetOpenedAtRef.current = Date.now();
      setBatchIndex(targetBatch);
      setActiveProjectIndex(idx);
      setSheetView('mobile');
        setSheetOpen(true);
    };

    window.addEventListener('tectonic:inspect-project', handleInspectProject);
    return () => window.removeEventListener('tectonic:inspect-project', handleInspectProject);
  }, [TECTONIC_PROJECTS]);

  useEffect(() => {
    if (!sheetOpen) return;
    // Sheet lives inside the projects section: never lock body scroll
    // (that reset the page to the main interface/top on phones).

    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeProjectSheet();
      } else if (event.key === 'ArrowRight') {
        stepActiveProject(1);
      } else if (event.key === 'ArrowLeft') {
        stepActiveProject(-1);
      }
    };

    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [sheetOpen, activeProjectIndex, batchIndex]);


  const defaultSlot = Math.min(2, Math.max(0, currentBatch.items.length - 1));
  const previewEntry =
    hoveredSlot !== null && currentBatch.items[hoveredSlot]
      ? currentBatch.items[hoveredSlot]
      : currentBatch.items[defaultSlot] || currentBatch.items[0];
  const displayProject = previewEntry.item;
  const sheetProject = TECTONIC_PROJECTS[activeProjectIndex];

  // ONE pointer path for mouse + touch + pen. The only inherent
  // difference: mouse hovers without pressing, touch must be down.
  // Everything else (slot math, pick, spring) is identical code.
  const slotFromClientX = (clientX: number, deck: HTMLElement) => {
    // Nearest REAL card centre (cards move/scale when picked, so fixed
    // spread math drifted: finger on card 4 selected card 5).
    let best = 0; let bestDist = Infinity;
    deck.querySelectorAll<HTMLElement>('[data-fan-slot]').forEach((el) => {
      const r = el.getBoundingClientRect();
      const d = Math.abs(clientX - (r.left + r.width / 2));
      if (d < bestDist) { bestDist = d; best = Number(el.dataset.fanSlot || 0); }
    });
    return best;
  };
  const pickSlot = (slot: number) => {
    setHoveredSlot((prev) => (prev === slot ? prev : slot));
  };

  return (
    <>
      <section
        ref={sectionRef}
        id="projects"
        aria-labelledby="projects-heading"
        className="relative overflow-x-clip bg-[var(--tc-bg)] py-16 text-center transition-colors duration-300 sm:py-24 lg:py-28"
      >
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <p className="font-mono text-[11px] tracking-[0.12em] text-[var(--tc-muted)] uppercase">
            Our Featured Work · {padTwo(currentBatch.startIndex + 1)}–
            {padTwo(currentBatch.endIndex + 1)} of {padTwo(TECTONIC_PROJECTS.length)}
          </p>

          <h2
            id="projects-heading"
            className="mt-2 font-normal text-[20px] leading-none text-[var(--tc-ink)] sm:text-[26px]"
          >
            Built for Impact
            <span className="mt-2 block font-['Michroma',sans-serif] text-[clamp(28px,4.6vw,60px)] leading-[1.06] font-normal tracking-[0.045em] text-[var(--tc-ink)] uppercase [-webkit-text-stroke:0.8px_currentColor] [paint-order:stroke_fill]">
              PROJECTS
            </span>
          </h2>

          {/* GPU-Accelerated 5-Card Spiral & Fanned Deck Stage */}
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) setHoveredSlot(null);
            }}
            onPointerDown={(e) => {
              dragMovedRef.current = false;
              pointerDownRef.current = { x: e.clientX, y: e.clientY, at: Date.now() };
              // Capture: finger sliding off the card/deck keeps tracking.
              // Without this, phone drags died at card edges and the
              // browser scroll takeover (pointercancel) froze the pick.
              e.currentTarget.setPointerCapture?.(e.pointerId);
              pickSlot(slotFromClientX(e.clientX, e.currentTarget));
            }}
            onPointerMove={(e) => {
              // Same tracking for every pointer. Mouse: hover (buttons 0).
              // Touch/pen: only while pressed (buttons > 0).
              if (e.pointerType !== 'mouse' && e.buttons === 0) return;
              const rect = e.currentTarget.getBoundingClientRect();
              const relY = e.clientY - rect.top;
              if (relY < -40 || relY > rect.height + 40) return;
              const down = pointerDownRef.current;
              if (down && e.buttons > 0 && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 32) {
                // Real drag (across cards or scrolling): release must not open.
                dragMovedRef.current = true;
              }
              pickSlot(slotFromClientX(e.clientX, e.currentTarget));
            }}
            onPointerUp={(e) => {
              e.currentTarget.releasePointerCapture?.(e.pointerId);
              // Open on pointerup at deck level, NOT button onClick:
              // setPointerCapture on the deck retargets the click to the
              // deck container, so on PC the card button never received
              // it (card enlarged on hover, click did nothing). Same
              // path for mouse/touch/pen: a tap (<=32px travel) on a
              // card opens it; a drag/scroll release does not.
              const down = pointerDownRef.current;
              pointerDownRef.current = null;
              const travelled = down ? Math.hypot(e.clientX - down.x, e.clientY - down.y) : Infinity;
              const wasDrag = dragMovedRef.current;
              dragMovedRef.current = false;
              if (!down || wasDrag || travelled > 32) return;
              const hit = document
                .elementFromPoint(e.clientX, e.clientY)
                ?.closest<HTMLElement>('[data-fan-slot]');
              if (!hit) return;
              const entry = currentBatch.items[Number(hit.dataset.fanSlot || -1)];
              if (entry) openProjectSheet(entry.globalIndex);
            }}
            onPointerCancel={() => {
              // Browser took the gesture for page scroll: end cleanly
              // instead of leaving a stuck pick state.
              dragMovedRef.current = false;
              pointerDownRef.current = null;
            }}
            onPointerLeave={(e) => {
              if (e.pointerType === 'mouse') setHoveredSlot(null);
            }}
            onTouchStart={(e) => {
              const t = e.touches[0];
              swipeOriginRef.current = { x: t.clientX, y: t.clientY, at: Date.now() };
            }}
            onTouchEnd={(e) => {
              const origin = swipeOriginRef.current;
              swipeOriginRef.current = null;
              if (!origin) return;
              const t = e.changedTouches[0];
              const dx = t.clientX - origin.x;
              const dy = t.clientY - origin.y;
              // Only a fast flick swaps batch; a slow finger drag across
              // the cards is pick-tracking and must not flip the deck.
              if (
                Date.now() - origin.at < 300 &&
                Math.abs(dx) > 80 &&
                Math.abs(dx) > Math.abs(dy) * 1.35
              ) {
                handleStepBatch(dx < 0 ? 1 : -1);
              }
            }}
            className="relative mx-auto mt-8 h-[296px] max-w-[1040px] touch-pan-y select-none sm:mt-12 sm:h-[410px]"
          >
            {/* Subtle Desktop Accent Stickers (hidden on narrow phones to keep stage clean) */}
            <motion.div
              aria-hidden="true"
              animate={prefersReducedMotion ? undefined : { y: [0, -5, 0] }}
              transition={{ duration: 4.4, repeat: Infinity, ease: 'easeInOut' }}
              className="pointer-events-none absolute top-[48px] left-[4%] z-20 hidden rounded-full bg-[#3A9AD9] px-3.5 py-2 text-[11px] font-semibold text-white shadow-[0_8px_18px_rgba(0,0,0,0.14)] -rotate-8 md:block"
            >
              5 per spiral · {TECTONIC_PROJECTS.length} systems
              <span className="absolute -bottom-1.5 left-[18px] h-0 w-0 border-x-[6px] border-t-[6px] border-x-transparent border-t-[#3A9AD9]" />
            </motion.div>

            <motion.div
              aria-hidden="true"
              animate={prefersReducedMotion ? undefined : { y: [0, 5, 0] }}
              transition={{ duration: 4.8, repeat: Infinity, ease: 'easeInOut', delay: 0.4 }}
              className="pointer-events-none absolute top-[26px] right-[5%] z-20 hidden rounded-full bg-[#F08A2A] px-3.5 py-2 text-[11px] font-semibold text-white shadow-[0_8px_18px_rgba(0,0,0,0.14)] rotate-8 md:block"
            >
              Batch {padTwo(currentBatch.batchIndex + 1)} / {padTwo(currentBatch.totalBatches)}
              <span className="absolute -bottom-1.5 left-[18px] h-0 w-0 border-x-[6px] border-t-[6px] border-x-transparent border-t-[#F08A2A]" />
            </motion.div>

            {/* 5 Active Cards with Silky Pick/Peek & Spiral Vortex */}
            <AnimatePresence initial={false} custom={spiralDir}>
              {currentBatch.items.map(({ item: project, globalIndex, slotIndex }) => {
                const geom = computeFanCardGeometry(
                  slotIndex,
                  currentBatch.items.length,
                  hoveredSlot,
                  revealed,
                  isMobile,
                );
                const isCardHovered = hoveredSlot === slotIndex;
                const isDimmed = hoveredSlot !== null && !isCardHovered;

                const enterPose = prefersReducedMotion
                  ? { x: geom.offsetX, y: geom.offsetY, rotate: 0, scale: 0.96, opacity: 0 }
                  : computeSpiralCardPose(
                      slotIndex,
                      currentBatch.items.length,
                      spiralDir,
                      'enter',
                      isMobile,
                    );

                const exitPose = prefersReducedMotion
                  ? { x: geom.offsetX, y: geom.offsetY, rotate: 0, scale: 0.96, opacity: 0 }
                  : computeSpiralCardPose(
                      slotIndex,
                      currentBatch.items.length,
                      spiralDir,
                      'exit',
                      isMobile,
                    );

                return (
                  <motion.button
                    key={project.id}
                    data-fan-slot={slotIndex}
                    type="button"
                    initial={{
                      x: enterPose.x,
                      y: enterPose.y,
                      rotate: enterPose.rotate,
                      scale: enterPose.scale,
                      opacity: 0,
                    }}
                    animate={{
                      x: geom.offsetX,
                      y: geom.offsetY + geom.liftY,
                      rotate: geom.angleDeg,
                      scale: geom.scale,
                      opacity: isDimmed ? 0.88 : 1,
                    }}
                    exit={{
                      x: exitPose.x,
                      y: exitPose.y,
                      rotate: exitPose.rotate,
                      scale: exitPose.scale,
                      opacity: 0,
                      transition: {
                        duration: prefersReducedMotion ? 0.16 : 0.36,
                        delay: prefersReducedMotion ? 0 : slotIndex * 0.02,
                        ease: [0.22, 1, 0.36, 1],
                      },
                    }}
                    transition={
                      prefersReducedMotion
                        ? { duration: 0.16 }
                        : {
                            // Premium smooth spring: soft settle, no snap
                            type: 'spring',
                            stiffness: 240,
                            damping: 26,
                            mass: 0.9,
                            delay: staggerActive ? slotIndex * 0.05 : 0,
                          }
                    }
                    onClick={(e) => {
                      // Pointer taps/clicks open via deck onPointerUp
                      // (capture retargets click away from this button
                      // on PC). Only keyboard activation (detail 0)
                      // lands here.
                      if (e.detail === 0) openProjectSheet(globalIndex);
                    }}
                    onFocus={() => setHoveredSlot(slotIndex)}
                    onBlur={() => setHoveredSlot(null)}
                    aria-label={
                      isCardHovered
                        ? `Open ${project.client} — ${project.title}`
                        : `Pick ${project.client} — ${project.title}`
                    }
                    aria-pressed={isCardHovered}
                    style={{
                      transformOrigin: '50% 155%',
                      zIndex: geom.zIndex,
                      borderRadius: 'var(--tc-radius)',
                      borderColor: isCardHovered ? 'var(--tc-accent)' : undefined,
                    }}
                    className={`absolute top-[42px] left-1/2 -ml-[62px] h-[188px] w-[124px] cursor-pointer touch-pan-y overflow-hidden border bg-[#18191D] text-left will-change-transform focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--tc-accent)] sm:top-[46px] sm:-ml-[102px] sm:h-[288px] sm:w-[204px] ${
                      isCardHovered
                        ? 'shadow-[0_22px_44px_rgba(0,0,0,0.3)] ring-2 ring-[var(--tc-accent)]/75'
                        : 'border-[var(--tc-border)] shadow-[0_14px_30px_rgba(0,0,0,0.18)]'
                    }`}
                  >
                    <ProjectCardArtwork project={project} />

                    {/* Premium card dressing: sheen, ghost index, glass label */}
                    <span aria-hidden="true" className="pointer-events-none absolute inset-0 z-[5] bg-gradient-to-t from-black/78 via-black/8 to-white/14" />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-1 right-1 z-[6] font-['Michroma',sans-serif] text-[44px] leading-none font-bold text-white/16 select-none sm:text-[64px]"
                    >
                      {project.index}
                    </span>
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute top-0 left-1/2 z-[6] h-[3px] w-10 -translate-x-1/2 rounded-b-full transition-all duration-300"
                      style={{ backgroundColor: project.artwork.accent, opacity: isCardHovered ? 1 : 0.55, width: isCardHovered ? 56 : 40 }}
                    />
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute top-2.5 left-2.5 z-10 inline-flex items-center gap-1 rounded-full bg-black/55 px-2 py-0.5 font-mono text-[8.5px] font-semibold tracking-[0.08em] text-white uppercase backdrop-blur-md transition-opacity duration-150 sm:text-[9px] ${
                        isCardHovered ? 'opacity-100' : 'opacity-80'
                      }`}
                    >
                      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: project.artwork.accent }} />
                      {isCardHovered ? 'Tap to open' : project.category}
                    </span>

                    <div className="pointer-events-none absolute inset-x-2 bottom-2 z-10 rounded-2xl border border-white/14 bg-black/42 px-2.5 py-2 text-white backdrop-blur-md sm:inset-x-2.5 sm:bottom-2.5 sm:px-3">
                      <span className="block truncate text-[11px] leading-tight font-bold tracking-[0.01em] sm:text-[13px]">
                        {project.title}
                      </span>
                      <span className="mt-0.5 flex items-center justify-between gap-1.5">
                        <span className="truncate font-mono text-[8.5px] tracking-[0.06em] text-white/75 uppercase sm:text-[9.5px]">
                          {project.client}
                        </span>
                        <span
                          className="shrink-0 rounded-full px-1.5 py-px font-mono text-[8px] font-bold text-[#101114] sm:text-[8.5px]"
                          style={{ backgroundColor: project.artwork.accent }}
                        >
                          {project.headlineMetric}
                        </span>
                      </span>
                    </div>
                  </motion.button>
                );
              })}
            </AnimatePresence>
          </div>

          {/* Spiral Batch Switcher & Active Preview Controls */}
          <div className="mx-auto mt-2 flex max-w-lg flex-col items-center">
            {/* Spiral Navigation Bar: symmetrical 2-row stack on mobile, crisp single row on sm+ */}
            <div className="flex flex-col items-center gap-2.5 sm:flex-row sm:justify-center sm:gap-3">
              <div
                role="tablist"
                aria-label="Project batches of 5"
                className="inline-flex items-center gap-1 rounded-full border border-[var(--tc-border)] bg-[var(--tc-surface)] p-1 sm:order-2"
              >
                {Array.from({ length: currentBatch.totalBatches }, (_, idx) => {
                  const startNum = idx * DECK_BATCH_SIZE + 1;
                  const endNum = Math.min((idx + 1) * DECK_BATCH_SIZE, TECTONIC_PROJECTS.length);
                  const isActive = idx === currentBatch.batchIndex;
                  return (
                    <button
                      key={idx}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => handleSelectBatch(idx)}
                      className={`min-h-[36px] cursor-pointer rounded-full px-3 py-1 font-mono text-[11px] font-semibold transition-colors tabular-nums whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--tc-accent)] ${
                        isActive
                          ? 'bg-[var(--tc-ink)] text-[var(--tc-bg)]'
                          : 'text-[var(--tc-muted)] hover:text-[var(--tc-ink)]'
                      }`}
                    >
                      {padTwo(startNum)}–{padTwo(endNum)}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2.5 sm:contents">
                <button
                  type="button"
                  onClick={() => handleStepBatch(-1)}
                  aria-label="Spiral previous 5 projects"
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full border border-[var(--tc-border)] bg-[var(--tc-card)] px-4 py-2 text-xs font-semibold text-[var(--tc-ink)] transition-colors hover:border-[var(--tc-ink)] hover:bg-[var(--tc-ink)] hover:text-[var(--tc-bg)] active:scale-[0.98] whitespace-nowrap shrink-0 sm:order-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--tc-accent)]"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  <span>Prev 5</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleStepBatch(1)}
                  aria-label="Spiral load next 5 projects"
                  className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full bg-[var(--tc-ink)] px-4 py-2 text-xs font-semibold text-[var(--tc-bg)] transition-colors hover:bg-[var(--tc-accent)] hover:text-white active:scale-[0.98] whitespace-nowrap shrink-0 sm:order-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--tc-accent)]"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Spiral Next 5</span>
                </button>
              </div>
            </div>

            {/* Active Card Readout & Direct Inspect Action */}
            <div className="mt-5">
              <div className="font-mono text-[11px] font-semibold tracking-[0.06em] text-[var(--tc-ink)] uppercase">
                {displayProject.client} · {displayProject.headlineMetric}
              </div>
              <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--tc-muted)]">
                {isMobile
                  ? hoveredSlot !== null
                    ? 'Tap the card to open screenshots and live demo, or drag across cards to peek.'
                    : 'Tap any card to open it, drag across cards to peek, swipe to spiral load the next 5 projects.'
                  : `${TECTONIC_PROJECTS.length} production systems shown 5 at a time. Hover cards to pick, spiral to load the next set, or click to inspect.`}
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => openProjectSheet(previewEntry.globalIndex)}
                  className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-full border border-[var(--tc-border)] bg-[var(--tc-card)] px-6 py-2.5 text-xs font-semibold text-[var(--tc-ink)] transition-colors hover:border-[var(--tc-ink)] hover:bg-[var(--tc-ink)] hover:text-[var(--tc-bg)] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--tc-accent)]"
                >
                  Inspect {displayProject.client}
                </button>
                {onOpenAllProjects && (
                  <a
                    href="/portfolio"
                    onClick={(event) => {
                      event.preventDefault();
                      onOpenAllProjects();
                    }}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-[var(--tc-ink)] px-6 py-2.5 text-xs font-semibold text-[var(--tc-bg)] transition-colors hover:bg-[var(--tc-accent)] hover:text-white whitespace-nowrap shrink-0"
                  >
                    View all projects as cards
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      {/* Project sheet: data on top, view buttons below, frame last.
          No long text, no Copy Spec (owner redesign 2026-12-31). */}
      <AnimatePresence>
        {sheetOpen && (
          <motion.div
            key="project-detail-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={handleBackdropClick}
            className="fixed inset-0 z-[90] flex items-end justify-center overflow-hidden bg-black/55 backdrop-blur-[3px] touch-none md:items-center md:p-6"
          >
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-labelledby="project-sheet-title"
              onClick={(event) => event.stopPropagation()}
              onTouchStart={(e) => {
                const t = e.touches[0];
                sheetSwipeRef.current = { x: t.clientX, y: t.clientY };
              }}
              onTouchEnd={(e) => {
                const origin = sheetSwipeRef.current;
                sheetSwipeRef.current = null;
                if (!origin) return;
                const t = e.changedTouches[0];
                const dx = t.clientX - origin.x;
                const dy = t.clientY - origin.y;
                if (Math.abs(dx) > 64 && Math.abs(dx) > Math.abs(dy) * 1.4) {
                  stepActiveProject(dx < 0 ? 1 : -1);
                }
              }}
              initial={prefersReducedMotion ? { opacity: 0 } : { y: '100%' }}
              animate={prefersReducedMotion ? { opacity: 1 } : { y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { y: '100%' }}
              transition={
                prefersReducedMotion
                  ? { duration: 0.16 }
                  : { type: 'spring', stiffness: 300, damping: 34, mass: 0.9 }
              }
              style={{
                background: `radial-gradient(120% 60% at 50% 0%, ${sheetProject.artwork.accent}33 0%, transparent 55%), linear-gradient(180deg, #17181d 0%, #101114 100%)`,
              }}
              className="relative flex h-[min(94svh,100%)] max-h-full w-full max-w-[980px] flex-col overflow-hidden rounded-t-[28px] text-white shadow-2xl md:h-[min(92svh,880px)] md:rounded-[28px]"
            >
              <div aria-hidden="true" className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-white/25 md:hidden" />

              {/* ── Top: data only ── */}
              <div className="relative shrink-0 px-5 pt-4 md:px-8 md:pt-7">
                <button
                  type="button"
                  onClick={closeProjectSheet}
                  aria-label="Close project detail sheet"
                  className="absolute top-4 right-5 inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-white text-[#111111] transition-transform hover:scale-105 active:scale-95 md:top-6 md:right-8"
                >
                  <X className="h-4 w-4" />
                </button>
                <div className="font-mono text-[11px] tracking-[0.14em] text-white/55 uppercase tabular-nums">
                  {sheetProject.index} / {padTwo(TECTONIC_PROJECTS.length)} · {sheetProject.category}
                </div>
                <h3
                  id="project-sheet-title"
                  className="mt-1.5 pr-14 font-['Michroma',sans-serif] text-[22px] leading-[1.12] font-normal tracking-[0.02em] uppercase [text-wrap:balance] md:text-[34px]"
                >
                  {sheetProject.title}
                </h3>
                <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] text-white/70">
                  <span className="font-semibold text-white">{sheetProject.client}</span>
                  <span aria-hidden="true" className="text-white/30">·</span>
                  <span>{sheetProject.year}</span>
                  <span aria-hidden="true" className="text-white/30">·</span>
                  <span>{sheetProject.duration}</span>
                  <span
                    className="rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#101114]"
                    style={{ backgroundColor: sheetProject.artwork.accent }}
                  >
                    {sheetProject.headlineMetric}
                  </span>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {sheetProject.techStack.map((tech) => (
                    <span key={tech} className="rounded-full border border-white/15 bg-white/5 px-2.5 py-1 font-mono text-[10.5px] text-white/75">
                      {tech}
                    </span>
                  ))}
                </div>
              </div>

              {/* ── View buttons: Mobile primary, PC, Live Demo ── */}
              <div className="shrink-0 px-5 pt-5 md:px-8">
                <div role="tablist" aria-label="Project view" className="grid grid-cols-3 gap-1 rounded-full border border-white/12 bg-white/6 p-1">
                  {([
                    ['mobile', 'Mobile View', Smartphone],
                    ['pc', 'PC View', Monitor],
                    ['live', 'Live Demo', Play],
                  ] as const).map(([v, label, Icon]) => (
                    <button
                      key={v}
                      type="button"
                      role="tab"
                      aria-selected={sheetView === v}
                      onClick={() => setSheetView(v)}
                      className={`inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1 rounded-full px-1.5 text-[11.5px] font-semibold whitespace-nowrap sm:gap-1.5 sm:px-2 sm:text-[12.5px] transition-all active:scale-[0.98] ${
                        sheetView === v
                          ? 'bg-white text-[#101114] shadow-md'
                          : 'text-white/70 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>

                {/* ── Preview Demo: Normal Site / Admin Panel ── */}
                <div className="mt-3 flex items-center gap-2">
                  <span className="shrink-0 font-mono text-[10.5px] tracking-[0.14em] text-white/50 uppercase">
                    Preview Demo
                  </span>
                  <span aria-hidden="true" className="h-px flex-1 bg-white/12" />
                  {([
                    ['preview-normal', 'Normal Site', Globe],
                    ['preview-admin', 'Admin Panel', LayoutDashboard],
                  ] as const).map(([v, label, Icon]) => (
                    <button
                      key={v}
                      type="button"
                      aria-pressed={sheetView === v}
                      onClick={() => setSheetView(v)}
                      className={`inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-full border px-3 text-[11.5px] font-semibold whitespace-nowrap sm:px-3.5 sm:text-[12px] transition-all active:scale-[0.98] ${
                        sheetView === v
                          ? 'border-transparent text-[#101114]'
                          : 'border-white/18 bg-white/5 text-white/80 hover:bg-white/12 hover:text-white'
                      }`}
                      style={sheetView === v ? { backgroundColor: sheetProject.artwork.accent } : undefined}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* ── Frame ── */}
              <div className="flex min-h-0 flex-1 items-start justify-center overflow-y-auto overscroll-contain touch-pan-y px-5 pt-5 pb-4 md:px-8">
                <motion.div
                  key={sheetProject.id + sheetView}
                  initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 14, scale: 0.985 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
                  className={`relative overflow-hidden bg-[#18191D] shadow-[0_24px_50px_rgba(0,0,0,0.45)] ${
                    sheetView === 'mobile'
                      ? 'h-[430px] w-[215px] shrink-0 rounded-[38px] border-[6px] border-black ring-1 ring-white/20 md:h-[520px] md:w-[260px]'
                      : 'h-[340px] w-full max-w-[820px] rounded-2xl border border-white/15 md:h-[460px]'
                  }`}
                >
                  {sheetView === 'pc' && (
                    <div aria-hidden="true" className="absolute inset-x-0 top-0 z-10 flex h-8 items-center gap-1.5 bg-[#1d1e24] px-3">
                      <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
                      <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
                      <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
                      <span className="ml-2 truncate rounded-md bg-white/8 px-2 py-0.5 font-mono text-[10px] text-white/55">
                        {sheetProject.title}
                      </span>
                    </div>
                  )}
                  {(() => {
                    const frameUrl =
                      sheetView === 'live'
                        ? sheetProject.links?.liveUrl
                        : sheetView === 'preview-normal'
                          ? sheetProject.links?.previewNormalUrl || sheetProject.links?.liveUrl
                          : sheetView === 'preview-admin'
                            ? sheetProject.links?.previewAdminUrl
                            : undefined;
                    const shot =
                      sheetView === 'mobile'
                        ? sheetProject.screenshots?.mobile
                        : sheetView === 'pc'
                          ? sheetProject.screenshots?.pc
                          : undefined;
                    if (frameUrl) {
                      return (
                        <iframe
                          title={`${sheetProject.title} ${sheetView}`}
                          src={frameUrl}
                          loading="lazy"
                          sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
                          className="h-full w-full bg-white"
                        />
                      );
                    }
                    if (shot) {
                      return (
                        <img
                          src={shot}
                          alt={`${sheetProject.title} ${sheetView} screenshot`}
                          className={`h-full w-full object-cover object-top ${sheetView === 'pc' ? 'pt-8' : ''}`}
                        />
                      );
                    }
                    return (
                      <>
                        <ProjectCardArtwork project={sheetProject} />
                        <div className="absolute inset-x-3 bottom-3 rounded-full bg-black/70 px-3 py-1.5 text-center font-mono text-[10px] text-white">
                          {sheetView === 'preview-admin'
                            ? 'Admin Panel demo link admin থেকে যোগ করো'
                            : sheetView === 'preview-normal'
                              ? 'Normal Site demo link admin থেকে যোগ করো'
                              : sheetView === 'live'
                                ? 'Live URL admin থেকে যোগ করো'
                                : `${sheetView === 'mobile' ? 'Mobile' : 'PC'} screenshot admin থেকে যোগ করো`}
                        </div>
                      </>
                    );
                  })()}
                  {sheetView === 'mobile' && (
                    <div aria-hidden="true" className="absolute top-1.5 left-1/2 h-4 w-20 -translate-x-1/2 rounded-full bg-black" />
                  )}
                </motion.div>
              </div>

              {/* ── Footer: prev / batch thumbs / next ── */}
              <div className="flex shrink-0 items-center justify-center gap-2.5 border-t border-white/10 bg-white/4 px-4 py-3 backdrop-blur-md">
                <button
                  type="button"
                  onClick={() => stepActiveProject(-1)}
                  aria-label="Previous project"
                  className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/6 text-white transition-colors hover:bg-white hover:text-[#101114] active:scale-95"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <div className="flex items-center gap-2">
                  {sheetBatch.items.map(({ item, globalIndex }) => {
                    const isCurrent = globalIndex === activeProjectIndex;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setActiveProjectIndex(globalIndex)}
                        aria-label={`Switch to ${item.client}`}
                        className={`h-11 w-9 cursor-pointer overflow-hidden rounded-lg border-2 transition-all ${
                          isCurrent ? 'scale-105 border-white opacity-100' : 'border-transparent opacity-55 hover:opacity-95'
                        }`}
                      >
                        <ProjectCardArtwork project={item} compact />
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={() => stepActiveProject(1)}
                  aria-label="Next project"
                  className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/6 text-white transition-colors hover:bg-white hover:text-[#101114] active:scale-95"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
      </section>

    </>
  );
}
