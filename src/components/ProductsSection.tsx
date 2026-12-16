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

function ProductCard({ product }: { product: SiteProduct }) {
  const isLive = Boolean(product.liveUrl);
  const ctaLabel = isLive ? `Open ${product.name}` : '';

  return (
    <article
      key={product.id}
      style={{ borderRadius: 'var(--tc-radius)', borderTopColor: product.accentColor }}
      className="flex flex-col border border-t-[3px] border-[var(--tc-border)] bg-[var(--tc-card)] p-5 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-[var(--tc-accent)] hover:shadow-md sm:p-6"
    >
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
