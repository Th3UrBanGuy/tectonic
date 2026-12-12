export type TechStackId =
  | 'php'
  | 'nodejs'
  | 'nextjs'
  | 'python'
  | 'typescript'
  | 'react'
  | 'go'
  | 'rust'
  | 'postgresql'
  | 'docker'
  | 'kubernetes'
  | 'redis'
  | 'graphql'
  | 'terraform';

export interface TechStackItem {
  id: TechStackId;
  name: string;
  shortLabel: string;
  role: string;
  surface: 'dark' | 'light';
  accentColor: string;
  capabilityId: string;
}

export const TECH_STACK_ITEMS: TechStackItem[] = [
  {
    id: 'php',
    name: 'PHP 8.4',
    shortLabel: 'PHP',
    role: 'Enterprise Core & Legacy Modernization',
    surface: 'dark',
    accentColor: '#8892BF',
    capabilityId: 'distributed-systems',
  },
  {
    id: 'nodejs',
    name: 'Node.js',
    shortLabel: 'NODE',
    role: 'Event-Driven Edge & API Gateways',
    surface: 'light',
    accentColor: '#3C873A',
    capabilityId: 'distributed-systems',
  },
  {
    id: 'nextjs',
    name: 'Next.js',
    shortLabel: 'NEXT',
    role: 'Edge SSR & Operator Consoles',
    surface: 'dark',
    accentColor: '#FFFFFF',
    capabilityId: 'product-interfaces',
  },
  {
    id: 'python',
    name: 'Python',
    shortLabel: 'PYTHON',
    role: 'Streaming Ingestion & ML Services',
    surface: 'light',
    accentColor: '#3776AB',
    capabilityId: 'data-pipelines',
  },
  {
    id: 'typescript',
    name: 'TypeScript',
    shortLabel: 'TS',
    role: 'End-to-End Type-Safe Contracts',
    surface: 'dark',
    accentColor: '#3178C6',
    capabilityId: 'product-interfaces',
  },
  {
    id: 'go',
    name: 'Go',
    shortLabel: 'GO',
    role: 'High-Throughput Ledgers & Services',
    surface: 'light',
    accentColor: '#00ADD8',
    capabilityId: 'distributed-systems',
  },
  {
    id: 'react',
    name: 'React',
    shortLabel: 'REACT',
    role: 'Sub-Second Real-Time Dashboards',
    surface: 'dark',
    accentColor: '#61DAFB',
    capabilityId: 'product-interfaces',
  },
  {
    id: 'rust',
    name: 'Rust',
    shortLabel: 'RUST',
    role: 'Deterministic Zero-Copy Runtimes',
    surface: 'light',
    accentColor: '#DE5B2D',
    capabilityId: 'distributed-systems',
  },
  {
    id: 'postgresql',
    name: 'PostgreSQL',
    shortLabel: 'POSTGRES',
    role: 'Partitioned Transactional Storage',
    surface: 'dark',
    accentColor: '#5B8EC9',
    capabilityId: 'data-pipelines',
  },
  {
    id: 'docker',
    name: 'Docker',
    shortLabel: 'DOCKER',
    role: 'Immutable Runtime Packaging',
    surface: 'light',
    accentColor: '#2496ED',
    capabilityId: 'cloud-platform',
  },
  {
    id: 'kubernetes',
    name: 'Kubernetes',
    shortLabel: 'K8S',
    role: 'Multi-Region Cluster Orchestration',
    surface: 'dark',
    accentColor: '#326CE5',
    capabilityId: 'cloud-platform',
  },
  {
    id: 'redis',
    name: 'Redis',
    shortLabel: 'REDIS',
    role: 'Sub-Millisecond State & Streams',
    surface: 'light',
    accentColor: '#DC382D',
    capabilityId: 'data-pipelines',
  },
  {
    id: 'graphql',
    name: 'GraphQL',
    shortLabel: 'GRAPHQL',
    role: 'Federated Schema Gateways',
    surface: 'dark',
    accentColor: '#F0287A',
    capabilityId: 'product-interfaces',
  },
  {
    id: 'terraform',
    name: 'Terraform',
    shortLabel: 'TF',
    role: 'Declarative Cloud Infrastructure',
    surface: 'light',
    accentColor: '#7B42BC',
    capabilityId: 'cloud-platform',
  },
];

export const SPIRAL_SLOT_COUNT = TECH_STACK_ITEMS.length * 2;
