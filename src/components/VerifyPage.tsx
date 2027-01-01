import { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  BadgeCheck,
  Check,
  Copy,
  Globe,
  Mail,
  Share2,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { TectonicLogoMark } from './TectonicLogoMark';

/**
 * Tectonic Verified Identity — DESIGN SAMPLE ONLY.
 *
 * The ID-card QR/barcode will point at /verify/<ID> on the official site
 * (printed cards should encode the permanent hub
 * tect0nicofficial.github.io/verify/<ID>, which redirects here, so a
 * future domain change only updates the hub redirect).
 *
 * Everything below is hardcoded sample data for design approval.
 * Production needs: identity records in the DB (admin-managed), a public
 * read-only /api/verify/:id endpoint, real portfolio URLs, and status
 * revocation (Active / Suspended / Expired) driven from the admin panel.
 * Unknown fields are shown as "—" on purpose; nothing is invented.
 */

interface SampleIdentity {
  id: string;
  switcherLabel: string;
  name: string;
  role: string;
  secondary: string;
  department: string;
  bloodGroup: string;
  status: 'Active';
  photo?: string;
  initials: string;
}

const SAMPLE_IDENTITIES: SampleIdentity[] = [
  {
    id: 'TE-001',
    switcherLabel: 'CEO',
    name: 'Kazi Ahammad Ullah',
    role: 'Co-Founder & CEO, Tectonic',
    secondary: 'Executive Direction · Tectonic',
    department: 'Executive',
    bloodGroup: '—',
    status: 'Active',
    photo: '/assets/verify/te-001.webp',
    initials: 'KU',
  },
  {
    id: 'TE-002',
    switcherLabel: 'CMO',
    name: 'Md. Tahmidul Alam Ahad',
    role: 'Co-Founder & CMO, Tectonic',
    secondary: 'Backend Developer · CEO, আরোহণ',
    department: 'Executive',
    bloodGroup: 'AB+',
    status: 'Active',
    photo: '/assets/verify/te-002.webp',
    initials: 'TA',
  },
  {
    id: 'TE-003',
    switcherLabel: 'COO',
    name: 'Alahi Majnur Osama',
    role: 'Co-Founder & COO, Tectonic',
    secondary: 'Delivery Operations · CODEX & Logic Lab',
    department: 'Executive',
    bloodGroup: '—',
    status: 'Active',
    photo: '/assets/verify/te-003.webp',
    initials: 'AO',
  },
  {
    id: 'TE-004',
    switcherLabel: 'CTO',
    name: 'Tajwar Saiyeed Abid',
    role: 'Co-Founder & CTO, Tectonic',
    secondary: 'Systems Architecture · Engineering Core',
    department: 'Executive',
    bloodGroup: '—',
    status: 'Active',
    photo: '/assets/verify/te-004.webp',
    initials: 'TA',
  },
  {
    id: 'TE-005',
    switcherLabel: 'Manager',
    name: 'Sample Manager',
    role: 'Manager, Tectonic',
    secondary: 'Sample profile — real manager data goes here',
    department: '—',
    bloodGroup: '—',
    status: 'Active',
    initials: 'SM',
  },
];

const TEAL = '#32726c';
const TEAL_BRIGHT = '#35c4b5';

function VerifiedSeal({ valid }: { valid: boolean }) {
  // Processing ring -> tick, once per profile view.
  const [done, setDone] = useState(false);
  useEffect(() => {
    setDone(false);
    const t = window.setTimeout(() => setDone(true), 850);
    return () => window.clearTimeout(t);
  }, [valid]);

  return (
    <div className="relative h-16 w-16 shrink-0" aria-hidden="true">
      <svg viewBox="0 0 64 64" className="h-full w-full">
        <defs>
          <linearGradient id="tc-verify-holo" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={TEAL} />
            <stop offset="55%" stopColor={TEAL_BRIGHT} />
            <stop offset="100%" stopColor="#7c6cf0" />
          </linearGradient>
        </defs>
        <circle cx="32" cy="32" r="29" fill="none" stroke="url(#tc-verify-holo)" strokeWidth="2.5" opacity="0.35" />
        {!done && valid ? (
          <circle
            cx="32"
            cy="32"
            r="29"
            fill="none"
            stroke="url(#tc-verify-holo)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray="46 137"
            className="tc-verify-spin"
            style={{ transformOrigin: '32px 32px' }}
          />
        ) : null}
        <path
          d="M32 12 L46 17 V31 C46 41 40 48 32 52 C24 48 18 41 18 31 V17 Z"
          fill={valid ? 'url(#tc-verify-holo)' : 'none'}
          stroke={valid ? 'none' : '#d97706'}
          strokeWidth="2.5"
          className={done || !valid ? 'tc-verify-pop' : undefined}
          style={{ transformOrigin: '32px 32px', opacity: valid && !done ? 0.25 : 1 }}
        />
        {valid && done ? (
          <path
            d="M24.5 32.5 L29.5 37.5 L40 26"
            fill="none"
            stroke="#ffffff"
            strokeWidth="3.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="24"
            className="tc-verify-tick"
          />
        ) : null}
        {!valid ? (
          <path
            d="M26 26 L38 38 M38 26 L26 38"
            fill="none"
            stroke="#d97706"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
        ) : null}
      </svg>
    </div>
  );
}

export function VerifyPage({ id, isDark }: { id: string; isDark: boolean }) {
  const [currentId, setCurrentId] = useState(() => (id || 'TE-002').toUpperCase());
  const [copied, setCopied] = useState(false);
  const [checkedAt, setCheckedAt] = useState('');

  useEffect(() => {
    setCurrentId((id || 'TE-002').toUpperCase());
  }, [id]);

  useEffect(() => {
    const onPop = () => {
      const seg = window.location.pathname.replace(/^\/verify\/?/i, '').replace(/\/+$/, '');
      setCurrentId((seg || 'TE-002').toUpperCase());
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    setCheckedAt(
      new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    );
    setCopied(false);
  }, [currentId]);

  const person = useMemo(
    () => SAMPLE_IDENTITIES.find((p) => p.id === currentId),
    [currentId],
  );

  const switchTo = (nextId: string) => {
    if (nextId === currentId) return;
    window.history.pushState(null, '', `/verify/${nextId}`);
    setCurrentId(nextId);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const shareLink = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Tectonic Verified Identity', url });
        return;
      } catch {
        /* user dismissed — fall through to copy */
      }
    }
    void copyLink();
  };

  return (
    <div className="relative min-h-dvh overflow-x-clip bg-[var(--tc-bg)] text-[var(--tc-ink)]">
      <style>{`
        @keyframes tcVerifySpin { to { transform: rotate(360deg); } }
        @keyframes tcVerifyPop { 0% { transform: scale(0.82); } 60% { transform: scale(1.06); } 100% { transform: scale(1); } }
        @keyframes tcVerifyTick { from { stroke-dashoffset: 24; } to { stroke-dashoffset: 0; } }
        @keyframes tcVerifyRise { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes tcVerifyHolo { from { background-position: 0% 50%; } to { background-position: 200% 50%; } }
        .tc-verify-spin { animation: tcVerifySpin 0.85s linear infinite; }
        .tc-verify-pop { animation: tcVerifyPop 0.45s cubic-bezier(0.22,1,0.36,1) both; }
        .tc-verify-tick { animation: tcVerifyTick 0.4s cubic-bezier(0.22,1,0.36,1) both; }
        .tc-verify-rise { animation: tcVerifyRise 0.55s cubic-bezier(0.22,1,0.36,1) both; }
        .tc-verify-holo-strip {
          background: linear-gradient(90deg, ${TEAL}, ${TEAL_BRIGHT}, #7c6cf0, ${TEAL_BRIGHT}, ${TEAL});
          background-size: 200% 100%;
          animation: tcVerifyHolo 7s linear infinite;
        }
        .tc-verify-guilloche {
          background-image:
            repeating-radial-gradient(circle at 18% 12%, transparent 0 26px, color-mix(in srgb, ${TEAL_BRIGHT} 7%, transparent) 26px 27px),
            repeating-radial-gradient(circle at 84% 88%, transparent 0 30px, color-mix(in srgb, ${TEAL} 6%, transparent) 30px 31px);
        }
        html.tc-lite .tc-verify-holo-strip { animation: none; }
        @media (prefers-reduced-motion: reduce) {
          .tc-verify-spin, .tc-verify-pop, .tc-verify-tick, .tc-verify-rise, .tc-verify-holo-strip { animation: none; }
        }
      `}</style>

      {/* soft teal ambience, transform/opacity only */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[420px]"
        style={{
          background: `radial-gradient(560px 300px at 50% -60px, color-mix(in srgb, ${TEAL_BRIGHT} 20%, transparent), transparent 70%)`,
        }}
      />

      <div className="relative mx-auto w-full max-w-[980px] px-4 pb-10 pt-5 sm:px-6 sm:pt-8">
        {/* Header */}
        <header className="flex items-center justify-between gap-3">
          <a href="/" aria-label="Tectonic home" className="inline-flex shrink-0">
            <TectonicLogoMark inverted={isDark} height={30} />
          </a>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/50 bg-amber-500/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-amber-700 dark:text-amber-300">
            Sample · নমুনা
          </span>
        </header>

        <div className="mt-7 text-center sm:mt-9">
          <p
            className="text-[11px] font-bold uppercase tracking-[0.28em]"
            style={{ color: TEAL }}
          >
            Tectonic Verified Identity
          </p>
          <h1 className="mt-2 text-[26px] font-extrabold leading-tight tracking-tight sm:text-4xl">
            {person ? 'Verified Profile' : 'Not Verified'}
          </h1>
          <p className="mx-auto mt-2 max-w-[520px] text-sm leading-relaxed text-[var(--tc-muted)]">
            {person
              ? 'This ID card is issued by Tectonic. The profile below is the official record for this card.'
              : 'No official Tectonic record matches this ID. Treat this card as unverified.'}
          </p>
        </div>

        {/* Sample-only switcher (production: each person has their own link) */}
        <nav
          aria-label="Sample profiles"
          className="mx-auto mt-6 flex max-w-[560px] flex-wrap items-center justify-center gap-1.5 rounded-full border border-[var(--tc-border)] bg-[var(--tc-surface)] p-1.5"
        >
          {SAMPLE_IDENTITIES.map((p) => {
            const active = p.id === currentId;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => switchTo(p.id)}
                aria-pressed={active}
                className="min-h-[40px] flex-1 cursor-pointer rounded-full px-3 text-[13px] font-bold transition-[transform,background-color,color] duration-200 active:scale-[0.97]"
                style={
                  active
                    ? { backgroundColor: TEAL, color: '#ffffff' }
                    : { color: 'var(--tc-muted)' }
                }
              >
                {p.switcherLabel}
              </button>
            );
          })}
        </nav>
        <p className="mt-2 text-center text-[11px] text-[var(--tc-muted)]">
          Switcher is only for this sample — each person gets their own link, like
          tect0nic.com/verify/TE-001
        </p>

        {person ? (
          <article
            key={person.id}
            className="tc-verify-rise tc-verify-guilloche relative mx-auto mt-6 overflow-hidden rounded-[28px] border border-[var(--tc-border)] bg-[var(--tc-card)] shadow-[0_24px_60px_rgba(0,0,0,0.14)]"
          >
            <div className="tc-verify-holo-strip h-[5px] w-full" aria-hidden="true" />
            <div className="grid sm:grid-cols-[300px_1fr]">
              {/* Identity side */}
              <div
                className="relative flex flex-col items-center px-6 pb-6 pt-7 text-center sm:pb-8"
                style={{
                  background: `linear-gradient(165deg, color-mix(in srgb, ${TEAL} 14%, var(--tc-card)), var(--tc-card) 62%)`,
                }}
              >
                <div className="relative">
                  {person.photo ? (
                    <img
                      src={person.photo}
                      alt={person.name}
                      width={320}
                      height={317}
                      loading="eager"
                      decoding="async"
                      className="h-[168px] w-[168px] rounded-[26px] object-cover ring-1 ring-black/10 sm:h-[196px] sm:w-[196px]"
                    />
                  ) : (
                    <div
                      role="img"
                      aria-label={person.name}
                      className="flex h-[168px] w-[168px] items-center justify-center rounded-[26px] text-5xl font-extrabold tracking-wide text-white sm:h-[196px] sm:w-[196px]"
                      style={{
                        background: `linear-gradient(150deg, ${TEAL}, ${TEAL_BRIGHT})`,
                      }}
                    >
                      {person.initials}
                    </div>
                  )}
                  <span className="absolute -bottom-3 left-1/2 inline-flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full bg-emerald-600 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-white shadow-md">
                    <span className="h-1.5 w-1.5 rounded-full bg-white" aria-hidden="true" />
                    {person.status}
                  </span>
                </div>

                <h2 className="mt-7 text-[22px] font-extrabold leading-snug tracking-tight">
                  {person.name}
                </h2>
                <p className="mt-1.5 text-sm font-bold" style={{ color: TEAL }}>
                  {person.role}
                </p>
                <p className="mt-1 text-[13px] leading-relaxed text-[var(--tc-muted)]">
                  {person.secondary}
                </p>
              </div>

              {/* Record side */}
              <div className="px-6 pb-7 pt-6 sm:px-8 sm:pt-8">
                <div className="flex items-center gap-4" aria-live="polite">
                  <VerifiedSeal valid />
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-base font-extrabold">
                      <BadgeCheck className="h-5 w-5 shrink-0" style={{ color: TEAL }} />
                      <span className="whitespace-nowrap">Verified just now</span>
                      {checkedAt ? (
                        <span className="font-mono text-[13px] font-semibold text-[var(--tc-muted)]">
                          · {checkedAt}
                        </span>
                      ) : null}
                    </p>
                    <p className="mt-0.5 flex items-start gap-1.5 text-[13px] leading-relaxed text-[var(--tc-muted)]">
                      <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" style={{ color: TEAL }} />
                      This ID card is issued by Tectonic.
                    </p>
                  </div>
                </div>

                <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-[var(--tc-border)] bg-[var(--tc-border)]">
                  {[
                    ['ID No', person.id],
                    ['Department', person.department],
                    ['Blood Group', person.bloodGroup],
                    ['Status', person.status],
                  ].map(([label, value]) => (
                    <div key={label} className="bg-[var(--tc-surface)] px-4 py-3.5">
                      <dt className="text-[10px] font-bold uppercase tracking-[0.18em] text-[var(--tc-muted)]">
                        {label}
                      </dt>
                      <dd className="mt-1 truncate text-[15px] font-extrabold tabular-nums">
                        {value}
                      </dd>
                    </div>
                  ))}
                </dl>

                <div
                  className="mt-4 rounded-2xl border px-4 py-3 text-[12.5px] leading-relaxed"
                  style={{
                    borderColor: `color-mix(in srgb, ${TEAL} 35%, transparent)`,
                    background: `color-mix(in srgb, ${TEAL_BRIGHT} 8%, transparent)`,
                  }}
                >
                  <span className="font-bold">Authenticity check:</span> this page must
                  open on an official Tectonic domain (currently{' '}
                  <span className="font-mono font-bold">tect0nic.com</span>). If the
                  domain in your browser looks different, treat the card as unverified
                  and contact support.
                </div>

                <div className="mt-5 grid grid-cols-1 gap-2.5 min-[420px]:grid-cols-2">
                  <button
                    type="button"
                    disabled
                    title="Sample — portfolio link will be added from the admin panel"
                    className="inline-flex min-h-[48px] cursor-not-allowed items-center justify-center gap-2 rounded-full border border-[var(--tc-border)] px-4 text-sm font-bold opacity-45"
                  >
                    View Portfolio
                    <ArrowUpRight className="h-4 w-4" />
                    <span className="text-[10px] font-bold uppercase tracking-wider">Sample</span>
                  </button>
                  <a
                    href="https://tect0nic.com"
                    className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full px-4 text-sm font-bold text-white transition-transform duration-200 active:scale-[0.98]"
                    style={{ backgroundColor: TEAL }}
                  >
                    <Globe className="h-4 w-4" />
                    Tectonic Website
                    <ArrowUpRight className="h-4 w-4" />
                  </a>
                  <a
                    href="mailto:support@tect0nic.com"
                    className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full border border-[var(--tc-border)] bg-[var(--tc-surface)] px-4 text-sm font-bold transition-transform duration-200 active:scale-[0.98]"
                  >
                    <Mail className="h-4 w-4" style={{ color: TEAL }} />
                    support@tect0nic.com
                  </a>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={copyLink}
                      className="inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[var(--tc-border)] bg-[var(--tc-surface)] px-3 text-sm font-bold transition-transform duration-200 active:scale-[0.98]"
                    >
                      {copied ? (
                        <Check className="h-4 w-4 text-emerald-600" />
                      ) : (
                        <Copy className="h-4 w-4" style={{ color: TEAL }} />
                      )}
                      {copied ? 'Copied' : 'Copy link'}
                    </button>
                    <button
                      type="button"
                      onClick={shareLink}
                      className="inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[var(--tc-border)] bg-[var(--tc-surface)] px-3 text-sm font-bold transition-transform duration-200 active:scale-[0.98]"
                    >
                      <Share2 className="h-4 w-4" style={{ color: TEAL }} />
                      Share
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </article>
        ) : (
          <article className="tc-verify-rise relative mx-auto mt-6 max-w-[560px] overflow-hidden rounded-[28px] border border-amber-500/40 bg-[var(--tc-card)] px-6 py-9 text-center shadow-[0_24px_60px_rgba(0,0,0,0.14)]">
            <div className="flex justify-center">
              <VerifiedSeal valid={false} />
            </div>
            <h2 className="mt-4 flex items-center justify-center gap-2 text-xl font-extrabold">
              <ShieldAlert className="h-5 w-5 text-amber-600" />
              Invalid ID
            </h2>
            <p className="mx-auto mt-2 max-w-[420px] text-sm leading-relaxed text-[var(--tc-muted)]">
              No official Tectonic record exists for{' '}
              <span className="font-mono font-bold text-[var(--tc-ink)]">{currentId}</span>.
              Check the ID printed on the card, and make sure this page opened on an
              official Tectonic domain. If the card looks genuine, contact{' '}
              <a href="mailto:support@tect0nic.com" className="font-bold underline">
                support@tect0nic.com
              </a>
              .
            </p>
            <a
              href="https://tect0nic.com"
              className="mt-6 inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full px-6 text-sm font-bold text-white transition-transform duration-200 active:scale-[0.98]"
              style={{ backgroundColor: TEAL }}
            >
              <Globe className="h-4 w-4" />
              Tectonic Website
              <ArrowUpRight className="h-4 w-4" />
            </a>
          </article>
        )}

        <footer className="mt-8 text-center text-[12px] leading-relaxed text-[var(--tc-muted)]">
          <p className="font-mono font-semibold">tect0nic.com</p>
          <p className="mt-1">
            Tectonic Verified Identity · Sample design for approval — production data
            will come from the admin panel.
          </p>
        </footer>
      </div>
    </div>
  );
}
