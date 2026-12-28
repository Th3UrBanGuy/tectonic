import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Briefcase,
  Check,
  ExternalLink,
  FileCheck2,
  FolderGit2,
  GraduationCap,
  Lock,
  MessageSquareQuote,
  Printer,
  Send,
  Share2,
  ShieldCheck,
  Sparkles,
  Upload,
  UserPlus,
  Users,
} from 'lucide-react';
import { useSiteData } from '../context/SiteDataContext';
import { TectonicBrandLogo } from './TectonicBrandLogo';
import { TectonicInlineLoader } from './TectonicPreloader';

interface InternshipPageProps {
  onNavigateHome: () => void;
  onNavigatePortal: () => void;
}

interface PublicInternCard {
  id: number;
  profile_slug: string;
  full_name: string;
  email: string;
  avatar_url: string | null;
  cohort: string;
}

interface SubmittedApplication {
  id: number;
  reference_code: string;
  full_name: string;
  email: string;
  phone: string;
  cohort: string | null;
  preferred_wing: string;
  track: string;
  attachment_name: string | null;
  status: string;
  created_at: string;
}

const FALLBACK_TRACKS: Record<string, string[]> = {
  Tect0nic: [
    'Full-Stack Product Engineering',
    'AI & Systems Architecture',
    'Growth, Branding & Operations',
    'UI/UX & Motion Design',
  ],
  CODEX: [
    'Frontend & React/Next.js',
    'Backend & Distributed APIs',
    'Cloud DevOps & SaaS',
    'UI/UX & Product Interfaces',
  ],
  'Robo Avengers': [
    'Embedded IoT & Firmware',
    'Autonomous Robotics & ROS',
    'Computer Vision & Edge AI',
    'Mechatronics & PCB Prototyping',
  ],
};

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

interface PublicShowcaseItem {
  id: number;
  kind: 'showcase' | 'achievement';
  title: string;
  subtitle: string | null;
  description: string | null;
  image_url: string | null;
  link_url: string | null;
  tags: string[];
  item_date: string | null;
}

interface CompanyRecognition {
  id: number;
  kind: 'award' | 'note';
  title: string;
  message: string;
  issued_by: string;
  badge_label: string | null;
  issued_at: string;
}

interface PublicInternReview {
  id: number;
  profile_slug: string;
  full_name: string;
  avatar_url: string | null;
  cohort: string;
  wing: string;
  track: string;
  role_title: string;
  company_review: string;
}

interface PublicInternProfileDetail {
  id: number;
  profile_slug: string;
  full_name: string;
  email: string;
  phone: string | null;
  avatar_url: string | null;
  cohort: string;
  wing: string;
  track: string;
  role_title: string;
  institution: string | null;
  portfolio_url: string | null;
  bio: string | null;
  skills: string[] | null;
  projects: Array<{ title: string; summary: string; techStack?: string[]; url?: string }> | null;
  experience: Array<{ role: string; org: string; period?: string; summary?: string }> | null;
  aiAchievements: Array<{ title: string; issuer?: string; date?: string; summary?: string }> | null;
  showcaseItems: PublicShowcaseItem[];
  achievementItems: PublicShowcaseItem[];
  companyRecognitions: CompanyRecognition[];
  companyReview: string | null;
}

function getInternSlugFromUrl(): string | null {
  if (typeof window === 'undefined') return null;
  const pathMatch = /^\/internship\/([a-z0-9-]+)\/?$/i.exec(window.location.pathname.trim());
  if (pathMatch) return pathMatch[1].toLowerCase();
  const hashMatch = /^#internship\/([a-z0-9-]+)$/i.exec(window.location.hash.trim());
  if (hashMatch) return hashMatch[1].toLowerCase();
  return null;
}

const profileMemoryCache = new Map<string, PublicInternProfileDetail>();
const inflightProfileFetches = new Map<string, Promise<PublicInternProfileDetail | null>>();

export function InternshipPage({ onNavigateHome, onNavigatePortal }: InternshipPageProps) {
  const { wings } = useSiteData();

  const [showForm, setShowForm] = useState(false);
  const [isOpen, setIsOpen] = useState(true);
  const [activeCohort, setActiveCohort] = useState('Cohort 01');
  const [cohorts, setCohorts] = useState<string[]>(['Cohort 01']);
  const [interns, setInterns] = useState<PublicInternCard[]>([]);
  const [reviews, setReviews] = useState<PublicInternReview[]>([]);
  const [tracksByWing, setTracksByWing] = useState<Record<string, string[]>>(FALLBACK_TRACKS);
  const [loadingPublic, setLoadingPublic] = useState(true);
  const [selectedIntern, setSelectedIntern] = useState<PublicInternProfileDetail | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [copiedSlug, setCopiedSlug] = useState(false);

  const getCachedProfile = (key: string): PublicInternProfileDetail | null => {
    const k = key.toLowerCase();
    const mem = profileMemoryCache.get(k);
    if (mem) return mem;
    try {
      const raw = sessionStorage.getItem(`tectonic_intern_profile_${k}`);
      if (raw) {
        const parsed = JSON.parse(raw) as PublicInternProfileDetail;
        if (parsed && parsed.id) {
          profileMemoryCache.set(k, parsed);
          return parsed;
        }
      }
    } catch {
      // Ignore cache read error
    }
    return null;
  };

  const fetchAndCacheProfile = async (
    identifier: string | number,
  ): Promise<PublicInternProfileDetail | null> => {
    const key = String(identifier).toLowerCase();
    const inflight = inflightProfileFetches.get(key);
    if (inflight) return inflight;

    const promise = (async () => {
      try {
        const res = await fetch(`/api/internships/public/${encodeURIComponent(String(identifier))}`);
        const json = await res.json();
        if (res.ok && json.ok && json.profile) {
          const p = json.profile as PublicInternProfileDetail;
          profileMemoryCache.set(key, p);
          if (p.profile_slug) profileMemoryCache.set(p.profile_slug.toLowerCase(), p);
          profileMemoryCache.set(String(p.id), p);
          try {
            sessionStorage.setItem(
              `tectonic_intern_profile_${(p.profile_slug || key).toLowerCase()}`,
              JSON.stringify(p),
            );
          } catch {
            // Ignore storage quota
          }
          return p;
        }
      } catch {
        // Ignore network prefetch error
      } finally {
        inflightProfileFetches.delete(key);
      }
      return null;
    })();

    inflightProfileFetches.set(key, promise);
    return promise;
  };

  const prefetchInternProfile = (identifier: string | number) => {
    const key = String(identifier).toLowerCase();
    if (!getCachedProfile(key)) {
      void fetchAndCacheProfile(identifier);
    }
  };

  const openInternProfile = async (identifier: string | number, pushUrl = true) => {
    const key = String(identifier).toLowerCase();
    const cached = getCachedProfile(key);
    if (cached) {
      setSelectedIntern(cached);
      setLoadingProfile(false);
      if (pushUrl && cached.profile_slug) {
        const targetPath = `/internship/${cached.profile_slug}`;
        if (window.location.pathname !== targetPath || window.location.hash) {
          window.history.pushState(null, '', targetPath);
        }
      }
      // Silent background refresh
      void fetchAndCacheProfile(identifier).then((fresh) => {
        if (fresh) setSelectedIntern(fresh);
      });
      return;
    }

    setLoadingProfile(true);
    try {
      const fresh = await fetchAndCacheProfile(identifier);
      if (fresh) {
        setSelectedIntern(fresh);
        if (pushUrl && fresh.profile_slug) {
          const targetPath = `/internship/${fresh.profile_slug}`;
          if (window.location.pathname !== targetPath || window.location.hash) {
            window.history.pushState(null, '', targetPath);
          }
        }
      }
    } finally {
      setLoadingProfile(false);
    }
  };

  const closeInternProfile = () => {
    setSelectedIntern(null);
    if (window.location.pathname !== '/internship' || window.location.hash) {
      window.history.pushState(null, '', '/internship');
    }
  };

  useEffect(() => {
    const syncSlug = () => {
      const slug = getInternSlugFromUrl();
      if (slug) {
        openInternProfile(slug, false);
      } else {
        setSelectedIntern(null);
      }
    };
    syncSlug();
    window.addEventListener('hashchange', syncSlug);
    window.addEventListener('popstate', syncSlug);
    return () => {
      window.removeEventListener('hashchange', syncSlug);
      window.removeEventListener('popstate', syncSlug);
    };
  }, []);

  const wingOptions = useMemo(() => {
    const dbWings = wings.map((w) => w.name).filter((n) => n && n.toLowerCase() !== 'tect0nic');
    return ['Tect0nic', ...(dbWings.length > 0 ? dbWings : ['CODEX', 'Robo Avengers'])];
  }, [wings]);

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    address: '',
    dateOfBirth: '',
    bloodGroup: 'O+',
    nidOrBirthCert: '',
    fatherName: '',
    fatherOccupation: '',
    fatherPhone: '',
    fatherNid: '',
    motherName: '',
    motherOccupation: '',
    motherPhone: '',
    motherNid: '',
    institution: '',
    department: '',
    cohort: 'Cohort 01',
    preferredWing: 'Tect0nic',
    track: FALLBACK_TRACKS.Tect0nic[0],
    portfolioUrl: '',
    attachmentUrl: '',
    attachmentName: '',
    photoUrl: '',
    interestKeywords: '',
    motivation: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<SubmittedApplication | null>(null);

  useEffect(() => {
    const applyPayload = (json: Record<string, unknown>) => {
      setIsOpen(typeof json.isOpen === 'boolean' ? json.isOpen : true);
      const nextActiveCohort =
        typeof json.activeCohort === 'string' && json.activeCohort ? json.activeCohort : 'Cohort 01';
      setActiveCohort(nextActiveCohort);
      setCohorts(
        Array.isArray(json.cohorts) && json.cohorts.length > 0
          ? (json.cohorts as string[])
          : ['Cohort 01'],
      );
      setInterns((json.interns as PublicInternCard[]) || []);
      setReviews((json.reviews as PublicInternReview[]) || []);
      const tracks = json.tracksByWing as Record<string, string[]> | undefined;
      if (tracks && Object.keys(tracks).length > 0) {
        setTracksByWing(tracks);
      }
      setForm((prev) => ({
        ...prev,
        cohort: nextActiveCohort,
        track: tracks?.Tect0nic?.[0] || FALLBACK_TRACKS.Tect0nic[0] || prev.track,
      }));
    };

    try {
      const cached = sessionStorage.getItem('tectonic_internships_public_v1');
      if (cached) {
        const parsed = JSON.parse(cached) as Record<string, unknown>;
        if (parsed && parsed.ok) {
          applyPayload(parsed);
          setLoadingPublic(false);
        }
      }
    } catch {
      // Ignore cache errors
    }

    (async () => {
      try {
        const res = await fetch('/api/internships/public');
        const json = await res.json();
        if (res.ok && json.ok) {
          applyPayload(json);
          try {
            sessionStorage.setItem('tectonic_internships_public_v1', JSON.stringify(json));
          } catch {
            // Ignore storage quota
          }
          const list = (json.interns as PublicInternCard[]) || [];
          list.slice(0, 6).forEach((item) => {
            prefetchInternProfile(item.profile_slug || item.id);
          });
        }
      } catch {
        // Keep defaults
      } finally {
        setLoadingPublic(false);
      }
    })();
  }, []);

  const internsByCohort = useMemo(() => {
    const map = new Map<string, PublicInternCard[]>();
    for (const c of cohorts) map.set(c, []);
    for (const intern of interns) {
      const c = intern.cohort || activeCohort || 'Cohort 01';
      if (!map.has(c)) map.set(c, []);
      map.get(c)!.push(intern);
    }
    return Array.from(map.entries());
  }, [cohorts, interns, activeCohort]);

  const currentWingTracks =
    tracksByWing[form.preferredWing] ||
    FALLBACK_TRACKS[form.preferredWing] || ['Software Engineering', 'R&D & Prototyping'];

  const handleWingChange = (nextWing: string) => {
    const nextTracks =
      tracksByWing[nextWing] || FALLBACK_TRACKS[nextWing] || ['Software Engineering'];
    setForm((prev) => ({
      ...prev,
      preferredWing: nextWing,
      track: nextTracks[0] || prev.track,
    }));
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1_500_000) {
      setError('Attached file must be under 1.5 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setError(null);
      setForm((prev) => ({
        ...prev,
        attachmentUrl: String(reader.result || ''),
        attachmentName: file.name,
      }));
    };
    reader.readAsDataURL(file);
  };

  const handlePhotoChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Photo must be an image file (JPG, PNG or WebP).');
      return;
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const max = 512;
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      setError(null);
      setForm((prev) => ({ ...prev, photoUrl: canvas.toDataURL('image/jpeg', 0.85) }));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setError('Could not read that photo file.');
    };
    img.src = url;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/internships/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        application?: SubmittedApplication;
      };
      if (!res.ok || !json.ok || !json.application) {
        setError(json.error || 'Could not submit application.');
        return;
      }
      setSubmitted(json.application);
    } catch {
      setError('Network error submitting application.');
    } finally {
      setSubmitting(false);
    }
  };

  const fieldCls =
    'mt-1 w-full rounded-xl border border-[var(--tectonic-border)] bg-[var(--tectonic-bg)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--tectonic-ink)]';

  return (
    <div className="min-h-screen bg-[var(--tectonic-bg)] text-[var(--tectonic-ink)]">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[var(--tectonic-border)] bg-[var(--tectonic-bg)]/90 backdrop-blur-md print:hidden">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4 sm:px-8">
          <button
            type="button"
            onClick={onNavigateHome}
            className="inline-flex cursor-pointer items-center gap-2 font-mono text-xs font-semibold opacity-75 transition-opacity hover:opacity-100"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Tect0nic</span>
          </button>

          <TectonicBrandLogo variant="header" />

          <button
            type="button"
            onClick={onNavigatePortal}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--tectonic-border)] px-3.5 py-1.5 font-mono text-[11px] font-semibold transition-colors hover:bg-[var(--tectonic-ink)] hover:text-[var(--tectonic-bg)]"
          >
            <span>Intern / Admin Login</span>
            <ArrowRight className="h-3 w-3" aria-hidden="true" />
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-5 py-10 sm:px-8 sm:py-14">
        {/* Hero Header + Apply Button (Only when Open) */}
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-[var(--tectonic-border)] pb-6 print:hidden">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-[var(--tectonic-border)] px-3 py-1 font-mono text-[10.5px] tracking-[0.16em] uppercase opacity-75">
              <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Tect0nic Engineering Cohort</span>
            </div>
            <h1 className="font-display text-3xl font-bold tracking-tight sm:text-5xl">
              Internship Program
            </h1>
            <p className="mt-2 max-w-xl text-sm opacity-75 sm:text-base">
              Meet our cohort interns across Tect0nic and our specialized engineering wings.
            </p>
          </div>

          {!loadingPublic && isOpen && !submitted && (
            <button
              type="button"
              onClick={() => setShowForm((v) => !v)}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full bg-[var(--tectonic-ink)] px-6 py-2.5 text-sm font-semibold text-[var(--tectonic-bg)] shadow-sm transition-transform hover:-translate-y-0.5"
            >
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              <span>{showForm ? 'View Interns Directory' : 'Apply as an Intern'}</span>
            </button>
          )}

          {!loadingPublic && !isOpen && (
            <div className="inline-flex items-center gap-2 rounded-full border border-rose-500/30 bg-rose-500/10 px-4 py-2 font-mono text-xs font-semibold text-rose-500">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Applications Currently Closed</span>
            </div>
          )}
        </div>

        {/* 1. Printable Admission Card after Submit */}
        {submitted ? (
          <section className="rounded-3xl border border-[var(--tectonic-border)] bg-[var(--tectonic-surface)] p-6 shadow-sm sm:p-10">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--tectonic-border)] pb-6">
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 font-mono text-[11px] font-semibold text-emerald-600 uppercase">
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Application Recorded</span>
                </div>
                <h2 className="mt-3 font-display text-2xl font-bold sm:text-3xl">
                  Internship Admission Slip
                </h2>
                <p className="mt-1 text-sm opacity-70">
                  Save your Reference ID. Once approved by Tect0nic administration, use your Email +
                  Reference ID on the Portal Login page to activate your Intern ID &amp; Password.
                </p>
              </div>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[var(--tectonic-ink)] px-4 py-2 text-xs font-semibold text-[var(--tectonic-bg)] print:hidden"
              >
                <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Print / Save PDF</span>
              </button>
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-[var(--tectonic-border)] bg-[var(--tectonic-bg)] p-4">
                <div className="font-mono text-[10px] tracking-[0.14em] uppercase opacity-55">
                  Admission Reference ID
                </div>
                <div className="mt-1 font-mono text-xl font-bold">{submitted.reference_code}</div>
              </div>
              <div className="rounded-2xl border border-[var(--tectonic-border)] bg-[var(--tectonic-bg)] p-4">
                <div className="font-mono text-[10px] tracking-[0.14em] uppercase opacity-55">
                  Cohort · Wing · Track
                </div>
                <div className="mt-1 text-sm font-semibold">
                  {submitted.cohort || activeCohort} · {submitted.preferred_wing} · {submitted.track}
                </div>
              </div>
              <div className="rounded-2xl border border-[var(--tectonic-border)] bg-[var(--tectonic-bg)] p-4">
                <div className="font-mono text-[10px] tracking-[0.14em] uppercase opacity-55">
                  Applicant
                </div>
                <div className="mt-1 text-sm font-semibold">{submitted.full_name}</div>
                <div className="font-mono text-xs opacity-70">{submitted.email}</div>
              </div>
              <div className="rounded-2xl border border-[var(--tectonic-border)] bg-[var(--tectonic-bg)] p-4">
                <div className="font-mono text-[10px] tracking-[0.14em] uppercase opacity-55">
                  Status
                </div>
                <div className="mt-1 font-mono text-sm font-semibold uppercase">{submitted.status}</div>
                {submitted.attachment_name && (
                  <div className="mt-1 font-mono text-[11px] opacity-65">
                    File: {submitted.attachment_name}
                  </div>
                )}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-3 print:hidden">
              <button
                type="button"
                onClick={() => {
                  setSubmitted(null);
                  setShowForm(false);
                }}
                className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[var(--tectonic-border)] px-5 py-2.5 text-sm font-semibold"
              >
                <span>Back to Interns Directory</span>
              </button>
              <button
                type="button"
                onClick={onNavigatePortal}
                className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[var(--tectonic-ink)] px-5 py-2.5 text-sm font-semibold text-[var(--tectonic-bg)]"
              >
                <span>Go to Portal Login</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </section>
        ) : showForm && isOpen ? (
          /* 2. Full Admission Application Form (only when isOpen && clicked Apply) */
          <form
            onSubmit={handleSubmit}
            className="space-y-6 rounded-3xl border border-[var(--tectonic-border)] bg-[var(--tectonic-surface)] p-6 shadow-sm sm:p-8"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--tectonic-border)] pb-4">
              <div>
                <h2 className="font-display text-xl font-bold">Internship Admission Form</h2>
                <p className="text-xs opacity-70">
                  Cohort: <strong>{form.cohort}</strong> · Complete personal, guardian, and safety
                  verification details.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="cursor-pointer font-mono text-xs underline opacity-75 hover:opacity-100"
              >
                Cancel
              </button>
            </div>

            {error && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-500">
                {error}
              </div>
            )}

            {/* Section 1: Personal & Safety Verification */}
            <div className="space-y-3">
              <div className="flex items-center gap-2 font-mono text-[11px] font-bold tracking-[0.14em] uppercase opacity-70">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>01 · Personal, Contact &amp; Safety Verification</span>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-xs font-semibold">
                  Full Name *
                  <input
                    required
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    placeholder="Your full name"
                    className={fieldCls}
                  />
                </label>

                <label className="block text-xs font-semibold">
                  Email Address *
                  <input
                    required
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="you@email.com"
                    className={fieldCls}
                  />
                </label>

                <label className="block text-xs font-semibold">
                  Contact / WhatsApp Number *
                  <input
                    required
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="+880 1XXX-XXXXXX"
                    className={fieldCls}
                  />
                </label>

                <label className="block text-xs font-semibold">
                  Present / Permanent Address
                  <input
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    placeholder="House, Road, Area, City"
                    className={fieldCls}
                  />
                </label>

                <label className="block text-xs font-semibold">
                  Date of Birth *
                  <input
                    required
                    type="date"
                    value={form.dateOfBirth}
                    onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
                    className={fieldCls}
                  />
                </label>

                <label className="block text-xs font-semibold">
                  Blood Group *
                  <select
                    value={form.bloodGroup}
                    onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}
                    className={fieldCls}
                  >
                    {BLOOD_GROUPS.map((bg) => (
                      <option key={bg} value={bg}>
                        {bg}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block text-xs font-semibold sm:col-span-2">
                  NID or Birth Certificate Number (Safety Proof) *
                  <input
                    required
                    value={form.nidOrBirthCert}
                    onChange={(e) => setForm({ ...form, nidOrBirthCert: e.target.value })}
                    placeholder="10/13/17-digit NID or Birth Registration Number"
                    className={fieldCls}
                  />
                </label>
              </div>
            </div>

            {/* Section 2: Parents & Guardian Information */}
            <div className="space-y-3 border-t border-[var(--tectonic-border)] pt-5">
              <div className="font-mono text-[11px] font-bold tracking-[0.14em] uppercase opacity-70">
                02 · Parents / Guardian Information
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-xs font-semibold">
                  Father&apos;s Name *
                  <input
                    required
                    value={form.fatherName}
                    onChange={(e) => setForm({ ...form, fatherName: e.target.value })}
                    placeholder="Father's full name"
                    className={fieldCls}
                  />
                </label>
                <label className="block text-xs font-semibold">
                  Father&apos;s Occupation / Job *
                  <input
                    required
                    value={form.fatherOccupation}
                    onChange={(e) => setForm({ ...form, fatherOccupation: e.target.value })}
                    placeholder="e.g. Engineer / Business / Govt Service"
                    className={fieldCls}
                  />
                </label>
                <label className="block text-xs font-semibold">
                  Father&apos;s Contact Number *
                  <input
                    required
                    value={form.fatherPhone}
                    onChange={(e) => setForm({ ...form, fatherPhone: e.target.value })}
                    placeholder="+880 1XXX-XXXXXX"
                    className={fieldCls}
                  />
                </label>
                <label className="block text-xs font-semibold">
                  Father&apos;s NID Number (Extra Safety — Optional)
                  <input
                    value={form.fatherNid}
                    onChange={(e) => setForm({ ...form, fatherNid: e.target.value })}
                    placeholder="Optional NID number"
                    className={fieldCls}
                  />
                </label>

                <label className="block text-xs font-semibold">
                  Mother&apos;s Name *
                  <input
                    required
                    value={form.motherName}
                    onChange={(e) => setForm({ ...form, motherName: e.target.value })}
                    placeholder="Mother's full name"
                    className={fieldCls}
                  />
                </label>
                <label className="block text-xs font-semibold">
                  Mother&apos;s Occupation / Job *
                  <input
                    required
                    value={form.motherOccupation}
                    onChange={(e) => setForm({ ...form, motherOccupation: e.target.value })}
                    placeholder="e.g. Homemaker / Teacher / Doctor"
                    className={fieldCls}
                  />
                </label>
                <label className="block text-xs font-semibold">
                  Mother&apos;s Contact Number *
                  <input
                    required
                    value={form.motherPhone}
                    onChange={(e) => setForm({ ...form, motherPhone: e.target.value })}
                    placeholder="+880 1XXX-XXXXXX"
                    className={fieldCls}
                  />
                </label>
                <label className="block text-xs font-semibold">
                  Mother&apos;s NID Number (Extra Safety — Optional)
                  <input
                    value={form.motherNid}
                    onChange={(e) => setForm({ ...form, motherNid: e.target.value })}
                    placeholder="Optional NID number"
                    className={fieldCls}
                  />
                </label>
              </div>
            </div>

            {/* Section 3: Wing, Track, Academic & Files */}
            <div className="space-y-3 border-t border-[var(--tectonic-border)] pt-5">
              <div className="font-mono text-[11px] font-bold tracking-[0.14em] uppercase opacity-70">
                03 · Wing, Engineering Track &amp; Portfolio
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-xs font-semibold">
                  Preferred Wing (Tect0nic = Mother Company)
                  <select
                    value={form.preferredWing}
                    onChange={(e) => handleWingChange(e.target.value)}
                    className={fieldCls}
                  >
                    {wingOptions.map((w) => (
                      <option key={w} value={w}>
                        {w === 'Tect0nic' ? 'Tect0nic (Mother Company — Primary)' : w}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block text-xs font-semibold">
                  Engineering Track ({form.preferredWing})
                  <select
                    value={form.track}
                    onChange={(e) => setForm({ ...form, track: e.target.value })}
                    className={fieldCls}
                  >
                    {currentWingTracks.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block text-xs font-semibold">
                  University / Institution
                  <input
                    value={form.institution}
                    onChange={(e) => setForm({ ...form, institution: e.target.value })}
                    placeholder="CUET / IIUC / Chittagong University"
                    className={fieldCls}
                  />
                </label>

                <label className="block text-xs font-semibold">
                  Department / Semester
                  <input
                    value={form.department}
                    onChange={(e) => setForm({ ...form, department: e.target.value })}
                    placeholder="CSE · 6th Semester"
                    className={fieldCls}
                  />
                </label>

                <label className="block text-xs font-semibold">
                  Portfolio / GitHub / LinkedIn URL
                  <input
                    type="url"
                    value={form.portfolioUrl}
                    onChange={(e) => setForm({ ...form, portfolioUrl: e.target.value })}
                    placeholder="https://github.com/username"
                    className={fieldCls}
                  />
                </label>

                <label className="block text-xs font-semibold">
                  Cohort
                  <select
                    value={form.cohort}
                    onChange={(e) => setForm({ ...form, cohort: e.target.value })}
                    className={fieldCls}
                  >
                    {cohorts.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div>
                <div className="mb-1 text-xs font-semibold">
                  Your Photo (JPG, PNG or WebP — optional)
                </div>
                <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-dashed border-[var(--tectonic-border)] bg-[var(--tectonic-bg)] px-4 py-3 text-xs transition-colors hover:border-[var(--tectonic-ink)]">
                  <span className="flex items-center gap-3">
                    {form.photoUrl ? (
                      <>
                        <img
                          src={form.photoUrl}
                          alt=""
                          className="h-11 w-11 rounded-full object-cover"
                        />
                        <span className="font-semibold">Photo added</span>
                      </>
                    ) : (
                      <>
                        <Upload className="h-4 w-4 opacity-60" aria-hidden="true" />
                        <span className="opacity-70">Upload a clear photo of yourself</span>
                      </>
                    )}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handlePhotoChange}
                    className="hidden"
                  />
                  {form.photoUrl && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        setForm((p) => ({ ...p, photoUrl: '' }));
                      }}
                      className="font-mono text-[11px] text-rose-500 underline"
                    >
                      Remove
                    </button>
                  )}
                </label>
              </div>

              <div>
                <div className="mb-1 text-xs font-semibold">
                  Attach CV / Resume / Project File (PDF, DOCX, PNG — Max 1.5 MB)
                </div>
                <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-dashed border-[var(--tectonic-border)] bg-[var(--tectonic-bg)] px-4 py-3 text-xs transition-colors hover:border-[var(--tectonic-ink)]">
                  <span className="flex items-center gap-2">
                    {form.attachmentName ? (
                      <>
                        <FileCheck2 className="h-4 w-4 text-emerald-500" aria-hidden="true" />
                        <span className="font-semibold">{form.attachmentName}</span>
                      </>
                    ) : (
                      <>
                        <Upload className="h-4 w-4 opacity-60" aria-hidden="true" />
                        <span className="opacity-70">Choose file to upload (optional)</span>
                      </>
                    )}
                  </span>
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.zip"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  {form.attachmentName && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        setForm((p) => ({ ...p, attachmentUrl: '', attachmentName: '' }));
                      }}
                      className="font-mono text-[11px] text-rose-500 underline"
                    >
                      Remove
                    </button>
                  )}
                </label>
              </div>
            </div>

            {/* Section 4: Interest & Motivation */}
            <div className="space-y-3 border-t border-[var(--tectonic-border)] pt-5">
              <div className="font-mono text-[11px] font-bold tracking-[0.14em] uppercase opacity-70">
                04 · Interest &amp; Skills
              </div>

              <label className="block text-xs font-semibold">
                Why do you want to join Tect0nic? (2–3 words) *
                <input
                  required
                  value={form.interestKeywords}
                  onChange={(e) => setForm({ ...form, interestKeywords: e.target.value })}
                  placeholder="e.g. Build Real Systems / Learn AI Engineering"
                  className={fieldCls}
                />
              </label>

              <label className="block text-xs font-semibold">
                Skills, Past Projects &amp; Goals *
                <textarea
                  required
                  rows={4}
                  value={form.motivation}
                  onChange={(e) => setForm({ ...form, motivation: e.target.value })}
                  placeholder="Share your technical skills, projects you've built, and what you aim to learn..."
                  className={fieldCls}
                />
              </label>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[var(--tectonic-ink)] px-6 py-3 text-sm font-semibold text-[var(--tectonic-bg)] disabled:opacity-60 sm:w-auto"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              <span>{submitting ? 'Submitting...' : 'Submit Admission Form'}</span>
            </button>
          </form>
        ) : selectedIntern ? (
          /* 2.5 Public Intern Profile (Shows ONLY sections/items marked Public by the Intern) */
          <section className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={closeInternProfile}
                className="inline-flex cursor-pointer items-center gap-2 font-mono text-xs font-semibold opacity-75 hover:opacity-100"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Back to Interns Directory</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const shareUrl = `${window.location.origin}/internship/${selectedIntern.profile_slug}`;
                  navigator.clipboard?.writeText(shareUrl);
                  setCopiedSlug(true);
                  window.setTimeout(() => setCopiedSlug(false), 2000);
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--tectonic-border)] bg-[var(--tectonic-surface)] px-3.5 py-1.5 font-mono text-[11px] font-semibold transition-colors hover:border-[var(--tectonic-ink)]"
              >
                {copiedSlug ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
                    <span>Copied! /internship/{selectedIntern.profile_slug}</span>
                  </>
                ) : (
                  <>
                    <Share2 className="h-3.5 w-3.5 text-teal-500" aria-hidden="true" />
                    <span>Share Profile (/internship/{selectedIntern.profile_slug})</span>
                  </>
                )}
              </button>
            </div>

            <div className="rounded-3xl border border-[var(--tectonic-border)] bg-[var(--tectonic-surface)] p-6 shadow-sm sm:p-8">
              <div className="flex flex-wrap items-center gap-5 border-b border-[var(--tectonic-border)] pb-6">
                {selectedIntern.avatar_url ? (
                  <img
                    src={selectedIntern.avatar_url}
                    alt={selectedIntern.full_name}
                    className="h-20 w-20 shrink-0 rounded-2xl border border-[var(--tectonic-border)] object-cover"
                  />
                ) : (
                  <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-[var(--tectonic-ink)] font-mono text-xl font-bold text-[var(--tectonic-bg)]">
                    {selectedIntern.full_name
                      .split(' ')
                      .map((p) => p[0])
                      .join('')
                      .slice(0, 2)
                      .toUpperCase()}
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-teal-500/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-teal-600 uppercase">
                      {selectedIntern.cohort}
                    </span>
                    <span className="font-mono text-[11px] opacity-65">
                      {selectedIntern.wing} · {selectedIntern.track}
                    </span>
                  </div>
                  <h2 className="mt-1 font-display text-2xl font-bold tracking-tight sm:text-3xl">
                    {selectedIntern.full_name}
                  </h2>
                  <p className="font-mono text-xs opacity-70">
                    {selectedIntern.role_title} · {selectedIntern.email}
                    {selectedIntern.phone ? ` · ${selectedIntern.phone}` : ''}
                    {selectedIntern.institution ? ` · ${selectedIntern.institution}` : ''}
                  </p>
                </div>

                {selectedIntern.portfolio_url && (
                  <a
                    href={selectedIntern.portfolio_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--tectonic-border)] px-4 py-2 font-mono text-xs font-semibold hover:bg-[var(--tectonic-ink)] hover:text-[var(--tectonic-bg)]"
                  >
                    <span>Portfolio</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                )}
              </div>

              {/* Mandatory Official Company Recognitions & Leadership Notes */}
              {selectedIntern.companyRecognitions &&
                selectedIntern.companyRecognitions.length > 0 && (
                  <div className="mt-6 space-y-3">
                    <div className="flex items-center gap-2 font-mono text-[10.5px] font-bold tracking-[0.14em] text-amber-500 uppercase">
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Official Tect0nic Recognitions &amp; Leadership Notes</span>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {selectedIntern.companyRecognitions.map((rec) => (
                        <div
                          key={rec.id}
                          className="rounded-2xl border border-amber-500/30 bg-amber-500/[0.06] p-4"
                        >
                          <div className="font-mono text-[10px] font-bold text-amber-600 uppercase dark:text-amber-300">
                            {rec.kind === 'note' ? 'Leadership Note' : 'Company Award'} ·{' '}
                            {rec.issued_by}
                          </div>
                          <div className="mt-1 text-sm font-bold">{rec.title}</div>
                          <p className="mt-1 text-xs leading-relaxed opacity-85">{rec.message}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

              {/* Premium Animated Review Card (Intern's Tect0nic Journey) */}
              {selectedIntern.companyReview && (
                <div className="group relative mt-6 overflow-hidden rounded-3xl border border-teal-500/30 bg-gradient-to-br from-teal-500/10 via-transparent to-sky-500/10 p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">
                  <div className="flex flex-col items-center text-center">
                    <div className="relative mb-3">
                      <div className="absolute -inset-1 rounded-full bg-gradient-to-r from-teal-400 to-sky-400 opacity-60 blur-xs transition-opacity duration-300 group-hover:opacity-100" />
                      {selectedIntern.avatar_url ? (
                        <img
                          src={selectedIntern.avatar_url}
                          alt={selectedIntern.full_name}
                          className="relative h-14 w-14 rounded-full border-2 border-[var(--tectonic-bg)] object-cover"
                        />
                      ) : (
                        <div className="relative flex h-14 w-14 items-center justify-center rounded-full bg-[var(--tectonic-ink)] font-mono text-sm font-bold text-[var(--tectonic-bg)]">
                          {selectedIntern.full_name.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-[0.14em] text-teal-600 uppercase dark:text-teal-300">
                      <MessageSquareQuote className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Tect0nic Internship Journey</span>
                    </div>
                    <p className="mt-3 max-w-2xl text-sm leading-relaxed italic opacity-90 sm:text-base">
                      &ldquo;{selectedIntern.companyReview}&rdquo;
                    </p>
                  </div>
                </div>
              )}

              {/* Public Bio */}
              {selectedIntern.bio && (
                <div className="mt-6">
                  <div className="font-mono text-[10.5px] font-bold tracking-[0.14em] uppercase opacity-60">
                    Overview
                  </div>
                  <p className="mt-2 text-sm leading-relaxed opacity-85">{selectedIntern.bio}</p>
                </div>
              )}

              {/* Public Skills */}
              {selectedIntern.skills && selectedIntern.skills.length > 0 && (
                <div className="mt-6">
                  <div className="font-mono text-[10.5px] font-bold tracking-[0.14em] uppercase opacity-60">
                    Skills &amp; Stack
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {selectedIntern.skills.map((s) => (
                      <span
                        key={s}
                        className="rounded-full border border-[var(--tectonic-border)] bg-[var(--tectonic-bg)] px-3 py-1 font-mono text-xs font-medium"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Public AI-Extracted Projects */}
              {selectedIntern.projects && selectedIntern.projects.length > 0 && (
                <div className="mt-6 space-y-3 border-t border-[var(--tectonic-border)] pt-6">
                  <div className="flex items-center gap-2 font-mono text-[10.5px] font-bold tracking-[0.14em] uppercase opacity-60">
                    <FolderGit2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Featured Projects</span>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {selectedIntern.projects.map((p, idx) => (
                      <div
                        key={idx}
                        className="rounded-2xl border border-[var(--tectonic-border)] bg-[var(--tectonic-bg)] p-4"
                      >
                        <div className="text-sm font-bold">{p.title}</div>
                        <p className="mt-1 text-xs opacity-75">{p.summary}</p>
                        {p.techStack && p.techStack.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1">
                            {p.techStack.map((t) => (
                              <span
                                key={t}
                                className="rounded bg-teal-500/10 px-1.5 py-0.5 font-mono text-[10px] text-teal-600"
                              >
                                {t}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Public Showcase Gallery */}
              {selectedIntern.showcaseItems.length > 0 && (
                <div className="mt-6 space-y-3 border-t border-[var(--tectonic-border)] pt-6">
                  <div className="flex items-center gap-2 font-mono text-[10.5px] font-bold tracking-[0.14em] uppercase opacity-60">
                    <FolderGit2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Work &amp; Showcase Gallery</span>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    {selectedIntern.showcaseItems.map((item) => (
                      <article
                        key={item.id}
                        className="overflow-hidden rounded-2xl border border-[var(--tectonic-border)] bg-[var(--tectonic-bg)]"
                      >
                        {item.image_url && (
                          <img
                            src={item.image_url}
                            alt={item.title}
                            className="h-44 w-full object-cover"
                          />
                        )}
                        <div className="p-4">
                          <h3 className="text-sm font-bold">{item.title}</h3>
                          {item.subtitle && (
                            <div className="font-mono text-[11px] opacity-60">{item.subtitle}</div>
                          )}
                          {item.description && (
                            <p className="mt-1.5 text-xs opacity-80">{item.description}</p>
                          )}
                          {item.link_url && (
                            <a
                              href={item.link_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mt-2 inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-teal-600 underline"
                            >
                              <span>View Work</span>
                              <ExternalLink className="h-3 w-3" aria-hidden="true" />
                            </a>
                          )}
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              )}

              {/* Public Achievements & Certificates */}
              {(selectedIntern.achievementItems.length > 0 ||
                (selectedIntern.aiAchievements && selectedIntern.aiAchievements.length > 0)) && (
                <div className="mt-6 space-y-3 border-t border-[var(--tectonic-border)] pt-6">
                  <div className="flex items-center gap-2 font-mono text-[10.5px] font-bold tracking-[0.14em] uppercase opacity-60">
                    <Award className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Achievements &amp; Certificates</span>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    {selectedIntern.achievementItems.map((item) => (
                      <article
                        key={item.id}
                        className="overflow-hidden rounded-2xl border border-[var(--tectonic-border)] bg-[var(--tectonic-bg)]"
                      >
                        {item.image_url && (
                          <img
                            src={item.image_url}
                            alt={item.title}
                            className="h-44 w-full object-cover"
                          />
                        )}
                        <div className="p-4">
                          <h3 className="text-sm font-bold">{item.title}</h3>
                          {(item.subtitle || item.item_date) && (
                            <div className="font-mono text-[11px] opacity-60">
                              {item.subtitle} {item.item_date ? `· ${item.item_date}` : ''}
                            </div>
                          )}
                          {item.description && (
                            <p className="mt-1.5 text-xs opacity-80">{item.description}</p>
                          )}
                        </div>
                      </article>
                    ))}
                    {selectedIntern.aiAchievements?.map((ach, idx) => (
                      <article
                        key={`ai-${idx}`}
                        className="rounded-2xl border border-[var(--tectonic-border)] bg-[var(--tectonic-bg)] p-4"
                      >
                        <h3 className="text-sm font-bold">{ach.title}</h3>
                        {(ach.issuer || ach.date) && (
                          <div className="font-mono text-[11px] opacity-60">
                            {ach.issuer} {ach.date ? `· ${ach.date}` : ''}
                          </div>
                        )}
                        {ach.summary && <p className="mt-1.5 text-xs opacity-80">{ach.summary}</p>}
                      </article>
                    ))}
                  </div>
                </div>
              )}

              {/* Public AI-Extracted Experience */}
              {selectedIntern.experience && selectedIntern.experience.length > 0 && (
                <div className="mt-6 space-y-3 border-t border-[var(--tectonic-border)] pt-6">
                  <div className="flex items-center gap-2 font-mono text-[10.5px] font-bold tracking-[0.14em] uppercase opacity-60">
                    <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Experience</span>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {selectedIntern.experience.map((ex, idx) => (
                      <div
                        key={idx}
                        className="rounded-2xl border border-[var(--tectonic-border)] bg-[var(--tectonic-bg)] p-4"
                      >
                        <div className="text-sm font-bold">{ex.role}</div>
                        <div className="font-mono text-[11px] opacity-60">
                          {ex.org} {ex.period ? `· ${ex.period}` : ''}
                        </div>
                        {ex.summary && <p className="mt-1.5 text-xs opacity-75">{ex.summary}</p>}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {!selectedIntern.bio &&
                (!selectedIntern.skills || selectedIntern.skills.length === 0) &&
                (!selectedIntern.projects || selectedIntern.projects.length === 0) &&
                (!selectedIntern.experience || selectedIntern.experience.length === 0) &&
                (!selectedIntern.companyRecognitions ||
                  selectedIntern.companyRecognitions.length === 0) &&
                !selectedIntern.companyReview &&
                selectedIntern.showcaseItems.length === 0 &&
                selectedIntern.achievementItems.length === 0 && (
                  <div className="mt-6 rounded-2xl border border-dashed border-[var(--tectonic-border)] p-6 text-center font-mono text-xs opacity-60">
                    This intern hasn&apos;t made any additional showcase or achievement items public yet.
                  </div>
                )}
            </div>
          </section>
        ) : (
          /* 3. Cohort-wise Interns Directory (Photo + Name + Email ONLY, Clickable to View Public Profile) */
          <section className="space-y-8">
            {loadingPublic || loadingProfile ? (
              <div className="rounded-3xl border border-[var(--tectonic-border)] bg-[var(--tectonic-surface)] p-6">
                <TectonicInlineLoader
                  label={loadingProfile ? 'Opening Intern Profile' : 'Loading Cohorts & Interns'}
                />
              </div>
            ) : interns.length === 0 ? (
              <div className="rounded-3xl border border-[var(--tectonic-border)] bg-[var(--tectonic-surface)] p-10 text-center">
                <Users className="mx-auto mb-3 h-7 w-7 opacity-40" aria-hidden="true" />
                <div className="text-sm font-semibold">No active interns listed yet</div>
                <p className="mt-1 text-xs opacity-65">
                  {isOpen
                    ? 'Click "Apply as an Intern" above to submit your admission application.'
                    : 'Internship applications are currently closed.'}
                </p>
              </div>
            ) : (
              internsByCohort.map(([cohortName, cohortInterns]) => {
                if (cohortInterns.length === 0) return null;
                return (
                  <div key={cohortName} className="space-y-4">
                    {/* Cohort Header Above Each Cohort's List */}
                    <div className="flex items-center justify-between border-b border-[var(--tectonic-border)] pb-2.5">
                      <div className="flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full bg-teal-500" />
                        <h2 className="font-mono text-xs font-bold tracking-[0.14em] uppercase">
                          {cohortName}
                        </h2>
                      </div>
                      <span className="font-mono text-[11px] opacity-60">
                        {cohortInterns.length} {cohortInterns.length === 1 ? 'Intern' : 'Interns'}
                      </span>
                    </div>

                    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                      {cohortInterns.map((intern) => {
                        const initials = intern.full_name
                          .split(' ')
                          .map((p) => p[0])
                          .join('')
                          .slice(0, 2)
                          .toUpperCase();
                        return (
                          <button
                            key={intern.id}
                            type="button"
                            onMouseEnter={() => prefetchInternProfile(intern.profile_slug || intern.id)}
                            onFocus={() => prefetchInternProfile(intern.profile_slug || intern.id)}
                            onClick={() => openInternProfile(intern.profile_slug || intern.id)}
                            className="flex cursor-pointer items-center gap-4 rounded-2xl border border-[var(--tectonic-border)] bg-[var(--tectonic-surface)] p-5 text-left shadow-xs transition-transform hover:-translate-y-0.5 hover:border-[var(--tectonic-ink)]"
                          >
                            {intern.avatar_url ? (
                              <img
                                src={intern.avatar_url}
                                alt={intern.full_name}
                                className="h-14 w-14 shrink-0 rounded-full border border-[var(--tectonic-border)] object-cover"
                              />
                            ) : (
                              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[var(--tectonic-ink)] font-mono text-sm font-bold text-[var(--tectonic-bg)]">
                                {initials}
                              </div>
                            )}

                            <div className="min-w-0">
                              <h3 className="truncate text-base font-bold tracking-tight">
                                {intern.full_name}
                              </h3>
                              <p className="truncate font-mono text-xs opacity-65">{intern.email}</p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })
            )}

            {/* Premium Animated Intern Review / Journey Cards */}
            {reviews.length > 0 && (
              <div className="space-y-5 border-t border-[var(--tectonic-border)] pt-10">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-bold tracking-[0.14em] text-teal-600 uppercase dark:text-teal-400">
                      <MessageSquareQuote className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Intern Voices &amp; Journeys</span>
                    </div>
                    <h2 className="mt-1 font-display text-2xl font-bold tracking-tight">
                      Life at Tect0nic
                    </h2>
                  </div>
                </div>

                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {reviews.map((rev) => {
                    const initials = rev.full_name
                      .split(' ')
                      .map((p) => p[0])
                      .join('')
                      .slice(0, 2)
                      .toUpperCase();
                    return (
                      <article
                        key={rev.id}
                        onMouseEnter={() => prefetchInternProfile(rev.profile_slug || rev.id)}
                        onClick={() => openInternProfile(rev.profile_slug || rev.id)}
                        className="group relative cursor-pointer overflow-hidden rounded-3xl border border-[var(--tectonic-border)] bg-[var(--tectonic-surface)] p-6 shadow-xs transition-all duration-300 hover:-translate-y-1.5 hover:border-teal-500/50 hover:shadow-xl"
                      >
                        <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-teal-400 via-sky-400 to-emerald-400 opacity-70 transition-opacity duration-300 group-hover:opacity-100" />
                        <div className="flex flex-col items-center text-center">
                          <div className="relative mb-3">
                            <div className="absolute -inset-1 rounded-full bg-gradient-to-r from-teal-400 to-sky-400 opacity-35 blur-xs transition-opacity duration-300 group-hover:opacity-90" />
                            {rev.avatar_url ? (
                              <img
                                src={rev.avatar_url}
                                alt={rev.full_name}
                                className="relative h-16 w-16 rounded-full border-2 border-[var(--tectonic-bg)] object-cover"
                              />
                            ) : (
                              <div className="relative flex h-16 w-16 items-center justify-center rounded-full bg-[var(--tectonic-ink)] font-mono text-sm font-bold text-[var(--tectonic-bg)]">
                                {initials}
                              </div>
                            )}
                          </div>

                          <h3 className="text-sm font-bold tracking-tight">{rev.full_name}</h3>
                          <div className="font-mono text-[10.5px] opacity-65">
                            {rev.role_title} · {rev.wing} ({rev.cohort})
                          </div>

                          <p className="mt-4 line-clamp-5 text-xs leading-relaxed italic opacity-85">
                            &ldquo;{rev.company_review}&rdquo;
                          </p>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
