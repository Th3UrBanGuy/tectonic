import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, Sparkles } from 'lucide-react';
import { useSiteData } from '../context/SiteDataContext';
import type { SiteProduct } from '../types/siteContent';

const ROTATE_MS = 6000;

function PhoneMockup({ product, back = false }: { product: SiteProduct; back?: boolean }) {
  const rows = (product.highlights.length ? product.highlights : [product.tagline]).slice(0, 3);
  return (
    <div aria-hidden="true" className={`relative flex h-[258px] w-[126px] shrink-0 flex-col overflow-hidden rounded-[26px] border-[5px] border-black/85 bg-white shadow-[0_30px_60px_rgba(0,0,0,0.35)] sm:h-[340px] sm:w-[166px] sm:rounded-[30px] ${back ? 'mt-8 -rotate-6 opacity-95 sm:mt-10' : 'z-10 rotate-3'}`}>
      <div className="mx-auto mt-1.5 h-3.5 w-14 rounded-full bg-black/85" />
      {product.imageUrl ? (
        <img src={product.imageUrl} alt="" loading="lazy" className={`mt-1.5 min-h-0 w-full flex-1 bg-white object-contain ${back ? 'opacity-90' : ''}`} />
      ) : (
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden px-3 pt-2 pb-3 sm:px-4 sm:pb-4">
          <div className="flex items-center gap-1.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg text-[11px] font-bold text-white" style={{ backgroundColor: product.accentColor }}>{product.name.slice(0, 1)}</span>
            <span className="truncate text-[11px] font-bold text-black">{product.name}</span>
          </div>
          <div className="mt-2.5 rounded-xl p-2.5 text-white sm:mt-3 sm:p-3" style={{ backgroundColor: product.accentColor }}>
            <div className="text-[8px] uppercase tracking-wider opacity-80">{product.category || product.status}</div>
            <div className="mt-0.5 line-clamp-2 text-[11px] font-semibold leading-snug">{back ? product.pricingLabel || product.status : product.tagline}</div>
          </div>
          <div className="mt-2 space-y-1.5 sm:mt-2.5">
            {rows.map((r, i) => (
              <div key={i} className="flex items-start gap-1.5 rounded-lg bg-black/[0.04] px-2 py-1 sm:py-1.5">
                <span className="mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: product.accentColor }} />
                <span className="line-clamp-2 text-[9px] leading-snug text-black/70">{r}</span>
              </div>
            ))}
          </div>
          <div className="mt-auto rounded-full py-1.5 text-center text-[9px] font-bold text-white" style={{ backgroundColor: product.accentColor }}>{product.status}</div>
        </div>
      )}
    </div>
  );
}

/**
 * Animated product stage: one product owns the stage at a time (like the
 * project deck / client panels). Auto-rotates, swipe / arrows / selector
 * pills switch it, phones parallax with the pointer, colour field morphs
 * to the product accent. Data: public.products (admin editable).
 */
export function ProductsSection() {
  const { products } = useSiteData();
  const reduceMotion = useReducedMotion();
  const visible = (products || []).filter((p) => p.featured !== false);
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [paused, setPaused] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const sectionRef = useRef<HTMLElement | null>(null);
  const touchX = useRef<number | null>(null);

  const count = visible.length;
  const active = visible[Math.min(index, Math.max(count - 1, 0))];

  const go = useCallback((next: number, dir?: number) => {
    if (count === 0) return;
    setDirection(dir ?? (next > index ? 1 : -1));
    setIndex(((next % count) + count) % count);
  }, [count, index]);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => { if (entries.some((e) => e.isIntersecting)) setRevealed(true); },
      { threshold: 0.12 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (paused || reduceMotion || count < 2 || !revealed) return;
    const t = window.setTimeout(() => go(index + 1, 1), ROTATE_MS);
    return () => window.clearTimeout(t);
  }, [paused, reduceMotion, count, revealed, index, go]);

  if (!active) return null;
  const isLive = Boolean(active.liveUrl);

  const onPointerMove = (e: React.PointerEvent) => {
    if (reduceMotion) return;
    const r = e.currentTarget.getBoundingClientRect();
    setTilt({ x: ((e.clientX - r.left) / r.width - 0.5) * 2, y: ((e.clientY - r.top) / r.height - 0.5) * 2 });
  };

  return (
    <section
      id="products"
      ref={sectionRef}
      aria-labelledby="products-heading"
      className="relative overflow-x-clip border-b border-[var(--tc-border)] bg-[var(--tc-bg)] py-12 transition-colors duration-300 sm:py-24"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => { setPaused(false); setTilt({ x: 0, y: 0 }); }}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 24 }}
          animate={revealed ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="text-center"
        >
          <p className="inline-flex items-center gap-2 font-mono text-[11px] tracking-[0.12em] text-[var(--tc-muted)] uppercase">
            <Sparkles className="h-3.5 w-3.5 text-[var(--tc-accent)]" aria-hidden="true" />
            Subscription Products · From the Tectonic Ecosystem
          </p>
          <h2 id="products-heading" className="mt-3 text-xl font-semibold tracking-tight text-[var(--tc-ink)] sm:text-[26px]">
            Built for Everyone
            <span className="mt-2 block font-['Michroma',sans-serif] text-[clamp(28px,4.6vw,60px)] leading-[1.06] font-normal tracking-[0.045em] text-[var(--tc-ink)] uppercase [-webkit-text-stroke:0.8px_currentColor] [paint-order:stroke_fill]">
              PRODUCTS
            </span>
          </h2>
        </motion.div>

        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 40, scale: 0.98 }}
          animate={revealed ? { opacity: 1, y: 0, scale: 1 } : {}}
          transition={{ duration: 0.85, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
          className="relative mx-auto mt-8 max-w-[1040px] overflow-hidden rounded-[28px] sm:mt-10 sm:rounded-[32px] text-white shadow-[0_40px_90px_rgba(0,0,0,0.28)]"
          onPointerMove={onPointerMove}
          onTouchStart={(e) => { touchX.current = e.touches[0].clientX; setPaused(true); }}
          onTouchEnd={(e) => {
            const start = touchX.current;
            touchX.current = null;
            setPaused(false);
            if (start === null) return;
            const dx = e.changedTouches[0].clientX - start;
            if (Math.abs(dx) > 48) go(index + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
          }}
        >
          {/* Morphing colour field */}
          <AnimatePresence>
            <motion.div
              key={active.id}
              aria-hidden="true"
              className="absolute inset-0"
              style={{ background: `linear-gradient(150deg, ${active.accentColor} 0%, ${active.accentColor}cc 52%, #0b1220 135%)` }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.8 }}
            />
          </AnimatePresence>
          <div aria-hidden="true" className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-white/15 blur-3xl" />
          <div aria-hidden="true" className="pointer-events-none absolute -bottom-32 -left-16 h-72 w-72 rounded-full bg-black/25 blur-3xl" />
          <AnimatePresence mode="wait">
            <motion.span
              key={`ghost-${active.id}`}
              aria-hidden="true"
              className="pointer-events-none absolute -top-4 right-4 font-['Michroma',sans-serif] text-[76px] leading-none font-bold text-white/10 select-none sm:text-[160px]"
              initial={reduceMotion ? false : { opacity: 0, x: 40 * direction }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -40 * direction }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            >
              {String(index + 1).padStart(2, '0')}
            </motion.span>
          </AnimatePresence>

          <div className="relative grid items-center gap-1 px-5 pt-8 pb-6 sm:px-10 md:grid-cols-[1.05fr_1fr] md:gap-6 md:py-12">
            {/* Copy */}
            <AnimatePresence mode="wait">
              <motion.div
                key={`copy-${active.id}`}
                initial={reduceMotion ? false : { opacity: 0, x: 44 * direction }}
                animate={{ opacity: 1, x: 0 }}
                exit={reduceMotion ? undefined : { opacity: 0, x: -44 * direction }}
                transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                className="order-2 text-center md:order-1 md:text-left"
              >
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-black/25 px-3 py-1 font-mono text-[10px] font-semibold tracking-wider uppercase backdrop-blur-md">
                  <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${isLive ? 'bg-emerald-400' : 'bg-amber-400'}`} />
                  {active.status || 'Live'}
                  {(active.category || active.accessModel) && (
                    <span className="opacity-70">· {[active.category, active.accessModel].filter(Boolean).join(' · ')}</span>
                  )}
                </span>
                <h3 className="mt-4 font-['Michroma',sans-serif] text-[27px] leading-[1.1] font-normal tracking-[0.02em] uppercase [-webkit-text-stroke:0.55px_currentColor] [paint-order:stroke_fill] sm:text-[42px]">
                  {active.name}
                </h3>
                {active.tagline && <p className="mx-auto mt-3 max-w-[46ch] md:mx-0 text-[15px] font-medium leading-relaxed text-white/95">{active.tagline}</p>}
                {active.description && <p className="mx-auto mt-2 max-w-[52ch] md:mx-0 text-sm leading-relaxed text-white/75">{active.description}</p>}
                {active.highlights.length > 0 && (
                  <ul className="mx-auto mt-5 max-w-[340px] space-y-2 text-left md:mx-0 md:max-w-none">
                    {active.highlights.slice(0, 4).map((h, i) => (
                      <motion.li
                        key={`${active.id}-h-${i}`}
                        initial={reduceMotion ? false : { opacity: 0, x: 18 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.15 + i * 0.08, duration: 0.4 }}
                        className="flex items-start gap-2 text-[13px] leading-relaxed text-white/90"
                      >
                        <span className="mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full bg-white/20">
                          <Check className="h-3 w-3" aria-hidden="true" />
                        </span>
                        <span>{h}</span>
                      </motion.li>
                    ))}
                  </ul>
                )}
                <div className="mt-6 flex flex-wrap items-center justify-center gap-3 md:justify-start">
                  {isLive && (
                    <a
                      href={active.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-white px-5 py-2 font-mono text-[11.5px] font-bold text-black transition-transform hover:scale-[1.04] active:scale-95"
                    >
                      Open {active.name}
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  )}
                  {active.pricingLabel && (
                    <span className="font-mono text-[11px] font-semibold tracking-[0.06em] uppercase text-white/85">{active.pricingLabel}</span>
                  )}
                </div>
              </motion.div>
            </AnimatePresence>

            {/* Phones with parallax */}
            <div className="order-1 flex justify-center md:order-2" style={{ perspective: 900 }}>
              <AnimatePresence mode="wait">
                <motion.div
                  key={`phones-${active.id}`}
                  initial={reduceMotion ? false : { opacity: 0, x: 70 * direction, rotate: 4 * direction }}
                  animate={{ opacity: 1, x: 0, rotate: 0 }}
                  exit={reduceMotion ? undefined : { opacity: 0, x: -70 * direction, rotate: -4 * direction }}
                  transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                >
                  <motion.div
                    animate={reduceMotion ? undefined : { rotateY: tilt.x * 7, rotateX: tilt.y * -5, x: tilt.x * 10, y: tilt.y * 6 }}
                    transition={{ type: 'spring', stiffness: 120, damping: 16 }}
                    className="flex items-start -space-x-6 sm:-space-x-8"
                  >
                    <div className={reduceMotion ? '' : 'tc-float'} style={{ animationDelay: '-2.4s' }}>
                      <PhoneMockup product={active} back />
                    </div>
                    <div className={reduceMotion ? '' : 'tc-float'}>
                      <PhoneMockup product={active} />
                    </div>
                  </motion.div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          {/* Controls */}
          {count > 1 && (
            <div className="relative flex items-center justify-between gap-3 px-5 pb-6 sm:px-10 sm:pb-7">
              <div className="flex min-w-0 flex-1 flex-nowrap items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:flex-wrap sm:overflow-visible sm:pb-0" role="tablist" aria-label="Products">
                {visible.map((p, i) => (
                  <button
                    key={p.id}
                    type="button"
                    role="tab"
                    aria-selected={i === index}
                    onClick={() => go(i)}
                    className={`relative min-h-[40px] cursor-pointer overflow-hidden rounded-full border px-4 py-1.5 font-mono text-[11px] font-semibold whitespace-nowrap transition-all active:scale-95 ${
                      i === index ? 'border-white bg-white text-black' : 'border-white/35 bg-black/20 text-white backdrop-blur-md hover:border-white/70'
                    }`}
                  >
                    {p.name}
                    {i === index && !paused && !reduceMotion && (
                      <motion.span
                        key={`progress-${index}`}
                        aria-hidden="true"
                        className="absolute bottom-0 left-0 h-[3px] bg-black/70"
                        initial={{ width: '0%' }}
                        animate={{ width: '100%' }}
                        transition={{ duration: ROTATE_MS / 1000, ease: 'linear' }}
                      />
                    )}
                  </button>
                ))}
              </div>
              <div className="hidden shrink-0 gap-2 sm:flex">
                <button type="button" aria-label="Previous product" onClick={() => go(index - 1, -1)} className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-white/35 bg-black/20 text-white backdrop-blur-md transition-all hover:bg-white hover:text-black active:scale-90">
                  <ArrowLeft className="h-4.5 w-4.5" aria-hidden="true" />
                </button>
                <button type="button" aria-label="Next product" onClick={() => go(index + 1, 1)} className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-white/35 bg-black/20 text-white backdrop-blur-md transition-all hover:bg-white hover:text-black active:scale-90">
                  <ArrowRight className="h-4.5 w-4.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </section>
  );
}
