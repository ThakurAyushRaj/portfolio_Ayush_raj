// The tools shown in "What I Build With" (components/Skills.tsx), group by group
// in the order they stand on its keyboard.
import { PROJECTS, type ProjectCaseStudy } from './projects';

export type SkillGroupId = 'languages' | 'frontend' | 'backend' | 'database' | 'voice' | 'cloud';

interface Tool {
  name: string;
  /** The name on its tile, where the full one is long. */
  short?: string;
  /** Left out where the CV names a skill without a level. */
  level?: 'Advanced' | 'Proficient';
  /** The ones I use most: these take part in the wall's own tour. */
  core?: boolean;
  /** The project tags that mean this tool; they decide which projects light up. */
  tags?: string[];
}

export interface SkillGroup {
  id: SkillGroupId;
  title: string;
  description: string;
  /** Its colour by day and by night: its key, and tools without one of their own. */
  tone: [string, string];
  tools: Tool[];
}

export const SKILL_GROUPS: SkillGroup[] = [
  {
    id: 'languages',
    title: 'Languages',
    description: 'The languages behind my web, mobile and backend work.',
    tone: ['#2f6da8', '#74b0ea'],
    tools: [
      { name: 'JavaScript (ES6+)', short: 'JavaScript', level: 'Advanced', core: true, tags: ['JavaScript'] },
      { name: 'TypeScript', level: 'Advanced', core: true, tags: ['TypeScript'] },
      { name: 'Dart', level: 'Proficient', core: true },
      { name: 'SQL' },
    ],
  },
  {
    id: 'database',
    title: 'Databases',
    description: 'Relational and NoSQL schema design for the products I build.',
    tone: ['#2b8a65', '#56c79c'],
    tools: [
      { name: 'Supabase (PostgreSQL)', short: 'Supabase', core: true, tags: ['Supabase', 'PostgreSQL'] },
      { name: 'MongoDB & Mongoose', short: 'MongoDB', level: 'Advanced', core: true, tags: ['MongoDB'] },
      { name: 'MySQL', level: 'Advanced', core: true },
      { name: 'Firebase Firestore & Auth', short: 'Firestore & Auth', level: 'Advanced', core: true, tags: ['Firestore', 'Firebase Auth'] },
      { name: 'Firebase Cloud Messaging (FCM)', short: 'Firebase FCM', level: 'Advanced', tags: ['FCM Push'] },
    ],
  },
  {
    id: 'frontend',
    title: 'Frontend & Mobile',
    description: 'Responsive web apps and cross-platform mobile apps.',
    tone: ['#17879f', '#5bc6de'],
    tools: [
      { name: 'React.js', level: 'Advanced', core: true, tags: ['React.js', 'React'] },
      { name: 'React Native', level: 'Advanced', core: true, tags: ['React Native', 'React Native CLI'] },
      { name: 'Flutter', level: 'Proficient', core: true },
      { name: 'HTML5', level: 'Advanced' },
      { name: 'CSS3', level: 'Advanced' },
      { name: 'Tailwind CSS', level: 'Advanced', core: true, tags: ['Tailwind CSS'] },
      { name: 'Framer Motion', level: 'Proficient', tags: ['Framer Motion'] },
      { name: 'Expo SDK', level: 'Advanced', tags: ['Expo'] },
    ],
  },
  {
    id: 'backend',
    title: 'Backend',
    description: 'Node.js services, REST APIs and webhooks.',
    tone: ['#6b8f3a', '#a3cb6c'],
    tools: [
      { name: 'Node.js', level: 'Advanced', core: true, tags: ['Node.js'] },
      { name: 'Express.js', level: 'Advanced', core: true, tags: ['Express.js', 'Express'] },
      { name: 'REST APIs', level: 'Advanced', core: true, tags: ['REST APIs'] },
      { name: 'Webhooks', tags: ['Webhooks'] },
      { name: 'Slack Bot & Google Sheets API', short: 'Slack & Sheets', level: 'Advanced', tags: ['Slack API', 'Google Sheets API'] },
    ],
  },
  {
    id: 'voice',
    title: 'AI & Voice',
    description: 'AI voice calling, telephony and WhatsApp messaging.',
    tone: ['#7560b8', '#ae9bee'],
    tools: [
      { name: 'OpenAI API', short: 'OpenAI', core: true, tags: ['OpenAI'] },
      { name: 'Sarvam AI (STT / TTS)', short: 'Sarvam AI', core: true, tags: ['Sarvam AI STT', 'Sarvam AI TTS'] },
      { name: 'LiveKit', core: true, tags: ['LiveKit'] },
      { name: 'Vobiz Voice API', short: 'Vobiz Voice', level: 'Advanced', core: true, tags: ['Vobiz Voice API'] },
      { name: 'Meta WhatsApp Business API', short: 'WhatsApp API', level: 'Advanced', core: true, tags: ['Meta WhatsApp Business API'] },
    ],
  },
  {
    id: 'cloud',
    title: 'Cloud & Tools',
    description: 'Cloud, version control, deployment, and agile teamwork.',
    tone: ['#bd7f16', '#eab054'],
    tools: [
      { name: 'AWS (EC2, S3)', short: 'AWS', level: 'Proficient', core: true },
      { name: 'Git & GitHub', level: 'Advanced', core: true },
      { name: 'Vercel', level: 'Advanced' },
      { name: 'Agile / Scrum & Code Reviews', short: 'Agile / Scrum', level: 'Advanced', core: true },
      { name: 'Postman', level: 'Advanced' },
      { name: 'Facebook Developer Apps', short: 'Facebook Apps', level: 'Advanced' },
    ],
  },
];

export interface PlacedTool extends Tool {
  group: SkillGroup;
  /** Projects whose tags name this tool. */
  usedIn: ProjectCaseStudy[];
}

export const TOOLS: PlacedTool[] = SKILL_GROUPS.flatMap((group) =>
  group.tools.map((tool) => ({
    ...tool,
    group,
    usedIn: PROJECTS.filter((project) => tool.tags?.some((tag) => project.tags.includes(tag))),
  })),
);
