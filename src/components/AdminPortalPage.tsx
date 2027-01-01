import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { motion } from 'motion/react';
import {
  Activity,
  Archive,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Briefcase,
  Building2,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Compass,
  Eye,
  EyeOff,
  FileText,
  Fingerprint,
  Globe,
  GraduationCap,
  IdCard,
  Inbox,
  Layers,
  LayoutGrid,
  Lock,
  LogOut,
  Mail,
  Menu,
  Moon,
  Newspaper,
  Palette,
  Plus,
  RefreshCw,
  Save,
  Search,
  Shield,
  ShoppingBag,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  User,
  Users,
  X,
} from 'lucide-react';
import { TectonicBrandLogo } from './TectonicBrandLogo';
import { TectonicInlineLoader } from './TectonicPreloader';
import { CustomButtonBuilder } from './CustomButtonBuilder';
import { AdminInternshipsTab } from './AdminInternshipsTab';
import { AdminSpotlightTab } from './AdminSpotlightTab';
import { AdminIdCardsTab } from './AdminIdCardsTab';
import { InternWorkspace } from './InternWorkspace';
import { AdminAccountCenter } from './AdminAccountCenter';
import { useSiteData } from '../context/SiteDataContext';
import type { CustomButtonSpec } from '../types/customButton';
import type {
  CustomScriptConfig,
  HangingTilesConfig,
  HeroBackgroundConfig,
  HeroBackgroundVariant,
  HomeSectionSetting,
  ItSupportPartner,
  NavbarConfig,
  Testimonial,
  SiteNavLink,
  SiteProduct,
} from '../types/siteContent';
import {
  DEFAULT_CUSTOM_SCRIPT_CONFIG,
  DEFAULT_HANGING_TILES_CONFIG,
  DEFAULT_HERO_BACKGROUND_CONFIG,
  DEFAULT_NAVBAR_CONFIG,
  DEFAULT_HOME_SECTIONS,
  HERO_BACKGROUND_VARIANTS,
  HOME_SECTION_OPTIONS,
  NAV_HREF_OPTIONS,
  TILE_ICON_OPTIONS,
  TILE_SLOTS,
  sanitizeHangingTilesConfig,
  sanitizeHeroBackgroundConfig,
  sanitizeHomeSections,
  sanitizeItSupportPartners,
  sanitizeTestimonials,
} from '../data/siteContentData';
import { TILE_ICONS } from './HangingTiles';
import { uploadHostedFile, uploadImageFile } from '../utils/imageUpload';
import { THEME_PRESETS, type ThemeCornerStyle } from '../utils/themeSystem';
import {
  isBiometricSupported,
  loginWithBiometricFingerprint,
} from '../utils/biometricAuth';

interface AdminPortalPageProps {
  onNavigateHome: () => void;
}

type AdminTab =
  | 'overview'
  | 'projects'
  | 'clients'
  | 'spotlight'
  | 'contacts'
  | 'internships'
  | 'idcards'
  | 'wings'
  | 'leadership'
  | 'settings'
  | 'content'
  | 'company'
  | 'products'
  | 'sitechrome'
  | 'theme'
  | 'accounts'
  | 'account-management';

interface AdminUser {
  id: number;
  email: string;
  name: string;
  role: string;
}

interface RawProjectRow {
  id: number;
  title: string;
  slug: string;
  category: string;
  client_name: string;
  challenge_desc: string;
  solution_desc: string;
  impact_desc: string;
  approach_desc: string | null;
  image_url: string | null;
  results_metrics: Record<string, unknown> | null;
}

interface RawWingRow {
  id: number;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  tech_stack: string[];
  features: string[];
  team_name: string;
  team_subtitle: string;
  team_purpose: string;
  team_achievements: string[];
}

interface RawLeaderRow {
  id: number;
  name: string;
  role: string;
  bio: string;
  image_url: string | null;
  member_group?: 'core' | 'management';
  social_links: {
    website?: string;
    handle?: string;
    focus?: string;
    quote?: string;
    customButtons?: CustomButtonSpec[];
  } | null;
}

interface RawContactRow {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  subject: string | null;
  message: string;
  status: string;
  created_at: string;
}

async function readFileAsDataUrl(file: File): Promise<string> {
  // Process + host: images compress small, documents chunk to Urban Cloud.
  return uploadHostedFile(file, { endpoint: '/api/admin/upload' });
}

function ImageUploadField({
  label,
  value,
  onChange,
  inputSurface,
  onNotify,
}: {
  label: string;
  value: string;
  onChange: (next: string) => void;
  inputSurface: string;
  onNotify: (msg: string) => void;
}) {
  return (
    <label className="block text-xs font-semibold">
      {label}
      <input
        value={value.startsWith('data:') ? '' : value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={value.startsWith('data:') ? 'Uploaded image (paste URL to replace)' : 'https://... or upload below'}
        className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${inputSurface}`}
      />
      <span className="mt-2 flex items-center gap-3">
        <span className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-slate-300 px-3 py-1 font-mono text-[11px] font-semibold dark:border-white/15">
          <Upload className="h-3.5 w-3.5" aria-hidden="true" />
          Upload image
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (!file) return;
              try {
                onChange(await uploadImageFile(file));
                onNotify('Image ready — save to publish.');
              } catch {
                onNotify('Image upload failed.');
              }
            }}
          />
        </span>
        {value && (
          <img
            src={value}
            alt=""
            className="h-10 w-14 rounded-md border border-slate-200 object-cover dark:border-white/10"
          />
        )}
      </span>
    </label>
  );
}

export function AdminPortalPage({ onNavigateHome }: AdminPortalPageProps) {
  const { refresh, themeDefaults } = useSiteData();

  const [portalDark, setPortalDark] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [user, setUser] = useState<AdminUser | null>(null);

  // Login form state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [activateMode, setActivateMode] = useState(false);
  const [referenceCode, setReferenceCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(() => {
    const code = new URLSearchParams(window.location.search).get('error');
    const messages: Record<string, string> = {
      'tecto-denied': 'Tecto ID sign-in was cancelled. You can try again or use email and password.',
      'tecto-not-enrolled':
        'This Tecto ID account is not enrolled in the Tectonic portal yet. Ask an admin to add you first.',
      'tecto-no-email': 'Your Tecto ID account has no email, so the portal cannot match your account.',
      'tecto-not-configured': 'Tecto ID sign-in is not configured yet. Use email and password.',
      'tecto-unavailable': 'Tecto ID is unreachable right now. Use email and password.',
      'tecto-state': 'That Tecto ID sign-in link expired. Please try again.',
      'tecto-failed': 'Tecto ID sign-in failed. Please try again.',
    };
    return code ? messages[code] || null : null;
  });
  const [loggingIn, setLoggingIn] = useState(false);
  const [tectoRedirecting, setTectoRedirecting] = useState(false);
  const [biometricSupported, setBiometricSupported] = useState(false);
  const [biometricLoggingIn, setBiometricLoggingIn] = useState(false);

  // Admin workspace state
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [loadingData, setLoadingData] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // DB Entities
  const [projects, setProjects] = useState<RawProjectRow[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<number | 'new'>('new');
  const [projForm, setProjForm] = useState({
    title: '',
    client_name: '',
    category: 'Software',
    challenge_desc: '',
    solution_desc: '',
    impact_desc: '',
    approach_desc: '',
    image_url: '',
    mobileScreenshot: '',
    mobileScreenshot2: '',
    pcScreenshot: '',
    liveUrl: '',
    previewNormalUrl: '',
    previewAdminUrl: '',
    docsUrl: '',
    repoUrl: '',
    architectureFileUrl: '',
    architectureFileName: '',
    customButtons: [] as CustomButtonSpec[],
  });

  const [clientsProfiles, setClientsProfiles] = useState<
    Record<
      string,
      {
        name?: string;
        location?: string;
        engagementType?: string;
        companyOverview?: string;
        whatWeBuilt?: string;
        deliverables?: string[];
        logoUrl?: string;
        websiteUrl?: string;
        customButtons?: CustomButtonSpec[];
      }
    >
  >({});
  const [selectedClientKey, setSelectedClientKey] = useState<string>('');
  const [clientsHidden, setClientsHidden] = useState<string[]>([]);
  const [newClientName, setNewClientName] = useState('');
  const [companyForm, setCompanyForm] = useState({
    eyebrow: '', headlinePrefix: '', headlineHighlight: '', lead: '', story: '',
    statsText: '', achievementsText: '', missionsText: '',
    city: '', country: '', coordinates: '', email: '', phone: '',
    facebook: '', linkedin: '', whatsapp: '',
  });
  const [roadmapItems, setRoadmapItems] = useState<
    { id: number; quarter: string; year: number; title: string; description: string; progress: number; status: string }[]
  >([]);
  const [tectoTokenInput, setTectoTokenInput] = useState('');
  const [urbanPinInput, setUrbanPinInput] = useState('');
  const [urbanPinStatus, setUrbanPinStatus] = useState<{ configured: boolean; source: string } | null>(null);
  const [tectoSecretInput, setTectoSecretInput] = useState('');
  const [tectoTokenStatus, setTectoTokenStatus] = useState<{
    configured: boolean;
    source: string;
    masked: string;
  } | null>(null);

  const [wings, setWings] = useState<RawWingRow[]>([]);
  const [wingsResources, setWingsResources] = useState<
    Record<
      string,
      {
        logoUrl?: string;
        websiteUrl?: string;
        docsUrl?: string;
        fileUrl?: string;
        fileName?: string;
        customButtons?: CustomButtonSpec[];
      }
    >
  >({});
  const [selectedWingId, setSelectedWingId] = useState<number | 'new'>(0);
  const [newWingForm, setNewWingForm] = useState({
    team_name: '',
    team_subtitle: '',
    team_purpose: '',
    tech_stack: 'TypeScript, Node.js',
    features: 'Custom Engineering, R&D',
  });

  const [leadership, setLeadership] = useState<RawLeaderRow[]>([]);
  const [newMemberForm, setNewMemberForm] = useState<{
    name: string;
    role: string;
    member_group: 'core' | 'management';
  }>({ name: '', role: '', member_group: 'management' });
  const [contacts, setContacts] = useState<RawContactRow[]>([]);
  const [contactSearch, setContactSearch] = useState('');
  const [contactFilter, setContactFilter] = useState<'All' | 'New' | 'Reviewed' | 'Archived'>('All');
  const [selectedContactId, setSelectedContactId] = useState<number | null>(null);
  const [dbCounts, setDbCounts] = useState({
    partners_count: 6,
    industries_count: 8,
    users_count: 4,
  });
  const [heroForm, setHeroForm] = useState<{
    tagline: string;
    description: string;
    customButtons: CustomButtonSpec[];
  }>({ tagline: '', description: '', customButtons: [] });

  const [productsForm, setProductsForm] = useState<SiteProduct[]>([]);
  const [navbarForm, setNavbarForm] = useState<NavbarConfig>(DEFAULT_NAVBAR_CONFIG);
  const [tilesForm, setTilesForm] = useState<HangingTilesConfig>(DEFAULT_HANGING_TILES_CONFIG);
  const [heroBackgroundForm, setHeroBackgroundForm] = useState<HeroBackgroundConfig>(
    DEFAULT_HERO_BACKGROUND_CONFIG,
  );
  const [customScriptForm, setCustomScriptForm] =
    useState<CustomScriptConfig>(DEFAULT_CUSTOM_SCRIPT_CONFIG);
  const [partnersForm, setPartnersForm] = useState<ItSupportPartner[]>([]);
  const [homeSectionsForm, setHomeSectionsForm] =
    useState<HomeSectionSetting[]>(DEFAULT_HOME_SECTIONS);
  const [testimonialsForm, setTestimonialsForm] = useState<Testimonial[]>([]);
  const [adminNotifications, setAdminNotifications] = useState<
    { id: number; title: string; body: string; is_read: boolean; created_at: string }[]
  >([]);

  const [themeForm, setThemeForm] = useState<{
    presetId: string;
    bg: string;
    accent: string;
    cornerStyle: ThemeCornerStyle;
    defaultHeroMode: 0 | 1 | 2;
    topBarBg: string;
    topBarText: string;
  }>({
    presetId: themeDefaults.presetId,
    bg: themeDefaults.bg,
    accent: themeDefaults.accent,
    cornerStyle: themeDefaults.cornerStyle,
    defaultHeroMode: themeDefaults.defaultHeroMode,
    topBarBg: themeDefaults.topBarBg || '#0B1220',
    topBarText: themeDefaults.topBarText || '#F8FAFC',
  });

  // Sync from server defaults ONLY when the form has no unsaved edits.
  // (Previously every bootstrap refresh overwrote the form, so picking a
  // different primary hero mode snapped back to the old one.)
  const themeFormRef = useRef(themeForm);
  themeFormRef.current = themeForm;
  const themeSyncedRef = useRef<string>('');
  useEffect(() => {
    const incoming = {
      presetId: themeDefaults.presetId,
      bg: themeDefaults.bg,
      accent: themeDefaults.accent,
      cornerStyle: themeDefaults.cornerStyle,
      defaultHeroMode: themeDefaults.defaultHeroMode,
      topBarBg: themeDefaults.topBarBg || '#0B1220',
      topBarText: themeDefaults.topBarText || '#F8FAFC',
    };
    const currentJson = JSON.stringify(themeFormRef.current);
    if (themeSyncedRef.current === '' || currentJson === themeSyncedRef.current) {
      setThemeForm(incoming);
      themeSyncedRef.current = JSON.stringify(incoming);
    }
  }, [themeDefaults]);

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((curr) => (curr === msg ? null : curr)), 2600);
  };

  const selectProjectForEdit = (p: RawProjectRow) => {
    const m = (p.results_metrics || {}) as Record<string, unknown>;
    setSelectedProjectId(p.id);
    setProjForm({
      title: p.title || '',
      client_name: p.client_name || '',
      category: p.category || 'Software',
      challenge_desc: p.challenge_desc || '',
      solution_desc: p.solution_desc || '',
      impact_desc: p.impact_desc || '',
      approach_desc: p.approach_desc || '',
      image_url: p.image_url || '',
      mobileScreenshot: String(m.mobileScreenshot || ''),
      mobileScreenshot2: String(m.mobileScreenshot2 || ''),
      pcScreenshot: String(m.pcScreenshot || ''),
      liveUrl: String(m.liveUrl || m.live || ''),
      previewNormalUrl: String(m.previewNormalUrl || ''),
      previewAdminUrl: String(m.previewAdminUrl || ''),
      docsUrl: String(m.docsUrl || m.docs || ''),
      repoUrl: String(m.repoUrl || m.githubUrl || ''),
      architectureFileUrl: String(m.architectureFileUrl || ''),
      architectureFileName: String(m.architectureFileName || ''),
      customButtons: Array.isArray(m.customButtons) ? (m.customButtons as CustomButtonSpec[]) : [],
    });
  };

  const resetProjectNew = () => {
    setSelectedProjectId('new');
    setProjForm({
      title: '',
      client_name: '',
      category: 'Software',
      challenge_desc: '',
      solution_desc: '',
      impact_desc: '',
      approach_desc: '',
      image_url: '',
      mobileScreenshot: '',
      mobileScreenshot2: '',
      pcScreenshot: '',
      liveUrl: '',
      previewNormalUrl: '',
      previewAdminUrl: '',
      docsUrl: '',
      repoUrl: '',
      architectureFileUrl: '',
      architectureFileName: '',
      customButtons: [],
    });
  };

  const loadAdminOverview = async () => {
    setLoadingData(true);
    try {
      const res = await fetch('/api/admin/overview', { credentials: 'include' });
      const json = await res.json();
      if (!res.ok || !json.ok) return;
      const d = json.data;
      setProjects(d.projects || []);
      if (d.projects?.length > 0) {
        const keep = d.projects.find((row: RawProjectRow) => row.id === selectedProjectId);
        selectProjectForEdit(keep || d.projects[0]);
      }
      setClientsProfiles(d.clientsProfiles || {});
      setClientsHidden(Array.isArray(d.clientsHidden) ? d.clientsHidden : []);
      if (!selectedClientKey && d.projects?.length > 0) {
        setSelectedClientKey(String(d.projects[0].client_name || '').toLowerCase());
      }
      setWings(d.wings || []);
      setWingsResources(d.wingsResources || {});
      if (d.wings?.length > 0 && !d.wings.some((w: RawWingRow) => w.id === selectedWingId)) {
        setSelectedWingId(d.wings[0].id);
      }
      setLeadership(d.leadership || []);
      setContacts(d.contacts || []);
      if (d.contacts?.length > 0) {
        setSelectedContactId(d.contacts[0].id);
      }
      if (d.counts) {
        setDbCounts(d.counts);
      }
      setHeroForm({
        tagline: d.hero?.tagline || '',
        description: d.hero?.description || '',
        customButtons: Array.isArray(d.hero?.customButtons) ? d.hero.customButtons : [],
      });
      setProductsForm(Array.isArray(d.products) ? (d.products as SiteProduct[]) : []);
      setNavbarForm(
        d.navbar && Array.isArray(d.navbar.links)
          ? (d.navbar as NavbarConfig)
          : DEFAULT_NAVBAR_CONFIG,
      );
      setTilesForm(sanitizeHangingTilesConfig(d.hangingTiles));
      setHeroBackgroundForm(sanitizeHeroBackgroundConfig(d.heroBackground));
      setPartnersForm(sanitizeItSupportPartners(d.itSupportPartners));
      setHomeSectionsForm(sanitizeHomeSections(d.homeSections));
      setTestimonialsForm(sanitizeTestimonials(d.testimonials));
      fetch('/api/admin/notifications', { credentials: 'include' })
        .then((res) => res.json())
        .then((json) => {
          if (json?.ok) setAdminNotifications(json.notifications || []);
        })
        .catch(() => undefined);
      setCustomScriptForm(
        d.customScript && typeof d.customScript === 'object'
          ? {
              enabled: d.customScript.enabled === true,
              code: typeof d.customScript.code === 'string' ? d.customScript.code : '',
            }
          : DEFAULT_CUSTOM_SCRIPT_CONFIG,
      );
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    isBiometricSupported().then(setBiometricSupported);
    (async () => {
      try {
        const res = await fetch('/api/auth/me', { credentials: 'include' });
        const json = await res.json();
        if (json.authenticated && json.user) {
          if (window.location.pathname === '/login') {
            const next = new URLSearchParams(window.location.search).get('next');
            if (next && next.startsWith('/') && next !== '/login') {
              window.location.assign(next);
              return;
            }
            if (json.user.role === 'intern') {
              window.location.assign('/intern');
              return;
            }
            // Admin already on /login: the portal lives here, stay put.
          }
          setUser(json.user);
          await loadAdminOverview();
        }
      } catch {
        // Not authenticated
      } finally {
        setCheckingAuth(false);
      }
    })();
  }, []);

  const refreshContacts = async (silent = false) => {
    try {
      const res = await fetch('/api/admin/contacts', { credentials: 'include' });
      const json = await res.json();
      if (res.ok && json.ok) {
        setContacts(json.contacts || []);
        if (!silent) notify('Inquiries refreshed');
      }
    } catch {
      // Ignore transient poll error
    }
  };

  useEffect(() => {
    if (!user || (activeTab !== 'contacts' && activeTab !== 'overview')) return;
    const id = window.setInterval(() => refreshContacts(true), 15000);
    return () => window.clearInterval(id);
  }, [user, activeTab]);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoggingIn(true);
    try {
      const endpoint = activateMode ? '/api/auth/intern-activate' : '/api/auth/login';
      const payload = activateMode
        ? { email, referenceCode, password }
        : { email, password };
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload),
      });
      const rawText = await res.text();
      let json: { ok?: boolean; error?: string; user?: AdminUser } | null = null;
      try {
        json = rawText ? JSON.parse(rawText) : null;
      } catch {
        json = null;
      }
      if (!res.ok || !json?.ok || !json.user) {
        setLoginError(
          json?.error ||
            `Authentication server returned HTTP ${res.status}. Check Vercel environment variables (DATABASE_URL / AUTH_SECRET) and function logs.`,
        );
        return;
      }
      setPassword('');
      if (window.location.pathname === '/login') {
        const next = new URLSearchParams(window.location.search).get('next');
        if (next && next.startsWith('/') && next !== '/login') {
          window.location.assign(next);
          return;
        }
        if (json.user.role === 'intern') {
          window.location.assign('/intern');
          return;
        }
        // Admin: portal is this page, no redirect (avoids reload loop).
      }
      setUser(json.user);
      if (json.user?.role !== 'intern') {
        await loadAdminOverview();
      }
    } catch {
      setLoginError('Unable to reach authentication server.');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    setUser(null);
  };

  const handleSaveProject = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const isNew = selectedProjectId === 'new';
      const url = isNew ? '/api/admin/projects' : `/api/admin/projects/${selectedProjectId}`;
      const method = isNew ? 'POST' : 'PUT';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(projForm),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) {
        notify(json?.error || `Failed to save project (HTTP ${res.status})`);
        return;
      }
      notify(isNew ? 'Project added to Neon DB' : 'Project updated');
      await loadAdminOverview();
      await refresh();
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProject = async () => {
    if (selectedProjectId === 'new') return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/projects/${selectedProjectId}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.ok) {
        notify('Project deleted');
        resetProjectNew();
        await loadAdminOverview();
        await refresh();
      } else {
        notify(json?.error || `Failed to delete project (HTTP ${res.status})`);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleProjectFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readFileAsDataUrl(file);
      setProjForm((prev) => ({
        ...prev,
        architectureFileUrl: dataUrl,
        architectureFileName: file.name,
      }));
      notify(`Attached ${file.name}`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'File upload error');
    }
  };

  const saveClients = async (
    profiles: typeof clientsProfiles,
    hidden: string[],
    message: string,
  ) => {
    setSaving(true);
    try {
      const res = await fetch('/api/admin/clients', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ profiles, hidden }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.ok) {
        setClientsProfiles(json.clientsProfiles || profiles);
        setClientsHidden(json.clientsHidden || hidden);
        notify(message);
        await refresh();
        return true;
      }
      notify(json?.error || `Failed to save clients (HTTP ${res.status})`);
      return false;
    } catch {
      notify('Could not reach the server to save clients.');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleSaveClients = () => saveClients(clientsProfiles, clientsHidden, 'Client profile saved');

  const loadCompanyForm = async () => {
    const res = await fetch('/api/admin/company', { credentials: 'include' });
    const json = await res.json().catch(() => null);
    if (!res.ok || !json?.ok) return;
    const c = json.company?.content || {};
    const contact = json.contact || {};
    setCompanyForm({
      eyebrow: c.hero?.badge || '',
      headlinePrefix: c.hero?.title?.prefix || '',
      headlineHighlight: c.hero?.title?.highlight || '',
      lead: c.hero?.description || '',
      story: [c.mission?.text1, c.mission?.highlight, c.mission?.text2].filter(Boolean).join(' '),
      statsText: (c.stats || []).map((x: any) => `${x.label} | ${x.value}`).join('\n'),
      achievementsText: (json.company?.achievements || [])
        .map((x: any) => `${x.title} | ${x.issuer} | ${x.year}`).join('\n'),
      missionsText: (json.missions || []).map((m: any) => `${m.title} | ${m.description || ''}`).join('\n'),
      city: contact.address?.street || '',
      country: contact.address?.sector || '',
      coordinates: contact.address?.coordinates || '',
      email: contact.contact?.email || '',
      phone: contact.contact?.phone || '',
      facebook: contact.socials?.facebook || '',
      linkedin: contact.socials?.linkedin || '',
      whatsapp: contact.socials?.whatsapp || '',
    });
    setRoadmapItems(json.roadmap || []);
  };

  const handleSaveCompany = async () => {
    setSaving(true);
    try {
      const parseLines = (text: string) =>
        text.split('\n').map((l) => l.split('|').map((x) => x.trim())).filter((parts) => parts[0]);
      const res = await fetch('/api/admin/company', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          ...companyForm,
          stats: parseLines(companyForm.statsText).map(([label, value]) => ({ label, value: value || '' })),
          achievements: parseLines(companyForm.achievementsText).map(([title, issuer, year]) => ({ title, issuer: issuer || '', year: year || '' })),
          missions: parseLines(companyForm.missionsText).map(([title, description]) => ({ title, description: description || '' })),
        }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.ok) {
        notify('Company & contact saved');
        await refresh();
      } else notify(json?.error || 'Failed to save company content');
    } finally { setSaving(false); }
  };

  const loadTectoTokenStatus = async () => {
    const res = await fetch('/api/admin/tecto-token', { credentials: 'include' });
    const json = await res.json().catch(() => null);
    if (res.ok && json?.ok) setTectoTokenStatus(json);
  };

  const handleSaveTectoToken = async () => {
    const token = tectoTokenInput.trim();
    if (!token) return;
    setSaving(true);
    try {
      const res = await fetch('/api/admin/tecto-token', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ token }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.ok) {
        setTectoTokenInput('');
        notify(`Tecto ID token saved & verified${json.verifiedAs ? ` (${json.verifiedAs})` : ''}`);
        await loadTectoTokenStatus();
      } else {
        notify(json?.error || 'Failed to save token');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleAddClient = async (e: FormEvent) => {
    e.preventDefault();
    const name = newClientName.trim();
    if (!name) return;
    const key = name.toLowerCase();
    const profiles = {
      ...clientsProfiles,
      [key]: { ...(clientsProfiles[key] || {}), name },
    };
    const hidden = clientsHidden.filter((h) => h.toLowerCase() !== key);
    if (await saveClients(profiles, hidden, `Client ${name} added`)) {
      setNewClientName('');
      setSelectedClientKey(key);
    }
  };

  const handleDeleteClient = async (name: string) => {
    const key = name.toLowerCase();
    const projectCount = projects.filter(
      (row) => (row.client_name || '').trim().toLowerCase() === key,
    ).length;
    const warning =
      projectCount > 0
        ? `Remove "${name}" from the public site? Their ${projectCount} project(s) stay in Projects but the client will no longer appear under Clients.`
        : `Delete client "${name}"?`;
    if (!window.confirm(warning)) return;
    const profiles = { ...clientsProfiles };
    delete profiles[key];
    const hidden = [...new Set([...clientsHidden, key])];
    if (await saveClients(profiles, hidden, `Client ${name} removed`)) {
      setSelectedClientKey('');
    }
  };

  const handleRestoreClient = async (name: string) => {
    const key = name.toLowerCase();
    const hidden = clientsHidden.filter((h) => h.toLowerCase() !== key);
    await saveClients(clientsProfiles, hidden, `Client ${name} restored`);
  };

  const handleSaveWing = async (wing: RawWingRow) => {
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/wings/${wing.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          ...wing,
          resources: wingsResources[wing.slug] || {},
          customButtons: wingsResources[wing.slug]?.customButtons || [],
        }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.ok) {
        notify(`${wing.team_name || wing.name} updated`);
        await refresh();
      } else {
        notify(json?.error || `Failed to save wing (HTTP ${res.status})`);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleCreateWing = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/admin/wings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          team_name: newWingForm.team_name,
          team_subtitle: newWingForm.team_subtitle,
          team_purpose: newWingForm.team_purpose,
          tech_stack: newWingForm.tech_stack
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          features: newWingForm.features
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
        }),
      });
      const json = await res.json();
      if (res.ok && json.ok) {
        notify(`Created wing ${newWingForm.team_name}`);
        setNewWingForm({
          team_name: '',
          team_subtitle: '',
          team_purpose: '',
          tech_stack: 'TypeScript, Node.js',
          features: 'Custom Engineering, R&D',
        });
        await loadAdminOverview();
        await refresh();
      } else {
        notify(json.error || 'Failed to create wing');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteWing = async (id: number) => {
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/wings/${id}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      if (res.ok) {
        notify('Wing deleted');
        await loadAdminOverview();
        await refresh();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleSaveLeader = async (member: RawLeaderRow) => {
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/leadership/${member.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          name: member.name,
          role: member.role,
          bio: member.bio,
          image_url: member.image_url || '',
          member_group: member.member_group || 'core',
          website: member.social_links?.website || '',
          handle: member.social_links?.handle || '',
          focus: member.social_links?.focus || '',
          quote: member.social_links?.quote || '',
          customButtons: member.social_links?.customButtons || [],
        }),
      });
      if (res.ok) {
        notify(`${member.name} updated`);
        await refresh();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleAddMember = async () => {
    if (!newMemberForm.name.trim() || !newMemberForm.role.trim()) {
      notify('Name and role are required');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/admin/leadership', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(newMemberForm),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        notify(`${newMemberForm.name} added to ${newMemberForm.member_group === 'management' ? 'Management' : 'Core Members'}`);
        setNewMemberForm({ name: '', role: '', member_group: 'management' });
        await loadAdminOverview();
        await refresh();
      } else {
        notify(json.error || 'Failed to add member');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteMember = async (member: RawLeaderRow) => {
    if (!window.confirm(`Delete ${member.name} from Management? This cannot be undone.`)) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/leadership/${member.id}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        notify(`${member.name} deleted`);
        await loadAdminOverview();
        await refresh();
      } else {
        notify(json.error || 'Failed to delete member');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleSaveHero = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/admin/settings/hero', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(heroForm),
      });
      if (res.ok) {
        notify('Hero settings updated');
        await refresh();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleSaveThemeDefaults = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/admin/settings/theme', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(themeForm),
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.themeDefaults) {
        const saved = {
          presetId: json.themeDefaults.presetId,
          bg: json.themeDefaults.bg,
          accent: json.themeDefaults.accent,
          cornerStyle: json.themeDefaults.cornerStyle,
          defaultHeroMode: json.themeDefaults.defaultHeroMode,
          topBarBg: json.themeDefaults.topBarBg || '#0B1220',
          topBarText: json.themeDefaults.topBarText || '#F8FAFC',
        };
        setThemeForm(saved);
        themeSyncedRef.current = JSON.stringify(saved);
        notify('Primary theme & hero mode defaults saved');
        await refresh();
      } else {
        notify(json?.error || 'Could not save theme defaults — try again');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleSaveProducts = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/admin/products', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ products: productsForm }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.ok) {
        setProductsForm(Array.isArray(json.products) ? json.products : productsForm);
        notify('Products saved');
        await refresh();
      } else {
        notify('Could not save products');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleSaveNavbar = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/admin/settings/navbar', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(navbarForm),
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.ok) {
        if (json.navbar) setNavbarForm(json.navbar as NavbarConfig);
        notify('Navbar saved');
        await refresh();
      } else {
        notify('Could not save navbar');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleTileLogoFile = (slotId: string, file: File | null) => {
    if (!file) return;
    const applyLogo = (dataUrl: string) => {
      if (dataUrl.length > 260_000) {
        notify('Logo could not be processed — use a transparent PNG/WebP/SVG');
        return;
      }
      setTilesForm((prev) => ({
        ...prev,
        logos: { ...(prev.logos || {}), [slotId]: dataUrl },
      }));
    };
    if (file.type === 'image/svg+xml') {
      const reader = new FileReader();
      reader.onload = () => applyLogo(String(reader.result || ''));
      reader.readAsDataURL(file);
      return;
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const max = 256;
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      applyLogo(canvas.toDataURL('image/png'));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      notify('Could not read that logo file');
    };
    img.src = url;
  };

  const handleSaveHangingTiles = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/admin/settings/hanging-tiles', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(tilesForm),
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.ok) {
        if (json.hangingTiles) setTilesForm(sanitizeHangingTilesConfig(json.hangingTiles));
        notify('Hero tiles saved');
        await refresh();
      } else {
        notify('Could not save hero tiles');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleSaveHeroBackground = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/admin/settings/hero-background', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(heroBackgroundForm),
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.ok) {
        if (json.heroBackground) {
          setHeroBackgroundForm(sanitizeHeroBackgroundConfig(json.heroBackground));
        }
        notify(
          heroBackgroundForm.enabled
            ? 'Hero background animation saved and ON'
            : 'Hero background animation saved (OFF)',
        );
        await refresh();
      } else {
        notify('Could not save hero background animation');
      }
    } finally {
      setSaving(false);
    }
  };

  const handlePartnerLogoFile = (index: number, file: File | null) => {
    if (!file) return;
    const applyLogo = (dataUrl: string) => {
      if (dataUrl.length > 260_000) {
        notify('Logo could not be processed — use a transparent PNG/WebP/SVG');
        return;
      }
      setPartnersForm((prev) =>
        prev.map((partner, i) => (i === index ? { ...partner, logoSrc: dataUrl } : partner)),
      );
    };
    if (file.type === 'image/svg+xml') {
      const reader = new FileReader();
      reader.onload = () => applyLogo(String(reader.result || ''));
      reader.readAsDataURL(file);
      return;
    }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const max = 512;
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      applyLogo(canvas.toDataURL('image/png'));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      notify('Could not read that logo file');
    };
    img.src = url;
  };

  const handleSavePartners = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/admin/settings/it-support-partners', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ partners: partnersForm }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.ok) {
        setPartnersForm(sanitizeItSupportPartners(json.itSupportPartners));
        notify('IT support partners saved');
        await refresh();
      } else {
        notify('Could not save IT support partners');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleSaveTestimonials = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/admin/settings/testimonials', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ testimonials: testimonialsForm }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.ok) {
        setTestimonialsForm(sanitizeTestimonials(json.testimonials));
        notify('Testimonials saved');
        await refresh();
      } else {
        notify('Could not save testimonials');
      }
    } finally {
      setSaving(false);
    }
  };

  const moveHomeSection = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= homeSectionsForm.length) return;
    const next = [...homeSectionsForm];
    [next[index], next[target]] = [next[target], next[index]];
    setHomeSectionsForm(next);
  };

  const handleSaveHomeSections = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/admin/settings/home-sections', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ sections: homeSectionsForm }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.ok) {
        setHomeSectionsForm(sanitizeHomeSections(json.homeSections));
        notify('Homepage sections saved');
        await refresh();
      } else {
        notify('Could not save homepage sections');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleSaveCustomScript = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/admin/settings/custom-script', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(customScriptForm),
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.ok) {
        if (json.customScript) setCustomScriptForm(json.customScript as CustomScriptConfig);
        notify(
          customScriptForm.enabled
            ? 'Custom script saved and ON'
            : 'Custom script saved (OFF)',
        );
        await refresh();
      } else {
        notify('Could not save custom script');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateContactStatus = async (id: number, status: 'New' | 'Reviewed' | 'Archived') => {
    const res = await fetch(`/api/admin/contacts/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ status }),
    });
    const json = await res.json();
    if (res.ok && json.ok) {
      setContacts((prev) => prev.map((c) => (c.id === id ? json.contact : c)));
      notify(`Marked as ${status}`);
    }
  };

  const handleDeleteContact = async (id: number) => {
    const res = await fetch(`/api/admin/contacts/${id}`, {
      method: 'DELETE',
      credentials: 'include',
    });
    if (res.ok) {
      setContacts((prev) => prev.filter((c) => c.id !== id));
      if (selectedContactId === id) setSelectedContactId(null);
      notify('Submission deleted');
    }
  };

  const handleBiometricLogin = async () => {
    setLoginError(null);
    setBiometricLoggingIn(true);
    try {
      const res = await loginWithBiometricFingerprint(email);
      if (!res.ok || !res.user) {
        setLoginError(res.error || 'Fingerprint authentication failed.');
        return;
      }
      setUser(res.user);
      if (res.user.role === 'admin') {
        await loadAdminOverview();
      }
    } finally {
      setBiometricLoggingIn(false);
    }
  };

  // ─── LOGIN PORTAL SCREEN ───────────────────────────────────────────────────
  if (checkingAuth) {
    return (
      <TectonicInlineLoader
        fullScreen
        isDark={portalDark}
        label="Verifying Portal Session"
      />
    );
  }

  if (!user) {
    return (
      <div
        className={`relative flex min-h-screen flex-col items-center justify-center px-4 py-12 transition-colors duration-300 ${
          portalDark
            ? 'bg-[radial-gradient(circle_at_25%_20%,#0a1828_0%,#060911_65%)] text-white'
            : 'bg-[radial-gradient(circle_at_70%_25%,#f4f8fb_0%,#f8fafc_60%)] text-[#0F172A]'
        }`}
      >
        <button
          type="button"
          onClick={() => setPortalDark((d) => !d)}
          aria-label={portalDark ? 'Switch portal to light mode' : 'Switch portal to dark mode'}
          className={`fixed top-5 right-5 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border transition-colors ${
            portalDark
              ? 'border-white/15 bg-white/5 text-amber-300 hover:bg-white/10'
              : 'border-slate-200 bg-white text-amber-500 shadow-xs hover:bg-slate-50'
          }`}
        >
          {portalDark ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
        </button>

        <div className="w-full max-w-[390px]">
          <button
            type="button"
            onClick={onNavigateHome}
            className={`mb-4 inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium transition-colors ${
              portalDark
                ? 'text-slate-400 hover:text-white'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Home</span>
          </button>

          <div
            className={`rounded-2xl border p-7 transition-all sm:p-8 ${
              portalDark
                ? 'border-white/10 bg-[#0D1017]/95 shadow-[0_24px_60px_rgba(0,0,0,0.65)]'
                : 'border-slate-200/80 bg-white shadow-[0_20px_50px_rgba(15,23,42,0.08)]'
            }`}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold tracking-tight">Portal</h1>
                <div className="mt-1.5 h-[2px] w-10 rounded-full bg-teal-400" />
              </div>
              <TectonicBrandLogo variant="compact" inverted={portalDark} />
            </div>

            <p className={`mt-4 text-xs ${portalDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Secure authentication required
            </p>

            {!activateMode && (
              <>
                <a
                  href={`/api/auth/tecto/login${window.location.search.includes('next=') ? window.location.search : ''}`}
                  aria-disabled={tectoRedirecting}
                  onClick={(e) => {
                    if (tectoRedirecting) {
                      e.preventDefault();
                      return;
                    }
                    setTectoRedirecting(true);
                  }}
                  className={`relative mt-6 flex min-h-[46px] w-full items-center justify-center gap-2.5 overflow-hidden rounded-xl border px-4 py-2.5 text-xs font-semibold transition-all duration-300 active:scale-[0.98] ${
                    tectoRedirecting ? 'pointer-events-none cursor-wait' : ''
                  } ${
                    portalDark
                      ? 'border-teal-400/40 bg-teal-400/10 text-teal-200 hover:bg-teal-400/20'
                      : 'border-teal-700/30 bg-[#E6F7F5] text-[#0B4F47] hover:bg-[#D5F3EF]'
                  }`}
                >
                  {tectoRedirecting ? (
                    <>
                      <span
                        aria-hidden="true"
                        className="h-5 w-5 shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent"
                      />
                      <span className="animate-pulse">Continuing to Tecto ID…</span>
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-0 bottom-0 h-[3px] origin-left animate-[tecto-progress_1.2s_ease-out_forwards] bg-gradient-to-r from-teal-400 via-sky-400 to-violet-500"
                      />
                      <style>{`@keyframes tecto-progress{from{transform:scaleX(0)}to{transform:scaleX(1)}}`}</style>
                    </>
                  ) : (
                    <>
                      <img
                        src="/tecto-id-logo.svg"
                        alt=""
                        aria-hidden="true"
                        className="h-6 w-6 shrink-0"
                      />
                      Continue with Tecto ID
                    </>
                  )}
                </a>
                <div
                  className={`mt-5 flex items-center gap-3 font-mono text-[10px] tracking-[0.12em] uppercase ${
                    portalDark ? 'text-slate-500' : 'text-slate-400'
                  }`}
                >
                  <span className={`h-px flex-1 ${portalDark ? 'bg-white/10' : 'bg-slate-200'}`} />
                  or with email
                  <span className={`h-px flex-1 ${portalDark ? 'bg-white/10' : 'bg-slate-200'}`} />
                </div>
              </>
            )}

            <form onSubmit={handleLogin} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="portal-email"
                  className={`block font-mono text-[10px] font-semibold tracking-[0.08em] uppercase ${
                    portalDark ? 'text-slate-400' : 'text-slate-500'
                  }`}
                >
                  Email
                </label>
                <div
                  className={`mt-1.5 flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 transition-colors ${
                    portalDark
                      ? 'border-white/10 bg-white/[0.04] focus-within:border-teal-400/60'
                      : 'border-slate-200 bg-slate-50/70 focus-within:border-slate-400 focus-within:bg-white'
                  }`}
                >
                  <User className="h-4 w-4 shrink-0 opacity-45" aria-hidden="true" />
                  <input
                    id="portal-email"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder="you@company.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="tc-login-field w-full border-0 bg-transparent text-sm outline-none focus:border-0 focus:outline-none focus-visible:outline-none"
                  />
                </div>
              </div>

              {activateMode && (
                <div>
                  <label
                    htmlFor="portal-ref"
                    className={`block font-mono text-[10px] font-semibold tracking-[0.08em] uppercase ${
                      portalDark ? 'text-slate-400' : 'text-slate-500'
                    }`}
                  >
                    Admission Reference Code
                  </label>
                  <div
                    className={`mt-1.5 flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 transition-colors ${
                      portalDark
                        ? 'border-white/10 bg-white/[0.04] focus-within:border-teal-400/60'
                        : 'border-slate-200 bg-slate-50/70 focus-within:border-slate-400 focus-within:bg-white'
                    }`}
                  >
                    <GraduationCap className="h-4 w-4 shrink-0 opacity-45" aria-hidden="true" />
                    <input
                      id="portal-ref"
                      type="text"
                      required
                      placeholder="INT-2026-1234"
                      value={referenceCode}
                      onChange={(e) => setReferenceCode(e.target.value)}
                      className="tc-login-field w-full border-0 bg-transparent font-mono text-sm uppercase outline-none focus:border-0 focus:outline-none focus-visible:outline-none"
                    />
                  </div>
                </div>
              )}

              <div>
                <label
                  htmlFor="portal-password"
                  className={`block font-mono text-[10px] font-semibold tracking-[0.08em] uppercase ${
                    portalDark ? 'text-slate-400' : 'text-slate-500'
                  }`}
                >
                  {activateMode ? 'Create Your Password' : 'Password'}
                </label>
                <div
                  className={`mt-1.5 flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 transition-colors ${
                    portalDark
                      ? 'border-white/10 bg-white/[0.04] focus-within:border-teal-400/60'
                      : 'border-slate-200 bg-slate-50/70 focus-within:border-slate-400 focus-within:bg-white'
                  }`}
                >
                  <Lock className="h-4 w-4 shrink-0 opacity-45" aria-hidden="true" />
                  <input
                    id="portal-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="tc-login-field w-full border-0 bg-transparent text-sm outline-none focus:border-0 focus:outline-none focus-visible:outline-none"
                  />
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showPassword}
                    className="tc-login-field -my-2 -mr-2 flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full opacity-50 transition-opacity hover:opacity-100 focus-visible:outline-none"
                  >
                    {showPassword ? (
                      <EyeOff className="pointer-events-none h-4 w-4" />
                    ) : (
                      <Eye className="pointer-events-none h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              {loginError && (
                <p role="alert" className="text-xs font-medium text-rose-500">
                  {loginError}
                </p>
              )}

              <button
                type="submit"
                disabled={loggingIn || checkingAuth}
                className={`mt-2 flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold text-white transition-all disabled:opacity-60 ${
                  portalDark
                    ? 'border border-white/10 bg-[#151B26] shadow-[0_8px_24px_rgba(45,212,191,0.16)] hover:bg-[#1B2332]'
                    : 'bg-[#0B1220] hover:bg-[#162136]'
                }`}
              >
                <span>
                  {checkingAuth
                    ? 'Checking Session...'
                    : loggingIn
                      ? 'Authenticating...'
                      : activateMode
                        ? 'Activate & Enter Portal'
                        : 'Authenticate'}
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-teal-400" aria-hidden="true" />
              </button>

              {biometricSupported && !activateMode && (
                <button
                  type="button"
                  onClick={handleBiometricLogin}
                  disabled={biometricLoggingIn || loggingIn}
                  className={`flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold transition-all disabled:opacity-60 ${
                    portalDark
                      ? 'border-teal-500/35 bg-teal-500/10 text-teal-300 hover:bg-teal-500/20'
                      : 'border-teal-600/25 bg-[#E6F7F5] text-[#0F766E] hover:bg-[#D5F3EF]'
                  }`}
                >
                  <Fingerprint className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {biometricLoggingIn ? 'Waiting for Fingerprint...' : 'Sign in with Fingerprint'}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setActivateMode((m) => !m);
                  setLoginError(null);
                }}
                className={`w-full cursor-pointer pt-1 text-center font-mono text-[10.5px] transition-colors ${
                  portalDark
                    ? 'text-teal-400/85 hover:text-teal-300'
                    : 'text-slate-500 hover:text-[#0F766E]'
                }`}
              >
                {activateMode
                  ? 'Already have credentials? Sign In'
                  : 'Approved Intern? Set / Generate Password'}
              </button>
            </form>

            <div
              className={`mt-5 flex items-center justify-between border-t pt-4 text-[11px] ${
                portalDark ? 'border-white/10' : 'border-slate-200'
              }`}
            >
              <a
                href="/internship"
                className={`inline-flex items-center gap-1.5 font-semibold ${
                  portalDark ? 'text-teal-300 hover:text-teal-200' : 'text-teal-700 hover:text-teal-800'
                }`}
              >
                <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
                Apply for internship
              </a>
              <span className={portalDark ? 'text-slate-500' : 'text-slate-400'}>
                Admins & interns, one door
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ─── INTERN / TEAM MEMBER PORTAL ───────────────────────────────────────────
  if (user.role === 'intern') {
    return (
      <InternWorkspace
        onNavigateHome={onNavigateHome}
        onLogout={handleLogout}
        portalDark={portalDark}
        onToggleDark={() => setPortalDark((d) => !d)}
      />
    );
  }

  // ─── DERIVED ADMIN STATE & DESIGN TOKENS ───────────────────────────────────
  const activeWing = wings.find((w) => w.id === selectedWingId) || wings[0];
  const uniqueClients = Array.from(
    new Map(
      [
        ...projects.map((p) => (p.client_name || '').trim()),
        ...Object.values(clientsProfiles).map((profile) => (profile.name || '').trim()),
      ]
        .filter(Boolean)
        .map((name) => [name.toLowerCase(), name] as const),
    ).values(),
  ).sort((a, b) => {
    const aHidden = clientsHidden.includes(a.toLowerCase()) ? 1 : 0;
    const bHidden = clientsHidden.includes(b.toLowerCase()) ? 1 : 0;
    return aHidden - bHidden || a.localeCompare(b);
  });
  const currentClientProfile = clientsProfiles[selectedClientKey.toLowerCase()] || {};

  const newContactsCount = contacts.filter((c) => (c.status || 'New') === 'New').length;
  const filteredContacts = contacts.filter((c) => {
    const statusOk = contactFilter === 'All' || (c.status || 'New') === contactFilter;
    const q = contactSearch.trim().toLowerCase();
    const searchOk =
      !q ||
      c.name.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      (c.subject || '').toLowerCase().includes(q) ||
      c.message.toLowerCase().includes(q);
    return statusOk && searchOk;
  });
  const activeContact =
    filteredContacts.find((c) => c.id === selectedContactId) || filteredContacts[0] || null;

  const totalManagedEntities =
    projects.length +
    wings.length +
    leadership.length +
    dbCounts.partners_count +
    dbCounts.industries_count;

  const pageBg = portalDark
    ? 'bg-[#070B12] text-slate-100'
    : 'bg-[#F5F7FA] text-[#0F172A]';
  const cardSurface = portalDark
    ? 'border-white/10 bg-[#0E131D] text-slate-100 shadow-[0_18px_40px_rgba(0,0,0,0.45)]'
    : 'border-slate-200/85 bg-white text-[#0F172A] shadow-[0_12px_34px_rgba(15,23,42,0.05)]';
  const subSurface = portalDark
    ? 'border-white/10 bg-white/[0.03]'
    : 'border-slate-200/80 bg-[#F8FAFC]';
  const inputSurface = portalDark
    ? 'border-white/12 bg-[#141A26] text-white placeholder:text-slate-500'
    : 'border-slate-200 bg-white text-[#0F172A] placeholder:text-slate-400';

  const navGroups: {
    group: string;
    dotColor: string;
    items: { id: AdminTab; label: string; icon: typeof LayoutGrid; badgeDot?: boolean }[];
  }[] = [
    {
      group: 'CORE',
      dotColor: 'bg-teal-400',
      items: [
        { id: 'overview', label: 'Overview', icon: LayoutGrid },
        { id: 'contacts', label: 'Inquiries', icon: Mail, badgeDot: newContactsCount > 0 },
      ],
    },
    {
      group: 'PORTFOLIO',
      dotColor: 'bg-sky-400',
      items: [
        { id: 'products', label: 'Products', icon: ShoppingBag },
        { id: 'projects', label: 'Projects', icon: Briefcase },
        { id: 'clients', label: 'Clients', icon: Building2 },
        { id: 'wings', label: 'Wings', icon: Layers },
        { id: 'spotlight', label: 'Spotlight', icon: Newspaper },
      ],
    },
    {
      group: 'PEOPLE & PROGRAMS',
      dotColor: 'bg-violet-400',
      items: [
        { id: 'internships', label: 'Internships', icon: GraduationCap },
        { id: 'idcards', label: 'ID Cards', icon: IdCard },
        { id: 'leadership', label: 'Operatives', icon: Users },
        { id: 'company', label: 'Company & Contact', icon: Building2 },
      ],
    },
    {
      group: 'SITE & COPY',
      dotColor: 'bg-emerald-400',
      items: [
        { id: 'content', label: 'Home, Navbar & Script', icon: Sparkles },
        { id: 'theme', label: 'Theme & Defaults', icon: Palette },
        { id: 'settings', label: 'System Settings & Accounts', icon: Shield },
      ],
    },
  ];

  const tabMeta: Record<AdminTab, { title: string; icon: typeof LayoutGrid }> = {
    overview: { title: 'Overview', icon: LayoutGrid },
    projects: { title: 'Projects', icon: Briefcase },
    clients: { title: 'Clients', icon: Building2 },
    spotlight: { title: 'Spotlight — Press & Stories', icon: Newspaper },
    contacts: { title: 'Inquiries', icon: Mail },
    internships: { title: 'Internships & Cohorts', icon: GraduationCap },
    idcards: { title: 'ID Cards — Verified Profiles', icon: IdCard },
    wings: { title: 'Wings', icon: Layers },
    leadership: { title: 'Operatives', icon: Users },
    'account-management': { title: 'Account Management', icon: Shield },
    settings: { title: 'System Settings & Accounts', icon: Shield },
    content: { title: 'Home, Navbar & Script', icon: Sparkles },
    company: { title: 'Company & Contact', icon: Building2 },
    products: { title: 'Products', icon: ShoppingBag },
    sitechrome: { title: 'Navbar, Tiles & Script', icon: Menu },
    theme: { title: 'Primary Theme & Defaults', icon: Palette },
    accounts: { title: 'My Account & Biometrics', icon: Fingerprint },
  };

  const ActiveHeaderIcon = tabMeta[activeTab].icon;

  const selectTab = (tab: AdminTab) => {
    setActiveTab(tab);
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
        aria-label="Admin sidebar"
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
                const isActive = activeTab === item.id;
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
                    {!collapsed && item.badgeDot && (
                      <span
                        aria-label={`${newContactsCount} unread inquiries`}
                        className="h-2 w-2 shrink-0 rounded-full bg-rose-500"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}

        {/* Public Live Site Segment */}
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
            onClick={() => setPortalDark((d) => !d)}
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
            onClick={handleLogout}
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

        {!collapsed && (
          <div className="truncate text-center font-mono text-[10px] text-slate-400">
            v1.0.0 · {user.name}
          </div>
        )}
      </div>
    </div>
  );

  // ─── AUTHENTICATED ADMIN DASHBOARD SHELL ───────────────────────────────────
  return (
    <div className={`min-h-screen transition-colors duration-200 ${pageBg}`}>
      {/* Mobile Top Bar (< lg) */}
      <header
        className={`sticky top-0 z-30 flex items-center justify-between border-b px-4 py-3 backdrop-blur-md lg:hidden ${
          portalDark ? 'border-white/10 bg-[#070B12]/90' : 'border-slate-200/80 bg-white/90'
        }`}
      >
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileDrawerOpen(true)}
            aria-label="Open admin menu"
            className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border ${
              portalDark ? 'border-white/12 bg-white/5' : 'border-slate-200 bg-slate-50'
            }`}
          >
            <Menu className="h-4 w-4" />
          </button>
          <TectonicBrandLogo variant="compact" inverted={portalDark} />
        </div>

        <div className="flex items-center gap-2">
          {newContactsCount > 0 && (
            <button
              type="button"
              onClick={() => selectTab('contacts')}
              className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/15 px-2.5 py-1 font-mono text-[10px] font-semibold text-rose-500"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
              <span>{newContactsCount} New</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setPortalDark((d) => !d)}
            aria-label="Toggle dark mode"
            className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border ${
              portalDark ? 'border-white/12 bg-white/5 text-amber-300' : 'border-slate-200 bg-slate-50 text-amber-500'
            }`}
          >
            {portalDark ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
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
                  {tabMeta[activeTab].title}
                </h1>
                <div className="mt-0.5 h-[2px] w-7 rounded-full bg-teal-400" />
              </div>
            </div>

            {activeTab !== 'overview' && (
              <button
                type="button"
                onClick={() => selectTab('overview')}
                className={`inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1 font-mono text-[11px] font-semibold ${subSurface}`}
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Overview</span>
              </button>
            )}
          </div>

          {/* Main Elevated Container */}
          <div className={`rounded-2xl border p-4 sm:p-6 ${cardSurface}`}>
            {loadingData ? (
              <TectonicInlineLoader isDark={portalDark} label="Syncing Workspace" />
            ) : (
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.16, ease: 'easeOut' }}
              >
                {/* ─── 1. OVERVIEW DASHBOARD (Matches Screenshot) ─────────── */}
                {activeTab === 'overview' && (
                  <div className="space-y-5">
                    {/* 8 KPI Cards (2-col mobile, 4-col desktop) */}
                    <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                      {[
                        {
                          label: 'WINGS',
                          value: wings.length,
                          icon: Layers,
                          tint: 'bg-cyan-500/12 text-cyan-600',
                          onClick: () => selectTab('wings'),
                        },
                        {
                          label: 'PROJECTS',
                          value: projects.length,
                          icon: Briefcase,
                          tint: 'bg-purple-500/12 text-purple-600',
                          onClick: () => selectTab('projects'),
                        },
                        {
                          label: 'TEAM MEMBERS',
                          value: leadership.length,
                          icon: Users,
                          tint: 'bg-emerald-500/12 text-emerald-600',
                          onClick: () => selectTab('leadership'),
                        },
                        {
                          label: 'PARTNERS',
                          value: dbCounts.partners_count,
                          icon: Globe,
                          tint: 'bg-amber-500/12 text-amber-600',
                          onClick: () => selectTab('clients'),
                        },
                        {
                          label: 'CLIENTS',
                          value: uniqueClients.length,
                          icon: Building2,
                          tint: 'bg-cyan-500/12 text-cyan-600',
                          onClick: () => selectTab('clients'),
                        },
                        {
                          label: 'INDUSTRIES',
                          value: dbCounts.industries_count,
                          icon: Activity,
                          tint: 'bg-purple-500/12 text-purple-600',
                          onClick: () => selectTab('clients'),
                        },
                        {
                          label: 'INQUIRIES',
                          value: contacts.length,
                          icon: Mail,
                          tint: 'bg-emerald-500/12 text-emerald-600',
                          onClick: () => selectTab('contacts'),
                        },
                        {
                          label: 'ADMIN USERS',
                          value: dbCounts.users_count,
                          icon: Shield,
                          tint: 'bg-amber-500/12 text-amber-600',
                          onClick: () => selectTab('leadership'),
                        },
                      ].map((kpi) => {
                        const KpiIcon = kpi.icon;
                        return (
                          <button
                            key={kpi.label}
                            type="button"
                            onClick={kpi.onClick}
                            className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border p-4 text-left transition-transform hover:-translate-y-0.5 ${subSurface}`}
                          >
                            <div className="min-w-0">
                              <div className="truncate font-mono text-[10px] font-semibold tracking-[0.06em] text-slate-400 uppercase">
                                {kpi.label}
                              </div>
                              <div className="mt-1.5 text-2xl font-bold tracking-tight tabular-nums">
                                {kpi.value}
                              </div>
                            </div>
                            <div
                              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${kpi.tint}`}
                            >
                              <KpiIcon className="h-4 w-4" aria-hidden="true" />
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {/* Alert Notification Banner */}
                    <button
                      type="button"
                      onClick={() => selectTab('contacts')}
                      className={`flex w-full cursor-pointer items-center gap-2.5 rounded-xl border px-4 py-3 text-left text-xs font-medium transition-colors ${
                        portalDark
                          ? 'border-teal-500/25 bg-teal-500/10 text-teal-200 hover:bg-teal-500/15'
                          : 'border-teal-200 bg-[#ECFAF8] text-[#0F766E] hover:bg-[#DFF6F3]'
                      }`}
                    >
                      <span className="h-2 w-2 shrink-0 rounded-full bg-teal-500" />
                      <span>
                        {newContactsCount > 0
                          ? `You have ${newContactsCount} new inquiries awaiting review in the Inquiries tab.`
                          : `All ${contacts.length} contact inquiries are reviewed. Click to open Inquiries.`}
                      </span>
                    </button>

                    {/* Bottom 2-Column Split: Recent Inquiries + System Status */}
                    <div className="grid gap-4 lg:grid-cols-12">
                      <div className={`rounded-xl border p-5 lg:col-span-7 ${subSurface}`}>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2 font-mono text-[11px] font-bold tracking-[0.06em] uppercase">
                            <Activity className="h-3.5 w-3.5 text-teal-500" aria-hidden="true" />
                            <span>Recent Inquiries</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => selectTab('contacts')}
                            className="cursor-pointer font-mono text-[10.5px] font-semibold text-teal-600 hover:underline dark:text-teal-400"
                          >
                            Open Inbox →
                          </button>
                        </div>

                        {contacts.length === 0 ? (
                          <div className="py-16 text-center text-xs text-slate-400">
                            No inquiries yet. Submissions from the Contact form appear here.
                          </div>
                        ) : (
                          <div className="mt-4 space-y-2">
                            {contacts.slice(0, 5).map((c) => (
                              <button
                                key={c.id}
                                type="button"
                                onClick={() => {
                                  setSelectedContactId(c.id);
                                  selectTab('contacts');
                                }}
                                className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                                  portalDark
                                    ? 'border-white/10 bg-[#0E131D] hover:border-teal-400/40'
                                    : 'border-slate-200/80 bg-white hover:border-teal-500/40'
                                }`}
                              >
                                <div className="min-w-0">
                                  <div className="truncate text-xs font-bold">{c.name}</div>
                                  <div className="truncate font-mono text-[10.5px] text-slate-400">
                                    {c.subject || 'General Inquiry'} · {c.email}
                                  </div>
                                </div>
                                <span
                                  className={`shrink-0 rounded-full px-2 py-0.5 font-mono text-[9.5px] font-semibold uppercase ${
                                    (c.status || 'New') === 'New'
                                      ? 'bg-rose-500/15 text-rose-500'
                                      : 'bg-emerald-500/15 text-emerald-600'
                                  }`}
                                >
                                  {c.status || 'New'}
                                </span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className={`rounded-xl border p-5 lg:col-span-5 ${subSurface}`}>
                        <div className="flex items-center gap-2 font-mono text-[11px] font-bold tracking-[0.06em] uppercase">
                          <Shield className="h-3.5 w-3.5 text-purple-500" aria-hidden="true" />
                          <span>System Status</span>
                        </div>

                        <div className="mt-4 space-y-2.5">
                          {[
                            {
                              title: 'System Online',
                              sub: 'All services operational',
                              dot: 'bg-emerald-500',
                            },
                            {
                              title: 'Database Connected',
                              sub: 'Neon PostgreSQL — responsive',
                              dot: 'bg-teal-500',
                            },
                            {
                              title: 'Vercel Serverless Ready',
                              sub: 'API gateway & auth active',
                              dot: 'bg-sky-500',
                            },
                            {
                              title: 'Inquiries Pipeline',
                              sub: `${contacts.length} total · ${newContactsCount} new`,
                              dot: 'bg-indigo-500',
                            },
                            {
                              title: 'Content Synced',
                              sub: `${totalManagedEntities} entities managed`,
                              dot: 'bg-amber-500',
                            },
                          ].map((row) => (
                            <div
                              key={row.title}
                              className={`flex items-center gap-3 rounded-xl border px-3.5 py-2.5 ${
                                portalDark
                                  ? 'border-white/8 bg-[#0E131D]'
                                  : 'border-slate-200/80 bg-white'
                              }`}
                            >
                              <span className={`h-2 w-2 shrink-0 rounded-full ${row.dot}`} />
                              <div className="min-w-0">
                                <div className="text-xs font-semibold">{row.title}</div>
                                <div className="font-mono text-[10px] text-slate-400">
                                  {row.sub}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                    <div className={`space-y-4 rounded-xl border p-4 sm:p-5 ${subSurface}`}>
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <h2 className="font-mono text-xs font-bold uppercase">
                            Notifications
                            {adminNotifications.some((n) => !n.is_read)
                              ? ` · ${adminNotifications.filter((n) => !n.is_read).length} new`
                              : ''}
                          </h2>
                          <p className={`mt-1 text-xs ${portalDark ? 'text-slate-400' : 'text-slate-500'}`}>
                            New internship applications and portal events land here.
                          </p>
                        </div>
                        <div className="flex gap-2">
                          {adminNotifications.some((n) => !n.is_read) && (
                            <button
                              type="button"
                              className={`inline-flex cursor-pointer items-center rounded-xl border px-3.5 py-2 text-xs font-semibold ${inputSurface}`}
                              onClick={async () => {
                                await fetch('/api/admin/notifications/read', {
                                  method: 'POST',
                                  credentials: 'include',
                                }).catch(() => undefined);
                                setAdminNotifications(
                                  adminNotifications.map((n) => ({ ...n, is_read: true })),
                                );
                              }}
                            >
                              Mark all read
                            </button>
                          )}
                          <a
                            href="/api/admin/backup/export"
                            className={`inline-flex items-center rounded-xl border px-3.5 py-2 text-xs font-semibold ${inputSurface}`}
                          >
                            Download database backup
                          </a>
                        </div>
                      </div>
                      {adminNotifications.length === 0 ? (
                        <p className="text-xs opacity-70">Nothing yet.</p>
                      ) : (
                        <ul className="space-y-2.5">
                          {adminNotifications.slice(0, 8).map((n) => (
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
                      )}
                    </div>

                  </div>
                )}

                {/* ─── 2. PROJECTS TAB ────────────────────────────────────── */}
                {activeTab === 'projects' && (
                  <div className="grid gap-5 lg:grid-cols-12">
                    <div className="space-y-2 lg:col-span-4">
                      <button
                        type="button"
                        onClick={resetProjectNew}
                        className={`flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed px-4 py-3 text-xs font-semibold transition-colors ${
                          portalDark
                            ? 'border-white/25 hover:border-teal-400'
                            : 'border-slate-300 hover:border-teal-600'
                        }`}
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                        <span>Add New Project</span>
                      </button>

                      {projects.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => selectProjectForEdit(p)}
                          className={`flex w-full cursor-pointer items-center justify-between rounded-xl border px-4 py-3 text-left transition-colors ${
                            selectedProjectId === p.id
                              ? 'border-teal-500 bg-teal-500/12 font-semibold'
                              : `${subSurface} hover:border-slate-400`
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="truncate text-sm font-bold">{p.title}</div>
                            <div className="truncate font-mono text-[10.5px] text-slate-400">
                              {p.client_name} · {p.category}
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>

                    <form
                      onSubmit={handleSaveProject}
                      className={`space-y-4 rounded-xl border p-4 sm:p-5 lg:col-span-8 ${subSurface}`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/70 pb-3 dark:border-white/10">
                        <h2 className="font-mono text-xs font-bold uppercase">
                          {selectedProjectId === 'new'
                            ? 'Create Project'
                            : `Edit Project #${selectedProjectId}`}
                        </h2>
                        {selectedProjectId !== 'new' && (
                          <button
                            type="button"
                            onClick={handleDeleteProject}
                            disabled={saving}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-rose-500/30 bg-rose-500/10 px-3 py-1 font-mono text-[11px] font-semibold text-rose-500 hover:bg-rose-500/20"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Delete</span>
                          </button>
                        )}
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <label className="block text-xs font-semibold">
                          Project Title *
                          <input
                            required
                            value={projForm.title}
                            onChange={(e) => setProjForm({ ...projForm, title: e.target.value })}
                            className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${inputSurface}`}
                          />
                        </label>
                        <label className="block text-xs font-semibold">
                          Client Name *
                          <input
                            required
                            value={projForm.client_name}
                            onChange={(e) =>
                              setProjForm({ ...projForm, client_name: e.target.value })
                            }
                            className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${inputSurface}`}
                          />
                        </label>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <label className="block text-xs font-semibold">
                          Category
                          <input
                            value={projForm.category}
                            onChange={(e) => setProjForm({ ...projForm, category: e.target.value })}
                            className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${inputSurface}`}
                          />
                        </label>
                        <ImageUploadField
                          label="Cover Image"
                          value={projForm.image_url}
                          onChange={(next) =>
                            setProjForm((prev) => ({ ...prev, image_url: next }))
                          }
                          inputSurface={inputSurface}
                          onNotify={notify}
                        />
                        <ImageUploadField
                          label="Mobile Screenshot 1 (max 2)"
                          value={projForm.mobileScreenshot}
                          onChange={(next) => setProjForm((prev) => ({ ...prev, mobileScreenshot: next }))}
                          inputSurface={inputSurface}
                          onNotify={notify}
                        />
                        <ImageUploadField
                          label="Mobile Screenshot 2 (optional)"
                          value={projForm.mobileScreenshot2}
                          onChange={(next) => setProjForm((prev) => ({ ...prev, mobileScreenshot2: next }))}
                          inputSurface={inputSurface}
                          onNotify={notify}
                        />
                        <ImageUploadField
                          label="PC Screenshot (1 only)"
                          value={projForm.pcScreenshot}
                          onChange={(next) => setProjForm((prev) => ({ ...prev, pcScreenshot: next }))}
                          inputSurface={inputSurface}
                          onNotify={notify}
                        />
                      </div>
                      <p className="-mt-1 text-[11px] text-slate-400">Mobile সর্বোচ্চ ২টা screenshot পাশাপাশি, PC ১টা — ছোট showcase। Upload করলে Urban Cloud hosting-এ উঠে link auto connect হবে।</p>

                      <label className="block text-xs font-semibold">
                        Challenge / Overview
                        <textarea
                          rows={2}
                          value={projForm.challenge_desc}
                          onChange={(e) =>
                            setProjForm({ ...projForm, challenge_desc: e.target.value })
                          }
                          className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${inputSurface}`}
                        />
                      </label>

                      <label className="block text-xs font-semibold">
                        Solution / Architecture
                        <textarea
                          rows={2}
                          value={projForm.solution_desc}
                          onChange={(e) =>
                            setProjForm({ ...projForm, solution_desc: e.target.value })
                          }
                          className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${inputSurface}`}
                        />
                      </label>

                      <label className="block text-xs font-semibold">
                        Impact / Outcomes
                        <textarea
                          rows={2}
                          value={projForm.impact_desc}
                          onChange={(e) =>
                            setProjForm({ ...projForm, impact_desc: e.target.value })
                          }
                          className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${inputSurface}`}
                        />
                      </label>

                      <label className="block text-xs font-semibold">
                        Approach / How We Did It
                        <textarea
                          rows={2}
                          value={projForm.approach_desc}
                          onChange={(e) => {
                            setProjForm({ ...projForm, approach_desc: e.target.value });
                          }}
                          className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${inputSurface}`}
                        />
                      </label>

                      <div className="grid gap-3 border-t border-slate-200/70 pt-3 sm:grid-cols-3 dark:border-white/10">
                        <label className="block text-xs font-semibold">
                          Live Demo — Normal Site (HTML demo URL)
                          <input
                            value={projForm.previewNormalUrl}
                            onChange={(e) => setProjForm({ ...projForm, previewNormalUrl: e.target.value })}
                            placeholder="https://.../demo.html"
                            className={`mt-1 w-full rounded-xl border px-3 py-2 font-mono text-xs ${inputSurface}`}
                          />
                        </label>
                        <label className="block text-xs font-semibold">
                          Live Demo — Admin Panel (HTML demo URL)
                          <input
                            value={projForm.previewAdminUrl}
                            onChange={(e) => setProjForm({ ...projForm, previewAdminUrl: e.target.value })}
                            placeholder="https://.../admin-demo.html"
                            className={`mt-1 w-full rounded-xl border px-3 py-2 font-mono text-xs ${inputSurface}`}
                          />
                        </label>
                        <label className="block text-xs font-semibold">
                          Docs URL
                          <input
                            value={projForm.docsUrl}
                            onChange={(e) => setProjForm({ ...projForm, docsUrl: e.target.value })}
                            placeholder="https://..."
                            className={`mt-1 w-full rounded-xl border px-3 py-2 font-mono text-xs ${inputSurface}`}
                          />
                        </label>
                        <label className="block text-xs font-semibold">
                          GitHub Repo URL
                          <input
                            value={projForm.repoUrl}
                            onChange={(e) => setProjForm({ ...projForm, repoUrl: e.target.value })}
                            placeholder="https://github.com/..."
                            className={`mt-1 w-full rounded-xl border px-3 py-2 font-mono text-xs ${inputSurface}`}
                          />
                        </label>
                      </div>

                      <div className={`rounded-xl border p-3.5 ${inputSurface}`}>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-1.5 text-xs font-semibold">
                              <FileText className="h-3.5 w-3.5 text-teal-500" aria-hidden="true" />
                              <span>Architecture / Spec File (Vercel Safe)</span>
                            </div>
                            <div className="font-mono text-[10.5px] text-slate-400">
                              {projForm.architectureFileName ||
                                'No file attached (PDF, PNG, SVG, MD — up to 15 MB, hosted automatically)'}
                            </div>
                          </div>
                          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-slate-300 px-3.5 py-1.5 font-mono text-[11px] font-semibold dark:border-white/15">
                            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Upload File</span>
                            <input
                              type="file"
                              accept=".pdf,.png,.jpg,.jpeg,.svg,.md,.txt"
                              onChange={handleProjectFileUpload}
                              className="hidden"
                            />
                          </label>
                        </div>
                      </div>

                      <CustomButtonBuilder
                        title="Project Custom Buttons"
                        buttons={projForm.customButtons}
                        onChange={(next) => setProjForm({ ...projForm, customButtons: next })}
                      />

                      <button
                        type="submit"
                        disabled={saving}
                        className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl bg-[#0B1220] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#162136] dark:bg-teal-500 dark:text-[#070B12]"
                      >
                        <Save className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{saving ? 'Saving...' : 'Save Project'}</span>
                      </button>
                    </form>
                  </div>
                )}

                {/* ─── 3. CLIENTS TAB ─────────────────────────────────────── */}
                {activeTab === 'clients' && (
                  <div className="grid gap-5 lg:grid-cols-12">
                    <div className="space-y-2 lg:col-span-4">
                      <form onSubmit={handleAddClient} className="flex gap-2">
                        <input
                          value={newClientName}
                          onChange={(e) => setNewClientName(e.target.value)}
                          placeholder="New client name"
                          aria-label="New client name"
                          className={`min-w-0 flex-1 rounded-xl border px-3 py-2 text-sm ${inputSurface}`}
                        />
                        <button
                          type="submit"
                          disabled={saving || !newClientName.trim()}
                          className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl bg-[#0B1220] px-3 py-2 font-mono text-[11px] font-semibold text-white disabled:opacity-50 dark:bg-teal-500 dark:text-[#070B12]"
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          Add Client
                        </button>
                      </form>
                      {uniqueClients.map((name) => {
                        const key = name.toLowerCase();
                        const isHidden = clientsHidden.includes(key);
                        return (
                          <div
                            key={key}
                            className={`flex w-full items-center justify-between gap-2 rounded-xl border px-4 py-3 ${
                              selectedClientKey === key
                                ? 'border-teal-500 bg-teal-500/12'
                                : subSurface
                            } ${isHidden ? 'opacity-55' : ''}`}
                          >
                            <button
                              type="button"
                              onClick={() => setSelectedClientKey(key)}
                              className="min-w-0 flex-1 cursor-pointer text-left text-sm font-bold"
                            >
                              <span className="block truncate">{name}</span>
                              {isHidden && (
                                <span className="font-mono text-[10px] font-semibold text-rose-500 uppercase">
                                  Removed from site
                                </span>
                              )}
                            </button>
                            {isHidden ? (
                              <button
                                type="button"
                                onClick={() => handleRestoreClient(name)}
                                disabled={saving}
                                className="shrink-0 cursor-pointer rounded-full border border-teal-600/40 px-2.5 py-1 font-mono text-[10px] font-semibold text-teal-700 dark:text-teal-300"
                              >
                                Restore
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleDeleteClient(name)}
                                disabled={saving}
                                aria-label={`Delete client ${name}`}
                                className="shrink-0 cursor-pointer rounded-full border border-rose-500/30 bg-rose-500/10 p-1.5 text-rose-500 hover:bg-rose-500/20"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            )}
                          </div>
                        );
                      })}
                      {uniqueClients.length === 0 && (
                        <p className="text-xs text-slate-400">
                          No clients yet. Add one above, or create a project with a client name.
                        </p>
                      )}
                    </div>

                    <div className={`space-y-4 rounded-xl border p-4 sm:p-5 lg:col-span-8 ${subSurface}`}>
                      <h2 className="font-mono text-xs font-bold uppercase">
                        Client Profile · {selectedClientKey}
                      </h2>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <label className="block text-xs font-semibold">
                          Location
                          <input
                            value={currentClientProfile.location || ''}
                            onChange={(e) =>
                              setClientsProfiles((prev) => ({
                                ...prev,
                                [selectedClientKey]: {
                                  ...(prev[selectedClientKey] || {}),
                                  location: e.target.value,
                                },
                              }))
                            }
                            placeholder="e.g. Dhaka, Bangladesh"
                            className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${inputSurface}`}
                          />
                        </label>
                        <ImageUploadField
                          label="Client Logo"
                          value={currentClientProfile.logoUrl || ''}
                          onChange={(next) =>
                            setClientsProfiles((prev) => ({
                              ...prev,
                              [selectedClientKey]: {
                                ...(prev[selectedClientKey] || {}),
                                name:
                                  prev[selectedClientKey]?.name ||
                                  uniqueClients.find(
                                    (n) => n.toLowerCase() === selectedClientKey,
                                  ) ||
                                  selectedClientKey,
                                logoUrl: next,
                              },
                            }))
                          }
                          inputSurface={inputSurface}
                          onNotify={notify}
                        />
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <label className="block text-xs font-semibold">
                          Engagement Type
                          <input
                            value={currentClientProfile.engagementType || ''}
                            onChange={(e) =>
                              setClientsProfiles((prev) => ({
                                ...prev,
                                [selectedClientKey]: {
                                  ...(prev[selectedClientKey] || {}),
                                  engagementType: e.target.value,
                                },
                              }))
                            }
                            placeholder="e.g. Official IT Partner"
                            className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${inputSurface}`}
                          />
                        </label>
                        <label className="block text-xs font-semibold">
                          Website URL
                          <input
                            value={currentClientProfile.websiteUrl || ''}
                            onChange={(e) =>
                              setClientsProfiles((prev) => ({
                                ...prev,
                                [selectedClientKey]: {
                                  ...(prev[selectedClientKey] || {}),
                                  websiteUrl: e.target.value,
                                },
                              }))
                            }
                            placeholder="https://..."
                            className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${inputSurface}`}
                          />
                        </label>
                      </div>

                      <label className="block text-xs font-semibold">
                        Deliverables (one per line)
                        <textarea
                          rows={3}
                          value={(currentClientProfile.deliverables || []).join('\n')}
                          onChange={(e) =>
                            setClientsProfiles((prev) => ({
                              ...prev,
                              [selectedClientKey]: {
                                ...(prev[selectedClientKey] || {}),
                                deliverables: e.target.value
                                  .split('\n')
                                  .map((line) => line.trim())
                                  .filter(Boolean),
                              },
                            }))
                          }
                          className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${inputSurface}`}
                        />
                      </label>

                      <label className="block text-xs font-semibold">
                        What This Company Does
                        <textarea
                          rows={3}
                          value={currentClientProfile.companyOverview || ''}
                          onChange={(e) =>
                            setClientsProfiles((prev) => ({
                              ...prev,
                              [selectedClientKey]: {
                                ...(prev[selectedClientKey] || {}),
                                companyOverview: e.target.value,
                              },
                            }))
                          }
                          className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${inputSurface}`}
                        />
                      </label>

                      <label className="block text-xs font-semibold">
                        What We Built Together
                        <textarea
                          rows={3}
                          value={currentClientProfile.whatWeBuilt || ''}
                          onChange={(e) =>
                            setClientsProfiles((prev) => ({
                              ...prev,
                              [selectedClientKey]: {
                                ...(prev[selectedClientKey] || {}),
                                whatWeBuilt: e.target.value,
                              },
                            }))
                          }
                          className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${inputSurface}`}
                        />
                      </label>

                      <CustomButtonBuilder
                        title="Client Profile Custom Buttons"
                        buttons={currentClientProfile.customButtons || []}
                        onChange={(next) =>
                          setClientsProfiles((prev) => ({
                            ...prev,
                            [selectedClientKey]: {
                              ...(prev[selectedClientKey] || {}),
                              customButtons: next,
                            },
                          }))
                        }
                      />

                      <button
                        type="button"
                        onClick={handleSaveClients}
                        disabled={saving}
                        className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl bg-[#0B1220] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#162136] dark:bg-teal-500 dark:text-[#070B12]"
                      >
                        <Save className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{saving ? 'Saving...' : 'Save Client Profile'}</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* ─── 4. INQUIRIES (DEDICATED CONTACTS INBOX) ───────────── */}
                {activeTab === 'contacts' && (
                  <div className="space-y-4">
                    <div
                      className={`flex flex-col gap-3 rounded-xl border p-3.5 sm:flex-row sm:items-center sm:justify-between ${subSurface}`}
                    >
                      <div
                        className={`flex flex-1 items-center gap-2 rounded-xl border px-3 py-2 ${inputSurface}`}
                      >
                        <Search className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                        <input
                          type="search"
                          value={contactSearch}
                          onChange={(e) => setContactSearch(e.target.value)}
                          placeholder="Search sender, email, wing, or message..."
                          className="w-full bg-transparent text-xs focus:outline-none"
                        />
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {(['All', 'New', 'Reviewed', 'Archived'] as const).map((status) => (
                          <button
                            key={status}
                            type="button"
                            onClick={() => setContactFilter(status)}
                            className={`min-h-[34px] cursor-pointer rounded-full border px-3 py-1 font-mono text-[10.5px] font-semibold transition-colors ${
                              contactFilter === status
                                ? 'border-teal-500 bg-teal-500/15 text-teal-600 dark:text-teal-300'
                                : 'border-slate-200 text-slate-500 dark:border-white/10'
                            }`}
                          >
                            {status}
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() => refreshContacts(false)}
                          className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-full border border-slate-200 px-3 py-1 font-mono text-[10.5px] font-semibold dark:border-white/10"
                        >
                          <RefreshCw className="h-3 w-3" aria-hidden="true" />
                          <span>Refresh</span>
                        </button>
                      </div>
                    </div>

                    {filteredContacts.length === 0 ? (
                      <div className={`rounded-xl border p-10 text-center ${subSurface}`}>
                        <Inbox className="mx-auto h-7 w-7 text-slate-400" aria-hidden="true" />
                        <div className="mt-2 text-sm font-semibold">No matching inquiries</div>
                        <p className="mt-1 text-xs text-slate-400">
                          New submissions from the Contact page automatically appear here.
                        </p>
                      </div>
                    ) : (
                      <div className="grid gap-4 lg:grid-cols-12">
                        <div className="space-y-2 lg:col-span-5">
                          {filteredContacts.map((c) => {
                            const isSelected = activeContact?.id === c.id;
                            const status = c.status || 'New';
                            return (
                              <button
                                key={c.id}
                                type="button"
                                onClick={() => setSelectedContactId(c.id)}
                                className={`flex w-full cursor-pointer flex-col gap-1 rounded-xl border p-3.5 text-left transition-colors ${
                                  isSelected
                                    ? 'border-teal-500 bg-teal-500/12'
                                    : `${subSurface} hover:border-slate-400`
                                }`}
                              >
                                <div className="flex w-full items-center justify-between gap-2">
                                  <span className="truncate text-xs font-bold">{c.name}</span>
                                  <span
                                    className={`shrink-0 rounded-full px-2 py-0.5 font-mono text-[9.5px] font-semibold uppercase ${
                                      status === 'New'
                                        ? 'bg-rose-500 text-white'
                                        : 'bg-slate-200 text-slate-600 dark:bg-white/10 dark:text-slate-300'
                                    }`}
                                  >
                                    {status}
                                  </span>
                                </div>
                                <div className="truncate font-mono text-[10.5px] text-slate-400">
                                  {c.subject || 'General Inquiry'} · {c.email}
                                </div>
                                <div className="line-clamp-1 text-[11.5px] opacity-80">
                                  {c.message}
                                </div>
                              </button>
                            );
                          })}
                        </div>

                        {activeContact && (
                          <div
                            className={`flex flex-col justify-between rounded-xl border p-5 lg:col-span-7 ${subSurface}`}
                          >
                            <div>
                              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200/70 pb-4 dark:border-white/10">
                                <div>
                                  <div className="font-mono text-[10.5px] font-semibold text-teal-600 uppercase dark:text-teal-400">
                                    Ref TEC-{String(activeContact.id).padStart(4, '0')} ·{' '}
                                    {activeContact.subject || 'General Inquiry'}
                                  </div>
                                  <h3 className="mt-1 text-lg font-bold">{activeContact.name}</h3>
                                  <div className="mt-1 flex flex-wrap items-center gap-3 font-mono text-xs text-slate-400">
                                    <span>{activeContact.email}</span>
                                    {activeContact.phone && <span>· {activeContact.phone}</span>}
                                  </div>
                                </div>

                                <span className="font-mono text-[10.5px] text-slate-400 tabular-nums">
                                  {new Date(activeContact.created_at).toLocaleString()}
                                </span>
                              </div>

                              <div
                                className={`mt-4 rounded-xl border p-4 text-sm leading-relaxed whitespace-pre-wrap ${inputSurface}`}
                              >
                                {activeContact.message}
                              </div>
                            </div>

                            <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-slate-200/70 pt-4 dark:border-white/10">
                              <a
                                href={`mailto:${activeContact.email}?subject=${encodeURIComponent(
                                  `Re: ${activeContact.subject || 'Tect0nic Inquiry'}`,
                                )}`}
                                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#0B1220] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#162136] dark:bg-teal-500 dark:text-[#070B12]"
                              >
                                <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Reply via Email</span>
                              </a>

                              <button
                                type="button"
                                onClick={() =>
                                  handleUpdateContactStatus(activeContact.id, 'Reviewed')
                                }
                                className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full border border-slate-200 px-4 py-1.5 text-xs font-semibold dark:border-white/15"
                              >
                                <Check className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />
                                <span>Mark Reviewed</span>
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  handleUpdateContactStatus(activeContact.id, 'Archived')
                                }
                                className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full border border-slate-200 px-4 py-1.5 text-xs font-semibold dark:border-white/15"
                              >
                                <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Archive</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handleDeleteContact(activeContact.id)}
                                className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full border border-rose-500/30 bg-rose-500/10 px-4 py-1.5 text-xs font-semibold text-rose-500 hover:bg-rose-500/20"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Delete</span>
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* ─── 4B. INTERNSHIPS & TEAM TAB ─────────────────────────── */}
                {activeTab === 'internships' && (
                  <AdminInternshipsTab
                    wingNames={wings.map((w) => w.team_name || w.name)}
                    portalDark={portalDark}
                    onNotify={notify}
                  />
                )}

                {/* ─── 4C. SPOTLIGHT (PRESS, FACEBOOK & BLOG STORIES) ─────── */}
                {activeTab === 'spotlight' && (
                  <AdminSpotlightTab
                    cardSurface={cardSurface}
                    subSurface={subSurface}
                    inputSurface={inputSurface}
                    onNotify={notify}
                  />
                )}

                {/* ─── 4D. ID CARDS TAB (Verified Profiles + GitHub sync) ── */}
                {activeTab === 'idcards' && (
                  <AdminIdCardsTab
                    cardSurface={cardSurface}
                    subSurface={subSurface}
                    inputSurface={inputSurface}
                    onNotify={notify}
                  />
                )}

                {/* ─── 5. WINGS TAB (Add / Edit / Delete Wings) ───────────── */}
                {activeTab === 'wings' && (
                  <div className={`space-y-4 rounded-xl border p-4 sm:p-5 ${subSurface}`}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap gap-2">
                        {wings.map((w) => (
                          <button
                            key={w.id}
                            type="button"
                            onClick={() => setSelectedWingId(w.id)}
                            className={`cursor-pointer rounded-full border px-4 py-1.5 font-mono text-xs font-semibold ${
                              selectedWingId === w.id
                                ? 'border-teal-500 bg-teal-500/15 text-teal-600 dark:text-teal-300'
                                : 'border-slate-200 dark:border-white/10'
                            }`}
                          >
                            {w.team_name || w.name}
                          </button>
                        ))}
                        <button
                          type="button"
                          onClick={() => setSelectedWingId('new')}
                          className={`inline-flex cursor-pointer items-center gap-1 rounded-full border border-dashed px-4 py-1.5 font-mono text-xs font-semibold ${
                            selectedWingId === 'new'
                              ? 'border-teal-500 bg-teal-500/15 text-teal-600 dark:text-teal-300'
                              : 'border-slate-300 dark:border-white/20'
                          }`}
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Add New Wing</span>
                        </button>
                      </div>

                      {selectedWingId !== 'new' && activeWing && wings.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleDeleteWing(activeWing.id)}
                          disabled={saving}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-rose-500/30 bg-rose-500/10 px-3 py-1 font-mono text-[11px] font-semibold text-rose-500 hover:bg-rose-500/20"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Delete Wing</span>
                        </button>
                      )}
                    </div>

                    {selectedWingId === 'new' ? (
                      <form onSubmit={handleCreateWing} className="space-y-3 pt-2">
                        <div className="grid gap-3 sm:grid-cols-2">
                          <label className="block text-xs font-semibold">
                            New Wing Name *
                            <input
                              required
                              value={newWingForm.team_name}
                              onChange={(e) =>
                                setNewWingForm({ ...newWingForm, team_name: e.target.value })
                              }
                              placeholder="e.g. Cyber Sentinel"
                              className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${inputSurface}`}
                            />
                          </label>
                          <label className="block text-xs font-semibold">
                            Subtitle / Tagline
                            <input
                              value={newWingForm.team_subtitle}
                              onChange={(e) =>
                                setNewWingForm({ ...newWingForm, team_subtitle: e.target.value })
                              }
                              placeholder="e.g. Security & Red Team"
                              className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${inputSurface}`}
                            />
                          </label>
                        </div>
                        <label className="block text-xs font-semibold">
                          Mission / Purpose
                          <textarea
                            rows={3}
                            value={newWingForm.team_purpose}
                            onChange={(e) =>
                              setNewWingForm({ ...newWingForm, team_purpose: e.target.value })
                            }
                            placeholder="Describe what this new wing builds..."
                            className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${inputSurface}`}
                          />
                        </label>
                        <div className="grid gap-3 sm:grid-cols-2">
                          <label className="block text-xs font-semibold">
                            Tech Stack (comma separated)
                            <input
                              value={newWingForm.tech_stack}
                              onChange={(e) =>
                                setNewWingForm({ ...newWingForm, tech_stack: e.target.value })
                              }
                              className={`mt-1 w-full rounded-xl border px-3 py-2 font-mono text-xs ${inputSurface}`}
                            />
                          </label>
                          <label className="block text-xs font-semibold">
                            Capabilities (comma separated)
                            <input
                              value={newWingForm.features}
                              onChange={(e) =>
                                setNewWingForm({ ...newWingForm, features: e.target.value })
                              }
                              className={`mt-1 w-full rounded-xl border px-3 py-2 font-mono text-xs ${inputSurface}`}
                            />
                          </label>
                        </div>
                        <button
                          type="submit"
                          disabled={saving}
                          className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl bg-[#0B1220] px-6 py-2 text-xs font-semibold text-white hover:bg-[#162136] dark:bg-teal-500 dark:text-[#070B12]"
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{saving ? 'Creating...' : 'Create Wing'}</span>
                        </button>
                      </form>
                    ) : (
                      activeWing && (
                        <>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="block text-xs font-semibold">
                        Team Name
                        <input
                          value={activeWing.team_name || ''}
                          onChange={(e) =>
                            setWings((prev) =>
                              prev.map((w) =>
                                w.id === activeWing.id ? { ...w, team_name: e.target.value } : w,
                              ),
                            )
                          }
                          className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${inputSurface}`}
                        />
                      </label>
                      <label className="block text-xs font-semibold">
                        Subtitle / Tagline
                        <input
                          value={activeWing.team_subtitle || ''}
                          onChange={(e) =>
                            setWings((prev) =>
                              prev.map((w) =>
                                w.id === activeWing.id
                                  ? { ...w, team_subtitle: e.target.value }
                                  : w,
                              ),
                            )
                          }
                          className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${inputSurface}`}
                        />
                      </label>
                    </div>

                    <label className="block text-xs font-semibold">
                      Wing Mission / Purpose
                      <textarea
                        rows={3}
                        value={activeWing.team_purpose || ''}
                        onChange={(e) =>
                          setWings((prev) =>
                            prev.map((w) =>
                              w.id === activeWing.id ? { ...w, team_purpose: e.target.value } : w,
                            ),
                          )
                        }
                        className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${inputSurface}`}
                      />
                    </label>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <ImageUploadField
                        label="Wing Logo / Image"
                        value={wingsResources[activeWing.slug]?.logoUrl || ''}
                        onChange={(next) =>
                          setWingsResources((prev) => ({
                            ...prev,
                            [activeWing.slug]: { ...prev[activeWing.slug], logoUrl: next },
                          }))
                        }
                        inputSurface={inputSurface}
                        onNotify={notify}
                      />
                      <label className="block text-xs font-semibold">
                        Wing Name (public)
                        <input
                          value={activeWing.name || ''}
                          onChange={(e) =>
                            setWings((prev) =>
                              prev.map((w) =>
                                w.id === activeWing.id ? { ...w, name: e.target.value } : w,
                              ),
                            )
                          }
                          className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${inputSurface}`}
                        />
                      </label>
                      <label className="block text-xs font-semibold">
                        Tagline
                        <input
                          value={activeWing.tagline || ''}
                          onChange={(e) =>
                            setWings((prev) =>
                              prev.map((w) =>
                                w.id === activeWing.id ? { ...w, tagline: e.target.value } : w,
                              ),
                            )
                          }
                          className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${inputSurface}`}
                        />
                      </label>
                      <label className="block text-xs font-semibold">
                        Tech Stack (comma separated)
                        <input
                          value={(activeWing.tech_stack || []).join(', ')}
                          onChange={(e) =>
                            setWings((prev) =>
                              prev.map((w) =>
                                w.id === activeWing.id
                                  ? {
                                      ...w,
                                      tech_stack: e.target.value
                                        .split(',')
                                        .map((x) => x.trim())
                                        .filter(Boolean),
                                    }
                                  : w,
                              ),
                            )
                          }
                          className={`mt-1 w-full rounded-xl border px-3 py-2 font-mono text-xs ${inputSurface}`}
                        />
                      </label>
                    </div>

                    <label className="block text-xs font-semibold">
                      Description
                      <textarea
                        rows={2}
                        value={activeWing.description || ''}
                        onChange={(e) =>
                          setWings((prev) =>
                            prev.map((w) =>
                              w.id === activeWing.id ? { ...w, description: e.target.value } : w,
                            ),
                          )
                        }
                        className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${inputSurface}`}
                      />
                    </label>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="block text-xs font-semibold">
                        Capabilities (one per line)
                        <textarea
                          rows={3}
                          value={(activeWing.features || []).join('\n')}
                          onChange={(e) =>
                            setWings((prev) =>
                              prev.map((w) =>
                                w.id === activeWing.id
                                  ? {
                                      ...w,
                                      features: e.target.value
                                        .split('\n')
                                        .map((x) => x.trim())
                                        .filter(Boolean),
                                    }
                                  : w,
                              ),
                            )
                          }
                          className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${inputSurface}`}
                        />
                      </label>
                      <label className="block text-xs font-semibold">
                        Achievements (one per line)
                        <textarea
                          rows={3}
                          value={(activeWing.team_achievements || []).join('\n')}
                          onChange={(e) =>
                            setWings((prev) =>
                              prev.map((w) =>
                                w.id === activeWing.id
                                  ? {
                                      ...w,
                                      team_achievements: e.target.value
                                        .split('\n')
                                        .map((x) => x.trim())
                                        .filter(Boolean),
                                    }
                                  : w,
                              ),
                            )
                          }
                          className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${inputSurface}`}
                        />
                      </label>
                    </div>

                    <div className="grid gap-3 border-t border-slate-200/70 pt-3 sm:grid-cols-2 dark:border-white/10">
                      <label className="block text-xs font-semibold">
                        Wing Portal / Website URL
                        <input
                          value={wingsResources[activeWing.slug]?.websiteUrl || ''}
                          onChange={(e) =>
                            setWingsResources((prev) => ({
                              ...prev,
                              [activeWing.slug]: {
                                ...prev[activeWing.slug],
                                websiteUrl: e.target.value,
                              },
                            }))
                          }
                          placeholder="https://..."
                          className={`mt-1 w-full rounded-xl border px-3 py-2 font-mono text-xs ${inputSurface}`}
                        />
                      </label>
                      <label className="block text-xs font-semibold">
                        Wing Docs URL
                        <input
                          value={wingsResources[activeWing.slug]?.docsUrl || ''}
                          onChange={(e) =>
                            setWingsResources((prev) => ({
                              ...prev,
                              [activeWing.slug]: {
                                ...prev[activeWing.slug],
                                docsUrl: e.target.value,
                              },
                            }))
                          }
                          placeholder="https://..."
                          className={`mt-1 w-full rounded-xl border px-3 py-2 font-mono text-xs ${inputSurface}`}
                        />
                      </label>
                    </div>

                    <div
                      className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 ${inputSurface}`}
                    >
                      <span className="font-mono text-xs text-slate-400">
                        Attached Wing File: {wingsResources[activeWing.slug]?.fileName || 'None'}
                      </span>
                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-slate-300 px-3 py-1.5 font-mono text-[11px] font-semibold dark:border-white/15">
                        <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Upload Wing File</span>
                        <input
                          type="file"
                          accept=".pdf,.png,.jpg,.svg,.md,.txt"
                          onChange={async (e) => {
                            const f = e.target.files?.[0];
                            if (!f) return;
                            try {
                              const dataUrl = await readFileAsDataUrl(f);
                              setWingsResources((prev) => ({
                                ...prev,
                                [activeWing.slug]: {
                                  ...prev[activeWing.slug],
                                  fileUrl: dataUrl,
                                  fileName: f.name,
                                },
                              }));
                              notify(`Attached ${f.name}`);
                            } catch (err) {
                              notify(err instanceof Error ? err.message : 'Upload failed');
                            }
                          }}
                          className="hidden"
                        />
                      </label>
                    </div>

                    <CustomButtonBuilder
                      title="Wing Custom Buttons"
                      buttons={wingsResources[activeWing.slug]?.customButtons || []}
                      onChange={(next) =>
                        setWingsResources((prev) => ({
                          ...prev,
                          [activeWing.slug]: {
                            ...prev[activeWing.slug],
                            customButtons: next,
                          },
                        }))
                      }
                    />

                    <button
                      type="button"
                      onClick={() => handleSaveWing(activeWing)}
                      disabled={saving}
                      className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl bg-[#0B1220] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#162136] dark:bg-teal-500 dark:text-[#070B12]"
                    >
                      <Save className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{saving ? 'Saving...' : 'Save Wing'}</span>
                    </button>
                        </>
                      )
                    )}
                  </div>
                )}

                {/* ─── 6. LEADERSHIP / OPERATIVES TAB ────────────────────── */}
                {activeTab === 'leadership' && (
                  <div className="space-y-5">
                    <div className={`space-y-3 rounded-xl border p-4 sm:p-5 ${subSurface}`}>
                      <div>
                        <h2 className="font-mono text-xs font-bold uppercase">
                          Add Member — Core / Management
                        </h2>
                        <p className={`mt-1 max-w-xl text-xs ${portalDark ? 'text-slate-400' : 'text-slate-500'}`}>
                          Core Members are the 4 co-founders. Add managers and team members under
                          Management — they appear on the Company page in the same card style.
                          Photo, handle, focus and quote are edited on each member card below.
                        </p>
                      </div>
                      <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto_auto]">
                        <input
                          value={newMemberForm.name}
                          onChange={(e) =>
                            setNewMemberForm((prev) => ({ ...prev, name: e.target.value }))
                          }
                          placeholder="Member name"
                          aria-label="New member name"
                          className={`rounded-xl border px-3 py-2 text-sm ${inputSurface}`}
                        />
                        <input
                          value={newMemberForm.role}
                          onChange={(e) =>
                            setNewMemberForm((prev) => ({ ...prev, role: e.target.value }))
                          }
                          placeholder="Role (e.g. Manager, Team Lead)"
                          aria-label="New member role"
                          className={`rounded-xl border px-3 py-2 text-sm ${inputSurface}`}
                        />
                        <select
                          value={newMemberForm.member_group}
                          onChange={(e) =>
                            setNewMemberForm((prev) => ({
                              ...prev,
                              member_group: e.target.value as 'core' | 'management',
                            }))
                          }
                          aria-label="New member section"
                          className={`rounded-xl border px-3 py-2 text-sm ${inputSurface}`}
                        >
                          <option value="management">Management</option>
                          <option value="core">Core Members</option>
                        </select>
                        <button
                          type="button"
                          onClick={handleAddMember}
                          disabled={saving}
                          className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl bg-[#0B1220] px-5 py-2 text-xs font-semibold text-white hover:bg-[#162136] dark:bg-teal-500 dark:text-[#070B12]"
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Add Member</span>
                        </button>
                      </div>
                    </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    {[...leadership]
                      .sort((a, b) =>
                        (a.member_group || 'core') === (b.member_group || 'core')
                          ? a.id - b.id
                          : (a.member_group || 'core') === 'core'
                            ? -1
                            : 1,
                      )
                      .map((member, memberIdx, sortedMembers) => (
                      <>
                      {(memberIdx === 0 ||
                        (sortedMembers[memberIdx - 1].member_group || 'core') !==
                          (member.member_group || 'core')) && (
                        <h2
                          key={`group-${member.member_group || 'core'}`}
                          className="font-mono text-xs font-bold uppercase sm:col-span-2"
                        >
                          {(member.member_group || 'core') === 'management'
                            ? 'Management'
                            : 'Core Members'}
                        </h2>
                      )}
                      <div key={member.id} className={`space-y-3 rounded-xl border p-4 sm:p-5 ${subSurface}`}>
                        <div className={`flex items-center gap-3.5 rounded-xl border p-3 ${inputSurface}`}>
                          <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-[#14161B] dark:border-white/10">
                            {member.image_url &&
                            (member.image_url.startsWith('data:') ||
                              member.image_url.startsWith('http')) ? (
                              <img
                                src={member.image_url}
                                alt={member.name}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center font-mono text-xs font-bold text-white/60">
                                {member.name
                                  .split(' ')
                                  .map((w) => w[0])
                                  .slice(0, 2)
                                  .join('')}
                              </div>
                            )}
                          </div>

                          <div className="min-w-0 flex-1 space-y-1.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-xs font-semibold">Profile Image</span>
                              <label className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-slate-300 px-2.5 py-1 font-mono text-[10px] font-semibold dark:border-white/15">
                                <Upload className="h-3 w-3" aria-hidden="true" />
                                <span>Upload Photo</span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  className="hidden"
                                  onChange={async (e) => {
                                    const f = e.target.files?.[0];
                                    if (!f) return;
                                    try {
                                      const dataUrl = await readFileAsDataUrl(f);
                                      setLeadership((prev) =>
                                        prev.map((m) =>
                                          m.id === member.id ? { ...m, image_url: dataUrl } : m,
                                        ),
                                      );
                                      notify(`Selected photo for ${member.name}`);
                                    } catch (err) {
                                      notify(
                                        err instanceof Error ? err.message : 'Image upload failed',
                                      );
                                    }
                                  }}
                                />
                              </label>
                            </div>
                            <input
                              value={member.image_url || ''}
                              onChange={(e) =>
                                setLeadership((prev) =>
                                  prev.map((m) =>
                                    m.id === member.id ? { ...m, image_url: e.target.value } : m,
                                  ),
                                )
                              }
                              placeholder="https://... or upload photo"
                              aria-label={`Profile image URL for ${member.name}`}
                              className={`w-full rounded-lg border px-2.5 py-1 font-mono text-[11px] ${inputSurface}`}
                            />
                          </div>
                        </div>

                        <label className="block text-xs font-semibold">
                          Name
                          <input
                            value={member.name}
                            onChange={(e) =>
                              setLeadership((prev) =>
                                prev.map((m) =>
                                  m.id === member.id ? { ...m, name: e.target.value } : m,
                                ),
                              )
                            }
                            className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${inputSurface}`}
                          />
                        </label>
                        <label className="block text-xs font-semibold">
                          Role
                          <input
                            value={member.role}
                            onChange={(e) =>
                              setLeadership((prev) =>
                                prev.map((m) =>
                                  m.id === member.id ? { ...m, role: e.target.value } : m,
                                ),
                              )
                            }
                            className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${inputSurface}`}
                          />
                        </label>
                        <label className="block text-xs font-semibold">
                          Bio / Quote
                          <textarea
                            rows={2}
                            value={member.bio || ''}
                            onChange={(e) =>
                              setLeadership((prev) =>
                                prev.map((m) =>
                                  m.id === member.id ? { ...m, bio: e.target.value } : m,
                                ),
                              )
                            }
                            className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${inputSurface}`}
                          />
                        </label>
                        <label className="block text-xs font-semibold">
                          Portfolio / Bio Link
                          <input
                            value={member.social_links?.website || ''}
                            onChange={(e) =>
                              setLeadership((prev) =>
                                prev.map((m) =>
                                  m.id === member.id
                                    ? {
                                        ...m,
                                        social_links: {
                                          ...m.social_links,
                                          website: e.target.value,
                                        },
                                      }
                                    : m,
                                ),
                              )
                            }
                            placeholder="https://..."
                            className={`mt-1 w-full rounded-xl border px-3 py-2 font-mono text-xs ${inputSurface}`}
                          />
                        </label>
                        <div className="grid gap-3 sm:grid-cols-2">
                          <label className="block text-xs font-semibold">
                            Section
                            <select
                              value={member.member_group || 'core'}
                              onChange={(e) =>
                                setLeadership((prev) =>
                                  prev.map((m) =>
                                    m.id === member.id
                                      ? {
                                          ...m,
                                          member_group: e.target.value as
                                            | 'core'
                                            | 'management',
                                        }
                                      : m,
                                  ),
                                )
                              }
                              className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${inputSurface}`}
                            >
                              <option value="core">Core Members</option>
                              <option value="management">Management</option>
                            </select>
                          </label>
                          <label className="block text-xs font-semibold">
                            Handle
                            <input
                              value={member.social_links?.handle || ''}
                              onChange={(e) =>
                                setLeadership((prev) =>
                                  prev.map((m) =>
                                    m.id === member.id
                                      ? {
                                          ...m,
                                          social_links: {
                                            ...m.social_links,
                                            handle: e.target.value,
                                          },
                                        }
                                      : m,
                                  ),
                                )
                              }
                              placeholder="@handle"
                              className={`mt-1 w-full rounded-xl border px-3 py-2 font-mono text-xs ${inputSurface}`}
                            />
                          </label>
                          <label className="block text-xs font-semibold">
                            Focus / Wing
                            <input
                              value={member.social_links?.focus || ''}
                              onChange={(e) =>
                                setLeadership((prev) =>
                                  prev.map((m) =>
                                    m.id === member.id
                                      ? {
                                          ...m,
                                          social_links: {
                                            ...m.social_links,
                                            focus: e.target.value,
                                          },
                                        }
                                      : m,
                                  ),
                                )
                              }
                              placeholder="e.g. Operations · Tectonic"
                              className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${inputSurface}`}
                            />
                          </label>
                          <label className="block text-xs font-semibold">
                            Quote
                            <input
                              value={member.social_links?.quote || ''}
                              onChange={(e) =>
                                setLeadership((prev) =>
                                  prev.map((m) =>
                                    m.id === member.id
                                      ? {
                                          ...m,
                                          social_links: {
                                            ...m.social_links,
                                            quote: e.target.value,
                                          },
                                        }
                                      : m,
                                  ),
                                )
                              }
                              placeholder="Short quote shown on card"
                              className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${inputSurface}`}
                            />
                          </label>
                        </div>
                        <CustomButtonBuilder
                          title="Member Custom Buttons"
                          buttons={member.social_links?.customButtons || []}
                          onChange={(next) =>
                            setLeadership((prev) =>
                              prev.map((m) =>
                                m.id === member.id
                                  ? {
                                      ...m,
                                      social_links: { ...m.social_links, customButtons: next },
                                    }
                                  : m,
                              ),
                            )
                          }
                        />
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => handleSaveLeader(member)}
                            disabled={saving}
                            className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl bg-[#0B1220] px-5 py-2 text-xs font-semibold text-white hover:bg-[#162136] dark:bg-teal-500 dark:text-[#070B12]"
                          >
                            <Save className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Save Member</span>
                          </button>
                          {(member.member_group || 'core') === 'management' && (
                            <button
                              type="button"
                              onClick={() => handleDeleteMember(member)}
                              disabled={saving}
                              className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-2 text-xs font-semibold text-red-600 dark:text-red-300"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Delete</span>
                            </button>
                          )}
                        </div>
                      </div>
                      </>
                      ))}
                  </div>
                  </div>
                )}

                {/* ─── 7A. PRODUCTS TAB ───────────────────────────────────── */}
                {activeTab === 'products' && (
                  <div className="space-y-5">
                    <div className={`space-y-4 rounded-xl border p-4 sm:p-5 ${subSurface}`}>
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <h2 className="font-mono text-xs font-bold uppercase">
                            Public Products · Subscription
                          </h2>
                          <p className={`mt-1 max-w-xl text-xs ${portalDark ? 'text-slate-400' : 'text-slate-500'}`}>
                            Saved to the database products table. Featured products appear in the
                            home page Products section. Add a live URL so visitors can open the
                            product directly.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setProductsForm((prev) => [
                              ...prev,
                              {
                                id: 0,
                                slug: '',
                                name: '',
                                tagline: '',
                                description: '',
                                category: 'Public Product',
                                accessModel: 'Subscription',
                                status: 'Live',
                                liveUrl: '',
                                imageUrl: '',
                                pricingLabel: '',
                                highlights: [],
                                accentColor: '#0F766E',
                                featured: true,
                                orderIndex: prev.length,
                              },
                            ])
                          }
                          className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl border border-teal-500/40 bg-teal-500/10 px-3.5 py-1.5 text-xs font-semibold text-teal-700 dark:text-teal-300"
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Add Product</span>
                        </button>
                      </div>

                      {productsForm.length === 0 && (
                        <p className={`rounded-xl border border-dashed p-5 text-center text-xs ${inputSurface}`}>
                          No products yet. Add a product to show it on the site.
                        </p>
                      )}

                      {productsForm.map((product, index) => {
                        const patch = (partial: Partial<SiteProduct>) =>
                          setProductsForm((prev) =>
                            prev.map((p, i) => (i === index ? { ...p, ...partial } : p)),
                          );
                        const move = (delta: -1 | 1) =>
                          setProductsForm((prev) => {
                            const target = index + delta;
                            if (target < 0 || target >= prev.length) return prev;
                            const next = [...prev];
                            [next[index], next[target]] = [next[target], next[index]];
                            return next;
                          });
                        return (
                          <div
                            key={`${product.id}-${index}`}
                            className={`space-y-3 rounded-xl border p-3.5 sm:p-4 ${inputSurface}`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-mono text-[10px] font-semibold tracking-[0.1em] uppercase opacity-60">
                                Product {String(index + 1).padStart(2, '0')}
                                {product.id > 0 ? ` · ID ${product.id}` : ' · New'}
                              </span>
                              <div className="flex items-center gap-1.5">
                                <label className="mr-1 inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold">
                                  <input
                                    type="checkbox"
                                    checked={product.featured}
                                    onChange={(e) => patch({ featured: e.target.checked })}
                                  />
                                  Show on home
                                </label>
                                <button
                                  type="button"
                                  onClick={() => move(-1)}
                                  disabled={index === 0}
                                  aria-label="Move product up"
                                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-300/60 disabled:opacity-30 dark:border-white/15"
                                >
                                  <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => move(1)}
                                  disabled={index === productsForm.length - 1}
                                  aria-label="Move product down"
                                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-300/60 disabled:opacity-30 dark:border-white/15"
                                >
                                  <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setProductsForm((prev) => prev.filter((_, i) => i !== index))
                                  }
                                  className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-red-500/30 px-2.5 text-[11px] font-semibold text-red-500"
                                >
                                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>Remove</span>
                                </button>
                              </div>
                            </div>

                            <div className="grid gap-3 sm:grid-cols-2">
                              <label className="block text-xs font-semibold">
                                Name
                                <input
                                  value={product.name}
                                  onChange={(e) => patch({ name: e.target.value })}
                                  className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${inputSurface}`}
                                />
                              </label>
                              <label className="block text-xs font-semibold">
                                Status
                                <input
                                  value={product.status}
                                  onChange={(e) => patch({ status: e.target.value })}
                                  placeholder="Live / Coming Soon"
                                  className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${inputSurface}`}
                                />
                              </label>
                              <label className="block text-xs font-semibold">
                                Category
                                <input
                                  value={product.category}
                                  onChange={(e) => patch({ category: e.target.value })}
                                  className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${inputSurface}`}
                                />
                              </label>
                              <label className="block text-xs font-semibold">
                                Access model
                                <input
                                  value={product.accessModel}
                                  onChange={(e) => patch({ accessModel: e.target.value })}
                                  placeholder="Subscription"
                                  className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${inputSurface}`}
                                />
                              </label>
                              <label className="block text-xs font-semibold sm:col-span-2">
                                Tagline
                                <input
                                  value={product.tagline}
                                  onChange={(e) => patch({ tagline: e.target.value })}
                                  className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${inputSurface}`}
                                />
                              </label>
                              <label className="block text-xs font-semibold sm:col-span-2">
                                Description
                                <textarea
                                  rows={3}
                                  value={product.description}
                                  onChange={(e) => patch({ description: e.target.value })}
                                  className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${inputSurface}`}
                                />
                              </label>
                              <label className="block text-xs font-semibold">
                                Live URL (product site / app link)
                                <input
                                  value={product.liveUrl}
                                  onChange={(e) => patch({ liveUrl: e.target.value })}
                                  placeholder="https://your-product-site.com"
                                  className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${inputSurface}`}
                                />
                              </label>
                              <ImageUploadField
                                label="Product image / screenshot (shows in phone mockup)"
                                value={product.imageUrl || ''}
                                onChange={(v) => patch({ imageUrl: v })}
                                inputSurface={inputSurface}
                                onNotify={notify}
                              />
                              <label className="block text-xs font-semibold">
                                Pricing label
                                <input
                                  value={product.pricingLabel}
                                  onChange={(e) => patch({ pricingLabel: e.target.value })}
                                  placeholder="Subscription plans available"
                                  className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${inputSurface}`}
                                />
                              </label>
                              <label className="block text-xs font-semibold sm:col-span-2">
                                Highlights (one per line)
                                <textarea
                                  rows={3}
                                  value={product.highlights.join('\n')}
                                  onChange={(e) =>
                                    patch({ highlights: e.target.value.split('\n') })
                                  }
                                  className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${inputSurface}`}
                                />
                              </label>
                              <label className="block text-xs font-semibold">
                                Slug (optional)
                                <input
                                  value={product.slug}
                                  onChange={(e) => patch({ slug: e.target.value })}
                                  className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${inputSurface}`}
                                />
                              </label>
                              <label className="block text-xs font-semibold">
                                Accent color
                                <div className="mt-1 flex items-center gap-2">
                                  <input
                                    type="color"
                                    value={
                                      /^#[0-9a-fA-F]{6}$/.test(product.accentColor)
                                        ? product.accentColor
                                        : '#0F766E'
                                    }
                                    onChange={(e) => patch({ accentColor: e.target.value })}
                                    className="h-9 w-12 cursor-pointer rounded-lg border border-transparent bg-transparent"
                                  />
                                  <input
                                    value={product.accentColor}
                                    onChange={(e) => patch({ accentColor: e.target.value })}
                                    className={`w-full rounded-xl border px-3 py-2 font-mono text-sm ${inputSurface}`}
                                  />
                                </div>
                              </label>
                            </div>
                          </div>
                        );
                      })}

                      <button
                        type="button"
                        onClick={handleSaveProducts}
                        disabled={saving}
                        className="inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-xl bg-[#0B1220] px-5 py-2 text-xs font-semibold text-white hover:bg-[#162136] dark:bg-teal-500 dark:text-[#070B12]"
                      >
                        <Save className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{saving ? 'Saving...' : 'Save Products'}</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Home Content: hero, sections, partners, testimonials */}
                {activeTab === 'content' && (
                  <div className="space-y-5">
                    <div className={`space-y-4 rounded-xl border p-4 sm:p-5 ${subSurface}`}>
                      <h2 className="font-mono text-xs font-bold uppercase">
                        Hero Copy &amp; Custom Buttons
                      </h2>
                      <label className="block text-xs font-semibold">
                        Tagline
                        <input
                          value={heroForm.tagline}
                          onChange={(e) => setHeroForm({ ...heroForm, tagline: e.target.value })}
                          className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${inputSurface}`}
                        />
                      </label>
                      <label className="block text-xs font-semibold">
                        Hero Description
                        <textarea
                          rows={2}
                          value={heroForm.description}
                          onChange={(e) => setHeroForm({ ...heroForm, description: e.target.value })}
                          className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${inputSurface}`}
                        />
                      </label>
                      <CustomButtonBuilder
                        title="Hero Custom Buttons"
                        buttons={heroForm.customButtons}
                        onChange={(next) => setHeroForm({ ...heroForm, customButtons: next })}
                      />
                      <button
                        type="button"
                        onClick={handleSaveHero}
                        disabled={saving}
                        className="inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-xl bg-[#0B1220] px-5 py-2 text-xs font-semibold text-white hover:bg-[#162136] dark:bg-teal-500 dark:text-[#070B12]"
                      >
                        <Save className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Save Hero</span>
                      </button>
                    </div>
                    <div className={`space-y-4 rounded-xl border p-4 sm:p-5 ${subSurface}`}>
                      <div>
                        <h2 className="font-mono text-xs font-bold uppercase">
                          Homepage Sections
                        </h2>
                        <p className={`mt-1 text-xs ${portalDark ? 'text-slate-400' : 'text-slate-500'}`}>
                          Which sections show on the homepage, and in what order. Use the
                          arrows to move a section up or down, switch it off to hide it.
                        </p>
                      </div>
                      <ol className="space-y-2">
                        {homeSectionsForm.map((section, index) => {
                          const option = HOME_SECTION_OPTIONS.find((o) => o.id === section.id);
                          return (
                            <li
                              key={section.id}
                              className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 ${inputSurface} ${section.enabled ? '' : 'opacity-55'}`}
                            >
                              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-teal-500/10 font-mono text-[11px] font-bold text-teal-700 dark:text-teal-300">
                                {index + 1}
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-[13px] font-semibold">
                                  {option?.label || section.id}
                                </span>
                                <span className="block truncate text-[11px] opacity-65">
                                  {option?.description}
                                </span>
                              </span>
                              <span className="flex shrink-0 items-center gap-1">
                                <button
                                  type="button"
                                  aria-label={`Move ${option?.label || section.id} up`}
                                  disabled={index === 0}
                                  onClick={() => moveHomeSection(index, -1)}
                                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border text-sm disabled:opacity-30"
                                >
                                  ↑
                                </button>
                                <button
                                  type="button"
                                  aria-label={`Move ${option?.label || section.id} down`}
                                  disabled={index === homeSectionsForm.length - 1}
                                  onClick={() => moveHomeSection(index, 1)}
                                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border text-sm disabled:opacity-30"
                                >
                                  ↓
                                </button>
                              </span>
                              <label className="flex shrink-0 cursor-pointer items-center gap-1.5 text-[11px] font-semibold">
                                <input
                                  type="checkbox"
                                  checked={section.enabled}
                                  onChange={(e) =>
                                    setHomeSectionsForm(
                                      homeSectionsForm.map((entry, i) =>
                                        i === index
                                          ? { ...entry, enabled: e.target.checked }
                                          : entry,
                                      ),
                                    )
                                  }
                                  className="h-4 w-4 cursor-pointer accent-teal-600"
                                />
                                Show
                              </label>
                            </li>
                          );
                        })}
                      </ol>
                      <button
                        type="button"
                        onClick={handleSaveHomeSections}
                        disabled={saving}
                        className="inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-xl bg-[#0B1220] px-5 py-2 text-xs font-semibold text-white hover:bg-[#162136] dark:bg-teal-500 dark:text-[#070B12]"
                      >
                        <Save className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{saving ? 'Saving...' : 'Save Homepage Sections'}</span>
                      </button>
                    </div>

                    <div className={`space-y-4 rounded-xl border p-4 sm:p-5 ${subSurface}`}>
                      <div>
                        <h2 className="font-mono text-xs font-bold uppercase">
                          IT Support Partners
                        </h2>
                        <p className={`mt-1 text-xs ${portalDark ? 'text-slate-400' : 'text-slate-500'}`}>
                          Official IT Support partners shown inside the Trusted by Clients marquee.
                          Add a partner here and it appears on the site — no code change.
                        </p>
                      </div>

                      {partnersForm.map((partner, index) => (
                        <div
                          key={`${partner.id}-${index}`}
                          className={`space-y-2.5 rounded-xl border p-3 ${inputSurface}`}
                        >
                          <div className="flex items-center gap-3">
                            {partner.logoSrc ? (
                              <img
                                src={partner.logoSrc}
                                alt=""
                                className="h-10 w-14 shrink-0 rounded-lg bg-white object-contain p-1"
                              />
                            ) : null}
                            <input
                              aria-label={`Partner ${index + 1} name`}
                              placeholder="Partner name"
                              value={partner.name}
                              onChange={(e) =>
                                setPartnersForm(
                                  partnersForm.map((item, i) =>
                                    i === index ? { ...item, name: e.target.value } : item,
                                  ),
                                )
                              }
                              className={`min-w-0 flex-1 rounded-lg border px-2.5 py-2 text-xs font-semibold ${inputSurface}`}
                            />
                            <label className="flex shrink-0 cursor-pointer items-center gap-1.5 text-[11px] font-semibold">
                              <input
                                type="checkbox"
                                checked={partner.isActive !== false}
                                onChange={(e) =>
                                  setPartnersForm(
                                    partnersForm.map((item, i) =>
                                      i === index
                                        ? { ...item, isActive: e.target.checked }
                                        : item,
                                    ),
                                  )
                                }
                                className="h-4 w-4 cursor-pointer accent-teal-600"
                              />
                              Live
                            </label>
                            <button
                              type="button"
                              className="shrink-0 cursor-pointer font-mono text-[11px] text-rose-500 underline"
                              onClick={() =>
                                setPartnersForm(partnersForm.filter((_, i) => i !== index))
                              }
                            >
                              Remove
                            </button>
                          </div>
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            <input
                              aria-label={`Partner ${index + 1} short name`}
                              placeholder="Short name (button label)"
                              value={partner.shortName}
                              onChange={(e) =>
                                setPartnersForm(
                                  partnersForm.map((item, i) =>
                                    i === index ? { ...item, shortName: e.target.value } : item,
                                  ),
                                )
                              }
                              className={`rounded-lg border px-2.5 py-2 text-xs ${inputSurface}`}
                            />
                            <input
                              aria-label={`Partner ${index + 1} location`}
                              placeholder="Location"
                              value={partner.location}
                              onChange={(e) =>
                                setPartnersForm(
                                  partnersForm.map((item, i) =>
                                    i === index ? { ...item, location: e.target.value } : item,
                                  ),
                                )
                              }
                              className={`rounded-lg border px-2.5 py-2 text-xs ${inputSurface}`}
                            />
                          </div>
                          <textarea
                            aria-label={`Partner ${index + 1} description`}
                            placeholder="Short description"
                            rows={2}
                            value={partner.description}
                            onChange={(e) =>
                              setPartnersForm(
                                partnersForm.map((item, i) =>
                                  i === index ? { ...item, description: e.target.value } : item,
                                ),
                              )
                            }
                            className={`w-full rounded-lg border px-2.5 py-2 text-xs ${inputSurface}`}
                          />
                          <input
                            aria-label={`Partner ${index + 1} highlights`}
                            placeholder="Highlights, comma separated"
                            value={partner.highlights.join(', ')}
                            onChange={(e) =>
                              setPartnersForm(
                                partnersForm.map((item, i) =>
                                  i === index
                                    ? {
                                        ...item,
                                        highlights: e.target.value
                                          .split(',')
                                          .map((h) => h.trim())
                                          .filter(Boolean),
                                      }
                                    : item,
                                ),
                              )
                            }
                            className={`w-full rounded-lg border px-2.5 py-2 text-xs ${inputSurface}`}
                          />
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            <input
                              aria-label={`Partner ${index + 1} website`}
                              placeholder="https://partner-website.example"
                              value={partner.href}
                              onChange={(e) =>
                                setPartnersForm(
                                  partnersForm.map((item, i) =>
                                    i === index ? { ...item, href: e.target.value } : item,
                                  ),
                                )
                              }
                              className={`rounded-lg border px-2.5 py-2 text-xs ${inputSurface}`}
                            />
                            <select
                              aria-label={`Partner ${index + 1} logo style`}
                              value={partner.logoPlate}
                              onChange={(e) =>
                                setPartnersForm(
                                  partnersForm.map((item, i) =>
                                    i === index
                                      ? {
                                          ...item,
                                          logoPlate: e.target.value === 'disc' ? 'disc' : 'none',
                                        }
                                      : item,
                                  ),
                                )
                              }
                              className={`rounded-lg border px-2.5 py-2 text-xs ${inputSurface}`}
                            >
                              <option value="none">Logo floats directly (transparent)</option>
                              <option value="disc">Logo on white disc</option>
                            </select>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <label
                              className={`inline-flex cursor-pointer items-center rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold ${inputSurface}`}
                            >
                              {partner.logoSrc ? 'Replace logo' : 'Upload logo'}
                              <input
                                type="file"
                                accept="image/png,image/webp,image/svg+xml,image/jpeg"
                                className="hidden"
                                aria-label={`Upload logo for partner ${index + 1}`}
                                onChange={(e) =>
                                  handlePartnerLogoFile(index, e.target.files?.[0] || null)
                                }
                              />
                            </label>
                            <input
                              aria-label={`Partner ${index + 1} logo URL`}
                              placeholder="…or paste logo image URL"
                              value={partner.logoSrc.startsWith('data:') ? '' : partner.logoSrc}
                              onChange={(e) =>
                                setPartnersForm(
                                  partnersForm.map((item, i) =>
                                    i === index
                                      ? { ...item, logoSrc: e.target.value.trim() }
                                      : item,
                                  ),
                                )
                              }
                              className={`min-w-[180px] flex-1 rounded-lg border px-2.5 py-1.5 text-xs ${inputSurface}`}
                            />
                          </div>
                        </div>
                      ))}

                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setPartnersForm([
                              ...partnersForm,
                              {
                                id: `partner-${partnersForm.length + 1}`,
                                name: '',
                                shortName: '',
                                location: '',
                                description: '',
                                highlights: [],
                                logoSrc: '',
                                logoAlt: '',
                                logoWidth: 800,
                                logoHeight: 600,
                                logoPlate: 'none',
                                glow: 'rgba(13, 148, 136, 0.42)',
                                href: '',
                                linkLabel: 'Visit',
                                isActive: true,
                              },
                            ])
                          }
                          className={`inline-flex min-h-[42px] cursor-pointer items-center rounded-xl border px-4 py-2 text-xs font-semibold ${inputSurface}`}
                        >
                          Add partner
                        </button>
                        <button
                          type="button"
                          onClick={handleSavePartners}
                          disabled={saving}
                          className="inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-xl bg-[#0B1220] px-5 py-2 text-xs font-semibold text-white hover:bg-[#162136] dark:bg-teal-500 dark:text-[#070B12]"
                        >
                          <Save className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{saving ? 'Saving...' : 'Save IT Support Partners'}</span>
                        </button>
                      </div>
                    </div>

                    <div className={`space-y-4 rounded-xl border p-4 sm:p-5 ${subSurface}`}>
                      <div>
                        <h2 className="font-mono text-xs font-bold uppercase">Testimonials</h2>
                        <p className={`mt-1 text-xs ${portalDark ? 'text-slate-400' : 'text-slate-500'}`}>
                          Real client words for the home page. The section stays hidden until
                          the first testimonial is added.
                        </p>
                      </div>
                      {testimonialsForm.map((item, index) => (
                        <div
                          key={`${item.id}-${index}`}
                          className={`space-y-2.5 rounded-xl border p-3 ${inputSurface}`}
                        >
                          <textarea
                            aria-label={`Testimonial ${index + 1} quote`}
                            placeholder="What did the client say?"
                            rows={2}
                            value={item.quote}
                            onChange={(e) =>
                              setTestimonialsForm(
                                testimonialsForm.map((entry, i) =>
                                  i === index ? { ...entry, quote: e.target.value } : entry,
                                ),
                              )
                            }
                            className={`w-full rounded-lg border px-2.5 py-2 text-xs ${inputSurface}`}
                          />
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                            <input
                              aria-label={`Testimonial ${index + 1} author`}
                              placeholder="Author name"
                              value={item.authorName}
                              onChange={(e) =>
                                setTestimonialsForm(
                                  testimonialsForm.map((entry, i) =>
                                    i === index
                                      ? { ...entry, authorName: e.target.value }
                                      : entry,
                                  ),
                                )
                              }
                              className={`rounded-lg border px-2.5 py-2 text-xs ${inputSurface}`}
                            />
                            <input
                              aria-label={`Testimonial ${index + 1} role`}
                              placeholder="Role"
                              value={item.authorRole}
                              onChange={(e) =>
                                setTestimonialsForm(
                                  testimonialsForm.map((entry, i) =>
                                    i === index
                                      ? { ...entry, authorRole: e.target.value }
                                      : entry,
                                  ),
                                )
                              }
                              className={`rounded-lg border px-2.5 py-2 text-xs ${inputSurface}`}
                            />
                            <input
                              aria-label={`Testimonial ${index + 1} organisation`}
                              placeholder="Organisation"
                              value={item.organisation}
                              onChange={(e) =>
                                setTestimonialsForm(
                                  testimonialsForm.map((entry, i) =>
                                    i === index
                                      ? { ...entry, organisation: e.target.value }
                                      : entry,
                                  ),
                                )
                              }
                              className={`rounded-lg border px-2.5 py-2 text-xs ${inputSurface}`}
                            />
                          </div>
                          <ImageUploadField
                            label="Author Photo"
                            value={item.avatarSrc || ''}
                            onChange={(next) =>
                              setTestimonialsForm((prev) =>
                                prev.map((entry, i) =>
                                  i === index ? { ...entry, avatarSrc: next } : entry,
                                ),
                              )
                            }
                            inputSurface={inputSurface}
                            onNotify={notify}
                          />
                          <div className="flex items-center gap-4">
                            <label className="flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold">
                              <input
                                type="checkbox"
                                checked={item.isActive !== false}
                                onChange={(e) =>
                                  setTestimonialsForm(
                                    testimonialsForm.map((entry, i) =>
                                      i === index
                                        ? { ...entry, isActive: e.target.checked }
                                        : entry,
                                    ),
                                  )
                                }
                                className="h-4 w-4 cursor-pointer accent-teal-600"
                              />
                              Live
                            </label>
                            <button
                              type="button"
                              className="cursor-pointer font-mono text-[11px] text-rose-500 underline"
                              onClick={() =>
                                setTestimonialsForm(
                                  testimonialsForm.filter((_, i) => i !== index),
                                )
                              }
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      ))}
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setTestimonialsForm([
                              ...testimonialsForm,
                              {
                                id: `testimonial-${testimonialsForm.length + 1}`,
                                quote: '',
                                authorName: '',
                                authorRole: '',
                                organisation: '',
                                avatarSrc: '',
                                isActive: true,
                              },
                            ])
                          }
                          className={`inline-flex min-h-[42px] cursor-pointer items-center rounded-xl border px-4 py-2 text-xs font-semibold ${inputSurface}`}
                        >
                          Add testimonial
                        </button>
                        <button
                          type="button"
                          onClick={handleSaveTestimonials}
                          disabled={saving}
                          className="inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-xl bg-[#0B1220] px-5 py-2 text-xs font-semibold text-white hover:bg-[#162136] dark:bg-teal-500 dark:text-[#070B12]"
                        >
                          <Save className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{saving ? 'Saving...' : 'Save Testimonials'}</span>
                        </button>
                      </div>
                    </div>

                  </div>
                )}

                {/* Navbar & Script */}
                {activeTab === 'content' && (
                  <div className="space-y-5">
                    <div className={`space-y-4 rounded-xl border p-4 sm:p-5 ${subSurface}`}>
                      <div>
                        <h2 className="font-mono text-xs font-bold uppercase">
                          Navbar · Brand, Links &amp; Contact Button
                        </h2>
                        <p className={`mt-1 text-xs ${portalDark ? 'text-slate-400' : 'text-slate-500'}`}>
                          Links are stored in the navbar menu (database). Desktop shows all
                          links; tick “Mobile only” to keep a link inside the phone menu only.
                        </p>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <label className="block text-xs font-semibold">
                          Brand name
                          <input
                            value={navbarForm.brandName}
                            onChange={(e) =>
                              setNavbarForm({ ...navbarForm, brandName: e.target.value })
                            }
                            className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${inputSurface}`}
                          />
                        </label>
                        <label className="block text-xs font-semibold">
                          Contact button label
                          <input
                            value={navbarForm.ctaLabel}
                            onChange={(e) =>
                              setNavbarForm({ ...navbarForm, ctaLabel: e.target.value })
                            }
                            className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${inputSurface}`}
                          />
                        </label>
                      </div>

                      <div className="space-y-2.5">
                        <div className="font-mono text-[10px] font-semibold tracking-[0.1em] uppercase opacity-60">
                          Navigation links
                        </div>
                        {navbarForm.links.map((link, index) => {
                          const known = NAV_HREF_OPTIONS.some((option) => option.value === link.href);
                          const patch = (partial: Partial<SiteNavLink>) =>
                            setNavbarForm((prev) => ({
                              ...prev,
                              links: prev.links.map((item, i) =>
                                i === index ? { ...item, ...partial } : item,
                              ),
                            }));
                          const move = (delta: -1 | 1) =>
                            setNavbarForm((prev) => {
                              const target = index + delta;
                              if (target < 0 || target >= prev.links.length) return prev;
                              const next = [...prev.links];
                              [next[index], next[target]] = [next[target], next[index]];
                              return { ...prev, links: next };
                            });
                          return (
                            <div
                              key={`${link.id}-${index}`}
                              className={`grid gap-2 rounded-xl border p-2.5 sm:grid-cols-12 sm:items-center ${inputSurface}`}
                            >
                              <input
                                aria-label="Link label"
                                value={link.label}
                                onChange={(e) => patch({ label: e.target.value })}
                                placeholder="Label"
                                className={`rounded-lg border px-2.5 py-1.5 text-xs sm:col-span-3 ${inputSurface}`}
                              />
                              <select
                                aria-label="Link destination"
                                value={known ? link.href : 'custom'}
                                onChange={(e) =>
                                  patch({
                                    href: e.target.value === 'custom' ? '' : e.target.value,
                                  })
                                }
                                className={`rounded-lg border px-2 py-1.5 text-xs sm:col-span-4 ${inputSurface}`}
                              >
                                {NAV_HREF_OPTIONS.map((option) => (
                                  <option key={option.value} value={option.value}>
                                    {option.label}
                                  </option>
                                ))}
                                <option value="custom">Custom external URL…</option>
                              </select>
                              {!known && (
                                <input
                                  aria-label="Custom URL"
                                  value={link.href}
                                  onChange={(e) => patch({ href: e.target.value })}
                                  placeholder="https://example.com"
                                  className={`rounded-lg border px-2.5 py-1.5 text-xs sm:col-span-5 ${inputSurface}`}
                                />
                              )}
                              <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold sm:col-span-2">
                                <input
                                  type="checkbox"
                                  checked={link.mobileOnly}
                                  onChange={(e) => patch({ mobileOnly: e.target.checked })}
                                />
                                Mobile only
                              </label>
                              <div className="flex items-center gap-1 sm:col-span-3 sm:justify-end">
                                <button
                                  type="button"
                                  onClick={() => move(-1)}
                                  disabled={index === 0}
                                  aria-label="Move link up"
                                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-300/60 disabled:opacity-30 dark:border-white/15"
                                >
                                  <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => move(1)}
                                  disabled={index === navbarForm.links.length - 1}
                                  aria-label="Move link down"
                                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-300/60 disabled:opacity-30 dark:border-white/15"
                                >
                                  <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setNavbarForm((prev) => ({
                                      ...prev,
                                      links: prev.links.filter((_, i) => i !== index),
                                    }))
                                  }
                                  aria-label="Remove link"
                                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-red-500/30 text-red-500"
                                >
                                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                        <button
                          type="button"
                          onClick={() =>
                            setNavbarForm((prev) => ({
                              ...prev,
                              links: [
                                ...prev.links,
                                {
                                  id: `new-${Date.now().toString(36)}`,
                                  label: 'New Link',
                                  href: '/',
                                  mobileOnly: false,
                                },
                              ],
                            }))
                          }
                          className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-xl border border-teal-500/40 bg-teal-500/10 px-3 py-1.5 text-xs font-semibold text-teal-700 dark:text-teal-300"
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Add Link</span>
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={handleSaveNavbar}
                        disabled={saving}
                        className="inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-xl bg-[#0B1220] px-5 py-2 text-xs font-semibold text-white hover:bg-[#162136] dark:bg-teal-500 dark:text-[#070B12]"
                      >
                        <Save className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{saving ? 'Saving...' : 'Save Navbar'}</span>
                      </button>
                    </div>

                    <div className={`space-y-4 rounded-xl border p-4 sm:p-5 ${subSurface}`}>
                      <div>
                        <h2 className="font-mono text-xs font-bold uppercase">
                          Custom Script (Embed)
                        </h2>
                        <p className={`mt-1 text-xs ${portalDark ? 'text-slate-400' : 'text-slate-500'}`}>
                          Paste an embed snippet — for example the Tectobox chat widget
                          script tag. It loads on every public page only while the
                          switch below is ON. The admin portal itself never loads it.
                        </p>
                      </div>

                      <label className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border p-3 text-xs font-semibold ${inputSurface}`}>
                        <span>
                          Custom script is{' '}
                          <span className={customScriptForm.enabled ? 'text-teal-600 dark:text-teal-300' : 'opacity-60'}>
                            {customScriptForm.enabled ? 'ON — live on the site' : 'OFF'}
                          </span>
                        </span>
                        <input
                          type="checkbox"
                          role="switch"
                          aria-label="Custom script on or off"
                          checked={customScriptForm.enabled}
                          onChange={(e) =>
                            setCustomScriptForm({ ...customScriptForm, enabled: e.target.checked })
                          }
                          className="h-5 w-5 shrink-0 cursor-pointer accent-teal-600"
                        />
                      </label>

                      <label className="block text-xs font-semibold">
                        Embed code
                        <textarea
                          rows={4}
                          spellCheck={false}
                          placeholder={'<script src="https://box.tect0nic.com/widget.js" data-key="wk_..."></script>'}
                          value={customScriptForm.code}
                          onChange={(e) =>
                            setCustomScriptForm({ ...customScriptForm, code: e.target.value })
                          }
                          className={`mt-1 w-full rounded-xl border px-3 py-2 font-mono text-xs ${inputSurface}`}
                        />
                      </label>
                      <p className={`text-[11px] ${portalDark ? 'text-slate-400' : 'text-slate-500'}`}>
                        Only paste code from services you trust — it runs in every
                        visitor's browser while ON.
                      </p>

                      <button
                        type="button"
                        onClick={handleSaveCustomScript}
                        disabled={saving}
                        className="inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-xl bg-[#0B1220] px-5 py-2 text-xs font-semibold text-white hover:bg-[#162136] dark:bg-teal-500 dark:text-[#070B12]"
                      >
                        <Save className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{saving ? 'Saving...' : 'Save Custom Script'}</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* System Settings */}
                {activeTab === 'settings' && (
                  <div className="space-y-5">
                    <div className={`space-y-3 rounded-xl border p-4 sm:p-5 ${subSurface}`}>
                      <h2 className="font-mono text-xs font-bold uppercase">
                        Tecto ID Admin Token
                      </h2>
                      <p className={`text-xs ${portalDark ? 'text-slate-400' : 'text-slate-500'}`}>
                        Used to allot tectomail mailboxes and sync them with Tecto ID.
                        Create/rotate it in Tecto ID → Developer panel (admin scope), paste
                        the new one here — it is verified with Tecto ID before saving and
                        stored encrypted. Current:{' '}
                        <strong>
                          {tectoTokenStatus
                            ? tectoTokenStatus.configured
                              ? `${tectoTokenStatus.masked} (${tectoTokenStatus.source})`
                              : 'not configured'
                            : 'loading…'}
                        </strong>
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <input
                          type="password"
                          value={tectoTokenInput}
                          onFocus={() => {
                            if (!tectoTokenStatus) loadTectoTokenStatus();
                          }}
                          onChange={(e) => setTectoTokenInput(e.target.value)}
                          placeholder="Paste new token (tecto_pat_…)"
                          aria-label="Tecto ID admin token"
                          autoComplete="off"
                          className={`min-w-[260px] flex-1 rounded-xl border px-3 py-2 font-mono text-xs ${inputSurface}`}
                        />
                        <button
                          type="button"
                          onClick={handleSaveTectoToken}
                          disabled={saving || !tectoTokenInput.trim()}
                          className="inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-xl bg-[#0B1220] px-5 py-2 text-xs font-semibold text-white disabled:opacity-50 dark:bg-teal-500 dark:text-[#070B12]"
                        >
                          <Save className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Verify & Save Token</span>
                        </button>
                        <button
                          type="button"
                          onClick={loadTectoTokenStatus}
                          className={`inline-flex min-h-[42px] cursor-pointer items-center rounded-xl border px-4 py-2 text-xs font-semibold ${inputSurface}`}
                        >
                          Check status
                        </button>
                      </div>
                      <p className={`text-xs ${portalDark ? 'text-slate-400' : 'text-slate-500'}`}>
                        Continue with Tecto ID client secret — stored encrypted, used only
                        server-side for the login handshake.
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <input
                          type="password"
                          value={tectoSecretInput}
                          onChange={(e) => setTectoSecretInput(e.target.value)}
                          placeholder="Paste Tecto ID client secret"
                          aria-label="Tecto ID client secret"
                          autoComplete="off"
                          className={`min-w-[260px] flex-1 rounded-xl border px-3 py-2 font-mono text-xs ${inputSurface}`}
                        />
                        <button
                          type="button"
                          disabled={saving || !tectoSecretInput.trim()}
                          onClick={async () => {
                            const res = await fetch('/api/admin/tecto-client-secret', {
                              method: 'PUT',
                              headers: { 'Content-Type': 'application/json' },
                              credentials: 'include',
                              body: JSON.stringify({ secret: tectoSecretInput.trim() }),
                            });
                            const json = await res.json().catch(() => null);
                            if (res.ok && json?.ok) {
                              setTectoSecretInput('');
                              notify('Tecto ID client secret saved');
                            } else notify(json?.error || 'Failed to save client secret');
                          }}
                          className="inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-xl bg-[#0B1220] px-5 py-2 text-xs font-semibold text-white disabled:opacity-50 dark:bg-teal-500 dark:text-[#070B12]"
                        >
                          <Save className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Save Client Secret</span>
                        </button>
                      </div>
                      <p className={`text-xs ${portalDark ? 'text-slate-400' : 'text-slate-500'}`}>
                        Urban Cloud PIN — admin image uploads are hosted on your Urban Cloud
                        (osama.totalh.net/files/tectonic) and stored as links. Verified with
                        Urban Cloud before saving, stored encrypted. Without it, uploads fall
                        back to local media hosting. Current:{' '}
                        <strong>
                          {urbanPinStatus
                            ? urbanPinStatus.configured
                              ? `configured (${urbanPinStatus.source})`
                              : 'not configured'
                            : 'unknown — check status'}
                        </strong>
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <input
                          type="password"
                          value={urbanPinInput}
                          onChange={(e) => setUrbanPinInput(e.target.value)}
                          placeholder="Paste Urban Cloud PIN"
                          aria-label="Urban Cloud PIN"
                          autoComplete="off"
                          className={`min-w-[260px] flex-1 rounded-xl border px-3 py-2 font-mono text-xs ${inputSurface}`}
                        />
                        <button
                          type="button"
                          disabled={saving || !urbanPinInput.trim()}
                          onClick={async () => {
                            const res = await fetch('/api/admin/urban-cloud-pin', {
                              method: 'PUT',
                              headers: { 'Content-Type': 'application/json' },
                              credentials: 'include',
                              body: JSON.stringify({ pin: urbanPinInput.trim() }),
                            });
                            const json = await res.json().catch(() => null);
                            if (res.ok && json?.ok) {
                              setUrbanPinInput('');
                              setUrbanPinStatus({ configured: true, source: 'settings' });
                              notify('Urban Cloud PIN saved — image uploads now host on Urban Cloud');
                            } else notify(json?.error || 'Failed to save Urban Cloud PIN');
                          }}
                          className="inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-xl bg-[#0B1220] px-5 py-2 text-xs font-semibold text-white disabled:opacity-50 dark:bg-teal-500 dark:text-[#070B12]"
                        >
                          <Save className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Verify & Save PIN</span>
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            const res = await fetch('/api/admin/urban-cloud-pin', { credentials: 'include' });
                            const json = await res.json().catch(() => null);
                            if (json?.ok) setUrbanPinStatus({ configured: Boolean(json.configured), source: json.source || 'none' });
                          }}
                          className={`inline-flex min-h-[42px] cursor-pointer items-center rounded-xl border px-4 py-2 text-xs font-semibold ${inputSurface}`}
                        >
                          Check status
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'company' && (
                  <div className="space-y-5">
                    <div className={`space-y-4 rounded-xl border p-4 sm:p-5 ${subSurface}`}>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="font-mono text-xs font-bold uppercase">Company Page Content</h2>
                        <button type="button" onClick={loadCompanyForm} className={`cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-semibold ${inputSurface}`}>
                          Load current
                        </button>
                      </div>
                      <div className="grid gap-3 sm:grid-cols-3">
                        {([
                          ['eyebrow', 'Eyebrow'], ['headlinePrefix', 'Headline (first part)'], ['headlineHighlight', 'Headline (highlight)'],
                        ] as const).map(([key, label]) => (
                          <label key={key} className="block text-xs font-semibold">{label}
                            <input value={companyForm[key]} onChange={(e) => setCompanyForm({ ...companyForm, [key]: e.target.value })} className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${inputSurface}`} />
                          </label>
                        ))}
                      </div>
                      <label className="block text-xs font-semibold">Lead
                        <textarea rows={2} value={companyForm.lead} onChange={(e) => setCompanyForm({ ...companyForm, lead: e.target.value })} className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${inputSurface}`} />
                      </label>
                      <label className="block text-xs font-semibold">Story / Mission
                        <textarea rows={3} value={companyForm.story} onChange={(e) => setCompanyForm({ ...companyForm, story: e.target.value })} className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${inputSurface}`} />
                      </label>
                      <div className="grid gap-3 sm:grid-cols-3">
                        <label className="block text-xs font-semibold">Stats (Label | Value, one per line)
                          <textarea rows={4} value={companyForm.statsText} onChange={(e) => setCompanyForm({ ...companyForm, statsText: e.target.value })} className={`mt-1 w-full rounded-xl border px-3 py-2 font-mono text-xs ${inputSurface}`} />
                        </label>
                        <label className="block text-xs font-semibold">Pillars (Title | Description)
                          <textarea rows={4} value={companyForm.missionsText} onChange={(e) => setCompanyForm({ ...companyForm, missionsText: e.target.value })} className={`mt-1 w-full rounded-xl border px-3 py-2 font-mono text-xs ${inputSurface}`} />
                        </label>
                        <label className="block text-xs font-semibold">Achievements (Title | Issuer | Year)
                          <textarea rows={4} value={companyForm.achievementsText} onChange={(e) => setCompanyForm({ ...companyForm, achievementsText: e.target.value })} className={`mt-1 w-full rounded-xl border px-3 py-2 font-mono text-xs ${inputSurface}`} />
                        </label>
                      </div>
                    </div>

                    <div className={`space-y-4 rounded-xl border p-4 sm:p-5 ${subSurface}`}>
                      <h2 className="font-mono text-xs font-bold uppercase">Contact & Socials</h2>
                      <div className="grid gap-3 sm:grid-cols-3">
                        {([
                          ['city', 'City'], ['country', 'Country'], ['coordinates', 'Coordinates'],
                          ['email', 'Email'], ['phone', 'Phone'], ['whatsapp', 'WhatsApp URL'],
                          ['facebook', 'Facebook URL'], ['linkedin', 'LinkedIn URL'],
                        ] as const).map(([key, label]) => (
                          <label key={key} className="block text-xs font-semibold">{label}
                            <input value={companyForm[key]} onChange={(e) => setCompanyForm({ ...companyForm, [key]: e.target.value })} className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm ${inputSurface}`} />
                          </label>
                        ))}
                      </div>
                      <button type="button" onClick={handleSaveCompany} disabled={saving} className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl bg-[#0B1220] px-6 py-2.5 text-xs font-semibold text-white dark:bg-teal-500 dark:text-[#070B12]">
                        <Save className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{saving ? 'Saving...' : 'Save Company & Contact'}</span>
                      </button>
                    </div>

                    <div className={`space-y-3 rounded-xl border p-4 sm:p-5 ${subSurface}`}>
                      <h2 className="font-mono text-xs font-bold uppercase">Roadmap</h2>
                      {roadmapItems.map((item) => (
                        <div key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs">
                          <span><strong>{item.quarter} {item.year}</strong> · {item.title} · {item.status} · {item.progress}%</span>
                          <button type="button" aria-label={`Delete roadmap ${item.title}`} onClick={async () => {
                            const res = await fetch(`/api/admin/roadmap/${item.id}`, { method: 'DELETE', credentials: 'include' });
                            if (res.ok) { notify('Roadmap item deleted'); loadCompanyForm(); refresh(); }
                          }} className="cursor-pointer rounded-full border border-rose-500/30 bg-rose-500/10 p-1.5 text-rose-500">
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      ))}
                      <button type="button" onClick={async () => {
                        const title = window.prompt('Roadmap item title');
                        if (!title) return;
                        const res = await fetch('/api/admin/roadmap', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify({ title }) });
                        if (res.ok) { notify('Roadmap item added'); loadCompanyForm(); refresh(); }
                      }} className={`inline-flex cursor-pointer items-center gap-1 rounded-xl border px-4 py-2 text-xs font-semibold ${inputSurface}`}>
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Add roadmap item
                      </button>
                    </div>
                  </div>
                )}

                {/* ─── 9. MY ACCOUNT & BIOMETRICS (ACCOUNTS SECTION) ──── */}
                {activeTab === 'settings' && user && (
                  <AdminAccountCenter
                    mode="my-account"
                    portalDark={portalDark}
                    user={{
                      uid: user.id,
                      email: user.email,
                      name: user.name,
                      role: user.role,
                    }}
                    onUserUpdated={(next) =>
                      setUser({
                        id: next.uid,
                        email: next.email,
                        name: next.name,
                        role: next.role,
                      })
                    }
                    onNotify={notify}
                  />
                )}

                {/* ─── 10. ACCOUNT MANAGEMENT (PEOPLE & PROGRAMS) ────────── */}
                {activeTab === 'settings' && user && (
                  <AdminAccountCenter
                    mode="management"
                    portalDark={portalDark}
                    user={{
                      uid: user.id,
                      email: user.email,
                      name: user.name,
                      role: user.role,
                    }}
                    onUserUpdated={(next) =>
                      setUser({
                        id: next.uid,
                        email: next.email,
                        name: next.name,
                        role: next.role,
                      })
                    }
                    onNotify={notify}
                  />
                )}

                {/* ─── 8. PRIMARY THEME & HERO MODE DEFAULTS TAB ──────────── */}
                {activeTab === 'theme' && (
                  <div className="space-y-5">
                    {/* Primary Color Theme */}
                    <div className={`space-y-4 rounded-xl border p-4 sm:p-5 ${subSurface}`}>
                      <div>
                        <h2 className="font-mono text-xs font-bold uppercase">
                          1. Primary Site Color Theme (First-Time Visitor Default)
                        </h2>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                          First-time visitors will load with this primary theme. Users can still
                          customize their own theme anytime from the top Theme dropdown.
                        </p>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                        {THEME_PRESETS.map((preset) => {
                          const isSelected = themeForm.presetId === preset.id;
                          return (
                            <button
                              key={preset.id}
                              type="button"
                              onClick={() =>
                                setThemeForm((prev) => ({
                                  ...prev,
                                  presetId: preset.id,
                                  bg: preset.bg,
                                  accent: preset.accent,
                                  cornerStyle: preset.cornerStyle,
                                }))
                              }
                              className={`flex cursor-pointer flex-col items-start gap-2 rounded-xl border p-3 text-left transition-all ${
                                isSelected
                                  ? 'border-teal-500 ring-2 ring-teal-500/30'
                                  : 'border-slate-200 hover:border-slate-400 dark:border-white/10'
                              } ${inputSurface}`}
                            >
                              <div className="flex w-full items-center justify-between">
                                <div className="flex items-center gap-1.5">
                                  <span
                                    className="h-5 w-5 rounded-full border border-black/15"
                                    style={{ backgroundColor: preset.bg }}
                                  />
                                  <span
                                    className="h-5 w-5 rounded-full border border-black/15"
                                    style={{ backgroundColor: preset.accent }}
                                  />
                                </div>
                                {isSelected && (
                                  <span className="rounded-full bg-teal-500/15 px-2 py-0.5 font-mono text-[9px] font-bold text-teal-600 dark:text-teal-300">
                                    PRIMARY
                                  </span>
                                )}
                              </div>
                              <div className="text-xs font-bold">{preset.name}</div>
                            </button>
                          );
                        })}
                      </div>

                      <div className="grid gap-3 pt-1 sm:grid-cols-3">
                        <label className="text-xs font-semibold">
                          Primary Background Hex
                          <div className="mt-1 flex items-center gap-2">
                            <input
                              type="color"
                              value={themeForm.bg}
                              onChange={(e) =>
                                setThemeForm({ ...themeForm, presetId: 'custom', bg: e.target.value })
                              }
                              className="h-9 w-10 cursor-pointer rounded-lg border border-slate-200 bg-transparent p-0.5"
                            />
                            <input
                              value={themeForm.bg}
                              onChange={(e) =>
                                setThemeForm({ ...themeForm, presetId: 'custom', bg: e.target.value })
                              }
                              className={`w-full rounded-xl border px-3 py-2 font-mono text-xs ${inputSurface}`}
                            />
                          </div>
                        </label>

                        <label className="text-xs font-semibold">
                          Primary Accent Hex
                          <div className="mt-1 flex items-center gap-2">
                            <input
                              type="color"
                              value={themeForm.accent}
                              onChange={(e) =>
                                setThemeForm({
                                  ...themeForm,
                                  presetId: 'custom',
                                  accent: e.target.value,
                                })
                              }
                              className="h-9 w-10 cursor-pointer rounded-lg border border-slate-200 bg-transparent p-0.5"
                            />
                            <input
                              value={themeForm.accent}
                              onChange={(e) =>
                                setThemeForm({
                                  ...themeForm,
                                  presetId: 'custom',
                                  accent: e.target.value,
                                })
                              }
                              className={`w-full rounded-xl border px-3 py-2 font-mono text-xs ${inputSurface}`}
                            />
                          </div>
                        </label>

                        <label className="text-xs font-semibold">
                          Corner Radius Style
                          <select
                            value={themeForm.cornerStyle}
                            onChange={(e) =>
                              setThemeForm({
                                ...themeForm,
                                cornerStyle: e.target.value as ThemeCornerStyle,
                              })
                            }
                            className={`mt-1 w-full rounded-xl border px-3 py-2 text-xs ${inputSurface}`}
                          >
                            <option value="sharp">Sharp (8px)</option>
                            <option value="editorial">Editorial (16px)</option>
                            <option value="soft">Soft (24px)</option>
                          </select>
                        </label>
                      </div>
                    </div>

                    {/* Primary Hero Surface Mode (01 Ink hover / 02 Smoke inside / 03 Lifted letters) */}
                    <div className={`space-y-4 rounded-xl border p-4 sm:p-5 ${subSurface}`}>
                      <div>
                        <h2 className="font-mono text-xs font-bold uppercase">
                          2. Primary Hero Surface Mode (Bottom-Right 3 Cards)
                        </h2>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                          Choose which of the 3 hero interaction modes loads first by default.
                        </p>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-3">
                        {(
                          [
                            {
                              id: 0 as const,
                              num: '01',
                              title: 'Ink hover',
                              desc: 'Light editorial card with ink hover spread',
                              cardStyle: 'bg-white text-[#111111] border-slate-200',
                            },
                            {
                              id: 1 as const,
                              num: '02',
                              title: 'Smoke inside',
                              desc: 'Dark noir card with smoke inside typography',
                              cardStyle: 'bg-[#111111] text-white border-[#111111]',
                            },
                            {
                              id: 2 as const,
                              num: '03',
                              title: 'Lifted letters',
                              desc: 'Accent surface with 3D lifted letter physics',
                              cardStyle: 'bg-[#0F766E] text-white border-[#0F766E]',
                            },
                          ] as const
                        ).map((m) => {
                          const isSelected = themeForm.defaultHeroMode === m.id;
                          return (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => setThemeForm({ ...themeForm, defaultHeroMode: m.id })}
                              className={`flex cursor-pointer flex-col justify-between rounded-2xl border p-4 text-left transition-all ${m.cardStyle} ${
                                isSelected ? 'ring-4 ring-teal-400/50 -translate-y-0.5' : 'opacity-75 hover:opacity-100'
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-mono text-xs opacity-70">{m.num}</span>
                                {isSelected && (
                                  <span className="rounded-full bg-white/20 px-2 py-0.5 font-mono text-[9.5px] font-bold uppercase backdrop-blur-xs">
                                    PRIMARY
                                  </span>
                                )}
                              </div>
                              <div className="mt-4">
                                <div className="text-sm font-bold">{m.title}</div>
                                <div className="mt-0.5 text-[11px] opacity-75">{m.desc}</div>
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      <button
                        type="button"
                        onClick={handleSaveThemeDefaults}
                        disabled={saving}
                        className="inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-xl bg-[#0B1220] px-5 py-2 text-xs font-semibold text-white hover:bg-[#162136] dark:bg-teal-500 dark:text-[#070B12]"
                      >
                        <Save className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{saving ? 'Saving...' : 'Save Primary Theme & Mode'}</span>
                      </button>
                    </div>

                    <div className={`space-y-4 rounded-xl border p-4 sm:p-5 ${subSurface}`}>
                      <div>
                        <h2 className="font-mono text-xs font-bold uppercase">
                          3. Hero Background Animation
                        </h2>
                        <p className={`mt-1 text-xs ${portalDark ? 'text-slate-400' : 'text-slate-500'}`}>
                          The animation behind the hero wordmark. Turn it on or off,
                          or swap it for another variant — new variants appear here
                          automatically when they are added to the registry.
                        </p>
                      </div>

                      <label className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border p-3 text-xs font-semibold ${inputSurface}`}>
                        <span>
                          Background animation is{' '}
                          <span className={heroBackgroundForm.enabled ? 'text-teal-600 dark:text-teal-300' : 'opacity-60'}>
                            {heroBackgroundForm.enabled ? 'ON — live on the site' : 'OFF'}
                          </span>
                        </span>
                        <input
                          type="checkbox"
                          role="switch"
                          aria-label="Hero background animation on or off"
                          checked={heroBackgroundForm.enabled}
                          onChange={(e) => {
                            setHeroBackgroundForm({
                              ...heroBackgroundForm,
                              enabled: e.target.checked,
                            })
                          }}
                          className="h-5 w-5 shrink-0 cursor-pointer accent-teal-600"
                        />
                      </label>

                      <label className="block text-xs font-semibold">
                        Animation variant
                        <select
                          aria-label="Hero background animation variant"
                          value={heroBackgroundForm.variant}
                          disabled={!heroBackgroundForm.enabled}
                          onChange={(e) =>
                            setHeroBackgroundForm({
                              ...heroBackgroundForm,
                              variant: e.target.value as HeroBackgroundVariant,
                            })
                          }
                          className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm disabled:opacity-50 ${inputSurface}`}
                        >
                          {HERO_BACKGROUND_VARIANTS.map((option) => (
                            <option key={option.id} value={option.id}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      </label>
                      <p className={`text-[11px] ${portalDark ? 'text-slate-400' : 'text-slate-500'}`}>
                        {
                          HERO_BACKGROUND_VARIANTS.find(
                            (option) => option.id === heroBackgroundForm.variant,
                          )?.description
                        }
                      </p>

                      <button
                        type="button"
                        onClick={handleSaveHeroBackground}
                        disabled={saving}
                        className="inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-xl bg-[#0B1220] px-5 py-2 text-xs font-semibold text-white hover:bg-[#162136] dark:bg-teal-500 dark:text-[#070B12]"
                      >
                        <Save className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{saving ? 'Saving...' : 'Save Background Animation'}</span>
                      </button>
                    </div>

                    <div className={`space-y-4 rounded-xl border p-4 sm:p-5 ${subSurface}`}>
                      <div>
                        <h2 className="font-mono text-xs font-bold uppercase">
                          4. Hero Hanging Tiles
                        </h2>
                        <p className={`mt-1 text-xs ${portalDark ? 'text-slate-400' : 'text-slate-500'}`}>
                          Turn the rope tiles on or off, pick an icon per tile, or upload a small transparent logo to hang instead of the icon.
                        </p>
                      </div>

                      <label className={`flex cursor-pointer items-center gap-2 rounded-xl border p-3 text-xs font-semibold ${inputSurface}`}>
                        <input
                          type="checkbox"
                          checked={tilesForm.enabled}
                          onChange={(e) =>
                            setTilesForm({ ...tilesForm, enabled: e.target.checked })
                          }
                        />
                        Show hanging tiles in the hero
                      </label>

                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                        {TILE_SLOTS.map((slot, index) => {
                          const iconKey = tilesForm.icons[slot.id] || slot.defaultIcon;
                          const Icon = TILE_ICONS[iconKey] || TILE_ICONS[slot.defaultIcon];
                          const logo = tilesForm.logos?.[slot.id] || '';
                          return (
                            <div
                              key={slot.id}
                              className={`flex items-center gap-3 rounded-xl border p-2.5 ${inputSurface}`}
                            >
                              <span
                                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-300/60 bg-white/60 dark:border-white/15 dark:bg-white/5"
                                style={{ color: slot.accent }}
                              >
                                {logo ? (
                                  <img src={logo} alt="" className="h-7 w-7 object-contain" />
                                ) : Icon ? (
                                  <Icon className="h-4 w-4" aria-hidden="true" />
                                ) : null}
                              </span>
                              <div className="min-w-0 flex-1">
                                <div className="font-mono text-[10px] tracking-[0.08em] uppercase opacity-60">
                                  Tile {String(index + 1).padStart(2, '0')} · {slot.id}
                                </div>
                                <select
                                  aria-label={`Icon for tile ${index + 1}`}
                                  value={iconKey}
                                  onChange={(e) =>
                                    setTilesForm({
                                      ...tilesForm,
                                      icons: { ...tilesForm.icons, [slot.id]: e.target.value },
                                    })
                                  }
                                  className={`mt-1 w-full rounded-lg border px-2 py-1.5 text-xs ${inputSurface}`}
                                >
                                  {TILE_ICON_OPTIONS.map((option) => (
                                    <option key={option.key} value={option.key}>
                                      {option.label}
                                    </option>
                                  ))}
                                </select>
                                <div className="mt-1.5 flex items-center gap-1.5">
                                  <label
                                    className={`inline-flex cursor-pointer items-center rounded-lg border px-2 py-1 text-[11px] font-semibold ${inputSurface}`}
                                  >
                                    {logo ? 'Replace logo' : 'Upload logo'}
                                    <input
                                      type="file"
                                      accept="image/png,image/webp,image/svg+xml,image/jpeg"
                                      className="hidden"
                                      aria-label={`Upload transparent logo for tile ${index + 1}`}
                                      onChange={(e) =>
                                        handleTileLogoFile(slot.id, e.target.files?.[0] || null)
                                      }
                                    />
                                  </label>
                                  {logo ? (
                                    <button
                                      type="button"
                                      className={`inline-flex cursor-pointer items-center rounded-lg border px-2 py-1 text-[11px] font-semibold ${inputSurface}`}
                                      onClick={() =>
                                        setTilesForm({
                                          ...tilesForm,
                                          logos: Object.fromEntries(
                                            Object.entries(tilesForm.logos || {}).filter(
                                              ([key]) => key !== slot.id,
                                            ),
                                          ),
                                        })
                                      }
                                    >
                                      Remove logo
                                    </button>
                                  ) : null}
                                </div>
                                <input
                                  type="url"
                                  placeholder="…or paste logo image URL (transparent)"
                                  aria-label={`Logo URL for tile ${index + 1}`}
                                  value={logo.startsWith('data:') ? '' : logo}
                                  onChange={(e) =>
                                    setTilesForm({
                                      ...tilesForm,
                                      logos: {
                                        ...(tilesForm.logos || {}),
                                        [slot.id]: e.target.value.trim(),
                                      },
                                    })
                                  }
                                  className={`mt-1.5 w-full rounded-lg border px-2 py-1.5 text-xs ${inputSurface}`}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <button
                        type="button"
                        onClick={handleSaveHangingTiles}
                        disabled={saving}
                        className="inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-xl bg-[#0B1220] px-5 py-2 text-xs font-semibold text-white hover:bg-[#162136] dark:bg-teal-500 dark:text-[#070B12]"
                      >
                        <Save className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{saving ? 'Saving...' : 'Save Hero Tiles'}</span>
                      </button>
                    </div>


                    {/* 5. Secondary Top Contact Bar Colors */}
                    <div className={`space-y-4 rounded-xl border p-4 sm:p-5 ${subSurface}`}>
                      <div>
                        <h2 className="font-mono text-xs font-bold uppercase">
                          5. Secondary Top Contact Bar Colors (Phone &amp; Email Bar)
                        </h2>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                          Customize the top utility bar background and text color so it stands out
                          clearly above the main header.
                        </p>
                      </div>

                      <div
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl px-4 py-2 font-mono text-xs"
                        style={{
                          backgroundColor: themeForm.topBarBg,
                          color: themeForm.topBarText,
                        }}
                      >
                        <span className="rounded-full border border-white/25 bg-white/15 px-3 py-1 font-bold backdrop-blur-md">
                          +880 1833 324902
                        </span>
                        <span className="rounded-full border border-white/25 bg-white/15 px-3 py-1 font-bold backdrop-blur-md">
                          support@tect0nic.com
                        </span>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <label className="text-xs font-semibold">
                          Top Bar Background Hex
                          <div className="mt-1 flex items-center gap-2">
                            <input
                              type="color"
                              value={themeForm.topBarBg}
                              onChange={(e) =>
                                setThemeForm({ ...themeForm, topBarBg: e.target.value })
                              }
                              className="h-9 w-10 cursor-pointer rounded-lg border border-slate-200 bg-transparent p-0.5"
                            />
                            <input
                              value={themeForm.topBarBg}
                              onChange={(e) =>
                                setThemeForm({ ...themeForm, topBarBg: e.target.value })
                              }
                              className={`w-full rounded-xl border px-3 py-2 font-mono text-xs ${inputSurface}`}
                            />
                          </div>
                        </label>

                        <label className="text-xs font-semibold">
                          Top Bar Text Hex
                          <div className="mt-1 flex items-center gap-2">
                            <input
                              type="color"
                              value={themeForm.topBarText}
                              onChange={(e) =>
                                setThemeForm({ ...themeForm, topBarText: e.target.value })
                              }
                              className="h-9 w-10 cursor-pointer rounded-lg border border-slate-200 bg-transparent p-0.5"
                            />
                            <input
                              value={themeForm.topBarText}
                              onChange={(e) =>
                                setThemeForm({ ...themeForm, topBarText: e.target.value })
                              }
                              className={`w-full rounded-xl border px-3 py-2 font-mono text-xs ${inputSurface}`}
                            />
                          </div>
                        </label>
                      </div>

                      <button
                        type="button"
                        onClick={handleSaveThemeDefaults}
                        disabled={saving}
                        className="inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-xl bg-[#0B1220] px-5 py-2 text-xs font-semibold text-white hover:bg-[#162136] dark:bg-teal-500 dark:text-[#070B12]"
                      >
                        <Save className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{saving ? 'Saving...' : 'Save Top Bar Colors'}</span>
                      </button>
                    </div>
                  </div>
                )}
              </motion.div>
            )}
          </div>
        </main>
      </div>

      {toast && (
        <div
          role="status"
          className="fixed right-5 bottom-5 z-50 rounded-full bg-[#0B1220] px-4 py-2 text-xs font-semibold text-white shadow-xl"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
