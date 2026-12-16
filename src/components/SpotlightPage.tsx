import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpDown,
  BookOpen,
  Calendar,
  Clock,
  ExternalLink,
  Newspaper,
  Search,
  Share2,
  Sparkles,
  Star,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useSiteData } from '../context/SiteDataContext';
import { TectonicBrandLogo } from './TectonicBrandLogo';
import { FooterWordmark } from './FooterWordmark';
import { SpotlightReaderModal } from './SpotlightSection';
import type { SpotlightCategory, SpotlightPost } from '../types/spotlight';

interface SpotlightPageProps {
  onNavigateHome: (anchor?: '#top' | '#projects' | '#clients' | '#wings') => void;
  onNavigateCompany: () => void;
  onNavigateContact: () => void;
}

function formatTimelineDate(rawDate: string, updatedAt?: string): { dateLabel: string; timeLabel?: string } {
  if (!rawDate) return { dateLabel: 'Recent' };
  const parsed = new Date(rawDate);
  if (!Number.isNaN(parsed.getTime())) {
    const dateLabel = parsed.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
    let timeLabel: string | undefined;
    if (updatedAt) {
      const upd = new Date(updatedAt);
      if (!Number.isNaN(upd.getTime())) {
        timeLabel = upd.toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
        });
      }
    }
    return { dateLabel, timeLabel };
  }
  return { dateLabel: rawDate };
}

export function SpotlightPage({
  onNavigateHome,
  onNavigateCompany,
  onNavigateContact,
}: SpotlightPageProps) {
  const { spotlight } = useSiteData();
  const [selectedCategory, setSelectedCategory] = useState<'All' | SpotlightCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [activePost, setActivePost] = useState<SpotlightPost | null>(null);

  const categories = useMemo(() => {
    const present = new Set<SpotlightCategory>();
    for (const post of spotlight) {
      present.add(post.category);
    }
    return ['All', ...Array.from(present)] as Array<'All' | SpotlightCategory>;
  }, [spotlight]);

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = spotlight.filter((post) => {
      if (selectedCategory !== 'All' && post.category !== selectedCategory) return false;
      if (!q) return true;
      const inTitle = post.title.toLowerCase().includes(q);
      const inSummary = post.summary.toLowerCase().includes(q);
      const inBody = post.body.toLowerCase().includes(q);
      const inEmbeds = post.embeds?.some(
        (e) =>
          e.title.toLowerCase().includes(q) ||
          e.sourceName.toLowerCase().includes(q) ||
          e.url.toLowerCase().includes(q),
      );
      return inTitle || inSummary || inBody || Boolean(inEmbeds);
    });

    return [...list].sort((a, b) => {
      const timeA = Date.parse(a.publishedDate || a.updatedAt || '') || 0;
      const timeB = Date.parse(b.publishedDate || b.updatedAt || '') || 0;
      return sortOrder === 'newest' ? timeB - timeA : timeA - timeB;
    });
  }, [spotlight, selectedCategory, searchQuery, sortOrder]);

  const totalEmbeds = useMemo(
    () => spotlight.reduce((acc, p) => acc + (p.embeds?.length || 0), 0),
    [spotlight],
  );

  return (
    <div className="min-h-screen bg-[var(--tc-bg)] pb-16 pt-10 text-[var(--tc-ink)] sm:pt-14">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
        {/* Top Back Navigation */}
        <button
          type="button"
          onClick={() => onNavigateHome('#top')}
          className="inline-flex items-center gap-2 rounded-full border border-[var(--tc-border)] bg-[var(--tc-surface)] px-3.5 py-1.5 font-mono text-[11px] font-medium text-[var(--tc-muted)] transition-colors hover:border-[var(--tc-ink)] hover:text-[var(--tc-ink)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to Overview</span>
        </button>

        {/* Hero Header */}
        <header className="mt-8 border-b border-[var(--tc-border)] pb-10">
          <div className="inline-flex items-center gap-2 font-mono text-[11px] tracking-[0.14em] text-[var(--tc-accent-text)] uppercase">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Tectonic News, Stories &amp; Updates</span>
          </div>
          <h1 className="mt-3 font-['Michroma',sans-serif] text-[30px] leading-[1.1] font-normal tracking-[0.03em] text-[var(--tc-ink)] uppercase sm:text-[44px]">
            Spotlight
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[var(--tc-muted)] sm:text-base">
            All recent news reports, partnership announcements, social media features, and stories
            about Tectonic—organized by date.
          </p>

          {/* Compact Metrics */}
          <div className="mt-6 flex flex-wrap gap-3 font-mono text-[11px]">
            <div className="rounded-full border border-[var(--tc-border)] bg-[var(--tc-surface)] px-3.5 py-1.5 text-[var(--tc-ink)]">
              <span className="font-semibold tabular-nums">{spotlight.length}</span>{' '}
              <span className="text-[var(--tc-muted)]">Stories Published</span>
            </div>
            <div className="rounded-full border border-[var(--tc-border)] bg-[var(--tc-surface)] px-3.5 py-1.5 text-[var(--tc-ink)]">
              <span className="font-semibold tabular-nums">{totalEmbeds}</span>{' '}
              <span className="text-[var(--tc-muted)]">Source Links</span>
            </div>
          </div>
        </header>

        {/* Controls: Search, Category Filters & Chronological Sort */}
        <div className="mt-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 lg:max-w-md">
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--tc-muted)]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search headlines, outlets, or topics..."
              style={{ borderRadius: 'var(--tc-radius)' }}
              className="w-full border border-[var(--tc-border)] bg-[var(--tc-surface)] py-2.5 pr-4 pl-10 text-xs text-[var(--tc-ink)] placeholder:text-[var(--tc-muted)] focus:border-[var(--tc-accent)] focus:outline-none sm:text-sm"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {categories.map((cat) => {
              const isActive = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`rounded-full border px-3.5 py-1.5 font-mono text-[11px] font-medium transition-colors ${
                    isActive
                      ? 'border-[var(--tc-ink)] bg-[var(--tc-ink)] text-[var(--tc-bg)]'
                      : 'border-[var(--tc-border)] bg-[var(--tc-surface)] text-[var(--tc-muted)] hover:border-[var(--tc-ink)] hover:text-[var(--tc-ink)]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setSortOrder((prev) => (prev === 'newest' ? 'oldest' : 'newest'))}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--tc-border)] bg-[var(--tc-card)] px-3.5 py-1.5 font-mono text-[11px] font-medium text-[var(--tc-ink)] transition-colors hover:border-[var(--tc-accent)]"
            >
              <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
              <span>{sortOrder === 'newest' ? 'Newest First' : 'Oldest First'}</span>
            </button>
          </div>
        </div>

        {/* Chronological Timeline List */}
        {filteredPosts.length === 0 ? (
          <div
            style={{ borderRadius: 'var(--tc-radius)' }}
            className="mt-10 border border-[var(--tc-border)] bg-[var(--tc-surface)] p-10 text-center text-sm text-[var(--tc-muted)]"
          >
            No Spotlight stories match your current filter.
          </div>
        ) : (
          <div className="relative mt-10 space-y-6 before:absolute before:top-2 before:bottom-2 before:left-[15px] before:hidden before:w-px before:bg-[var(--tc-border)] md:pl-10 md:before:block">
            {filteredPosts.map((post, idx) => {
              const { dateLabel, timeLabel } = formatTimelineDate(
                post.publishedDate,
                post.updatedAt,
              );
              const primaryEmbed = post.embeds?.[0];

              return (
                <motion.article
                  key={post.id || post.slug}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, delay: Math.min(idx * 0.04, 0.2) }}
                  className="relative"
                >
                  {/* Timeline node dot on md+ */}
                  <span
                    aria-hidden="true"
                    className="absolute top-6 -left-[31px] hidden h-3 w-3 rounded-full border-2 border-[var(--tc-accent)] bg-[var(--tc-bg)] md:block"
                  />

                  <div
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
                    style={{ borderRadius: 'var(--tc-radius)' }}
                    className="group relative cursor-pointer overflow-hidden border border-[var(--tc-border)] bg-[var(--tc-surface)] p-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-[var(--tc-accent)] hover:shadow-[0_20px_48px_-16px_rgba(0,0,0,0.2)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--tc-accent)] sm:p-6"
                  >
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 top-0 h-[2px] origin-left scale-x-0 bg-[var(--tc-accent)] transition-transform duration-300 group-hover:scale-x-100"
                    />
                    <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                      <div className="min-w-0 flex-1">
                        {/* Meta Row */}
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center rounded-full border border-[var(--tc-border)] bg-[var(--tc-card)] px-2.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-[var(--tc-accent-text)] uppercase">
                            {post.category}
                          </span>
                          {post.featured && (
                            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--tc-border)] bg-[var(--tc-bg)] px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--tc-ink)]">
                              <Star className="h-2.5 w-2.5 text-[var(--tc-accent-text)]" />
                              Featured
                            </span>
                          )}
                          <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--tc-muted)] tabular-nums">
                            <Calendar className="h-3 w-3" aria-hidden="true" />
                            {dateLabel}
                          </span>
                          {timeLabel && (
                            <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[var(--tc-muted)] tabular-nums">
                              <Clock className="h-3 w-3" aria-hidden="true" />
                              {timeLabel}
                            </span>
                          )}
                        </div>

                        {/* Title */}
                        <h2 className="mt-3 text-lg font-bold leading-snug text-[var(--tc-ink)] sm:text-xl">
                          {post.title}
                        </h2>

                        {/* Summary */}
                        {post.summary && (
                          <p className="mt-2 text-sm leading-relaxed text-[var(--tc-muted)]">
                            {post.summary}
                          </p>
                        )}

                        {/* Attached Sources */}
                        {post.embeds && post.embeds.length > 0 && (
                          <div className="mt-4 flex flex-wrap gap-2">
                            {post.embeds.map((emb) => (
                              <a
                                key={emb.id}
                                href={emb.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--tc-border)] bg-[var(--tc-bg)] px-3 py-1 font-mono text-[11px] text-[var(--tc-ink)] transition-colors hover:border-[var(--tc-accent)] hover:text-[var(--tc-accent-text)]"
                              >
                                {emb.kind === 'facebook' ? (
                                  <Share2 className="h-3 w-3" aria-hidden="true" />
                                ) : (
                                  <Newspaper className="h-3 w-3" aria-hidden="true" />
                                )}
                                <span>{emb.sourceName}</span>
                                <ExternalLink className="h-2.5 w-2.5 opacity-65" aria-hidden="true" />
                              </a>
                            ))}
                          </div>
                        )}

                        {/* Actions */}
                        <div className="mt-5 flex flex-wrap items-center gap-3">
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--tc-ink)] px-4 py-2 text-xs font-semibold text-[var(--tc-bg)] transition-colors group-hover:bg-[var(--tc-accent)] group-hover:text-white">
                            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Read Full Story</span>
                          </span>
                          {primaryEmbed && (
                            <a
                              href={primaryEmbed.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--tc-border)] bg-[var(--tc-card)] px-3.5 py-2 font-mono text-[11px] font-medium text-[var(--tc-ink)] transition-colors hover:border-[var(--tc-ink)]"
                            >
                              <span>View Source</span>
                              <ExternalLink className="h-3 w-3" aria-hidden="true" />
                            </a>
                          )}
                        </div>
                      </div>

                      {post.coverImageUrl && (
                        <div className="w-full shrink-0 overflow-hidden rounded-xl border border-[var(--tc-border)] bg-[var(--tc-card)] lg:w-64">
                          <img
                            src={post.coverImageUrl}
                            alt={post.title}
                            loading="lazy"
                            className="h-44 w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </div>
        )}
      </div>

      {/* Quiet Minimal Footer — Always at the very bottom */}
      <footer className="mx-auto mt-20 max-w-[1200px] border-t border-[var(--tc-border)] px-4 pt-8 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-4 text-xs text-[var(--tc-muted)] sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-3">
            <TectonicBrandLogo variant="footer" />
            <span aria-hidden="true" className="opacity-35">
              ·
            </span>
            <span>Powered by CODEX &amp; Robo Avengers.</span>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 font-mono text-[11px] sm:gap-5">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigateHome('#top');
              }}
              className="hover:text-[var(--tc-ink)]"
            >
              Overview
            </a>
            <a
              href="/company"
              onClick={(e) => {
                e.preventDefault();
                onNavigateCompany();
              }}
              className="hover:text-[var(--tc-ink)]"
            >
              Company
            </a>
            <a
              href="/contact"
              onClick={(e) => {
                e.preventDefault();
                onNavigateContact();
              }}
              className="hover:text-[var(--tc-ink)]"
            >
              Contact
            </a>
            <span className="whitespace-nowrap opacity-70">© 2026</span>
          </div>
        </div>
        <FooterWordmark />
      </footer>

      <SpotlightReaderModal post={activePost} onClose={() => setActivePost(null)} />
    </div>
  );
}
