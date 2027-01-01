import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  BadgeCheck,
  Check,
  CloudUpload,
  ExternalLink,
  IdCard,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  TriangleAlert,
  X,
} from 'lucide-react';
import { uploadImageFile } from '../utils/imageUpload';
import {
  ID_CARD_PREFIXES,
  ID_CARD_PREFIX_LABELS,
  nextIdCardCode,
  verifyUrlForCode,
  type IdCardMember,
  type IdCardPrefix,
  type IdCardStatus,
} from '../utils/idCards';

interface AdminIdCardsTabProps {
  cardSurface: string;
  subSurface: string;
  inputSurface: string;
  onNotify: (msg: string) => void;
}

interface SyncInfo {
  mode?: 'committed' | 'dry-run' | 'error';
  message?: string;
  commitUrl?: string | null;
  files?: { path: string; bytes: number }[];
  membersJsonPreview?: string;
  tokenConfigured?: boolean;
  lastSyncAt?: string | null;
  lastStatus?: string | null;
  lastMessage?: string | null;
  lastCommitUrl?: string | null;
}

const STATUS_STYLES: Record<IdCardStatus, string> = {
  active: 'bg-emerald-500/15 text-emerald-600',
  suspended: 'bg-amber-500/15 text-amber-600',
  expired: 'bg-rose-500/15 text-rose-600',
};

export function AdminIdCardsTab({
  cardSurface,
  subSurface,
  inputSurface,
  onNotify,
}: AdminIdCardsTabProps) {
  const [members, setMembers] = useState<IdCardMember[]>([]);
  const [sync, setSync] = useState<SyncInfo>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedTick, setSavedTick] = useState(false);
  const [editingCode, setEditingCode] = useState<string | null>(null);
  const [showJson, setShowJson] = useState(false);

  const [prefix, setPrefix] = useState<IdCardPrefix>('TC');
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [secondaryTitle, setSecondaryTitle] = useState('');
  const [department, setDepartment] = useState('');
  const [bloodGroup, setBloodGroup] = useState('');
  const [status, setStatus] = useState<IdCardStatus>('active');
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');

  const nextCode = useMemo(
    () => nextIdCardCode(prefix, members.map((m) => m.code)),
    [prefix, members],
  );

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/id-cards', { credentials: 'include' });
      const data = (await res.json()) as {
        ok?: boolean;
        members?: IdCardMember[];
        sync?: SyncInfo;
        error?: string;
      };
      if (!res.ok || !data.ok) throw new Error(data.error || 'Failed to load ID cards.');
      setMembers(data.members || []);
      setSync(data.sync || {});
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to load ID cards.');
    } finally {
      setLoading(false);
    }
  }, [onNotify]);

  useEffect(() => {
    void load();
  }, [load]);

  const resetForm = () => {
    setEditingCode(null);
    setName('');
    setRole('');
    setSecondaryTitle('');
    setDepartment('');
    setBloodGroup('');
    setStatus('active');
    setPortfolioUrl('');
    setPhotoUrl('');
  };

  const startEdit = (m: IdCardMember) => {
    setEditingCode(m.code);
    setPrefix(m.prefix);
    setName(m.name);
    setRole(m.role);
    setSecondaryTitle(m.secondaryTitle || '');
    setDepartment(m.department || '');
    setBloodGroup(m.bloodGroup || '');
    setStatus(m.status);
    setPortfolioUrl(m.portfolioUrl || '');
    setPhotoUrl(m.photoUrl && !m.photoUrl.startsWith('data:') ? m.photoUrl : '');
  };

  const applyResult = (data: { members?: IdCardMember[]; sync?: SyncInfo }, okMsg: string) => {
    if (data.members) setMembers(data.members);
    if (data.sync) {
      setSync((prev) => ({
        ...prev,
        ...data.sync,
        lastSyncAt: new Date().toISOString(),
        lastStatus: data.sync?.mode || prev.lastStatus,
        lastMessage: data.sync?.message || prev.lastMessage,
        lastCommitUrl: data.sync?.commitUrl ?? prev.lastCommitUrl,
      }));
    }
    setSavedTick(true);
    window.setTimeout(() => setSavedTick(false), 2200);
    onNotify(okMsg);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      onNotify('Name is required.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        prefix,
        name: name.trim(),
        role: role.trim(),
        secondaryTitle: secondaryTitle.trim() || null,
        department: department.trim() || null,
        bloodGroup: bloodGroup.trim() || null,
        status,
        portfolioUrl: portfolioUrl.trim() || null,
        photoUrl: photoUrl.trim() || null,
      };
      const res = await fetch(
        editingCode ? `/api/admin/id-cards/${editingCode}` : '/api/admin/id-cards',
        {
          method: editingCode ? 'PUT' : 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        },
      );
      const data = (await res.json()) as {
        ok?: boolean;
        code?: string;
        members?: IdCardMember[];
        sync?: SyncInfo;
        error?: string;
      };
      if (!res.ok || !data.ok) throw new Error(data.error || 'Save failed.');
      applyResult(
        data,
        editingCode
          ? `${data.code} updated.`
          : `Code ${data.code} assigned to ${payload.name}.`,
      );
      resetForm();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (m: IdCardMember) => {
    if (!window.confirm(`Remove ID card ${m.code} (${m.name})? The printed code will stop verifying.`)) {
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/id-cards/${m.code}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      const data = (await res.json()) as {
        ok?: boolean;
        members?: IdCardMember[];
        sync?: SyncInfo;
        error?: string;
      };
      if (!res.ok || !data.ok) throw new Error(data.error || 'Delete failed.');
      applyResult(data, `${m.code} removed.`);
      if (editingCode === m.code) resetForm();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Delete failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleSyncNow = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/admin/id-cards/sync', {
        method: 'POST',
        credentials: 'include',
      });
      const data = (await res.json()) as { ok?: boolean; sync?: SyncInfo; error?: string };
      if (!data.sync) throw new Error(data.error || 'Sync failed.');
      applyResult(data, data.sync.message || 'Sync finished.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Sync failed.');
    } finally {
      setSaving(false);
    }
  };

  const inputCls = `mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none focus:border-teal-500 ${inputSurface}`;
  const labelCls = 'block text-xs font-medium opacity-80';
  const dryRun = sync.mode === 'dry-run' || sync.tokenConfigured === false;

  return (
    <div className="space-y-5">
      {/* Sync status */}
      <div className={`rounded-2xl border p-4 ${cardSurface}`}>
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-600/15 text-teal-600">
            <CloudUpload className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1 basis-full sm:basis-auto">
            <div className="text-sm font-semibold">Verified Profile sync → GitHub</div>
            <div className="text-xs opacity-70">
              {dryRun
                ? 'Token not set — dry run. Saves update the database and preview the exact commit, but nothing is pushed yet.'
                : 'Every save commits data/members.json + PDF417 + verify page to the hub repo in one commit.'}
            </div>
            {(sync.lastSyncAt || sync.lastMessage) && (
              <div className="mt-1 text-[11px] opacity-60">
                Last sync: {sync.lastStatus || '—'}
                {sync.lastSyncAt
                  ? ` · ${new Date(sync.lastSyncAt).toLocaleString()}`
                  : ''}
                {sync.lastMessage ? ` · ${sync.lastMessage}` : ''}
              </div>
            )}
            {sync.lastCommitUrl && (
              <a
                href={sync.lastCommitUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-teal-600 hover:underline"
              >
                View commit <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
          {dryRun && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3 py-1 text-[11px] font-bold text-amber-600">
              <TriangleAlert className="h-3.5 w-3.5" /> DRY RUN
            </span>
          )}
          <button
            type="button"
            onClick={() => void handleSyncNow()}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-full bg-teal-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-teal-500 disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : savedTick ? (
              <Check className="h-3.5 w-3.5" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" />
            )}
            Sync now
          </button>
        </div>

        {sync.files && sync.files.length > 0 && (
          <div className={`mt-3 rounded-xl border p-3 ${subSurface}`}>
            <div className="text-[11px] font-semibold uppercase tracking-wide opacity-70">
              {sync.mode === 'committed' ? 'Committed files' : 'Would commit'}
            </div>
            <ul className="mt-1.5 space-y-0.5 font-mono text-[11px] opacity-80">
              {sync.files.map((f) => (
                <li key={f.path} className="flex justify-between gap-3">
                  <span className="truncate">{f.path}</span>
                  <span className="shrink-0 tabular-nums">{f.bytes} B</span>
                </li>
              ))}
            </ul>
            {sync.membersJsonPreview && (
              <>
                <button
                  type="button"
                  onClick={() => setShowJson((v) => !v)}
                  className="mt-2 text-[11px] font-semibold text-teal-600 hover:underline"
                >
                  {showJson ? 'Hide members.json preview' : 'Show members.json preview'}
                </button>
                {showJson && (
                  <pre className="mt-2 max-h-72 overflow-auto rounded-lg bg-black/85 p-3 font-mono text-[11px] leading-relaxed text-emerald-100">
                    {sync.membersJsonPreview}
                  </pre>
                )}
              </>
            )}
          </div>
        )}
      </div>

      <div className="grid gap-5 xl:grid-cols-[1fr_420px]">
        {/* Member list */}
        <div className={`rounded-2xl border p-4 ${cardSurface}`}>
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold">
            <IdCard className="h-4 w-4 text-teal-600" /> ID card members
            <span className="rounded-full bg-teal-600/15 px-2 py-0.5 text-[11px] font-bold text-teal-600">
              {members.length}
            </span>
          </div>
          {loading ? (
            <div className="flex items-center gap-2 py-8 text-sm opacity-70">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading…
            </div>
          ) : (
            <ul className="space-y-2">
              {members.map((m) => (
                <li
                  key={m.code}
                  className={`flex flex-wrap items-center gap-3 rounded-xl border p-3 max-sm:[&>div]:basis-[calc(100%-3.75rem)] ${subSurface}`}
                >
                  {m.photoUrl && !m.photoUrl.startsWith('assets/') ? (
                    <img
                      src={m.photoUrl}
                      alt=""
                      className="h-11 w-11 rounded-full border border-[var(--tc-border)] object-cover"
                    />
                  ) : (
                    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-teal-600/15 text-sm font-bold text-teal-700">
                      {m.name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase()}
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-sm font-semibold">{m.name}</span>
                      <span className="rounded-md bg-[#0F172A] px-2 py-0.5 font-mono text-[11px] font-bold tracking-wide text-white">
                        {m.code}
                      </span>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${STATUS_STYLES[m.status]}`}>
                        {m.status}
                      </span>
                    </div>
                    <div className="truncate text-xs opacity-70">
                      {m.role}
                      {m.department ? ` · ${m.department}` : ''}
                      {m.bloodGroup ? ` · ${m.bloodGroup}` : ''}
                    </div>
                    <a
                      href={verifyUrlForCode(m.code)}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[11px] font-medium text-teal-600 hover:underline"
                    >
                      {verifyUrlForCode(m.code).replace('https://', '')}
                    </a>
                  </div>
                  <button
                    type="button"
                    onClick={() => startEdit(m)}
                    className="inline-flex items-center gap-1 rounded-full border border-[var(--tc-border)] px-3 py-1.5 text-[11px] font-semibold hover:border-teal-500"
                  >
                    <Pencil className="h-3.5 w-3.5" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(m)}
                    disabled={saving}
                    className="inline-flex items-center gap-1 rounded-full border border-rose-500/40 px-3 py-1.5 text-[11px] font-semibold text-rose-600 hover:bg-rose-500/10 disabled:opacity-60"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Add / edit form */}
        <form onSubmit={handleSubmit} className={`h-fit rounded-2xl border p-4 ${cardSurface}`}>
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <BadgeCheck className="h-4 w-4 text-teal-600" />
              {editingCode ? `Edit ${editingCode}` : 'Assign new ID card'}
            </div>
            {editingCode && (
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex items-center gap-1 text-[11px] font-semibold opacity-70 hover:opacity-100"
              >
                <X className="h-3.5 w-3.5" /> Cancel
              </button>
            )}
          </div>

          <div className="space-y-3">
            <div>
              <label className={labelCls}>Role prefix (code is auto-assigned)</label>
              <div className="mt-1.5 flex items-center gap-2">
                <select
                  value={prefix}
                  disabled={Boolean(editingCode)}
                  onChange={(e) => setPrefix(e.target.value as IdCardPrefix)}
                  className={`flex-1 rounded-xl border px-3 py-2.5 text-sm outline-none focus:border-teal-500 disabled:opacity-60 ${inputSurface}`}
                >
                  {ID_CARD_PREFIXES.map((p) => (
                    <option key={p} value={p}>
                      {p} — {ID_CARD_PREFIX_LABELS[p]}
                    </option>
                  ))}
                </select>
                <span className="rounded-lg bg-[#0F172A] px-3 py-2 font-mono text-sm font-bold tracking-wide text-white">
                  {editingCode || nextCode}
                </span>
              </div>
            </div>

            <div>
              <label className={labelCls}>Full name</label>
              <input value={name} onChange={(e) => setName(e.target.value)} required
                placeholder="e.g. Md. Tahmidul Alam Ahad" className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Role / title</label>
              <input value={role} onChange={(e) => setRole(e.target.value)}
                placeholder="e.g. Co-Founder & CMO, Tectonic" className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Secondary title (optional)</label>
              <input value={secondaryTitle} onChange={(e) => setSecondaryTitle(e.target.value)}
                placeholder="e.g. Backend Developer" className={inputCls} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>Department</label>
                <input value={department} onChange={(e) => setDepartment(e.target.value)}
                  placeholder="Executive" className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Blood group</label>
                <input value={bloodGroup} onChange={(e) => setBloodGroup(e.target.value)}
                  placeholder="AB+" className={inputCls} />
              </div>
            </div>
            <div>
              <label className={labelCls}>Status</label>
              <select value={status} onChange={(e) => setStatus(e.target.value as IdCardStatus)}
                className={inputCls}>
                <option value="active">Active</option>
                <option value="suspended">Suspended</option>
                <option value="expired">Expired</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Portfolio URL (optional)</label>
              <input type="url" value={portfolioUrl}
                onChange={(e) => setPortfolioUrl(e.target.value)}
                placeholder="https://…" className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Photo URL (optional)</label>
              <input type="url" value={photoUrl.startsWith('data:') ? '' : photoUrl}
                onChange={(e) => setPhotoUrl(e.target.value)}
                placeholder="https://… or upload below" className={inputCls} />
              <div className="mt-2 flex items-center gap-3">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--tc-border)] px-3 py-1 text-[11px] font-semibold hover:border-teal-500">
                  Upload photo
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (!file) return;
                      try {
                        setPhotoUrl(await uploadImageFile(file, 800));
                        onNotify('Photo ready.');
                      } catch {
                        onNotify('Photo upload failed.');
                      }
                    }}
                  />
                </label>
                {photoUrl && !photoUrl.startsWith('assets/') && (
                  <img src={photoUrl} alt="Photo preview"
                    className="h-10 w-10 rounded-full border border-[var(--tc-border)] object-cover" />
                )}
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-teal-500 disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : savedTick ? (
                <Check className="h-4 w-4" />
              ) : editingCode ? (
                <Pencil className="h-4 w-4" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              {saving
                ? 'Saving & syncing…'
                : editingCode
                  ? `Save ${editingCode} & sync`
                  : `Assign ${nextCode} & sync`}
            </button>
            <p className="text-[11px] leading-relaxed opacity-60">
              Save updates the database, then syncs members.json + PDF417 + verify page
              to GitHub{dryRun ? ' (dry run until the token is set)' : ''}. The printed
              PDF417 link never changes; only the JSON data does.
            </p>
          </div>
        </form>
      </div>
    </div>
  );
}
