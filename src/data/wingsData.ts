import type { CustomButtonSpec } from '../types/customButton';

export type WingMarkVariant = 'codex' | 'robo' | 'crest' | 'delta';

export interface WingTimelineEntry {
  year: string;
  milestone: string;
}

export interface WingStat {
  label: string;
  value: string;
}

export interface WingResourceLinks {
  logoUrl?: string;
  websiteUrl?: string;
  docsUrl?: string;
  fileUrl?: string;
  fileName?: string;
}

export interface TectonicWing {
  id: string;
  code: string;
  name: string;
  badge: string;
  teamType: string;
  markVariant: WingMarkVariant;
  stats: [WingStat, WingStat, WingStat];
  mission: string;
  capabilities: string[];
  techStack: string[];
  timeline: WingTimelineEntry[];
  hallOfFame: string;
  accentColor: string;
  sheetBg: string;
  resources?: WingResourceLinks;
  customButtons?: CustomButtonSpec[];
}

/**
 * Active Tect0nic Sub-Agencies ("Wings").
 * Adding a new entry here automatically renders an additional floating logo
 * in the Wings showcase and wires its full visual overview interface.
 */
export const TECTONIC_WINGS: TectonicWing[] = [
  {
    id: 'wing-codex',
    code: '01',
    name: 'CODEX',
    badge: 'Official Team',
    teamType: 'Software Development Team',
    markVariant: 'codex',
    stats: [
      { label: 'Achievements', value: '1+' },
      { label: 'Technologies', value: '5' },
      { label: 'Milestones', value: '2' },
    ],
    mission:
      'CODEX is an elite software development team dedicated to crafting innovative digital solutions. We specialize in building scalable, cloud-native applications that transform businesses and drive digital excellence through cutting-edge technologies and best practices.',
    capabilities: ['Custom ERP Solutions', 'SaaS Development', 'Cloud Migration'],
    techStack: ['React', 'Node.js', 'AWS', 'Docker', 'GraphQL'],
    timeline: [
      { year: '2025', milestone: 'Launch of Proprietary SaaS Platform' },
      { year: '2026', milestone: 'AI-Powered Development Tools Release' },
    ],
    hallOfFame: 'IIUC NextGEN Hackathon — placed 11th place',
    accentColor: '#F0287A',
    sheetBg: '#EAE6DD',
  },
  {
    id: 'wing-robo-avengers',
    code: '02',
    name: 'Robo Avengers',
    badge: 'Official Team',
    teamType: 'Innovation Team',
    markVariant: 'robo',
    stats: [
      { label: 'Achievements', value: '1+' },
      { label: 'Technologies', value: '4' },
      { label: 'Milestones', value: '4' },
    ],
    mission:
      'Robo Avengers is dedicated to pioneering IoT-based robotics research and development. We focus on creating intelligent automation solutions that bridge the physical and digital worlds, empowering industries and communities through cutting-edge robotic systems.',
    capabilities: ['Industrial Automation', 'Autonomous Drones', 'Smart Manufacturing'],
    techStack: ['ROS', 'C++', 'Computer Vision', 'IoT'],
    timeline: [
      { year: '2025', milestone: 'Line Following Robot (LFR) Development' },
      { year: '2025', milestone: 'Smart Blind Stick' },
      { year: '2024', milestone: 'IoT & First Robot Prototype' },
      { year: '2024', milestone: 'Traffic Management Academic Project' },
    ],
    hallOfFame: '2nd Place — BGC CSE Fest',
    accentColor: '#3A9AD9',
    sheetBg: '#E3EAF0',
  },
];
