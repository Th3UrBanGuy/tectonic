import { useEffect, useRef } from 'react';
import type { HeroBackgroundProps } from './HeroBackground';

/**
 * Hero background variants, registered in HeroBackground.tsx.
 * Canvas-light (transform-free, DPR capped, pauses off-screen / hidden tab),
 * respect prefers-reduced-motion (single static frame), sit behind the
 * wordmark at z-[2].
 */

function useCanvas(draw: (ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => void) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const drawRef = useRef(draw);
  drawRef.current = draw;
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    let running = true;
    let visible = true;
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(1.5, window.devicePixelRatio || 1);
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
    io.observe(canvas);
    const frame = (now: number) => {
      if (!running) return;
      if (visible && !document.hidden) {
        const rect = canvas.getBoundingClientRect();
        ctx.clearRect(0, 0, rect.width, rect.height);
        drawRef.current(ctx, rect.width, rect.height, now / 1000);
      }
      if (!reduced) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      running = false;
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener('resize', resize);
    };
  }, []);
  return ref;
}

const canvasClass = 'pointer-events-none absolute inset-0 z-[2] h-full w-full';

/** Deterministic pseudo-random from a seed (stable across frames/resizes). */
const rnd = (seed: number) => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** Aurora Veil: slow teal/violet ribbons. */
export function AuroraBackground(_props: HeroBackgroundProps) {
  const ref = useCanvas((ctx, w, h, t) => {
    const bands = [
      { y: 0.30, amp: 46, color: '45,212,191', alpha: 0.16, speed: 0.11, width: 130 },
      { y: 0.42, amp: 58, color: '129,140,248', alpha: 0.13, speed: 0.08, width: 160 },
      { y: 0.22, amp: 36, color: '52,211,153', alpha: 0.10, speed: 0.14, width: 90 },
    ];
    ctx.globalCompositeOperation = 'lighter';
    for (const b of bands) {
      for (let layer = 3; layer >= 1; layer--) {
        ctx.beginPath();
        for (let x = -20; x <= w + 20; x += 14) {
          const y =
            h * b.y +
            Math.sin(x / w * 3.1 + t * b.speed * 6) * b.amp +
            Math.sin(x / w * 7.3 - t * b.speed * 4) * b.amp * 0.35;
          if (x === -20) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = `rgba(${b.color},${(b.alpha / layer).toFixed(3)})`;
        ctx.lineWidth = (b.width * layer) / 2.2;
        ctx.lineCap = 'round';
        ctx.stroke();
      }
    }
    ctx.globalCompositeOperation = 'source-over';
  });
  return <canvas ref={ref} aria-hidden="true" className={canvasClass} />;
}

/** Cosmos: quiet starfield, twinkle, rare shooting star. */
export function CosmosBackground(_props: HeroBackgroundProps) {
  const ref = useCanvas((ctx, w, h, t) => {
    const glow = ctx.createRadialGradient(w / 2, h * 0.3, 0, w / 2, h * 0.3, w * 0.65);
    glow.addColorStop(0, 'rgba(99,102,241,0.10)');
    glow.addColorStop(1, 'rgba(99,102,241,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 150; i++) {
      const x = rnd(i) * w;
      const y = rnd(i + 500) * h * 0.92;
      const r = 0.5 + rnd(i + 900) * 1.5;
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * (0.4 + rnd(i + 70)) + i));
      ctx.globalAlpha = tw * (0.35 + rnd(i + 30) * 0.6);
      ctx.fillStyle = i % 9 === 0 ? '#A5F3FC' : '#E2E8F0';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Shooting star every ~7s
    const cycle = t % 7;
    if (cycle < 0.9) {
      const p = cycle / 0.9;
      const sx = w * (0.72 - p * 0.34);
      const sy = h * (0.12 + p * 0.2);
      const grad = ctx.createLinearGradient(sx, sy, sx + 110, sy - 64);
      grad.addColorStop(0, `rgba(255,255,255,${0.85 * (1 - p)})`);
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + 110, sy - 64);
      ctx.stroke();
    }
  });
  return <canvas ref={ref} aria-hidden="true" className={canvasClass} />;
}

/** Circuit Grid: faint grid, pulses travelling lines, node dots. */
export function CircuitGridBackground(_props: HeroBackgroundProps) {
  const ref = useCanvas((ctx, w, h, t) => {
    const gap = 56;
    ctx.strokeStyle = 'rgba(15,118,110,0.10)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = gap / 2; x < w; x += gap) { ctx.moveTo(x, 0); ctx.lineTo(x, h); }
    for (let y = gap / 2; y < h; y += gap) { ctx.moveTo(0, y); ctx.lineTo(w, y); }
    ctx.stroke();
    // Fade edges with a soft radial mask feel via vignette gradient overlay skip:
    for (let i = 0; i < 14; i++) {
      const horiz = i % 2 === 0;
      const lane = Math.floor(rnd(i + 40) * (horiz ? h / gap : w / gap)) * gap + gap / 2;
      const speed = 60 + rnd(i + 80) * 90;
      const span = (horiz ? w : h) + 160;
      const pos = ((rnd(i) * span + t * speed) % span) - 80;
      const x = horiz ? pos : lane;
      const y = horiz ? lane : pos;
      const tail = 70;
      const grad = horiz
        ? ctx.createLinearGradient(x - tail, y, x, y)
        : ctx.createLinearGradient(x, y - tail, x, y);
      grad.addColorStop(0, 'rgba(20,184,166,0)');
      grad.addColorStop(1, 'rgba(20,184,166,0.55)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(horiz ? x - tail : x, horiz ? y : y - tail);
      ctx.lineTo(x, y);
      ctx.stroke();
      ctx.fillStyle = 'rgba(20,184,166,0.8)';
      ctx.beginPath();
      ctx.arc(x, y, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  return <canvas ref={ref} aria-hidden="true" className={canvasClass} />;
}

/** Golden Ember: warm particles rising with sway + bokeh. */
export function EmberBackground(_props: HeroBackgroundProps) {
  const ref = useCanvas((ctx, w, h, t) => {
    const glow = ctx.createRadialGradient(w / 2, h * 1.05, 0, w / 2, h * 1.05, w * 0.75);
    glow.addColorStop(0, 'rgba(245,158,11,0.14)');
    glow.addColorStop(1, 'rgba(245,158,11,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) {
      const speed = 12 + rnd(i + 11) * 30;
      const y = h + 20 - ((rnd(i) * (h + 60) + t * speed) % (h + 60));
      const x = rnd(i + 300) * w + Math.sin(t * 0.6 + i * 1.7) * (10 + rnd(i) * 22);
      const big = i % 11 === 0;
      const r = big ? 5 + rnd(i) * 7 : 0.8 + rnd(i + 5) * 2.1;
      const fade = Math.min(1, (h - y) / 90 + 0.25) * Math.min(1, y / 70 + 0.2);
      ctx.globalAlpha = (big ? 0.10 : 0.55) * Math.max(0, fade);
      ctx.fillStyle = i % 5 === 0 ? '#FDE68A' : '#F59E0B';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  });
  return <canvas ref={ref} aria-hidden="true" className={canvasClass} />;
}

/** Winter: layered snowfall — far dust, mid flakes, near soft bokeh. */
export function WinterSnowBackground(_props: HeroBackgroundProps) {
  const ref = useCanvas((ctx, w, h, t) => {
    const glow = ctx.createRadialGradient(w / 2, h * 0.26, 0, w / 2, h * 0.26, w * 0.72);
    glow.addColorStop(0, 'rgba(125,211,252,0.16)');
    glow.addColorStop(0.6, 'rgba(186,230,253,0.06)');
    glow.addColorStop(1, 'rgba(186,230,253,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
    const layers = [
      { n: 90, rMin: 0.5, rMax: 1.2, speed: 12, alpha: 0.35 },
      { n: 60, rMin: 1.2, rMax: 2.4, speed: 24, alpha: 0.65 },
      { n: 16, rMin: 4, rMax: 9, speed: 38, alpha: 0.10 },
    ];
    layers.forEach((layer, li) => {
      for (let i = 0; i < layer.n; i++) {
        const seed = i * 17 + li * 1000;
        const r = layer.rMin + rnd(seed) * (layer.rMax - layer.rMin);
        const y = ((rnd(seed + 3) * (h + 40) + t * layer.speed * (0.7 + rnd(seed + 4) * 0.6)) % (h + 40)) - 20;
        const x = rnd(seed + 7) * w + Math.sin(t * 0.5 + seed) * (8 + li * 9);
        ctx.globalAlpha = layer.alpha * (0.6 + rnd(seed + 9) * 0.4);
        ctx.fillStyle = li === 0 ? '#E0F2FE' : '#FFFFFF';
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    ctx.globalAlpha = 1;
  });
  return <canvas ref={ref} aria-hidden="true" className={canvasClass} />;
}

/** Sunrise: layered dawn gradient, soft sun arc, horizon glow. No cartoon rays. */
export function SunriseBackground(_props: HeroBackgroundProps) {
  const ref = useCanvas((ctx, w, h, t) => {
    const cx = w / 2;
    const horizon = h * 0.86;
    const breathe = (Math.sin(t * 0.07) + 1) / 2;
    const sunR = Math.min(w, h) * (0.30 + breathe * 0.015);
    const sunY = horizon + sunR * 0.42;

    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, 'rgba(99,102,241,0.07)');
    sky.addColorStop(0.45, 'rgba(236,72,153,0.08)');
    sky.addColorStop(0.75, 'rgba(249,115,22,0.13)');
    sky.addColorStop(1, 'rgba(251,191,36,0.16)');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Concentric dawn arcs
    for (let i = 5; i >= 1; i--) {
      ctx.beginPath();
      ctx.arc(cx, sunY, sunR + i * Math.min(w, h) * 0.085, Math.PI, Math.PI * 2);
      ctx.strokeStyle = `rgba(251,146,60,${0.05 + (5 - i) * 0.018})`;
      ctx.lineWidth = Math.min(w, h) * 0.055;
      ctx.stroke();
    }
    // Sun disc (soft gradient, clipped by horizon fade below)
    const disc = ctx.createLinearGradient(0, sunY - sunR, 0, sunY + sunR);
    disc.addColorStop(0, 'rgba(253,230,138,0.95)');
    disc.addColorStop(0.6, 'rgba(251,146,60,0.85)');
    disc.addColorStop(1, 'rgba(249,115,22,0.55)');
    ctx.fillStyle = disc;
    ctx.beginPath();
    ctx.arc(cx, sunY, sunR, 0, Math.PI * 2);
    ctx.fill();
    // Horizon glow band
    const band = ctx.createLinearGradient(0, horizon - 60, 0, h);
    band.addColorStop(0, 'rgba(251,191,36,0)');
    band.addColorStop(1, 'rgba(251,191,36,0.20)');
    ctx.fillStyle = band;
    ctx.fillRect(0, horizon - 60, w, h - horizon + 60);
  });
  return <canvas ref={ref} aria-hidden="true" className={canvasClass} />;
}
