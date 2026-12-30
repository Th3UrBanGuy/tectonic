import type { CustomButtonSpec } from '../types/customButton';

export type VectorPattern =
  | 'wave'
  | 'radar'
  | 'grid'
  | 'orbit'
  | 'prism'
  | 'helix'
  | 'lattice'
  | 'pulse'
  | 'strata'
  | 'mesh'
  | 'beacon';

export interface ProjectCardArtwork {
  kind: 'photo' | 'vector';
  src?: string;
  alt: string;
  bgGradient: string;
  accent: string;
  glyphLabel?: string;
  vectorPattern?: VectorPattern;
}

export interface ProjectOutcome {
  label: string;
  value: string;
}

export interface ProjectLinks {
  liveUrl?: string;
  previewNormalUrl?: string;
  previewAdminUrl?: string;
  docsUrl?: string;
  repoUrl?: string;
  architectureFileUrl?: string;
  architectureFileName?: string;
}

export interface TectonicProject {
  id: string;
  index: string;
  client: string;
  title: string;
  category: string;
  year: string;
  duration: string;
  headlineMetric: string;
  summary: string;
  architectureNote: string;
  outcomeNote: string;
  sheetBg: string;
  techStack: string[];
  outcomes: ProjectOutcome[];
  artwork: ProjectCardArtwork;
  links?: ProjectLinks;
  screenshots?: { mobile?: string[]; pc?: string };
  customButtons?: CustomButtonSpec[];
}

export const TECTONIC_PROJECTS: TectonicProject[] = [
  // Batch 01 (01–05) — Seeded from https://tect0nic.com/portfolio
  {
    id: 'amader-bazar',
    index: '01',
    client: 'SkyLine Retail Group',
    title: 'Amader Bazar',
    category: 'E-commerce',
    year: '2025',
    duration: '12 Weeks',
    headlineMetric: '99.9% Performance',
    summary:
      'High-performance e-commerce ecosystem built to replace traditional inventory lag with sub-second load times and seamless checkout.',
    architectureNote:
      'Developed a full-stack ecosystem using Next.js 15 App Router, Serverless Edge Functions, distributed edge caching, and secure Stripe integration.',
    outcomeNote:
      'Achieved 99.9% performance scores with edge caching, zero-lag catalog browsing, and secure Stripe checkout — 1st Place at BGCTUB IT Fest Web Hackathon.',
    sheetBg: '#f4c9b4',
    techStack: ['Next.js 15', 'TypeScript', 'Edge Functions', 'Stripe'],
    outcomes: [
      { label: 'Performance', value: '99.9% score' },
      { label: 'Page Loads', value: 'Sub-second' },
      { label: 'Recognition', value: '1st Place BGCTUB' },
    ],
    artwork: {
      kind: 'photo',
      src: 'https://fiverr-res.cloudinary.com/images/t_main1,q_auto,f_auto,q_auto,f_auto/gigs/298453987/original/c53dde9b276de00b53844af875dfb74341ced72d/create-an-ecommerce-website-using-woocommerce.png',
      alt: 'Amader Bazar full-stack e-commerce storefront interface',
      bgGradient: 'linear-gradient(155deg, #1b2845 0%, #274060 100%)',
      accent: '#3A9AD9',
      glyphLabel: 'AB',
      vectorPattern: 'wave',
    },
  },
  {
    id: 'gym-management-system',
    index: '02',
    client: 'Titan Fitness Labs',
    title: 'Gym Management System',
    category: 'Software',
    year: '2025',
    duration: '10 Weeks',
    headlineMetric: '500+ Active Members',
    summary:
      'Multi-role fitness operations platform eliminating manual attendance tracking, fragmented payment records, and member churn.',
    architectureNote:
      'Engineered a role-based web application with dedicated dashboards for admins, trainers, and students backed by automated billing and workout logs.',
    outcomeNote:
      'Automated recurring billing, attendance checks, and real-time workout tracking for over 500+ active members.',
    sheetBg: '#d7e7f2',
    techStack: ['React', 'Node.js', 'PostgreSQL', 'Docker'],
    outcomes: [
      { label: 'Active Members', value: '500+ tracked' },
      { label: 'User Roles', value: 'Admin · Trainer · Student' },
      { label: 'Billing Flow', value: '100% automated' },
    ],
    artwork: {
      kind: 'photo',
      src: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQUC7Z16T3ZJgxJHplhi0JmPlSTLVGcd3bCt3O0GaXn2yQvSmJYjj8UEdNn&s=10',
      alt: 'Gym Management System multi-role dashboard for Titan Fitness Labs',
      bgGradient: 'linear-gradient(155deg, #16181d 0%, #2c3038 100%)',
      accent: '#E8B51A',
      glyphLabel: 'GM',
      vectorPattern: 'pulse',
    },
  },
  {
    id: 'dev-resume-template',
    index: '03',
    client: 'OpenSource Community',
    title: 'Dev Resume Template',
    category: 'Web Tool',
    year: '2025',
    duration: '6 Weeks',
    headlineMetric: '100% Responsive',
    summary:
      'Developer-centric portfolio and resume web tool built to showcase live project demos and technical GitHub metrics beyond static PDFs.',
    architectureNote:
      'Designed a modular static-first React and TypeScript template prioritizing interactive project showcases and visual tech-stack matrices.',
    outcomeNote:
      'Delivered a 100% responsive developer identity system with sub-second navigation performance and zero-config deployment.',
    sheetBg: '#f2ded0',
    techStack: ['React', 'TypeScript', 'Tailwind CSS', 'GitHub API'],
    outcomes: [
      { label: 'Responsiveness', value: '100% mobile-ready' },
      { label: 'Navigation', value: 'Sub-second' },
      { label: 'Distribution', value: 'Open Source' },
    ],
    artwork: {
      kind: 'photo',
      src: 'https://smashresume.com/wp-content/uploads/edd/2018/09/Simple-Developers-Resume-700x525.jpg',
      alt: 'Dev Resume Template layout showcasing developer portfolio and metrics',
      bgGradient: 'linear-gradient(155deg, #102a24 0%, #245c4b 100%)',
      accent: '#3C873A',
      glyphLabel: 'DR',
      vectorPattern: 'grid',
    },
  },
  {
    id: 'smart-todo-canvas',
    index: '04',
    client: 'FocusFlow Systems',
    title: 'SmartTodoCanvas',
    category: 'Productivity',
    year: '2025',
    duration: '8 Weeks',
    headlineMetric: 'AI Spatial Canvas',
    summary:
      'Spatial productivity workspace replacing flat list-based task managers with an infinite zooming canvas for complex workflow visualization.',
    architectureNote:
      'Developed an infinite zooming canvas with AI-powered automatic task categorization and collision-free non-overlapping drag-and-drop.',
    outcomeNote:
      'Increased task visibility and workflow speed via real-time AI-powered task assistance and spatial grouping.',
    sheetBg: '#d6e3f4',
    techStack: ['React', 'TypeScript', 'Canvas API', 'Generative AI'],
    outcomes: [
      { label: 'Workspace', value: 'Infinite zoom' },
      { label: 'Organization', value: 'AI auto-tagging' },
      { label: 'Interaction', value: 'Zero-overlap DnD' },
    ],
    artwork: {
      kind: 'photo',
      src: 'https://img.freepik.com/premium-photo/digital-task-mastery-flat-vector-illustration-efficient-todo-management_839035-712021.jpg',
      alt: 'SmartTodoCanvas infinite spatial task management interface',
      bgGradient: 'linear-gradient(155deg, #1b1d22 0%, #32363f 100%)',
      accent: '#F08A2A',
      glyphLabel: 'ST',
      vectorPattern: 'orbit',
    },
  },
  {
    id: 'secondbrains-app',
    index: '05',
    client: 'EduTech Insights',
    title: 'Secondbrains.app',
    category: 'Collaborative Research',
    year: '2025',
    duration: '12 Weeks',
    headlineMetric: 'Live AI Research',
    summary:
      'Centralized collaborative research hub solving scattered study materials with live-editing boards and automated concept extraction.',
    architectureNote:
      'Built real-time multi-user editing boards paired with Google Generative AI pipelines for instant summarization of research notes.',
    outcomeNote:
      'Integrated real-time team collaboration with automated concept extraction via Google Generative AI.',
    sheetBg: '#e4dcf2',
    techStack: ['Next.js', 'Google Gemini', 'WebSockets', 'TypeScript'],
    outcomes: [
      { label: 'Collaboration', value: 'Live boards' },
      { label: 'AI Engine', value: 'Google GenAI' },
      { label: 'Workflow', value: 'Auto concept map' },
    ],
    artwork: {
      kind: 'photo',
      src: 'https://miro.medium.com/v2/resize:fit:1200/1*63rqaLkU67RJxfgovFQ_CA.png',
      alt: 'Secondbrains.app collaborative research hub with AI summarization',
      bgGradient: 'linear-gradient(155deg, #1f172b 0%, #37284d 100%)',
      accent: '#A78BFA',
      glyphLabel: 'SB',
      vectorPattern: 'helix',
    },
  },

  // Batch 02 (06–09) — Seeded from https://tect0nic.com/portfolio
  {
    id: 'grocery-mart',
    index: '06',
    client: 'FreshPick Markets',
    title: 'GroceryMart',
    category: 'E-commerce',
    year: '2025',
    duration: '11 Weeks',
    headlineMetric: 'Real-Time Sync',
    summary:
      'Decoupled grocery commerce platform eliminating synchronization gaps between front-end shopping carts and back-end warehouse stock.',
    architectureNote:
      'Developed a decoupled Next.js storefront and Django REST backend with real-time inventory updates and an automated custom admin dashboard.',
    outcomeNote:
      'Streamlined end-to-end order fulfillment with live stock accuracy across front-end shopping and back-end inventory.',
    sheetBg: '#dce8e0',
    techStack: ['Next.js', 'Django', 'Python', 'PostgreSQL'],
    outcomes: [
      { label: 'Architecture', value: 'Decoupled API' },
      { label: 'Inventory', value: 'Real-time sync' },
      { label: 'Fulfillment', value: 'Automated admin' },
    ],
    artwork: {
      kind: 'photo',
      src: 'https://mir-s3-cdn-cf.behance.net/project_modules/max_1200/f408cf128079499.614ef83489687.png',
      alt: 'GroceryMart decoupled e-commerce and inventory management platform',
      bgGradient: 'linear-gradient(155deg, #11221c 0%, #1d3a30 100%)',
      accent: '#48C78E',
      glyphLabel: 'GR',
      vectorPattern: 'lattice',
    },
  },
  {
    id: 'candidate-evaluation-ai',
    index: '07',
    client: 'TalentStream HR',
    title: 'Candidate Evaluation AI',
    category: 'Human Resources',
    year: '2026',
    duration: '10 Weeks',
    headlineMetric: '-70% Screening Time',
    summary:
      'Automated recruitment intelligence platform addressing human bias and screening bottlenecks across high-volume applicant pools.',
    architectureNote:
      'Developed an LLM-driven evaluation pipeline that automates structured resume parsing, rubric scoring, and candidate profiling.',
    outcomeNote:
      'Reduced resume screening time by 70% while delivering objective, data-driven candidate rankings.',
    sheetBg: '#d9e3f0',
    techStack: ['Python', 'LLMs', 'React', 'Node.js'],
    outcomes: [
      { label: 'Screening Time', value: '-70% faster' },
      { label: 'Evaluation', value: 'Data-driven' },
      { label: 'Pipeline', value: 'Automated LLM' },
    ],
    artwork: {
      kind: 'photo',
      src: 'https://static.vecteezy.com/system/resources/previews/042/346/262/non_2x/ai-in-financial-management-call-center-online-people-are-using-artificial-intelligence-to-use-money-efficiently-online-robots-with-innovative-technologies-help-financiers-automate-bank-payments-vector.jpg',
      alt: 'Candidate Evaluation AI automated resume parsing and ranking platform',
      bgGradient: 'linear-gradient(155deg, #101828 0%, #1d2939 100%)',
      accent: '#38BDF8',
      glyphLabel: 'CE',
      vectorPattern: 'prism',
    },
  },
  {
    id: 'pdf-rag-poc',
    index: '08',
    client: 'InteleDoc Solutions',
    title: 'PDF RAG PoC',
    category: 'AI Engineering',
    year: '2026',
    duration: '9 Weeks',
    headlineMetric: 'Async RAG Pipeline',
    summary:
      'High-concurrency document intelligence system for extracting grounded answers from massive PDF repositories without manual search.',
    architectureNote:
      'Developed a Retrieval-Augmented Generation pipeline indexing PDF embeddings into Qdrant, orchestrated by asynchronous BullMQ workers and Redis.',
    outcomeNote:
      'Enabled high-concurrency, grounded chat-based document querying via an asynchronous BullMQ and Redis worker architecture.',
    sheetBg: '#f4d9e3',
    techStack: ['Qdrant', 'BullMQ', 'Redis', 'Node.js'],
    outcomes: [
      { label: 'Vector Store', value: 'Qdrant indexed' },
      { label: 'Concurrency', value: 'BullMQ + Redis' },
      { label: 'Retrieval', value: 'Grounded RAG' },
    ],
    artwork: {
      kind: 'photo',
      src: 'https://miro.medium.com/v2/resize:fit:1358/1*QEhHhCL51-VAc1BL3iprSA.jpeg',
      alt: 'PDF RAG PoC vector indexing and chat-based document retrieval architecture',
      bgGradient: 'linear-gradient(155deg, #27131d 0%, #4b1d33 100%)',
      accent: '#F0287A',
      glyphLabel: 'RG',
      vectorPattern: 'mesh',
    },
  },
  {
    id: 'urban-pos',
    index: '09',
    client: 'Urban Retail Co.',
    title: 'Urban POS',
    category: 'Software',
    year: '2026',
    duration: '12 Weeks',
    headlineMetric: 'Live Multi-Store POS',
    summary:
      'Modular point-of-sale system engineered for multi-store retail chains needing isolated access centers and live pricing synchronization.',
    architectureNote:
      'Engineered a modular POS with separate Access Centers, real-time live pricing triggers via ExchangeRate API, and serverless Firebase scaling.',
    outcomeNote:
      'Integrated ExchangeRate API for instant multi-currency pricing accuracy and Firebase for resilient serverless scaling across branches.',
    sheetBg: '#f6e4b8',
    techStack: ['React', 'Firebase', 'ExchangeRate API', 'TypeScript'],
    outcomes: [
      { label: 'Pricing Sync', value: 'Live ExchangeRate' },
      { label: 'Scaling', value: 'Firebase Serverless' },
      { label: 'Architecture', value: 'Modular Access' },
    ],
    artwork: {
      kind: 'photo',
      src: 'https://mir-s3-cdn-cf.behance.net/projects/404/1de2be167601063.Y3JvcCwxMzgwLDEwODAsMTAsMA.png',
      alt: 'Urban POS modular multi-store point-of-sale interface',
      bgGradient: 'linear-gradient(155deg, #241914 0%, #442c20 100%)',
      accent: '#FB923C',
      glyphLabel: 'UP',
      vectorPattern: 'beacon',
    },
  },
];
