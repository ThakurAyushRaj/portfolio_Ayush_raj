import { PROJECTS } from '@/data/projects';

// Where Chiku stands on the page (components/ChikuGuide.tsx): on the upper edge
// of cards, panels and buttons, and what it offers to explain there. What it says
// is short, as it has to be read in passing; what it asks the AI is a whole
// question, which only the site's own facts have to answer (api/_lib/knowledge.ts).
//
// Every selector here has to find something: tests/chiku.test.mjs looks.

type Words = string | ((el: HTMLElement) => string);
export interface Perch {
  at: string;
  says: Words;
  asks: Words;
  /** A button, or something as low: it sits there and lets its legs hang. */
  sits?: boolean;
}

const wordsOf = (el: Element | null | undefined) => el?.textContent?.trim() ?? '';
export const projectIdAt = (el: Element) => el.closest<HTMLElement>('[data-project]')?.dataset.project ?? el.closest('.project-modal')?.getAttribute('aria-labelledby')?.replace('pm-title-', '');
/** The project a card or the open dialog is about, without what its title puts in brackets. */
const projectAt = (el: HTMLElement) => {
  const id = projectIdAt(el);
  return PROJECTS.find((project) => project.id === id)?.title.replace(/\s*\(.*\)$/, '') ?? 'this';
};

const SUMMARY = 'Give me a quick summary of Ayush.';

export const PAGE_PERCHES: Perch[] = [
  // Hero
  { at: '.hero-ask .ask', says: 'Hi! Ask me anything.', asks: SUMMARY },
  { at: '.hero__facts .fact__what', says: 'Shall I tell you more?', asks: (el) => `Tell me more about this: "${wordsOf(el)}".` },
  { at: '.hero__facts > :nth-child(1)', says: 'Should I explain his job?', asks: 'What does Ayush do at aNquest Media?' },
  { at: '.hero__facts > :nth-child(2)', says: 'MERN? MEAN? I can explain!', asks: 'What do MERN and MEAN mean, and what has Ayush built with them?' },
  { at: '.hero__facts > :nth-child(3)', says: 'Shall I walk you through these?', asks: 'Which projects has Ayush built?' },
  { at: '.fact__go > .gb', says: 'Press me first, I explain it!', asks: 'What are the EMR, the HRMS and the CRM, and what did Ayush do in them?', sits: true },
  // Experience
  { at: '.tech-marquee', says: 'All these tools! Shall I explain?', asks: 'What is his tech stack?' },
  { at: '#experience .xf', says: 'Should I explain?', asks: 'What kinds of work does Ayush do at aNquest Media?' },
  { at: '#experience .xf__areas', says: 'Three areas. Shall I explain?', asks: 'What has Ayush done in full-stack products, and in AI voice and communication?' },
  { at: '#experience .xf__item + .xf__item', says: 'Shall I explain this one?', asks: (el) => `What has Ayush done in "${wordsOf(el.querySelector('h3'))}"?` },
  { at: '#experience .xt', says: 'Curious how long he has been there?', asks: 'Since when has Ayush been at aNquest Media, and what does he do there?' },
  { at: '#experience .xr', says: 'Should I explain this role?', asks: 'What does Ayush do as a Software Development Engineer at aNquest Media?' },
  { at: '#experience .xr__work li', says: 'Shall I explain this part?', asks: (el) => `Tell me more about "${wordsOf(el.querySelector('h5'))}" in Ayush's work at aNquest Media.` },
  { at: '#experience .xr__stack', says: 'What are all these for?', asks: 'What does Ayush use at aNquest Media, and what for?' },
  // Projects
  { at: '#projects', says: '12 projects! Shall I sum them up?', asks: 'Which projects has Ayush built?' },
  { at: '[data-project]', says: (el) => `Should I explain the ${projectAt(el)}?`, asks: (el) => `What is the ${projectAt(el)} project, and what did Ayush do in it?` },
  { at: '.pc-scene :is(.sc-sheet, .sc-phone):not(.sc-ghost)', says: 'Shall I explain what happens here?', asks: (el) => `How does the ${projectAt(el)} project work, step by step?` },
  { at: '[data-project] .pc-facts', says: 'Should I explain this?', asks: (el) => `What is the ${projectAt(el)} project built with, and what is each tool for?` },
  { at: '[data-project] .pc-body', says: (el) => `${projectAt(el)}? I can explain it!`, asks: (el) => `What is the ${projectAt(el)} project, and what did Ayush do in it?` },
  { at: '[data-project] .pc-feats', says: 'Shall I explain these?', asks: (el) => `What can the ${projectAt(el)} project do?` },
  { at: '[data-project] .pc-feats li + li', says: 'Should I explain this one?', asks: (el) => `Tell me more about "${wordsOf(el)}" in the ${projectAt(el)} project.` },
  { at: '[data-project] .pc-foot .gb:first-child', says: 'What did he do himself?', asks: (el) => `What exactly is Ayush's part in the ${projectAt(el)} project?`, sits: true },
  { at: '[data-project] .pc-foot .gb:nth-child(2)', says: 'How does it work? I know!', asks: (el) => `How does the ${projectAt(el)} project work?`, sits: true },
  { at: '[data-project] .pc-arrow', says: 'Want it in simple words?', asks: (el) => `Explain the ${projectAt(el)} project in very simple words.`, sits: true },
  // Skills
  { at: '#skills', says: 'Next: his tools. Any questions?', asks: 'Which tools does Ayush know best, and where did he use them?' },
  { at: '#skills .kb', says: 'Should I explain his stack?', asks: 'What is his tech stack?' },
  { at: '#skills .kb-cell--name', says: (el) => `${wordsOf(el.querySelector('.kb-key__title'))}? Shall I explain?`, asks: (el) => `Which tools does Ayush use for ${wordsOf(el.querySelector('.kb-key__title'))}, and in which projects?`, sits: true },
  { at: '#skills .kb-ask', says: 'This button is me, too!', asks: 'Which tools does Ayush know best, and where did he use them?', sits: true },
  // Education
  { at: '#education', says: 'Should I tell you what he studied?', asks: 'What did Ayush study?' },
  { at: '#education .ed-degree', says: 'Should I explain his degree?', asks: 'What did Ayush study?' },
  { at: '#education .ed-degree .ed-desk', says: 'Which of these does he use today?', asks: 'What did Ayush learn in his B.Tech, and what does he work with today?' },
  { at: '#education .ed-card', says: (el) => `${wordsOf(el.querySelector('h3'))}? Ask me!`, asks: (el) => `What did Ayush study in ${wordsOf(el.querySelector('h3'))}?` },
  // Contact
  { at: '#contact', says: 'Hiring? Ask me about him!', asks: 'Is he open to new roles?' },
  { at: '#contact .ct-ask', says: 'That is me! What shall I explain?', asks: 'Is he open to new roles?' },
  { at: '#contact .grid > .spot-card:first-child', says: 'Is he open to a new job?', asks: 'Is he open to new roles?' },
  { at: '#contact .ct-stats', says: 'He replies fast. Ask me the rest!', asks: 'What is the best way to reach Ayush, and how soon does he reply?' },
  { at: '#contact .ct-tile', says: 'Which way is best? Ask me!', asks: 'What is the best way to reach Ayush, and how soon does he reply?', sits: true },
  { at: '#contact .spot-card--chat', says: 'How do you reach him? I know!', asks: 'What is the best way to reach Ayush, and how soon does he reply?' },
  // Footer
  { at: '.site-footer', says: 'All read? One last question?', asks: SUMMARY },
  { at: '.ft-index', says: 'Looking for something? Ask me!', asks: 'What is the best way to reach Ayush, and how soon does he reply?' },
  { at: '.ft-thanks + .gb', says: 'Leaving? One last question?', asks: SUMMARY, sits: true },
  { at: '.ft-go > *', says: 'Shall I sum him up for you?', asks: SUMMARY, sits: true },
];

export const DIALOG_PERCHES: Perch[] = [
  { at: '.pm-mine', says: 'What did he do himself?', asks: (el) => `What exactly is Ayush's part in the ${projectAt(el)} project?` },
  { at: '.area-badges li', says: (el) => `${wordsOf(el)}? Shall I explain?`, asks: (el) => `What does "${wordsOf(el)}" do in the ${projectAt(el)} project?`, sits: true },
  { at: '.flow__stage', says: 'Should I explain how it works?', asks: (el) => `How does the ${projectAt(el)} project work, step by step?` },
  { at: '.pm-story', says: 'Want it in simple words?', asks: (el) => `Explain the ${projectAt(el)} project in very simple words.` },
  { at: '.areas__part', says: 'Should I explain this part?', asks: (el) => `What does "${wordsOf(el.querySelector('h5'))}" do in the ${projectAt(el)} project?` },
  { at: '.pm-facts', says: 'Why these tools?', asks: (el) => `What is the ${projectAt(el)} project built with, and what is each tool for?` },
  { at: '.pm-nav > *', says: 'One more? I know them all.', asks: 'Which projects has Ayush built?', sits: true },
];

export const wordsAt = (words: Words, el: HTMLElement) => (typeof words === 'string' ? words : words(el));
