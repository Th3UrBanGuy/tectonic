import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowUpRight, Sparkles } from 'lucide-react';
import { useSiteData } from '../context/SiteDataContext';
import type { SiteProduct } from '../types/siteContent';

/* Every phone is EXACTLY the same size, every product, every screen. */
function PhoneMockup({ product }: { product: SiteProduct }) {
  const rows = (product.highlights.length ? product.highlights : [product.tagline]).slice(0, 3);
  return (
    <div data-product-phone aria-hidden="true" className="relative flex aspect-[98/198] h-[min(196px,26dvh)] sm:h-[min(216px,29dvh)] shrink-0 flex-col overflow-hidden rounded-[24px] border-[5px] border-black/85 bg-white shadow-[0_24px_48px_rgba(0,0,0,0.35)]">
      <div className="mx-auto mt-1.5 h-3 w-12 shrink-0 rounded-full bg-black/85" />
      {product.imageUrl ? (
        <img src={product.imageUrl} alt="" loading="lazy" className="mt-1 min-h-0 w-full flex-1 bg-white object-contain" />
      ) : (
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden px-2.5 pt-1.5 pb-2.5">
          <div className="flex items-center gap-1.5">
            <span className="flex h-6 w-6 items-center justify-center rounded-md text-[10px] font-bold text-white" style={{ backgroundColor: product.accentColor }}>{product.name.slice(0, 1)}</span>
            <span className="truncate text-[10px] font-bold text-black">{product.name}</span>
          </div>
          <div className="mt-2 rounded-lg p-2 text-white" style={{ backgroundColor: product.accentColor }}>
            <div className="line-clamp-2 text-[10px] leading-snug font-semibold">{product.tagline}</div>
          </div>
          <div className="mt-1.5 space-y-1">
            {rows.map((r, i) => (
              <div key={i} className="flex items-start gap-1 rounded-md bg-black/[0.04] px-1.5 py-1">
                <span className="mt-1 h-1 w-1 shrink-0 rounded-full" style={{ backgroundColor: product.accentColor }} />
                <span className="line-clamp-2 text-[8px] leading-snug text-black/70">{r}</span>
              </div>
            ))}
          </div>
          <div className="mt-auto rounded-full py-1 text-center text-[8px] font-bold text-white" style={{ backgroundColor: product.accentColor }}>{product.status}</div>
        </div>
      )}
    </div>
  );
}

function ProductCard({ product, offset, reduceMotion }: { product: SiteProduct; offset: number; reduceMotion: boolean }) {
  const solves = product.description || product.highlights[0] || '';
  // Distance from stage centre (0 = dead centre, 1 = one card away).
  // Smoothstep easing so growth feels premium: gentle at the edges,
  // swelling as the card arrives in front, shrinking as it leaves.
  const dist = Math.min(1, Math.abs(offset));
  const eased = dist * dist * (3 - 2 * dist);
  const focus = 1 - eased;
  const scale = 0.9 + focus * 0.13; // 1.03 centre → 0.90 sides (headroom: never clipped)
  const tilt = Math.max(-1, Math.min(1, offset)) * -7; // face the centre
  return (
    <article
      data-product-card
      data-focus={focus.toFixed(3)}
      className="relative flex h-[min(392px,54dvh)] w-[min(70vw,260px)] shrink-0 origin-center flex-col overflow-hidden rounded-[26px] text-white will-change-transform sm:h-[min(448px,60dvh)] sm:w-[292px]"
      style={{
        background: `linear-gradient(155deg, ${product.accentColor} 0%, ${product.accentColor}cc 55%, #0b1220 140%)`,
        transform: reduceMotion
          ? undefined
          : `perspective(1100px) translateY(${(1 - focus) * 14}px) rotateY(${tilt}deg) scale(${scale})`,
        opacity: reduceMotion ? 1 : 0.55 + focus * 0.45,
        filter: reduceMotion ? undefined : `saturate(${0.75 + focus * 0.35})`,
        boxShadow: `0 ${18 + focus * 26}px ${40 + focus * 44}px rgba(0,0,0,${0.16 + focus * 0.2})`,
        zIndex: Math.round(focus * 10),
      }}
    >
      <div aria-hidden="true" className="pointer-events-none absolute -top-16 -right-16 h-44 w-44 rounded-full bg-white/15 blur-3xl" />
      <div className="relative flex justify-center pt-4">
        <div className={reduceMotion ? '' : 'tc-float'}>
          <PhoneMockup product={product} />
        </div>
      </div>
      <div className="relative flex min-h-0 flex-1 flex-col items-center px-5 pt-3 pb-4 text-center">
        <h3 className="font-['Michroma',sans-serif] text-[19px] leading-tight font-normal tracking-[0.02em] uppercase [-webkit-text-stroke:0.45px_currentColor] [paint-order:stroke_fill]">{product.name}</h3>
        {product.tagline && <p className="mt-2 line-clamp-3 text-[13.5px] leading-snug font-medium text-white/95">{product.tagline}</p>}
        {solves && solves !== product.tagline && <p className="mt-1.5 line-clamp-3 text-[12.5px] leading-snug text-white/75">{solves}</p>}
        <div className="mt-auto pt-4">
          {product.liveUrl ? (
            <a href={product.liveUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-white px-6 py-2 font-mono text-[11.5px] font-bold text-black transition-transform hover:scale-[1.04] active:scale-95">
              Open
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          ) : (
            <span className="inline-flex min-h-[42px] items-center rounded-full border border-white/40 px-6 py-2 font-mono text-[11.5px] font-bold text-white/85">{product.status || 'Coming Soon'}</span>
          )}
        </div>
      </div>
    </article>
  );
}

/**
 * Sticky horizontal product rail: the section sticks, vertical scroll
 * drives the cards sideways (phone + PC, same code). Small cards,
 * identical phone size, minimal text: name, tagline, what it solves, Open.
 */
export function ProductsSection() {
  const { products } = useSiteData();
  const reduceMotion = useReducedMotion();
  const visible = (products || []).filter((p) => p.featured !== false);
  const count = visible.length;
  const outerRef = useRef<HTMLElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [progress, setProgress] = useState(0);
  const targetRef = useRef(0);
  const rafRef = useRef(0);
  const [shift, setShift] = useState(0);

  useEffect(() => {
    if (reduceMotion || count < 2) return;
    let raf = 0;
    const tick = () => {
      rafRef.current = 0;
      setProgress((cur) => {
        const diff = targetRef.current - cur;
        if (Math.abs(diff) < 0.0004) return targetRef.current;
        rafRef.current = requestAnimationFrame(tick);
        return cur + diff * 0.13;
      });
    };
    const update = () => {
      raf = 0;
      const outer = outerRef.current;
      const track = trackRef.current;
      if (!outer || !track) return;
      const rect = outer.getBoundingClientRect();
      const scrollable = Math.max(1, outer.offsetHeight - window.innerHeight);
      const p = Math.min(1, Math.max(0, -rect.top / scrollable));
      targetRef.current = p;
      if (!rafRef.current) rafRef.current = requestAnimationFrame(tick);
      setShift(Math.max(0, track.scrollWidth - window.innerWidth));
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) cancelAnimationFrame(raf);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [reduceMotion, count]);

  if (count === 0) return null;
  const activeIndex = Math.round(progress * (count - 1));

  const heading = (
    <div className="px-4 text-center">
      <p className="inline-flex items-center gap-2 font-mono text-[11px] tracking-[0.12em] text-[var(--tc-muted)] uppercase">
        <Sparkles className="h-3.5 w-3.5 text-[var(--tc-accent)]" aria-hidden="true" />
        Tectonic Ecosystem
      </p>
      <h2 id="products-heading" className="mt-2 font-['Michroma',sans-serif] text-[clamp(22px,3.2vw,34px)] leading-[1.06] font-normal tracking-[0.045em] text-[var(--tc-ink)] uppercase [-webkit-text-stroke:0.8px_currentColor] [paint-order:stroke_fill]">
        PRODUCTS
      </h2>
    </div>
  );

  if (reduceMotion || count < 2) {
    return (
      <section id="products" aria-labelledby="products-heading" className="relative overflow-x-clip border-b border-[var(--tc-border)] bg-[var(--tc-bg)] py-12 sm:py-16">
        {heading}
        <div className="mt-8 flex gap-5 overflow-x-auto px-4 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:justify-center">
          {visible.map((p) => <ProductCard key={p.id} product={p} offset={0} reduceMotion />)}
        </div>
      </section>
    );
  }

  return (
    <section
      id="products"
      ref={outerRef}
      aria-labelledby="products-heading"
      className="relative border-b border-[var(--tc-border)] bg-[var(--tc-bg)]"
      style={{ height: `calc(100dvh + ${(count - 1) * 62}dvh)` }}
    >
      <div className="sticky top-0 flex h-[100dvh] flex-col justify-center overflow-x-clip overflow-y-visible pt-[64px] pb-3">
        {heading}
        <div className="mt-5 sm:mt-6">
          <motion.div
            ref={trackRef}
            className="flex w-max items-stretch gap-5 pr-[calc(50vw-min(36vw,136px))] pl-[calc(50vw-min(36vw,136px))] will-change-transform sm:pr-[calc(50vw-146px)] sm:pl-[calc(50vw-146px)]"
            style={{ x: -progress * shift }}
          >
            {visible.map((p, i) => (
              <ProductCard key={p.id} product={p} offset={progress * (count - 1) - i} reduceMotion={false} />
            ))}
          </motion.div>
        </div>
        <div className="mt-3 flex items-center justify-center gap-2" aria-hidden="true">
          {visible.map((p, i) => (
            <span
              key={p.id}
              className="h-1.5 rounded-full transition-all duration-300"
              style={{
                width: i === activeIndex ? 26 : 8,
                backgroundColor: i === activeIndex ? p.accentColor : 'var(--tc-border)',
              }}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
