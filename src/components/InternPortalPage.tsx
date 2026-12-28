import { useEffect, useState } from 'react';
import { InternWorkspace } from './InternWorkspace';
import { TectonicInlineLoader } from './TectonicPreloader';

interface InternPortalPageProps {
  onNavigateHome: () => void;
}

/** /intern — the intern portal. Sends signed-out visitors to /login. */
export function InternPortalPage({ onNavigateHome }: InternPortalPageProps) {
  const [state, setState] = useState<'checking' | 'ready'>('checking');
  const [portalDark, setPortalDark] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch('/api/auth/me', { credentials: 'include' })
      .then((res) => res.json())
      .then((json) => {
        if (!alive) return;
        if (json.authenticated && json.user?.role === 'intern') {
          setState('ready');
        } else if (json.authenticated) {
          window.location.assign('/admin');
        } else {
          window.location.assign('/login?next=/intern');
        }
      })
      .catch(() => window.location.assign('/login?next=/intern'));
    return () => {
      alive = false;
    };
  }, []);

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' }).catch(
      () => undefined,
    );
    window.location.assign('/login');
  };

  if (state === 'checking') {
    return <TectonicInlineLoader fullScreen label="Opening Intern Portal" />;
  }

  return (
    <InternWorkspace
      onNavigateHome={onNavigateHome}
      onLogout={handleLogout}
      portalDark={portalDark}
      onToggleDark={() => setPortalDark((d) => !d)}
    />
  );
}
