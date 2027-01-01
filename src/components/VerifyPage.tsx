import { useEffect, useMemo, useRef, useState } from 'react';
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
 * Premium design variants for owner approval, selectable with
 * ?v=1|2|3|4 (sample switcher in the UI; production keeps one winner):
 *   V1 "Aurora Dark"        — deep charcoal-teal aurora, liquid-glass
 *                             floating card, pointer tilt, hologram seal.
 *   V2 "Light Pearl Executive" — pearl light, white glass, gold-teal foil,
 *                             serif name, embossed seal.
 *   V3 "Black Card"         — matte black metal card, engraved silver,
 *                             teal edge light, full "Tectonic" wordmark
 *                             watermark (footer style) inside card base.
 *   V4 "Light Card"         — V3 luxury language in light: pearl-silver
 *                             brushed metal, engraved graphite, teal edge
 *                             light, same wordmark watermark in silver;
 *                             sits with the light-mode site.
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

type Variant = 1 | 2 | 3 | 4;

const VARIANTS: { v: Variant; label: string; name: string; short: string }[] = [
  { v: 1, label: 'V1', name: 'Aurora Dark', short: 'Aurora' },
  { v: 2, label: 'V2', name: 'Light Pearl', short: 'Pearl' },
  { v: 3, label: 'V3', name: 'Black Card', short: 'Black' },
  { v: 4, label: 'V4', name: 'Light Card', short: 'Light' },
];

function variantFromUrl(): Variant {
  if (typeof window === 'undefined') return 1;
  const raw = new URLSearchParams(window.location.search).get('v');
  return raw === '2' ? 2 : raw === '3' ? 3 : raw === '4' ? 4 : 1;
}

const SEAL_GRADIENTS: Record<Variant, [string, string, string]> = {
  1: [TEAL, TEAL_BRIGHT, '#7c6cf0'],
  2: ['#8a6420', '#c9a24b', TEAL],
  3: ['#5b6167', '#c8ccd1', TEAL_BRIGHT],
  4: ['#6e777f', '#aeb6bd', TEAL],
};

function VerifiedSeal({ valid, variant }: { valid: boolean; variant: Variant }) {
  // Processing ring -> tick, once per profile view.
  const [done, setDone] = useState(false);
  useEffect(() => {
    setDone(false);
    const t = window.setTimeout(() => setDone(true), 850);
    return () => window.clearTimeout(t);
  }, [valid]);

  const [g0, g1, g2] = SEAL_GRADIENTS[variant];
  const gid = `tc-verify-holo-${variant}`;

  return (
    <div className="tcv-seal relative h-14 w-14 shrink-0 sm:h-16 sm:w-16" aria-hidden="true">
      <svg viewBox="0 0 64 64" className="h-full w-full">
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={g0} />
            <stop offset="55%" stopColor={g1} />
            <stop offset="100%" stopColor={g2} />
          </linearGradient>
        </defs>
        <circle cx="32" cy="32" r="29" fill="none" stroke={`url(#${gid})`} strokeWidth="2" opacity="0.4" />
        <circle cx="32" cy="32" r="25.5" fill="none" stroke={`url(#${gid})`} strokeWidth="0.8" opacity="0.35" />
        {!done && valid ? (
          <circle
            cx="32"
            cy="32"
            r="29"
            fill="none"
            stroke={`url(#${gid})`}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray="46 137"
            className="tc-verify-spin"
            style={{ transformOrigin: '32px 32px' }}
          />
        ) : null}
        <path
          d="M32 12 L46 17 V31 C46 41 40 48 32 52 C24 48 18 41 18 31 V17 Z"
          fill={valid ? `url(#${gid})` : 'none'}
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
      {valid ? <span className="tcv-seal-shine" aria-hidden="true" /> : null}
    </div>
  );
}

const VERIFY_CSS = `
.tcv{--v-ink:#eef7f4;--v-muted:rgba(216,238,232,.66);--v-line:rgba(124,232,212,.18);
  --v-surface:rgba(255,255,255,.055);--v-accent:${TEAL_BRIGHT};--v-accent-deep:${TEAL};
  --v-eyebrow:${TEAL_BRIGHT};--v-grain-op:.05;color:var(--v-ink)}
.tcv[data-variant="1"]{background:radial-gradient(120% 90% at 50% 0%,#0c2a26 0%,#061713 46%,#030c0a 100%)}
.tcv[data-variant="2"]{--v-ink:#1e2623;--v-muted:#5d6a64;--v-line:rgba(151,119,55,.26);
  --v-surface:rgba(255,255,255,.62);--v-accent:${TEAL};--v-eyebrow:#96702a;--v-grain-op:.028;
  background:radial-gradient(120% 90% at 50% 0%,#fdfaf3 0%,#f6f1e7 52%,#efe7d8 100%)}
.tcv[data-variant="3"]{--v-ink:#e9ebed;--v-muted:rgba(222,226,230,.58);--v-line:rgba(255,255,255,.13);
  --v-surface:rgba(255,255,255,.04);--v-accent:${TEAL_BRIGHT};--v-eyebrow:${TEAL_BRIGHT};--v-grain-op:.045;
  background:radial-gradient(120% 90% at 50% 0%,#17181a 0%,#0b0b0c 55%,#060607 100%)}
.tcv[data-variant="4"]{--v-ink:#23282c;--v-muted:#68727a;--v-line:rgba(110,119,127,.30);
  --v-surface:rgba(255,255,255,.55);--v-accent:${TEAL};--v-eyebrow:${TEAL};--v-grain-op:.02;
  background:radial-gradient(120% 90% at 50% 0%,#fbfcfc 0%,#eef1f2 52%,#e2e8ea 100%)}

.tcv-aurora{position:absolute;border-radius:9999px;pointer-events:none;will-change:transform}
.tcv[data-variant="1"] .tcv-aurora-a{width:640px;height:640px;left:-180px;top:-320px;
  background:radial-gradient(circle,rgba(53,196,181,.34),transparent 65%);filter:blur(60px);
  animation:tcvDriftA 19s ease-in-out infinite alternate}
.tcv[data-variant="1"] .tcv-aurora-b{width:560px;height:560px;right:-200px;top:-140px;
  background:radial-gradient(circle,rgba(124,108,240,.30),transparent 65%);filter:blur(70px);
  animation:tcvDriftB 23s ease-in-out infinite alternate}
.tcv[data-variant="1"] .tcv-aurora-c{width:520px;height:520px;left:32%;bottom:-360px;
  background:radial-gradient(circle,rgba(50,114,108,.38),transparent 65%);filter:blur(64px);
  animation:tcvDriftA 27s ease-in-out infinite alternate-reverse}
.tcv[data-variant="2"] .tcv-aurora-a{width:620px;height:620px;left:-200px;top:-340px;
  background:radial-gradient(circle,rgba(53,196,181,.20),transparent 65%);filter:blur(70px);
  animation:tcvDriftA 22s ease-in-out infinite alternate}
.tcv[data-variant="2"] .tcv-aurora-b{width:540px;height:540px;right:-190px;top:-160px;
  background:radial-gradient(circle,rgba(201,162,75,.22),transparent 65%);filter:blur(72px);
  animation:tcvDriftB 26s ease-in-out infinite alternate}
.tcv[data-variant="2"] .tcv-aurora-c{width:500px;height:500px;left:36%;bottom:-380px;
  background:radial-gradient(circle,rgba(167,139,250,.16),transparent 65%);filter:blur(70px);
  animation:tcvDriftA 30s ease-in-out infinite alternate-reverse}
.tcv[data-variant="3"] .tcv-aurora-a{width:700px;height:420px;left:50%;top:-300px;margin-left:-350px;
  background:radial-gradient(ellipse,rgba(53,196,181,.10),transparent 65%);filter:blur(50px)}
.tcv[data-variant="3"] .tcv-aurora-b,.tcv[data-variant="3"] .tcv-aurora-c{display:none}
.tcv[data-variant="4"] .tcv-aurora-a{width:640px;height:640px;left:-200px;top:-360px;
  background:radial-gradient(circle,rgba(53,196,181,.15),transparent 65%);filter:blur(72px);
  animation:tcvDriftA 24s ease-in-out infinite alternate}
.tcv[data-variant="4"] .tcv-aurora-b{width:560px;height:560px;right:-200px;top:-180px;
  background:radial-gradient(circle,rgba(148,163,184,.20),transparent 65%);filter:blur(74px);
  animation:tcvDriftB 28s ease-in-out infinite alternate}
.tcv[data-variant="4"] .tcv-aurora-c{width:520px;height:520px;left:34%;bottom:-400px;
  background:radial-gradient(circle,rgba(50,114,108,.10),transparent 65%);filter:blur(72px);
  animation:tcvDriftA 32s ease-in-out infinite alternate-reverse}
@keyframes tcvDriftA{from{transform:translate3d(0,0,0) scale(1)}to{transform:translate3d(70px,44px,0) scale(1.12)}}
@keyframes tcvDriftB{from{transform:translate3d(0,0,0) scale(1.08)}to{transform:translate3d(-64px,58px,0) scale(.96)}}

.tcv-grain{position:absolute;inset:0;pointer-events:none;opacity:var(--v-grain-op);mix-blend-mode:overlay;
  background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='140' height='140' filter='url(%23n)'/%3E%3C/svg%3E")}

.tcv-eyebrow{color:var(--v-eyebrow)}
.tcv[data-variant="2"] .tcv-title,.tcv[data-variant="2"] .tcv-name{
  font-family:Georgia,'Times New Roman',serif;font-weight:600;letter-spacing:.005em}
.tcv[data-variant="3"] .tcv-title,.tcv[data-variant="3"] .tcv-name{
  text-shadow:0 1px 0 rgba(255,255,255,.09),0 -1px 1px rgba(0,0,0,.85)}
.tcv[data-variant="4"] .tcv-title,.tcv[data-variant="4"] .tcv-name{
  text-shadow:0 1px 0 rgba(255,255,255,.95),0 -1px 1px rgba(35,40,44,.16)}
.tcv-muted{color:var(--v-muted)}

.tcv-switch{border:1px solid var(--v-line);background:var(--v-surface)}
.tcv[data-variant="1"] .tcv-switch,.tcv[data-variant="2"] .tcv-switch,.tcv[data-variant="4"] .tcv-switch{
  backdrop-filter:blur(14px) saturate(1.4);-webkit-backdrop-filter:blur(14px) saturate(1.4)}
.tcv-switch button{color:var(--v-muted)}
.tcv-switch button[aria-pressed="true"]{color:#fff}
.tcv[data-variant="1"] .tcv-switch button[aria-pressed="true"]{
  background:linear-gradient(120deg,${TEAL},${TEAL_BRIGHT});color:#03211c;
  box-shadow:0 6px 20px rgba(53,196,181,.35)}
.tcv[data-variant="2"] .tcv-switch button[aria-pressed="true"]{
  background:linear-gradient(120deg,#2b5f59,${TEAL});box-shadow:0 6px 18px rgba(50,114,108,.30)}
.tcv[data-variant="3"] .tcv-switch button[aria-pressed="true"]{
  background:linear-gradient(180deg,#e8eaec,#b9bec4);color:#0b0b0c}
.tcv[data-variant="4"] .tcv-switch button[aria-pressed="true"]{
  background:linear-gradient(180deg,#3a4147,#23282c);color:#f2f5f6;
  box-shadow:0 6px 18px rgba(35,40,44,.30),inset 0 1px 0 rgba(255,255,255,.25)}

.tcv-tilt{perspective:1400px}
.tcv-card{position:relative;overflow:hidden;border-radius:30px;will-change:transform;
  transform:rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg));
  transition:transform .5s cubic-bezier(.22,1,.36,1)}
.tcv-card.tcv-tilting{transition:transform .12s ease-out}
.tcv-card::before{content:"";position:absolute;inset:0;border-radius:inherit;padding:1px;pointer-events:none;
  -webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);
  -webkit-mask-composite:xor;mask-composite:exclude;z-index:3}
.tcv[data-variant="1"] .tcv-card{background:linear-gradient(160deg,rgba(24,52,47,.72),rgba(8,22,19,.62) 55%,rgba(14,30,38,.66));
  backdrop-filter:blur(20px) saturate(1.5);-webkit-backdrop-filter:blur(20px) saturate(1.5);
  box-shadow:0 44px 100px rgba(0,0,0,.58),0 0 80px rgba(53,196,181,.14),inset 0 1px 0 rgba(255,255,255,.10)}
.tcv[data-variant="1"] .tcv-card::before{background:linear-gradient(140deg,rgba(53,196,181,.75),rgba(124,108,240,.45) 45%,rgba(53,196,181,.12) 75%,rgba(53,196,181,.55))}
.tcv[data-variant="2"] .tcv-card{background:linear-gradient(165deg,rgba(255,255,255,.88),rgba(252,248,240,.78) 60%,rgba(247,240,226,.85));
  backdrop-filter:blur(18px) saturate(1.3);-webkit-backdrop-filter:blur(18px) saturate(1.3);
  box-shadow:0 36px 84px rgba(96,74,32,.20),0 2px 10px rgba(96,74,32,.10),inset 0 1px 0 #fff}
.tcv[data-variant="2"] .tcv-card::before{background:linear-gradient(140deg,rgba(201,162,75,.85),rgba(50,114,108,.4) 48%,rgba(201,162,75,.18) 78%,rgba(201,162,75,.7))}
.tcv[data-variant="3"] .tcv-card{background:linear-gradient(155deg,#1b1c1f 0%,#101112 48%,#0a0a0b 100%);
  box-shadow:0 44px 100px rgba(0,0,0,.72),inset 0 1px 0 rgba(255,255,255,.10),inset 0 -1px 0 rgba(0,0,0,.9)}
.tcv[data-variant="3"] .tcv-card::before{background:linear-gradient(140deg,rgba(232,234,236,.5),rgba(255,255,255,.08) 45%,rgba(53,196,181,.35) 100%)}
.tcv[data-variant="4"] .tcv-card{background:
  repeating-linear-gradient(90deg,rgba(255,255,255,.38) 0 1px,transparent 1px 3px),
  linear-gradient(155deg,#f5f7f8 0%,#e7ebed 48%,#d8dee1 100%);
  box-shadow:0 40px 90px rgba(70,84,92,.28),0 2px 10px rgba(70,84,92,.12),
  inset 0 1px 0 rgba(255,255,255,.95),inset 0 -1px 0 rgba(110,119,127,.35)}
.tcv[data-variant="4"] .tcv-card::before{background:linear-gradient(140deg,rgba(255,255,255,.95),rgba(139,147,156,.55) 45%,rgba(53,196,181,.55) 100%)}
.tcv-glare{position:absolute;inset:0;pointer-events:none;z-index:2;opacity:0;transition:opacity .35s ease;
  background:radial-gradient(420px circle at var(--gx,50%) var(--gy,50%),rgba(255,255,255,.13),transparent 65%)}
.tcv-card.tcv-tilting .tcv-glare{opacity:1}
.tcv[data-variant="2"] .tcv-glare{background:radial-gradient(420px circle at var(--gx,50%) var(--gy,50%),rgba(201,162,75,.16),transparent 65%)}
.tcv[data-variant="4"] .tcv-glare{background:radial-gradient(420px circle at var(--gx,50%) var(--gy,50%),rgba(255,255,255,.42),transparent 65%)}

.tcv-strip{height:5px;width:100%}
.tcv[data-variant="1"] .tcv-strip{background:linear-gradient(90deg,${TEAL},${TEAL_BRIGHT},#7c6cf0,${TEAL_BRIGHT},${TEAL});
  background-size:200% 100%;animation:tcVerifyHolo 7s linear infinite}
.tcv[data-variant="2"] .tcv-strip{height:4px;background:linear-gradient(90deg,#8a6420,#e3c87e,${TEAL},#e3c87e,#8a6420);
  background-size:200% 100%;animation:tcVerifyHolo 9s linear infinite}
.tcv[data-variant="3"] .tcv-strip{height:2px;background:linear-gradient(90deg,transparent,${TEAL_BRIGHT},transparent);
  box-shadow:0 0 18px rgba(53,196,181,.75)}
.tcv[data-variant="4"] .tcv-strip{height:2px;background:linear-gradient(90deg,transparent,${TEAL_BRIGHT} 50%,transparent);
  box-shadow:0 0 16px rgba(53,196,181,.85),0 1px 0 rgba(255,255,255,.8)}

.tcv-guilloche{background-image:
  repeating-radial-gradient(circle at 16% 10%,transparent 0 26px,color-mix(in srgb,var(--v-accent) 8%,transparent) 26px 27px),
  repeating-radial-gradient(circle at 86% 90%,transparent 0 30px,color-mix(in srgb,var(--v-accent) 6%,transparent) 30px 31px)}
.tcv[data-variant="3"] .tcv-guilloche{background-image:
  repeating-radial-gradient(circle at 82% 16%,transparent 0 22px,rgba(232,234,236,.055) 22px 23px),
  repeating-radial-gradient(circle at 12% 92%,transparent 0 28px,rgba(53,196,181,.05) 28px 29px)}
.tcv-watermark{display:none}
.tcv[data-variant="3"] .tcv-watermark{display:block;position:absolute;right:-14px;bottom:-46px;z-index:0;
  font-size:210px;font-weight:800;line-height:1;letter-spacing:-.04em;color:transparent;
  -webkit-text-stroke:1.5px rgba(232,234,236,.16);pointer-events:none;user-select:none}
.tcv[data-variant="4"] .tcv-guilloche{background-image:
  repeating-radial-gradient(circle at 82% 16%,transparent 0 22px,rgba(110,119,127,.11) 22px 23px),
  repeating-radial-gradient(circle at 12% 92%,transparent 0 28px,rgba(50,114,108,.07) 28px 29px)}
.tcv[data-variant="4"] .tcv-watermark{display:block;position:absolute;right:-14px;bottom:-46px;z-index:0;
  font-size:210px;font-weight:800;line-height:1;letter-spacing:-.04em;color:transparent;
  -webkit-text-stroke:1.5px rgba(110,119,127,.22);pointer-events:none;user-select:none}

/* "Tectonic" wordmark watermark — same style language as the site
   footer (.tc-footer-wordmark in index.css): Plus Jakarta Sans 700,
   line-height .82, tracking -.055em, ink gradient 22% -> 4% clipped to
   text. Sized so the FULL word sits inside the card with margin on both
   sides (owner feedback 2027-01-01: no cropped T / final c). At 25cqw
   the 8-letter word spans ~93% of card width. */
.tcv-card{container-type:inline-size}
.tcv-wordmark{display:none}
.tcv[data-variant="3"] .tcv-watermark,.tcv[data-variant="4"] .tcv-watermark{display:none}
.tcv[data-variant="3"] .tcv-wordmark,.tcv[data-variant="4"] .tcv-wordmark{
  display:block;position:absolute;left:50%;bottom:.04em;z-index:0;
  transform:translateX(-50%);white-space:nowrap;pointer-events:none;user-select:none;
  font-family:var(--font-sans);font-weight:700;line-height:.82;letter-spacing:-.055em;
  font-size:clamp(76px,23vw,238px);font-size:25cqw;color:transparent;
  -webkit-background-clip:text;background-clip:text}
.tcv[data-variant="4"] .tcv-wordmark{
  background-image:linear-gradient(180deg,rgba(35,40,44,.34) 8%,rgba(35,40,44,.11) 92%)}
.tcv[data-variant="3"] .tcv-wordmark{
  background-image:linear-gradient(180deg,rgba(233,235,237,.28) 8%,rgba(233,235,237,.08) 92%)}

.tcv-photo-ring{position:relative;border-radius:28px;padding:3px}
.tcv[data-variant="1"] .tcv-photo-ring{background:conic-gradient(from 210deg,${TEAL},${TEAL_BRIGHT},#7c6cf0,${TEAL});
  box-shadow:0 0 44px rgba(53,196,181,.45),0 18px 40px rgba(0,0,0,.5)}
.tcv[data-variant="2"] .tcv-photo-ring{background:linear-gradient(150deg,#e3c87e,#a97f2c 45%,${TEAL});
  box-shadow:0 16px 38px rgba(96,74,32,.28)}
.tcv[data-variant="3"] .tcv-photo-ring{background:linear-gradient(160deg,#d7dade,#565b61 55%,#232527);
  box-shadow:0 18px 42px rgba(0,0,0,.7)}
.tcv[data-variant="3"] .tcv-photo{filter:grayscale(.38) contrast(1.06)}
.tcv[data-variant="4"] .tcv-photo-ring{background:linear-gradient(160deg,#f8fafb,#9aa3ab 55%,#e2e7ea);
  box-shadow:0 18px 40px rgba(70,84,92,.30),inset 0 1px 0 #fff}
.tcv[data-variant="4"] .tcv-photo{filter:grayscale(.16) contrast(1.03)}
.tcv-initials{background:linear-gradient(150deg,${TEAL},${TEAL_BRIGHT})}
.tcv[data-variant="2"] .tcv-initials{background:linear-gradient(150deg,#2b5f59,#a97f2c)}
.tcv[data-variant="3"] .tcv-initials{background:linear-gradient(150deg,#2a2c2f,#101112);color:#d7dade}
.tcv[data-variant="4"] .tcv-initials{background:linear-gradient(150deg,#eef1f3,#c3ccd2);color:#2c3339;
  text-shadow:0 1px 0 rgba(255,255,255,.9)}

.tcv-role{color:var(--v-accent);font-weight:700}
.tcv[data-variant="1"] .tcv-role{background:linear-gradient(90deg,${TEAL_BRIGHT},#a79bff);
  -webkit-background-clip:text;background-clip:text;color:transparent}
.tcv[data-variant="2"] .tcv-role{color:${TEAL}}
.tcv[data-variant="3"] .tcv-role{color:#cfd3d8;letter-spacing:.02em}
.tcv[data-variant="4"] .tcv-role{color:#27635d;letter-spacing:.02em;
  text-shadow:0 1px 0 rgba(255,255,255,.85)}

.tcv-seal{filter:drop-shadow(0 8px 22px rgba(53,196,181,.35))}
.tcv[data-variant="2"] .tcv-seal{filter:drop-shadow(0 3px 5px rgba(96,74,32,.35)) drop-shadow(0 -1px 0 rgba(255,255,255,.9))}
.tcv[data-variant="3"] .tcv-seal{filter:drop-shadow(0 6px 18px rgba(0,0,0,.8))}
.tcv[data-variant="4"] .tcv-seal{filter:drop-shadow(0 4px 10px rgba(70,84,92,.35)) drop-shadow(0 -1px 0 rgba(255,255,255,.95))}
.tcv-seal-shine{position:absolute;inset:0;border-radius:9999px;overflow:hidden;pointer-events:none}
.tcv-seal-shine::after{content:"";position:absolute;top:-20%;bottom:-20%;left:-70%;width:45%;
  transform:skewX(-22deg);background:linear-gradient(90deg,transparent,rgba(255,255,255,.5),transparent);
  animation:tcvShine 3.8s cubic-bezier(.22,1,.36,1) 1.1s infinite}
@keyframes tcvShine{0%{transform:skewX(-22deg) translateX(0)}38%,100%{transform:skewX(-22deg) translateX(340%)}}

.tcv-dl{border:1px solid var(--v-line);background:var(--v-line)}
.tcv-cell{background:var(--v-surface)}
.tcv[data-variant="1"] .tcv-cell{background:rgba(6,20,17,.55)}
.tcv[data-variant="2"] .tcv-cell{background:rgba(253,250,243,.85)}
.tcv[data-variant="3"] .tcv-cell{background:rgba(255,255,255,.028)}
.tcv[data-variant="4"] .tcv-cell{background:rgba(255,255,255,.42)}
.tcv-cell dt{color:var(--v-muted)}
.tcv[data-variant="3"] .tcv-cell dt{text-shadow:0 1px 0 rgba(255,255,255,.07)}
.tcv[data-variant="4"] .tcv-cell dt{text-shadow:0 1px 0 rgba(255,255,255,.9)}
.tcv[data-variant="4"] .tcv-cell dd{text-shadow:0 1px 0 rgba(255,255,255,.8)}
.tcv-auth{border:1px solid color-mix(in srgb,var(--v-accent) 38%,transparent);
  background:color-mix(in srgb,var(--v-accent) 9%,transparent)}

.tcv-btn{border:1px solid var(--v-line);background:var(--v-surface);color:var(--v-ink)}
.tcv-btn-primary{border:1px solid transparent;color:#fff}
.tcv[data-variant="1"] .tcv-btn-primary{background:linear-gradient(120deg,${TEAL},${TEAL_BRIGHT});
  color:#03211c;box-shadow:0 12px 30px rgba(53,196,181,.32)}
.tcv[data-variant="2"] .tcv-btn-primary{background:linear-gradient(120deg,#2b5f59,${TEAL});
  box-shadow:0 12px 28px rgba(50,114,108,.30)}
.tcv[data-variant="3"] .tcv-btn-primary{background:transparent;border-color:rgba(53,196,181,.65);
  color:${TEAL_BRIGHT};box-shadow:0 0 24px rgba(53,196,181,.16),inset 0 0 18px rgba(53,196,181,.07)}
.tcv[data-variant="4"] .tcv-btn-primary{background:rgba(255,255,255,.35);border-color:rgba(50,114,108,.65);
  color:${TEAL};box-shadow:0 0 22px rgba(53,196,181,.22),inset 0 0 16px rgba(53,196,181,.08)}
.tcv-sample-pill{border:1px solid rgba(217,164,65,.55);background:rgba(217,164,65,.12);color:#d9a441}
.tcv[data-variant="2"] .tcv-sample-pill{color:#8a6420}
.tcv[data-variant="4"] .tcv-sample-pill{color:#8a6420}

@keyframes tcVerifySpin{to{transform:rotate(360deg)}}
@keyframes tcVerifyPop{0%{transform:scale(.82)}60%{transform:scale(1.06)}100%{transform:scale(1)}}
@keyframes tcVerifyTick{from{stroke-dashoffset:24}to{stroke-dashoffset:0}}
@keyframes tcVerifyRise{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:translateY(0)}}
@keyframes tcVerifyHolo{from{background-position:0% 50%}to{background-position:200% 50%}}
.tc-verify-spin{animation:tcVerifySpin .85s linear infinite}
.tc-verify-pop{animation:tcVerifyPop .45s cubic-bezier(.22,1,.36,1) both}
.tc-verify-tick{animation:tcVerifyTick .4s cubic-bezier(.22,1,.36,1) both}
.tc-verify-rise{animation:tcVerifyRise .6s cubic-bezier(.22,1,.36,1) both}
.tcv[data-paused="true"] .tcv-aurora,.tcv[data-paused="true"] .tcv-strip,
.tcv[data-paused="true"] .tcv-seal-shine::after{animation-play-state:paused}
html.tc-lite .tcv-aurora,html.tc-lite .tcv-strip,html.tc-lite .tcv-seal-shine::after{animation:none}
html.tc-lite .tcv-card{transform:none;transition:none}
html.tc-lite .tcv-grain{display:none}
@media (prefers-reduced-motion:reduce){
  .tcv-aurora,.tcv-strip,.tcv-seal-shine::after,.tc-verify-spin,.tc-verify-pop,
  .tc-verify-tick,.tc-verify-rise{animation:none}
  .tcv-card{transform:none;transition:none}
}
`;

export function VerifyPage({ id }: { id: string; isDark?: boolean }) {
  const [currentId, setCurrentId] = useState(() => (id || 'TE-002').toUpperCase());
  const [variant, setVariant] = useState<Variant>(() => variantFromUrl());
  const [copied, setCopied] = useState(false);
  const [checkedAt, setCheckedAt] = useState('');
  const [paused, setPaused] = useState(false);
  const cardRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    setCurrentId((id || 'TE-002').toUpperCase());
  }, [id]);

  useEffect(() => {
    const onPop = () => {
      const seg = window.location.pathname.replace(/^\/verify\/?/i, '').replace(/\/+$/, '');
      setCurrentId((seg || 'TE-002').toUpperCase());
      setVariant(variantFromUrl());
    };
    const onVis = () => setPaused(document.hidden);
    window.addEventListener('popstate', onPop);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.removeEventListener('popstate', onPop);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, []);

  useEffect(() => {
    setCheckedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    setCopied(false);
  }, [currentId]);

  const person = useMemo(
    () => SAMPLE_IDENTITIES.find((p) => p.id === currentId),
    [currentId],
  );

  const pushUrl = (nextId: string, nextVariant: Variant) => {
    window.history.pushState(null, '', `/verify/${nextId}?v=${nextVariant}`);
  };

  const switchTo = (nextId: string) => {
    if (nextId === currentId) return;
    pushUrl(nextId, variant);
    setCurrentId(nextId);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const switchVariant = (next: Variant) => {
    if (next === variant) return;
    pushUrl(currentId, next);
    setVariant(next);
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

  // Liquid-glass tilt: transform only, mouse pointers only, off in lite mode.
  const onCardPointerMove = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    const el = cardRef.current;
    if (!el || document.documentElement.classList.contains('tc-lite')) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    el.classList.add('tcv-tilting');
    el.style.setProperty('--ry', `${((px - 0.5) * 7).toFixed(2)}deg`);
    el.style.setProperty('--rx', `${((0.5 - py) * 6).toFixed(2)}deg`);
    el.style.setProperty('--gx', `${(px * 100).toFixed(1)}%`);
    el.style.setProperty('--gy', `${(py * 100).toFixed(1)}%`);
  };
  const onCardPointerLeave = () => {
    const el = cardRef.current;
    if (!el) return;
    el.classList.remove('tcv-tilting');
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
  };

  return (
    <div
      className="tcv relative min-h-dvh overflow-x-clip"
      data-variant={variant}
      data-paused={paused}
    >
      <style>{VERIFY_CSS}</style>
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="tcv-aurora tcv-aurora-a" />
        <div className="tcv-aurora tcv-aurora-b" />
        <div className="tcv-aurora tcv-aurora-c" />
        <div className="tcv-grain" />
      </div>

      <div className="relative mx-auto w-full max-w-[980px] px-4 pb-10 pt-5 sm:px-6 sm:pt-8">
        <header className="flex items-center justify-between gap-3">
          <a href="/" aria-label="Tectonic home" className="inline-flex shrink-0">
            <TectonicLogoMark inverted={variant !== 2 && variant !== 4} height={30} />
          </a>
          <span className="tcv-sample-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em]">
            Sample · নমুনা
          </span>
        </header>

        <div className="mt-7 text-center sm:mt-9">
          <p className="tcv-eyebrow text-[11px] font-bold uppercase tracking-[0.32em]">
            Tectonic Verified Identity
          </p>
          <h1 className="tcv-title mt-2 text-[28px] font-extrabold leading-tight tracking-tight sm:text-[42px]">
            {person ? 'Verified Profile' : 'Not Verified'}
          </h1>
          <p className="tcv-muted mx-auto mt-2 max-w-[520px] text-sm leading-relaxed">
            {person
              ? 'This ID card is issued by Tectonic. The profile below is the official record for this card.'
              : 'No official Tectonic record matches this ID. Treat this card as unverified.'}
          </p>
        </div>

        {/* Design variant switcher — sample only, owner picks one */}
        <nav
          aria-label="Design variants"
          className="tcv-switch mx-auto mt-6 grid max-w-[560px] grid-cols-4 items-center gap-1.5 rounded-full p-1.5"
        >
          {VARIANTS.map(({ v, label, name, short }) => (
            <button
              key={v}
              type="button"
              onClick={() => switchVariant(v)}
              aria-pressed={variant === v}
              title={`${label} — ${name}`}
              className="min-h-[42px] cursor-pointer whitespace-nowrap rounded-full px-1 text-[12px] font-bold transition-[transform,background-color,color] duration-200 active:scale-[0.97] sm:px-3 sm:text-[13px]"
            >
              {label} · {short}
            </button>
          ))}
        </nav>

        {/* Sample-only profile switcher (production: each person has their own link) */}
        <nav
          aria-label="Sample profiles"
          className="tcv-switch mx-auto mt-2.5 flex max-w-[560px] flex-wrap items-center justify-center gap-1.5 rounded-full p-1.5"
        >
          {SAMPLE_IDENTITIES.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => switchTo(p.id)}
              aria-pressed={p.id === currentId}
              className="min-h-[40px] flex-1 cursor-pointer rounded-full px-3 text-[13px] font-bold transition-[transform,background-color,color] duration-200 active:scale-[0.97]"
            >
              {p.switcherLabel}
            </button>
          ))}
        </nav>
        <p className="tcv-muted mt-2 text-center text-[11px]">
          Switchers are only for this sample — each person gets their own link, like
          tect0nic.com/verify/TE-001
        </p>

        {person ? (
          <div className="tcv-tilt mx-auto mt-6 max-w-[920px]">
            <article
              key={`${person.id}-${variant}`}
              ref={cardRef}
              onPointerMove={onCardPointerMove}
              onPointerLeave={onCardPointerLeave}
              className="tcv-card tc-verify-rise"
            >
              <div className="tcv-strip" aria-hidden="true" />
              <span className="tcv-wordmark notranslate" translate="no" aria-hidden="true">
                Tectonic
              </span>
              <div className="tcv-glare" aria-hidden="true" />
              <div className="tcv-guilloche relative z-[1] grid sm:grid-cols-[300px_1fr]">
                <span className="tcv-watermark" aria-hidden="true">
                  {person.initials}
                </span>
                {/* Identity side */}
                <div className="relative flex flex-col items-center px-6 pb-6 pt-8 text-center sm:pb-9">
                  <div className="relative">
                    <div className="tcv-photo-ring">
                      {person.photo ? (
                        <img
                          src={person.photo}
                          alt={person.name}
                          width={320}
                          height={317}
                          loading="eager"
                          decoding="async"
                          className="tcv-photo block h-[168px] w-[168px] rounded-[25px] object-cover sm:h-[196px] sm:w-[196px]"
                        />
                      ) : (
                        <div
                          role="img"
                          aria-label={person.name}
                          className="tcv-initials flex h-[168px] w-[168px] items-center justify-center rounded-[25px] text-5xl font-extrabold tracking-wide text-white sm:h-[196px] sm:w-[196px]"
                        >
                          {person.initials}
                        </div>
                      )}
                    </div>
                    <span className="absolute -bottom-3 left-1/2 inline-flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full bg-emerald-600 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-white shadow-md">
                      <span className="h-1.5 w-1.5 rounded-full bg-white" aria-hidden="true" />
                      {person.status}
                    </span>
                  </div>

                  <h2 className="tcv-name mt-7 text-[23px] font-extrabold leading-snug tracking-tight">
                    {person.name}
                  </h2>
                  <p className="tcv-role mt-1.5 text-sm">{person.role}</p>
                  <p className="tcv-muted mt-1 text-[13px] leading-relaxed">
                    {person.secondary}
                  </p>
                </div>

                {/* Record side */}
                <div className="relative px-6 pb-7 pt-6 sm:px-8 sm:pt-8">
                  <div className="flex items-center gap-3 sm:gap-4" aria-live="polite">
                    <VerifiedSeal valid variant={variant} />
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-x-1 gap-y-0.5 text-[15px] font-extrabold sm:gap-x-1.5 sm:text-base">
                        <BadgeCheck
                          className="h-5 w-5 shrink-0"
                          style={{ color: 'var(--v-accent)' }}
                        />
                        <span className="whitespace-nowrap">Verified just now</span>
                        {checkedAt ? (
                          <span className="tcv-muted whitespace-nowrap font-mono text-[12.5px] font-semibold">
                            · {checkedAt}
                          </span>
                        ) : null}
                      </p>
                      <p className="tcv-muted mt-0.5 flex items-start gap-1.5 text-[13px] leading-relaxed">
                        <ShieldCheck
                          className="mt-0.5 h-4 w-4 shrink-0"
                          style={{ color: 'var(--v-accent)' }}
                        />
                        This ID card is issued by Tectonic.
                      </p>
                    </div>
                  </div>

                  <dl className="tcv-dl mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-2xl">
                    {[
                      ['ID No', person.id],
                      ['Department', person.department],
                      ['Blood Group', person.bloodGroup],
                      ['Status', person.status],
                    ].map(([label, value]) => (
                      <div key={label} className="tcv-cell px-4 py-3.5">
                        <dt className="text-[10px] font-bold uppercase tracking-[0.18em]">
                          {label}
                        </dt>
                        <dd className="mt-1 truncate text-[15px] font-extrabold tabular-nums">
                          {value}
                        </dd>
                      </div>
                    ))}
                  </dl>

                  <div className="tcv-auth mt-4 rounded-2xl px-4 py-3 text-[12.5px] leading-relaxed">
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
                      className="tcv-btn inline-flex min-h-[48px] cursor-not-allowed items-center justify-center gap-2 rounded-full px-4 text-sm font-bold opacity-45"
                    >
                      View Portfolio
                      <ArrowUpRight className="h-4 w-4" />
                      <span className="text-[10px] font-bold uppercase tracking-wider">
                        Sample
                      </span>
                    </button>
                    <a
                      href="https://tect0nic.com"
                      className="tcv-btn-primary inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full px-4 text-sm font-bold transition-transform duration-200 active:scale-[0.98]"
                    >
                      <Globe className="h-4 w-4" />
                      Tectonic Website
                      <ArrowUpRight className="h-4 w-4" />
                    </a>
                    <a
                      href="mailto:support@tect0nic.com"
                      className="tcv-btn inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full px-4 text-sm font-bold transition-transform duration-200 active:scale-[0.98]"
                    >
                      <Mail className="h-4 w-4" style={{ color: 'var(--v-accent)' }} />
                      support@tect0nic.com
                    </a>
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={copyLink}
                        className="tcv-btn inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-1.5 rounded-full px-3 text-sm font-bold transition-transform duration-200 active:scale-[0.98]"
                      >
                        {copied ? (
                          <Check className="h-4 w-4 text-emerald-500" />
                        ) : (
                          <Copy className="h-4 w-4" style={{ color: 'var(--v-accent)' }} />
                        )}
                        {copied ? 'Copied' : 'Copy link'}
                      </button>
                      <button
                        type="button"
                        onClick={shareLink}
                        className="tcv-btn inline-flex min-h-[48px] cursor-pointer items-center justify-center gap-1.5 rounded-full px-3 text-sm font-bold transition-transform duration-200 active:scale-[0.98]"
                      >
                        <Share2 className="h-4 w-4" style={{ color: 'var(--v-accent)' }} />
                        Share
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </article>
          </div>
        ) : (
          <div className="tcv-tilt mx-auto mt-6 max-w-[560px]">
            <article
              key={`invalid-${variant}`}
              ref={cardRef}
              onPointerMove={onCardPointerMove}
              onPointerLeave={onCardPointerLeave}
              className="tcv-card tc-verify-rise"
            >
              <div className="tcv-strip" aria-hidden="true" />
              <span className="tcv-wordmark notranslate" translate="no" aria-hidden="true">
                Tectonic
              </span>
              <div className="tcv-glare" aria-hidden="true" />
              <div className="relative z-[1] px-6 py-9 text-center">
                <div className="flex justify-center">
                  <VerifiedSeal valid={false} variant={variant} />
                </div>
                <h2 className="mt-4 flex items-center justify-center gap-2 text-xl font-extrabold">
                  <ShieldAlert className="h-5 w-5 text-amber-500" />
                  Invalid ID
                </h2>
                <p className="tcv-muted mx-auto mt-2 max-w-[420px] text-sm leading-relaxed">
                  No official Tectonic record exists for{' '}
                  <span className="font-mono font-bold">{currentId}</span>. Check the ID
                  printed on the card, and make sure this page opened on an official
                  Tectonic domain. If the card looks genuine, contact{' '}
                  <a href="mailto:support@tect0nic.com" className="font-bold underline">
                    support@tect0nic.com
                  </a>
                  .
                </p>
                <a
                  href="https://tect0nic.com"
                  className="tcv-btn-primary mt-6 inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full px-6 text-sm font-bold transition-transform duration-200 active:scale-[0.98]"
                >
                  <Globe className="h-4 w-4" />
                  Tectonic Website
                  <ArrowUpRight className="h-4 w-4" />
                </a>
              </div>
            </article>
          </div>
        )}

        <footer className="tcv-muted mt-8 text-center text-[12px] leading-relaxed">
          <p className="font-mono font-semibold">tect0nic.com</p>
          <p className="mt-1">
            Tectonic Verified Identity · Sample design for approval — production data will
            come from the admin panel.
          </p>
        </footer>
      </div>
    </div>
  );
}
