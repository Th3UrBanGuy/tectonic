import { useEffect, useState, type FormEvent } from 'react';
import { ArrowRight, Eye, EyeOff, GraduationCap, Lock, ShieldCheck } from 'lucide-react';
import { TectonicBrandLogo } from './TectonicBrandLogo';

interface LoginPageProps {
  onNavigateHome: () => void;
}

/**
 * Dedicated /login panel for the whole portal: admins land on /admin,
 * interns land on their intern portal at /intern. Failed attempts are
 * locked out server-side (see server/loginGuard.ts).
 */
export function LoginPage({ onNavigateHome }: LoginPageProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(true);

  const goToPortal = (role: string) => {
    const next = new URLSearchParams(window.location.search).get('next');
    const fallback = role === 'intern' ? '/intern' : '/admin';
    window.location.assign(next && next.startsWith('/') ? next : fallback);
  };

  useEffect(() => {
    let alive = true;
    fetch('/api/auth/me', { credentials: 'include' })
      .then((res) => res.json())
      .then((json) => {
        if (!alive) return;
        if (json.authenticated && json.user) goToPortal(json.user.role);
        else setChecking(false);
      })
      .catch(() => alive && setChecking(false));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const json = (await res.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
        user?: { role: string };
      } | null;
      if (res.ok && json?.ok && json.user) {
        goToPortal(json.user.role);
        return;
      }
      setError(json?.error || 'Invalid email or password.');
    } catch {
      setError('Could not reach the server. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const fieldCls =
    'w-full rounded-xl border border-slate-300/70 bg-white/80 px-3.5 py-3 text-sm text-slate-900 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 dark:border-white/15 dark:bg-white/5 dark:text-white';

  return (
    <div className="flex min-h-[100svh] items-center justify-center bg-[var(--tc-bg)] px-4 py-10 text-[var(--tc-ink)]">
      <div className="w-full max-w-[420px]">
        <button
          type="button"
          onClick={onNavigateHome}
          className="mx-auto mb-6 block cursor-pointer"
          aria-label="Back to Tectonic home"
        >
          <TectonicBrandLogo variant="compact" />
        </button>

        <div className="rounded-3xl border border-[var(--tc-border)] bg-[var(--tc-surface)] p-6 shadow-[0_24px_60px_rgba(0,0,0,0.12)] sm:p-8">
          <div className="flex items-center gap-2 font-mono text-[10px] font-semibold tracking-[0.14em] text-teal-700 uppercase dark:text-teal-300">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Tectonic Portal
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight">Sign in</h1>
          <p className="mt-1 text-sm text-[var(--tc-muted)]">
            Admins and interns use the same door — we will take you to your portal.
          </p>

          {checking ? (
            <p className="mt-6 text-sm text-[var(--tc-muted)]">Checking your session…</p>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <label className="block text-xs font-semibold">
                Email
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={`${fieldCls} mt-1.5`}
                />
              </label>
              <label className="block text-xs font-semibold">
                Password
                <span className="relative mt-1.5 block">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Your password"
                    className={`${fieldCls} pr-11`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-slate-400 hover:text-slate-700 dark:hover:text-white"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4.5 w-4.5" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4.5 w-4.5" aria-hidden="true" />
                    )}
                  </button>
                </span>
              </label>

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-300/60 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#0B1220] px-5 py-3 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:opacity-60 dark:bg-teal-500 dark:text-[#070B12] dark:hover:bg-teal-400"
              >
                <Lock className="h-4 w-4" aria-hidden="true" />
                {submitting ? 'Signing in…' : 'Sign in'}
                {!submitting && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
              </button>
            </form>
          )}

          <div className="mt-6 flex items-center justify-between border-t border-[var(--tc-border)] pt-4 text-xs">
            <a
              href="/internship"
              className="inline-flex items-center gap-1.5 font-semibold text-teal-700 hover:underline dark:text-teal-300"
            >
              <GraduationCap className="h-4 w-4" aria-hidden="true" />
              Apply for internship
            </a>
            <button
              type="button"
              onClick={onNavigateHome}
              className="cursor-pointer font-medium text-[var(--tc-muted)] hover:text-[var(--tc-ink)]"
            >
              Back to site
            </button>
          </div>
        </div>

        <p className="mt-4 text-center font-mono text-[10px] tracking-wide text-[var(--tc-muted)]">
          Repeated failed sign-ins lock the account for a while.
        </p>
      </div>
    </div>
  );
}
