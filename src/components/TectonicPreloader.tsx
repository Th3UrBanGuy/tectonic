import { useEffect, useState } from 'react';

interface TectonicPreloaderProps {
  isDark?: boolean;
  onDone?: () => void;
}

/**
 * Exact opening loader animation from tect0nic.com:
 * Step 1 (100ms): Pill expands horizontally (expandPill + subtlePulse)
 * Step 2 (500ms): "TECTONIC" slides up from inside overflow container (slideUpReveal)
 * Step 3 (800ms): "FOUNDATION OF FUTURE" drops in smoothly (fadeInDrop)
 * Step 4 (1200ms): 80px teal gradient accent line fades in (accentFade)
 */
export function TectonicPreloader({ isDark = false, onDone }: TectonicPreloaderProps) {
  const [step, setStep] = useState(0);
  const [fading, setFading] = useState(false);
  const [removed, setRemoved] = useState(() => {
    if (typeof window === 'undefined') return true;
    const navEntry = performance.getEntriesByType('navigation')[0] as
      | PerformanceNavigationTiming
      | undefined;
    if (navEntry?.type === 'reload') {
      sessionStorage.removeItem('tectonic_loader_done');
      return false;
    }
    return sessionStorage.getItem('tectonic_loader_done') === '1';
  });

  useEffect(() => {
    if (removed) {
      onDone?.();
      return;
    }

    const timers = [
      window.setTimeout(() => setStep(1), 100),
      window.setTimeout(() => setStep(2), 500),
      window.setTimeout(() => setStep(3), 800),
      window.setTimeout(() => setStep(4), 1200),
      window.setTimeout(() => {
        setFading(true);
        sessionStorage.setItem('tectonic_loader_done', '1');
      }, 2200),
      window.setTimeout(() => {
        setRemoved(true);
        onDone?.();
      }, 2600),
    ];

    return () => timers.forEach(window.clearTimeout);
  }, [removed, onDone]);

  if (removed) return null;

  return (
    <div
      className={`fixed inset-0 z-[100] flex items-center justify-center transition-opacity duration-[400ms] ease-out ${
        isDark ? 'bg-[#0B0B0D] text-white' : 'bg-white text-[#0D0D0E]'
      } ${fading ? 'pointer-events-none opacity-0' : 'opacity-100'}`}
      aria-label="Loading Tect0nic"
      role="status"
    >
      <style>{`
        @keyframes expandPill {
          0% { width: 50px; opacity: 0; transform: scaleX(0.8); }
          50% { width: 360px; opacity: 1; transform: scaleX(1.03); }
          75% { width: 335px; transform: scaleX(0.99); }
          100% { width: 340px; opacity: 1; transform: scaleX(1); }
        }
        @media (max-width: 420px) {
          @keyframes expandPill {
            0% { width: 50px; opacity: 0; transform: scaleX(0.8); }
            50% { width: 290px; opacity: 1; transform: scaleX(1.03); }
            75% { width: 270px; transform: scaleX(0.99); }
            100% { width: 276px; opacity: 1; transform: scaleX(1); }
          }
        }
        @keyframes slideUpReveal {
          0% { transform: translateY(110%); opacity: 0; }
          60% { transform: translateY(-5%); opacity: 1; }
          100% { transform: translateY(0); opacity: 1; }
        }
        @keyframes fadeInDrop {
          0% { opacity: 0; transform: translateY(-15px); letter-spacing: 2px; }
          60% { transform: translateY(2px); }
          100% { opacity: 1; transform: translateY(0); letter-spacing: 0.5px; }
        }
        @keyframes subtlePulse {
          0% { box-shadow: 0 4px 12px rgba(0,0,0,0.15), 0 0 0 0 rgba(20,184,166,0); }
          50% { box-shadow: 0 6px 20px rgba(0,0,0,0.25), 0 0 30px 2px rgba(20,184,166,0.08); }
          100% { box-shadow: 0 4px 12px rgba(0,0,0,0.15), 0 0 0 0 rgba(20,184,166,0); }
        }
        @keyframes subtlePulseDark {
          0% { box-shadow: 0 4px 12px rgba(255,255,255,0.08), 0 0 0 0 rgba(20,184,166,0); }
          50% { box-shadow: 0 6px 20px rgba(255,255,255,0.15), 0 0 30px 2px rgba(20,184,166,0.12); }
          100% { box-shadow: 0 4px 12px rgba(255,255,255,0.08), 0 0 0 0 rgba(20,184,166,0); }
        }
        @keyframes accentFade {
          0% { opacity: 0; transform: scaleX(0); }
          100% { opacity: 1; transform: scaleX(1); }
        }
      `}</style>

      <div className="flex flex-col items-center justify-center">
        {/* Expanding Pill Container */}
        <div
          className={`flex h-[68px] items-center justify-center overflow-hidden rounded-full px-6 ${
            isDark ? 'bg-white text-[#0D0D0E]' : 'bg-[#0D0D0E] text-white'
          }`}
          style={{
            animation:
              step >= 1
                ? `expandPill 0.9s cubic-bezier(0.22, 1, 0.36, 1) forwards, ${
                    isDark ? 'subtlePulseDark' : 'subtlePulse'
                  } 3s ease-in-out 1.5s infinite`
                : 'none',
            opacity: step >= 1 ? 1 : 0,
            width: '340px',
            maxWidth: '88vw',
          }}
        >
          <div className="overflow-hidden">
            <span
              className="block text-[26px] font-normal tracking-[0.14em] sm:text-[30px]"
              style={{
                fontFamily: '"Michroma", sans-serif',
                animation:
                  step >= 2
                    ? 'slideUpReveal 0.7s cubic-bezier(0.22, 1, 0.36, 1) forwards'
                    : 'none',
                opacity: 0,
              }}
            >
              TECTONIC
            </span>
          </div>
        </div>

        {/* Subtext Container */}
        <div className="mt-2.5 overflow-hidden">
          <span
            className="block text-[10px] font-semibold uppercase sm:text-[11px]"
            style={{
              fontFamily: '"Michroma", sans-serif',
              animation:
                step >= 3
                  ? 'fadeInDrop 0.8s cubic-bezier(0.22, 1, 0.36, 1) forwards'
                  : 'none',
              opacity: 0,
            }}
          >
            FOUNDATION OF FUTURE
          </span>
        </div>

        {/* Teal Gradient Accent Hairline */}
        <div
          style={{
            marginTop: '10px',
            height: '1px',
            background: 'linear-gradient(90deg, transparent, #14b8a6, transparent)',
            animation: step >= 4 ? 'accentFade 0.6s ease-out forwards' : 'none',
            opacity: 0,
            transform: 'scaleX(0)',
            width: '80px',
          }}
        />
      </div>
    </div>
  );
}

/**
 * Compact branded loader matching the TECTONIC capsule aesthetic for
 * Suspense boundaries, Portal auth checks, and async profile views.
 */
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
      className={`flex flex-col items-center justify-center ${
        fullScreen ? 'min-h-screen w-full' : 'min-h-[240px] w-full py-12'
      } ${isDark ? 'bg-[#0B0B0D] text-white' : 'bg-transparent text-[#0D0D0E]'}`}
    >
      <div
        className={`relative overflow-hidden rounded-full px-5 py-2 shadow-md ${
          isDark ? 'bg-white text-[#0D0D0E]' : 'bg-[#0D0D0E] text-white'
        }`}
      >
        <span
          className="relative block text-sm font-normal tracking-[0.14em]"
          style={{ fontFamily: '"Michroma", sans-serif' }}
        >
          TECTONIC
        </span>
      </div>
      <div
        className="mt-2.5 h-[1.5px] w-16 animate-pulse rounded-full"
        style={{ background: 'linear-gradient(90deg, transparent, #14b8a6, transparent)' }}
      />
      {label && (
        <span className="mt-2 font-mono text-[10px] tracking-[0.16em] uppercase opacity-60">
          {label}
        </span>
      )}
    </div>
  );
}
