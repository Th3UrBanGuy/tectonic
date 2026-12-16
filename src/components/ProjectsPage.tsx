import { ArrowLeft, ArrowUpRight, ExternalLink, Layers } from 'lucide-react';
import { motion } from 'motion/react';
import { useSiteData } from '../context/SiteDataContext';
import { TectonicBrandLogo } from './TectonicBrandLogo';
import { FooterWordmark } from './FooterWordmark';
import { ProjectCardArtwork } from './ProjectCardArtwork';
import type { TectonicProject } from '../data/projectsData';

interface ProjectsPageProps {
  onNavigateHome: (anchor?: '#top' | '#projects' | '#clients' | '#wings' | '#products') => void;
  onNavigateContact: () => void;
}

function padTwo(value: number): string {
  return String(value).padStart(2, '0');
}

function ProjectCard({ project, total }: { project: TectonicProject; total: number }) {
  const links = project.links || {};
  const rawLive = links.liveUrl || '';
  // Hide the auto-generated fallback URL (own portfolio route) so only real live links show.
  const liveUrl = rawLive && !/tect[0o]nic\.com\/portfolio\//i.test(rawLive) ? rawLive : '';
  const docsUrl = links.docsUrl;
  const repoUrl = links.repoUrl;

  return (
    <motion.article
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
      style={{ borderRadius: 'var(--tc-radius)' }}
      className="group flex flex-col overflow-hidden border border-[var(--tc-border)] bg-[var(--tc-card)] shadow-sm transition-all hover:-translate-y-0.5 hover:border-[var(--tc-accent)] hover:shadow-md"
    >
      <div className="relative aspect-[16/10] w-full overflow-hidden">
        <ProjectCardArtwork project={project} compact />
        <span className="absolute top-3 left-3 rounded-full bg-black/55 px-2.5 py-0.5 font-mono text-[10px] font-semibold tracking-[0.08em] text-white/95 backdrop-blur-sm">
          {project.index} / {padTwo(total)}
        </span>
        <span className="absolute top-3 right-3 rounded-full bg-white/90 px-2.5 py-0.5 font-mono text-[10px] font-semibold tracking-[0.06em] text-[#111111] uppercase">
          {project.category}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-2 font-mono text-[10px] tracking-[0.08em] text-[var(--tc-muted)] uppercase">
          <span className="truncate">{project.client}</span>
          <span className="shrink-0 tabular-nums">{project.year}</span>
        </div>

        <h3 className="mt-2 font-['Michroma',sans-serif] text-[17px] leading-[1.18] font-normal tracking-[0.02em] text-[var(--tc-ink)] uppercase [-webkit-text-stroke:0.45px_currentColor] [paint-order:stroke_fill] sm:text-[19px]">
          {project.title}
        </h3>

        <p className="mt-2.5 text-sm leading-relaxed text-[var(--tc-muted)]">{project.summary}</p>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {project.outcomes.slice(0, 2).map((outcome) => (
            <span
              key={`${project.id}-${outcome.label}`}
              className="rounded-full border border-[var(--tc-border)] bg-[var(--tc-bg)] px-2.5 py-0.5 font-mono text-[10px] text-[var(--tc-ink)]"
            >
              {outcome.label}: {outcome.value}
            </span>
          ))}
        </div>

        {project.techStack.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[10px] tracking-[0.04em] text-[var(--tc-muted)] uppercase">
            <Layers className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span>{project.techStack.join(' · ')}</span>
          </div>
        )}

        {(liveUrl || docsUrl || repoUrl) && (
          <div className="mt-5 flex flex-wrap gap-2 pt-1">
            {liveUrl && (
              <a
                href={liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-[var(--tc-ink)] px-3.5 py-1.5 font-mono text-[11px] font-semibold text-[var(--tc-bg)] transition-colors hover:bg-[var(--tc-accent)] hover:text-white"
              >
                <span>Live Site</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            )}
            {docsUrl && (
              <a
                href={docsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[var(--tc-border)] bg-[var(--tc-bg)] px-3.5 py-1.5 font-mono text-[11px] font-semibold text-[var(--tc-ink)] transition-colors hover:border-[var(--tc-ink)]"
              >
                <span>Docs</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            )}
            {repoUrl && (
              <a
                href={repoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[var(--tc-border)] bg-[var(--tc-bg)] px-3.5 py-1.5 font-mono text-[11px] font-semibold text-[var(--tc-ink)] transition-colors hover:border-[var(--tc-ink)]"
              >
                <span>Source</span>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            )}
          </div>
        )}
      </div>
    </motion.article>
  );
}

/**
 * Independent card-list view of the same DB projects used by the home spiral deck.
 * Route: /portfolio
 */
export function ProjectsPage({ onNavigateHome, onNavigateContact }: ProjectsPageProps) {
  const { projects } = useSiteData();

  return (
    <div className="min-h-screen bg-[var(--tc-bg)] text-[var(--tc-ink)]">
      <div className="mx-auto w-full max-w-[1200px] px-4 pt-10 pb-4 sm:px-6 sm:pt-14">
        <button
          type="button"
          onClick={() => onNavigateHome('#projects')}
          className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-full border border-[var(--tc-border)] bg-[var(--tc-card)] px-3.5 py-1.5 font-mono text-[11px] font-semibold text-[var(--tc-ink)] transition-colors hover:border-[var(--tc-ink)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to overview</span>
        </button>

        <p className="mt-8 font-mono text-[11px] tracking-[0.12em] text-[var(--tc-muted)] uppercase">
          Complete Archive · {padTwo(projects.length)} Projects · One by One
        </p>
        <h1 className="mt-2 font-normal text-[20px] leading-none text-[var(--tc-ink)] sm:text-[26px]">
          Every System We Built
          <span className="mt-2 block font-['Michroma',sans-serif] text-[clamp(30px,5.6vw,68px)] leading-[1.06] font-normal tracking-[0.045em] text-[var(--tc-ink)] uppercase [-webkit-text-stroke:0.8px_currentColor] [paint-order:stroke_fill]">
            ALL PROJECTS
          </span>
        </h1>
        <p className="mt-4 max-w-[620px] text-sm leading-relaxed text-[var(--tc-muted)]">
          The same production systems from our home showcase, laid out as a full card
          list. Browse every project in order, with its stack, outcomes and live links.
        </p>

        {projects.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-dashed border-[var(--tc-border)] p-10 text-center text-sm text-[var(--tc-muted)]">
            No projects yet. Add projects from the admin portal.
          </div>
        ) : (
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((project) => (
              <ProjectCard key={project.id} project={project} total={projects.length} />
            ))}
          </div>
        )}
      </div>

      <footer className="mx-auto mt-16 max-w-[1200px] border-t border-[var(--tc-border)] px-4 pt-8 sm:px-6">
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
    </div>
  );
}
