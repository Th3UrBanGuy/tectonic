import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  Award,
  Calendar,
  Check,
  Copy,
  Download,
  GraduationCap,
  KeyRound,
  Plus,
  Power,
  RefreshCw,
  Save,
  ShieldCheck,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';

interface ApplicationRow {
  id: number;
  reference_code: string;
  full_name: string;
  email: string;
  phone: string;
  address: string | null;
  date_of_birth: string | null;
  blood_group: string | null;
  nid_or_birth_cert: string | null;
  father_name: string | null;
  father_occupation: string | null;
  father_phone: string | null;
  father_nid: string | null;
  mother_name: string | null;
  mother_occupation: string | null;
  mother_phone: string | null;
  mother_nid: string | null;
  institution: string | null;
  department: string | null;
  cohort: string | null;
  preferred_wing: string;
  track: string;
  portfolio_url: string | null;
  attachment_url: string | null;
  attachment_name: string | null;
  photo_url?: string | null;
  interest_keywords: string | null;
  motivation: string;
  status: string;
  created_at: string;
}

interface InternRow {
  id: number;
  intern_code: string;
  username: string;
  full_name: string;
  email: string;
  institution_email?: string | null;
  tectomail_email?: string | null;
  wing: string;
  track: string;
  cohort: string;
  role_title: string;
  status: string;
}

interface InternshipConfig {
  isOpen: boolean;
  activeCohort: string;
  cohorts: string[];
}

interface InternDocumentRow {
  id: number;
  intern_id: number;
  kind: string;
  title: string;
  issued_by: string;
  issued_at: string;
}

interface CompanyRecognition {
  id: number;
  intern_id: number;
  kind: 'award' | 'note';
  title: string;
  message: string;
  issued_by: string;
  badge_label: string | null;
  issued_at: string;
}

interface AdminInternshipsTabProps {
  wingNames: string[];
  portalDark: boolean;
  onNotify: (msg: string) => void;
}

export function AdminInternshipsTab({
  wingNames,
  portalDark,
  onNotify,
}: AdminInternshipsTabProps) {
  const [applications, setApplications] = useState<ApplicationRow[]>([]);
  const [interns, setInterns] = useState<InternRow[]>([]);
  const [recognitions, setRecognitions] = useState<CompanyRecognition[]>([]);
  const [documents, setDocuments] = useState<InternDocumentRow[]>([]);
  const [docTargetId, setDocTargetId] = useState<number | null>(null);
  const [docForm, setDocForm] = useState({
    kind: 'certificate',
    title: '',
    body: '',
    issuedBy: 'Tectonic Leadership',
  });
  const [awardTargetId, setAwardTargetId] = useState<number | null>(null);
  const [awardForm, setAwardForm] = useState({
    kind: 'award' as 'award' | 'note',
    title: '',
    badge_label: '',
    issued_by: 'CEO · Tect0nic',
    message: '',
  });
  const [tracksByWing, setTracksByWing] = useState<Record<string, string[]>>({});
  const [config, setConfig] = useState<InternshipConfig>({
    isOpen: true,
    activeCohort: 'Cohort 01',
    cohorts: ['Cohort 01'],
  });
  const [newCohortName, setNewCohortName] = useState('');
  const [selectedTrackWing, setSelectedTrackWing] = useState<string>('Tect0nic');
  const [tracksDraft, setTracksDraft] = useState<string>('');
  const [cohortEdits, setCohortEdits] = useState<Record<string, string>>({});
  // While the admin is typing, background refresh must never overwrite drafts
  // (that was the interface "jumping" every 15 seconds).
  const tracksDirtyRef = useRef(false);
  const editingRef = useRef(false);
  const [filter, setFilter] = useState<'All' | 'Pending' | 'Approved' | 'Rejected'>('All');
  const [expandedAppId, setExpandedAppId] = useState<number | null>(null);
  const [issuedCreds, setIssuedCreds] = useState<{
    intern_code: string;
    username: string;
    email: string;
    password: string;
  } | null>(null);

  const [newIntern, setNewIntern] = useState({
    full_name: '',
    email: '',
    username: '',
    wing: 'Tect0nic',
    track: 'Full-Stack Product Engineering',
    cohort: 'Cohort 01',
    password: '',
  });

  const subSurface = portalDark
    ? 'border-white/10 bg-white/[0.03]'
    : 'border-slate-200/80 bg-[#F8FAFC]';
  const inputSurface = portalDark
    ? 'border-white/12 bg-[#161616] text-white placeholder:text-slate-500'
    : 'border-slate-200 bg-white text-[#111111] placeholder:text-slate-400';

  const loadData = async (force = false) => {
    const res = await fetch('/api/admin/internships', { credentials: 'include' });
    const json = await res.json();
    if (res.ok && json.ok) {
      setApplications(json.applications || []);
      setInterns(json.interns || []);
      setRecognitions(json.recognitions || []);
      setDocuments(json.documents || []);
      const map = (json.tracksByWing || {}) as Record<string, string[]>;
      setTracksByWing(map);
      if (force || !tracksDirtyRef.current) {
        setTracksDraft((map[selectedTrackWing] || []).join('\n'));
        tracksDirtyRef.current = false;
      }
      if (json.config && (force || !editingRef.current)) {
        setConfig(json.config);
        setNewIntern((prev) => ({
          ...prev,
          cohort: prev.cohort || json.config.activeCohort || 'Cohort 01',
        }));
      }
    }
  };

  useEffect(() => {
    loadData(true);
    const id = window.setInterval(() => {
      if (document.visibilityState === 'visible') loadData();
    }, 30000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const saveConfig = async (next: InternshipConfig, message: string) => {
    const res = await fetch('/api/admin/internships/config', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(next),
    });
    const json = await res.json();
    if (res.ok && json.ok) {
      setConfig(json.config);
      onNotify(message);
    } else {
      onNotify(json.error || 'Failed to save program config');
    }
  };

  const handleToggleOpen = () => {
    const nextOpen = !config.isOpen;
    saveConfig(
      { ...config, isOpen: nextOpen },
      nextOpen ? 'Internship applications are now OPEN' : 'Internship applications are now CLOSED',
    );
  };

  const handleAddCohort = (e: FormEvent) => {
    e.preventDefault();
    const label = newCohortName.trim();
    if (!label) return;
    const cohorts = config.cohorts.includes(label)
      ? config.cohorts
      : [...config.cohorts, label];
    setNewCohortName('');
    saveConfig({ ...config, cohorts, activeCohort: label }, `Added & activated ${label}`);
  };

  const handleRenameCohort = async (from: string) => {
    const to = (cohortEdits[from] || '').trim();
    if (!to || to === from) return;
    const res = await fetch('/api/admin/internships/cohorts/rename', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ from, to }),
    });
    const json = await res.json().catch(() => null);
    if (res.ok && json?.ok) {
      setConfig(json.config);
      setCohortEdits((prev) => {
        const next = { ...prev };
        delete next[from];
        return next;
      });
      onNotify(`Cohort renamed to ${to} (${json.updatedInterns || 0} intern(s) updated)`);
      loadData(true);
    } else {
      onNotify(json?.error || 'Failed to rename cohort');
    }
  };

  const handleDeleteCohort = async (name: string) => {
    if (!window.confirm(`Delete cohort "${name}"? Only possible when no intern is in it.`)) return;
    const res = await fetch('/api/admin/internships/cohorts/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ name }),
    });
    const json = await res.json().catch(() => null);
    if (res.ok && json?.ok) {
      setConfig(json.config);
      onNotify(`Cohort ${name} deleted`);
      loadData(true);
    } else {
      onNotify(json?.error || 'Failed to delete cohort');
    }
  };

  const handleSaveTracks = async () => {
    const nextList = tracksDraft
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const updatedMap = { ...tracksByWing, [selectedTrackWing]: nextList };
    const res = await fetch('/api/admin/internships/tracks', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ tracksByWing: updatedMap }),
    });
    const json = await res.json();
    if (res.ok && json.ok) {
      setTracksByWing(json.tracksByWing || updatedMap);
      onNotify(`Saved tracks for ${selectedTrackWing}`);
    }
  };

  const handleApproveAndIssue = async (app: ApplicationRow) => {
    const res = await fetch(`/api/admin/internships/${app.id}/approve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({}),
    });
    const json = await res.json();
    if (res.ok && json.ok) {
      setIssuedCreds({
        intern_code: json.intern.intern_code,
        username: json.intern.username,
        email: json.intern.email,
        password: json.generatedPassword,
      });
      onNotify(`Approved ${app.full_name} & generated credentials`);
      await loadData();
    }
  };

  const handleReject = async (id: number) => {
    const res = await fetch(`/api/admin/internships/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ status: 'Rejected' }),
    });
    if (res.ok) {
      onNotify('Marked as Rejected');
      await loadData();
    }
  };

  const handleUpdateInternCohort = async (internId: number, cohort: string) => {
    const res = await fetch(`/api/admin/interns/${internId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ cohort }),
    });
    if (res.ok) {
      onNotify(`Moved intern to ${cohort}`);
      await loadData();
    }
  };

  const handleUpdateInternStatus = async (internId: number, status: string) => {
    const res = await fetch(`/api/admin/interns/${internId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      onNotify(`Updated intern status to ${status}`);
      await loadData();
    }
  };

  const [loginEmailEdits, setLoginEmailEdits] = useState<
    Record<number, { institution_email: string; tectomail_email: string }>
  >({});

  const handleSaveInternLoginEmails = async (intern: InternRow) => {
    const edit = loginEmailEdits[intern.id] || {
      institution_email: intern.institution_email || '',
      tectomail_email: intern.tectomail_email || '',
    };
    const res = await fetch(`/api/admin/interns/${intern.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(edit),
    });
    const json = await res.json().catch(() => null);
    if (res.ok && json?.ok) {
      onNotify(`Login emails saved for ${intern.full_name}`);
      await loadData(true);
    } else {
      onNotify(json?.error || 'Failed to save login emails');
    }
  };

  const handleAllotTectomail = async (intern: InternRow) => {
    const address =
      loginEmailEdits[intern.id]?.tectomail_email ?? intern.tectomail_email ?? intern.username;
    const res = await fetch(`/api/admin/interns/${intern.id}/allot-tectomail`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ address }),
    });
    const json = await res.json().catch(() => null);
    if (res.ok && json?.ok) {
      onNotify(
        json.synced
          ? `${json.tectomail} allotted & synced with Tecto ID`
          : `${json.tectomail} recorded. ${json.note || ''}`,
      );
      await loadData(true);
    } else {
      onNotify(json?.error || 'Failed to allot tectomail');
    }
  };

  const handleResetInternPassword = async (intern: InternRow) => {
    const res = await fetch(`/api/admin/interns/${intern.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ resetPassword: true }),
    });
    const json = await res.json();
    if (res.ok && json.ok && json.generatedPassword) {
      setIssuedCreds({
        intern_code: intern.intern_code,
        username: intern.username,
        email: intern.email,
        password: json.generatedPassword,
      });
      onNotify(`Password reset for ${intern.full_name}`);
    }
  };

  const handleDeleteIntern = async (intern: InternRow) => {
    const res = await fetch(`/api/admin/interns/${intern.id}`, {
      method: 'DELETE',
      credentials: 'include',
    });
    if (res.ok) {
      onNotify(`Removed ${intern.full_name}`);
      await loadData();
    }
  };

  const handleIssueRecognition = async (e: FormEvent, internId: number) => {
    e.preventDefault();
    const res = await fetch(`/api/admin/interns/${internId}/recognitions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(awardForm),
    });
    const json = await res.json();
    if (res.ok && json.ok) {
      setAwardForm({
        kind: 'award',
        title: '',
        badge_label: '',
        issued_by: 'CEO · Tect0nic',
        message: '',
      });
      setAwardTargetId(null);
      onNotify('Company recognition issued (auto-visible on profile)');
      await loadData();
    } else {
      onNotify(json.error || 'Could not issue recognition');
    }
  };

  const handleIssueDocument = async (e: FormEvent, internId: number) => {
    e.preventDefault();
    const res = await fetch(`/api/admin/interns/${internId}/documents`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(docForm),
    });
    const json = await res.json();
    if (res.ok && json.ok) {
      setDocForm({ kind: 'certificate', title: '', body: '', issuedBy: 'Tectonic Leadership' });
      setDocTargetId(null);
      onNotify('Document issued to intern portal');
      await loadData();
    } else {
      onNotify(json.error || 'Could not issue document');
    }
  };

  const handleDeleteDocument = async (internId: number, docId: number) => {
    const res = await fetch(`/api/admin/interns/${internId}/documents/${docId}`, {
      method: 'DELETE',
      credentials: 'include',
    });
    if (res.ok) {
      onNotify('Removed document');
      await loadData();
    }
  };

  const handleDeleteRecognition = async (internId: number, recId: number) => {
    const res = await fetch(`/api/admin/interns/${internId}/recognitions/${recId}`, {
      method: 'DELETE',
      credentials: 'include',
    });
    if (res.ok) {
      onNotify('Removed recognition');
      await loadData();
    }
  };

  const handleCreateInternDirect = async (e: FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/interns', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(newIntern),
    });
    const json = await res.json();
    if (res.ok && json.ok) {
      setIssuedCreds({
        intern_code: json.intern.intern_code,
        username: json.intern.username,
        email: json.intern.email,
        password: json.generatedPassword,
      });
      setNewIntern({
        full_name: '',
        email: '',
        username: '',
        wing: 'Tect0nic',
        track: 'Full-Stack Product Engineering',
        cohort: config.activeCohort || 'Cohort 01',
        password: '',
      });
      onNotify('Team / Intern account created');
      await loadData();
    } else {
      onNotify(json.error || 'Failed to create account');
    }
  };

  const filteredApps = applications.filter(
    (a) => filter === 'All' || a.status === filter,
  );

  return (
    <div className="space-y-5">
      {/* Program Open/Close & Cohort Manager */}
      <div className={`grid gap-4 rounded-xl border p-4 sm:p-5 lg:grid-cols-12 ${subSurface}`}>
        <div className="flex flex-col justify-between gap-3 lg:col-span-5">
          <div>
            <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase">
              <Power
                className={`h-4 w-4 ${config.isOpen ? 'text-emerald-500' : 'text-rose-500'}`}
                aria-hidden="true"
              />
              <span>Admission Portal Status</span>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              When turned OFF, the &ldquo;Apply as an Intern&rdquo; button is hidden on{' '}
              <code className="font-mono">#internship</code> and new submissions are blocked.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleToggleOpen}
              className={`inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-full px-4 py-1.5 font-mono text-xs font-bold transition-colors ${
                config.isOpen
                  ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                  : 'bg-rose-600 text-white hover:bg-rose-700'
              }`}
            >
              <Power className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{config.isOpen ? 'INTERNSHIP OPEN (Click to Turn OFF)' : 'INTERNSHIP CLOSED (Click to Turn ON)'}</span>
            </button>
          </div>
        </div>

        <div className="space-y-3 border-t border-slate-200/70 pt-3 lg:col-span-7 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-5 dark:border-white/10">
          <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase">
            <Calendar className="h-4 w-4 text-teal-500" aria-hidden="true" />
            <span>Cohorts &amp; Active Intake</span>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            <label className="text-[11px] font-semibold">
              Active Cohort (for new applicants)
              <select
                value={config.activeCohort}
                onChange={(e) =>
                  saveConfig({ ...config, activeCohort: e.target.value }, `Active cohort set to ${e.target.value}`)
                }
                className={`mt-1 w-full rounded-xl border px-3 py-2 text-xs ${inputSurface}`}
              >
                {config.cohorts.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>

            <form onSubmit={handleAddCohort} className="flex items-end gap-2">
              <label className="flex-1 text-[11px] font-semibold">
                Create New Cohort
                <input
                  value={newCohortName}
                  onChange={(e) => setNewCohortName(e.target.value)}
                  placeholder="e.g. Cohort 02 — Summer 2026"
                  className={`mt-1 w-full rounded-xl border px-3 py-2 text-xs ${inputSurface}`}
                />
              </label>
              <button
                type="submit"
                className="inline-flex h-[34px] shrink-0 cursor-pointer items-center gap-1 rounded-xl bg-[#0a0a0a] px-3 font-mono text-[11px] font-semibold text-white hover:bg-teal-600 dark:bg-teal-500 dark:text-[#050505]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add</span>
              </button>
            </form>
          </div>

          <div className="space-y-2">
            <div className="font-mono text-[10px] font-bold tracking-wide uppercase opacity-60">
              Rename / delete cohorts
            </div>
            {config.cohorts.map((c) => (
              <div key={c} className="flex items-center gap-2">
                <input
                  value={cohortEdits[c] ?? c}
                  onFocus={() => {
                    editingRef.current = true;
                  }}
                  onBlur={() => {
                    editingRef.current = false;
                  }}
                  onChange={(e) => setCohortEdits((prev) => ({ ...prev, [c]: e.target.value }))}
                  aria-label={`Cohort name ${c}`}
                  className={`min-w-0 flex-1 rounded-xl border px-3 py-2 text-xs ${inputSurface}`}
                />
                <button
                  type="button"
                  onClick={() => handleRenameCohort(c)}
                  disabled={!cohortEdits[c] || cohortEdits[c].trim() === c}
                  className="shrink-0 cursor-pointer rounded-xl border border-teal-600/40 px-3 py-2 font-mono text-[11px] font-semibold text-teal-700 disabled:cursor-not-allowed disabled:opacity-40 dark:text-teal-300"
                >
                  Rename
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteCohort(c)}
                  aria-label={`Delete cohort ${c}`}
                  className="shrink-0 cursor-pointer rounded-xl border border-rose-300/60 px-2.5 py-2 text-rose-600 hover:bg-rose-50 dark:border-rose-500/30 dark:text-rose-300 dark:hover:bg-rose-500/10"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Generated Credentials Banner */}
      {issuedCreds && (
        <div
          className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 ${
            portalDark
              ? 'border-teal-500/30 bg-teal-500/10 text-teal-200'
              : 'border-teal-200 bg-[#ECFAF8] text-[#262626]'
          }`}
        >
          <div className="space-y-1 font-mono text-xs">
            <div className="flex items-center gap-1.5 font-bold uppercase">
              <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Generated Intern Credentials ({issuedCreds.intern_code})</span>
            </div>
            <div>
              Username: <strong>@{issuedCreds.username}</strong> · Email:{' '}
              <strong>{issuedCreds.email}</strong> · Password:{' '}
              <strong>{issuedCreds.password}</strong>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(
                  `ID: ${issuedCreds.intern_code}\nUsername: ${issuedCreds.username}\nEmail: ${issuedCreds.email}\nPassword: ${issuedCreds.password}`,
                );
                onNotify('Credentials copied');
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#262626] px-3.5 py-1.5 font-mono text-[11px] font-semibold text-white"
            >
              <Copy className="h-3 w-3" aria-hidden="true" />
              <span>Copy</span>
            </button>
            <button
              type="button"
              onClick={() => setIssuedCreds(null)}
              aria-label="Dismiss credentials"
              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full hover:bg-black/10"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Applications Section */}
      <div className={`space-y-3 rounded-xl border p-4 sm:p-5 ${subSurface}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase">
            <GraduationCap className="h-4 w-4 text-teal-500" aria-hidden="true" />
            <span>Admission Applications ({applications.length})</span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(['All', 'Pending', 'Approved', 'Rejected'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setFilter(st)}
                className={`cursor-pointer rounded-full border px-3 py-1 font-mono text-[10.5px] font-semibold ${
                  filter === st
                    ? 'border-teal-500 bg-teal-500/15 text-teal-600 dark:text-teal-300'
                    : 'border-slate-200 text-slate-500 dark:border-white/10'
                }`}
              >
                {st}
              </button>
            ))}
            <button
              type="button"
              onClick={() => loadData(true)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-slate-200 px-3 py-1 font-mono text-[10.5px] font-semibold dark:border-white/10"
            >
              <RefreshCw className="h-3 w-3" aria-hidden="true" />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {filteredApps.length === 0 ? (
          <div className="py-8 text-center font-mono text-xs text-slate-400">
            No internship applications in this view. Public applicants can apply at #internship.
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {filteredApps.map((app) => {
              const isExpanded = expandedAppId === app.id;
              return (
                <div
                  key={app.id}
                  className={`flex flex-col justify-between rounded-xl border p-4 ${inputSurface}`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10.5px] font-bold text-teal-600 dark:text-teal-400">
                        {app.reference_code} · {app.cohort || 'Cohort 01'}
                      </span>
                      <span className="rounded-full bg-slate-200/70 px-2 py-0.5 font-mono text-[9.5px] font-semibold uppercase dark:bg-white/10">
                        {app.status}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center gap-2.5">
                      {app.photo_url ? (
                        <img
                          src={app.photo_url}
                          alt=""
                          className="h-10 w-10 shrink-0 rounded-full object-cover"
                        />
                      ) : null}
                      <div className="text-sm font-bold">{app.full_name}</div>
                    </div>
                    <div className="font-mono text-[11px] text-slate-400">
                      {app.email} · {app.phone}
                    </div>
                    <div className="mt-1 font-mono text-[11px] text-slate-500">
                      {app.preferred_wing} · {app.track}
                    </div>
                    {app.interest_keywords && (
                      <div className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-teal-500/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-teal-600 dark:text-teal-300">
                        Why joining: {app.interest_keywords}
                      </div>
                    )}
                    <p className="mt-2 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
                      {app.motivation}
                    </p>

                    <button
                      type="button"
                      onClick={() => setExpandedAppId(isExpanded ? null : app.id)}
                      className="mt-2 inline-flex cursor-pointer items-center gap-1 font-mono text-[10.5px] font-semibold text-teal-600 hover:underline dark:text-teal-400"
                    >
                      <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                      <span>{isExpanded ? 'Hide Verification & Family Details' : 'View Verification & Family Details'}</span>
                    </button>

                    {isExpanded && (
                      <div className="mt-2.5 space-y-1.5 rounded-lg border border-slate-200/70 p-2.5 font-mono text-[10.5px] dark:border-white/10">
                        <div>
                          <strong>DOB:</strong> {app.date_of_birth || '—'} · <strong>Blood:</strong>{' '}
                          {app.blood_group || '—'}
                        </div>
                        <div>
                          <strong>NID / Birth Cert:</strong> {app.nid_or_birth_cert || '—'}
                        </div>
                        {app.address && (
                          <div>
                            <strong>Address:</strong> {app.address}
                          </div>
                        )}
                        <div>
                          <strong>Father:</strong> {app.father_name || '—'} ({app.father_occupation || '—'}) ·{' '}
                          {app.father_phone || '—'}
                          {app.father_nid ? ` · NID: ${app.father_nid}` : ''}
                        </div>
                        <div>
                          <strong>Mother:</strong> {app.mother_name || '—'} ({app.mother_occupation || '—'}) ·{' '}
                          {app.mother_phone || '—'}
                          {app.mother_nid ? ` · NID: ${app.mother_nid}` : ''}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-200/70 pt-3 dark:border-white/10">
                    {app.attachment_url && (
                      <a
                        href={app.attachment_url}
                        download={app.attachment_name || `${app.reference_code}-attachment`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-slate-300 px-3 py-1.5 font-mono text-[10.5px] font-semibold dark:border-white/15"
                      >
                        <Download className="h-3 w-3" aria-hidden="true" />
                        <span>{app.attachment_name || 'CV / File'}</span>
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => handleApproveAndIssue(app)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#0a0a0a] px-3.5 py-1.5 font-mono text-[10.5px] font-semibold text-white hover:bg-teal-600 dark:bg-teal-500 dark:text-[#050505]"
                    >
                      <Check className="h-3 w-3" aria-hidden="true" />
                      <span>Approve &amp; Issue ID</span>
                    </button>
                    {app.status !== 'Rejected' && (
                      <button
                        type="button"
                        onClick={() => handleReject(app.id)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 font-mono text-[10.5px] font-semibold text-rose-500"
                      >
                        <span>Reject</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Active Interns / Team Accounts + Direct Creation */}
      <div className="grid gap-4 lg:grid-cols-12">
        <div className={`space-y-3 rounded-xl border p-4 sm:p-5 lg:col-span-7 ${subSurface}`}>
          <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase">
            <UserCheck className="h-4 w-4 text-emerald-500" aria-hidden="true" />
            <span>Active Interns &amp; Team ({interns.length})</span>
          </div>

          {interns.length === 0 ? (
            <div className="py-6 text-center font-mono text-xs text-slate-400">
              No active intern profiles yet. Approve an application or create one directly.
            </div>
          ) : (
            <div className="space-y-2">
              {interns.map((intern) => {
                const internRecs = recognitions.filter((r) => r.intern_id === intern.id);
                const isAwardOpen = awardTargetId === intern.id;
                return (
                  <div
                    key={intern.id}
                    className={`space-y-2.5 rounded-xl border p-3 ${inputSurface}`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-xs font-bold">
                          {intern.full_name}{' '}
                          <span className="font-mono text-[10.5px] font-normal text-teal-600 dark:text-teal-400">
                            (@{intern.username} · {intern.intern_code})
                          </span>
                        </div>
                        <div className="font-mono text-[10.5px] text-slate-400">
                          {intern.email} · {intern.wing} · {intern.track}
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setAwardTargetId(isAwardOpen ? null : intern.id)}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 font-mono text-[10px] font-semibold text-amber-600 dark:text-amber-300"
                        >
                          <Award className="h-3 w-3" aria-hidden="true" />
                          <span>Award / Note ({internRecs.length})</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setDocTargetId(docTargetId === intern.id ? null : intern.id)
                          }
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-teal-500/30 bg-teal-500/10 px-2.5 py-1 font-mono text-[10px] font-semibold text-teal-600 dark:text-teal-300"
                        >
                          <span>
                            Document ({documents.filter((d) => d.intern_id === intern.id).length})
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleResetInternPassword(intern)}
                          title="Reset Intern Password"
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-sky-500/30 bg-sky-500/10 px-2.5 py-1 font-mono text-[10px] font-semibold text-sky-600 dark:text-sky-300"
                        >
                          <KeyRound className="h-3 w-3" aria-hidden="true" />
                          <span>Reset Pass</span>
                        </button>
                        <select
                          aria-label={`Cohort for ${intern.full_name}`}
                          value={intern.cohort || 'Cohort 01'}
                          onChange={(e) => handleUpdateInternCohort(intern.id, e.target.value)}
                          className={`rounded-lg border px-2 py-1 font-mono text-[10px] ${inputSurface}`}
                        >
                          {Array.from(new Set([...config.cohorts, intern.cohort || 'Cohort 01'])).map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                        <select
                          aria-label={`Status for ${intern.full_name}`}
                          value={intern.status || 'Active'}
                          onChange={(e) => handleUpdateInternStatus(intern.id, e.target.value)}
                          className={`rounded-lg border px-2 py-1 font-mono text-[10px] font-semibold ${inputSurface}`}
                        >
                          <option value="Active">Active</option>
                          <option value="Alumni">Alumni</option>
                          <option value="Inactive">Inactive</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => handleDeleteIntern(intern)}
                          aria-label={`Delete ${intern.full_name}`}
                          className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-rose-500/25 bg-rose-500/10 text-rose-500 hover:bg-rose-500/20"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-end gap-2 border-t border-slate-200/70 pt-2 dark:border-white/10">
                      <label className="min-w-[180px] flex-1 text-[10px] font-semibold">
                        Tectomail — institution mail (Tecto ID login)
                        <input
                          type="email"
                          value={
                            loginEmailEdits[intern.id]?.tectomail_email ??
                            intern.tectomail_email ??
                            ''
                          }
                          onFocus={() => {
                            editingRef.current = true;
                          }}
                          onBlur={() => {
                            editingRef.current = false;
                          }}
                          onChange={(e) =>
                            setLoginEmailEdits((prev) => ({
                              ...prev,
                              [intern.id]: {
                                institution_email:
                                  prev[intern.id]?.institution_email ??
                                  intern.institution_email ??
                                  '',
                                tectomail_email: e.target.value,
                              },
                            }))
                          }
                          placeholder="name@tect0nic.com"
                          className={`mt-1 w-full rounded-lg border px-2.5 py-1.5 font-mono text-[11px] ${inputSurface}`}
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => handleSaveInternLoginEmails(intern)}
                        className="cursor-pointer rounded-lg border border-teal-600/40 px-3 py-1.5 font-mono text-[10px] font-semibold text-teal-700 dark:text-teal-300"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAllotTectomail(intern)}
                        className="cursor-pointer rounded-lg bg-[#0a0a0a] px-3 py-1.5 font-mono text-[10px] font-semibold text-white dark:bg-teal-500 dark:text-[#050505]"
                      >
                        Allot Tectomail & Sync
                      </button>
                    </div>

                    {internRecs.length > 0 && (
                      <div className="space-y-1 border-t border-slate-200/70 pt-2 dark:border-white/10">
                        {internRecs.map((rec) => (
                          <div
                            key={rec.id}
                            className="flex items-center justify-between gap-2 rounded-lg bg-amber-500/5 px-2.5 py-1.5 text-[11px]"
                          >
                            <div className="min-w-0">
                              <span className="font-mono text-[9.5px] font-bold text-amber-600 uppercase dark:text-amber-300">
                                [{rec.kind === 'note' ? 'LEADERSHIP NOTE' : 'COMPANY AWARD'}]
                              </span>{' '}
                              <strong>{rec.title}</strong> — <span className="opacity-75">{rec.issued_by}</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleDeleteRecognition(intern.id, rec.id)}
                              aria-label="Delete recognition"
                              className="cursor-pointer text-rose-500 hover:opacity-80"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    {documents.filter((d) => d.intern_id === intern.id).length > 0 && (
                      <div className="space-y-1 border-t border-slate-200/70 pt-2 dark:border-white/10">
                        {documents
                          .filter((d) => d.intern_id === intern.id)
                          .map((doc) => (
                            <div
                              key={doc.id}
                              className="flex items-center justify-between gap-2 rounded-lg bg-teal-500/5 px-2.5 py-1.5 text-[11px]"
                            >
                              <div className="min-w-0">
                                <span className="font-mono text-[9.5px] font-bold text-teal-600 uppercase dark:text-teal-300">
                                  [{doc.kind}]
                                </span>{' '}
                                <strong>{doc.title}</strong> —{' '}
                                <span className="opacity-75">{doc.issued_by}</span>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleDeleteDocument(intern.id, doc.id)}
                                aria-label="Delete document"
                                className="cursor-pointer text-rose-500 hover:opacity-80"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ))}
                      </div>
                    )}

                    {docTargetId === intern.id && (
                      <form
                        onSubmit={(e) => handleIssueDocument(e, intern.id)}
                        className="space-y-2 rounded-xl border border-teal-500/25 bg-teal-500/[0.04] p-3"
                      >
                        <div className="font-mono text-[10px] font-bold text-teal-600 uppercase dark:text-teal-300">
                          Issue Document / Certificate / Appointment
                        </div>
                        <div className="grid gap-2 sm:grid-cols-3">
                          <select
                            value={docForm.kind}
                            onChange={(e) => setDocForm({ ...docForm, kind: e.target.value })}
                            className={`rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
                          >
                            <option value="certificate">Certificate</option>
                            <option value="appointment">Appointment</option>
                            <option value="document">Document</option>
                          </select>
                          <input
                            required
                            placeholder="Title *"
                            value={docForm.title}
                            onChange={(e) => setDocForm({ ...docForm, title: e.target.value })}
                            className={`rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
                          />
                          <input
                            placeholder="Issued by"
                            value={docForm.issuedBy}
                            onChange={(e) =>
                              setDocForm({ ...docForm, issuedBy: e.target.value })
                            }
                            className={`rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
                          />
                        </div>
                        <textarea
                          rows={3}
                          placeholder="Document text (optional) — shown in the intern portal"
                          value={docForm.body}
                          onChange={(e) => setDocForm({ ...docForm, body: e.target.value })}
                          className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setDocTargetId(null)}
                            className="cursor-pointer rounded-lg px-3 py-1 font-mono text-[10.5px] opacity-70"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            className="cursor-pointer rounded-lg bg-[#0a0a0a] px-3.5 py-1 font-mono text-[10.5px] font-semibold text-white dark:bg-teal-500 dark:text-[#050505]"
                          >
                            Issue to Portal
                          </button>
                        </div>
                      </form>
                    )}

                    {isAwardOpen && (
                      <form
                        onSubmit={(e) => handleIssueRecognition(e, intern.id)}
                        className="space-y-2 rounded-xl border border-amber-500/25 bg-amber-500/[0.04] p-3"
                      >
                        <div className="font-mono text-[10px] font-bold text-amber-600 uppercase dark:text-amber-300">
                          Issue Official Company Recognition / Leadership Note (Mandatory Public)
                        </div>
                        <div className="grid gap-2 sm:grid-cols-3">
                          <select
                            value={awardForm.kind}
                            onChange={(e) =>
                              setAwardForm({
                                ...awardForm,
                                kind: e.target.value === 'note' ? 'note' : 'award',
                              })
                            }
                            className={`rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
                          >
                            <option value="award">Company Achievement / Award</option>
                            <option value="note">Special Note (CEO / COO / Admin)</option>
                          </select>
                          <input
                            required
                            placeholder="Title * (e.g. Top Performer)"
                            value={awardForm.title}
                            onChange={(e) => setAwardForm({ ...awardForm, title: e.target.value })}
                            className={`rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
                          />
                          <input
                            required
                            placeholder="Issued By (e.g. CEO · Tect0nic)"
                            value={awardForm.issued_by}
                            onChange={(e) => setAwardForm({ ...awardForm, issued_by: e.target.value })}
                            className={`rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
                          />
                        </div>
                        <textarea
                          required
                          rows={2}
                          placeholder="Write official commendation, award reason, or leadership note..."
                          value={awardForm.message}
                          onChange={(e) => setAwardForm({ ...awardForm, message: e.target.value })}
                          className={`w-full rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setAwardTargetId(null)}
                            className="cursor-pointer rounded-lg px-3 py-1 font-mono text-[10.5px] opacity-70"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            className="cursor-pointer rounded-lg bg-[#0a0a0a] px-3.5 py-1 font-mono text-[10.5px] font-semibold text-white dark:bg-amber-500 dark:text-[#050505]"
                          >
                            Issue to Profile
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <form
          onSubmit={handleCreateInternDirect}
          className={`space-y-3 rounded-xl border p-4 sm:p-5 lg:col-span-5 ${subSurface}`}
        >
          <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase">
            <Plus className="h-4 w-4 text-teal-500" aria-hidden="true" />
            <span>Add Intern / Team Member</span>
          </div>

          <input
            required
            placeholder="Full Name *"
            value={newIntern.full_name}
            onChange={(e) => setNewIntern({ ...newIntern, full_name: e.target.value })}
            className={`w-full rounded-xl border px-3 py-2 text-xs ${inputSurface}`}
          />
          <input
            required
            type="email"
            placeholder="Email *"
            value={newIntern.email}
            onChange={(e) => setNewIntern({ ...newIntern, email: e.target.value })}
            className={`w-full rounded-xl border px-3 py-2 text-xs ${inputSurface}`}
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              placeholder="Username (auto if blank)"
              value={newIntern.username}
              onChange={(e) => setNewIntern({ ...newIntern, username: e.target.value })}
              className={`w-full rounded-xl border px-3 py-2 text-xs ${inputSurface}`}
            />
            <select
              value={newIntern.cohort}
              onChange={(e) => setNewIntern({ ...newIntern, cohort: e.target.value })}
              className={`w-full rounded-xl border px-3 py-2 text-xs ${inputSurface}`}
            >
              {config.cohorts.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <select
            value={newIntern.wing}
            onChange={(e) => setNewIntern({ ...newIntern, wing: e.target.value })}
            className={`w-full rounded-xl border px-3 py-2 text-xs ${inputSurface}`}
          >
            {['Tect0nic', ...wingNames].map((w) => (
              <option key={w} value={w}>
                {w === 'Tect0nic' ? 'Tect0nic (Mother Company)' : w}
              </option>
            ))}
          </select>
          <input
            type="password"
            placeholder="Password (auto-generated if blank)"
            value={newIntern.password}
            onChange={(e) => setNewIntern({ ...newIntern, password: e.target.value })}
            className={`w-full rounded-xl border px-3 py-2 text-xs ${inputSurface}`}
          />
          <button
            type="submit"
            className="inline-flex min-h-[40px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#0a0a0a] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1c1c1c] dark:bg-teal-500 dark:text-[#050505]"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Create &amp; Generate Credentials</span>
          </button>
        </form>
      </div>

      {/* Dynamic Per-Wing Engineering Tracks Configurator */}
      <div className={`space-y-3 rounded-xl border p-4 sm:p-5 ${subSurface}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="font-mono text-xs font-bold uppercase">
            Engineering Tracks per Wing (DB-Driven)
          </div>
          <div className="flex flex-wrap gap-1.5">
            {['Tect0nic', ...wingNames].map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => {
                  setSelectedTrackWing(w);
                  tracksDirtyRef.current = false;
                  setTracksDraft((tracksByWing[w] || []).join('\n'));
                }}
                className={`cursor-pointer rounded-full border px-3 py-1 font-mono text-[10.5px] font-semibold ${
                  selectedTrackWing === w
                    ? 'border-teal-500 bg-teal-500/15 text-teal-600 dark:text-teal-300'
                    : 'border-slate-200 dark:border-white/10'
                }`}
              >
                {w}
              </button>
            ))}
          </div>
        </div>

        <label className="block text-xs font-semibold">
          Tracks for <span className="text-teal-600 dark:text-teal-400">{selectedTrackWing}</span>{' '}
          (one per line)
          <textarea
            rows={4}
            value={tracksDraft}
            onChange={(e) => {
              tracksDirtyRef.current = true;
              setTracksDraft(e.target.value);
            }}
            placeholder="Frontend Engineering&#10;Backend & APIs&#10;AI Systems"
            className={`mt-1.5 w-full rounded-xl border px-3 py-2 font-mono text-xs ${inputSurface}`}
          />
        </label>

        <button
          type="button"
          onClick={handleSaveTracks}
          className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl bg-[#0a0a0a] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#1c1c1c] dark:bg-teal-500 dark:text-[#050505]"
        >
          <Save className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Save {selectedTrackWing} Tracks</span>
        </button>
      </div>
    </div>
  );
}
