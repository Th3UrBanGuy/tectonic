import { Router } from 'express';
import bwipjs from 'bwip-js';
import { pool } from './db.js';
import { requireAdminAuth } from './auth.js';
import { sanitizePlainText } from './security.js';
import {
  buildHubMembersFile,
  buildVerifyRedirectHtml,
  isIdCardPrefix,
  nextIdCardCode,
  verifyUrlForCode,
  type IdCardMember,
  type IdCardStatus,
} from '../src/utils/idCards.js';

/**
 * ID Cards admin + verified-profile sync.
 *
 * Source of truth: public.id_card_members in the site DB.
 * On every save, the hub repo (tect0nicofficial/tect0nicofficial.github.io)
 * is updated in ONE GitHub commit: data/members.json + per-member PDF417
 * PNG + verify/<ID>/index.html redirect (+ photo file when uploaded as a
 * data URL). Token comes only from server env GITHUB_VERIFY_TOKEN
 * (fine-grained PAT, single repo, contents write). Without a token the
 * sync is a dry run: it reports exactly what would be committed and never
 * claims success.
 */

const GITHUB_REPO = 'tect0nicofficial/tect0nicofficial.github.io';
const GITHUB_BRANCH = 'main';

export const idCardRouter = Router();

const SEED_MEMBERS: IdCardMember[] = [
  {
    code: 'CEO001', prefix: 'CEO', name: 'Kazi Ahammad Ullah',
    role: 'Co-Founder & CEO, Tectonic', secondaryTitle: null,
    department: 'Executive', bloodGroup: null, status: 'active',
    portfolioUrl: null, photoUrl: 'assets/photos/ceo001.webp',
    issuedDate: null, validUntil: null,
  },
  {
    code: 'CMO001', prefix: 'CMO', name: 'Md. Tahmidul Alam Ahad',
    role: 'Co-Founder & CMO, Tectonic',
    secondaryTitle: 'Backend Developer · CEO, আরোহণ',
    department: 'Executive', bloodGroup: 'AB+', status: 'active',
    portfolioUrl: null, photoUrl: 'assets/photos/cmo001.webp',
    issuedDate: null, validUntil: null,
  },
  {
    code: 'CTO001', prefix: 'CTO', name: 'Tajwar Saiyeed Abid',
    role: 'Co-Founder & CTO, Tectonic', secondaryTitle: null,
    department: 'Executive', bloodGroup: null, status: 'active',
    portfolioUrl: null, photoUrl: 'assets/photos/cto001.webp',
    issuedDate: null, validUntil: null,
  },
  {
    code: 'COO001', prefix: 'COO', name: 'Alahi Majnur Osama',
    role: 'Co-Founder & COO, Tectonic', secondaryTitle: null,
    department: 'Executive', bloodGroup: null, status: 'active',
    portfolioUrl: null, photoUrl: 'assets/photos/coo001.webp',
    issuedDate: null, validUntil: null,
  },
  {
    code: 'CM001', prefix: 'CM', name: 'Sample Manager',
    role: 'Manager, Tectonic', secondaryTitle: null,
    department: null, bloodGroup: null, status: 'active',
    portfolioUrl: null, photoUrl: null,
    issuedDate: null, validUntil: null,
  },
];

export async function ensureIdCardTables(): Promise<void> {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS public.id_card_members (
      code TEXT PRIMARY KEY,
      prefix TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT '',
      secondary_title TEXT,
      department TEXT,
      blood_group TEXT,
      status TEXT NOT NULL DEFAULT 'active',
      portfolio_url TEXT,
      photo_url TEXT,
      issued_date DATE,
      valid_until DATE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
    CREATE TABLE IF NOT EXISTS public.id_card_sync_state (
      id INT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
      last_sync_at TIMESTAMPTZ,
      last_status TEXT,
      last_message TEXT,
      last_commit_url TEXT
    );
    INSERT INTO public.id_card_sync_state (id) VALUES (1)
      ON CONFLICT (id) DO NOTHING;
  `);
  const count = await pool.query('SELECT COUNT(*)::int AS n FROM public.id_card_members');
  if (count.rows[0]?.n === 0) {
    for (const m of SEED_MEMBERS) {
      await pool.query(
        `INSERT INTO public.id_card_members
           (code, prefix, name, role, secondary_title, department, blood_group,
            status, portfolio_url, photo_url, issued_date, valid_until)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
         ON CONFLICT (code) DO NOTHING`,
        [m.code, m.prefix, m.name, m.role, m.secondaryTitle, m.department,
         m.bloodGroup, m.status, m.portfolioUrl, m.photoUrl, m.issuedDate, m.validUntil],
      );
    }
  }
}

function rowToMember(r: Record<string, unknown>): IdCardMember {
  const date = (v: unknown): string | null =>
    v instanceof Date ? v.toISOString().slice(0, 10) : typeof v === 'string' ? v.slice(0, 10) : null;
  return {
    code: String(r.code),
    prefix: r.prefix as IdCardMember['prefix'],
    name: String(r.name),
    role: String(r.role || ''),
    secondaryTitle: (r.secondary_title as string) || null,
    department: (r.department as string) || null,
    bloodGroup: (r.blood_group as string) || null,
    status: (['active', 'suspended', 'expired'].includes(String(r.status))
      ? r.status
      : 'active') as IdCardStatus,
    portfolioUrl: (r.portfolio_url as string) || null,
    photoUrl: (r.photo_url as string) || null,
    issuedDate: date(r.issued_date),
    validUntil: date(r.valid_until),
  };
}

async function listMembers(): Promise<IdCardMember[]> {
  const res = await pool.query(
    'SELECT * FROM public.id_card_members ORDER BY prefix, code',
  );
  return res.rows.map((r) => rowToMember(r as Record<string, unknown>));
}

interface SyncState {
  tokenConfigured: boolean;
  lastSyncAt: string | null;
  lastStatus: string | null;
  lastMessage: string | null;
  lastCommitUrl: string | null;
}

async function readSyncState(): Promise<SyncState> {
  const res = await pool.query('SELECT * FROM public.id_card_sync_state WHERE id = 1');
  const r = res.rows[0] as Record<string, unknown> | undefined;
  return {
    tokenConfigured: Boolean(process.env.GITHUB_VERIFY_TOKEN?.trim()),
    lastSyncAt: r?.last_sync_at instanceof Date ? r.last_sync_at.toISOString() : null,
    lastStatus: (r?.last_status as string) || null,
    lastMessage: (r?.last_message as string) || null,
    lastCommitUrl: (r?.last_commit_url as string) || null,
  };
}

async function recordSync(
  status: string,
  message: string,
  commitUrl: string | null,
): Promise<void> {
  await pool.query(
    `UPDATE public.id_card_sync_state
     SET last_sync_at = now(), last_status = $1, last_message = $2,
         last_commit_url = $3
     WHERE id = 1`,
    [status, message.slice(0, 500), commitUrl],
  );
}

interface SyncFile {
  path: string;
  /** Text content (utf8) or binary buffer. */
  content: string | Buffer;
}

const DATA_URL_RE = /^data:(image\/(webp|jpeg|png));base64,([A-Za-z0-9+/=]+)$/;

function photoRepoPath(member: IdCardMember): string | null {
  if (!member.photoUrl) return null;
  if (member.photoUrl.startsWith('assets/')) return member.photoUrl;
  if (member.photoUrl.startsWith('data:')) {
    const ext = member.photoUrl.startsWith('data:image/png')
      ? 'png'
      : member.photoUrl.startsWith('data:image/jpeg')
        ? 'jpg'
        : 'webp';
    return `assets/photos/${member.code.toLowerCase()}.${ext}`;
  }
  return member.photoUrl; // absolute hosted URL, used as-is by the hub page
}

async function buildSyncFiles(members: IdCardMember[]): Promise<SyncFile[]> {
  const files: SyncFile[] = [];
  const hubFile = buildHubMembersFile(members, photoRepoPath);
  files.push({
    path: 'data/members.json',
    content: `${JSON.stringify(hubFile, null, 2)}\n`,
  });
  for (const m of members) {
    const png = await bwipjs.toBuffer({
      bcid: 'pdf417',
      text: verifyUrlForCode(m.code),
      scale: 4,
      paddingwidth: 12,
      paddingheight: 12,
    });
    files.push({ path: `assets/pdf417/${m.code.toLowerCase()}.png`, content: png });
    files.push({
      path: `verify/${m.code}/index.html`,
      content: buildVerifyRedirectHtml(m.code),
    });
    if (m.photoUrl?.startsWith('data:')) {
      const match = DATA_URL_RE.exec(m.photoUrl);
      const path = photoRepoPath(m);
      if (match && path) {
        files.push({ path, content: Buffer.from(match[3], 'base64') });
      }
    }
  }
  return files;
}

export interface SyncResult {
  mode: 'committed' | 'dry-run' | 'error';
  message: string;
  commitUrl: string | null;
  files: { path: string; bytes: number }[];
  membersJsonPreview: string;
}

async function githubApi(
  token: string,
  method: string,
  path: string,
  body?: unknown,
): Promise<Record<string, unknown>> {
  const res = await fetch(`https://api.github.com/repos/${GITHUB_REPO}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'Content-Type': 'application/json',
      'User-Agent': 'tectonic-id-card-sync',
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    const detail = typeof data.message === 'string' ? data.message : res.statusText;
    throw new Error(`GitHub API ${res.status}: ${detail}`);
  }
  return data;
}

async function commitFilesToGithub(
  token: string,
  files: SyncFile[],
  message: string,
): Promise<string> {
  // One retry on a moved ref (conflict): refetch head and rebuild tree.
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const ref = await githubApi(token, 'GET', `/git/ref/heads/${GITHUB_BRANCH}`);
    const headSha = (ref.object as Record<string, unknown>).sha as string;
    const headCommit = await githubApi(token, 'GET', `/git/commits/${headSha}`);
    const baseTreeSha = (headCommit.tree as Record<string, unknown>).sha as string;

    const tree: Record<string, unknown>[] = [];
    for (const file of files) {
      if (typeof file.content === 'string') {
        tree.push({ path: file.path, mode: '100644', type: 'blob', content: file.content });
      } else {
        const blob = await githubApi(token, 'POST', '/git/blobs', {
          content: file.content.toString('base64'),
          encoding: 'base64',
        });
        tree.push({ path: file.path, mode: '100644', type: 'blob', sha: blob.sha });
      }
    }
    const newTree = await githubApi(token, 'POST', '/git/trees', {
      base_tree: baseTreeSha,
      tree,
    });
    const commit = await githubApi(token, 'POST', '/git/commits', {
      message,
      tree: newTree.sha,
      parents: [headSha],
    });
    try {
      await githubApi(token, 'PATCH', `/git/refs/heads/${GITHUB_BRANCH}`, {
        sha: commit.sha,
        force: false,
      });
      return typeof commit.html_url === 'string'
        ? commit.html_url
        : `https://github.com/${GITHUB_REPO}/commit/${commit.sha as string}`;
    } catch (err) {
      if (attempt === 0 && err instanceof Error && /422/.test(err.message)) continue;
      throw err;
    }
  }
  throw new Error('GitHub ref update kept conflicting; try sync again.');
}

async function runSync(reason: string): Promise<SyncResult> {
  const members = await listMembers();
  const files = await buildSyncFiles(members);
  const fileList = files.map((f) => ({
    path: f.path,
    bytes: typeof f.content === 'string' ? Buffer.byteLength(f.content) : f.content.length,
  }));
  const membersJsonPreview = String(files[0].content);
  const token = process.env.GITHUB_VERIFY_TOKEN?.trim();

  if (!token) {
    const message =
      'Token not set — dry run. Nothing was pushed to GitHub. ' +
      'Set GITHUB_VERIFY_TOKEN in the server environment to enable live sync.';
    await recordSync('dry-run', message, null);
    return { mode: 'dry-run', message, commitUrl: null, files: fileList, membersJsonPreview };
  }

  try {
    const commitUrl = await commitFilesToGithub(
      token,
      files,
      `ID cards sync: ${reason} (${members.length} members)`,
    );
    const message = `Synced ${members.length} member(s) to GitHub in one commit. Pages rebuild takes about a minute.`;
    await recordSync('committed', message, commitUrl);
    return { mode: 'committed', message, commitUrl, files: fileList, membersJsonPreview };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'GitHub sync failed.';
    await recordSync('error', message, null);
    return { mode: 'error', message, commitUrl: null, files: fileList, membersJsonPreview };
  }
}

function parseMemberBody(body: Record<string, unknown>): Omit<IdCardMember, 'code' | 'prefix'> {
  const text = (v: unknown, max: number): string | null =>
    sanitizePlainText(v, max) || null;
  const url = (v: unknown): string | null => {
    if (typeof v !== 'string') return null;
    const t = v.trim();
    if (!t) return null;
    if (t.startsWith('https://') || t.startsWith('http://') || t.startsWith('assets/')) {
      return t.slice(0, 2000);
    }
    if (DATA_URL_RE.test(t) && t.length <= 2_100_000) return t;
    return null;
  };
  const date = (v: unknown): string | null =>
    typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null;
  return {
    name: sanitizePlainText(body.name, 120),
    role: sanitizePlainText(body.role, 160),
    secondaryTitle: text(body.secondaryTitle, 160),
    department: text(body.department, 80),
    bloodGroup: text(body.bloodGroup, 8),
    status: (['active', 'suspended', 'expired'].includes(String(body.status))
      ? body.status
      : 'active') as IdCardStatus,
    portfolioUrl: url(body.portfolioUrl),
    photoUrl: url(body.photoUrl),
    issuedDate: date(body.issuedDate),
    validUntil: date(body.validUntil),
  };
}

idCardRouter.get('/admin/id-cards', requireAdminAuth, async (_req, res, next) => {
  try {
    await ensureIdCardTables();
    const [members, sync] = await Promise.all([listMembers(), readSyncState()]);
    res.json({ ok: true, members, sync });
  } catch (err) {
    next(err);
  }
});

idCardRouter.post('/admin/id-cards', requireAdminAuth, async (req, res, next) => {
  try {
    await ensureIdCardTables();
    const body = (req.body || {}) as Record<string, unknown>;
    if (!isIdCardPrefix(body.prefix)) {
      res.status(400).json({ ok: false, error: 'Choose a valid role prefix.' });
      return;
    }
    const fields = parseMemberBody(body);
    if (!fields.name) {
      res.status(400).json({ ok: false, error: 'Name is required.' });
      return;
    }
    // Assign next number; unique PK guards races, retry a few times.
    let code = '';
    for (let attempt = 0; attempt < 5 && !code; attempt += 1) {
      const existing = await pool.query(
        'SELECT code FROM public.id_card_members WHERE prefix = $1',
        [body.prefix],
      );
      const candidate = nextIdCardCode(
        body.prefix,
        existing.rows.map((r) => String((r as Record<string, unknown>).code)),
      );
      const inserted = await pool.query(
        `INSERT INTO public.id_card_members
           (code, prefix, name, role, secondary_title, department, blood_group,
            status, portfolio_url, photo_url, issued_date, valid_until)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
         ON CONFLICT (code) DO NOTHING RETURNING code`,
        [candidate, body.prefix, fields.name, fields.role, fields.secondaryTitle,
         fields.department, fields.bloodGroup, fields.status, fields.portfolioUrl,
         fields.photoUrl, fields.issuedDate, fields.validUntil],
      );
      if (inserted.rows.length > 0) code = candidate;
    }
    if (!code) {
      res.status(409).json({ ok: false, error: 'Could not assign a free code; try again.' });
      return;
    }
    const sync = await runSync(`assign ${code}`);
    res.status(201).json({ ok: true, code, members: await listMembers(), sync });
  } catch (err) {
    next(err);
  }
});

idCardRouter.put('/admin/id-cards/:code', requireAdminAuth, async (req, res, next) => {
  try {
    await ensureIdCardTables();
    const code = String(req.params.code || '').toUpperCase();
    const fields = parseMemberBody((req.body || {}) as Record<string, unknown>);
    if (!fields.name) {
      res.status(400).json({ ok: false, error: 'Name is required.' });
      return;
    }
    const updated = await pool.query(
      `UPDATE public.id_card_members
       SET name=$2, role=$3, secondary_title=$4, department=$5, blood_group=$6,
           status=$7, portfolio_url=$8, photo_url=$9, issued_date=$10,
           valid_until=$11, updated_at=now()
       WHERE code=$1 RETURNING code`,
      [code, fields.name, fields.role, fields.secondaryTitle, fields.department,
       fields.bloodGroup, fields.status, fields.portfolioUrl, fields.photoUrl,
       fields.issuedDate, fields.validUntil],
    );
    if (updated.rows.length === 0) {
      res.status(404).json({ ok: false, error: `No ID card ${code}.` });
      return;
    }
    const sync = await runSync(`update ${code}`);
    res.json({ ok: true, code, members: await listMembers(), sync });
  } catch (err) {
    next(err);
  }
});

idCardRouter.delete('/admin/id-cards/:code', requireAdminAuth, async (req, res, next) => {
  try {
    await ensureIdCardTables();
    const code = String(req.params.code || '').toUpperCase();
    const deleted = await pool.query(
      'DELETE FROM public.id_card_members WHERE code=$1 RETURNING code',
      [code],
    );
    if (deleted.rows.length === 0) {
      res.status(404).json({ ok: false, error: `No ID card ${code}.` });
      return;
    }
    const sync = await runSync(`remove ${code}`);
    res.json({ ok: true, code, members: await listMembers(), sync });
  } catch (err) {
    next(err);
  }
});

idCardRouter.post('/admin/id-cards/sync', requireAdminAuth, async (_req, res, next) => {
  try {
    await ensureIdCardTables();
    const sync = await runSync('manual sync');
    res.json({ ok: sync.mode !== 'error', sync });
  } catch (err) {
    next(err);
  }
});
