import {
  Eye,
  EyeOff,
  Fingerprint,
  GraduationCap,
  KeyRound,
  Mail,
  Plus,
  RefreshCw,
  Save,
  Search,
  ShieldCheck,
  UserCheck,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { FingerprintSettingsCard } from './FingerprintSettingsCard';

export interface PortalAccountUser {
  uid: number;
  email: string;
  name: string;
  role: string;
}

interface DirectoryAdmin {
  id: number;
  email: string;
  name: string;
  role: string;
  isActive: boolean;
  lastLogin: string | null;
  createdAt: string | null;
  biometricCount: number;
}

interface DirectoryIntern {
  id: number;
  name: string;
  email: string;
  cohortCode: string;
  preferredWing: string;
  track: string;
  status: string;
  portalEnabled: boolean;
  referenceCode: string;
  lastLogin: string | null;
  biometricCount: number;
}

interface AdminAccountCenterProps {
  mode?: 'my-account' | 'management';
  portalDark: boolean;
  user: PortalAccountUser;
  onUserUpdated: (next: PortalAccountUser) => void;
  onNotify: (msg: string) => void;
}

type AccountSubTab = 'my-account' | 'admins' | 'interns';

export function AdminAccountCenter({
  mode = 'my-account',
  portalDark,
  user,
  onUserUpdated,
  onNotify,
}: AdminAccountCenterProps) {
  const [subTab, setSubTab] = useState<AccountSubTab>(mode === 'management' ? 'admins' : 'my-account');

  useEffect(() => {
    setSubTab(mode === 'management' ? 'admins' : 'my-account');
  }, [mode]);

  // My Account state
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [lastLogin, setLastLogin] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [savingPw, setSavingPw] = useState(false);
  const [pwError, setPwError] = useState<string | null>(null);

  // Organization Directory state
  const [admins, setAdmins] = useState<DirectoryAdmin[]>([]);
  const [interns, setInterns] = useState<DirectoryIntern[]>([]);
  const [loadingDir, setLoadingDir] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Create new admin/management user state
  const [showCreateAdmin, setShowCreateAdmin] = useState(false);
  const [newAdminName, setNewAdminName] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminRole, setNewAdminRole] = useState('admin');
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [creatingAdmin, setCreatingAdmin] = useState(false);

  // Inline password reset target
  const [resetTarget, setResetTarget] = useState<{
    kind: 'admin' | 'intern';
    id: number;
    label: string;
  } | null>(null);
  const [resetPasswordValue, setResetPasswordValue] = useState('');
  const [resettingPw, setResettingPw] = useState(false);

  useEffect(() => {
    setName(user.name);
    setEmail(user.email);
  }, [user.name, user.email]);

  const loadDirectory = useCallback(async () => {
    setLoadingDir(true);
    try {
      const res = await fetch('/api/admin/accounts/directory', { credentials: 'include' });
      const json = await res.json();
      if (res.ok && json.ok) {
        setAdmins(json.admins || []);
        setInterns(json.interns || []);
      }
    } catch {
      // Ignore transient error
    } finally {
      setLoadingDir(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/admin/account', { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!active || !json?.ok || !json.account) return;
        setName(json.account.name || user.name);
        setEmail(json.account.email || user.email);
        setLastLogin(json.account.lastLogin || null);
      })
      .catch(() => undefined);
    void loadDirectory();
    return () => {
      active = false;
    };
  }, [user.name, user.email, loadDirectory]);

  const cardClass = portalDark
    ? 'border-slate-800 bg-[#0D131F] text-slate-100'
    : 'border-slate-200 bg-white text-slate-900';

  const inputClass = portalDark
    ? 'border-slate-700 bg-[#070B12] text-slate-100 placeholder:text-slate-500 focus:border-teal-400'
    : 'border-slate-200 bg-slate-50 text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white';

  const mutedText = portalDark ? 'text-slate-400' : 'text-slate-500';

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setProfileError(null);
    setSavingProfile(true);
    try {
      const res = await fetch('/api/admin/account/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ name: name.trim(), email: email.trim() }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setProfileError(json.error || 'Failed to update account profile.');
        return;
      }
      onUserUpdated(json.user);
      onNotify('Account profile updated');
      void loadDirectory();
    } catch {
      setProfileError('Unable to update account profile right now.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    setPwError(null);
    if (newPassword.length < 6) {
      setPwError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError('New password and confirmation do not match.');
      return;
    }
    setSavingPw(true);
    try {
      const res = await fetch('/api/admin/account/password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setPwError(json.error || 'Failed to update password.');
        return;
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      onNotify('Password updated securely');
    } catch {
      setPwError('Unable to update password right now.');
    } finally {
      setSavingPw(false);
    }
  };

  const handleCreateAdmin = async (e: FormEvent) => {
    e.preventDefault();
    setCreatingAdmin(true);
    try {
      const res = await fetch('/api/admin/accounts/admins', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          name: newAdminName.trim(),
          email: newAdminEmail.trim(),
          role: newAdminRole,
          password: newAdminPassword,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        onNotify(json.error || 'Could not create account');
        return;
      }
      setNewAdminName('');
      setNewAdminEmail('');
      setNewAdminPassword('');
      setShowCreateAdmin(false);
      onNotify('New management/admin account created');
      void loadDirectory();
    } finally {
      setCreatingAdmin(false);
    }
  };

  const handleToggleAdminActive = async (adm: DirectoryAdmin) => {
    const res = await fetch(`/api/admin/accounts/admins/${adm.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        name: adm.name,
        email: adm.email,
        role: adm.role,
        isActive: !adm.isActive,
      }),
    });
    const json = await res.json();
    if (!res.ok || !json.ok) {
      onNotify(json.error || 'Failed to update status');
      return;
    }
    onNotify(`${adm.name} ${adm.isActive ? 'deactivated' : 'activated'}`);
    void loadDirectory();
  };

  const handleUpdateInternStatus = async (intern: DirectoryIntern, status: string) => {
    const res = await fetch(`/api/admin/accounts/interns/${intern.id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ status, portalEnabled: status === 'Active' }),
    });
    const json = await res.json();
    if (!res.ok || !json.ok) {
      onNotify(json.error || 'Failed to update intern status');
      return;
    }
    onNotify(`${intern.name} marked ${status}`);
    void loadDirectory();
  };

  const handleConfirmResetPassword = async (e: FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    if (resetPasswordValue.length < 6) {
      onNotify('Password must be at least 6 characters');
      return;
    }
    setResettingPw(true);
    try {
      const url =
        resetTarget.kind === 'admin'
          ? `/api/admin/accounts/admins/${resetTarget.id}/reset-password`
          : `/api/admin/accounts/interns/${resetTarget.id}/reset-password`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ newPassword: resetPasswordValue }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        onNotify(json.error || 'Password reset failed');
        return;
      }
      onNotify(`Password reset for ${resetTarget.label}`);
      setResetTarget(null);
      setResetPasswordValue('');
    } finally {
      setResettingPw(false);
    }
  };

  const handleClearBiometrics = async (role: string, id: number, label: string) => {
    const res = await fetch(`/api/admin/accounts/biometrics/${encodeURIComponent(role)}/${id}`, {
      method: 'DELETE',
      credentials: 'include',
    });
    const json = await res.json();
    if (res.ok && json.ok) {
      onNotify(`Cleared ${json.cleared} biometric key(s) for ${label}`);
      void loadDirectory();
    }
  };

  const filteredAdmins = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return admins;
    return admins.filter(
      (a) =>
        a.name.toLowerCase().includes(q) ||
        a.email.toLowerCase().includes(q) ||
        a.role.toLowerCase().includes(q),
    );
  }, [admins, searchQuery]);

  const filteredInterns = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return interns;
    return interns.filter(
      (i) =>
        i.name.toLowerCase().includes(q) ||
        i.email.toLowerCase().includes(q) ||
        i.cohortCode.toLowerCase().includes(q) ||
        i.preferredWing.toLowerCase().includes(q) ||
        i.status.toLowerCase().includes(q),
    );
  }, [interns, searchQuery]);

  return (
    <div className="space-y-5">
      {/* Top Account Center Navigation (shown in management mode) */}
      {mode === 'management' && (
      <div className={`rounded-2xl border p-3 sm:p-4 ${cardClass}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {[
              {
                id: 'admins' as const,
                label: `Admin & Management (${admins.length})`,
                icon: Users,
              },
              {
                id: 'interns' as const,
                label: `Intern Accounts (${interns.length})`,
                icon: GraduationCap,
              },
            ].map((t) => {
              const Icon = t.icon;
              const active = subTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSubTab(t.id)}
                  className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer ${
                    active
                      ? 'bg-[#0B1220] text-white dark:bg-teal-500 dark:text-[#070B12]'
                      : portalDark
                        ? 'bg-slate-800/70 text-slate-300 hover:bg-slate-800'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          {subTab !== 'my-account' && (
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className={`pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 ${mutedText}`} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search name, email, cohort..."
                  className={`w-48 rounded-xl border py-1.5 pr-3 pl-8 text-xs outline-none sm:w-56 ${inputClass}`}
                />
              </div>
              <button
                type="button"
                onClick={loadDirectory}
                disabled={loadingDir}
                className={`inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border ${
                  portalDark ? 'border-slate-700 text-slate-300' : 'border-slate-200 text-slate-600'
                }`}
                title="Refresh accounts"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loadingDir ? 'animate-spin' : ''}`} />
              </button>
            </div>
          )}
        </div>
      </div>
      )}

      {/* Inline Password Reset Banner */}
      {resetTarget && (
        <form
          onSubmit={handleConfirmResetPassword}
          className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 ${
            portalDark ? 'text-amber-100' : 'text-amber-950'
          }`}
        >
          <div className="text-xs">
            <span className="font-bold">Reset Password for:</span> {resetTarget.label} (
            {resetTarget.kind})
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={resetPasswordValue}
              onChange={(e) => setResetPasswordValue(e.target.value)}
              placeholder="Enter new password (min 6 chars)"
              required
              minLength={6}
              className={`rounded-xl border px-3 py-1.5 text-xs outline-none ${inputClass}`}
            />
            <button
              type="submit"
              disabled={resettingPw}
              className="cursor-pointer rounded-xl bg-amber-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400"
            >
              {resettingPw ? 'Resetting...' : 'Confirm Reset'}
            </button>
            <button
              type="button"
              onClick={() => {
                setResetTarget(null);
                setResetPasswordValue('');
              }}
              className="cursor-pointer rounded-xl px-2.5 py-1.5 text-xs font-semibold opacity-75 hover:opacity-100"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* SUB-TAB 1: MY ACCOUNT & BIOMETRICS */}
      {subTab === 'my-account' && (
        <>
          <div className={`rounded-2xl border p-4 sm:p-5 ${cardClass}`}>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-500/15 text-teal-500">
                  <ShieldCheck className="h-6 w-6" aria-hidden="true" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-bold">{user.name || 'Admin'}</h2>
                    <span className="rounded-full bg-teal-500/15 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-teal-500">
                      {user.role || 'admin'}
                    </span>
                  </div>
                  <p className={`mt-0.5 font-mono text-xs ${mutedText}`}>{user.email}</p>
                </div>
              </div>

              <div className={`text-left font-mono text-[11px] sm:text-right ${mutedText}`}>
                <div>Account ID: #{user.uid}</div>
                {lastLogin && (
                  <div className="mt-0.5">Last login: {new Date(lastLogin).toLocaleString()}</div>
                )}
              </div>
            </div>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <form onSubmit={handleSaveProfile} className={`space-y-4 rounded-2xl border p-4 sm:p-5 ${cardClass}`}>
              <div className="flex items-center gap-2.5">
                <UserCheck className="h-4 w-4 text-teal-500" aria-hidden="true" />
                <div>
                  <h3 className="text-sm font-bold">My Account Details</h3>
                  <p className={`text-xs ${mutedText}`}>Update your display name and login email.</p>
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <label className={`mb-1 block font-mono text-[10px] font-semibold uppercase tracking-wider ${mutedText}`}>
                    Display Name
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    minLength={2}
                    className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none transition-colors ${inputClass}`}
                  />
                </div>

                <div>
                  <label className={`mb-1 block font-mono text-[10px] font-semibold uppercase tracking-wider ${mutedText}`}>
                    Account Email
                  </label>
                  <div className="relative">
                    <Mail className={`pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 ${mutedText}`} />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      className={`w-full rounded-xl border py-2.5 pr-3.5 pl-10 text-sm outline-none transition-colors ${inputClass}`}
                    />
                  </div>
                </div>
              </div>

              {profileError && (
                <p className="rounded-xl bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-500">
                  {profileError}
                </p>
              )}

              <button
                type="submit"
                disabled={savingProfile}
                className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl bg-[#0B1220] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#162136] disabled:opacity-60 dark:bg-teal-500 dark:text-[#070B12]"
              >
                <Save className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{savingProfile ? 'Saving...' : 'Save Account Profile'}</span>
              </button>
            </form>

            <form onSubmit={handleChangePassword} className={`space-y-4 rounded-2xl border p-4 sm:p-5 ${cardClass}`}>
              <div className="flex items-center gap-2.5">
                <KeyRound className="h-4 w-4 text-teal-500" aria-hidden="true" />
                <div>
                  <h3 className="text-sm font-bold">Change My Password</h3>
                  <p className={`text-xs ${mutedText}`}>Update your personal login password.</p>
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <label className={`mb-1 block font-mono text-[10px] font-semibold uppercase tracking-wider ${mutedText}`}>
                    Current Password
                  </label>
                  <div className="relative">
                    <input
                      type={showCurrentPw ? 'text' : 'password'}
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      required
                      className={`w-full rounded-xl border py-2.5 pr-10 pl-3.5 text-sm outline-none transition-colors ${inputClass}`}
                      placeholder="Enter current password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrentPw((v) => !v)}
                      className={`absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer ${mutedText}`}
                    >
                      {showCurrentPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className={`mb-1 block font-mono text-[10px] font-semibold uppercase tracking-wider ${mutedText}`}>
                      New Password
                    </label>
                    <div className="relative">
                      <input
                        type={showNewPw ? 'text' : 'password'}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        required
                        minLength={6}
                        className={`w-full rounded-xl border py-2.5 pr-9 pl-3.5 text-sm outline-none transition-colors ${inputClass}`}
                        placeholder="Min 6 chars"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPw((v) => !v)}
                        className={`absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer ${mutedText}`}
                      >
                        {showNewPw ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className={`mb-1 block font-mono text-[10px] font-semibold uppercase tracking-wider ${mutedText}`}>
                      Confirm Password
                    </label>
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                      minLength={6}
                      className={`w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none transition-colors ${inputClass}`}
                      placeholder="Repeat password"
                    />
                  </div>
                </div>
              </div>

              {pwError && (
                <p className="rounded-xl bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-500">
                  {pwError}
                </p>
              )}

              <button
                type="submit"
                disabled={savingPw}
                className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl bg-[#0B1220] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#162136] disabled:opacity-60 dark:bg-teal-500 dark:text-[#070B12]"
              >
                <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{savingPw ? 'Updating...' : 'Update Password'}</span>
              </button>
            </form>
          </div>

          <FingerprintSettingsCard portalDark={portalDark} onNotify={onNotify} />
        </>
      )}

      {/* SUB-TAB 2: ADMIN & MANAGEMENT ACCOUNTS */}
      {subTab === 'admins' && (
        <div className={`space-y-4 rounded-2xl border p-4 sm:p-5 ${cardClass}`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold">Admin &amp; Management Accounts</h3>
              <p className={`text-xs ${mutedText}`}>
                Create management accounts, reset forgotten passwords, or toggle access.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowCreateAdmin((v) => !v)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#0B1220] px-3.5 py-2 text-xs font-semibold text-white dark:bg-teal-500 dark:text-[#070B12]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>{showCreateAdmin ? 'Close Form' : 'Add Admin / Management'}</span>
            </button>
          </div>

          {showCreateAdmin && (
            <form
              onSubmit={handleCreateAdmin}
              className={`grid gap-3 rounded-xl border p-4 sm:grid-cols-2 lg:grid-cols-5 ${
                portalDark ? 'border-slate-700 bg-[#070B12]' : 'border-slate-200 bg-slate-50'
              }`}
            >
              <input
                type="text"
                value={newAdminName}
                onChange={(e) => setNewAdminName(e.target.value)}
                placeholder="Full Name"
                required
                className={`rounded-xl border px-3 py-2 text-xs outline-none ${inputClass}`}
              />
              <input
                type="email"
                value={newAdminEmail}
                onChange={(e) => setNewAdminEmail(e.target.value)}
                placeholder="Email"
                required
                className={`rounded-xl border px-3 py-2 text-xs outline-none ${inputClass}`}
              />
              <select
                value={newAdminRole}
                onChange={(e) => setNewAdminRole(e.target.value)}
                className={`rounded-xl border px-3 py-2 text-xs outline-none ${inputClass}`}
              >
                <option value="admin">Admin</option>
                <option value="management">Management</option>
                <option value="super_admin">Super Admin</option>
              </select>
              <input
                type="password"
                value={newAdminPassword}
                onChange={(e) => setNewAdminPassword(e.target.value)}
                placeholder="Initial Password (6+)"
                required
                minLength={6}
                className={`rounded-xl border px-3 py-2 text-xs outline-none ${inputClass}`}
              />
              <button
                type="submit"
                disabled={creatingAdmin}
                className="cursor-pointer rounded-xl bg-teal-500 px-3 py-2 text-xs font-semibold text-slate-950 hover:bg-teal-400"
              >
                {creatingAdmin ? 'Creating...' : 'Create Account'}
              </button>
            </form>
          )}

          <div className="space-y-2.5">
            {filteredAdmins.map((adm) => (
              <div
                key={adm.id}
                className={`flex flex-col justify-between gap-3 rounded-xl border p-3.5 sm:flex-row sm:items-center ${
                  portalDark ? 'border-slate-800 bg-[#070B12]' : 'border-slate-200 bg-slate-50/70'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold">{adm.name}</span>
                    <span className="rounded-full bg-teal-500/15 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-teal-500">
                      {adm.role}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold ${
                        adm.isActive
                          ? 'bg-emerald-500/15 text-emerald-500'
                          : 'bg-rose-500/15 text-rose-500'
                      }`}
                    >
                      {adm.isActive ? 'Active' : 'Inactive'}
                    </span>
                    {adm.biometricCount > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-violet-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-violet-400">
                        <Fingerprint className="h-3 w-3" /> {adm.biometricCount}
                      </span>
                    )}
                  </div>
                  <p className={`mt-0.5 truncate font-mono text-xs ${mutedText}`}>{adm.email}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setResetTarget({ kind: 'admin', id: adm.id, label: adm.email });
                      setResetPasswordValue('');
                    }}
                    className={`inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold ${
                      portalDark
                        ? 'border-slate-700 text-slate-200 hover:border-amber-400'
                        : 'border-slate-300 text-slate-700 hover:border-amber-500'
                    }`}
                  >
                    <KeyRound className="h-3 w-3" />
                    <span>Reset Password</span>
                  </button>

                  {adm.biometricCount > 0 && (
                    <button
                      type="button"
                      onClick={() => handleClearBiometrics(adm.role, adm.id, adm.email)}
                      className="cursor-pointer rounded-lg border border-violet-500/30 px-2.5 py-1.5 text-[11px] font-semibold text-violet-400 hover:bg-violet-500/10"
                    >
                      Reset Fingerprints
                    </button>
                  )}

                  {adm.id !== user.uid && (
                    <button
                      type="button"
                      onClick={() => handleToggleAdminActive(adm)}
                      className={`cursor-pointer rounded-lg px-2.5 py-1.5 text-[11px] font-semibold ${
                        adm.isActive
                          ? 'bg-rose-500/15 text-rose-500 hover:bg-rose-500/25'
                          : 'bg-emerald-500/15 text-emerald-500 hover:bg-emerald-500/25'
                      }`}
                    >
                      {adm.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUB-TAB 3: INTERN ACCOUNTS */}
      {subTab === 'interns' && (
        <div className={`space-y-4 rounded-2xl border p-4 sm:p-5 ${cardClass}`}>
          <div>
            <h3 className="text-sm font-bold">Intern Accounts Directory</h3>
            <p className={`text-xs ${mutedText}`}>
              Full control over intern portal access, active/inactive status, and password resets.
            </p>
          </div>

          <div className="space-y-2.5">
            {filteredInterns.length === 0 ? (
              <p className={`py-6 text-center text-xs ${mutedText}`}>No intern accounts matched.</p>
            ) : (
              filteredInterns.map((intern) => (
                <div
                  key={intern.id}
                  className={`flex flex-col justify-between gap-3 rounded-xl border p-3.5 sm:flex-row sm:items-center ${
                    portalDark ? 'border-slate-800 bg-[#070B12]' : 'border-slate-200 bg-slate-50/70'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold">{intern.name}</span>
                      <span className="rounded-full bg-sky-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-sky-400">
                        Cohort {intern.cohortCode}
                      </span>
                      <span className="rounded-full bg-slate-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-400">
                        {intern.preferredWing}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold ${
                          intern.status === 'Active'
                            ? 'bg-emerald-500/15 text-emerald-500'
                            : 'bg-amber-500/15 text-amber-500'
                        }`}
                      >
                        {intern.status}
                      </span>
                      {intern.biometricCount > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-violet-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-violet-400">
                          <Fingerprint className="h-3 w-3" /> {intern.biometricCount}
                        </span>
                      )}
                    </div>
                    <p className={`mt-0.5 truncate font-mono text-xs ${mutedText}`}>
                      {intern.email}
                      {intern.track ? ` · ${intern.track}` : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setResetTarget({ kind: 'intern', id: intern.id, label: intern.email });
                        setResetPasswordValue('');
                      }}
                      className={`inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold ${
                        portalDark
                          ? 'border-slate-700 text-slate-200 hover:border-amber-400'
                          : 'border-slate-300 text-slate-700 hover:border-amber-500'
                      }`}
                    >
                      <KeyRound className="h-3 w-3" />
                      <span>Reset Password</span>
                    </button>

                    {intern.biometricCount > 0 && (
                      <button
                        type="button"
                        onClick={() => handleClearBiometrics('intern', intern.id, intern.email)}
                        className="cursor-pointer rounded-lg border border-violet-500/30 px-2.5 py-1.5 text-[11px] font-semibold text-violet-400 hover:bg-violet-500/10"
                      >
                        Reset Fingerprints
                      </button>
                    )}

                    <select
                      value={intern.status}
                      onChange={(e) => handleUpdateInternStatus(intern, e.target.value)}
                      className={`rounded-lg border px-2 py-1.5 text-[11px] font-semibold outline-none ${inputClass}`}
                    >
                      <option value="Active">Active</option>
                      <option value="Inactive">Inactive</option>
                      <option value="Suspended">Suspended</option>
                      <option value="Alumni">Alumni</option>
                    </select>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
