export const ID_CARD_PREFIXES = ['CEO', 'CMO', 'CTO', 'COO', 'CM', 'PM', 'TC'] as const;
export type IdCardPrefix = (typeof ID_CARD_PREFIXES)[number];

export const ID_CARD_PREFIX_LABELS: Record<IdCardPrefix, string> = {
  CEO: 'Chief Executive Officer',
  CMO: 'Chief Marketing Officer',
  CTO: 'Chief Technology Officer',
  COO: 'Chief Operating Officer',
  CM: 'Central Manager',
  PM: 'Project Manager',
  TC: 'Tech Team',
};

export type IdCardStatus = 'active' | 'suspended' | 'expired';

export interface IdCardMember {
  code: string;
  prefix: IdCardPrefix;
  name: string;
  role: string;
  secondaryTitle: string | null;
  department: string | null;
  bloodGroup: string | null;
  status: IdCardStatus;
  portfolioUrl: string | null;
  photoUrl: string | null;
  issuedDate: string | null;
  validUntil: string | null;
}

export const VERIFY_HUB_BASE = 'https://tect0nicofficial.github.io';

export function verifyUrlForCode(code: string): string {
  return `${VERIFY_HUB_BASE}/verify/${code}/`;
}

/** Next free code for a prefix: CEO + existing [CEO001] -> CEO002. */
export function nextIdCardCode(prefix: IdCardPrefix, existingCodes: string[]): string {
  let max = 0;
  for (const code of existingCodes) {
    const match = new RegExp(`^${prefix}(\\d{3,})$`).exec(code.trim().toUpperCase());
    if (match) max = Math.max(max, Number.parseInt(match[1], 10));
  }
  return `${prefix}${String(max + 1).padStart(3, '0')}`;
}

export function isIdCardPrefix(value: unknown): value is IdCardPrefix {
  return typeof value === 'string' && (ID_CARD_PREFIXES as readonly string[]).includes(value);
}

export interface HubMembersFile {
  config: {
    officialWebsite: string;
    sample: boolean;
    supportEmail: string;
    tectoIdUrl: string;
    tectoboxUrl: string;
  };
  members: Record<string, unknown>[];
}

/**
 * Build data/members.json exactly in the hub schema
 * (~/workspace/tectonic-verify-hub/data/members.json).
 * photoPathFor lets the server map a stored photo to its committed
 * repo path (or pass through an absolute URL).
 */
export function buildHubMembersFile(
  members: IdCardMember[],
  photoPathFor: (member: IdCardMember) => string | null,
  sample = false,
): HubMembersFile {
  const sorted = [...members].sort((a, b) => a.code.localeCompare(b.code));
  return {
    config: {
      officialWebsite: 'https://tect0nic.com',
      sample,
      supportEmail: 'support@tect0nic.com',
      tectoIdUrl: 'https://id.tect0nic.com',
      tectoboxUrl: 'https://box.tect0nic.com',
    },
    members: sorted.map((m) => ({
      bloodGroup: m.bloodGroup,
      department: m.department,
      id: m.code,
      issuedDate: m.issuedDate,
      name: m.name,
      photo: photoPathFor(m),
      portfolioUrl: m.portfolioUrl,
      role: m.role,
      secondaryTitle: m.secondaryTitle,
      status: m.status,
      validUntil: m.validUntil,
      pdf417: `assets/pdf417/${m.code.toLowerCase()}.png`,
    })),
  };
}

/** Tiny redirect page committed at verify/<ID>/index.html in the hub repo. */
export function buildVerifyRedirectHtml(code: string): string {
  const target = `../?id=${encodeURIComponent(code)}`;
  return [
    '<!doctype html>',
    '<html lang="en">',
    '<head>',
    '<meta charset="utf-8">',
    `<title>Tectonic — Verified Identity ${code}</title>`,
    `<meta http-equiv="refresh" content="0;url=${target}">`,
    `<link rel="canonical" href="${verifyUrlForCode(code)}">`,
    '<script>',
    `location.replace(${JSON.stringify(target)});`,
    '</script>',
    '</head>',
    `<body><p>Opening verified profile <a href="${target}">${code}</a>…</p></body>`,
    '</html>',
    '',
  ].join('\n');
}
