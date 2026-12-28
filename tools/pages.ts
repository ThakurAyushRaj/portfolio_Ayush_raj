// What search engines and link previews get to read. The site is one page that
// JavaScript draws, so without this a link to it has no picture, and a project
// has no address of its own. The build writes, from src/data:
//   index.html                 with its preview picture and structured data
//   projects/<id>/index.html   the same page under each project's address, with
//                              that project's title, text and picture; the site
//                              opens its dialog there (components/Projects.tsx)
//   404.html                   the site again, for a mistyped address
//   sitemap.xml, robots.txt
// The pictures are public/og/*.jpg, drawn by tools/share-cards.mjs.
import { readFile } from 'node:fs/promises';
import { transformWithEsbuild, type Plugin } from 'vite';
import type { ProjectCaseStudy } from '../src/data/projects';
import { SITE_DESCRIPTION, SITE_TITLE, SITE_URL, projectPath, projectTitle } from '../src/data/site';

const EMAIL = 'rajayush226@gmail.com';
const GITHUB = 'https://github.com/ThakurAyushRaj';
const LINKEDIN = 'https://www.linkedin.com/in/ayush-raj-8348a9260';

const PERSON = {
  '@type': 'Person',
  '@id': `${SITE_URL}/#person`,
  name: 'Ayush Raj',
  url: `${SITE_URL}/`,
  image: `${SITE_URL}/og/home.jpg`,
  email: `mailto:${EMAIL}`,
  jobTitle: 'Software Development Engineer',
  worksFor: { '@type': 'Organization', name: 'aNquest Media' },
  alumniOf: { '@type': 'CollegeOrUniversity', name: 'IIMT College of Engineering' },
  address: { '@type': 'PostalAddress', addressLocality: 'Greater Noida', addressRegion: 'Uttar Pradesh', addressCountry: 'IN' },
  knowsAbout: ['React', 'Node.js', 'TypeScript', 'React Native', 'Flutter', 'MongoDB', 'PostgreSQL', 'REST APIs', 'WhatsApp Business API', 'AI voice agents'],
  sameAs: [GITHUB, LINKEDIN],
};

interface PageFacts {
  path: string;
  title: string;
  description: string;
  picture: string;
  pictureSays: string;
  /** For machines (schema.org). */
  facts: object[];
  /** For readers without JavaScript. */
  text: string;
}

const safe = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Whole sentences, as many as a search result shows; a first one that says little always gets the next. */
const brief = (text: string, most = 200) => {
  let short = '';
  for (const sentence of text.match(/[^.!?]+[.!?]+(?=\s|$)\s*/g) ?? [text]) {
    if (short.length > 60 && short.length + sentence.trimEnd().length > most) break;
    short += sentence;
  }
  return short.trim();
};

const homePage = (projects: ProjectCaseStudy[]): PageFacts => ({
  path: '/',
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  picture: '/og/home.jpg',
  pictureSays: 'Ayush Raj, Software Development Engineer: his portrait between his first and his last name',
  facts: [
    { '@type': 'WebSite', '@id': `${SITE_URL}/#site`, url: `${SITE_URL}/`, name: 'Ayush Raj', description: SITE_DESCRIPTION, inLanguage: 'en' },
    { '@type': 'ProfilePage', url: `${SITE_URL}/`, name: SITE_TITLE, isPartOf: { '@id': `${SITE_URL}/#site` }, mainEntity: PERSON },
    {
      '@type': 'ItemList',
      name: 'Projects',
      itemListElement: projects.map((project, i) => ({ '@type': 'ListItem', position: i + 1, name: project.title, url: SITE_URL + projectPath(project.id) })),
    },
  ],
  text: `<h1>Ayush Raj</h1>
<p>${safe(SITE_DESCRIPTION)}</p>
<h2>Experience</h2>
<p>Software Development Engineer at aNquest Media, Ghaziabad, India, since February 2026.</p>
<h2>Projects</h2>
<ul>${projects.map((project) => `<li><a href="${projectPath(project.id)}">${safe(project.title)}</a>: ${safe(project.subtitle)}. My part: ${safe(project.share)}.</li>`).join('\n')}</ul>
<h2>Education</h2>
<p>B.Tech in Computer Science, IIMT College of Engineering, 2025.</p>
<h2>Contact</h2>
<p><a href="mailto:${EMAIL}">${EMAIL}</a> · <a href="${GITHUB}">GitHub</a> · <a href="${LINKEDIN}">LinkedIn</a> · <a href="/Ayush_Raj_CV.pdf">CV (PDF)</a></p>`,
});

const projectPage = (project: ProjectCaseStudy): PageFacts => {
  const path = projectPath(project.id);
  const url = SITE_URL + path;
  return {
    path,
    title: projectTitle(project.title),
    description: brief(`${project.subtitle}. ${project.description}`),
    picture: `/og/${project.id}.jpg`,
    pictureSays: `${project.title}: ${project.subtitle}. A project by Ayush Raj.`,
    facts: [
      {
        '@type': project.github ? 'SoftwareSourceCode' : 'CreativeWork',
        '@id': `${url}#project`,
        url,
        name: project.title,
        alternativeHeadline: project.subtitle,
        description: project.description,
        image: `${SITE_URL}/og/${project.id}.jpg`,
        keywords: project.tags.join(', '),
        creator: { '@type': 'Person', '@id': PERSON['@id'], name: PERSON.name, url: PERSON.url },
        ...(project.github && { codeRepository: project.github }),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Ayush Raj', item: `${SITE_URL}/` },
          { '@type': 'ListItem', position: 2, name: project.title, item: url },
        ],
      },
    ],
    text: `<p><a href="/">Ayush Raj</a></p>
<h1>${safe(project.title)}</h1>
<p>${safe(project.subtitle)}</p>
<p>${safe(project.description)}</p>
<h2>My part: ${safe(project.share)}</h2>
<p>${safe(project.contribution)}</p>
<h2>The problem</h2>
<p>${safe(project.problem)}</p>
<h2>How it is built</h2>
<p>${safe(project.solution)}</p>
<h2>Part by part</h2>
<ul>${project.areas.map((area) => `<li><b>${safe(area.name)}</b>: ${safe(area.what)}</li>`).join('\n')}</ul>
<p>Technology: ${safe(project.tags.join(', '))}</p>`,
  };
};

const named = (html: string, title: string, description: string) =>
  html
    .replace(/<title>[^<]*<\/title>/, `<title>${safe(title)}</title>`)
    .replace(/(<meta name="description" content=")[^"]*"/, `$1${safe(description)}"`);

const write = (html: string, page: PageFacts) => {
  const url = SITE_URL + page.path;
  const picture = SITE_URL + page.picture;
  const property = (name: string, content: string) => `<meta property="og:${name}" content="${safe(content)}" />`;
  const head = [
    `<link rel="canonical" href="${url}" />`,
    '<meta name="author" content="Ayush Raj" />',
    property('type', page.path === '/' ? 'website' : 'article'),
    property('site_name', 'Ayush Raj'),
    property('title', page.title),
    property('description', page.description),
    property('url', url),
    property('image', picture),
    property('image:type', 'image/jpeg'),
    property('image:width', '1200'),
    property('image:height', '630'),
    property('image:alt', page.pictureSays),
    // X takes title, text and picture from the lines above.
    '<meta name="twitter:card" content="summary_large_image" />',
    `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': page.facts }).replace(/</g, '\\u003c')}</script>`,
  ];
  return named(html, page.title, page.description)
    .replace('</head>', `  ${head.join('\n    ')}\n  </head>`)
    .replace('</body>', `  <noscript><div style="max-width: 44rem; margin: 0 auto; padding: 3rem 1.25rem; line-height: 1.6">${page.text}</div></noscript>\n  </body>`);
};

/** src/data/projects.ts. Not imported at the top: the dev server would then start again with every change to it. */
const readProjects = async () => {
  const file = new URL('../src/data/projects.ts', import.meta.url);
  const { code } = await transformWithEsbuild(await readFile(file, 'utf8'), 'projects.ts', { sourcemap: false });
  const { PROJECTS } = (await import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`)) as { PROJECTS: ProjectCaseStudy[] };
  return PROJECTS;
};

export const pages = (): Plugin => ({
  name: 'pages',
  apply: 'build',
  enforce: 'post',
  async generateBundle(_, bundle) {
    const index = bundle['index.html'];
    if (index?.type !== 'asset') return this.error('index.html is not in the bundle');
    const html = String(index.source);
    const projects = await readProjects();
    const home = homePage(projects);
    const emit = (fileName: string, source: string) => this.emitFile({ type: 'asset', fileName, source });

    index.source = write(html, home);
    projects.forEach((project) => emit(`projects/${project.id}/index.html`, write(html, projectPage(project))));
    emit('404.html', html.replace('</head>', '  <meta name="robots" content="noindex" />\n  </head>'));

    const addresses = [home.path, ...projects.map((project) => projectPath(project.id))];
    emit('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${addresses.map((path) => `  <url><loc>${SITE_URL}${path}</loc></url>`).join('\n')}
</urlset>
`);
    emit('robots.txt', `User-agent: *
Disallow: /api/

Sitemap: ${SITE_URL}/sitemap.xml
`);
  },
});
