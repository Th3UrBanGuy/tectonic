import { useMemo } from 'react';
import { ArrowLeft, ArrowUpRight, MapPin } from 'lucide-react';
import { motion } from 'motion/react';
import { buildClientsFromProjects, clientSlug } from '../data/clientsData';
import { useSiteData } from '../context/SiteDataContext';

/**
 * One page per client: /clients/<slug>
 * Who they are, where they are, what we do for them, and the projects
 * we built for them (linked back into the project sheet).
 * IT-support partners get the Official IT Support treatment.
 * All content is admin-driven (client profiles + IT support partners).
 */
export function ClientPage({
  slug,
  onNavigateHome,
}: {
  slug: string;
  onNavigateHome: (anchor: '#clients' | '#projects') => void;
}) {
  const { projects, clientProfiles, clientsHidden, itSupportPartners } = useSiteData();

  const partner = itSupportPartners.find(
    (p) => p.isActive !== false && (p.id === slug || clientSlug(p.name) === slug || clientSlug(p.shortName) === slug),
  );
  const clients = useMemo(
    () => buildClientsFromProjects(projects, clientProfiles, clientsHidden),
    [projects, clientProfiles, clientsHidden],
  );
  const client = clients.find((c) => clientSlug(c.name) === slug);
  const linkedProjects = useMemo(() => {
    const name = (partner?.name || client?.name || '').toLowerCase();
    const short = (partner?.shortName || '').toLowerCase();
    return projects.filter(
      (p) => p.client.toLowerCase() === name || (short && p.client.toLowerCase() === short),
    );
  }, [projects, partner, client]);

  const name = partner?.name || client?.name;
  if (!name) {
    return (
      <section className="mx-auto max-w-[900px] px-4 py-24 text-center sm:px-6">
        <h1 className="text-2xl font-bold text-[var(--tc-ink)]">Client not found</h1>
        <button
          type="button"
          onClick={() => onNavigateHome('#clients')}
          className="mt-6 inline-flex cursor-pointer items-center gap-2 rounded-full bg-[var(--tc-ink)] px-5 py-2.5 text-sm font-semibold text-[var(--tc-bg)]"
        >
          <ArrowLeft className="h-4 w-4" /> All clients
        </button>
      </section>
    );
  }

  const logoSrc = partner?.logoSrc || client?.logoUrl;
  const location = partner?.location || client?.location;
  const overview = partner?.description || client?.companyOverview;
  const whatWeDo = partner
    ? `Tectonic is the official IT support partner of ${partner.shortName || partner.name} — keeping their systems, network and day-to-day technology running so their team can focus on care, not computers.`
    : client?.whatWeBuilt;
  const chips = partner ? partner.highlights : client?.deliverables || [];
  const website = partner?.href || client?.websiteUrl;
  const websiteLabel = partner?.linkLabel || 'Visit website';

  const openProject = (projectId: string) => {
    onNavigateHome('#projects');
    window.setTimeout(() => {
      window.dispatchEvent(
        new CustomEvent('tectonic:inspect-project', { detail: { projectId } }),
      );
    }, 650);
  };

  return (
    <article>
      {/* Black hero — same language as the trusted marquee */}
      <header className="bg-black text-white">
        <div className="mx-auto max-w-[1100px] px-4 pt-10 pb-12 sm:px-6 sm:pt-14 sm:pb-16">
          <button
            type="button"
            onClick={() => onNavigateHome('#clients')}
            className="inline-flex cursor-pointer items-center gap-2 font-mono text-[11px] font-semibold tracking-[0.12em] text-white/60 uppercase transition hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Trusted by Clients
          </button>
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="mt-8 flex flex-col items-start gap-6 sm:flex-row sm:items-center"
          >
            {logoSrc ? (
              <img
                src={logoSrc}
                alt={`${name} logo`}
                className="max-h-20 w-auto max-w-[240px] object-contain mix-blend-screen [filter:grayscale(1)_invert(1)_brightness(1.15)] sm:max-h-24"
              />
            ) : (
              <span className="text-4xl font-extrabold tracking-tight">{name}</span>
            )}
            <div>
              {partner && (
                <span className="font-mono text-[10px] font-semibold tracking-[0.16em] text-white/60 uppercase">
                  Official IT Support
                </span>
              )}
              <h1 className="mt-1 text-[clamp(24px,4vw,40px)] leading-tight font-bold tracking-tight">
                {name}
              </h1>
              {location && (
                <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-white/65">
                  <MapPin className="h-4 w-4 shrink-0" aria-hidden="true" /> {location}
                </p>
              )}
            </div>
          </motion.div>
        </div>
      </header>

      <div className="mx-auto max-w-[1100px] px-4 py-10 sm:px-6 sm:py-14">
        <div className="grid gap-10 lg:grid-cols-[1.2fr_1fr]">
          <div>
            {overview && (
              <>
                <h2 className="font-mono text-[11px] font-semibold tracking-[0.14em] text-[var(--tc-accent-text)] uppercase">
                  About them
                </h2>
                <p className="mt-3 text-[15px] leading-relaxed text-[var(--tc-ink)]/90 sm:text-base">
                  {overview}
                </p>
              </>
            )}
            {whatWeDo && (
              <>
                <h2 className="mt-8 font-mono text-[11px] font-semibold tracking-[0.14em] text-[var(--tc-accent-text)] uppercase">
                  {partner ? 'Our IT support' : 'What we built'}
                </h2>
                <p className="mt-3 text-[15px] leading-relaxed text-[var(--tc-ink)]/90 sm:text-base">
                  {whatWeDo}
                </p>
              </>
            )}
            {chips.length > 0 && (
              <div className="mt-6 flex flex-wrap gap-2">
                {chips.map((chip) => (
                  <span
                    key={chip}
                    className="rounded-full border border-[var(--tc-border)] bg-[var(--tc-card)] px-3 py-1 text-xs font-semibold text-[var(--tc-ink)]"
                  >
                    {chip}
                  </span>
                ))}
              </div>
            )}
            {website && (
              <a
                href={website}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-8 inline-flex items-center gap-1.5 rounded-full bg-[var(--tc-ink)] px-5 py-2.5 text-sm font-semibold text-[var(--tc-bg)] transition hover:opacity-85"
              >
                {websiteLabel} <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>
            )}
          </div>

          <div>
            <h2 className="font-mono text-[11px] font-semibold tracking-[0.14em] text-[var(--tc-accent-text)] uppercase">
              Projects for them
            </h2>
            {linkedProjects.length > 0 ? (
              <div className="mt-3 space-y-3">
                {linkedProjects.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => openProject(p.id)}
                    className="group w-full cursor-pointer rounded-2xl border border-[var(--tc-border)] bg-[var(--tc-surface)] p-5 text-left transition hover:-translate-y-0.5 hover:border-[var(--tc-accent)] hover:shadow-[0_18px_40px_-18px_rgba(0,0,0,0.25)]"
                  >
                    <span className="font-mono text-[10px] font-semibold tracking-[0.12em] text-[var(--tc-muted)] uppercase">
                      {p.category} · {p.year}
                    </span>
                    <span className="mt-1 block text-lg font-bold text-[var(--tc-ink)] group-hover:text-[var(--tc-accent-text)]">
                      {p.title}
                    </span>
                    <span className="mt-1 line-clamp-2 block text-sm text-[var(--tc-muted)]">
                      {p.summary}
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <p className="mt-3 rounded-2xl border border-dashed border-[var(--tc-border)] p-5 text-sm text-[var(--tc-muted)]">
                {partner
                  ? 'Ongoing IT support engagement — systems kept running, every day.'
                  : 'Engagement details coming soon.'}
              </p>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
