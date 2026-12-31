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
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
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

/**
 * Colour-coded editorial palette per category — tasteful premium colour,
 * no rainbow. `solid` = chip/spine, `deep`/`soft` = gradient stops.
 */
const CATEGORY_STYLE: Record<string, { solid: string; deep: string; soft: string }> = {
  Partnership: { solid: '#0F766E', deep: '#04211d', soft: '#ccfbf1' },
  News: { solid: '#1D4ED8', deep: '#0a1a3d', soft: '#dbeafe' },
  Announcement: { solid: '#B45309', deep: '#331a02', soft: '#fef3c7' },
  Blog: { solid: '#7C3AED', deep: '#210b45', soft: '#ede9fe' },
  Facebook: { solid: '#4338CA', deep: '#14104a', soft: '#e0e7ff' },
};

function categoryStyle(category: string) {
  return CATEGORY_STYLE[category] || CATEGORY_STYLE.News;
}

function formatSpotlightDate(raw: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(raw || '');
  if (!m) return raw || '';
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${Number(m[3])} ${months[Number(m[2]) - 1] || ''} ${m[1]}`;
}

function CategoryChip({ category, dark = false }: { category: string; dark?: boolean }) {
  const c = categoryStyle(category);
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[10px] font-bold tracking-[0.12em] uppercase"
      style={
        dark
          ? { backgroundColor: c.solid, color: '#fff' }
          : { backgroundColor: c.soft, color: c.solid }
      }
    >
      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current opacity-80" />
      {category}
    </span>
  );
}

function SourceChips({ post, dark = false }: { post: SpotlightPost; dark?: boolean }) {
  if (!post.embeds || post.embeds.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {post.embeds.slice(0, 3).map((emb) => (
        <a
          key={emb.id}
          href={emb.url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-[10.5px] transition-transform duration-200 hover:scale-[1.04] active:scale-95 ${
            dark
              ? 'bg-white/15 text-white backdrop-blur-sm hover:bg-white/25'
              : 'border border-[var(--tc-border)] bg-[var(--tc-bg)] text-[var(--tc-muted)] hover:text-[var(--tc-ink)]'
          }`}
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
  );
}

/**
 * Spotlight — editorial magazine layout (owner redesign 2027-01-01,
 * colourful, creative; the old black/white invert cards are gone).
 * Featured story = large cover-image plate with colour gradient overlay;
 * remaining stories stack beside it as tinted editorial cards with a
 * colour spine and ghost index numeral. Modal/gallery behaviour retained.
 */
export function SpotlightSection({ onOpenSpotlightPage }: SpotlightSectionProps) {
  const { spotlight } = useSiteData();
  const [activePost, setActivePost] = useState<SpotlightPost | null>(null);
  const reduceMotion = useReducedMotion();

  if (!spotlight || spotlight.length === 0) {
    return null;
  }

  const latestPosts = spotlight.slice(0, 3);
  const [featured, ...rest] = latestPosts;
  const fc = categoryStyle(featured.category);

  const openProps = (post: SpotlightPost) => ({
    role: 'button' as const,
    tabIndex: 0,
    'aria-label': `Read spotlight story: ${post.title}`,
    onClick: () => setActivePost(post),
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setActivePost(post);
      }
    },
  });

  const rise = (i: number) => ({
    initial: reduceMotion ? false : { opacity: 0, y: 26 },
    whileInView: reduceMotion ? undefined : { opacity: 1, y: 0 },
    viewport: { once: true, margin: '-50px' },
    transition: { type: 'spring' as const, stiffness: 105, damping: 24, delay: i * 0.09 },
  });

  return (
    <section
      id="spotlight"
      aria-labelledby="spotlight-heading"
      className="relative overflow-hidden border-t border-[var(--tc-border)] py-16 sm:py-20"
      style={{
        background: [
          'radial-gradient(55% 42% at 8% 0%, rgba(15,118,110,0.14) 0%, transparent 70%)',
          'radial-gradient(48% 40% at 96% 12%, rgba(180,83,9,0.12) 0%, transparent 70%)',
          'radial-gradient(50% 46% at 50% 108%, rgba(124,58,237,0.10) 0%, transparent 72%)',
          'var(--tc-bg)',
        ].join(', '),
      }}
    >
      {/* oversized ghost word */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-3 right-0 font-['Michroma',sans-serif] text-[19vw] leading-none tracking-tight whitespace-nowrap text-[var(--tc-ink)] opacity-[0.035] select-none lg:text-[220px]"
      >
        SPOTLIGHT
      </div>

      <div className="relative mx-auto max-w-[1200px] px-4 sm:px-6">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <div className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold tracking-[0.14em] text-[var(--tc-accent-text)] uppercase">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>News, Stories &amp; Updates</span>
            </div>
            <h2
              id="spotlight-heading"
              className="mt-2 font-['Michroma',sans-serif] text-[30px] leading-[1.08] font-normal tracking-[0.03em] text-[var(--tc-ink)] uppercase sm:text-[42px]"
            >
              Spot
              <span
                className="bg-clip-text text-transparent"
                style={{ backgroundImage: 'linear-gradient(92deg,#0F766E 0%,#1D4ED8 52%,#7C3AED 100%)' }}
              >
                light
              </span>
            </h2>
            <div
              aria-hidden="true"
              className="mt-4 h-1 w-24 rounded-full"
              style={{ background: 'linear-gradient(90deg,#0F766E,#1D4ED8,#B45309)' }}
            />
            <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[var(--tc-muted)] sm:text-[15px]">
              Recent news, partner announcements, and community stories about Tectonic. Click any
              story to read the full details and source links.
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenSpotlightPage}
            className="inline-flex shrink-0 cursor-pointer items-center gap-2 self-start rounded-full bg-[var(--tc-ink)] px-5 py-2.5 text-xs font-semibold text-[var(--tc-bg)] shadow-md transition-[transform,background-color] duration-200 hover:scale-[1.04] hover:bg-[#0F766E] hover:text-white active:scale-95 md:self-auto"
          >
            <span>View All Stories ({spotlight.length})</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-10 grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
          {/* ── Featured story: big editorial plate ── */}
          <motion.article
            {...openProps(featured)}
            {...rise(0)}
            className={`group relative flex min-h-[440px] cursor-pointer flex-col overflow-hidden rounded-[26px] shadow-[0_28px_60px_-20px_rgba(0,0,0,0.45)] transition-transform duration-300 [transition-timing-function:var(--tc-ease)] hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--tc-accent)] sm:min-h-[500px] ${
              rest.length ? 'lg:col-span-7' : 'lg:col-span-12'
            }`}
            style={{ backgroundColor: fc.deep }}
          >
            {featured.coverImageUrl ? (
              <div className="relative h-56 shrink-0 overflow-hidden sm:h-64">
                <img
                  src={featured.coverImageUrl}
                  alt={featured.title}
                  decoding="async"
                  loading="lazy"
                  className="h-full w-full object-cover object-top transition-transform duration-700 [transition-timing-function:var(--tc-ease)] group-hover:scale-[1.045]"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0"
                  style={{ background: `linear-gradient(to top, ${fc.deep} 0%, transparent 42%), linear-gradient(115deg, ${fc.solid}40 0%, transparent 45%)` }}
                />
              </div>
            ) : (
              <div
                aria-hidden="true"
                className="relative h-40 shrink-0"
                style={{
                  background: `radial-gradient(90% 120% at 80% 0%, ${fc.solid} 0%, transparent 60%), linear-gradient(155deg, ${fc.solid} 0%, ${fc.deep} 82%)`,
                }}
              />
            )}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-6 right-4 font-['Michroma',sans-serif] text-[120px] leading-none text-white opacity-[0.13] select-none"
            >
              01
            </div>

            <div className="relative flex flex-1 flex-col p-6 text-white sm:p-8" style={{ background: `linear-gradient(165deg, color-mix(in srgb, ${fc.solid} 34%, ${fc.deep}) 0%, ${fc.deep} 62%)` }}>
              <div className="flex flex-wrap items-center gap-2">
                <CategoryChip category={featured.category} dark />
                {featured.featured && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 font-mono text-[10px] font-bold tracking-[0.1em] uppercase backdrop-blur-sm">
                    <Star className="h-3 w-3 text-amber-300" aria-hidden="true" />
                    Featured
                  </span>
                )}
                {featured.publishedDate && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-black/30 px-2.5 py-1 font-mono text-[10.5px] font-medium tabular-nums backdrop-blur-sm">
                    <Calendar className="h-3 w-3" aria-hidden="true" />
                    {formatSpotlightDate(featured.publishedDate)}
                  </span>
                )}
              </div>

              <h3 className="mt-4 max-w-[34ch] text-[24px] leading-[1.18] font-extrabold tracking-tight text-balance sm:text-[32px]">
                {featured.title}
              </h3>
              {featured.summary && (
                <p className="mt-3 line-clamp-3 max-w-[62ch] text-sm leading-relaxed text-white/85 sm:text-[15px]">
                  {featured.summary}
                </p>
              )}

              <div className="mt-auto flex flex-wrap items-center gap-3 pt-6">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-4.5 py-2 font-mono text-[11.5px] font-bold text-black transition-transform duration-200 group-hover:scale-[1.04]">
                  <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                  Read full story
                  <ArrowRight
                    className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </span>
                <SourceChips post={featured} dark />
              </div>
            </div>
          </motion.article>

          {/* ── Remaining stories: tinted editorial stack ── */}
          {rest.length > 0 && (
            <div className="flex flex-col gap-5 lg:col-span-5">
              {rest.map((post, i) => {
                const c = categoryStyle(post.category);
                return (
                  <motion.article
                    key={post.id || post.slug}
                    {...openProps(post)}
                    {...rise(i + 1)}
                    className="group relative flex flex-1 cursor-pointer overflow-hidden rounded-[26px] border border-[var(--tc-border)] shadow-sm transition-[transform,box-shadow] duration-300 [transition-timing-function:var(--tc-ease)] hover:-translate-y-1 hover:shadow-[0_24px_48px_-18px_rgba(0,0,0,0.35)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--tc-accent)]"
                  >
                    {/* colour spine */}
                    <div
                      aria-hidden="true"
                      className="w-2 shrink-0 sm:w-2.5"
                      style={{ background: `linear-gradient(to bottom, ${c.solid}, ${c.deep})` }}
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0"
                      style={{ background: `linear-gradient(150deg, ${c.soft}66 0%, transparent 55%)` }}
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -right-2 -bottom-7 font-['Michroma',sans-serif] text-[92px] leading-none select-none"
                      style={{ color: c.solid, opacity: 0.09 }}
                    >
                      {String(i + 2).padStart(2, '0')}
                    </div>

                    <div className="relative flex min-w-0 flex-1 flex-col p-5 sm:p-6">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <CategoryChip category={post.category} />
                        {post.publishedDate && (
                          <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--tc-muted)] tabular-nums">
                            <Calendar className="h-3 w-3" aria-hidden="true" />
                            {formatSpotlightDate(post.publishedDate)}
                          </span>
                        )}
                      </div>

                      <div className="mt-3.5 flex items-start gap-4">
                        <div className="min-w-0 flex-1">
                          <h3 className="text-[17px] leading-snug font-extrabold tracking-tight text-balance text-[var(--tc-ink)] sm:text-[19px]">
                            {post.title}
                          </h3>
                          {post.summary && (
                            <p className="mt-2 line-clamp-3 text-[13px] leading-relaxed text-[var(--tc-muted)] sm:text-sm">
                              {post.summary}
                            </p>
                          )}
                        </div>
                        {!post.coverImageUrl && (
                          <div
                            aria-hidden="true"
                            className="relative hidden h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl shadow-md min-[420px]:flex sm:h-28 sm:w-28"
                            style={{ background: `radial-gradient(100% 100% at 80% 0%, ${c.solid} 0%, transparent 65%), linear-gradient(150deg, ${c.solid}, ${c.deep})` }}
                          >
                            <span className="font-['Michroma',sans-serif] text-[34px] text-white/90">
                              {post.category.slice(0, 1)}
                            </span>
                          </div>
                        )}
                        {post.coverImageUrl && (
                          <div className="hidden h-24 w-24 shrink-0 overflow-hidden rounded-2xl shadow-md min-[420px]:block sm:h-28 sm:w-28">
                            <img
                              src={post.coverImageUrl}
                              alt={post.title}
                              decoding="async"
                              loading="lazy"
                              className="h-full w-full object-cover transition-transform duration-700 [transition-timing-function:var(--tc-ease)] group-hover:scale-[1.07]"
                            />
                          </div>
                        )}
                      </div>

                      <div className="mt-auto flex flex-wrap items-center gap-3 pt-5">
                        <span
                          className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold tracking-wide uppercase"
                          style={{ color: c.solid }}
                        >
                          <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                          Read story
                          <ArrowRight
                            className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1"
                            aria-hidden="true"
                          />
                        </span>
                        <SourceChips post={post} />
                      </div>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <SpotlightReaderModal post={activePost} onClose={() => setActivePost(null)} />
    </section>
  );
}
