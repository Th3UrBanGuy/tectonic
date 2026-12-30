import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowUpRight, Sparkles } from 'lucide-react';
import { useSiteData } from '../context/SiteDataContext';
import type { SiteProduct } from '../types/siteContent';

/* Every phone is EXACTLY the same size, every product, every screen. */
function PhoneMockup({ product }: { product: SiteProduct }) {
  const rows = (product.highlights.length ? product.highlights : [product.tagline]).slice(0, 3);
  return (
    <div data-product-phone aria-hidden="true" className="relative flex h-[222px] w-[110px] shrink-0 flex-col overflow-hidden rounded-[24px] border-[5px] border-black/85 bg-white shadow-[0_24px_48px_rgba(0,0,0,0.35)]">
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
  const focus = Math.max(0, 1 - Math.abs(offset));
  return (
    <article
      className="relative flex h-[462px] w-[min(76vw,300px)] shrink-0 flex-col overflow-hidden rounded-[26px] text-white shadow-[0_32px_70px_rgba(0,0,0,0.28)] will-change-transform sm:h-[482px] sm:w-[324px]"
      style={{
        background: `linear-gradient(155deg, ${product.accentColor} 0%, ${product.accentColor}cc 55%, #0b1220 140%)`,
        transform: reduceMotion ? undefined : `translateY(${(1 - focus) * 12}px)`,
        opacity: 0.72 + focus * 0.28,
      }}
    >
      <div aria-hidden="true" className="pointer-events-none absolute -top-16 -right-16 h-44 w-44 rounded-full bg-white/15 blur-3xl" />
      <div className="relative flex justify-center pt-6">
        <div className={reduceMotion ? '' : 'tc-float'}>
          <PhoneMockup product={product} />
        </div>
      </div>
      <div className="relative flex flex-1 flex-col items-center px-6 pt-5 pb-6 text-center">
        <h3 className="font-['Michroma',sans-serif] text-[21px] leading-tight font-normal tracking-[0.02em] uppercase [-webkit-text-stroke:0.45px_currentColor] [paint-order:stroke_fill]">{product.name}</h3>
        {product.tagline && <p className="mt-2 line-clamp-2 text-[13.5px] leading-snug font-medium text-white/95">{product.tagline}</p>}
        {solves && solves !== product.tagline && <p className="mt-1.5 line-clamp-2 text-[12.5px] leading-snug text-white/75">{solves}</p>}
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
  const [shift, setShift] = useState(0);

  useEffect(() => {
    if (reduceMotion || count < 2) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const outer = outerRef.current;
      const track = trackRef.current;
      if (!outer || !track) return;
      const rect = outer.getBoundingClientRect();
      const scrollable = Math.max(1, outer.offsetHeight - window.innerHeight);
      const p = Math.min(1, Math.max(0, -rect.top / scrollable));
      setProgress(p);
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
      <h2 id="products-heading" className="mt-2 font-['Michroma',sans-serif] text-[clamp(26px,4.6vw,52px)] leading-[1.06] font-normal tracking-[0.045em] text-[var(--tc-ink)] uppercase [-webkit-text-stroke:0.8px_currentColor] [paint-order:stroke_fill]">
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
      <div className="sticky top-0 flex h-[100dvh] flex-col justify-center overflow-hidden py-6">
        {heading}
        <div className="mt-6 sm:mt-8">
          <motion.div
            ref={trackRef}
            className="flex w-max items-stretch gap-5 pr-[max(1rem,calc(50vw-162px))] pl-[max(1rem,calc(50vw-150px))] will-change-transform sm:pl-[max(1.5rem,calc(50vw-162px))]"
            style={{ x: -progress * shift }}
          >
            {visible.map((p, i) => (
              <ProductCard key={p.id} product={p} offset={progress * (count - 1) - i} reduceMotion={false} />
            ))}
          </motion.div>
        </div>
        <div className="mt-6 flex items-center justify-center gap-2" aria-hidden="true">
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
