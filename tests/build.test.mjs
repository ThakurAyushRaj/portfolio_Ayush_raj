// What the build leaves for search engines and link previews.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import { openModules } from './modules.mjs';
import { SITE } from './site.mjs';

let modules;
let projects;
let site;
before(async () => {
  modules = await openModules();
  projects = (await modules.load('/src/data/projects.ts')).PROJECTS;
  site = await modules.load('/src/data/site.ts');
});
after(() => modules.close());

const read = (file) => readFileSync(path.join(SITE, file), 'utf8');
const meta = (html, name) => new RegExp(`<meta (?:property|name)="${name}" content="([^"]*)"`).exec(html)?.[1];

describe('the built site', () => {
  it('has a page for each project, with its own title and picture', () => {
    for (const { id } of projects) {
      const html = read(`projects/${id}/index.html`);
      const address = `${site.SITE_URL}/projects/${id}`;
      assert.equal(meta(html, 'og:url'), address);
      assert.ok(html.includes(`<link rel="canonical" href="${address}"`), id);
      assert.equal(meta(html, 'og:image'), `${site.SITE_URL}/og/${id}.jpg`);
      assert.ok(existsSync(path.join(SITE, 'og', `${id}.jpg`)), `public/og/${id}.jpg is missing: run tools/share-cards.mjs`);
      assert.ok(meta(html, 'description')?.length > 40, id);
    }
    const titles = projects.map(({ id }) => /<title>([^<]*)/.exec(read(`projects/${id}/index.html`))[1]);
    assert.equal(new Set(titles).size, projects.length);
  });

  it('lists every page in the sitemap', () => {
    const listed = [...read('sitemap.xml').matchAll(/<loc>([^<]*)/g)].map(([, address]) => address);
    assert.deepEqual(listed.sort(), [`${site.SITE_URL}/`, ...projects.map(({ id }) => `${site.SITE_URL}/projects/${id}`)].sort());
    assert.match(read('robots.txt'), /Sitemap:/);
    assert.ok(existsSync(path.join(SITE, '404.html')));
  });

  it("keeps the server's keys out of the browser's files", () => {
    const code = readdirSync(path.join(SITE, 'assets')).filter((file) => file.endsWith('.js')).map((file) => read(`assets/${file}`)).join('');
    assert.doesNotMatch(code, /GEMINI_API_KEY|UPSTASH_|KV_REST_API|generativelanguage/);
  });
});
