import { Quote } from 'lucide-react';
import { useSiteData } from '../context/SiteDataContext';

/** Client testimonials — database-driven; hidden until real ones exist. */
export function TestimonialsSection() {
  const { testimonials } = useSiteData();
  const items = testimonials.filter((item) => item.isActive !== false);
  if (items.length === 0) return null;

  return (
    <section
      id="testimonials"
      aria-labelledby="testimonials-heading"
      className="relative border-t border-[var(--tc-border)] bg-[var(--tc-bg)] py-16 transition-colors duration-300 sm:py-20"
    >
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
        <div className="font-mono text-[11px] font-semibold tracking-[0.12em] text-[var(--tc-accent-text)] uppercase">
          Client Words
        </div>
        <h2
          id="testimonials-heading"
          className="mt-2 text-[20px] leading-none font-normal text-[var(--tc-ink)] sm:text-[24px]"
        >
          What partners
          <span className="mt-2 block font-['Michroma',sans-serif] text-[clamp(28px,4.4vw,52px)] leading-[1.06] font-normal tracking-[0.04em] uppercase [-webkit-text-stroke:0.8px_currentColor] [paint-order:stroke_fill]">
            SAY ABOUT US
          </span>
        </h2>

        <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <figure
              key={item.id}
              style={{ borderRadius: 'var(--tc-radius)' }}
              className="flex flex-col border border-[var(--tc-border)] bg-[var(--tc-surface)] p-6 shadow-[0_18px_44px_rgba(0,0,0,0.08)]"
            >
              <Quote className="h-6 w-6 text-[var(--tc-accent-text)]" aria-hidden="true" />
              <blockquote className="mt-3 flex-1 text-[14.5px] leading-relaxed text-[var(--tc-ink)]">
                {item.quote}
              </blockquote>
              <figcaption className="mt-5 flex items-center gap-3 border-t border-[var(--tc-border)] pt-4">
                {item.avatarSrc ? (
                  <img
                    src={item.avatarSrc}
                    alt=""
                    decoding="async" loading="lazy"
                    className="h-11 w-11 rounded-full object-cover"
                  />
                ) : (
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-teal-700 font-mono text-[13px] font-bold text-white">
                    {item.authorName
                      .split(/\s+/)
                      .map((part) => part[0])
                      .filter(Boolean)
                      .slice(0, 2)
                      .join('')
                      .toUpperCase()}
                  </span>
                )}
                <span>
                  <span className="block text-[13.5px] font-bold text-[var(--tc-ink)]">
                    {item.authorName}
                  </span>
                  <span className="block font-mono text-[10.5px] text-[var(--tc-muted)]">
                    {[item.authorRole, item.organisation].filter(Boolean).join(' · ')}
                  </span>
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
