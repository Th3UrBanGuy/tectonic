import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  FileText,
  Github,
  RefreshCw,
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
import { CustomButtonsBar } from './CustomButtonsBar';

type SheetLayer = 'Overview' | 'Architecture' | 'Outcomes';
const SHEET_LAYERS: SheetLayer[] = ['Overview', 'Architecture', 'Outcomes'];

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
  const lastPointerTypeRef = useRef<string>('mouse');
  // Touch pick bookkeeping: a tap that picks a card must not also open it,
  // and a finger drag across cards must not fire the release click.
  const touchPickRef = useRef<{ slot: number; at: number; seq: number } | null>(null);
  const tapSeqRef = useRef(0);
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
  const [activeLayer, setActiveLayer] = useState<SheetLayer>('Overview');
  const [focusedStack, setFocusedStack] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toastText, setToastText] = useState<string | null>(null);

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

  const openProjectSheet = (globalIndex: number) => {
    setActiveProjectIndex(globalIndex);
    setActiveLayer('Overview');
    setFocusedStack(null);
    setSheetOpen(true);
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
    setFocusedStack(null);
  };

  useEffect(() => {
    const handleInspectProject = (event: Event) => {
      const customEvent = event as CustomEvent<{ projectId?: string }>;
      const targetId = customEvent.detail?.projectId;
      if (!targetId) return;
      const idx = TECTONIC_PROJECTS.findIndex((p) => p.id === targetId);
      if (idx === -1) return;
      const targetBatch = getBatchForProjectIndex(idx, DECK_BATCH_SIZE);
      setBatchIndex(targetBatch);
      setActiveProjectIndex(idx);
      setActiveLayer('Overview');
      setFocusedStack(null);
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

  const triggerToast = (msg: string) => {
    setToastText(msg);
    window.setTimeout(() => {
      setToastText((curr) => (curr === msg ? null : curr));
    }, 2000);
  };

  const handleCopySpec = async () => {
    const p = TECTONIC_PROJECTS[activeProjectIndex];
    const specLine = `${p.client} — ${p.title} (${p.headlineMetric}) · Stack: ${p.techStack.join(', ')}`;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(specLine);
      }
    } catch {
      // Clipboard may be restricted in non-HTTPS contexts
    }
    setCopiedId(p.id);
    window.setTimeout(() => setCopiedId((curr) => (curr === p.id ? null : curr)), 1800);
    triggerToast(`${p.client} spec copied`);
  };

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
  const pickSlot = (slot: number, pointerType: string) => {
    if (pointerType === 'touch') {
      setHoveredSlot((prev) => {
        if (prev !== slot) touchPickRef.current = { slot, at: Date.now(), seq: tapSeqRef.current };
        return slot;
      });
    } else {
      setHoveredSlot((prev) => (prev === slot ? prev : slot));
    }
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
              lastPointerTypeRef.current = e.pointerType || 'mouse';
              dragMovedRef.current = false;
              tapSeqRef.current += 1;
              // Capture: finger sliding off the card/deck keeps tracking.
              // Without this, phone drags died at card edges and the
              // browser scroll takeover (pointercancel) froze the pick.
              e.currentTarget.setPointerCapture?.(e.pointerId);
              pickSlot(slotFromClientX(e.clientX, e.currentTarget), e.pointerType);
            }}
            onPointerMove={(e) => {
              // Same tracking for every pointer. Mouse: hover (buttons 0).
              // Touch/pen: only while pressed (buttons > 0).
              if (e.pointerType !== 'mouse' && e.buttons === 0) return;
              const rect = e.currentTarget.getBoundingClientRect();
              const relY = e.clientY - rect.top;
              if (relY < -40 || relY > rect.height + 40) return;
              const slot = slotFromClientX(e.clientX, e.currentTarget);
              if (e.pointerType === 'touch' && hoveredSlot !== null && slot !== hoveredSlot) {
                dragMovedRef.current = true;
              }
              pickSlot(slot, e.pointerType);
            }}
            onPointerUp={(e) => {
              e.currentTarget.releasePointerCapture?.(e.pointerId);
            }}
            onPointerCancel={() => {
              // Browser took the gesture for page scroll: end cleanly
              // instead of leaving a stuck pick state.
              dragMovedRef.current = false;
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
                    onClick={() => {
                      const isTouchInteraction = lastPointerTypeRef.current === 'touch';
                      if (isTouchInteraction || isMobile) {
                        // This tap just picked the card (or dragged across
                        // cards): lift only, don't open. Next tap opens.
                        const pick = touchPickRef.current;
                        if (dragMovedRef.current) {
                          dragMovedRef.current = false;
                          return;
                        }
                        if (pick && pick.slot === slotIndex && pick.seq === tapSeqRef.current && Date.now() - pick.at < 700) {
                          touchPickRef.current = null;
                          return;
                        }
                        if (hoveredSlot !== slotIndex) {
                          setHoveredSlot(slotIndex);
                          return;
                        }
                      }
                      openProjectSheet(globalIndex);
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

                    {/* Crisp Pick / Peek Pill Indicator */}
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute top-2 left-2 z-10 inline-flex items-center gap-1 rounded-full bg-[#111111]/85 px-2 py-0.5 font-mono text-[8.5px] font-semibold text-white backdrop-blur-xs transition-opacity duration-150 sm:top-2.5 sm:left-2.5 sm:text-[9px] ${
                        isCardHovered ? 'opacity-100' : 'opacity-0'
                      }`}
                    >
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: 'var(--tc-accent)' }}
                      />
                      {isMobile ? 'Tap to open' : project.category}
                    </span>

                    <div className="pointer-events-none absolute inset-x-2.5 bottom-2.5 z-10 flex items-end justify-between gap-1.5 text-white sm:inset-x-3 sm:bottom-3">
                      <div className="min-w-0">
                        <span className="block truncate font-mono text-[9px] font-semibold tracking-[0.06em] text-white/95 uppercase sm:text-[10px]">
                          {project.client}
                        </span>
                        <span className="hidden truncate text-[10px] text-white/75 sm:block">
                          {project.headlineMetric}
                        </span>
                      </div>
                      <span className="shrink-0 font-mono text-[9px] text-white/80 tabular-nums">
                        {project.index}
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
                    ? 'Picked! Tap card again or the button below to inspect full architecture details.'
                    : 'Tap any card to pick & peek, swipe left or right to spiral load the next 5 projects.'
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
      {/* Responsive Project Detail Sheet: Mobile Bottom-Sheet Drawer + Desktop Editorial Showcase */}
      <AnimatePresence>
        {sheetOpen && (
          <motion.div
            key="project-detail-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={closeProjectSheet}
            className="fixed inset-0 z-[90] flex items-end justify-center overflow-hidden bg-black/45 backdrop-blur-[2px] touch-none"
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
              style={{ backgroundColor: sheetProject.sheetBg }}
              className="relative flex h-[min(92svh,100%)] max-h-full w-full max-w-[1200px] flex-col overflow-hidden rounded-t-3xl text-[#111111] shadow-2xl transition-[background-color] duration-300"
            >
              {/* Mobile Top App Bar (52px compact height — stays within 15% mobile sticky cap with bottom bar) */}
              <div className="flex h-[52px] shrink-0 items-center justify-between border-b border-black/10 px-4 md:hidden">
                <div className="min-w-0">
                  <div className="mx-auto mb-1 hidden h-1 w-9 rounded-full bg-black/20" />
                  <div className="flex items-center gap-2 font-mono text-[11px] font-semibold text-[#111111] tabular-nums">
                    <span>
                      {sheetProject.index} / {padTwo(TECTONIC_PROJECTS.length)}
                    </span>
                    <span aria-hidden="true" className="text-black/35">
                      ·
                    </span>
                    <span className="truncate font-sans text-xs font-semibold text-[#111111]">
                      {sheetProject.client}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={closeProjectSheet}
                  aria-label="Close project detail sheet"
                  className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#111111] text-white active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Desktop Top-Right Close Button */}
              <button
                type="button"
                onClick={closeProjectSheet}
                aria-label="Close project detail sheet"
                className="absolute top-6 right-6 z-20 hidden h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-[#111111] text-white transition-transform hover:scale-105 md:inline-flex focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111]"
              >
                <X className="h-4 w-4" />
              </button>

              {/* Main Scrollable Sheet Content */}
              <div className="flex-1 overflow-y-auto overscroll-contain touch-pan-y px-4 pt-3 pb-6 md:grid md:grid-cols-12 md:items-center md:gap-10 md:px-[6vw] md:pt-16 md:pb-24">
                {/* Visual Artwork: Compact 16:9 Landscape Banner on Phone, Tall 4:5 Editorial Plate on PC */}
                <div className="md:col-span-6 md:flex md:justify-end">
                  <motion.div
                    key={sheetProject.id}
                    initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                    className="relative h-[144px] w-full overflow-hidden rounded-2xl border border-black/10 bg-[#18191D] shadow-[0_14px_30px_rgba(0,0,0,0.16)] sm:h-[190px] md:h-[min(66vh,580px)] md:w-[min(40vw,460px)] md:shadow-[0_28px_56px_rgba(0,0,0,0.2)]"
                  >
                    <ProjectCardArtwork project={sheetProject} />
                    <div className="pointer-events-none absolute inset-x-3 bottom-2.5 flex items-center justify-between font-mono text-[10px] text-white/90 md:hidden">
                      <span>{sheetProject.category}</span>
                      <span className="tabular-nums">
                        {sheetProject.duration} · {sheetProject.year}
                      </span>
                    </div>
                  </motion.div>
                </div>

                {/* Specification Details Column */}
                <div className="mt-4 md:col-span-6 md:mt-0 md:max-w-[440px]">
                  <div className="hidden font-mono text-[11px] text-[#444444] tabular-nums md:block">
                    {sheetProject.index} / {padTwo(TECTONIC_PROJECTS.length)} ·{' '}
                    {sheetProject.category} · {sheetProject.duration}
                  </div>

                  <h3
                    id="project-sheet-title"
                    className="font-['Michroma',sans-serif] text-[20px] leading-[1.12] font-normal tracking-[0.02em] text-[#111111] uppercase [text-wrap:balance] sm:text-[24px] md:mt-2 md:text-[clamp(24px,2.5vw,34px)] [-webkit-text-stroke:0.55px_currentColor] [paint-order:stroke_fill]"
                  >
                    {sheetProject.title}
                  </h3>

                  <div className="mt-2 flex flex-wrap items-baseline gap-2 text-sm font-semibold text-[#111111] md:mt-3 md:text-base">
                    <span className="font-mono text-[#C81B64] tabular-nums">
                      {sheetProject.headlineMetric}
                    </span>
                    <span aria-hidden="true" className="text-black/30">
                      ·
                    </span>
                    <span className="text-xs font-medium text-[#444444]">
                      {sheetProject.client} ({sheetProject.year})
                    </span>
                  </div>

                  {/* Segmented View Layer Control — Touch-Optimized 44px Hitboxes */}
                  <div
                    role="tablist"
                    aria-label="Project detail view layer"
                    className="mt-4 grid grid-cols-3 gap-1 rounded-xl border border-black/10 bg-white/75 p-1"
                  >
                    {SHEET_LAYERS.map((layer) => {
                      const isOn = layer === activeLayer;
                      return (
                        <button
                          key={layer}
                          type="button"
                          role="tab"
                          aria-selected={isOn}
                          onClick={() => setActiveLayer(layer)}
                          className={`min-h-[40px] cursor-pointer rounded-lg px-2 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111] ${
                            isOn
                              ? 'bg-[#111111] text-white shadow-sm'
                              : 'text-[#333333] hover:bg-white/80 hover:text-[#111111]'
                          }`}
                        >
                          {layer}
                        </button>
                      );
                    })}
                  </div>

                  {/* Active Layer Narrative */}
                  <p className="mt-3.5 text-[14px] leading-relaxed text-[#222222] md:text-[14.5px]">
                    {activeLayer === 'Overview'
                      ? sheetProject.summary
                      : activeLayer === 'Architecture'
                        ? sheetProject.architectureNote
                        : sheetProject.outcomeNote}
                  </p>

                  {/* Outcome Telemetry Grid */}
                  <div className="mt-4 grid grid-cols-3 gap-2 border-y border-black/15 py-3.5 sm:gap-3">
                    {sheetProject.outcomes.map((outcome) => (
                      <div key={outcome.label} className="min-w-0">
                        <div className="truncate text-[10px] font-medium text-[#444444]">
                          {outcome.label}
                        </div>
                        <div className="mt-0.5 font-mono text-[11.5px] font-semibold text-[#111111] tabular-nums sm:text-xs">
                          {outcome.value}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Interactive Stack Breakdown */}
                  <div className="mt-4">
                    <div className="flex items-center justify-between text-[11px] text-[#333333]">
                      <span className="font-mono font-semibold">Core Stack</span>
                      <span className="truncate font-mono text-[10px] text-[#555555]">
                        {focusedStack ? `Selected: ${focusedStack}` : 'Tap to highlight'}
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {sheetProject.techStack.map((tech) => {
                        const isSelected = focusedStack === tech;
                        return (
                          <button
                            key={tech}
                            type="button"
                            onClick={() => setFocusedStack(isSelected ? null : tech)}
                            className={`min-h-[38px] cursor-pointer rounded-lg border px-3 py-1 font-mono text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111] ${
                              isSelected
                                ? 'border-[#111111] bg-[#111111] text-white'
                                : 'border-black/15 bg-white/80 text-[#111111] hover:bg-white'
                            }`}
                          >
                            {tech}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Mobile Inline Batch Rail (shows active 5-card batch without overflowing 390px) */}
                  <div className="mt-5 border-t border-black/10 pt-3.5 md:hidden">
                    <div className="flex items-center justify-between font-mono text-[10px] text-[#444444] tabular-nums">
                      <span>
                        Batch {padTwo(sheetBatch.batchIndex + 1)} / {padTwo(sheetBatch.totalBatches)} (
                        {padTwo(sheetBatch.startIndex + 1)}–{padTwo(sheetBatch.endIndex + 1)})
                      </span>
                      <span>Swipe left / right</span>
                    </div>
                    <div className="mt-2 grid grid-cols-5 gap-2">
                      {sheetBatch.items.map(({ item, globalIndex }) => {
                        const isCurrent = globalIndex === activeProjectIndex;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              setActiveProjectIndex(globalIndex);
                              setFocusedStack(null);
                            }}
                            aria-label={`Switch to ${item.client}`}
                            className={`relative h-12 cursor-pointer overflow-hidden rounded-xl border-2 transition-transform ${
                              isCurrent
                                ? 'scale-[1.03] border-[#111111] opacity-100'
                                : 'border-transparent opacity-65 hover:opacity-95'
                            }`}
                          >
                            <ProjectCardArtwork project={item} compact />
                            <span className="pointer-events-none absolute right-1 bottom-0.5 font-mono text-[8px] font-semibold text-white">
                              {item.index}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Desktop & Mobile Project Links (Live / Docs / Repo / Architecture File) */}
                  {(sheetProject.links?.liveUrl ||
                    sheetProject.links?.docsUrl ||
                    sheetProject.links?.repoUrl ||
                    sheetProject.links?.architectureFileUrl) && (
                    <div className="mt-5 flex flex-wrap items-center gap-2">
                      {sheetProject.links.liveUrl && (
                        <a
                          href={sheetProject.links.liveUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#111111] px-4 py-1.5 font-mono text-[11px] font-semibold text-white transition-colors hover:bg-[#F0287A]"
                        >
                          <span>Live Preview</span>
                          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      )}
                      {sheetProject.links.docsUrl && (
                        <a
                          href={sheetProject.links.docsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-black/20 bg-white/80 px-4 py-1.5 font-mono text-[11px] font-semibold text-[#111111] transition-colors hover:bg-white"
                        >
                          <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Docs</span>
                        </a>
                      )}
                      {sheetProject.links.repoUrl && (
                        <a
                          href={sheetProject.links.repoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-black/20 bg-white/80 px-4 py-1.5 font-mono text-[11px] font-semibold text-[#111111] transition-colors hover:bg-white"
                        >
                          <Github className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>GitHub</span>
                        </a>
                      )}
                      {sheetProject.links.architectureFileUrl && (
                        <a
                          href={sheetProject.links.architectureFileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          download={sheetProject.links.architectureFileName || 'architecture-spec'}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-black/20 bg-white/80 px-4 py-1.5 font-mono text-[11px] font-semibold text-[#111111] transition-colors hover:bg-white"
                        >
                          <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{sheetProject.links.architectureFileName || 'Architecture File'}</span>
                        </a>
                      )}
                    </div>
                  )}

                  {sheetProject.customButtons && sheetProject.customButtons.length > 0 && (
                    <div className="mt-3">
                      <CustomButtonsBar
                        buttons={sheetProject.customButtons}
                        onBeforeNavigate={closeProjectSheet}
                      />
                    </div>
                  )}

                  {/* Desktop Inline Actions */}
                  <div className="mt-4 hidden flex-wrap items-center gap-3 md:flex">
                    <button
                      type="button"
                      onClick={handleCopySpec}
                      className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full bg-[#111111] px-6 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#F0287A] whitespace-nowrap shrink-0"
                    >
                      {copiedId === sheetProject.id ? (
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      <span>
                        {copiedId === sheetProject.id ? 'Spec Copied' : 'Copy Project Spec'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={closeProjectSheet}
                      className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-full border border-black/20 bg-white/85 px-5 py-2.5 text-xs font-semibold text-[#111111] transition-colors hover:bg-white whitespace-nowrap shrink-0"
                    >
                      Back to Projects
                    </button>
                  </div>
                </div>
              </div>

              {/* Mobile Ergonomic Bottom Thumb Bar (62px — combined sticky = 114px <= 15% of 844px) */}
              <div className="flex h-[62px] shrink-0 items-center gap-2.5 border-t border-black/10 bg-white/75 px-4 backdrop-blur-md md:hidden">
                <button
                  type="button"
                  onClick={() => stepActiveProject(-1)}
                  aria-label="Previous project"
                  className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-black/15 bg-white text-[#111111] active:scale-95"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>

                <button
                  type="button"
                  onClick={handleCopySpec}
                  className="inline-flex h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#111111] px-4 text-xs font-semibold text-white active:scale-[0.98] whitespace-nowrap"
                >
                  {copiedId === sheetProject.id ? (
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>
                    {copiedId === sheetProject.id ? 'Spec Copied' : 'Copy Project Spec'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => stepActiveProject(1)}
                  aria-label="Next project"
                  className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-black/15 bg-white text-[#111111] active:scale-95"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </div>

              {/* Desktop Bottom Centered 5-Card Batch Thumbnail Dock */}
              <div className="absolute bottom-5 left-1/2 z-20 hidden -translate-x-1/2 items-center gap-2.5 rounded-full bg-white/80 px-3.5 py-2 shadow-lg backdrop-blur-md md:flex">
                <button
                  type="button"
                  onClick={() => stepActiveProject(-1)}
                  aria-label="Previous project"
                  className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-black/15 bg-white text-[#111111] transition-colors hover:bg-[#111111] hover:text-white"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>

                <span className="px-1 font-mono text-[10px] font-semibold text-[#555555] tabular-nums whitespace-nowrap">
                  B{sheetBatch.batchIndex + 1}/{sheetBatch.totalBatches}
                </span>

                {sheetBatch.items.map(({ item, globalIndex }) => {
                  const isCurrent = globalIndex === activeProjectIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveProjectIndex(globalIndex);
                        setFocusedStack(null);
                      }}
                      aria-label={`Switch to ${item.client}`}
                      className={`h-11 w-9 cursor-pointer overflow-hidden rounded-lg border-2 transition-transform ${
                        isCurrent
                          ? 'scale-105 border-[#111111] opacity-100'
                          : 'border-transparent opacity-60 hover:opacity-95'
                      }`}
                    >
                      <ProjectCardArtwork project={item} compact />
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => stepActiveProject(1)}
                  aria-label="Next project"
                  className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-black/15 bg-white text-[#111111] transition-colors hover:bg-[#111111] hover:text-white"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
      </section>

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
