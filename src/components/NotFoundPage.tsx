import { ArrowLeft, Compass } from 'lucide-react';

interface NotFoundPageProps {
  onNavigateHome: () => void;
  onNavigateContact: () => void;
}

export function NotFoundPage({ onNavigateHome, onNavigateContact }: NotFoundPageProps) {
  return (
    <section
      aria-labelledby="not-found-heading"
      className="flex min-h-[calc(100svh-52px)] items-center py-16 sm:py-24"
    >
      <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--tc-border)] pb-5">
          <button
            type="button"
            onClick={onNavigateHome}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 font-mono text-[11px] font-semibold tracking-[0.06em] text-[var(--tc-muted)] uppercase transition-colors hover:text-[var(--tc-ink)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--tc-accent)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Overview</span>
          </button>

          <span className="font-mono text-[11px] tracking-[0.12em] text-[var(--tc-muted)] uppercase">
            Error · 404
          </span>
        </div>

        <div className="mt-12 flex flex-col items-start gap-6 sm:mt-16">
          <span
            aria-hidden="true"
            className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-[var(--tc-border)] bg-[var(--tc-card)] text-[var(--tc-accent)] shadow-sm"
          >
            <Compass className="h-5 w-5" />
          </span>

          <h1
            id="not-found-heading"
            className="font-['Michroma',sans-serif] text-[clamp(30px,5.6vw,68px)] leading-[1.06] font-normal tracking-[0.045em] text-[var(--tc-ink)] uppercase [-webkit-text-stroke:0.8px_currentColor] [paint-order:stroke_fill]"
          >
            404 — Page
            <br />
            Not Found
          </h1>

          <p className="max-w-lg text-[15px] leading-relaxed font-medium text-[var(--tc-muted)] sm:text-base">
            The page you are looking for does not exist or may have moved. Head back to the
            overview, or reach out and we will point you in the right direction.
          </p>

          <div className="mt-2 flex flex-wrap items-center gap-3">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigateHome();
              }}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[var(--tc-border)] bg-[var(--tc-card)] px-5 py-2.5 font-mono text-[11px] font-semibold tracking-[0.06em] text-[var(--tc-ink)] uppercase shadow-sm transition-all hover:-translate-y-0.5 hover:border-[var(--tc-accent)] hover:text-[var(--tc-accent)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--tc-accent)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Go Home</span>
            </a>
            <a
              href="/contact"
              onClick={(e) => {
                e.preventDefault();
                onNavigateContact();
              }}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full px-5 py-2.5 font-mono text-[11px] font-semibold tracking-[0.06em] text-[var(--tc-muted)] uppercase transition-colors hover:text-[var(--tc-ink)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--tc-accent)]"
            >
              <span>Contact Us</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
