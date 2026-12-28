import type { CustomButtonSpec } from '../types/customButton';

export type CompanyMemberGroup = 'core' | 'management';

export interface CompanyMember {
  id: string;
  group?: CompanyMemberGroup;
  handle?: string;
  name: string;
  role: string;
  quote: string;
  roleColor: string;
  wingFocus: string;
  bio: string;
  imageUrl?: string;
  website?: string;
  customButtons?: CustomButtonSpec[];
  /** Exact portrait crop region within /assets/aistudio/image_e1295adc.png (1869x731) */
  portraitCrop: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
}

export interface CompanyPillar {
  index: string;
  title: string;
  description: string;
}

export const FOUNDERS_IMAGE_SRC = '/assets/aistudio/image_e1295adc.png';
export const FOUNDERS_IMAGE_DIMENSIONS = { width: 1869, height: 731 };

export const COMPANY_ABOUT = {
  eyebrow: 'About Tect0nic · Dual-Wing Engineering Collective',
  headline: 'Software precision meets intelligent robotics.',
  lead:
    'Tect0nic operates as a multidisciplinary software and robotics engineering collective headquartered around two specialized autonomous wings: CODEX and Robo Avengers.',
  story:
    'Founded by four engineers and builders, Tect0nic bridges enterprise cloud architecture with physical IoT automation. Whether shipping custom ERP & SaaS platforms under CODEX or prototyping autonomous drones and smart manufacturing systems under Robo Avengers, every system is engineered to perform reliably outside the lab.',
  stats: [
    { label: 'Founded', value: '2025' },
    { label: 'Active Wings', value: '02' },
    { label: 'Projects Delivered', value: '12+' },
    { label: 'Co-Founders', value: '04' },
  ],
};

export const COMPANY_PILLARS: CompanyPillar[] = [
  {
    index: '01',
    title: 'Cloud & Enterprise Systems (CODEX)',
    description:
      'Scalable React, Node.js, GraphQL, AWS, and Docker platforms spanning custom ERP backbones, SaaS products, and zero-friction cloud migrations.',
  },
  {
    index: '02',
    title: 'IoT & Applied Robotics (Robo Avengers)',
    description:
      'ROS, C++, Computer Vision, and embedded IoT automation spanning autonomous drones, smart assistive hardware, and industrial robotics.',
  },
  {
    index: '03',
    title: 'Competition-Tested Execution',
    description:
      'Validated across regional engineering showcases including 2nd Place at BGC CSE Fest and 11th Place at IIUC NextGEN Hackathon.',
  },
];

export const COMPANY_MEMBERS: CompanyMember[] = [
  {
    id: 'kazi-ahammad-ullah',
    name: 'Kazi Ahammad Ullah',
    role: 'CO-FOUNDER & CEO',
    quote: '“Vision, decision, leadership”',
    roleColor: '#38BDF8',
    wingFocus: 'Executive Direction · Tect0nic',
    bio: 'Leads strategic direction, institutional partnerships, and long-horizon roadmap alignment across both CODEX and Robo Avengers.',
    portraitCrop: { x: 24, y: 14, width: 390, height: 386 },
  },
  {
    id: 'alahi-majnur-osama',
    name: 'Alahi Majnur Osama',
    role: 'CO-FOUNDER & COO',
    quote: '“Operations, management, execution”',
    roleColor: '#A78BFA',
    wingFocus: 'Delivery Operations · CODEX & Robo Avengers',
    bio: 'Oversees engineering delivery cadence, cross-wing sprint execution, and operational readiness from prototype to deployment.',
    portraitCrop: { x: 482, y: 14, width: 390, height: 386 },
  },
  {
    id: 'tajwar-saiyeed-abid',
    name: 'Tajwar Saiyeed Abid',
    role: 'CO-FOUNDER & CTO',
    quote: '“Technology, development, product”',
    roleColor: '#FB923C',
    wingFocus: 'Systems Architecture · Engineering Core',
    bio: 'Directs software architecture, hardware-software integration, cloud infrastructure, and core technical standards across every release.',
    portraitCrop: { x: 942, y: 14, width: 390, height: 386 },
  },
  {
    id: 'md-tahmidul-alam-ahad',
    name: 'MD. Tahmidul Alam Ahad',
    role: 'CO-FOUNDER & CMO',
    quote: '“Marketing, branding, growth”',
    roleColor: '#34D399',
    wingFocus: 'Brand Identity & Growth · Tect0nic',
    bio: 'Shapes Tect0nic brand positioning, community outreach, product storytelling, and growth initiatives across engineering and robotics.',
    portraitCrop: { x: 1402, y: 14, width: 390, height: 386 },
  },
];
