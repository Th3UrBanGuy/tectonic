import { useEffect, useMemo, useRef } from 'react';
import { SPIRAL_SLOT_COUNT, TECH_STACK_ITEMS, type TechStackItem } from '../data/techStackData';
import type { WordBounds } from '../utils/halftoneEngine';
import { computeSpiralNodeState } from '../utils/spiralOrbit';
import { TechStackIcon } from './TechStackIcons';
import { TILE_SLOTS } from '../data/siteContentData';
import { useSiteData } from '../context/SiteDataContext';

interface TechStackSpiralProps {
  bounds: WordBounds | null;
  stageWidth: number;
  stageHeight: number;
  propositionTop: number;
}

interface SpiralSlot {
  slotIndex: number;
  tech: TechStackItem;
}

export function TechStackSpiral({
  bounds,
  stageWidth,
  stageHeight,
  propositionTop,
}: TechStackSpiralProps) {
  const slots = useMemo<SpiralSlot[]>(
    () =>
      Array.from({ length: SPIRAL_SLOT_COUNT }, (_, slotIndex) => ({
        slotIndex,
        tech: TECH_STACK_ITEMS[slotIndex % TECH_STACK_ITEMS.length],
      })),
    [],
  );

  const { hangingTiles } = useSiteData();
  const hangingEnabled = hangingTiles?.enabled !== false;
  const itemRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const tipRef = useRef<HTMLDivElement | null>(null);
  const tipTitleRef = useRef<HTMLSpanElement | null>(null);
  const tipRoleRef = useRef<HTMLElement | null>(null);

  const simRef = useRef({
    offset: 0,
    vel: 0,
    hovered: -1,
    hoverVals: new Float32Array(SPIRAL_SLOT_COUNT),
  });

  const layoutRef = useRef({
    bounds,
    stageWidth,
    stageHeight,
    propositionTop,
  });

  useEffect(() => {
    layoutRef.current = {
      bounds,
      stageWidth,
      stageHeight,
      propositionTop,
    };
  }, [bounds, stageWidth, stageHeight, propositionTop]);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let last = performance.now();
    let rafId = 0;

    const handleWheel = (event: WheelEvent) => {
      // Passive scroll listener gently accelerates the orbital spiral as visitors scroll
      simRef.current.vel += event.deltaY * 0.000018;
    };

    const handlePointerMove = (event: PointerEvent) => {
      const tip = tipRef.current;
      if (!tip) return;
      tip.style.left = `${event.clientX}px`;
      tip.style.top = `${event.clientY}px`;
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')
      ) {
        return;
      }
      if (event.key === 'ArrowRight') simRef.current.vel += 0.005;
      if (event.key === 'ArrowLeft') simRef.current.vel -= 0.005;
    };

    window.addEventListener('wheel', handleWheel, { passive: true });
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('keydown', handleKeyDown);

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;

      const sim = simRef.current;
      const { bounds: b, stageWidth: w, stageHeight: h, propositionTop: propTop } = layoutRef.current;

      const drift = prefersReducedMotion ? 0 : sim.hovered >= 0 ? 0 : 0.015;
      sim.vel *= Math.pow(0.04, dt);
      sim.offset += (drift * dt + sim.vel) * (sim.hovered >= 0 ? 0.22 : 1);

      if (b) {
        const isSmallViewport = w < 768;
        const mobileTiles = w < 640;
        const avoidPoints = hangingEnabled
          ? TILE_SLOTS.flatMap((slot) => {
              const pos = mobileTiles ? slot.m : slot.d;
              if (!pos) return [];
              return [{ x: pos[0] * w, y: pos[1] * h, r: mobileTiles ? 58 : 86 }];
            })
          : undefined;
        for (let i = 0; i < SPIRAL_SLOT_COUNT; i++) {
          const el = itemRefs.current[i];
          if (!el) continue;

          const isHovered = sim.hovered === i;
          sim.hoverVals[i] += ((isHovered ? 1 : 0) - sim.hoverVals[i]) * 0.16;

          const state = computeSpiralNodeState({
            index: i,
            count: SPIRAL_SLOT_COUNT,
            offset: sim.offset,
            hoverAmount: sim.hoverVals[i],
            isHovered,
            stageWidth: w,
            stageHeight: h,
            bounds: b,
            propositionTop: propTop,
            avoidPoints,
          });

          if (state.opacity <= 0.01) {
            if (el.style.visibility !== 'hidden') {
              el.style.visibility = 'hidden';
              el.style.opacity = '0';
              el.style.pointerEvents = 'none';
            }
            continue;
          }

          if (el.style.visibility !== 'visible') {
            el.style.visibility = 'visible';
          }

          el.style.transform = `translate3d(${state.x.toFixed(1)}px, ${state.y.toFixed(1)}px, 0) rotate(${state.tiltDeg.toFixed(1)}deg) scale(${state.scaleX.toFixed(3)}, ${state.scaleY.toFixed(3)})`;

          const nextFilter =
            !isSmallViewport && state.blurPx > 0.25 ? `blur(${state.blurPx.toFixed(1)}px)` : 'none';
          if (el.style.filter !== nextFilter) {
            el.style.filter = nextFilter;
          }

          el.style.opacity = state.opacity.toFixed(3);
          el.style.zIndex = String(state.zIndex);
          const nextPe = state.interactive ? 'auto' : 'none';
          if (el.style.pointerEvents !== nextPe) {
            el.style.pointerEvents = nextPe;
          }
        }
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [hangingEnabled]);

  const showTip = (slotIndex: number, tech: TechStackItem) => {
    simRef.current.hovered = slotIndex;
    if (tipTitleRef.current) tipTitleRef.current.textContent = tech.name;
    if (tipRoleRef.current) tipRoleRef.current.textContent = tech.role;
    if (tipRef.current) tipRef.current.style.opacity = '1';
  };

  const hideTip = () => {
    simRef.current.hovered = -1;
    if (tipRef.current) tipRef.current.style.opacity = '0';
  };

  return (
    <>
      <div
        aria-label="Orbiting engineering tech stack"
        className="pointer-events-none absolute inset-0 z-[3] overflow-hidden"
      >
        {slots.map(({ slotIndex, tech }) => {
          const isDark = tech.surface === 'dark';
          return (
            <a
              key={`${tech.id}-${slotIndex}`}
              ref={(el) => {
                itemRefs.current[slotIndex] = el;
              }}
              href="#projects"
              aria-label={`${tech.name} — ${tech.role}`}
              onPointerEnter={(e) => {
                if (e.pointerType !== 'touch') showTip(slotIndex, tech);
              }}
              onPointerLeave={(e) => {
                if (e.pointerType !== 'touch') hideTip();
              }}
              onFocus={() => showTip(slotIndex, tech)}
              onBlur={hideTip}
              className={`absolute top-0 left-0 -mt-[35px] -ml-[46px] flex h-[70px] w-[92px] flex-col items-center justify-center gap-0.5 rounded-full border shadow-[0_8px_22px_rgba(0,0,0,0.12)] transition-[border-color] duration-150 will-change-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F0287A] ${
                isDark
                  ? 'border-white/15 bg-[#111111] text-white hover:border-[#F0287A]'
                  : 'border-black/12 bg-white text-[#111111] hover:border-[#F0287A]'
              }`}
              style={{ opacity: 0, visibility: 'hidden' }}
            >
              <TechStackIcon id={tech.id} />
              <span
                className={`font-mono text-[8.5px] font-semibold tracking-[0.1em] ${
                  isDark ? 'text-white/75' : 'text-[#444444]'
                }`}
              >
                {tech.shortLabel}
              </span>
            </a>
          );
        })}
      </div>

      {/* Floating tech stack tooltip matching Spiral Gallery style */}
      <div
        ref={tipRef}
        role="tooltip"
        aria-hidden="true"
        className="pointer-events-none fixed z-50 translate-x-3.5 translate-y-3.5 rounded-md bg-[#111111] px-2.5 py-2 text-xs font-semibold text-white opacity-0 shadow-lg transition-opacity duration-150 whitespace-nowrap"
      >
        <span ref={tipTitleRef} className="block leading-tight" />
        <small ref={tipRoleRef} className="mt-0.5 block text-[10px] font-normal text-white/65" />
      </div>
    </>
  );
}
