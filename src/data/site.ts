// The site's own address, and what browsers, search engines and link previews
// call it. The build puts these into the page's head and makes a page for each
// project from them (tools/pages.ts). With a domain of its own the site needs
// a change here and nowhere else.
export const SITE_URL = 'https://portfolio-ayush-raj.vercel.app';
export const SITE_TITLE = 'Ayush Raj — Full Stack Developer & SDE';
export const SITE_DESCRIPTION =
  'Ayush Raj, Software Development Engineer at aNquest Media. Builds EMR, HRMS and CRM products, AI voice calling and mobile apps with React, Node.js and TypeScript.';

/**
 * The AI assistant's name, a pet name as one has at home. api/chat.ts and
 * api/_lib/knowledge.ts say it too (tests/api.test.mjs compares them).
 */
export const ASSISTANT = 'Chiku';

/** The address of a project: the page with its dialog open. */
export const projectPath = (id: string) => `/projects/${id}`;
export const projectTitle = (title: string) => `${title} — Ayush Raj`;
