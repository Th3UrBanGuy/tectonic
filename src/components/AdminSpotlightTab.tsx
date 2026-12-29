import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  ExternalLink,
  Newspaper,
  Pencil,
  Plus,
  Share2,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { useSiteData } from '../context/SiteDataContext';
import { uploadImageFile } from '../utils/imageUpload';
import type {
  SpotlightCategory,
  SpotlightEmbed,
  SpotlightEmbedKind,
  SpotlightPost,
} from '../types/spotlight';

interface AdminSpotlightTabProps {
  cardSurface: string;
  subSurface: string;
  inputSurface: string;
  onNotify: (msg: string) => void;
}

const CATEGORIES: SpotlightCategory[] = [
  'News',
  'Facebook',
  'Partnership',
  'Announcement',
  'Blog',
];

const EMBED_KINDS: { value: SpotlightEmbedKind; label: string }[] = [
  { value: 'news', label: 'News Article' },
  { value: 'facebook', label: 'Facebook Post' },
  { value: 'link', label: 'External Link' },
];

function createEmptyEmbed(): SpotlightEmbed {
  return {
    id: `emb-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    kind: 'news',
    title: '',
    sourceName: '',
    url: '',
    excerpt: '',
    embedHtml: false,
  };
}

export function AdminSpotlightTab({
  cardSurface,
  subSurface,
  inputSurface,
  onNotify,
}: AdminSpotlightTabProps) {
  const { refresh } = useSiteData();
  const [posts, setPosts] = useState<SpotlightPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<SpotlightCategory>('News');
  const [publishedDate, setPublishedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [featured, setFeatured] = useState(true);
  const [coverImageUrl, setCoverImageUrl] = useState('');
  const [galleryText, setGalleryText] = useState('');
  const [summary, setSummary] = useState('');
  const [body, setBody] = useState('');
  const [embeds, setEmbeds] = useState<SpotlightEmbed[]>([createEmptyEmbed()]);

  const loadPosts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/spotlight', { credentials: 'include' });
      const data = (await res.json()) as { ok?: boolean; posts?: SpotlightPost[]; error?: string };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Failed to load spotlight posts.');
      }
      setPosts(data.posts || []);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to load spotlight posts.');
    } finally {
      setLoading(false);
    }
  }, [onNotify]);

  useEffect(() => {
    void loadPosts();
  }, [loadPosts]);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setCategory('News');
    setPublishedDate(new Date().toISOString().slice(0, 10));
    setFeatured(true);
    setCoverImageUrl('');
    setGalleryText('');
    setSummary('');
    setBody('');
    setEmbeds([createEmptyEmbed()]);
  };

  const startEdit = (post: SpotlightPost) => {
    setEditingId(post.id);
    setTitle(post.title);
    setCategory(post.category);
    setPublishedDate(post.publishedDate || new Date().toISOString().slice(0, 10));
    setFeatured(Boolean(post.featured));
    setCoverImageUrl(post.coverImageUrl || '');
    setGalleryText((post.gallery || []).join('\n'));
    setSummary(post.summary || '');
    setBody(post.body || '');
    setEmbeds(
      post.embeds && post.embeds.length > 0
        ? post.embeds.map((e) => ({ ...e }))
        : [createEmptyEmbed()],
    );
  };

  const updateEmbed = (idx: number, patch: Partial<SpotlightEmbed>) => {
    setEmbeds((prev) => prev.map((item, i) => (i === idx ? { ...item, ...patch } : item)));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      onNotify('Title is required.');
      return;
    }

    const cleanEmbeds = embeds
      .filter((emb) => emb.url.trim())
      .map((emb) => ({
        ...emb,
        url: emb.url.trim(),
        title: emb.title.trim() || emb.url.trim(),
        sourceName: emb.sourceName.trim() || (emb.kind === 'facebook' ? 'Facebook' : 'News Portal'),
        excerpt: emb.excerpt?.trim() || undefined,
      }));

    setSaving(true);
    try {
      const endpoint = editingId ? `/api/admin/spotlight/${editingId}` : '/api/admin/spotlight';
      const method = editingId ? 'PUT' : 'POST';
      const res = await fetch(endpoint, {
        method,
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          category,
          publishedDate: publishedDate.trim(),
          featured,
          coverImageUrl: coverImageUrl.trim() || undefined,
          gallery: galleryText
            .split('\n')
            .map((line) => line.trim())
            .filter(Boolean),
          summary: summary.trim(),
          body: body.trim(),
          embeds: cleanEmbeds,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Failed to save spotlight post.');
      }

      onNotify(editingId ? 'Spotlight story updated.' : 'Spotlight story published.');
      resetForm();
      await loadPosts();
      await refresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to save spotlight post.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (post: SpotlightPost) => {
    if (!window.confirm(`Delete "${post.title}" from Spotlight?`)) return;
    try {
      const res = await fetch(`/api/admin/spotlight/${post.id}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Failed to delete spotlight post.');
      }
      onNotify('Spotlight story deleted.');
      if (editingId === post.id) resetForm();
      await loadPosts();
      await refresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to delete spotlight post.');
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Editor Form */}
      <form
        onSubmit={handleSubmit}
        className={`rounded-2xl border p-5 sm:p-6 lg:col-span-7 ${cardSurface}`}
      >
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold">
              {editingId ? 'Edit Spotlight Story' : 'Publish Spotlight Story'}
            </h3>
            <p className="mt-0.5 text-xs opacity-70">
              Write a blog-style story and embed news bulletins or Facebook posts.
            </p>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1 rounded-full border border-current/15 px-3 py-1 text-xs font-medium hover:opacity-80"
            >
              <X className="h-3.5 w-3.5" />
              Cancel Edit
            </button>
          )}
        </div>

        <div className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-medium opacity-80">Headline / Title *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. চকরিয়া টিউটর মিডিয়াকে পূর্ণাঙ্গ ডিজিটাল প্ল্যাটফর্মে রূপ দেওয়ার উদ্যোগ"
              className={`mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none focus:border-teal-500 ${inputSurface}`}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium opacity-80">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as SpotlightCategory)}
                className={`mt-1.5 w-full rounded-xl border px-3 py-2.5 text-sm outline-none focus:border-teal-500 ${inputSurface}`}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium opacity-80">Published Date</label>
              <input
                type="date"
                value={publishedDate}
                onChange={(e) => setPublishedDate(e.target.value)}
                className={`mt-1.5 w-full rounded-xl border px-3 py-2.5 text-sm outline-none focus:border-teal-500 ${inputSurface}`}
              />
            </div>

            <div className="flex items-end pb-2">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium">
                <input
                  type="checkbox"
                  checked={featured}
                  onChange={(e) => setFeatured(e.target.checked)}
                  className="h-4 w-4 rounded accent-teal-600"
                />
                <span>Pin as Featured</span>
              </label>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium opacity-80">
              Cover Image URL (optional)
            </label>
            <input
              type="url"
              value={coverImageUrl}
              onChange={(e) => setCoverImageUrl(e.target.value)}
              placeholder="https://... or upload below"
              className={`mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none focus:border-teal-500 ${inputSurface}`}
            />
            <div className="mt-2 flex items-center gap-3">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--tc-border)] px-3 py-1 text-[11px] font-semibold hover:border-teal-500">
                Upload cover image
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (!file) return;
                    try {
                      setCoverImageUrl(await uploadImageFile(file, 1600));
                      onNotify('Cover image ready.');
                    } catch {
                      onNotify('Cover image upload failed.');
                    }
                  }}
                />
              </label>
              {coverImageUrl && (
                <img
                  src={coverImageUrl}
                  alt="Cover preview"
                  className="h-10 w-14 rounded-md border border-[var(--tc-border)] object-cover"
                />
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium opacity-80">
              Gallery Cards (optional, one image URL per line)
            </label>
            <textarea
              rows={3}
              value={galleryText}
              onChange={(e) => setGalleryText(e.target.value)}
              placeholder={'/spotlight/card-1.jpg\n/spotlight/card-2.jpg'}
              className={`mt-1.5 w-full rounded-xl border px-3.5 py-2.5 font-mono text-xs outline-none focus:border-teal-500 ${inputSurface}`}
            />
            <p className="mt-1 text-[11px] opacity-60">
              2+ cards hole story khulle swipeable multi-card gallery dekhabe.
            </p>
            <label className="mt-2 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--tc-border)] px-3 py-1 text-[11px] font-semibold hover:border-teal-500">
              Upload gallery cards
              <input
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={async (e) => {
                  const files = Array.from(e.target.files || []);
                  e.target.value = '';
                  if (files.length === 0) return;
                  try {
                    const urls = await Promise.all(files.map((f) => uploadImageFile(f, 1600)));
                    setGalleryText((prev) =>
                      [prev.trim(), ...urls].filter(Boolean).join('\n'),
                    );
                    onNotify(`${urls.length} gallery card(s) ready.`);
                  } catch {
                    onNotify('Gallery upload failed.');
                  }
                }}
              />
            </label>
          </div>

          <div>
            <label className="block text-xs font-medium opacity-80">Short Summary</label>
            <textarea
              rows={2}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="1–2 sentence overview shown on the Spotlight card..."
              className={`mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none focus:border-teal-500 ${inputSurface}`}
            />
          </div>

          <div>
            <label className="block text-xs font-medium opacity-80">
              Blog-Style Story / Full Writeup
            </label>
            <textarea
              rows={5}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Write the full context (separated by blank lines for paragraphs)..."
              className={`mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none focus:border-teal-500 ${inputSurface}`}
            />
          </div>

          {/* Embedded Sources Builder */}
          <div className={`rounded-xl border p-4 ${subSurface}`}>
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-xs font-semibold">Embedded News &amp; Facebook Posts</div>
                <div className="text-[11px] opacity-65">
                  Attach news links or Facebook post URLs (tracking params like fbclid are cleaned
                  automatically).
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEmbeds((prev) => [...prev, createEmptyEmbed()])}
                className="inline-flex items-center gap-1 rounded-full bg-teal-600 px-3 py-1 text-[11px] font-semibold text-white hover:bg-teal-500"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Source
              </button>
            </div>

            <div className="mt-3 space-y-3">
              {embeds.map((emb, idx) => (
                <div key={emb.id} className={`rounded-lg border p-3 ${cardSurface}`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] font-semibold uppercase opacity-65">
                      Source #{idx + 1}
                    </span>
                    {embeds.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setEmbeds((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-rose-500 hover:text-rose-400"
                        aria-label="Remove embed"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="mt-2 grid gap-2.5 sm:grid-cols-2">
                    <select
                      value={emb.kind}
                      onChange={(e) =>
                        updateEmbed(idx, { kind: e.target.value as SpotlightEmbedKind })
                      }
                      className={`rounded-lg border px-2.5 py-1.5 text-xs outline-none ${inputSurface}`}
                    >
                      {EMBED_KINDS.map((k) => (
                        <option key={k.value} value={k.value}>
                          {k.label}
                        </option>
                      ))}
                    </select>

                    <input
                      type="text"
                      value={emb.sourceName}
                      onChange={(e) => updateEmbed(idx, { sourceName: e.target.value })}
                      placeholder="Outlet / Page Name (e.g. নিরন্তর সংবাদ)"
                      className={`rounded-lg border px-2.5 py-1.5 text-xs outline-none ${inputSurface}`}
                    />
                  </div>

                  <div className="mt-2 space-y-2">
                    <input
                      type="url"
                      value={emb.url}
                      onChange={(e) => updateEmbed(idx, { url: e.target.value })}
                      placeholder="https://nirontorshonbad.com/news/4379 or Facebook post URL"
                      className={`w-full rounded-lg border px-2.5 py-1.5 text-xs outline-none ${inputSurface}`}
                    />
                    <input
                      type="text"
                      value={emb.title}
                      onChange={(e) => updateEmbed(idx, { title: e.target.value })}
                      placeholder="Article / Post Title"
                      className={`w-full rounded-lg border px-2.5 py-1.5 text-xs outline-none ${inputSurface}`}
                    />
                    <input
                      type="text"
                      value={emb.excerpt || ''}
                      onChange={(e) => updateEmbed(idx, { excerpt: e.target.value })}
                      placeholder="Short excerpt (optional)"
                      className={`w-full rounded-lg border px-2.5 py-1.5 text-xs outline-none ${inputSurface}`}
                    />
                    {emb.kind === 'facebook' && (
                      <label className="inline-flex cursor-pointer items-center gap-2 text-[11px] opacity-80">
                        <input
                          type="checkbox"
                          checked={Boolean(emb.embedHtml)}
                          onChange={(e) => updateEmbed(idx, { embedHtml: e.target.checked })}
                          className="h-3.5 w-3.5 rounded accent-teal-600"
                        />
                        <span>Auto-load inline Facebook post iframe</span>
                      </label>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-500 disabled:opacity-60"
          >
            {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Publish to Spotlight'}
          </button>
        </div>
      </form>

      {/* Published List */}
      <div className={`rounded-2xl border p-5 sm:p-6 lg:col-span-5 ${cardSurface}`}>
        <div className="flex items-center justify-between">
          <h3 className="text-base font-semibold">Published Stories ({posts.length})</h3>
        </div>

        {loading ? (
          <div className="mt-6 text-xs opacity-60">Loading Spotlight stories...</div>
        ) : posts.length === 0 ? (
          <div className={`mt-6 rounded-xl border p-6 text-center text-xs opacity-70 ${subSurface}`}>
            No Spotlight stories yet. Publish your first news or Facebook feature on the left.
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {posts.map((post) => (
              <div key={post.id} className={`rounded-xl border p-4 ${subSurface}`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full bg-teal-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-teal-500 uppercase">
                      {post.category}
                    </span>
                    {post.featured && (
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-500">
                        <Star className="h-2.5 w-2.5" />
                        Featured
                      </span>
                    )}
                    <span className="font-mono text-[10px] opacity-60">{post.publishedDate}</span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => startEdit(post)}
                      className="rounded-lg border border-current/15 p-1.5 hover:border-teal-500 hover:text-teal-500"
                      aria-label={`Edit ${post.title}`}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(post)}
                      className="rounded-lg border border-current/15 p-1.5 text-rose-500 hover:border-rose-500"
                      aria-label={`Delete ${post.title}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <h4 className="mt-2 text-sm font-semibold leading-snug">{post.title}</h4>
                {post.summary && <p className="mt-1 line-clamp-2 text-xs opacity-75">{post.summary}</p>}

                {post.embeds && post.embeds.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {post.embeds.map((emb) => (
                      <a
                        key={emb.id}
                        href={emb.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-md border border-current/15 px-2 py-0.5 font-mono text-[10px] hover:border-teal-500"
                      >
                        {emb.kind === 'facebook' ? (
                          <Share2 className="h-2.5 w-2.5" />
                        ) : (
                          <Newspaper className="h-2.5 w-2.5" />
                        )}
                        <span>{emb.sourceName}</span>
                        <ExternalLink className="h-2.5 w-2.5 opacity-60" />
                      </a>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
