import { useEffect, useState } from 'react';
import { TectonicLogoMark } from './TectonicLogoMark';

interface TectonicPreloaderProps {
  isDark?: boolean;
  onDone?: () => void;
}

/** Premium skeleton screen matching the page layout — no text/logo flash. */
export function TectonicSkeleton({ isDark = false }: { isDark?: boolean }) {
  const bar = `tc-skel${isDark ? ' tc-skel-dark' : ''}`;
  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 pt-[76px] sm:px-6" aria-hidden="true">
      {/* hero lines, left → right */}
      <div className={`${bar} h-4 w-36 rounded-full`} />
      <div className={`${bar} mt-6 h-12 w-[min(620px,88vw)]`} />
      <div className={`${bar} mt-3 h-12 w-[min(460px,70vw)]`} />
      <div className={`${bar} mt-6 h-4 w-[min(520px,80vw)] rounded-full`} />
      <div className={`${bar} mt-2 h-4 w-[min(380px,60vw)] rounded-full`} />
      <div className="mt-8 flex gap-3">
        <div className={`${bar} h-11 w-36 rounded-full`} />
        <div className={`${bar} h-11 w-32 rounded-full`} />
      </div>
      {/* cards */}
      <div className="mt-14 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className={`${bar} h-44`} style={{ animationDelay: `${i * 0.12}s` }} />
        ))}
      </div>
      <div className={`${bar} mt-4 h-28`} />
    </div>
  );
}

export function TectonicPreloader({ isDark = false, onDone }: TectonicPreloaderProps) {
  const [fading, setFading] = useState(false);
  const [removed, setRemoved] = useState(() => {
    if (typeof window === 'undefined') return true;
    // Once per session, period. A reload (manual refresh, or the
    // chunk-recovery reload after a deploy when a navbar click hits a
    // stale hashed chunk) must NOT replay the entry animation.
    try {
      if (sessionStorage.getItem('tectonic_loader_done') === '1') return true;
      sessionStorage.setItem('tectonic_loader_done', '1');
    } catch { /* private mode: still show once this mount */ }
    return false;
  });

  useEffect(() => {
    if (removed) {
      onDone?.();
      return;
    }
    const timers = [
      window.setTimeout(() => {
        setFading(true);
      }, 1500),
      window.setTimeout(() => {
        setRemoved(true);
        onDone?.();
      }, 1950),
    ];
    return () => timers.forEach(window.clearTimeout);
  }, [removed, onDone]);

  if (removed) return null;

  return (
    <div
      className={`fixed inset-0 z-[100] overflow-hidden transition-opacity duration-[450ms] ease-out ${
        isDark ? 'bg-[#0B0B0D]' : 'bg-[var(--tc-bg,#F3F1EC)]'
      } ${fading ? 'pointer-events-none opacity-0' : 'opacity-100'}`}
      aria-label="Loading Tectonic"
      role="status"
    >
      {/* Clean entry: logo animation only — no skeleton, no progress line */}
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6">
        <TectonicLogoMark inverted={isDark} animated height={56} />
        <p className={`mt-5 text-[10px] font-semibold tracking-[0.42em] ${isDark ? 'text-white/60' : 'text-black/50'}`}>FOUNDATION OF FUTURE</p>
      </div>
    </div>
  );
}

/** Skeleton fallback for Suspense / portal checks — no logo flash. */
export function TectonicInlineLoader({
  isDark = false,
  fullScreen = false,
  label,
}: {
  isDark?: boolean;
  fullScreen?: boolean;
  label?: string;
}) {
  return (
    <div
      role="status"
      aria-label={label || 'Loading'}
      className={`w-full ${fullScreen ? 'min-h-screen' : 'min-h-[320px]'} ${
        isDark ? 'bg-[#0B0B0D]' : 'bg-transparent'
      }`}
    >
      <TectonicSkeleton isDark={isDark} />
    </div>
  );
}
