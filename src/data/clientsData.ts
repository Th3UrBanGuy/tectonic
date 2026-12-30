import { TECTONIC_PROJECTS, type TectonicProject } from './projectsData';
import type { CustomButtonSpec } from '../types/customButton';

export type ClientSectorGroup =
  | 'All'
  | 'E-commerce'
  | 'Software'
  | 'AI & Research'
  | 'Productivity & Tools';

export type ClientMarkStyle =
  | 'skyline'
  | 'titan'
  | 'opensource'
  | 'focusflow'
  | 'edutech'
  | 'freshpick'
  | 'talentstream'
  | 'inteledoc'
  | 'urban';

export interface ClientProfileDetail {
  name?: string;
  location?: string;
  engagementType?: string;
  companyOverview?: string;
  whatWeBuilt?: string;
  deliverables?: string[];
  websiteUrl?: string;
  logoUrl?: string;
  customButtons?: CustomButtonSpec[];
}

export interface TectonicClient {
  id: string;
  index: string;
  name: string;
  projectId: string;
  projectTitle: string;
  category: string;
  sectorGroup: Exclude<ClientSectorGroup, 'All'>;
  year: string;
  headlineMetric: string;
  summary: string;
  accent: string;
  mark: ClientMarkStyle;
  techStack: string[];
  location: string;
  engagementType: string;
  companyOverview: string;
  whatWeBuilt: string;
  deliverables: string[];
  websiteUrl?: string;
  logoUrl?: string;
  customButtons?: CustomButtonSpec[];
}

export interface EcosystemPartner {
  id: string;
  name: string;
  category: string;
  description?: string;
  since: string;
}

export interface IndustryVertical {
  id: string;
  slug: string;
  name: string;
  description: string;
}

const MARK_BY_PROJECT_ID: Record<string, ClientMarkStyle> = {
  'amader-bazar': 'skyline',
  'gym-management-system': 'titan',
  'dev-resume-template': 'opensource',
  'smart-todo-canvas': 'focusflow',
  'secondbrains-app': 'edutech',
  'grocery-mart': 'freshpick',
  'candidate-evaluation-ai': 'talentstream',
  'pdf-rag-poc': 'inteledoc',
  'urban-pos': 'urban',
};

const DEMO_CLIENT_PROFILES: Record<string, ClientProfileDetail> = {
  'skyline retail group': {
    location: 'Dhaka & Chattogram, BD',
    engagementType: 'Full-Stack Commerce Architecture',
    companyOverview:
      'SkyLine Retail Group operates high-volume consumer storefronts requiring sub-second catalog browsing and reliable checkout under flash-sale traffic.',
    whatWeBuilt:
      'Re-engineered their commerce backbone with Next.js 15 App Router, edge caching, and Stripe payment orchestration — cutting inventory lag and achieving 99.9% performance.',
    deliverables: ['Edge Storefront', 'Stripe Checkout Flow', 'Real-Time Inventory Cache'],
    websiteUrl: 'https://tect0nic.com/portfolio/1',
  },
  'titan fitness labs': {
    location: 'Chattogram, BD',
    engagementType: 'Multi-Role SaaS Platform',
    companyOverview:
      'Titan Fitness Labs manages multi-branch athletic training centers, coaching schedules, and recurring member subscriptions.',
    whatWeBuilt:
      'Delivered a unified multi-role operations platform with dedicated portals for admins, trainers, and 500+ active members, automating billing and live workout tracking.',
    deliverables: ['Admin & Trainer Portals', 'Automated Billing Engine', 'Live Attendance Tracker'],
    websiteUrl: 'https://tect0nic.com/portfolio/2',
  },
  'opensource community': {
    location: 'Global · Open Source',
    engagementType: 'Developer Experience Tooling',
    companyOverview:
      'A global community of software engineers seeking interactive, live-demo-first alternatives to static PDF resumes.',
    whatWeBuilt:
      'Designed and open-sourced a responsive developer identity template integrating live project previews, GitHub metrics, and visual tech-stack matrices.',
    deliverables: ['Interactive Portfolio Engine', 'GitHub Metrics View', 'Sub-Second Navigation'],
    websiteUrl: 'https://tect0nic.com/portfolio/3',
  },
  'focusflow systems': {
    location: 'Remote · Productivity',
    engagementType: 'AI-Assisted Spatial UI',
    companyOverview:
      'FocusFlow Systems builds visual workflow software for engineering and product teams outgrowing linear to-do lists.',
    whatWeBuilt:
      'Built an infinite-zoom spatial task canvas featuring AI auto-categorization and collision-free drag-and-drop scheduling.',
    deliverables: ['Infinite Zoom Canvas', 'AI Task Categorizer', 'Non-Overlapping DnD'],
    websiteUrl: 'https://tect0nic.com/portfolio/4',
  },
  'edutech insights': {
    location: 'South Asia · EdTech',
    engagementType: 'Collaborative AI Workspace',
    companyOverview:
      'EduTech Insights helps academic teams and researchers synthesize scattered notes into structured, searchable knowledge.',
    whatWeBuilt:
      'Created Secondbrains.app — a real-time collaborative board paired with Google Generative AI concept extraction and instant summarization.',
    deliverables: ['Live Editing Boards', 'Google GenAI Summarizer', 'Concept Extraction Graph'],
    websiteUrl: 'https://tect0nic.com/portfolio/5',
  },
  'freshpick markets': {
    location: 'Regional Retail Network',
    engagementType: 'Omnichannel Grocery Core',
    companyOverview:
      'FreshPick Markets runs fast-moving perishable grocery fulfillment where storefront stock must match warehouse shelves in real time.',
    whatWeBuilt:
      'Architected a decoupled Next.js and Django platform with live inventory synchronization and an automated fulfillment admin console.',
    deliverables: ['Next.js Storefront', 'Django REST Core', 'Automated Fulfillment Console'],
    websiteUrl: 'https://tect0nic.com/portfolio/6',
  },
  'talentstream hr': {
    location: 'Enterprise HR Tech',
    engagementType: 'Applied LLM Pipeline',
    companyOverview:
      'TalentStream HR processes thousands of technical applications monthly and needed objective, structured candidate evaluation.',
    whatWeBuilt:
      'Engineered an LLM-driven resume parsing and rubric-scoring platform that reduced manual screening time by 70%.',
    deliverables: ['LLM Resume Parser', 'Structured Rubric Scorer', 'Candidate Ranking UI'],
    websiteUrl: 'https://tect0nic.com/portfolio/7',
  },
  'inteledoc solutions': {
    location: 'Enterprise Knowledge Ops',
    engagementType: 'RAG & Vector Infrastructure',
    companyOverview:
      'InteleDoc Solutions enables legal and operations teams to query massive multi-hundred-page PDF archives with grounded citations.',
    whatWeBuilt:
      'Built a high-concurrency PDF RAG pipeline indexing document embeddings in Qdrant via asynchronous BullMQ and Redis workers.',
    deliverables: ['Qdrant Vector Index', 'BullMQ + Redis Queue', 'Grounded Chat Retrieval'],
    websiteUrl: 'https://tect0nic.com/portfolio/8',
  },
  'urban retail co.': {
    location: 'Multi-Store Retail',
    engagementType: 'Modular POS & Pricing Sync',
    companyOverview:
      'Urban Retail Co. operates multi-branch retail outlets requiring role-isolated access centers and live currency/pricing updates.',
    whatWeBuilt:
      'Engineered Urban POS with modular Access Centers, ExchangeRate API live pricing triggers, and serverless Firebase scaling.',
    deliverables: ['Modular Access Centers', 'Live ExchangeRate Sync', 'Serverless Firebase POS'],
    websiteUrl: 'https://tect0nic.com/portfolio/9',
  },
};

function resolveSectorGroup(category: string): Exclude<ClientSectorGroup, 'All'> {
  if (category === 'E-commerce') return 'E-commerce';
  if (category === 'Software') return 'Software';
  if (
    category === 'AI Engineering' ||
    category === 'Collaborative Research' ||
    category === 'Human Resources'
  ) {
    return 'AI & Research';
  }
  return 'Productivity & Tools';
}

function toClient(
  project: TectonicProject,
  overrides?: Record<string, ClientProfileDetail>,
): TectonicClient {
  const key = project.client.trim().toLowerCase();
  const demo = DEMO_CLIENT_PROFILES[key] || {};
  const saved = overrides?.[key] || overrides?.[project.id];
  const dbOverride = saved || {};
  // Once admin saves a profile, their values win — including cleared ones.
  const pick = (savedVal: string | undefined, demoVal: string | undefined, fallback: string) =>
    saved ? savedVal || '' : demoVal || fallback;

  return {
    id: `client-${project.id}`,
    index: project.index,
    name: project.client,
    projectId: project.id,
    projectTitle: project.title,
    category: project.category,
    sectorGroup: resolveSectorGroup(project.category),
    year: project.year,
    headlineMetric: project.headlineMetric,
    summary: project.summary,
    accent: project.artwork.accent,
    mark: MARK_BY_PROJECT_ID[project.id] ?? 'skyline',
    techStack: project.techStack,
    location: pick(dbOverride.location, demo.location, 'Global Engagement'),
    engagementType: pick(dbOverride.engagementType, demo.engagementType, `${project.category} Delivery`),
    companyOverview: pick(
      dbOverride.companyOverview,
      demo.companyOverview,
      `${project.client} partnered with Tect0nic to modernize core ${project.category.toLowerCase()} workflows.`,
    ),
    whatWeBuilt: pick(dbOverride.whatWeBuilt, demo.whatWeBuilt, project.architectureNote),
    deliverables:
      dbOverride.deliverables && dbOverride.deliverables.length > 0
        ? dbOverride.deliverables
        : demo.deliverables || project.techStack.slice(0, 3),
    websiteUrl: dbOverride.websiteUrl || demo.websiteUrl || project.links?.liveUrl,
    logoUrl: dbOverride.logoUrl,
    customButtons: dbOverride.customButtons,
  };
}

export const CLIENT_SECTOR_FILTERS: ClientSectorGroup[] = [
  'All',
  'E-commerce',
  'Software',
  'AI & Research',
  'Productivity & Tools',
];

export function buildClientsFromProjects(
  projects: TectonicProject[],
  overrides?: Record<string, ClientProfileDetail>,
  hidden?: string[],
): TectonicClient[] {
  const hiddenSet = new Set((hidden || []).map((h) => h.trim().toLowerCase()));
  const fromProjects = projects
    .filter((project) => !hiddenSet.has(project.client.trim().toLowerCase()))
    .map((project) => toClient(project, overrides));
  // Standalone clients added from admin (profile exists, no project yet).
  const projectKeys = new Set(projects.map((p) => p.client.trim().toLowerCase()));
  const standalone: TectonicClient[] = Object.entries(overrides || {})
    .filter(([key, profile]) => !projectKeys.has(key) && !hiddenSet.has(key) && profile?.name)
    .map(([key, profile], i) => ({
      id: `client-standalone-${key}`,
      index: String(fromProjects.length + i + 1).padStart(2, '0'),
      name: profile.name as string,
      projectId: '',
      projectTitle: profile.engagementType || 'Client Partner',
      category: profile.engagementType || 'Partnership',
      sectorGroup: resolveSectorGroup(profile.engagementType || ''),
      year: '2026',
      headlineMetric: profile.location || 'Client Partner',
      summary: profile.companyOverview || '',
      accent: '#606060',
      mark: 'skyline',
      techStack: profile.deliverables || [],
      location: profile.location || '',
      engagementType: profile.engagementType || '',
      companyOverview: profile.companyOverview || '',
      whatWeBuilt: profile.whatWeBuilt || '',
      deliverables: profile.deliverables || [],
      websiteUrl: profile.websiteUrl || undefined,
      logoUrl: profile.logoUrl || undefined,
      customButtons: profile.customButtons,
    }));
  return [...fromProjects, ...standalone];
}

export const TECTONIC_CLIENTS: TectonicClient[] = buildClientsFromProjects(TECTONIC_PROJECTS);

/** Ecosystem partners seeded from https://tect0nic.com */
export const ECOSYSTEM_PARTNERS: EcosystemPartner[] = [
  { id: 'aws', name: 'AWS', category: 'Cloud Infrastructure', since: '2024' },
  { id: 'azure', name: 'Microsoft Azure', category: 'Enterprise Solutions', since: '2024' },
  { id: 'gcp', name: 'Google Cloud', category: 'AI & Machine Learning', since: '2025' },
  { id: 'docker', name: 'Docker', category: 'DevOps', since: '2023' },
  { id: 'kubernetes', name: 'Kubernetes', category: 'Orchestration', since: '2023' },
  { id: 'github', name: 'GitHub', category: 'Development', since: '2022' },
];

/** URL slug for a client page: /clients/<slug> */
export function clientSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function clientPagePath(name: string): string {
  return `/clients/${clientSlug(name)}`;
}

/** SPA navigate to a client page (App listens to popstate). */
export function openClientPage(name: string) {
  window.history.pushState(null, '', clientPagePath(name));
  window.dispatchEvent(new PopStateEvent('popstate'));
}
