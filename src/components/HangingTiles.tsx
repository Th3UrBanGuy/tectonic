import { useEffect, useMemo, useRef } from 'react';
import { mono } from '../utils/mono';
import {
  Activity,
  Bell,
  BookOpen,
  Bot,
  Box,
  BrainCircuit,
  Briefcase,
  Calendar,
  Camera,
  Clock,
  Cloud,
  Code2,
  Compass,
  Cpu,
  CreditCard,
  Database,
  Gauge,
  Gift,
  Globe,
  Headphones,
  Heart,
  Layers,
  LineChart,
  Lock,
  Mail,
  MapPin,
  MessageCircle,
  Mic,
  Monitor,
  Music,
  Network,
  Phone,
  PieChart,
  Radar,
  Rocket,
  Search,
  Server,
  Settings,
  Shield,
  Smartphone,
  Sparkles,
  Star,
  Terminal,
  Users,
  Video,
  Wallet,
  Wifi,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import type { WordBounds } from '../utils/halftoneEngine';
import { useSiteData } from '../context/SiteDataContext';
import { TILE_SLOTS, type TileSlot } from '../data/siteContentData';

/** Icon key -> lucide component. Keys match TILE_ICON_OPTIONS. */
export const TILE_ICONS: Record<string, LucideIcon> = {
  radar: Radar,
  cpu: Cpu,
  'brain-circuit': BrainCircuit,
  'chart-line': LineChart,
  code: Code2,
  bot: Bot,
  layers: Layers,
  clock: Clock,
  rocket: Rocket,
  activity: Activity,
  smartphone: Smartphone,
  phone: Phone,
  video: Video,
  calendar: Calendar,
  headphones: Headphones,
  'message-circle': MessageCircle,
  shield: Shield,
  database: Database,
  cloud: Cloud,
  globe: Globe,
  wifi: Wifi,
  zap: Zap,
  users: Users,
  mic: Mic,
  camera: Camera,
  music: Music,
  mail: Mail,
  'credit-card': CreditCard,
  star: Star,
  settings: Settings,
  search: Search,
  lock: Lock,
  sparkles: Sparkles,
  monitor: Monitor,
  wallet: Wallet,
  bell: Bell,
  'map-pin': MapPin,
  compass: Compass,
  box: Box,
  gift: Gift,
  heart: Heart,
  'book-open': BookOpen,
  briefcase: Briefcase,
  terminal: Terminal,
  gauge: Gauge,
  'pie-chart': PieChart,
  network: Network,
  server: Server,
};

type TileSpec = TileSlot & { icon: LucideIcon; logo?: string };

const SEGMENTS = 16;
const POINTS = SEGMENTS + 1;
const GRAVITY = 2600;
const ANCHOR_Y = -36;
const EDGE_PAD = 12;
const SPRING_REST_OFFSET = GRAVITY / 360;

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

interface Thread {
  spec: TileSpec;
  index: number;
  el: HTMLDivElement;
  path: SVGPathElement;
  half: number;
  ax: number;
  ay: number;
  rest: number;
  bx: number;
  by: number;
  vx: number;
  vy: number;
  rot: number;
  spin: number;
  phase: number;
  wait: number;
  pts: Float32Array;
  prev: Float32Array;
  hidden: boolean;
}

interface DragState {
  thread: Thread;
  dx: number;
  dy: number;
  x: number;
  y: number;
  lastX: number;
  lastY: number;
  lastT: number;
  pvx: number;
  pvy: number;
}

interface HangingTilesProps {
  /** Bounding box of the hero wordmark; tiles never cover it. */
  avoidBounds?: WordBounds | null;
}

/**
 * Hanging tiles on elastic ropes, inspired by alphenex.com.
 * Tiles sway, tilt, and can be grabbed and thrown with the pointer.
 */
export function HangingTiles({ avoidBounds }: HangingTilesProps) {
  const { hangingTiles } = useSiteData();
  const enabled = hangingTiles?.enabled !== false;
  const tiles = useMemo<TileSpec[]>(() => {
    const chosen = hangingTiles?.icons || {};
    const logos = hangingTiles?.logos || {};
    return TILE_SLOTS.map((slot) => ({
      ...slot,
      icon: TILE_ICONS[chosen[slot.id] || slot.defaultIcon] || TILE_ICONS[slot.defaultIcon] || Radar,
      logo: logos[slot.id] || undefined,
    }));
  }, [hangingTiles]);
  const hostRef = useRef<HTMLDivElement | null>(null);
  const tileRefs = useRef<(HTMLDivElement | null)[]>([]);
  const pathRefs = useRef<(SVGPathElement | null)[]>([]);
  const avoidRef = useRef<WordBounds | null>(avoidBounds ?? null);
  avoidRef.current = avoidBounds ?? null;

  useEffect(() => {
    const host = hostRef.current;
    if (!enabled || !host) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let threads: Thread[] = [];
    let rafId = 0;
    let running = false;
    let isVisible = true;
    let lastTime = 0;
    let drag: DragState | null = null;
    let size = { width: 0, height: 0 };
    let draggingMoved = false;

    const measure = () => {
      const rect = host.getBoundingClientRect();
      size = { width: rect.width, height: rect.height };
    };

    const hide = (thread: Thread) => {
      thread.hidden = true;
      thread.el.style.display = 'none';
      thread.path.style.display = 'none';
    };

    const layout = (animate: boolean) => {
      measure();
      const { width, height } = size;
      if (!width || !height) return;

      const mobile = width < 640;
      const baseSize = width < 640 ? 42 : width < 1100 ? 46 : width < 1440 ? 54 : 62;
      const bounds = avoidRef.current;
      const avoid = bounds
        ? {
            left: bounds.startX - 14,
            right: bounds.startX + bounds.totalWidth + 14,
            top: bounds.topY - 14,
            bottom: bounds.botY + 14,
          }
        : null;

      threads = [];

      tiles.forEach((spec, index) => {
        const el = tileRefs.current[index];
        const path = pathRefs.current[index];
        if (!el || !path) return;

        const pos = mobile ? spec.m : spec.d;
        if (!pos) {
          el.style.display = 'none';
          path.style.display = 'none';
          return;
        }

        const tileSize = Math.round(
          baseSize * (spec.scale ?? 1) * (mobile && spec.ms ? spec.ms : 1),
        );
        const half = tileSize / 2;
        const x = clamp(pos[0] * width, half + EDGE_PAD, width - half - EDGE_PAD);
        const minTop = mobile ? 92 : 8;
        const desiredTop = clamp(pos[1] * height, minTop, Math.max(minTop, height - tileSize - 12));
        const rest = Math.max(18, desiredTop + ANCHOR_Y * -1 - SPRING_REST_OFFSET);
        const settledTop = ANCHOR_Y + rest;

        // Keep the hero wordmark clear of hanging tiles.
        const overlaps =
          avoid &&
          x + half > avoid.left &&
          x - half < avoid.right &&
          settledTop + tileSize > avoid.top &&
          settledTop < avoid.bottom;

        // Never start two tiles collapsed on top of each other.
        const collides = threads.some(
          (other) =>
            Math.abs(other.bx - x) < other.half + half + 10 &&
            Math.abs(other.by + other.half - (settledTop + half)) <
              other.half + half + 10,
        );

        if (overlaps || collides) {
          el.style.display = 'none';
          path.style.display = 'none';
          return;
        }

        el.style.display = '';
        path.style.display = '';
        el.style.width = `${tileSize}px`;
        el.style.height = `${tileSize}px`;

        const startX = x;
        const startY = ANCHOR_Y + rest;
        const pts = new Float32Array(POINTS * 2);
        const prev = new Float32Array(POINTS * 2);
        for (let i = 0; i < POINTS; i++) {
          const f = i / SEGMENTS;
          pts[2 * i] = startX + (x - startX) * f;
          pts[2 * i + 1] = ANCHOR_Y + (startY - ANCHOR_Y) * f;
        }
        prev.set(pts);

        threads.push({
          spec,
          index,
          el,
          path,
          half,
          ax: x,
          ay: ANCHOR_Y,
          rest,
          bx: x,
          by: startY,
          vx: 0,
          vy: 0,
          rot: 0,
          spin: 0,
          phase: Math.random() * Math.PI * 2,
          wait: 0,
          pts,
          prev,
          hidden: false,
        });
      });

      if (!animate) {
        threads.forEach((thread) => {
          paint(thread);
        });
      }
    };

    const integrate = (thread: Thread, dt: number, time: number) => {
      if (drag && drag.thread === thread) {
        let nx = drag.x;
        let ny = drag.y;
        const dx = nx - thread.ax;
        const dy = ny - thread.ay;
        const dist = Math.hypot(dx, dy) || 1;
        const maxLen = 1.06 * thread.rest + 28;
        if (dist > maxLen) {
          const target = maxLen + 0.12 * (dist - maxLen);
          nx = thread.ax + (dx / dist) * target;
          ny = thread.ay + (dy / dist) * target;
        }
        const follow = 1 - Math.pow(0.55, 60 * dt);
        const tx = thread.bx + (nx - thread.bx) * follow;
        const ty = thread.by + (ny - thread.by) * follow;
        thread.vx = (tx - thread.bx) / dt;
        thread.vy = (ty - thread.by) / dt;
        thread.bx = tx;
        thread.by = ty;
        return;
      }

      const sub = dt / 4;
      const damp = 1 - 0.7 * sub;
      const sway = reduced ? 0 : 13 * Math.sin(0.8 * time + thread.phase);

      for (let step = 0; step < 4; step++) {
        let fx = sway;
        let fy = GRAVITY;
        const dx = thread.bx - thread.ax;
        const dy = thread.by - thread.ay;
        const len = Math.hypot(dx, dy) || 1;
        const ux = dx / len;
        const uy = dy / len;
        if (len > thread.rest) {
          const force = 360 * (len - thread.rest) + 9 * (thread.vx * ux + thread.vy * uy);
          fx -= force * ux;
          fy -= force * uy;
        }
        thread.vx = (thread.vx + fx * sub) * damp;
        thread.vy = (thread.vy + fy * sub) * damp;
        thread.bx += thread.vx * sub;
        thread.by += thread.vy * sub;

        const ndx = thread.bx - thread.ax;
        const ndy = thread.by - thread.ay;
        const nlen = Math.hypot(ndx, ndy) || 1;
        const limit = 1.2 * thread.rest + 40;
        if (nlen > limit) {
          thread.bx = thread.ax + (ndx / nlen) * limit;
          thread.by = thread.ay + (ndy / nlen) * limit;
          const radial = (thread.vx * ndx + thread.vy * ndy) / nlen;
          if (radial > 0) {
            thread.vx -= (1.4 * radial * ndx) / nlen;
            thread.vy -= (1.4 * radial * ndy) / nlen;
          }
        }
      }
    };

    const simulateRope = (thread: Thread, dt: number) => {
      const { pts, prev } = thread;
      pts[0] = thread.ax;
      pts[1] = thread.ay;
      pts[POINTS * 2 - 2] = thread.bx;
      pts[POINTS * 2 - 1] = thread.by;

      const inertia = Math.pow(0.96, 60 * dt);
      const gravityStep = 1560 * dt * dt;
      for (let i = 1; i < SEGMENTS; i++) {
        const idx = 2 * i;
        const vx = (pts[idx] - prev[idx]) * inertia;
        const vy = (pts[idx + 1] - prev[idx + 1]) * inertia;
        prev[idx] = pts[idx];
        prev[idx + 1] = pts[idx + 1];
        pts[idx] += vx;
        pts[idx + 1] += vy + gravityStep;
      }

      const dist = Math.hypot(thread.bx - thread.ax, thread.by - thread.ay);
      const segLen = (dist >= thread.rest ? 0.992 * dist : thread.rest) / SEGMENTS;
      const relax = (i: number) => {
        const a = 2 * i;
        const b = a + 2;
        const dx = pts[b] - pts[a];
        const dy = pts[b + 1] - pts[a + 1];
        const len = Math.hypot(dx, dy) || 1;
        const diff = (len - segLen) / len;
        const wa = i === 0 ? 0 : i + 1 === SEGMENTS ? 1 : 0.5;
        const wb = i + 1 === SEGMENTS ? 0 : i === 0 ? 1 : 0.5;
        pts[a] += dx * diff * wa;
        pts[a + 1] += dy * diff * wa;
        pts[b] -= dx * diff * wb;
        pts[b + 1] -= dy * diff * wb;
      };

      for (let k = 0; k < 12; k++) {
        for (let i = 0; i < SEGMENTS; i++) relax(i);
        for (let i = SEGMENTS - 1; i >= 0; i--) relax(i);
      }

      if (dist >= thread.rest) {
        const stiffness = 0.3 * Math.min(1, (dist - thread.rest) / 8);
        for (let i = 1; i < SEGMENTS; i++) {
          const f = i / SEGMENTS;
          pts[2 * i] += (thread.ax + (thread.bx - thread.ax) * f - pts[2 * i]) * stiffness;
          pts[2 * i + 1] += (thread.ay + (thread.by - thread.ay) * f - pts[2 * i + 1]) * stiffness;
        }
      }
    };

    const updateTilt = (thread: Thread, dt: number) => {
      const { pts } = thread;
      const px = pts[2 * (SEGMENTS - 2)];
      const py = pts[2 * (SEGMENTS - 2) + 1];
      let angle =
        (180 *
          (0.45 * -Math.atan2(thread.bx - px, Math.max(4, thread.by - py)) +
            0.55 * -Math.atan2(thread.bx - thread.ax, Math.max(4, thread.by - thread.ay)))) /
        Math.PI;
      angle += clamp(0.004 * -thread.vx, -10, 10);
      angle = clamp(angle, -55, 55);
      thread.spin += (110 * (angle - thread.rot) - 13 * thread.spin) * dt;
      thread.rot = clamp(thread.rot + thread.spin * dt, -70, 70);
    };

    const paint = (thread: Thread) => {
      thread.el.style.transform = `translate3d(${(thread.bx - thread.half).toFixed(2)}px, ${thread.by.toFixed(2)}px, 0) rotate(${thread.rot.toFixed(2)}deg)`;
      thread.el.style.opacity = '1';
      const { pts } = thread;
      let d = `M${pts[0].toFixed(1)} ${pts[1].toFixed(1)}`;
      for (let i = 1; i < SEGMENTS; i++) {
        const cx = (pts[2 * i] + pts[2 * i + 2]) / 2;
        const cy = (pts[2 * i + 1] + pts[2 * i + 3]) / 2;
        d += `Q${pts[2 * i].toFixed(1)} ${pts[2 * i + 1].toFixed(1)} ${cx.toFixed(1)} ${cy.toFixed(1)}`;
      }
      d += `L${thread.bx.toFixed(1)} ${thread.by.toFixed(1)}`;
      thread.path.setAttribute('d', d);
    };

    const resolveCollisions = () => {
      const bounds = avoidRef.current;
      const avoid = bounds
        ? {
            left: bounds.startX - 10,
            right: bounds.startX + bounds.totalWidth + 10,
            top: bounds.topY - 10,
            bottom: bounds.botY + 10,
          }
        : null;

      for (let pass = 0; pass < 3; pass++) {
        for (let i = 0; i < threads.length; i++) {
          const a = threads[i];
          if (a.hidden || a.wait > 0) continue;
          const aDragged = drag?.thread === a;

          // Keep every tile fully inside the hero.
          a.bx = clamp(a.bx, a.half + 6, Math.max(a.half + 6, size.width - a.half - 6));
          a.by = clamp(a.by, 6, Math.max(6, size.height - a.half * 2 - 6));

          // Keep tiles off the TECTONIC wordmark (dragged tile excepted).
          if (avoid && !aDragged) {
            const cx = a.bx;
            const cy = a.by + a.half;
            if (
              cx + a.half > avoid.left &&
              cx - a.half < avoid.right &&
              cy + a.half > avoid.top &&
              cy - a.half < avoid.bottom
            ) {
              const pushLeft = cx + a.half - avoid.left;
              const pushRight = avoid.right - (cx - a.half);
              const pushUp = cy + a.half - avoid.top;
              const pushDown = avoid.bottom - (cy - a.half);
              const min = Math.min(pushLeft, pushRight, pushUp, pushDown);
              if (min === pushUp) a.by -= pushUp;
              else if (min === pushDown) a.by += pushDown;
              else if (min === pushLeft) a.bx -= pushLeft;
              else a.bx += pushRight;
            }
          }

          // Tile-to-tile separation so skills never collapse into each other.
          for (let j = i + 1; j < threads.length; j++) {
            const b = threads[j];
            if (b.hidden || b.wait > 0) continue;
            const dx = b.bx - a.bx;
            const dy = b.by + b.half - (a.by + a.half);
            const minDist = a.half + b.half + 8;
            const dist = Math.hypot(dx, dy);
            if (dist >= minDist) continue;
            const ux = dist > 0.01 ? dx / dist : 1;
            const uy = dist > 0.01 ? dy / dist : 0;
            const push = minDist - dist;
            const bDragged = drag?.thread === b;
            if (aDragged && !bDragged) {
              b.bx += ux * push;
              b.by += uy * push;
            } else if (bDragged && !aDragged) {
              a.bx -= ux * push;
              a.by -= uy * push;
            } else if (!aDragged && !bDragged) {
              a.bx -= (ux * push) / 2;
              a.by -= (uy * push) / 2;
              b.bx += (ux * push) / 2;
              b.by += (uy * push) / 2;
            }
          }
        }
      }
    };

    const frame = (now: number) => {
      if (!running) return;
      rafId = requestAnimationFrame(frame);
      if (!isVisible) {
        lastTime = now;
        return;
      }
      const dt = clamp((now - lastTime) / 1000, 0.001, 0.033);
      lastTime = now;
      const time = now / 1000;
      for (const thread of threads) {
        if (thread.hidden || thread.wait > 0) continue;
        integrate(thread, dt, time);
      }
      resolveCollisions();
      for (const thread of threads) {
        if (thread.hidden) continue;
        if (thread.wait > 0) {
          thread.wait -= dt;
          continue;
        }
        simulateRope(thread, dt);
        updateTilt(thread, dt);
        paint(thread);
      }
    };

    const pointerPos = (event: PointerEvent) => {
      measure();
      const rect = host.getBoundingClientRect();
      return { x: event.clientX - rect.left, y: event.clientY - rect.top };
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (!drag) return;
      const p = pointerPos(event);
      if (Math.hypot(p.x - drag.x, p.y - drag.y) > 1) draggingMoved = true;
      const now = performance.now();
      const dt = Math.max(8, now - drag.lastT) / 1000;
      drag.pvx = 0.4 * drag.pvx + ((p.x - drag.lastX) / dt) * 0.6;
      drag.pvy = 0.4 * drag.pvy + ((p.y - drag.lastY) / dt) * 0.6;
      drag.lastX = p.x;
      drag.lastY = p.y;
      drag.lastT = now;
      drag.x = p.x;
      drag.y = p.y;
    };

    const endDrag = () => {
      if (drag) {
        const thread = drag.thread;
        thread.vx = clamp(0.6 * drag.pvx, -1500, 1500);
        thread.vy = clamp(0.6 * drag.pvy, -900, 1500);
        thread.el.classList.remove('is-held');
      }
      drag = null;
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', endDrag);
      window.removeEventListener('pointercancel', endDrag);
    };

    const handlePointerDown = (event: PointerEvent) => {
      const target = (event.target as HTMLElement | null)?.closest<HTMLElement>('[data-tile]');
      if (!target || reduced) return;
      const thread = threads.find((item) => item.index === Number(target.dataset.tile));
      if (!thread || thread.hidden || thread.wait > 0) return;
      event.preventDefault();
      const p = pointerPos(event);
      drag = {
        thread,
        x: thread.bx,
        y: thread.by,
        dx: thread.bx - p.x,
        dy: thread.by - p.y,
        lastX: p.x,
        lastY: p.y,
        lastT: performance.now(),
        pvx: 0,
        pvy: 0,
      };
      draggingMoved = false;
      target.classList.add('is-held');
      window.addEventListener('pointermove', handlePointerMove);
      window.addEventListener('pointerup', endDrag);
      window.addEventListener('pointercancel', endDrag);
    };

    const start = () => {
      if (running) return;
      running = true;
      layout(!reduced);
      if (!reduced) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(frame);
      }
    };

    let started = false;
    const startOnce = () => {
      if (started) return;
      started = true;
      start();
    };

    if (document.fonts && document.fonts.status !== 'loaded') {
      document.fonts.ready.then(startOnce);
      window.setTimeout(startOnce, 700);
    } else {
      startOnce();
    }

    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = Boolean(entries[0]?.isIntersecting);
      },
      { threshold: 0.02 },
    );
    observer.observe(host);

    const resizeObserver = new ResizeObserver(() => {
      if (!running || !host.isConnected) return;
      const rect = host.getBoundingClientRect();
      if (Math.abs(rect.width - size.width) > 1 || Math.abs(rect.height - size.height) > 1) {
        layout(!reduced);
      }
    });
    resizeObserver.observe(host);

    host.addEventListener('pointerdown', handlePointerDown);

    return () => {
      running = false;
      cancelAnimationFrame(rafId);
      observer.disconnect();
      resizeObserver.disconnect();
      host.removeEventListener('pointerdown', handlePointerDown);
      endDrag();
    };
    // Re-layout when the hero wordmark bounds become known.
  }, [tiles, enabled, avoidBounds?.startX, avoidBounds?.topY, avoidBounds?.totalWidth, avoidBounds?.botY]);

  if (!enabled) return null;

  return (
    <div ref={hostRef} className="tc-hang" aria-hidden="true">
      <svg className="tc-hang__ropes">
        {tiles.map((tile, index) => (
          <path key={tile.id} ref={(el) => { pathRefs.current[index] = el; }} />
        ))}
      </svg>
      {tiles.map((tile, index) => {
        const Icon = tile.icon;
        return (
          <div
            key={tile.id}
            ref={(el) => { tileRefs.current[index] = el; }}
            data-tile={index}
            className={`tc-hang__tile${tile.logo ? ' tc-hang__tile--logo' : tile.framed ? ' tc-hang__tile--framed' : ''}${tile.wide && !tile.logo ? ' tc-hang__tile--wide' : ''}`}
            style={{ color: mono(tile.accent) }}
          >
            {tile.logo ? (
              <img src={tile.logo} alt="" draggable={false} />
            ) : (
              <Icon strokeWidth={1.8} aria-hidden="true" />
            )}
          </div>
        );
      })}
    </div>
  );
}
