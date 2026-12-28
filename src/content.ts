// Every word, link and skill on the site lives here.
// Updating the site after a resume change should only mean editing this file.

const asset = (path: string) => import.meta.env.BASE_URL + path;

export const PERSON = {
  name: 'Majuth Kira',
  title: 'Software Engineer',
  /** Shown after the title. Set to '' to leave the employer out. */
  employer: 'Shopify',
  location: 'Toronto, ON',
  email: 'majuthkira@gmail.com',
};

export const LINKS = {
  resume: asset('Majuth_Resume.pdf'),
  linkedin: 'https://www.linkedin.com/in/majuth/',
  github: 'https://github.com/majuth',
  email: `mailto:${PERSON.email}`,
};

export const ABOUT = {
  bio: "I'm a Software Engineer at Shopify, based in Toronto. I'm part of the Products Platform team, where I help product data load quickly and reliably for millions of merchants. I'm always interested in learning more about the many different areas of the tech industry!",
  education: {
    school: 'Toronto Metropolitan University',
    degree: 'Computer Science (Honours)',
    years: '2018 to 2023',
    honours: "Dean's List, 3.7 GPA",
  },
};

export type LandmarkId = 'rccs' | 'ops' | 'td' | 'shopify';

export interface Role {
  id: string;
  landmark: LandmarkId;
  company: string;
  title: string;
  dates: string;
  stats: { value: string; label: string }[];
  summary: string;
  more: string[];
  tags: string[];
}

/** Newest first: this is the order they appear along the road. */
export const ROLES: Role[] = [
  {
    id: 'shopify-swe2',
    landmark: 'shopify',
    company: 'Shopify',
    title: 'Software Engineer II',
    dates: 'Aug 2025 to now',
    stats: [
      { value: '20M', label: 'queries a day' },
      { value: '450 → 160ms', label: 'p95 latency' },
    ],
    summary: 'Owned the migration of Shop app product loading to a gRPC endpoint, using pipeline batching to optimize queries.',
    more: [
      'Built the hydration components of a Ruby gem that unified product loading for 8+ services.',
      'Led a no-downtime migration of product measurements into a dedicated MySQL table serving 4 million+ merchants.',
      'Batched up to 2,048 serial queries into one, helping raise the limit from 100 to 2,048 variants per product.',
      'Moved product caching to Rails cache, cutting caching costs by over 30%.',
    ],
    tags: ['Ruby', 'Rails', 'gRPC', 'Protobuf', 'MySQL', 'GraphQL', 'REST'],
  },
  {
    id: 'shopify-intern',
    landmark: 'shopify',
    company: 'Shopify',
    title: 'Software Engineer Intern',
    dates: 'Jan to Aug 2025',
    stats: [
      { value: 'Billions', label: 'of products covered' },
      { value: 'Millions', label: 'of discrepancies fixed' },
    ],
    summary: 'Designed and shipped a system that detects corrupted product data and heals it in the background.',
    more: [
      'Background jobs check 1% of product API traffic and fix discrepancies that blocked merchants.',
      'Prepared 20+ synthetic Playwright tests that caught API performance regressions.',
      'Found and resolved 20+ bugs in the Ruby codebase using stack traces and logging tools.',
    ],
    tags: ['Ruby', 'Background Jobs', 'Playwright'],
  },
  {
    id: 'td-2022',
    landmark: 'td',
    company: 'TD Bank',
    title: 'Software Engineer Intern',
    dates: 'May to Aug 2022',
    stats: [{ value: '5M+', label: 'Android users of the app' }],
    summary: "Developed reward partner menus for TD's Android banking app.",
    more: [
      'Implemented and tested modern mobile UI with designers and QA, using Figma.',
      'Worked with the back-end team to integrate secure, efficient REST APIs.',
    ],
    tags: ['Kotlin', 'Java', 'XML', 'Figma', 'REST'],
  },
  {
    id: 'ops-2022',
    landmark: 'ops',
    company: 'Ontario Ministry of Government and Consumer Services',
    title: 'Software Developer Intern',
    dates: 'Jan to Apr 2022',
    stats: [
      { value: '20%', label: 'better speed and API performance' },
      { value: '12+', label: 'UI elements' },
    ],
    summary: 'Developed a full-stack React website with scalable UI elements in Bootstrap and CSS.',
    more: ['Improved site speed and API performance through back-end work in Node.js.'],
    tags: ['React', 'Node.js', 'Bootstrap', 'CSS'],
  },
  {
    id: 'ops-2020',
    landmark: 'ops',
    company: 'Ontario Ministry of Government and Consumer Services',
    title: 'Systems Developer Intern',
    dates: 'Sep to Dec 2020',
    stats: [{ value: '50+', label: 'spreadsheets into Power BI' }],
    summary: 'Consolidated scattered data into spreadsheets that fed advanced statistics in Power BI.',
    more: ['Maintained PowerShell scripts that read Microsoft SQL data and generated Power BI reports.'],
    tags: ['PowerShell', 'SQL Server', 'Power BI'],
  },
  {
    id: 'rccs-2020',
    landmark: 'rccs',
    company: 'Ryerson Computing & Communication Services',
    title: 'Full Stack Developer Intern',
    dates: 'Jun to Aug 2020',
    stats: [
      { value: '10+', label: 'Workspace scripts' },
      { value: '15+', label: 'support pages' },
    ],
    summary: 'Extended Google Workspace apps with JavaScript scripts built on the Workspace API.',
    more: ['Developed client support pages for Ryerson Google Workspace using Adobe AEM.'],
    tags: ['JavaScript', 'Adobe AEM'],
  },
];

export interface Project {
  id: string;
  name: string;
  description: string;
  skills: string[];
  url: string;
  linkText: string;
  /** Poster colour. */
  color: string;
  /** Screenshot in public/images/projects. Without one, a simple screen is drawn. */
  image?: string;
  /** Desk object that also opens this project. */
  object?: 'basketball' | 'phone';
}

/**
 * To add a project, add an entry here. It gets a poster on the wall, a turn on
 * the monitor, and its skills get blocks. The wall resizes the posters to fit.
 */
export const PROJECTS: Project[] = [
  {
    id: 'contextualizer',
    name: 'AI Article Contextualizer',
    description: 'Ask questions about an article and get answers grounded in its text. A RAG app built on OpenAI embeddings and FAISS vector search.',
    skills: ['Python', 'LangChain', 'OpenAI API', 'FAISS', 'Streamlit'],
    url: 'https://github.com/majuth/ai-article',
    linkText: 'View the code',
    color: '#4a4fb5',
  },
  {
    id: 'basketball',
    name: 'Basketball Stats',
    description: 'A mobile-friendly Angular site with current NBA stats for all 450+ players and 30 teams.',
    skills: ['Angular', 'REST', 'Bootstrap', 'HTML', 'CSS', 'JavaScript'],
    url: 'https://majuth.github.io/basketball-stats-site-lite/index.html',
    linkText: 'Open the site',
    color: '#1f6582',
    image: 'basketball.jpg',
    object: 'basketball',
  },
  {
    id: 'slackbot',
    name: 'Slack Bot',
    description: 'A channel bot that runs commands and chats with people through a REST API integration.',
    skills: ['Python', 'Ngrok', 'REST', 'Git'],
    url: 'https://github.com/majuth/slack-demo',
    linkText: 'View the code',
    color: '#6b2a6d',
    object: 'phone',
  },
  {
    id: 'course-selection',
    name: 'Course Selection Site',
    description: 'A prototype for picking university courses, created for RUHacks 2021.',
    skills: ['React', 'JavaScript', 'CSS'],
    url: 'https://github.com/Ctrl-Alt-Defeat-RUHacks/RUPrint',
    linkText: 'View the code',
    color: '#245b57',
    image: 'course-selection.jpg',
  },
  {
    id: 'calculator',
    name: 'Android Calculator',
    description: 'A simple calculator app for Android.',
    skills: ['Kotlin', 'Java', 'XML'],
    url: 'https://github.com/majuth/Calculator-App',
    linkText: 'View the code',
    color: '#153bb9',
    image: 'calculator.jpg',
  },
];

/** Each group is a set of blocks on the skills stop. The first is shown to begin with. */
export const SKILL_GROUPS: { name: string; skills: string[] }[] = [
  { name: 'Highlights', skills: ['Ruby', 'Rails', 'Python', 'TypeScript', 'JavaScript', 'Java', 'Kotlin', 'React', 'Angular', 'Node.js', 'MySQL', 'GraphQL', 'gRPC', 'AWS', 'Docker', 'LangChain'] },
  { name: 'Languages', skills: ['Ruby', 'Java', 'Python', 'JavaScript', 'TypeScript', 'SQL', 'HTML', 'CSS', 'Kotlin', 'C', 'C++', 'Shell', 'PowerShell'] },
  { name: 'Frameworks', skills: ['React', 'Rails', 'Angular', 'Node.js', 'Bootstrap', 'LangChain', 'Streamlit'] },
  { name: 'Data and APIs', skills: ['MySQL', 'SQL Server', 'Firebase', 'SQLite', 'FAISS', 'GraphQL', 'REST', 'gRPC', 'Protobuf', 'OpenAI API'] },
  { name: 'Tools', skills: ['Git', 'AWS', 'Claude Code', 'Docker', 'Cursor', 'Playwright', 'Figma', 'Power BI', 'Jira', 'Bitbucket'] },
  { name: 'Practices', skills: ['Distributed Systems', 'Observability', 'Background Jobs', 'Code Review', 'Agile'] },
];

/** Where a skill was used, worked out from the roles and projects above. */
export function usedIn(skill: string): string[] {
  const roles = ROLES.filter((r) => r.tags.includes(skill)).map((r) => (r.landmark === 'ops' ? 'Ontario Ministry' : r.landmark === 'rccs' ? 'Ryerson CCS' : r.company));
  const projects = PROJECTS.filter((p) => p.skills.includes(skill)).map((p) => p.name);
  return [...new Set([...roles, ...projects])];
}

/** Camera stops, in scroll order. */
export const STOP = { title: 0, about: 1, firstRole: 2, projects: 2 + ROLES.length, skills: 3 + ROLES.length, contact: 4 + ROLES.length };

export const MENU = [
  { label: 'Home', id: 'home', stops: [STOP.title] },
  { label: 'About', id: 'about', stops: [STOP.about] },
  { label: 'Experience', id: ROLES[0].id, stops: ROLES.map((_, i) => STOP.firstRole + i) },
  { label: 'Projects', id: 'projects', stops: [STOP.projects] },
  { label: 'Skills', id: 'skills', stops: [STOP.skills] },
  { label: 'Contact', id: 'contact', stops: [STOP.contact] },
];

/** What is picked at the desk and among the blocks. */
export interface Selection { project: string; group: string; skill: string | null }
