import { useState } from 'react';
import { ArrowLeft, ArrowUpRight, Check, Copy } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import {
  FOUNDERS_IMAGE_DIMENSIONS,
  FOUNDERS_IMAGE_SRC,
  type CompanyMember,
} from '../data/companyData';
import { useSiteData } from '../context/SiteDataContext';
import { TectonicBrandLogo } from './TectonicBrandLogo';
import { FooterWordmark } from './FooterWordmark';
import { CustomButtonsBar } from './CustomButtonsBar';

interface CompanyPageProps {
  onNavigateHome: (anchor?: '#top' | '#projects' | '#wings') => void;
  onNavigateContact?: () => void;
}

function FounderPortrait({ member }: { member: CompanyMember }) {
  if (member.imageUrl) {
    return (
      <div className="relative aspect-square w-full overflow-hidden bg-[#191B21]">
        <img
          src={member.imageUrl}
          alt={`${member.name} — ${member.role}`}
          loading="lazy"
          className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  if (member.group === 'management') {
    const initials = member.name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase())
      .join('');
    return (
      <div className="relative flex aspect-square w-full items-center justify-center overflow-hidden bg-[#191B21]">
        <span
          aria-label={`${member.name} — ${member.role}`}
          role="img"
          className="font-mono text-6xl font-bold tracking-[0.08em]"
          style={{ color: member.roleColor }}
        >
          {initials}
        </span>
      </div>
    );
  }

  const { x, y, width, height } = member.portraitCrop;
  return (
    <div className="relative aspect-square w-full overflow-hidden bg-[#191B21]">
      <svg
        viewBox={`${x} ${y} ${width} ${height}`}
        preserveAspectRatio="xMidYMid slice"
        role="img"
        aria-label={`${member.name} — ${member.role}`}
        className="h-full w-full transition-transform duration-500 group-hover:scale-[1.03]"
      >
        <image
          href={FOUNDERS_IMAGE_SRC}
          width={FOUNDERS_IMAGE_DIMENSIONS.width}
          height={FOUNDERS_IMAGE_DIMENSIONS.height}
        />
      </svg>
    </div>
  );
}


function MemberCard({
  member,
  idx,
  isExpanded,
  isCopied,
  prefersReducedMotion,
  onToggle,
  onCopy,
}: {
  member: CompanyMember;
  idx: number;
  isExpanded: boolean;
  isCopied: boolean;
  prefersReducedMotion: boolean | null;
  onToggle: () => void;
  onCopy: () => void;
}) {
  return (
    <motion.article
      initial={prefersReducedMotion ? undefined : { opacity: 0, y: 16 }}
      whileInView={prefersReducedMotion ? undefined : { opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.35, delay: idx * 0.06, ease: [0.22, 1, 0.36, 1] }}
      style={{ borderRadius: 'var(--tc-radius)' }}
      className="group flex flex-col overflow-hidden border border-[var(--tc-border)] bg-[#0B0D12] text-white shadow-[0_18px_38px_rgba(0,0,0,0.14)]"
    >
      <FounderPortrait member={member} />
      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <h3 className="text-[17px] font-bold tracking-tight text-white">{member.name}</h3>
          <div
            style={{ color: member.roleColor }}
            className="mt-1 font-mono text-[10.5px] font-semibold tracking-[0.1em] uppercase"
          >
            {member.role}
          </div>
          {member.handle && (
            <div className="mt-1 font-mono text-[11px] text-white/55">{member.handle}</div>
          )}
          <p className="mt-3 text-[13.5px] leading-relaxed font-normal text-white/75">
            {member.quote}
          </p>
          {isExpanded && (
            <div className="mt-3.5 border-t border-white/10 pt-3 text-[12.5px] leading-relaxed text-white/80">
              <div className="mb-1 font-mono text-[10px] text-white/55 uppercase">
                {member.wingFocus}
              </div>
              {member.bio}
              {member.customButtons && member.customButtons.length > 0 && (
                <div className="mt-3">
                  <CustomButtonsBar buttons={member.customButtons} inverted compact />
                </div>
              )}
            </div>
          )}
        </div>
        <div className="mt-5 flex items-center justify-between gap-2 border-t border-white/10 pt-3.5">
          <button
            type="button"
            onClick={onToggle}
            className="cursor-pointer font-mono text-[10.5px] font-semibold tracking-[0.06em] text-white/80 uppercase transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            {isExpanded ? 'Hide Bio' : 'View Bio'}
          </button>
          <div className="flex items-center gap-2">
            {member.website && (
              <a
                href={member.website}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Visit ${member.name}'s portfolio`}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/[0.04] text-white/80 transition-colors hover:border-white/40 hover:text-white"
              >
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            )}
            <button
              type="button"
              onClick={onCopy}
              aria-label={`Copy bio for ${member.name}`}
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/[0.04] text-white/80 transition-colors hover:border-white/40 hover:text-white"
            >
              {isCopied ? (
                <Check className="h-3.5 w-3.5 text-[#34D399]" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </div>
    </motion.article>
  );
}

function MemberGrid({
  members,
  selectedMemberId,
  copiedId,
  prefersReducedMotion,
  onToggle,
  onCopy,
}: {
  members: CompanyMember[];
  selectedMemberId: string | null;
  copiedId: string | null;
  prefersReducedMotion: boolean | null;
  onToggle: (id: string) => void;
  onCopy: (member: CompanyMember) => void;
}) {
  return (
    <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
      {members.map((member, idx) => (
        <MemberCard
          key={member.id}
          member={member}
          idx={idx}
          isExpanded={selectedMemberId === member.id}
          isCopied={copiedId === member.id}
          prefersReducedMotion={prefersReducedMotion}
          onToggle={() => onToggle(member.id)}
          onCopy={() => onCopy(member)}
        />
      ))}
    </div>
  );
}

export function CompanyPage({ onNavigateHome, onNavigateContact }: CompanyPageProps) {
  const { company } = useSiteData();
  const {
    about: COMPANY_ABOUT,
    members: COMPANY_MEMBERS,
    achievements,
  } = company;
  const coreMembers = COMPANY_MEMBERS.filter((m) => m.group !== 'management');
  const managementMembers = COMPANY_MEMBERS.filter((m) => m.group === 'management');
  const prefersReducedMotion = useReducedMotion();
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopyProfile = async (member: CompanyMember) => {
    const text = `${member.name} — ${member.role} at Tect0nic (${member.wingFocus}): ${member.bio}`;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      }
    } catch {
      // Clipboard may be restricted in non-HTTPS contexts
    }
    setCopiedId(member.id);
    window.setTimeout(() => {
      setCopiedId((curr) => (curr === member.id ? null : curr));
    }, 1800);
  };

  return (
    <div className="min-h-screen bg-[var(--tc-bg)] text-[var(--tc-ink)] transition-colors duration-300">
      {/* About Tect0nic Editorial Hero & Architecture Overview */}
      <section aria-labelledby="company-heading" className="py-12 sm:py-20 lg:py-24">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--tc-border)] pb-5">
            <button
              type="button"
              onClick={() => onNavigateHome('#top')}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 font-mono text-[11px] font-semibold tracking-[0.06em] text-[var(--tc-muted)] uppercase transition-colors hover:text-[var(--tc-ink)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--tc-accent)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back to Overview</span>
            </button>

            <span className="font-mono text-[11px] tracking-[0.12em] text-[var(--tc-muted)] uppercase">
              {COMPANY_ABOUT.eyebrow}
            </span>
          </div>

          <div className="mt-10 grid gap-8 lg:grid-cols-12 lg:items-center lg:gap-12">
            {/* Left 7 Cols: Concise 2-Line About Us Copy */}
            <div className="lg:col-span-7">
              <h1
                id="company-heading"
                className="font-['Michroma',sans-serif] text-[clamp(23px,3.6vw,46px)] leading-[1.14] font-normal tracking-[0.02em] text-[var(--tc-ink)] uppercase [-webkit-text-stroke:0.7px_currentColor] [paint-order:stroke_fill]"
              >
                {COMPANY_ABOUT.headline}
              </h1>

              <p className="mt-5 max-w-2xl text-[16px] leading-relaxed font-medium text-[var(--tc-muted)] sm:text-[18px] line-clamp-3">
                {COMPANY_ABOUT.lead}
              </p>
            </div>

            {/* Right 5 Cols: Firm Snapshot Ink Plate */}
            <div className="lg:col-span-5">
              <div
                style={{ borderRadius: 'var(--tc-radius)' }}
                className="border border-[var(--tc-border)] bg-[#14161B] p-6 text-white shadow-[0_24px_50px_rgba(0,0,0,0.16)] sm:p-8"
              >
                <div className="flex items-center justify-between border-b border-white/12 pb-4 font-mono text-[10.5px] tracking-[0.08em] text-white/65 uppercase">
                  <TectonicBrandLogo variant="footer" inverted />
                  <span>Est. 2025</span>
                </div>

                <div className="mt-6 grid grid-cols-2 gap-6">
                  {COMPANY_ABOUT.stats.map((item) => (
                    <div key={item.label}>
                      <div className="font-mono text-3xl font-semibold text-white tabular-nums sm:text-4xl">
                        {item.value}
                      </div>
                      <div className="mt-1 text-xs text-white/65">{item.label}</div>
                    </div>
                  ))}
                </div>

                <div className="mt-7 space-y-3 border-t border-white/12 pt-5 text-[13px] leading-relaxed text-white/80">
                  <p>
                    <strong className="font-semibold text-white">CODEX</strong> leads enterprise SaaS, custom ERP architecture, and cloud infrastructure.
                  </p>
                  <p>
                    <strong className="font-semibold text-white">Robo Avengers</strong> drives autonomous drones, embedded IoT, and smart manufacturing research.
                  </p>
                </div>

                <div className="mt-7 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => onNavigateHome('#wings')}
                    className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-semibold text-[#111111] transition-colors hover:bg-[var(--tc-accent)] hover:text-white whitespace-nowrap"
                  >
                    <span>Explore Wings</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Company Members & Co-Founders Grid */}
      <section
        id="members"
        aria-labelledby="members-heading"
        className="border-t border-[var(--tc-border)] bg-[var(--tc-band)] py-16 transition-colors duration-300 sm:py-24"
      >
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="font-mono text-[11px] tracking-[0.12em] text-[var(--tc-muted)] uppercase">
                Executive Leadership · 04 Co-Founders
              </p>
              <h2
                id="members-heading"
                className="mt-2 font-['Michroma',sans-serif] text-[clamp(22px,3.2vw,38px)] leading-[1.1] font-normal tracking-[0.03em] text-[var(--tc-ink)] uppercase [-webkit-text-stroke:0.65px_currentColor] [paint-order:stroke_fill]"
              >
                Core Members
              </h2>
            </div>

            <p className="max-w-sm text-[13.5px] leading-relaxed text-[var(--tc-muted)]">
              The four co-founders leading strategy, delivery operations, engineering architecture, and brand growth.
            </p>
          </div>

          <MemberGrid
            members={coreMembers}
            selectedMemberId={selectedMemberId}
            copiedId={copiedId}
            prefersReducedMotion={prefersReducedMotion}
            onToggle={(id) => setSelectedMemberId((curr) => (curr === id ? null : id))}
            onCopy={handleCopyProfile}
          />

          {managementMembers.length > 0 && (
            <div className="mt-20 border-t border-[var(--tc-border)] pt-14">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                  <p className="font-mono text-[11px] tracking-[0.12em] text-[var(--tc-muted)] uppercase">
                    Management &amp; Team
                  </p>
                  <h2
                    id="management-heading"
                    className="mt-2 font-['Michroma',sans-serif] text-[clamp(22px,3.2vw,38px)] leading-[1.1] font-normal tracking-[0.03em] text-[var(--tc-ink)] uppercase [-webkit-text-stroke:0.65px_currentColor] [paint-order:stroke_fill]"
                  >
                    Management
                  </h2>
                </div>
                <p className="max-w-sm text-[13.5px] leading-relaxed text-[var(--tc-muted)]">
                  The managers and team members running day-to-day delivery across Tectonic.
                </p>
              </div>

              <MemberGrid
                members={managementMembers}
                selectedMemberId={selectedMemberId}
                copiedId={copiedId}
                prefersReducedMotion={prefersReducedMotion}
                onToggle={(id) => setSelectedMemberId((curr) => (curr === id ? null : id))}
                onCopy={handleCopyProfile}
              />
            </div>
          )}
        </div>

        {/* DB-Driven Certifications & Recognition */}
        {achievements.length > 0 && (
          <div className="mx-auto mt-16 max-w-[1200px] border-t border-[var(--tc-border)] px-4 pt-14 sm:px-6">
            <div className="font-mono text-[11px] tracking-[0.12em] text-[var(--tc-accent-text)] uppercase">
              Verified Milestones
            </div>
            <h2 className="mt-2 font-['Michroma',sans-serif] text-[22px] leading-[1.1] font-normal tracking-[0.03em] text-[var(--tc-ink)] uppercase">
              Certifications &amp; Recognition
            </h2>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {achievements.map((ach, i) => (
                <div
                  key={`${ach.title}-${i}`}
                  style={{ borderRadius: 'var(--tc-radius)' }}
                  className="flex items-start justify-between gap-4 border border-[var(--tc-border)] bg-[var(--tc-surface)] p-4"
                >
                  <div>
                    <div className="text-sm font-semibold text-[var(--tc-ink)]">
                      {ach.title}
                    </div>
                    <div className="mt-1 font-mono text-[11px] text-[var(--tc-muted)]">
                      {ach.issuer}
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full border border-[var(--tc-border)] bg-[var(--tc-card)] px-2.5 py-0.5 font-mono text-[10.5px] font-semibold text-[var(--tc-ink)] tabular-nums">
                    {ach.year}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Quiet Minimal Footer */}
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
              <button
                type="button"
                onClick={() => onNavigateHome('#top')}
                className="cursor-pointer hover:text-[var(--tc-ink)]"
              >
                Overview
              </button>
              <button
                type="button"
                onClick={() => onNavigateHome('#projects')}
                className="cursor-pointer hover:text-[var(--tc-ink)]"
              >
                Projects
              </button>
              <button
                type="button"
                onClick={() => onNavigateHome('#wings')}
                className="cursor-pointer hover:text-[var(--tc-ink)]"
              >
                Wings
              </button>
              <span className="font-semibold text-[var(--tc-ink)]">Company</span>
              {onNavigateContact && (
                <button
                  type="button"
                  onClick={onNavigateContact}
                  className="cursor-pointer hover:text-[var(--tc-ink)]"
                >
                  Contact
                </button>
              )}
              <span className="whitespace-nowrap opacity-70">© 2026</span>
            </div>
          </div>
          <FooterWordmark />
      </footer>
      </section>
    </div>
  );
}
