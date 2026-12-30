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


function PhoneMockup({ product, back = false }: { product: SiteProduct; back?: boolean }) {
  const rows = (product.highlights.length ? product.highlights : [product.tagline]).slice(0, 3);
  return (
    <div aria-hidden="true" className={`relative w-[118px] shrink-0 overflow-hidden rounded-[26px] border-[5px] border-black/85 bg-white shadow-[0_24px_48px_rgba(0,0,0,0.28)] sm:w-[138px] ${back ? 'mt-8 -rotate-6 opacity-95' : 'z-10 rotate-3'}`}>
      <div className="mx-auto mt-1.5 h-3.5 w-14 rounded-full bg-black/85" />
      {product.imageUrl ? (
        <img src={product.imageUrl} alt="" loading="lazy" className={`mt-1.5 h-[210px] w-full object-cover object-top ${back ? 'opacity-90' : ''}`} />
      ) : (
      <div className="px-3 pt-2 pb-4">
        <div className="flex items-center gap-1.5">
          <span className="flex h-6 w-6 items-center justify-center rounded-lg text-[10px] font-bold text-white" style={{ backgroundColor: product.accentColor }}>{product.name.slice(0,1)}</span>
          <span className="truncate text-[10px] font-bold text-black">{product.name}</span>
        </div>
        <div className="mt-3 rounded-xl p-2.5 text-white" style={{ backgroundColor: product.accentColor }}>
          <div className="text-[8px] uppercase tracking-wider opacity-80">{product.category || product.status}</div>
          <div className="mt-0.5 line-clamp-2 text-[10px] font-semibold leading-snug">{back ? product.pricingLabel || product.status : product.tagline}</div>
        </div>
        <div className="mt-2.5 space-y-1.5">
          {rows.map((r,i)=>(
            <div key={i} className="flex items-start gap-1.5 rounded-lg bg-black/[0.04] px-2 py-1.5">
              <span className="mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full" style={{backgroundColor:product.accentColor}} />
              <span className="line-clamp-2 text-[8.5px] leading-snug text-black/70">{r}</span>
            </div>))}
        </div>
        <div className="mt-3 rounded-full py-1.5 text-center text-[9px] font-bold text-white" style={{backgroundColor:product.accentColor}}>{product.status}</div>
      </div>
      )}
    </div>
  );
}

function ProductCard({ product }: { product: SiteProduct }) {
  const isLive = Boolean(product.liveUrl);
  const ctaLabel = isLive ? `Open ${product.name}` : '';

  return (
    <article
      key={product.id}
      style={{ borderRadius: 'var(--tc-radius)', borderTopColor: product.accentColor }}
      className="flex flex-col overflow-hidden border border-t-[3px] border-[var(--tc-border)] bg-[var(--tc-card)] p-5 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-[var(--tc-accent)] hover:shadow-md sm:p-6"
    >
      <div className="relative -mx-5 -mt-5 mb-5 flex justify-center overflow-hidden px-4 pt-7 pb-0 sm:-mx-6 sm:-mt-6" style={{ background: `linear-gradient(150deg, ${product.accentColor} 0%, ${product.accentColor}cc 55%, #111827 130%)` }}>
        <div className="pointer-events-none absolute -top-10 -right-10 h-36 w-36 rounded-full bg-white/15 blur-xl" />
        <div className="flex items-start -space-x-5">
          <PhoneMockup product={product} back />
          <PhoneMockup product={product} />
        </div>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-black/25 to-transparent" />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border border-[var(--tc-border)] bg-[var(--tc-bg)] px-2.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider uppercase ${productBadgeClasses(product.status)}`}
        >
          <span
            aria-hidden="true"
            className={`h-1.5 w-1.5 rounded-full ${
              isLive ? 'bg-emerald-500' : 'bg-amber-500'
            }`}
          />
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

      {product.tagline && (
        <p className="mt-2 text-sm font-medium leading-relaxed text-[var(--tc-ink)] opacity-90">
          {product.tagline}
        </p>
      )}

      {product.description && (
        <p className="mt-2 text-sm leading-relaxed text-[var(--tc-muted)]">{product.description}</p>
      )}

      {product.pricingLabel && (
        <div className="mt-4 border-t border-[var(--tc-border)] pt-4">
          <span className="font-mono text-[11px] font-semibold tracking-[0.06em] text-[var(--tc-ink)] uppercase">
            {product.pricingLabel}
          </span>
        </div>
      )}

      {product.highlights.length > 0 && (
        <ul className="mt-3 space-y-1.5">
          {product.highlights.map((highlight, index) => (
            <li
              key={`${product.id}-highlight-${index}`}
              className="flex items-start gap-2 text-xs leading-relaxed text-[var(--tc-muted)]"
            >
              <Check
                className="mt-0.5 h-3.5 w-3.5 shrink-0"
                style={{ color: product.accentColor }}
                aria-hidden="true"
              />
              <span>{highlight}</span>
            </li>
          ))}
        </ul>
      )}

      {isLive && (
        <div className="mt-5 pt-1">
          <a
            href={product.liveUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[var(--tc-ink)] px-4 py-1.5 font-mono text-[11px] font-semibold text-[var(--tc-bg)] transition-colors hover:bg-[var(--tc-accent)] hover:text-white"
          >
            <span>{ctaLabel}</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      )}
    </article>
  );
}

/**
 * Subscription product showcase driven by public.products (admin editable).
 * Only featured rows are shown; each live product links to its own app or site.
 */
export function ProductsSection() {
  const { products } = useSiteData();
  const visibleProducts = (products || []).filter((product) => product.featured !== false);

  if (visibleProducts.length === 0) return null;

  return (
    <section
      id="products"
      aria-labelledby="products-heading"
      className="relative overflow-x-clip border-b border-[var(--tc-border)] bg-[var(--tc-bg)] py-16 transition-colors duration-300 sm:py-24"
    >
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
        <div className="text-center">
          <p className="inline-flex items-center gap-2 font-mono text-[11px] tracking-[0.12em] text-[var(--tc-muted)] uppercase">
            <Sparkles className="h-3.5 w-3.5 text-[var(--tc-accent)]" aria-hidden="true" />
            Subscription Products · From the Tectonic Ecosystem
          </p>
          <h2
            id="products-heading"
            className="mt-3 text-xl font-semibold tracking-tight text-[var(--tc-ink)] sm:text-[26px]"
          >
            Built for Everyone
            <span className="mt-2 block font-['Michroma',sans-serif] text-[clamp(28px,4.6vw,60px)] leading-[1.06] font-normal tracking-[0.045em] text-[var(--tc-ink)] uppercase [-webkit-text-stroke:0.8px_currentColor] [paint-order:stroke_fill]">
              PRODUCTS
            </span>
          </h2>
        </div>

        <div
          className={`mx-auto mt-10 grid gap-5 ${
            visibleProducts.length === 1 ? 'max-w-[560px]' : 'max-w-[1040px] md:grid-cols-2'
          }`}
        >
          {visibleProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </div>
    </section>
  );
}
