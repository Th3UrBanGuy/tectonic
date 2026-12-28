import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { motion } from 'motion/react';
import {
  ArrowUpRight,
  Award,
  BadgeCheck,
  Briefcase,
  Building2,
  ChevronLeft,
  ChevronRight,
  Compass,
  ContactRound,
  Download,
  Eye,
  EyeOff,
  FileText,
  FolderGit2,
  GraduationCap,
  Images,
  KeyRound,
  Layers,
  LayoutGrid,
  Lock,
  LogOut,
  Menu,
  MessageSquareQuote,
  Moon,
  Plus,
  Save,
  Settings,
  Share2,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  User,
  X,
} from 'lucide-react';
import { TectonicBrandLogo } from './TectonicBrandLogo';
import { TectonicInlineLoader } from './TectonicPreloader';
import { FingerprintSettingsCard } from './FingerprintSettingsCard';
import { useSiteData } from '../context/SiteDataContext';
import { InternIdCard } from './InternIdCard';

interface InternDocument {
  id: number;
  kind: string;
  title: string;
  body: string;
  file_url: string | null;
  file_name: string | null;
  issued_by: string;
  issued_at: string;
}

interface PortalNotification {
  id: number;
  title: string;
  body: string;
  link: string | null;
  is_read: boolean;
  created_at: string;
}

interface InternWorkspaceProps {
  onNavigateHome: () => void;
  onLogout: () => Promise<void>;
  portalDark: boolean;
  onToggleDark: () => void;
}

interface AiProject {
  title: string;
  summary: string;
  techStack: string[];
  url?: string;
  is_public?: boolean;
}

interface AiExperience {
  role: string;
  org: string;
  period?: string;
  summary?: string;
  is_public?: boolean;
}

interface AiAchievement {
  title: string;
  issuer?: string;
  date?: string;
  summary?: string;
  is_public?: boolean;
}

interface PublicSections {
  bio: boolean;
  phone: boolean;
  institution: boolean;
  portfolio_url: boolean;
  skills: boolean;
  projects: boolean;
  experience: boolean;
  showcase: boolean;
  achievements: boolean;
  skillsMap?: Record<string, boolean>;
}

interface CompanyRecognition {
  id: number;
  kind: 'award' | 'note';
  title: string;
  message: string;
  issued_by: string;
  badge_label: string | null;
  issued_at: string;
}

interface InternProfile {
  id: number;
  intern_code: string;
  username: string;
  profile_slug?: string | null;
  full_name: string;
  email: string;
  phone: string | null;
  wing: string;
  track: string;
  cohort: string | null;
  institution: string | null;
  portfolio_url: string | null;
  avatar_url: string | null;
  bio: string | null;
  skills: string[] | null;
  cv_name: string | null;
  ai_overview: {
    projects?: AiProject[];
    experience?: AiExperience[];
    achievements?: AiAchievement[];
    analyzedAt?: string;
    model?: string;
  } | null;
  public_sections: PublicSections | null;
  company_review: string | null;
  role_title: string;
  status: string;
  created_at: string;
}

interface ShowcaseItem {
  id: number;
  kind: 'showcase' | 'achievement';
  title: string;
  subtitle: string | null;
  description: string | null;
  image_url: string | null;
  link_url: string | null;
  tags: string[];
  item_date: string | null;
  is_public: boolean;
}

type WorkspaceTab =
  | 'overview'
  | 'idcard'
  | 'documents'
  | 'gallery'
  | 'profile'
  | 'showcase'
  | 'achievements'
  | 'journey'
  | 'settings';

function VisibilityPill({
  isPublic,
  onClick,
  label,
}: {
  isPublic: boolean;
  onClick: () => void;
  label?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={isPublic ? 'Visible publicly — click to make private' : 'Hidden — click to make public'}
      className={`inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[9.5px] font-bold transition-colors ${
        isPublic
          ? 'bg-emerald-500/15 text-emerald-500 hover:bg-emerald-500/25'
          : 'bg-slate-200/75 text-slate-500 hover:bg-slate-300/75 dark:bg-white/10 dark:text-slate-400'
      }`}
    >
      {isPublic ? <Eye className="h-2.5 w-2.5" /> : <EyeOff className="h-2.5 w-2.5" />}
      <span>{label || (isPublic ? 'PUBLIC' : 'PRIVATE')}</span>
    </button>
  );
}

export function InternWorkspace({
  onNavigateHome,
  onLogout,
  portalDark,
  onToggleDark,
}: InternWorkspaceProps) {
  const { wings } = useSiteData();
  const [tab, setTab] = useState<WorkspaceTab>('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const [profile, setProfile] = useState<InternProfile | null>(null);
  const [items, setItems] = useState<ShowcaseItem[]>([]);
  const [companyRecognitions, setCompanyRecognitions] = useState<CompanyRecognition[]>([]);
  const [documents, setDocuments] = useState<InternDocument[]>([]);
  const [notifications, setNotifications] = useState<PortalNotification[]>([]);

  const [phone, setPhone] = useState('');
  const [institution, setInstitution] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [bio, setBio] = useState('');
  const [skillsText, setSkillsText] = useState('');
  const [companyReview, setCompanyReview] = useState('');
  const [aiOverview, setAiOverview] = useState<NonNullable<InternProfile['ai_overview']>>({});
  const [publicSections, setPublicSections] = useState<PublicSections>({
    bio: false,
    phone: false,
    institution: false,
    portfolio_url: false,
    skills: false,
    projects: false,
    experience: false,
    showcase: false,
    achievements: false,
    skillsMap: {},
  });
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [newItem, setNewItem] = useState({
    title: '',
    subtitle: '',
    description: '',
    image_url: '',
    link_url: '',
    tagsText: '',
    item_date: '',
    is_public: false,
  });

  const hydrate = (
    p: InternProfile,
    list?: ShowcaseItem[],
    recogs?: CompanyRecognition[],
    docs?: InternDocument[],
    notifs?: PortalNotification[],
  ) => {
    setProfile(p);
    setPhone(p.phone || '');
    setInstitution(p.institution || '');
    setPortfolioUrl(p.portfolio_url || '');
    setAvatarUrl(p.avatar_url || '');
    setBio(p.bio || '');
    setCompanyReview(p.company_review || '');
    setSkillsText(Array.isArray(p.skills) ? p.skills.join(', ') : '');
    setAiOverview(p.ai_overview || {});
    setPublicSections({
      bio: Boolean(p.public_sections?.bio),
      phone: Boolean(p.public_sections?.phone),
      institution: Boolean(p.public_sections?.institution),
      portfolio_url: Boolean(p.public_sections?.portfolio_url),
      skills: Boolean(p.public_sections?.skills),
      projects: Boolean(p.public_sections?.projects),
      experience: Boolean(p.public_sections?.experience),
      showcase: Boolean(p.public_sections?.showcase),
      achievements: Boolean(p.public_sections?.achievements),
      skillsMap: p.public_sections?.skillsMap || {},
    });
    if (list) setItems(list);
    if (recogs) setCompanyRecognitions(recogs);
    if (docs) setDocuments(docs);
    if (notifs) setNotifications(notifs);
  };

  useEffect(() => {
    try {
      const cached = sessionStorage.getItem('tectonic_intern_me_v1');
      if (cached) {
        const parsed = JSON.parse(cached) as {
          profile?: InternProfile;
          showcaseItems?: ShowcaseItem[];
          companyRecognitions?: CompanyRecognition[];
        };
        if (parsed?.profile) {
          hydrate(parsed.profile, parsed.showcaseItems || [], parsed.companyRecognitions || []);
        }
      }
    } catch {
      // Ignore storage error
    }

    (async () => {
      const res = await fetch('/api/intern/me', { credentials: 'include' });
      const json = await res.json();
      if (res.ok && json.ok && json.profile) {
        hydrate(json.profile, json.showcaseItems || [], json.companyRecognitions || [], json.documents || [], json.notifications || []);
        try {
          sessionStorage.setItem(
            'tectonic_intern_me_v1',
            JSON.stringify({
              profile: json.profile,
              showcaseItems: json.showcaseItems || [],
              companyRecognitions: json.companyRecognitions || [],
            }),
          );
        } catch {
          // Ignore storage quota
        }
      }
    })();
  }, []);

  const readFileAsDataUrl = (file: File, maxBytes = 1_500_000): Promise<string> =>
    new Promise((resolve, reject) => {
      if (file.size > maxBytes) {
        reject(new Error(`File must be under ${(maxBytes / 1_000_000).toFixed(1)} MB.`));
        return;
      }
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Failed to read file.'));
      reader.readAsDataURL(file);
    });

  const persistProfile = async (
    overrides?: {
      public_sections?: PublicSections;
      ai_overview?: NonNullable<InternProfile['ai_overview']>;
      company_review?: string;
    },
    silentMsg?: string,
  ) => {
    setSaving(true);
    setMsg(null);
    const nextPublic = overrides?.public_sections || publicSections;
    const nextAi = overrides?.ai_overview || aiOverview;
    const skills = skillsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      const res = await fetch('/api/intern/me', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          phone,
          institution,
          portfolio_url: portfolioUrl,
          avatar_url: avatarUrl || undefined,
          bio,
          skills,
          public_sections: nextPublic,
          ai_overview: nextAi,
          company_review:
            overrides?.company_review !== undefined ? overrides.company_review : companyReview,
          newPassword: newPassword || undefined,
        }),
      });
      const json = await res.json();
      if (res.ok && json.ok) {
        hydrate(json.profile);
        setNewPassword('');
        setConfirmPassword('');
        setMsg({ type: 'ok', text: silentMsg || 'Saved & synced to database.' });
      } else {
        setMsg({ type: 'err', text: json.error || 'Update failed.' });
      }
    } finally {
      setSaving(false);
    }
  };

  const handleToggleFieldPublic = (
    field: 'bio' | 'phone' | 'institution' | 'portfolio_url',
  ) => {
    const next = { ...publicSections, [field]: !publicSections[field] };
    setPublicSections(next);
    persistProfile({ public_sections: next }, 'Visibility updated.');
  };

  const handleToggleSkillPublic = (skill: string) => {
    const currentMap = { ...(publicSections.skillsMap || {}) };
    currentMap[skill] = !currentMap[skill];
    const next = { ...publicSections, skillsMap: currentMap };
    setPublicSections(next);
    persistProfile({ public_sections: next }, `"${skill}" visibility updated.`);
  };

  const handleToggleAiItemPublic = (
    group: 'projects' | 'experience' | 'achievements',
    index: number,
  ) => {
    const list = [...(aiOverview[group] || [])];
    if (!list[index]) return;
    list[index] = { ...list[index], is_public: !list[index].is_public };
    const nextAi = { ...aiOverview, [group]: list };
    setAiOverview(nextAi);
    persistProfile({ ai_overview: nextAi }, 'Item visibility updated.');
  };

  const handleCvUploadAndAnalyze = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAnalyzing(true);
    setMsg(null);
    try {
      const dataUrl = await readFileAsDataUrl(file, 1_500_000);
      const res = await fetch('/api/intern/analyze-cv', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ fileDataUrl: dataUrl, fileName: file.name }),
      });
      const json = await res.json();
      if (res.ok && json.ok && json.profile) {
        hydrate(json.profile);
        setMsg({
          type: 'ok',
          text: 'Gemini AI extracted your Bio, Skills, Projects, Experience & Achievements! Use the eye icons to choose what goes public.',
        });
      } else {
        setMsg({ type: 'err', text: json.error || 'Could not analyze CV.' });
      }
    } catch (err) {
      setMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to analyze CV.',
      });
    } finally {
      setAnalyzing(false);
      e.target.value = '';
    }
  };

  const handleAddItem = async (e: FormEvent, kind: 'showcase' | 'achievement') => {
    e.preventDefault();
    setMsg(null);
    const tags = newItem.tagsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const res = await fetch('/api/intern/showcase', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        kind,
        title: newItem.title,
        subtitle: newItem.subtitle,
        description: newItem.description,
        image_url: newItem.image_url,
        link_url: newItem.link_url,
        tags,
        item_date: newItem.item_date,
        is_public: newItem.is_public,
      }),
    });
    const json = await res.json();
    if (res.ok && json.ok && json.item) {
      setItems((prev) => [json.item, ...prev]);
      setNewItem({
        title: '',
        subtitle: '',
        description: '',
        image_url: '',
        link_url: '',
        tagsText: '',
        item_date: '',
        is_public: false,
      });
      setMsg({
        type: 'ok',
        text: kind === 'achievement' ? 'Achievement added.' : 'Showcase item added.',
      });
    } else {
      setMsg({ type: 'err', text: json.error || 'Could not save item.' });
    }
  };

  const handleToggleItemPublic = async (item: ShowcaseItem) => {
    const res = await fetch(`/api/intern/showcase/${item.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ is_public: !item.is_public }),
    });
    const json = await res.json();
    if (res.ok && json.ok && json.item) {
      setItems((prev) => prev.map((x) => (x.id === item.id ? json.item : x)));
    }
  };

  const handleDeleteItem = async (itemId: number) => {
    const res = await fetch(`/api/intern/showcase/${itemId}`, {
      method: 'DELETE',
      credentials: 'include',
    });
    if (res.ok) {
      setItems((prev) => prev.filter((x) => x.id !== itemId));
    }
  };

  const pageBg = portalDark
    ? 'bg-[#070B12] text-slate-100'
    : 'bg-[#F5F7FA] text-[#0F172A]';
  const cardSurface = portalDark
    ? 'border-white/10 bg-[#0E131D] shadow-[0_18px_40px_rgba(0,0,0,0.45)]'
    : 'border-slate-200/85 bg-white shadow-[0_12px_34px_rgba(15,23,42,0.05)]';
  const subCls = portalDark
    ? 'border-white/10 bg-white/[0.03]'
    : 'border-slate-200/80 bg-[#F8FAFC]';
  const inputCls = portalDark
    ? 'border-white/12 bg-[#141A26] text-white placeholder:text-slate-500'
    : 'border-slate-200 bg-white text-[#0F172A] placeholder:text-slate-400';

  const assignedWing = wings.find(
    (w) => w.name.toLowerCase() === (profile?.wing || '').toLowerCase(),
  );

  const showcaseItems = items.filter((i) => i.kind !== 'achievement');
  const achievementItems = items.filter((i) => i.kind === 'achievement');
  const publicItemsCount = items.filter((i) => i.is_public).length;
  const skillList = skillsText
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const navGroups: {
    group: string;
    dotColor: string;
    items: { id: WorkspaceTab; label: string; icon: typeof LayoutGrid; count?: number }[];
  }[] = [
    {
      group: 'WORKSPACE',
      dotColor: 'bg-teal-400',
      items: [
        { id: 'overview', label: 'Overview', icon: LayoutGrid },
        { id: 'profile', label: 'Profile & Gemini CV', icon: Sparkles },
      ],
    },
    {
      group: 'MY PORTAL',
      dotColor: 'bg-amber-400',
      items: [
        { id: 'idcard', label: 'My ID Card', icon: ContactRound },
        { id: 'documents', label: 'Documents', icon: FileText, count: documents.length },
        { id: 'gallery', label: 'Gallery', icon: Images },
      ],
    },
    {
      group: 'PORTFOLIO',
      dotColor: 'bg-sky-400',
      items: [
        { id: 'showcase', label: 'Showcase', icon: FolderGit2, count: showcaseItems.length },
        {
          id: 'achievements',
          label: 'Achievements',
          icon: Award,
          count: achievementItems.length,
        },
      ],
    },
    {
      group: 'TECTONIC',
      dotColor: 'bg-violet-400',
      items: [{ id: 'journey', label: 'Write for Tect0nic', icon: MessageSquareQuote }],
    },
    {
      group: 'ACCOUNT',
      dotColor: 'bg-emerald-400',
      items: [{ id: 'settings', label: 'Settings & Security', icon: Settings }],
    },
  ];

  const tabMeta: Record<WorkspaceTab, { title: string; icon: typeof LayoutGrid }> = {
    overview: { title: 'Intern Overview', icon: LayoutGrid },
    idcard: { title: 'My ID Card', icon: ContactRound },
    documents: { title: 'Documents & Appointment', icon: FileText },
    gallery: { title: 'My Gallery', icon: Images },
    profile: { title: 'Profile & Gemini CV', icon: Sparkles },
    showcase: { title: 'Showcase Gallery', icon: FolderGit2 },
    achievements: { title: 'Achievements & Certificates', icon: Award },
    journey: { title: 'Tect0nic Journey & Review', icon: MessageSquareQuote },
    settings: { title: 'Settings & Security', icon: Settings },
  };

  const ActiveHeaderIcon = tabMeta[tab].icon;
  const publicSlugUrl = profile?.profile_slug
    ? `/internship/${profile.profile_slug}`
    : '/internship';

  const selectTab = (next: WorkspaceTab) => {
    setTab(next);
    setMobileDrawerOpen(false);
  };

  const SidebarContent = (collapsed: boolean) => (
    <div className="flex h-full min-h-0 flex-col p-3.5">
      {/* Brand Header */}
      <div
        className={`relative flex shrink-0 items-center justify-center border-b pb-3.5 ${
          portalDark ? 'border-white/10' : 'border-slate-200/70'
        }`}
      >
        {collapsed ? (
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0F172A] font-mono text-xs font-bold text-white">
            T°
          </div>
        ) : (
          <TectonicBrandLogo variant="compact" inverted={portalDark} />
        )}
        {!collapsed && (
          <button
            type="button"
            onClick={() => setMobileDrawerOpen(false)}
            aria-label="Close navigation drawer"
            className="absolute right-0 inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Scrollable Segmented Nav */}
      <nav
        aria-label="Intern sidebar"
        className="mt-3 flex-1 space-y-2.5 overflow-y-auto overflow-x-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {navGroups.map((grp) => (
          <div
            key={grp.group}
            className={`rounded-xl border p-1.5 ${
              collapsed
                ? 'border-transparent p-0'
                : portalDark
                  ? 'border-white/[0.06] bg-white/[0.02]'
                  : 'border-slate-200/70 bg-slate-50/70'
            }`}
          >
            {!collapsed && (
              <div className="mb-1 flex items-center gap-1.5 px-2 pt-0.5 font-mono text-[9.5px] font-semibold tracking-[0.12em] text-slate-400 uppercase">
                <span className={`h-1.5 w-1.5 rounded-full ${grp.dotColor}`} />
                <span className="truncate">{grp.group}</span>
              </div>
            )}

            <div className="space-y-0.5">
              {grp.items.map((item) => {
                const Icon = item.icon;
                const isActive = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectTab(item.id)}
                    title={collapsed ? item.label : undefined}
                    className={`flex min-h-[36px] w-full cursor-pointer items-center ${
                      collapsed ? 'justify-center px-0' : 'justify-between px-2.5'
                    } rounded-lg text-[13px] font-medium whitespace-nowrap transition-colors ${
                      isActive
                        ? portalDark
                          ? 'bg-teal-500/20 font-semibold text-teal-300'
                          : 'bg-[#E6F7F5] font-semibold text-[#0F766E] shadow-xs'
                        : portalDark
                          ? 'text-slate-300 hover:bg-white/[0.05] hover:text-white'
                          : 'text-slate-600 hover:bg-white hover:text-slate-900'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                    </span>
                    {!collapsed && typeof item.count === 'number' && (
                      <span className="rounded-full bg-slate-200/70 px-1.5 py-0.5 font-mono text-[9.5px] font-semibold dark:bg-white/10">
                        {item.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}

        {/* Public Shortcuts Segment */}
        <div
          className={`rounded-xl border p-1.5 ${
            collapsed
              ? 'border-transparent p-0'
              : portalDark
                ? 'border-amber-500/20 bg-amber-500/[0.04]'
                : 'border-amber-200/70 bg-amber-50/50'
          }`}
        >
          {!collapsed && (
            <div className="mb-1 flex items-center gap-1.5 px-2 pt-0.5 font-mono text-[9.5px] font-semibold tracking-[0.12em] text-amber-500 uppercase">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
              <span>PUBLIC</span>
            </div>
          )}
          <div className="space-y-0.5">
            <a
              href={publicSlugUrl}
              title={collapsed ? 'My Public Page' : undefined}
              className={`flex min-h-[36px] w-full items-center ${
                collapsed ? 'justify-center px-0' : 'justify-between px-2.5'
              } rounded-lg text-[13px] font-medium whitespace-nowrap transition-colors ${
                portalDark
                  ? 'text-slate-300 hover:bg-white/[0.05] hover:text-white'
                  : 'text-slate-700 hover:bg-white hover:text-slate-900'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Eye className="h-4 w-4 shrink-0 text-teal-500" aria-hidden="true" />
                {!collapsed && <span>My Public Page</span>}
              </span>
              {!collapsed && <ArrowUpRight className="h-3.5 w-3.5 shrink-0 opacity-60" aria-hidden="true" />}
            </a>
            <button
              type="button"
              onClick={onNavigateHome}
              title={collapsed ? 'View Live Site' : undefined}
              className={`flex min-h-[36px] w-full cursor-pointer items-center ${
                collapsed ? 'justify-center px-0' : 'justify-between px-2.5'
              } rounded-lg text-[13px] font-medium whitespace-nowrap transition-colors ${
                portalDark
                  ? 'text-slate-300 hover:bg-white/[0.05] hover:text-white'
                  : 'text-slate-700 hover:bg-white hover:text-slate-900'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Compass className="h-4 w-4 shrink-0" aria-hidden="true" />
                {!collapsed && <span>View Live Site</span>}
              </span>
              {!collapsed && <ArrowUpRight className="h-3.5 w-3.5 shrink-0 opacity-60" aria-hidden="true" />}
            </button>
          </div>
        </div>
      </nav>

      {/* Bottom Controls */}
      <div
        className={`mt-3 shrink-0 space-y-2 border-t pt-3 ${
          portalDark ? 'border-white/10' : 'border-slate-200/70'
        }`}
      >
        <div className={`flex items-center ${collapsed ? 'flex-col gap-2' : 'justify-between gap-2'}`}>
          <button
            type="button"
            onClick={onToggleDark}
            aria-label={portalDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className={`inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border transition-colors ${
              portalDark
                ? 'border-white/12 bg-white/[0.05] text-amber-300'
                : 'border-slate-200 bg-slate-50 text-amber-500'
            }`}
          >
            {portalDark ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
          </button>

          <button
            type="button"
            onClick={onLogout}
            title="Sign Out"
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium transition-colors ${
              portalDark
                ? 'text-slate-400 hover:text-rose-400'
                : 'text-slate-500 hover:text-rose-600'
            }`}
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            {!collapsed && <span>Sign Out</span>}
          </button>
        </div>

        <button
          type="button"
          onClick={() => setSidebarCollapsed((c) => !c)}
          className={`hidden w-full cursor-pointer items-center justify-center gap-1 rounded-lg py-1 font-mono text-[10.5px] transition-colors lg:flex ${
            portalDark ? 'text-slate-500 hover:text-slate-300' : 'text-slate-400 hover:text-slate-700'
          }`}
        >
          {collapsed ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronLeft className="h-3.5 w-3.5" />}
          {!collapsed && <span>Collapse</span>}
        </button>

        {!collapsed && profile && (
          <div className="truncate text-center font-mono text-[10px] text-slate-400">
            {profile.intern_code} · {profile.full_name}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className={`min-h-screen transition-colors duration-200 ${pageBg}`}>
      {/* Mobile Top Bar (< lg) */}
      <header
        className={`sticky top-0 z-30 flex items-center justify-between border-b px-4 py-2.5 backdrop-blur-md lg:hidden ${
          portalDark ? 'border-white/10 bg-[#070B12]/90' : 'border-slate-200/80 bg-white/90'
        }`}
      >
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMobileDrawerOpen(true)}
            aria-label="Open intern menu"
            className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border ${
              portalDark ? 'border-white/12 bg-white/5' : 'border-slate-200 bg-slate-50'
            }`}
          >
            <Menu className="h-4 w-4" />
          </button>
          <TectonicBrandLogo variant="compact" inverted={portalDark} />
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleDark}
            aria-label="Toggle dark mode"
            className={`inline-flex h-8 w-8 items-center justify-center rounded-full border ${subCls}`}
          >
            {portalDark ? <Moon className="h-3.5 w-3.5 text-amber-300" /> : <Sun className="h-3.5 w-3.5 text-amber-500" />}
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex h-8 items-center gap-1 rounded-full bg-[#0B1220] px-3 text-[11px] font-semibold text-white dark:bg-teal-500 dark:text-[#070B12]"
          >
            <LogOut className="h-3 w-3" aria-hidden="true" />
            <span>Exit</span>
          </button>
        </div>
      </header>

      {/* Mobile Slide-Over Drawer */}
      {mobileDrawerOpen && (
        <div
          onClick={() => setMobileDrawerOpen(false)}
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] lg:hidden"
        >
          <aside
            onClick={(e) => e.stopPropagation()}
            className={`h-full w-[260px] border-r shadow-2xl ${
              portalDark ? 'border-white/10 bg-[#0E131D]' : 'border-slate-200 bg-white'
            }`}
          >
            {SidebarContent(false)}
          </aside>
        </div>
      )}

      {/* Main PC + Mobile Layout */}
      <div className="mx-auto flex max-w-[1440px] gap-5 p-3 sm:p-5 lg:p-6">
        {/* Desktop Floating Sidebar */}
        <aside
          className={`sticky top-6 hidden h-[calc(100vh-48px)] shrink-0 overflow-hidden rounded-2xl border transition-[width] duration-200 lg:block ${
            sidebarCollapsed ? 'w-[76px]' : 'w-[244px]'
          } ${cardSurface}`}
        >
          {SidebarContent(sidebarCollapsed)}
        </aside>

        {/* Right Workspace */}
        <main className="min-w-0 flex-1 space-y-5">
          {/* Page Title Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-1">
            <div className="flex items-center gap-3">
              <div
                className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                  portalDark ? 'bg-teal-500/15 text-teal-300' : 'bg-[#E6F7F5] text-[#0F766E]'
                }`}
              >
                <ActiveHeaderIcon className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
                  {tabMeta[tab].title}
                </h1>
                <div className="mt-0.5 h-[2px] w-7 rounded-full bg-teal-400" />
              </div>
            </div>

            {profile && (
              <button
                type="button"
                onClick={() => {
                  const url = `${window.location.origin}${publicSlugUrl}`;
                  navigator.clipboard?.writeText(url);
                  setCopiedLink(true);
                  window.setTimeout(() => setCopiedLink(false), 2000);
                }}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 font-mono text-[11px] font-semibold transition-colors ${cardSurface}`}
              >
                <Share2 className="h-3.5 w-3.5 text-teal-500" aria-hidden="true" />
                <span>{copiedLink ? 'Copied Share URL!' : `Share ${publicSlugUrl}`}</span>
              </button>
            )}
          </div>

          {msg && (
            <div
              className={`rounded-xl border px-4 py-2.5 font-mono text-xs ${
                msg.type === 'ok'
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-500'
                  : 'border-rose-500/30 bg-rose-500/10 text-rose-500'
              }`}
            >
              {msg.text}
            </div>
          )}

          {!profile ? (
            <div className={`rounded-2xl border p-6 ${cardSurface}`}>
              <TectonicInlineLoader isDark={portalDark} label="Loading Intern Workspace" />
            </div>
          ) : (
            <motion.div
              key={tab}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.16, ease: 'easeOut' }}
            >
              {/* OVERVIEW TAB */}
              {tab === 'overview' && (
                <div className="space-y-5">
                  {notifications.length > 0 && (
                    <div className={`rounded-2xl border p-4 ${cardSurface}`}>
                      <div className="flex items-center justify-between gap-3">
                        <h3 className="font-mono text-[11px] font-bold tracking-[0.12em] uppercase opacity-70">
                          Notifications
                          {notifications.some((n) => !n.is_read)
                            ? ` · ${notifications.filter((n) => !n.is_read).length} new`
                            : ''}
                        </h3>
                        {notifications.some((n) => !n.is_read) && (
                          <button
                            type="button"
                            className="cursor-pointer font-mono text-[10.5px] font-semibold text-teal-600 hover:underline dark:text-teal-300"
                            onClick={async () => {
                              await fetch('/api/intern/notifications/read', {
                                method: 'POST',
                                credentials: 'include',
                              }).catch(() => undefined);
                              setNotifications(
                                notifications.map((n) => ({ ...n, is_read: true })),
                              );
                            }}
                          >
                            Mark all read
                          </button>
                        )}
                      </div>
                      <ul className="mt-3 space-y-2.5">
                        {notifications.slice(0, 6).map((n) => (
                          <li key={n.id} className="flex gap-2.5 text-[13px]">
                            <span
                              className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.is_read ? 'bg-slate-300 dark:bg-white/20' : 'bg-teal-500'}`}
                            />
                            <span>
                              <span className="font-semibold">{n.title}</span>
                              {n.body ? (
                                <span className="block text-[12px] opacity-70">{n.body}</span>
                              ) : null}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {/* KPI Summary Row */}
                  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    {[
                      ['WING', profile.wing, Layers, 'text-teal-500'],
                      ['COHORT', profile.cohort || 'Cohort 01', GraduationCap, 'text-sky-500'],
                      ['PUBLIC ITEMS', `${publicItemsCount} / ${items.length}`, Eye, 'text-emerald-500'],
                      ['COMPANY AWARDS', `${companyRecognitions.length}`, Award, 'text-amber-500'],
                    ].map(([label, val, Icon, tint]) => {
                      const KpiIcon = Icon as typeof Layers;
                      return (
                        <div key={String(label)} className={`flex items-center justify-between rounded-2xl border p-4 ${cardSurface}`}>
                          <div>
                            <div className="font-mono text-[10px] font-semibold tracking-[0.1em] text-slate-400 uppercase">
                              {String(label)}
                            </div>
                            <div className="mt-1 text-lg font-bold tracking-tight">{String(val)}</div>
                          </div>
                          <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${subCls}`}>
                            <KpiIcon className={`h-4 w-4 ${String(tint)}`} aria-hidden="true" />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="grid gap-5 lg:grid-cols-12">
                    {/* Identity Card */}
                    <div className={`space-y-4 rounded-2xl border p-5 sm:p-6 lg:col-span-5 ${cardSurface}`}>
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[11px] font-bold text-teal-600 uppercase dark:text-teal-400">
                          {profile.intern_code}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-600">
                          <BadgeCheck className="h-3 w-3" aria-hidden="true" />
                          <span>{profile.status}</span>
                        </span>
                      </div>

                      <div className="flex items-center gap-3.5">
                        <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-[#0B1220] font-mono text-base font-bold text-teal-400">
                          {avatarUrl || profile.avatar_url ? (
                            <img
                              src={avatarUrl || profile.avatar_url || ''}
                              alt={profile.full_name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <User className="h-6 w-6" aria-hidden="true" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <h2 className="truncate text-lg font-bold">{profile.full_name}</h2>
                          <div className="truncate font-mono text-xs text-slate-400">
                            @{profile.username} · {profile.role_title}
                          </div>
                        </div>
                      </div>

                      <div className="space-y-2 border-t border-slate-200/70 pt-4 text-xs dark:border-white/10">
                        {[
                          ['Email', profile.email],
                          ['Track', profile.track],
                          ['Institution', profile.institution || 'Tect0nic'],
                        ].map(([k, v]) => (
                          <div key={k} className={`flex items-center justify-between rounded-xl border px-3 py-2 ${subCls}`}>
                            <span className="font-mono text-[10.5px] text-slate-400 uppercase">{k}</span>
                            <span className="truncate pl-2 font-semibold">{v}</span>
                          </div>
                        ))}
                      </div>

                      {assignedWing && (
                        <div className={`rounded-xl border p-3.5 ${subCls}`}>
                          <div className="flex items-center gap-1.5 font-mono text-[10.5px] font-bold text-teal-600 uppercase dark:text-teal-400">
                            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{assignedWing.name} Wing</span>
                          </div>
                          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            {assignedWing.mission}
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Mandatory Official Company Recognitions & CEO/COO Notes */}
                    <div className={`space-y-4 rounded-2xl border p-5 sm:p-6 lg:col-span-7 ${cardSurface}`}>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 font-mono text-xs font-bold text-amber-500 uppercase">
                          <Award className="h-4 w-4" aria-hidden="true" />
                          <span>Official Tect0nic Awards &amp; Leadership Notes</span>
                        </div>
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 font-mono text-[9.5px] font-bold text-amber-600 dark:text-amber-300">
                          <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                          <span>AUTO PUBLIC</span>
                        </span>
                      </div>

                      {companyRecognitions.length === 0 ? (
                        <div className={`rounded-xl border border-dashed p-6 text-center font-mono text-xs text-slate-400 ${subCls}`}>
                          Official company awards and special notes from CEO / COO / Leadership appear here and on your public profile automatically.
                        </div>
                      ) : (
                        <div className="space-y-2.5">
                          {companyRecognitions.map((rec) => (
                            <div
                              key={rec.id}
                              className="rounded-xl border border-amber-500/25 bg-amber-500/[0.06] p-4"
                            >
                              <div className="font-mono text-[10px] font-bold text-amber-600 uppercase dark:text-amber-300">
                                {rec.kind === 'note' ? 'Leadership Note' : 'Company Achievement'} · {rec.issued_by}
                              </div>
                              <div className="mt-1 text-sm font-bold">{rec.title}</div>
                              <p className="mt-1 text-xs opacity-85">{rec.message}</p>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="grid gap-2.5 pt-2 sm:grid-cols-3">
                        <button
                          type="button"
                          onClick={() => selectTab('profile')}
                          className="inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#0B1220] px-4 py-2 text-xs font-semibold text-white dark:bg-teal-500 dark:text-[#070B12]"
                        >
                          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Gemini AI CV</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => selectTab('journey')}
                          className={`inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold ${subCls}`}
                        >
                          <MessageSquareQuote className="h-3.5 w-3.5 text-teal-500" aria-hidden="true" />
                          <span>Tect0nic Journey</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => selectTab('settings')}
                          className={`inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold ${subCls}`}
                        >
                          <Settings className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
                          <span>Settings &amp; Pass</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* PROFILE & GEMINI CV TAB */}

              {/* ID CARD TAB */}
              {tab === 'idcard' && (
                <div className={`rounded-2xl border px-4 pt-2 pb-6 ${cardSurface}`}>
                  <InternIdCard
                    data={{
                      fullName: profile.full_name,
                      internCode: profile.intern_code,
                      roleTitle: profile.role_title,
                      wing: profile.wing,
                      track: profile.track,
                      cohort: profile.cohort || 'Cohort 01',
                      photoUrl: avatarUrl || profile.avatar_url,
                      issuedAt: profile.created_at,
                      status: profile.status,
                    }}
                  />
                  <p className="mx-auto mt-2 max-w-md text-center text-[12.5px] opacity-70">
                    Your photo, wing, track and cohort come straight from your profile — update
                    your photo in Profile or Settings and the card updates with it.
                  </p>
                </div>
              )}

              {/* DOCUMENTS TAB */}
              {tab === 'documents' && (
                <div className="space-y-5">
                  {/* Appointment letter, generated from profile data */}
                  <div className="rounded-2xl border border-slate-200 bg-white p-6 text-slate-900 shadow-sm sm:p-8">
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b-2 border-teal-700 pb-4">
                      <div>
                        <div className="font-mono text-[10px] font-bold tracking-[0.18em] text-teal-700 uppercase">
                          Tectonic · Chattogram, Bangladesh
                        </div>
                        <h3 className="mt-1 text-xl font-black tracking-tight">
                          Internship Appointment Letter
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-slate-300 px-3.5 py-1.5 font-mono text-[10.5px] font-semibold hover:border-teal-700 hover:text-teal-700"
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        Print / Save PDF
                      </button>
                    </div>
                    <div className="mt-5 space-y-3.5 text-[13.5px] leading-relaxed">
                      <p>
                        Date:{' '}
                        <strong>
                          {new Date(profile.created_at).toLocaleDateString('en-GB', {
                            day: 'numeric',
                            month: 'long',
                            year: 'numeric',
                          })}
                        </strong>
                        {'  ·  '}Ref: <strong>{profile.intern_code}</strong>
                      </p>
                      <p>
                        Dear <strong>{profile.full_name}</strong>,
                      </p>
                      <p>
                        We are pleased to appoint you as <strong>{profile.role_title}</strong> at
                        Tectonic, in the <strong>{profile.wing}</strong> wing,{' '}
                        <strong>{profile.track}</strong> track ({profile.cohort || 'Cohort 01'}).
                        Your intern ID is <strong>{profile.intern_code}</strong>.
                      </p>
                      <p>
                        During your internship you will learn by building real products with the
                        team, keep your portal profile and gallery up to date, and represent
                        Tectonic with honesty and care. Certificates and further appointment
                        documents issued to you will appear below and in your gallery.
                      </p>
                      <p>Welcome aboard — we are glad to have you building with us.</p>
                      <div className="pt-4">
                        <div className="font-mono text-[10px] tracking-[0.14em] text-slate-500 uppercase">
                          Issued by
                        </div>
                        <div className="mt-1 font-bold">Tectonic Leadership</div>
                        <div className="text-[12px] text-slate-500">tect0nic.com</div>
                      </div>
                    </div>
                  </div>

                  {/* Issued documents */}
                  <div className={`rounded-2xl border p-5 ${cardSurface}`}>
                    <h3 className="font-mono text-[11px] font-bold tracking-[0.12em] uppercase opacity-70">
                      Issued Documents ({documents.length})
                    </h3>
                    {documents.length === 0 ? (
                      <p className="mt-3 text-[13px] opacity-70">
                        No extra documents yet. When Tectonic issues you a certificate or an
                        appointment document, it will appear here.
                      </p>
                    ) : (
                      <ul className="mt-4 space-y-3">
                        {documents.map((doc) => (
                          <li
                            key={doc.id}
                            className="rounded-xl border border-slate-200/70 p-4 dark:border-white/10"
                          >
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="rounded-full bg-teal-500/10 px-2.5 py-0.5 font-mono text-[9.5px] font-bold tracking-wide text-teal-700 uppercase dark:text-teal-300">
                                {doc.kind}
                              </span>
                              <span className="text-[14px] font-bold">{doc.title}</span>
                            </div>
                            {doc.body ? (
                              <p className="mt-2 text-[13px] leading-relaxed whitespace-pre-line opacity-80">
                                {doc.body}
                              </p>
                            ) : null}
                            <div className="mt-2.5 flex flex-wrap items-center gap-3 font-mono text-[10.5px] opacity-60">
                              <span>{doc.issued_by}</span>
                              <span>
                                {new Date(doc.issued_at).toLocaleDateString('en-GB')}
                              </span>
                              {doc.file_url ? (
                                <a
                                  href={doc.file_url}
                                  download={doc.file_name || doc.title}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 font-semibold text-teal-600 hover:underline dark:text-teal-300"
                                >
                                  <Download className="h-3 w-3" aria-hidden="true" />
                                  {doc.file_name || 'Download file'}
                                </a>
                              ) : null}
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              )}

              {/* GALLERY TAB */}
              {tab === 'gallery' && (
                <div className={`rounded-2xl border p-5 ${cardSurface}`}>
                  <h3 className="font-mono text-[11px] font-bold tracking-[0.12em] uppercase opacity-70">
                    Certificates & Gallery
                  </h3>
                  <p className="mt-1.5 text-[12.5px] opacity-70">
                    Everything you have earned and built, in one place. Add certificates from
                    Achievements, work from Showcase — issued documents join automatically.
                  </p>
                  {(() => {
                    const gallery = [
                      ...items
                        .filter((item) => item.image_url)
                        .map((item) => ({
                          key: `item-${item.id}`,
                          title: item.title,
                          label: item.kind === 'achievement' ? 'Certificate' : 'Showcase',
                          image: item.image_url as string,
                        })),
                      ...companyRecognitions
                        .filter((rec) => (rec as { image_url?: string | null }).image_url)
                        .map((rec) => ({
                          key: `rec-${rec.id}`,
                          title: rec.title,
                          label: 'Recognition',
                          image: (rec as { image_url?: string }).image_url as string,
                        })),
                      ...documents
                        .filter((doc) => doc.file_url?.startsWith('data:image'))
                        .map((doc) => ({
                          key: `doc-${doc.id}`,
                          title: doc.title,
                          label: doc.kind,
                          image: doc.file_url as string,
                        })),
                    ];
                    return gallery.length === 0 ? (
                      <p className="mt-4 text-[13px] opacity-70">
                        Your gallery is empty for now — your first certificate will shine here.
                      </p>
                    ) : (
                      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                        {gallery.map((entry) => (
                          <figure
                            key={entry.key}
                            className="overflow-hidden rounded-xl border border-slate-200/70 dark:border-white/10"
                          >
                            <img
                              src={entry.image}
                              alt={entry.title}
                              loading="lazy"
                              className="aspect-[4/3] w-full object-cover"
                            />
                            <figcaption className="p-2.5">
                              <span className="font-mono text-[9px] font-bold tracking-wide text-teal-600 uppercase dark:text-teal-300">
                                {entry.label}
                              </span>
                              <span className="block truncate text-[12px] font-semibold">
                                {entry.title}
                              </span>
                            </figcaption>
                          </figure>
                        ))}
                      </div>
                    );
                  })()}
                </div>
              )}

              {tab === 'profile' && (
                <div className="space-y-4">
                  <div className={`rounded-2xl border p-5 sm:p-6 ${cardSurface}`}>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2 font-mono text-xs font-bold text-teal-600 uppercase dark:text-teal-400">
                          <Sparkles className="h-4 w-4" aria-hidden="true" />
                          <span>Gemini AI CV &amp; Portfolio Extractor</span>
                        </div>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                          Upload your CV (PDF, DOCX, TXT, or Image). Everything extracted is added to
                          your profile privately — toggle the{' '}
                          <Eye className="inline h-3 w-3 text-emerald-500" /> icon on any item to
                          publish it online.
                        </p>
                      </div>

                      <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-xl bg-[#0B1220] px-4 py-2 text-xs font-semibold text-white hover:bg-teal-600 dark:bg-teal-500 dark:text-[#070B12]">
                        <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{analyzing ? 'Analyzing with Gemini...' : 'Upload CV & Analyze'}</span>
                        <input
                          type="file"
                          disabled={analyzing}
                          accept=".pdf,.docx,.txt,.md,.png,.jpg,.jpeg"
                          onChange={handleCvUploadAndAnalyze}
                          className="hidden"
                        />
                      </label>
                    </div>

                    {profile.cv_name && (
                      <div className={`mt-3 flex items-center gap-2 rounded-xl border px-3 py-2 font-mono text-[11px] ${subCls}`}>
                        <FileText className="h-3.5 w-3.5 text-teal-500" aria-hidden="true" />
                        <span>Last analyzed CV: <strong>{profile.cv_name}</strong></span>
                      </div>
                    )}

                    {Array.isArray(aiOverview.projects) && aiOverview.projects.length > 0 && (
                      <div className="mt-4 space-y-2 border-t border-slate-200/70 pt-4 dark:border-white/10">
                        <div className="font-mono text-[10.5px] font-bold uppercase opacity-70">
                          CV Extracted Projects ({aiOverview.projects.length}) — Toggle Each Item
                        </div>
                        <div className="grid gap-2.5 sm:grid-cols-2">
                          {aiOverview.projects.map((proj, idx) => (
                            <div key={idx} className={`rounded-xl border p-3 ${subCls}`}>
                              <div className="flex items-start justify-between gap-2">
                                <div className="text-xs font-bold">{proj.title}</div>
                                <VisibilityPill
                                  isPublic={Boolean(proj.is_public)}
                                  onClick={() => handleToggleAiItemPublic('projects', idx)}
                                />
                              </div>
                              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                                {proj.summary}
                              </p>
                              {proj.techStack?.length > 0 && (
                                <div className="mt-2 flex flex-wrap gap-1">
                                  {proj.techStack.map((t) => (
                                    <span
                                      key={t}
                                      className="rounded-md bg-teal-500/10 px-1.5 py-0.5 font-mono text-[9.5px] text-teal-600 dark:text-teal-300"
                                    >
                                      {t}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {Array.isArray(aiOverview.experience) && aiOverview.experience.length > 0 && (
                      <div className="mt-4 space-y-2 border-t border-slate-200/70 pt-4 dark:border-white/10">
                        <div className="flex items-center gap-1.5 font-mono text-[10.5px] font-bold uppercase opacity-70">
                          <Briefcase className="h-3 w-3" aria-hidden="true" />
                          <span>CV Extracted Experience ({aiOverview.experience.length})</span>
                        </div>
                        <div className="grid gap-2.5 sm:grid-cols-2">
                          {aiOverview.experience.map((ex, idx) => (
                            <div key={idx} className={`rounded-xl border p-3 ${subCls}`}>
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <div className="text-xs font-bold">{ex.role}</div>
                                  <div className="font-mono text-[10px] text-slate-400">
                                    {ex.org} {ex.period ? `· ${ex.period}` : ''}
                                  </div>
                                </div>
                                <VisibilityPill
                                  isPublic={Boolean(ex.is_public)}
                                  onClick={() => handleToggleAiItemPublic('experience', idx)}
                                />
                              </div>
                              {ex.summary && (
                                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                                  {ex.summary}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {Array.isArray(aiOverview.achievements) && aiOverview.achievements.length > 0 && (
                      <div className="mt-4 space-y-2 border-t border-slate-200/70 pt-4 dark:border-white/10">
                        <div className="font-mono text-[10.5px] font-bold uppercase opacity-70">
                          CV Extracted Achievements ({aiOverview.achievements.length})
                        </div>
                        <div className="grid gap-2.5 sm:grid-cols-2">
                          {aiOverview.achievements.map((ach, idx) => (
                            <div key={idx} className={`rounded-xl border p-3 ${subCls}`}>
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <div className="text-xs font-bold">{ach.title}</div>
                                  <div className="font-mono text-[10px] text-slate-400">
                                    {ach.issuer} {ach.date ? `· ${ach.date}` : ''}
                                  </div>
                                </div>
                                <VisibilityPill
                                  isPublic={Boolean(ach.is_public)}
                                  onClick={() => handleToggleAiItemPublic('achievements', idx)}
                                />
                              </div>
                              {ach.summary && (
                                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                                  {ach.summary}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Granular Per-Field & Per-Skill Controls */}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      persistProfile();
                    }}
                    className={`space-y-4 rounded-2xl border p-5 sm:p-6 ${cardSurface}`}
                  >
                    <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase">
                      <Building2 className="h-4 w-4 text-teal-500" aria-hidden="true" />
                      <span>Profile Details &amp; Individual Public Filters</span>
                    </div>

                    <div>
                      <div className="mb-1 flex items-center justify-between text-xs font-semibold">
                        <span>Dynamic Bio / Overview</span>
                        <VisibilityPill
                          isPublic={publicSections.bio}
                          onClick={() => handleToggleFieldPublic('bio')}
                        />
                      </div>
                      <textarea
                        rows={3}
                        value={bio}
                        onChange={(e) => setBio(e.target.value)}
                        placeholder="AI-generated or custom engineering overview..."
                        className={`w-full rounded-xl border px-3.5 py-2.5 text-xs ${inputCls}`}
                      />
                    </div>

                    <div>
                      <div className="mb-1 flex items-center justify-between text-xs font-semibold">
                        <span>Skills (comma-separated — click any chip below to make public)</span>
                      </div>
                      <input
                        value={skillsText}
                        onChange={(e) => setSkillsText(e.target.value)}
                        placeholder="TypeScript, React, PostgreSQL, Embedded C"
                        className={`w-full rounded-xl border px-3.5 py-2.5 text-xs ${inputCls}`}
                      />
                      {skillList.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {skillList.map((skill) => {
                            const isPub = Boolean(publicSections.skillsMap?.[skill]);
                            return (
                              <button
                                key={skill}
                                type="button"
                                onClick={() => handleToggleSkillPublic(skill)}
                                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[10.5px] font-semibold transition-colors ${
                                  isPub
                                    ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                                    : 'border-slate-300/60 opacity-70 dark:border-white/15'
                                }`}
                              >
                                {isPub ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                                <span>{skill}</span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <div className="mb-1 flex items-center justify-between text-xs font-semibold">
                          <span>Phone / WhatsApp</span>
                          <VisibilityPill
                            isPublic={publicSections.phone}
                            onClick={() => handleToggleFieldPublic('phone')}
                          />
                        </div>
                        <input
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="+880 1XXX-XXXXXX"
                          className={`w-full rounded-xl border px-3.5 py-2.5 text-xs ${inputCls}`}
                        />
                      </div>

                      <div>
                        <div className="mb-1 flex items-center justify-between text-xs font-semibold">
                          <span>Institution</span>
                          <VisibilityPill
                            isPublic={publicSections.institution}
                            onClick={() => handleToggleFieldPublic('institution')}
                          />
                        </div>
                        <input
                          value={institution}
                          onChange={(e) => setInstitution(e.target.value)}
                          placeholder="University / College"
                          className={`w-full rounded-xl border px-3.5 py-2.5 text-xs ${inputCls}`}
                        />
                      </div>

                      <div>
                        <div className="mb-1 flex items-center justify-between text-xs font-semibold">
                          <span>Portfolio / GitHub URL</span>
                          <VisibilityPill
                            isPublic={publicSections.portfolio_url}
                            onClick={() => handleToggleFieldPublic('portfolio_url')}
                          />
                        </div>
                        <input
                          type="url"
                          value={portfolioUrl}
                          onChange={(e) => setPortfolioUrl(e.target.value)}
                          placeholder="https://github.com/username"
                          className={`w-full rounded-xl border px-3.5 py-2.5 text-xs ${inputCls}`}
                        />
                      </div>

                      <div>
                        <div className="mb-1 text-xs font-semibold">Profile Photo</div>
                        <label className="inline-flex min-h-[38px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 px-3 py-2 text-xs font-semibold dark:border-white/20">
                          <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Upload Photo (&le; 1.5 MB)</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              try {
                                const url = await readFileAsDataUrl(file, 1_500_000);
                                setAvatarUrl(url);
                                setMsg({ type: 'ok', text: 'Photo ready — click Save Changes.' });
                              } catch (err) {
                                setMsg({
                                  type: 'err',
                                  text: err instanceof Error ? err.message : 'Image error',
                                });
                              }
                            }}
                          />
                        </label>
                      </div>
                    </div>

                    <div className={`space-y-2 rounded-xl border p-4 ${subCls}`}>
                      <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase">
                        <KeyRound className="h-3.5 w-3.5 text-teal-500" aria-hidden="true" />
                        <span>Change Password (Optional)</span>
                      </div>
                      <input
                        type="password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Leave blank to keep current password (min 6 chars)"
                        className={`w-full rounded-xl border px-3.5 py-2 text-xs ${inputCls}`}
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={saving}
                      className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl bg-[#0B1220] px-5 py-2 text-xs font-semibold text-white hover:bg-[#162136] disabled:opacity-60 dark:bg-teal-500 dark:text-[#070B12]"
                    >
                      <Save className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{saving ? 'Saving...' : 'Save Changes'}</span>
                    </button>
                  </form>
                </div>
              )}

              {/* SHOWCASE & ACHIEVEMENTS TABS */}
              {(tab === 'showcase' || tab === 'achievements') && (
                <div className="space-y-4">
                  <form
                    onSubmit={(e) => handleAddItem(e, tab === 'achievements' ? 'achievement' : 'showcase')}
                    className={`space-y-3 rounded-2xl border p-5 sm:p-6 ${cardSurface}`}
                  >
                    <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase">
                      <Plus className="h-4 w-4 text-teal-500" aria-hidden="true" />
                      <span>
                        {tab === 'achievements'
                          ? 'Add Personal Achievement / Certificate'
                          : 'Add Project / Work to Showcase Gallery'}
                      </span>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <input
                        required
                        placeholder={tab === 'achievements' ? 'Certificate / Award Title *' : 'Project / Build Title *'}
                        value={newItem.title}
                        onChange={(e) => setNewItem({ ...newItem, title: e.target.value })}
                        className={`rounded-xl border px-3.5 py-2 text-xs ${inputCls}`}
                      />
                      <input
                        placeholder={tab === 'achievements' ? 'Issuer / Competition' : 'Role / Company Work Context'}
                        value={newItem.subtitle}
                        onChange={(e) => setNewItem({ ...newItem, subtitle: e.target.value })}
                        className={`rounded-xl border px-3.5 py-2 text-xs ${inputCls}`}
                      />
                      <input
                        placeholder="Date (e.g. Dec 2026)"
                        value={newItem.item_date}
                        onChange={(e) => setNewItem({ ...newItem, item_date: e.target.value })}
                        className={`rounded-xl border px-3.5 py-2 text-xs ${inputCls}`}
                      />
                      <input
                        type="url"
                        placeholder="External Link / GitHub / Credential URL"
                        value={newItem.link_url}
                        onChange={(e) => setNewItem({ ...newItem, link_url: e.target.value })}
                        className={`rounded-xl border px-3.5 py-2 text-xs ${inputCls}`}
                      />
                    </div>

                    <textarea
                      rows={3}
                      placeholder="Describe what you built, accomplished, or learned..."
                      value={newItem.description}
                      onChange={(e) => setNewItem({ ...newItem, description: e.target.value })}
                      className={`w-full rounded-xl border px-3.5 py-2 text-xs ${inputCls}`}
                    />

                    <div className="grid gap-3 sm:grid-cols-2">
                      <input
                        placeholder="Tags (comma-separated)"
                        value={newItem.tagsText}
                        onChange={(e) => setNewItem({ ...newItem, tagsText: e.target.value })}
                        className={`rounded-xl border px-3.5 py-2 text-xs ${inputCls}`}
                      />
                      <label className="inline-flex min-h-[36px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 px-3 py-2 text-xs font-semibold dark:border-white/20">
                        <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {newItem.image_url ? 'Image Attached ✓' : 'Upload Photo / Certificate'}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            try {
                              const url = await readFileAsDataUrl(file, 1_500_000);
                              setNewItem((p) => ({ ...p, image_url: url }));
                            } catch (err) {
                              setMsg({
                                type: 'err',
                                text: err instanceof Error ? err.message : 'Image error',
                              });
                            }
                          }}
                        />
                      </label>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold">
                        <input
                          type="checkbox"
                          checked={newItem.is_public}
                          onChange={(e) => setNewItem({ ...newItem, is_public: e.target.checked })}
                          className="h-4 w-4 rounded accent-teal-600"
                        />
                        <span>Make Public on my {publicSlugUrl} profile</span>
                      </label>

                      <button
                        type="submit"
                        className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl bg-[#0B1220] px-4 py-1.5 text-xs font-semibold text-white dark:bg-teal-500 dark:text-[#070B12]"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{tab === 'achievements' ? 'Save Achievement' : 'Publish to Showcase'}</span>
                      </button>
                    </div>
                  </form>

                  <div className="grid gap-3 sm:grid-cols-2">
                    {(tab === 'achievements' ? achievementItems : showcaseItems).map((item) => (
                      <div key={item.id} className={`flex flex-col justify-between rounded-2xl border p-4 ${cardSurface}`}>
                        <div>
                          {item.image_url && (
                            <img
                              src={item.image_url}
                              alt={item.title}
                              className="mb-3 h-40 w-full rounded-xl object-cover"
                            />
                          )}
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <h3 className="text-sm font-bold">{item.title}</h3>
                              {item.subtitle && (
                                <div className="font-mono text-[11px] text-slate-400">
                                  {item.subtitle} {item.item_date ? `· ${item.item_date}` : ''}
                                </div>
                              )}
                            </div>
                            <VisibilityPill
                              isPublic={item.is_public}
                              onClick={() => handleToggleItemPublic(item)}
                            />
                          </div>
                          {item.description && (
                            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                              {item.description}
                            </p>
                          )}
                        </div>

                        <div className="mt-3 flex items-center justify-between border-t border-slate-200/70 pt-2.5 dark:border-white/10">
                          {item.link_url ? (
                            <a
                              href={item.link_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-mono text-[10.5px] font-semibold text-teal-600 underline dark:text-teal-400"
                            >
                              Open Link
                            </a>
                          ) : (
                            <span />
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteItem(item.id)}
                            className="inline-flex cursor-pointer items-center gap-1 font-mono text-[10.5px] text-rose-500 hover:underline"
                          >
                            <Trash2 className="h-3 w-3" aria-hidden="true" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* WRITE FOR TECT0NIC TAB */}
              {tab === 'journey' && (
                <div className="space-y-4">
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      persistProfile({ company_review: companyReview }, 'Your Tect0nic journey & review is published!');
                    }}
                    className={`space-y-4 rounded-2xl border p-5 sm:p-6 ${cardSurface}`}
                  >
                    <div className="flex items-center gap-2 font-mono text-xs font-bold text-teal-600 uppercase dark:text-teal-400">
                      <MessageSquareQuote className="h-4 w-4" aria-hidden="true" />
                      <span>Write Something for Tect0nic (Your Journey &amp; Opinion)</span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Share how your internship journey at Tect0nic has been — what you learned,
                      what you built, and your experience with the team. This appears as a featured
                      review card on your profile and the Internship page.
                    </p>

                    <textarea
                      required
                      rows={5}
                      value={companyReview}
                      onChange={(e) => setCompanyReview(e.target.value)}
                      placeholder="Write about your Tect0nic journey, mentorship, projects, and growth..."
                      className={`w-full rounded-xl border px-4 py-3 text-sm ${inputCls}`}
                    />

                    <button
                      type="submit"
                      disabled={saving}
                      className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl bg-[#0B1220] px-5 py-2 text-xs font-semibold text-white dark:bg-teal-500 dark:text-[#070B12]"
                    >
                      <Save className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{saving ? 'Publishing...' : 'Publish My Tect0nic Journey'}</span>
                    </button>
                  </form>

                  {companyReview.trim() && (
                    <div className="group relative overflow-hidden rounded-3xl border border-teal-500/30 bg-gradient-to-br from-teal-500/10 via-transparent to-sky-500/10 p-6 shadow-md transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">
                      <div className="mb-3 font-mono text-[10px] font-bold tracking-[0.14em] text-teal-500 uppercase">
                        Live Review Card Preview
                      </div>
                      <div className="flex flex-col items-center text-center">
                        <div className="relative mb-3">
                          <div className="absolute -inset-1 rounded-full bg-gradient-to-r from-teal-400 to-sky-400 opacity-60 blur-xs transition-opacity group-hover:opacity-100" />
                          {avatarUrl || profile.avatar_url ? (
                            <img
                              src={avatarUrl || profile.avatar_url || ''}
                              alt={profile.full_name}
                              className="relative h-16 w-16 rounded-full border-2 border-white object-cover dark:border-[#0E131D]"
                            />
                          ) : (
                            <div className="relative flex h-16 w-16 items-center justify-center rounded-full bg-[#0B1220] font-mono text-base font-bold text-teal-300">
                              {profile.full_name.slice(0, 2).toUpperCase()}
                            </div>
                          )}
                        </div>
                        <div className="text-sm font-bold">{profile.full_name}</div>
                        <div className="font-mono text-[11px] opacity-65">
                          {profile.role_title} · {profile.wing} ({profile.cohort || 'Cohort 01'})
                        </div>
                        <p className="mt-4 max-w-xl text-sm leading-relaxed italic opacity-90">
                          &ldquo;{companyReview}&rdquo;
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* SETTINGS & SECURITY TAB */}
              {tab === 'settings' && (
                <div className="space-y-4">
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (newPassword && newPassword !== confirmPassword) {
                        setMsg({ type: 'err', text: 'New password and confirmation do not match.' });
                        return;
                      }
                      persistProfile(undefined, 'Account settings & profile updated.');
                    }}
                    className={`space-y-5 rounded-2xl border p-5 sm:p-6 ${cardSurface}`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/70 pb-3 dark:border-white/10">
                      <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase">
                        <Settings className="h-4 w-4 text-teal-500" aria-hidden="true" />
                        <span>Account Settings, Edit Profile &amp; Password Reset</span>
                      </div>
                      <span className="font-mono text-[10.5px] text-slate-400">
                        @{profile.username} · {publicSlugUrl}
                      </span>
                    </div>

                    {/* Profile Photo Upload + URL */}
                    <div className="grid gap-4 sm:grid-cols-2">
                      <label className="block text-xs font-semibold">
                        Profile Photo URL
                        <input
                          value={avatarUrl.startsWith('data:') ? '' : avatarUrl}
                          onChange={(e) => setAvatarUrl(e.target.value)}
                          placeholder="https://..."
                          className={`mt-1 w-full rounded-xl border px-3.5 py-2.5 text-xs ${inputCls}`}
                        />
                      </label>
                      <div className="flex flex-col justify-end">
                        <label className="inline-flex min-h-[40px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 px-3 py-2 text-xs font-semibold dark:border-white/20">
                          <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Upload New Photo (&le; 1.5 MB)</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              try {
                                const url = await readFileAsDataUrl(file, 1_500_000);
                                setAvatarUrl(url);
                                setMsg({ type: 'ok', text: 'Photo ready — click Save Settings.' });
                              } catch (err) {
                                setMsg({
                                  type: 'err',
                                  text: err instanceof Error ? err.message : 'Image error',
                                });
                              }
                            }}
                          />
                        </label>
                      </div>
                    </div>

                    {/* Editable Contact & Portfolio */}
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <div className="mb-1 flex items-center justify-between text-xs font-semibold">
                          <span>Phone / WhatsApp</span>
                          <VisibilityPill
                            isPublic={publicSections.phone}
                            onClick={() => handleToggleFieldPublic('phone')}
                          />
                        </div>
                        <input
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="+880 1XXX-XXXXXX"
                          className={`w-full rounded-xl border px-3.5 py-2.5 text-xs ${inputCls}`}
                        />
                      </div>

                      <div>
                        <div className="mb-1 flex items-center justify-between text-xs font-semibold">
                          <span>Institution</span>
                          <VisibilityPill
                            isPublic={publicSections.institution}
                            onClick={() => handleToggleFieldPublic('institution')}
                          />
                        </div>
                        <input
                          value={institution}
                          onChange={(e) => setInstitution(e.target.value)}
                          placeholder="University / College"
                          className={`w-full rounded-xl border px-3.5 py-2.5 text-xs ${inputCls}`}
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <div className="mb-1 flex items-center justify-between text-xs font-semibold">
                          <span>Portfolio / GitHub URL</span>
                          <VisibilityPill
                            isPublic={publicSections.portfolio_url}
                            onClick={() => handleToggleFieldPublic('portfolio_url')}
                          />
                        </div>
                        <input
                          type="url"
                          value={portfolioUrl}
                          onChange={(e) => setPortfolioUrl(e.target.value)}
                          placeholder="https://github.com/username"
                          className={`w-full rounded-xl border px-3.5 py-2.5 text-xs ${inputCls}`}
                        />
                      </div>
                    </div>

                    {/* Password Reset Section */}
                    <div className={`space-y-3 rounded-xl border p-4 ${subCls}`}>
                      <div className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase">
                        <KeyRound className="h-3.5 w-3.5 text-teal-500" aria-hidden="true" />
                        <span>Reset / Change Password</span>
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <input
                          type="password"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="New password (min 6 chars)"
                          className={`w-full rounded-xl border px-3.5 py-2 text-xs ${inputCls}`}
                        />
                        <input
                          type="password"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="Confirm new password"
                          className={`w-full rounded-xl border px-3.5 py-2 text-xs ${inputCls}`}
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={saving}
                      className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl bg-[#0B1220] px-5 py-2 text-xs font-semibold text-white hover:bg-[#162136] disabled:opacity-60 dark:bg-teal-500 dark:text-[#070B12]"
                    >
                      <Save className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{saving ? 'Saving...' : 'Save Settings & Password'}</span>
                    </button>
                  </form>

                  <FingerprintSettingsCard
                    portalDark={portalDark}
                    onNotify={(text) => setMsg({ type: 'ok', text })}
                  />
                </div>
              )}
            </motion.div>
          )}
        </main>
      </div>
    </div>
  );
}
