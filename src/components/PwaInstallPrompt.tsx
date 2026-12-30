import { Download, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function PwaInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [engaged, setEngaged] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.matchMedia?.('(display-mode: standalone)').matches) return;

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const onAppInstalled = () => {
      setDeferredPrompt(null);
    };

    // Intelligent timing: never on arrival. Show only after real exploration —
    // scrolled deep (>=60%), or 45s active with some scroll, or a return visit.
    try {
      const until = Number(localStorage.getItem('tc-install-dismissed-until') || 0);
      if (until > Date.now()) return;
      const visits = Number(localStorage.getItem('tc-visits') || 0) + 1;
      localStorage.setItem('tc-visits', String(visits));
      if (visits >= 2) setTimeout(() => setEngaged(true), 20000);
    } catch {}
    const started = Date.now();
    const onScroll = () => {
      const h = document.documentElement;
      const depth = (h.scrollTop + innerHeight) / Math.max(1, h.scrollHeight);
      if (depth >= 0.6 || (Date.now() - started > 45000 && depth >= 0.3)) setEngaged(true);
    };
    const timer = setInterval(onScroll, 5000);
    addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onAppInstalled);
    return () => {
      clearInterval(timer);
      removeEventListener('scroll', onScroll);
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setDeferredPrompt(null);
    }
  };

  return (
    <AnimatePresence>
      {deferredPrompt && engaged && !dismissed && (
        <motion.div
          initial={{ opacity: 0, y: 12, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.96 }}
          transition={{ duration: 0.2 }}
          className="notranslate fixed bottom-4 left-4 z-40 flex items-center gap-2.5 rounded-full border border-[var(--tc-border)] bg-[var(--tc-card)]/95 py-1.5 pr-2 pl-2 shadow-xl backdrop-blur-md sm:bottom-6 sm:left-6"
        >
          <img
            src="/icon-192.png"
            alt="TECTONIC"
            className="h-7 w-7 rounded-full border border-[var(--tc-border)] object-cover"
          />
          <button
            type="button"
            onClick={handleInstall}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[var(--tc-ink)] px-3 py-1.5 text-[11px] font-semibold text-[var(--tc-bg)] transition-colors hover:bg-[var(--tc-accent)] hover:text-white"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Install App</span>
          </button>
          <button
            type="button"
            onClick={() => { setDismissed(true); try { localStorage.setItem('tc-install-dismissed-until', String(Date.now() + 14*864e5)); } catch {} }}
            aria-label="Dismiss install prompt"
            className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-[var(--tc-muted)] hover:text-[var(--tc-ink)]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
