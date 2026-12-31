import { motion, useReducedMotion } from 'motion/react';
import { ArrowUpRight, Check, Sparkles } from 'lucide-react';
import { useSiteData } from '../context/SiteDataContext';
import type { SiteProduct } from '../types/siteContent';

function productBadgeClasses(status: string): string {
  const normalized = status.toLowerCase();
  if (normalized.includes('soon') || normalized.includes('beta') || normalized.includes('upcoming')) {
    return 'text-[var(--tc-accent-text)]';
  }
  return 'text-emerald-600';
}

/**
 * One premium visual panel per product — no screenshots, no phone
 * mockups (owner, 2027-01-01). Admin image/logo if set (single image,
 * object-contain, never cropped); otherwise a glass monogram medallion
 * + wordmark lockup on a dark accent-glow backdrop.
 */
function ProductVisual({ product }: { product: SiteProduct }) {
  const accent = product.accentColor;
  return (
    <div
      aria-hidden="true"
      className="relative -mx-5 -mt-5 mb-5 aspect-[16/10] overflow-hidden sm:-mx-6 sm:-mt-6"
      style={{
        background: [
          `radial-gradient(120% 90% at 50% 0%, color-mix(in srgb, ${accent} 62%, transparent) 0%, transparent 58%)`,
          `linear-gradient(158deg, color-mix(in srgb, ${accent} 46%, #0a0f1a) 0%, #0a0f1a 72%)`,
        ].join(', '),
      }}
    >
      {/* subtle grid */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.55]"
        style={{
          backgroundImage:
            'linear-gradient(rgba(255,255,255,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.045) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
          maskImage: 'radial-gradient(85% 85% at 50% 45%, black 30%, transparent 100%)',
          WebkitMaskImage: 'radial-gradient(85% 85% at 50% 45%, black 30%, transparent 100%)',
        }}
      />
      {/* concentric rings behind the medallion */}
      <div className="pointer-events-none absolute top-1/2 left-1/2 h-56 w-56 -translate-x-1/2 -translate-y-[58%] rounded-full border border-white/10" />
      <div className="pointer-events-none absolute top-1/2 left-1/2 h-40 w-40 -translate-x-1/2 -translate-y-[62%] rounded-full border border-white/[0.14]" />
      {/* accent glow */}
      <div
        className="pointer-events-none absolute top-1/2 left-1/2 h-36 w-36 -translate-x-1/2 -translate-y-[70%] rounded-full opacity-60 blur-3xl transition-opacity duration-500 group-hover:opacity-95"
        style={{ backgroundColor: accent }}
      />
      {/* diagonal sheen */}
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(115deg,transparent_30%,rgba(255,255,255,0.09)_45%,transparent_60%)]" />

      <div className="relative flex h-full flex-col items-center justify-center px-6 py-6 transition-transform duration-500 [transition-timing-function:var(--tc-ease)] group-hover:scale-[1.035]">
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt=""
            loading="lazy"
            decoding="async"
            className="max-h-[86%] max-w-[82%] object-contain drop-shadow-[0_18px_36px_rgba(0,0,0,0.45)]"
          />
        ) : (
          <>
            <div
              className="tc-float relative flex h-24 w-24 items-center justify-center overflow-hidden rounded-[30%] border border-white/30 shadow-[0_24px_48px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.45)] sm:h-28 sm:w-28"
              style={{
                background: `linear-gradient(150deg, color-mix(in srgb, ${accent} 78%, white) 0%, ${accent} 48%, color-mix(in srgb, ${accent} 58%, black) 100%)`,
              }}
            >
              <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(160deg,rgba(255,255,255,0.38)_0%,transparent_46%)]" />
              <span className="relative font-['Michroma',sans-serif] text-[42px] leading-none text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.35)] sm:text-[48px]">
                {product.name.slice(0, 1).toUpperCase()}
              </span>
            </div>
            <div className="mt-5 text-center font-['Michroma',sans-serif] text-[15px] tracking-[0.3em] text-white uppercase [text-indent:0.3em] sm:text-base">
              {product.name}
            </div>
            <div
              className="mt-3 h-px w-16"
              style={{ background: `linear-gradient(90deg, transparent, ${accent}, transparent)` }}
            />
          </>
        )}
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-black/30 to-transparent" />
    </div>
  );
}

function ProductCard({ product, index }: { product: SiteProduct; index: number }) {
  const reduceMotion = useReducedMotion();
  const isLive = Boolean(product.liveUrl);
  const solves = product.description || '';

  return (
    <motion.article
      data-product-card
      initial={reduceMotion ? false : { opacity: 0, y: 28 }}
      whileInView={reduceMotion ? undefined : { opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ type: 'spring', stiffness: 110, damping: 24, delay: index * 0.08 }}
      style={{ borderRadius: 'var(--tc-radius)', borderTopColor: product.accentColor }}
      className="group flex h-full flex-col overflow-hidden border border-t-[3px] border-[var(--tc-border)] bg-[var(--tc-card)] p-5 text-left shadow-sm transition-[transform,box-shadow,border-color] duration-300 [transition-timing-function:var(--tc-ease)] hover:-translate-y-1 hover:border-[var(--tc-accent)] hover:shadow-lg sm:p-6"
    >
      <ProductVisual product={product} />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border border-[var(--tc-border)] bg-[var(--tc-bg)] px-2.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider uppercase ${productBadgeClasses(product.status)}`}
        >
          <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${isLive ? 'bg-emerald-500' : 'bg-amber-500'}`} />
          {product.status || 'Live'}
        </span>
        {(product.category || product.accessModel) && (
          <span className="font-mono text-[10px] tracking-[0.08em] text-[var(--tc-muted)] uppercase">
            {[product.category, product.accessModel].filter(Boolean).join(' · ')}
          </span>
        )}
      </div>

      <h3 className="mt-4 font-['Michroma',sans-serif] text-[20px] leading-[1.12] font-normal tracking-[0.02em] text-[var(--tc-ink)] uppercase [-webkit-text-stroke:0.55px_currentColor] [paint-order:stroke_fill] sm:text-[24px]">
        {product.name}
      </h3>

      {product.tagline && <p className="mt-2 text-sm leading-relaxed font-medium text-[var(--tc-ink)] opacity-90">{product.tagline}</p>}

      {solves && solves !== product.tagline && <p className="mt-2 text-sm leading-relaxed text-[var(--tc-muted)]">{solves}</p>}

      {product.pricingLabel && (
        <div className="mt-4 border-t border-[var(--tc-border)] pt-4">
          <span className="font-mono text-[11px] font-semibold tracking-[0.06em] text-[var(--tc-ink)] uppercase">{product.pricingLabel}</span>
        </div>
      )}

      {product.highlights.length > 0 && (
        <ul className="mt-3 space-y-1.5">
          {product.highlights.map((highlight, i) => (
            <li key={`${product.id}-highlight-${i}`} className="flex items-start gap-2 text-xs leading-relaxed text-[var(--tc-muted)]">
              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" style={{ color: product.accentColor }} aria-hidden="true" />
              <span>{highlight}</span>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-auto pt-5">
        {isLive ? (
          <a
            href={product.liveUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-[var(--tc-ink)] px-5 py-2 font-mono text-[11.5px] font-bold text-[var(--tc-bg)] transition-[transform,background-color,color] duration-200 [transition-timing-function:var(--tc-ease)] hover:scale-[1.04] hover:bg-[var(--tc-accent)] hover:text-white active:scale-95"
          >
            Open {product.name}
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        ) : (
          <span className="inline-flex min-h-[42px] items-center rounded-full border border-[var(--tc-border)] px-5 py-2 font-mono text-[11.5px] font-bold text-[var(--tc-muted)]">
            {product.status || 'Coming Soon'}
          </span>
        )}
      </div>
    </motion.article>
  );
}

/**
 * Products as separate side-by-side cards (owner's preferred layout,
 * restored 2027-01-01 — the sticky rail felt odd). Driven by
 * public.products (admin editable); only featured rows are shown.
 * 1 product centres, 2 sit side by side, 3+ wrap in a 3-column grid.
 */
export function ProductsSection() {
  const { products } = useSiteData();
  const visible = (products || []).filter((p) => p.featured !== false);

  if (visible.length === 0) return null;

  const gridClass =
    visible.length === 1
      ? 'max-w-[560px]'
      : visible.length === 2
        ? 'max-w-[1040px] md:grid-cols-2'
        : 'max-w-[1200px] md:grid-cols-2 lg:grid-cols-3';

  return (
    <section
      id="products"
      aria-labelledby="products-heading"
      className="relative overflow-x-clip border-b border-[var(--tc-border)] bg-[var(--tc-bg)] py-14 transition-colors duration-300 sm:py-20"
    >
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
        <div className="text-center">
          <p className="inline-flex items-center gap-2 font-mono text-[11px] tracking-[0.12em] text-[var(--tc-muted)] uppercase">
            <Sparkles className="h-3.5 w-3.5 text-[var(--tc-accent)]" aria-hidden="true" />
            Tectonic Ecosystem
          </p>
          <h2
            id="products-heading"
            className="mt-2 font-['Michroma',sans-serif] text-[clamp(24px,3.6vw,40px)] leading-[1.06] font-normal tracking-[0.045em] text-[var(--tc-ink)] uppercase [-webkit-text-stroke:0.8px_currentColor] [paint-order:stroke_fill]"
          >
            PRODUCTS
          </h2>
        </div>

        <div className={`mx-auto mt-10 grid items-stretch gap-5 ${gridClass}`}>
          {visible.map((product, i) => (
            <ProductCard key={product.id} product={product} index={i} />
          ))}
        </div>
      </div>
    </section>
  );
}
