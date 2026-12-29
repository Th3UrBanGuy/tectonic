import { useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Calendar,
  ExternalLink,
  Newspaper,
  Share2,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useSiteData } from '../context/SiteDataContext';
import type { SpotlightEmbed, SpotlightPost } from '../types/spotlight';

export function getEmbedBadgeLabel(kind: SpotlightEmbed['kind']): string {
  if (kind === 'facebook') return 'Facebook Post';
  if (kind === 'news') return 'News Bulletin';
  return 'External Link';
}

export function buildFacebookEmbedSrc(postUrl: string): string {
  const encoded = encodeURIComponent(postUrl);
  return `https://www.facebook.com/plugins/post.php?href=${encoded}&show_text=true&width=500`;
}

export function SpotlightEmbedCard({ embed }: { embed: SpotlightEmbed }) {
  const [showIframe, setShowIframe] = useState(
    Boolean(embed.embedHtml && embed.kind === 'facebook'),
  );

  return (
    <div
      style={{ borderRadius: 'var(--tc-radius)' }}
      className="border border-[var(--tc-border)] bg-[var(--tc-bg)] p-4 transition-all hover:border-[var(--tc-accent)] hover:shadow-sm"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--tc-border)] bg-[var(--tc-card)] px-2.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-[var(--tc-accent-text)] uppercase">
              {embed.kind === 'facebook' ? (
                <Share2 className="h-3 w-3" aria-hidden="true" />
              ) : (
                <Newspaper className="h-3 w-3" aria-hidden="true" />
              )}
              {getEmbedBadgeLabel(embed.kind)}
            </span>
            <span className="font-mono text-[11px] text-[var(--tc-muted)]">
              {embed.sourceName}
            </span>
          </div>

          <h4 className="mt-2 text-sm font-semibold leading-snug text-[var(--tc-ink)]">
            {embed.title}
          </h4>

          {embed.excerpt && (
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--tc-muted)]">{embed.excerpt}</p>
          )}
        </div>

        <a
          href={embed.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[var(--tc-ink)] px-3.5 py-1.5 text-[11px] font-semibold text-[var(--tc-bg)] transition-colors hover:bg-[var(--tc-accent)] hover:text-white"
        >
          <span>{embed.kind === 'facebook' ? 'View Post' : 'Read Article'}</span>
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </div>

      {embed.kind === 'facebook' && (
        <div className="mt-3 border-t border-[var(--tc-border)] pt-3">
          {!showIframe ? (
            <button
              type="button"
              onClick={() => setShowIframe(true)}
              className="font-mono text-[11px] font-medium text-[var(--tc-accent-text)] underline underline-offset-4 hover:opacity-80"
            >
              Load inline Facebook post preview
            </button>
          ) : (
            <div className="overflow-hidden rounded-lg border border-[var(--tc-border)] bg-white">
              <iframe
                title={embed.title}
                src={buildFacebookEmbedSrc(embed.url)}
                width="100%"
                height="420"
                style={{ border: 'none', overflow: 'hidden' }}
                scrolling="no"
                allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
                loading="lazy"
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/** Swipeable multi-card gallery: scroll-snap slides with arrows, dots and counter. */
export function SpotlightGallery({ images, title }: { images: string[]; title: string }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  const goTo = (i: number) => {
    const track = trackRef.current;
    if (!track) return;
    const next = Math.max(0, Math.min(images.length - 1, i));
    track.scrollTo({ left: next * track.clientWidth, behavior: 'smooth' });
    setIndex(next);
  };

  return (
    <div className="mt-5">
      <div className="relative overflow-hidden rounded-xl border border-[var(--tc-border)] bg-[var(--tc-card)]">
        <div
          ref={trackRef}
          onScroll={(e) => {
            const el = e.currentTarget;
            if (el.clientWidth > 0) setIndex(Math.round(el.scrollLeft / el.clientWidth));
          }}
          className="flex snap-x snap-mandatory overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {images.map((src, i) => (
            <div key={src} className="flex w-full shrink-0 snap-center items-center justify-center">
              <img
                src={src}
                alt={`${title} — card ${i + 1} of ${images.length}`}
                decoding="async" loading={i === 0 ? 'eager' : 'lazy'}
                className="max-h-[62vh] w-full object-contain"
              />
            </div>
          ))}
        </div>
        <span className="absolute top-3 right-3 rounded-full bg-black/60 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-white tabular-nums">
          {index + 1} / {images.length}
        </span>
        {index > 0 && (
          <button
            type="button"
            aria-label="Previous card"
            onClick={() => goTo(index - 1)}
            className="absolute top-1/2 left-3 inline-flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/55 text-white transition-colors hover:bg-black/75"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
        )}
        {index < images.length - 1 && (
          <button
            type="button"
            aria-label="Next card"
            onClick={() => goTo(index + 1)}
            className="absolute top-1/2 right-3 inline-flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-black/55 text-white transition-colors hover:bg-black/75"
          >
            <ArrowRight className="h-4 w-4" />
          </button>
        )}
      </div>
      <div className="mt-3 flex items-center justify-center gap-1.5">
        {images.map((src, i) => (
          <button
            key={src}
            type="button"
            aria-label={`Go to card ${i + 1}`}
            onClick={() => goTo(i)}
            className={`h-1.5 cursor-pointer rounded-full transition-all ${
              i === index ? 'w-6 bg-[var(--tc-accent)]' : 'w-1.5 bg-[var(--tc-border)]'
            }`}
          />
        ))}
      </div>
    </div>
  );
}

export function SpotlightReaderModal({
  post,
  onClose,
}: {
  post: SpotlightPost | null;
  onClose: () => void;
}) {
  return (
    <AnimatePresence>
      {post && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/70 p-3 backdrop-blur-md sm:p-5"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.98 }}
            transition={{ duration: 0.22 }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="spotlight-modal-title"
            style={{ borderRadius: 'var(--tc-radius)' }}
            className="relative flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden border border-[var(--tc-border)] bg-[var(--tc-surface)] shadow-[0_32px_80px_rgba(0,0,0,0.45)]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top Editorial Bar */}
            <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[var(--tc-border)] bg-[var(--tc-bg)]/85 px-5 py-3.5 backdrop-blur-md sm:px-7">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center rounded-full border border-[var(--tc-border)] bg-[var(--tc-card)] px-3 py-0.5 font-mono text-[10.5px] font-semibold tracking-wider text-[var(--tc-accent-text)] uppercase">
                  {post.category}
                </span>
                {post.featured && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-[var(--tc-border)] bg-[var(--tc-surface)] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--tc-ink)]">
                    <Star className="h-2.5 w-2.5 text-[var(--tc-accent-text)]" />
                    Featured
                  </span>
                )}
                {post.publishedDate && (
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[var(--tc-muted)] tabular-nums">
                    <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                    {post.publishedDate}
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close spotlight story"
                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[var(--tc-border)] bg-[var(--tc-card)] text-[var(--tc-ink)] transition-colors hover:border-[var(--tc-ink)] hover:bg-[var(--tc-ink)] hover:text-[var(--tc-bg)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Scrollable Story Body */}
            <div className="flex-1 overflow-y-auto overscroll-contain p-5 sm:p-8">
              <h3
                id="spotlight-modal-title"
                className="text-xl font-bold leading-snug text-[var(--tc-ink)] sm:text-2xl"
              >
                {post.title}
              </h3>

              {post.gallery && post.gallery.length > 1 ? (
                <SpotlightGallery images={post.gallery} title={post.title} />
              ) : (
                post.coverImageUrl && (
                  <div className="mt-5 overflow-hidden rounded-xl border border-[var(--tc-border)] bg-[var(--tc-card)]">
                    <img loading="lazy" decoding="async"
                      src={post.coverImageUrl}
                      alt={post.title}
                      className="max-h-80 w-full object-cover"
                    />
                  </div>
                )
              )}

              {post.summary && (
                <p className="mt-5 rounded-xl border border-[var(--tc-border)] border-l-4 border-l-[var(--tc-accent)] bg-[var(--tc-bg)] px-4 py-3.5 text-sm font-medium leading-relaxed text-[var(--tc-ink)]">
                  {post.summary}
                </p>
              )}

              {post.body && (
                <div className="mt-6 space-y-4 text-sm leading-relaxed text-[var(--tc-ink)]/90 sm:text-[15px]">
                  {post.body
                    .split(/\n{2,}/)
                    .map((para) => para.trim())
                    .filter(Boolean)
                    .map((para, i) => (
                      <p key={i} className="whitespace-pre-line">
                        {para}
                      </p>
                    ))}
                </div>
              )}

              {post.embeds && post.embeds.length > 0 && (
                <div className="mt-8 border-t border-[var(--tc-border)] pt-6">
                  <div className="font-mono text-[11px] font-semibold tracking-[0.12em] text-[var(--tc-accent-text)] uppercase">
                    Related News &amp; Links ({post.embeds.length})
                  </div>
                  <div className="mt-3 space-y-3">
                    {post.embeds.map((embed) => (
                      <SpotlightEmbedCard key={embed.id} embed={embed} />
                    ))}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

interface SpotlightSectionProps {
  onOpenSpotlightPage: () => void;
}

export function SpotlightSection({ onOpenSpotlightPage }: SpotlightSectionProps) {
  const { spotlight } = useSiteData();
  const [activePost, setActivePost] = useState<SpotlightPost | null>(null);

  if (!spotlight || spotlight.length === 0) {
    return null;
  }

  // Home page shows only the latest 3 Spotlight stories; full timeline lives on /spotlight
  const latestPosts = spotlight.slice(0, 3);
  const isSingle = latestPosts.length === 1;

  return (
    <section
      id="spotlight"
      aria-labelledby="spotlight-heading"
      className="relative overflow-hidden border-t border-[var(--tc-border)] bg-[var(--tc-bg)] py-20 sm:py-24"
    >
      {/* Subtle ambient accent glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-0 h-80 w-80 rounded-full opacity-15 blur-3xl"
        style={{ background: 'var(--tc-accent)' }}
      />

      <div className="relative mx-auto max-w-[1200px] px-4 sm:px-6">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <div className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold tracking-[0.14em] text-[var(--tc-accent-text)] uppercase">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>04 · News, Stories &amp; Updates</span>
            </div>
            <h2
              id="spotlight-heading"
              className="mt-2 font-['Michroma',sans-serif] text-[26px] leading-[1.15] font-normal tracking-[0.03em] text-[var(--tc-ink)] uppercase sm:text-[36px]"
            >
              Spotlight
            </h2>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[var(--tc-muted)] sm:text-[15px]">
              Recent news, partner announcements, and community stories about Tectonic. Click any
              card to read the full details and source links.
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenSpotlightPage}
            className="inline-flex shrink-0 cursor-pointer items-center gap-2 self-start rounded-full border border-[var(--tc-ink)] bg-[var(--tc-ink)] px-4.5 py-2.5 text-xs font-semibold text-[var(--tc-bg)] transition-colors hover:border-[var(--tc-accent)] hover:bg-[var(--tc-accent)] hover:text-white md:self-auto"
          >
            <span>View All Stories ({spotlight.length})</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <div
          className={`mt-10 grid gap-5 ${
            isSingle
              ? 'grid-cols-1'
              : latestPosts.length === 2
                ? 'grid-cols-1 md:grid-cols-2'
                : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
          }`}
        >
          {latestPosts.map((post, idx) => {
            const primaryEmbed = post.embeds?.[0];
            const indexLabel = String(idx + 1).padStart(2, '0');

            return (
              <motion.article
                key={post.id || post.slug}
                role="button"
                tabIndex={0}
                aria-label={`Read spotlight story: ${post.title}`}
                onClick={() => setActivePost(post)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setActivePost(post);
                  }
                }}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ duration: 0.3, delay: Math.min(idx * 0.05, 0.2) }}
                style={{ borderRadius: 'var(--tc-radius)' }}
                className={`group relative flex cursor-pointer flex-col justify-between overflow-hidden border border-[var(--tc-border)] bg-[var(--tc-surface)] transition-all duration-300 hover:-translate-y-1 hover:border-[var(--tc-accent)] hover:shadow-[0_24px_56px_-18px_rgba(0,0,0,0.22)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--tc-accent)] ${
                  isSingle ? 'lg:flex-row' : ''
                }`}
              >
                {/* Top accent hairline on hover */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-[2px] origin-left scale-x-0 bg-[var(--tc-accent)] transition-transform duration-300 group-hover:scale-x-100"
                />

                {/* Visual Header / Editorial Plate */}
                {post.coverImageUrl ? (
                  <div
                    className={`overflow-hidden border-b border-[var(--tc-border)] bg-[var(--tc-card)] ${
                      isSingle ? 'lg:w-[38%] lg:shrink-0 lg:border-r lg:border-b-0' : ''
                    }`}
                  >
                    <img
                      src={post.coverImageUrl}
                      alt={post.title}
                      decoding="async" loading="lazy"
                      className={`w-full object-cover transition-transform duration-500 group-hover:scale-[1.03] ${
                        isSingle ? 'h-52 lg:h-full' : 'h-48'
                      }`}
                    />
                  </div>
                ) : isSingle ? (
                  <div className="relative flex flex-col justify-between overflow-hidden border-b border-[var(--tc-border)] bg-[var(--tc-card)] p-6 lg:w-[34%] lg:shrink-0 lg:border-r lg:border-b-0">
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -right-8 -bottom-10 font-['Michroma',sans-serif] text-[110px] leading-none font-bold text-[var(--tc-ink)] opacity-[0.04] select-none"
                    >
                      {indexLabel}
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-semibold tracking-[0.12em] text-[var(--tc-accent-text)] uppercase">
                        Featured · {indexLabel}
                      </span>
                      {post.featured && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-[var(--tc-border)] bg-[var(--tc-surface)] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--tc-ink)]">
                          <Star className="h-2.5 w-2.5 text-[var(--tc-accent-text)]" />
                          Featured
                        </span>
                      )}
                    </div>
                    <div className="mt-8">
                      <div className="font-mono text-[10px] tracking-[0.1em] text-[var(--tc-muted)] uppercase">
                        Primary Source
                      </div>
                      <div className="mt-1.5 flex items-center gap-2 text-sm font-semibold text-[var(--tc-ink)]">
                        <Newspaper className="h-4 w-4 text-[var(--tc-accent-text)]" />
                        <span>{primaryEmbed?.sourceName || 'Tectonic Editorial'}</span>
                      </div>
                    </div>
                  </div>
                ) : null}

                {/* Main Card Content */}
                <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex items-center rounded-full border border-[var(--tc-border)] bg-[var(--tc-card)] px-2.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-[var(--tc-accent-text)] uppercase">
                          {post.category}
                        </span>
                        {!isSingle && post.featured && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-[var(--tc-border)] bg-[var(--tc-bg)] px-2 py-0.5 font-mono text-[10px] font-medium text-[var(--tc-ink)]">
                            <Star className="h-2.5 w-2.5 text-[var(--tc-accent-text)]" />
                            Featured
                          </span>
                        )}
                      </div>
                      {post.publishedDate && (
                        <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--tc-muted)] tabular-nums">
                          <Calendar className="h-3 w-3" aria-hidden="true" />
                          {post.publishedDate}
                        </span>
                      )}
                    </div>

                    <h3
                      className={`mt-3.5 font-bold leading-snug text-[var(--tc-ink)] transition-colors group-hover:text-[var(--tc-accent-text)] ${
                        isSingle ? 'text-lg sm:text-2xl' : 'text-base sm:text-[17px]'
                      }`}
                    >
                      {post.title}
                    </h3>

                    <p
                      className={`mt-2.5 leading-relaxed text-[var(--tc-muted)] ${
                        isSingle
                          ? 'text-sm sm:text-[15px]'
                          : 'line-clamp-3 text-xs sm:text-[13.5px]'
                      }`}
                    >
                      {post.summary}
                    </p>

                    {post.embeds && post.embeds.length > 0 && (
                      <div className="mt-4 flex flex-wrap gap-1.5">
                        {post.embeds.slice(0, 3).map((emb) => (
                          <a
                            key={emb.id}
                            href={emb.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 rounded-md border border-[var(--tc-border)] bg-[var(--tc-bg)] px-2.5 py-1 font-mono text-[10.5px] text-[var(--tc-muted)] transition-colors hover:border-[var(--tc-accent)] hover:text-[var(--tc-ink)]"
                          >
                            {emb.kind === 'facebook' ? (
                              <Share2 className="h-2.5 w-2.5" aria-hidden="true" />
                            ) : (
                              <Newspaper className="h-2.5 w-2.5" aria-hidden="true" />
                            )}
                            <span>{emb.sourceName}</span>
                            <ExternalLink className="h-2.5 w-2.5 opacity-60" aria-hidden="true" />
                          </a>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="mt-6 flex items-center justify-between gap-3 border-t border-[var(--tc-border)] pt-4">
                    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold text-[var(--tc-ink)] transition-colors group-hover:text-[var(--tc-accent-text)]">
                      <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Read full story</span>
                      <ArrowRight
                        className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1"
                        aria-hidden="true"
                      />
                    </span>

                    {primaryEmbed && (
                      <a
                        href={primaryEmbed.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1 rounded-full border border-[var(--tc-border)] bg-[var(--tc-card)] px-2.5 py-1 font-mono text-[10.5px] font-medium text-[var(--tc-muted)] transition-colors hover:border-[var(--tc-ink)] hover:text-[var(--tc-ink)]"
                      >
                        <span>Source Link</span>
                        <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>

      <SpotlightReaderModal post={activePost} onClose={() => setActivePost(null)} />
    </section>
  );
}
