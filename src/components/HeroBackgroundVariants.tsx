import { useEffect, useRef } from 'react';
import type { HeroBackgroundProps } from './HeroBackground';

/**
 * Seasonal hero background variants, registered in HeroBackground.tsx.
 * Both are canvas-light, respect prefers-reduced-motion, and sit behind
 * the wordmark (z-[2], below the spiral's z-[3] layer).
 */

function useCanvas(draw: (ctx: CanvasRenderingContext2D, w: number, h: number, t: number) => void) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    let running = true;
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);
    const frame = (now: number) => {
      if (!running) return;
      const rect = canvas.getBoundingClientRect();
      ctx.clearRect(0, 0, rect.width, rect.height);
      draw(ctx, rect.width, rect.height, now / 1000);
      if (!reduced) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return ref;
}

/** Winter: gentle snowfall drifting over a soft icy glow. */
export function WinterSnowBackground(_props: HeroBackgroundProps) {
  const flakes = useRef(
    Array.from({ length: 130 }, (_, i) => ({
      seed: i * 137.5,
      size: 1 + ((i * 7) % 10) / 3.2,
      speed: 14 + ((i * 11) % 26),
      sway: 8 + ((i * 5) % 22),
    })),
  );
  const ref = useCanvas((ctx, w, h, t) => {
    const glow = ctx.createRadialGradient(w / 2, h * 0.32, 0, w / 2, h * 0.32, w * 0.7);
    glow.addColorStop(0, 'rgba(125, 211, 252, 0.20)');
    glow.addColorStop(1, 'rgba(125, 211, 252, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    for (const flake of flakes.current) {
      const x = ((flake.seed * 7.13) % (w + 40)) - 20 + Math.sin(t * 0.7 + flake.seed) * flake.sway;
      const y = ((flake.seed * 3.71 + t * flake.speed) % (h + 30)) - 15;
      ctx.globalAlpha = 0.35 + (flake.size / 4.2) * 0.6;
      ctx.beginPath();
      ctx.arc(x, y, flake.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  });
  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[2] h-full w-full"
    />
  );
}

/** Sunrise: a warm sun rising behind the wordmark with slow rays. */
export function SunriseBackground(_props: HeroBackgroundProps) {
  const ref = useCanvas((ctx, w, h, t) => {
    const cx = w / 2;
    const horizon = h * 0.78;
    const rise = (Math.sin(t * 0.08) + 1) / 2; // slow breathing rise
    const sunY = horizon - h * (0.1 + rise * 0.14);
    const sunR = Math.min(w, h) * 0.16;

    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, 'rgba(251, 191, 36, 0.10)');
    sky.addColorStop(0.55, 'rgba(249, 115, 22, 0.14)');
    sky.addColorStop(1, 'rgba(219, 39, 119, 0.10)');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Rays
    ctx.save();
    ctx.translate(cx, sunY);
    ctx.rotate(t * 0.01);
    for (let i = 0; i < 12; i++) {
      ctx.rotate(Math.PI / 6);
      const ray = ctx.createLinearGradient(0, 0, Math.max(w, h) * 0.75, 0);
      ray.addColorStop(0, 'rgba(251, 191, 36, 0.16)');
      ray.addColorStop(1, 'rgba(251, 191, 36, 0)');
      ctx.fillStyle = ray;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.max(w, h) * 0.75, -14);
      ctx.lineTo(Math.max(w, h) * 0.75, 14);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Sun disc + halo
    const halo = ctx.createRadialGradient(cx, sunY, 0, cx, sunY, sunR * 3.2);
    halo.addColorStop(0, 'rgba(253, 224, 71, 0.55)');
    halo.addColorStop(0.4, 'rgba(249, 115, 22, 0.28)');
    halo.addColorStop(1, 'rgba(249, 115, 22, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, sunY, sunR * 3.2, 0, Math.PI * 2);
    ctx.fill();

    const disc = ctx.createLinearGradient(0, sunY - sunR, 0, sunY + sunR);
    disc.addColorStop(0, '#FDE68A');
    disc.addColorStop(1, '#F97316');
    ctx.fillStyle = disc;
    ctx.beginPath();
    ctx.arc(cx, sunY, sunR, 0, Math.PI * 2);
    ctx.fill();
  });
  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[2] h-full w-full"
    />
  );
}
