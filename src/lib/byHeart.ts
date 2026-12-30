import { PROJECTS, type ProjectArea, type ProjectCaseStudy } from '@/data/projects';
import { SKILL_GROUPS, TOOLS } from '@/data/skills';

// What Chiku answers without having to think. Every question the site itself
// offers (data/perches.ts, data/riddles.ts, the chat's own suggestions) is one of
// a few dozen, and its answer stands in the site's data already: so it is put
// together here, at once, instead of being waited for. Whatever a visitor writes
// goes to the AI (lib/chat.ts).
//
// Facts only as the data has them, about Ayush in the third person.

const short = ({ title }: ProjectCaseStudy) => title.replace(/\s*\(.*\)$/, '');
const list = (items: string[]) => items.map((item) => `- ${item}`).join('\n');
const listed = (names: string[]) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`);
const lines = (...parts: (string | false | undefined)[]) => parts.filter(Boolean).join('\n');
const linksOf = ({ liveUrl, github }: ProjectCaseStudy) => [liveUrl && `See it live: ${liveUrl}`, github && `Its code: ${github}`].filter(Boolean).join('\n');

const part = (area: ProjectArea) => lines(`**${area.name}:** ${area.what}`, area.points && list(area.points));

/** The part of a project its own words are most about. */
const WORD = /[a-z]{4,}/g;
const stems = (words: string) => new Set((words.toLowerCase().match(WORD) ?? []).map((word) => word.slice(0, 5)));
const hits = (text: string, wanted: Set<string>) => [...stems(text)].filter((stem) => wanted.has(stem)).length;
const partAbout = ({ areas }: ProjectCaseStudy, words: string) => {
  const wanted = stems(words);
  const best = areas
    .map((area) => ({ area, hits: hits(`${area.what} ${area.points?.join(' ')}`, wanted) + 2 * hits(area.name, wanted) }))
    .sort((a, b) => b.hits - a.hits)[0];
  return best?.hits ? best.area : null;
};

const ABOUT_PROJECT: [RegExp, (project: ProjectCaseStudy, words: string) => string | null][] = [
  [/^What is the project, and what did Ayush do in it\?$/, (p) => lines(`**${p.title}:** ${p.description}`, `**His part:** ${p.contribution}`)],
  [/^Explain the project: what is in it, and what did Ayush do\?$/, (p) => lines(`**${p.title}:** ${p.description}`, `**His part:** ${p.contribution}`, list(p.areas.map(({ name, what }) => `**${name}:** ${what}`)), `Built with ${listed(p.tags)}.`, linksOf(p))],
  [/^How does the project work(, step by step)?\?$/, (p) => list(p.flow.map(({ title, detail }) => `**${title}:** ${detail}`))],
  [/^What is the project built with, and what is each tool for\?$/, (p) => lines(`Built with **${listed(p.tags)}**.`, p.solution)],
  [/^What can the project do\?$/, (p) => list(p.features)],
  [/^What exactly is Ayush's part in the project\?$/, (p) => lines(`**${p.share}.**`, p.contribution, p.company && `He works on it at ${p.company}.`)],
  [/^Explain the project in very simple words\.$/, (p) => lines(`**The problem:** ${p.problem}`, `**What it does about it:** ${p.description}`)],
  [/^What does "(.+)" do in the project\?$/, (p, words) => { const area = p.areas.find(({ name }) => name === words) ?? partAbout(p, words); return area && part(area); }],
  [/^Tell me more about "(.+)" in the project\.( How does it work\?)?$/, (p, words) => { const area = p.areas.find(({ name }) => name === words) ?? partAbout(p, words); return area && part(area); }],
];

const project = (id: string) => PROJECTS.find((it) => it.id === id)!;
const brief = (id: string) => { const p = project(id); return lines(`**${p.title}:** ${p.description}`, `**His part:** ${p.contribution}`); };

const JOB = lines(
  'Ayush is a **Software Development Engineer at aNquest Media** in Ghaziabad, since February 2026. He builds the products companies work with every day:',
  list([
    `**EMR** for hospitals and clinics: ${project('emr-healthcare').share.toLowerCase()}`,
    '**HRMS** for employees, from hiring to leaving: the complete product, on his own',
    '**CRM** for real estate: its interface, REST APIs, data and permissions, with an AI agent that calls new leads',
    '**WhatsApp and calling:** automatic messages through Meta\'s API, and calls from the browser on Vobiz',
  ]),
);
const STACK = lines(
  `He knows ${TOOLS.length} tools. At their heart is **full-stack JavaScript**: React.js in front, Node.js and Express.js behind, and MongoDB or Supabase for the data.`,
  list(SKILL_GROUPS.map(({ title, tools }) => `**${title}:** ${listed(tools.map((tool) => tool.short ?? tool.name))}`)),
);
const REACH = lines(
  'Write to him with the **Message Ayush** button in my chat or the form in Contact. He usually replies **within 24 hours**.',
  list(['Email: rajayush226@gmail.com', 'Phone and WhatsApp: +91 91358 31645', '[LinkedIn](https://www.linkedin.com/in/ayush-raj-8348a9260) and [GitHub](https://github.com/ThakurAyushRaj)']),
);
const STUDY = lines(
  '**B.Tech in Computer Science** from IIMT College of Engineering, Greater Noida (2021 – 2025). Coursework: Data Structures & Algorithms, Database Management Systems, Operating Systems, Computer Networks, Object-Oriented Programming and Full Stack Web Architecture.',
  'Before that Class XII in Science (BSEB, 2021) and Class X (CBSE, 2019).',
);

const FIXED: Record<string, () => string> = {
  'Give me a quick summary of Ayush.': () => lines(
    'Ayush Raj is a **full-stack developer** in Greater Noida, India, and a Software Development Engineer at **aNquest Media** since February 2026.',
    list([
      'He built a complete **HRMS** on his own, the modules of an **EMR** for hospitals, and an **AI agent** that calls the new leads of a CRM',
      'He works with the MERN and MEAN stacks, React Native and Flutter, and with voice and WhatsApp APIs',
      'He has a B.Tech in Computer Science (2025)',
      'He is open to SDE roles, freelance projects and remote work',
    ]),
  ),
  'What does Ayush do at aNquest Media?': () => JOB,
  'What kinds of work does Ayush do at aNquest Media?': () => JOB,
  'What does Ayush do as a Software Development Engineer at aNquest Media?': () => JOB,
  'Since when has Ayush been at aNquest Media, and what does he do there?': () => JOB,
  'What do MERN and MEAN mean, and what has Ayush built with them?': () => lines(
    'Both are four tools that make a whole web app. **MERN:** MongoDB for the data, Express.js and Node.js on the server, React.js on the screen. **MEAN** has Angular in the place of React.',
    `The clearest example is the **HRMS**: ${project('hrms').contribution}`,
  ),
  'Which projects has Ayush built?': () => lines(`${PROJECTS.length} are on this site:`, list(PROJECTS.map((p) => `**${short(p)}:** ${p.subtitle}`))),
  'Which AI projects has he built?': () => lines(brief('ai-voice-calling'), 'It works inside the **CRM (Real Estate)**, where it calls every new lead, writes its description and changes its status.'),
  'What are the EMR, the HRMS and the CRM, and what did Ayush do in them?': () => list(['emr-healthcare', 'hrms', 'crm-real-estate'].map((id) => `**${short(project(id))}**, ${project(id).subtitle}. ${project(id).contribution}`)),
  'What is his tech stack?': () => STACK,
  'Which tools does Ayush know best, and where did he use them?': () => {
    const best = TOOLS.filter(({ core, level, usedIn }) => core && level === 'Advanced' && usedIn.length).sort((a, b) => b.usedIn.length - a.usedIn.length).slice(0, 6);
    return lines('The ones he knows best and has used most here:', list(best.map(({ name, usedIn }) => `**${name}** in ${listed(usedIn.slice(0, 4).map(short))}${usedIn.length > 4 ? ` and ${usedIn.length - 4} more` : ''}`)));
  },
  'What does Ayush use at aNquest Media, and what for?': () => list([
    '**React.js and TypeScript** for the screens of the EMR, the HRMS and the CRM',
    '**Node.js and Express.js** for their servers and REST APIs',
    '**Supabase (PostgreSQL)** for the data of the EMR and the CRM, **MongoDB** for the HRMS',
    '**OpenAI, Sarvam AI and LiveKit** for the AI that calls leads',
    '**Vobiz** for the calls from the browser, the **WhatsApp Business API** for the automatic messages',
  ]),
  'What has Ayush done in full-stack products, and in AI voice and communication?': () => lines(`**Full-stack products:** ${project('hrms').contribution}`, `**AI voice:** ${project('ai-voice-calling').contribution}`, `**Communication:** ${project('whatsapp-automation').contribution}`),
  'What did Ayush study?': () => STUDY,
  'What did Ayush learn in his B.Tech, and what does he work with today?': () => lines(STUDY.split('\n')[0], 'Today he works with **React.js, Node.js, TypeScript, MongoDB and Supabase**, and with AI voice and WhatsApp APIs.'),
  'Is he open to new roles?': () => lines('**Yes.** He is open to Software Development Engineer roles, and to freelance projects and collaboration. Remote work is fine as well.', 'The quickest way is the **Message Ayush** button in my chat: it goes straight to his inbox, and he usually replies within 24 hours.'),
  'What is the best way to reach Ayush, and how soon does he reply?': () => REACH,
};

/** His work at aNquest Media, by what it is called in Experience. */
const WORK: [RegExp, string[]][] = [
  [/EMR, HRMS/, ['emr-healthcare', 'hrms', 'crm-real-estate']],
  [/Full-Stack/, ['hrms', 'crm-real-estate']],
  [/Voice/, ['ai-voice-calling', 'whatsapp-automation']],
  [/AI calling/i, ['ai-voice-calling']],
  [/WhatsApp/, ['whatsapp-automation', 'in-app-calling-bridge']],
  [/EMR/, ['emr-healthcare']],
  [/HRMS/, ['hrms']],
  [/CRM/, ['crm-real-estate']],
];
const work = (words: string) => {
  if (words === 'Team') return 'He works in an **agile team**, with sprints and code reviews.';
  const ids = WORK.find(([name]) => name.test(words))?.[1];
  if (!ids) return null;
  return ids.length === 1 ? brief(ids[0]) : list(ids.map((id) => `**${short(project(id))}:** ${project(id).contribution}`));
};

const tool = (name: string) => {
  const it = TOOLS.find((known) => known.name === name);
  if (!it) return null;
  const where = it.usedIn.map((p) => `**${short(p)}:** ${p.subtitle}`);
  return lines(
    `**${it.name}** is one of his tools for ${it.group.title.toLowerCase().replace('ai &', 'AI &')}${it.level ? `. His level: **${it.level}**` : ''}.`,
    where.length ? `He used it in ${where.length} of the projects here:` : it.group.description.replace(/\bmy\b/g, 'his').replace(/\bI build\b/g, 'he builds'),
    where.length > 0 && list(where),
  );
};
const toolGroup = (title: string) => {
  const group = SKILL_GROUPS.find((it) => it.title === title);
  return group ? list(TOOLS.filter((it) => it.group === group).map(({ name, usedIn, level }) => `**${name}**${level ? `, ${level}` : ''}${usedIn.length ? `: ${listed(usedIn.slice(0, 3).map(short))}${usedIn.length > 3 ? ' and more' : ''}` : ''}`)) : null;
};

export const askTool = (name: string) => `How well does Ayush know ${name}, and where did he use it?`;

const OTHERS: [RegExp, (words: string) => string | null][] = [
  [/^What has Ayush done in "(.+)"\?$/, work],
  [/^Tell me more about "(.+)" in Ayush's work at aNquest Media\.$/, work],
  [/^Tell me more about this: "(.+)"\.$/, (words) => (/projects/.test(words) ? FIXED['Which projects has Ayush built?']() : /MERN/.test(words) ? FIXED['What do MERN and MEAN mean, and what has Ayush built with them?']() : JOB)],
  [/^How well does Ayush know (.+), and where did he use it\?$/, tool],
  [/^Which tools does Ayush use for (.+), and in which projects\?$/, toolGroup],
  [/^What did Ayush study in (.+)\?$/, (words) => (/XII/.test(words) ? '**Class XII, Science**, at the Bihar School Examination Board (BSEB) in Patna, 2021: Mathematics, Physics, Chemistry and Computer Applications.' : /\bX\b/.test(words) ? '**Class X** at the Central Board of Secondary Education (CBSE), 2019: Science, Mathematics and Computer Science fundamentals.' : STUDY)],
];

// Longest first: one title may be part of another.
const NAMES = PROJECTS.flatMap((it) => [...new Set([it.title, short(it)])].map((name) => ({ name, it }))).sort((a, b) => b.name.length - a.name.length);

/** The answer to a question of the site's own, or null: then the AI has to think. */
export const byHeart = (question: string): string | null => {
  const text = question.trim();
  if (Object.keys(FIXED).includes(text)) return FIXED[text]();
  const named = NAMES.find(({ name }) => text.includes(`the ${name} project`));
  if (named) {
    const plain = text.replace(`the ${named.name} project`, 'the project');
    for (const [asks, tells] of ABOUT_PROJECT) {
      const match = asks.exec(plain);
      if (match) return tells(named.it, match[1] ?? '');
    }
    return null;
  }
  for (const [asks, tells] of OTHERS) {
    const match = asks.exec(text);
    if (match) return tells(match[1]);
  }
  return null;
};
