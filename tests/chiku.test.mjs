// Chiku out on the page: it has places to stand on, offers to explain one,
// explains it when it is pressed, and stays away when it is sent away.
import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { openSite } from './browser.mjs';
import { openModules } from './modules.mjs';

const OFFERS = `!!document.querySelector('.guide__bubble[data-side] .guide__words')`;
const ANSWERED = `!!document.querySelector('.guide__bubble.is-answer .gb')`;

let site;
let open;
let modules;
let perches;
before(async () => {
  modules = await openModules();
  perches = await modules.load('/src/data/perches.ts');
  site = await openSite({ '/api/chat': 'From the AI.' });
  ({ open } = site);
});
after(async () => {
  await site?.close();
  await modules?.close();
});

const missing = (page, list) => page.run(`${JSON.stringify(list.map(({ at }) => at))}.filter((at) => !document.querySelector(at))`);
/** Whether it asks something or is up to something next is up to chance: over 0.6 it is up to something. */
const chance = (page, is) => page.run(`Math.random = () => ${is}`);
const questions = () => site.asked.map(({ body }) => body.messages);

describe('Chiku on the page', () => {
  it('has every one of its places, on the page and in the dialog', async () => {
    const page = await open('/');
    assert.deepEqual(await missing(page, perches.PAGE_PERCHES), []);
    await page.close();
    const dialog = await open('/projects/hrms');
    await dialog.until(`!!document.querySelector('.pm-fly:not([data-flying]) .pm-body')`);
    assert.deepEqual(await missing(dialog, perches.DIALOG_PERCHES), []);
    assert.deepEqual([...page.errors, ...dialog.errors], []);
    await dialog.close();
  });

  it('explains what it stands on when it is pressed, at once, and goes on in the chat', async () => {
    const page = await open('/');
    await page.until(OFFERS);
    const before = questions().length;
    await page.run(`document.querySelector('.guide__words').click()`);
    await page.until(ANSWERED);
    const { byHeart } = await modules.load('/src/lib/byHeart.ts');
    const question = await page.text('.guide__top p');
    const start = byHeart(question).replace(/\*\*/g, '').slice(0, 30);
    await page.until(`document.querySelector('.guide__text').textContent.includes(${JSON.stringify(start)})`);
    await page.press('.guide__bubble', 'Go on in the chat');
    await page.until(`document.querySelectorAll('.ai-msg').length === 2`);
    assert.ok((await page.text('.ai-msg--bot')).includes(start));
    // It knew that by heart: nobody was asked. And Chiku is in the chat now, not on the page too.
    assert.equal(questions().length, before);
    assert.equal(await page.run(`!!document.querySelector('.guide')`), false);
    assert.deepEqual(page.errors, []);
    await page.close();
  });

  it('knows by heart whatever the site itself asks', async () => {
    const { byHeart, askTool } = await modules.load('/src/lib/byHeart.ts');
    const { PROJECTS } = await modules.load('/src/data/projects.ts');
    const { TOOLS } = await modules.load('/src/data/skills.ts');
    const { RIDDLES, riddleAsks } = await modules.load('/src/data/riddles.ts');
    const { SECTION_ASK } = await modules.load('/src/lib/assistant.ts');
    assert.deepEqual(Object.keys(RIDDLES).sort(), PROJECTS.map(({ id }) => id).sort());
    const asked = [...Object.values(SECTION_ASK).map(({ question }) => question), 'Which AI projects has he built?', ...TOOLS.map(({ name }) => askTool(name))];
    for (const { id, title, areas, features } of PROJECTS) {
      const names = Object.values(RIDDLES[id].about);
      for (const name of names) assert.ok(areas.some((area) => area.name === name), `${id} has no part called ${name}`);
      asked.push(...['riddle', 'fact', 'wonder'].map((which) => riddleAsks(id, which)), `Explain the ${title} project: what is in it, and what did Ayush do?`);
      const under = (words) => ({ textContent: words, closest: (at) => (at === '[data-project]' ? { dataset: { project: id } } : null), querySelector: () => ({ textContent: words }) });
      const list = [...perches.PAGE_PERCHES.filter(({ at }) => /data-project|pc-/.test(at)), ...perches.DIALOG_PERCHES];
      for (const { at, asks } of list) for (const words of /li/.test(at) && !/badges/.test(at) ? features : areas.map(({ name }) => name)) asked.push(typeof asks === 'string' ? asks : asks(under(words)));
    }
    for (const { asks } of perches.PAGE_PERCHES) if (typeof asks === 'string') asked.push(asks);
    // The ones that take their words from the page.
    const page = await open('/');
    const texts = (at) => page.run(`[...document.querySelectorAll('${at}')].map((el) => el.textContent.trim())`);
    asked.push(...(await texts('#experience .xr__work h5')).map((words) => `Tell me more about "${words}" in Ayush's work at aNquest Media.`));
    asked.push(...(await texts('#experience .xf__item h3')).map((words) => `What has Ayush done in "${words}"?`));
    asked.push(...(await texts('#education .ed-card h3')).map((words) => `What did Ayush study in ${words}?`));
    asked.push(...(await texts('.hero__facts .fact__what')).map((words) => `Tell me more about this: "${words}".`));
    await page.close();
    assert.ok(asked.length > 200);
    assert.deepEqual([...new Set(asked)].filter((question) => !byHeart(question)), []);
    // Everything else is for the AI.
    for (const other of ['Hello', 'constructor', 'What did he build on his own?', 'Can he write Rust?', 'Tell me more about "xyz" in the HRMS project.']) assert.equal(byHeart(other), null);
    for (const question of asked) assert.doesNotMatch(byHeart(question), /undefined|null|%/, question);
  });

  it('sets a riddle, and says whether that was right', async () => {
    const page = await open('/');
    await chance(page, 0.3);
    await page.run(`scrollTo({ top: document.querySelector('[data-project="hrms"]').getBoundingClientRect().top + scrollY - 150, behavior: 'instant' })`);
    await page.until(`document.querySelectorAll('.guide__bubble[data-style="riddle"][data-side] .guide__picks button').length === 3`);
    const { RIDDLES } = await modules.load('/src/data/riddles.ts');
    const asks = await page.text('.guide__asks');
    const [right] = Object.values(RIDDLES).find((it) => it.asks === asks).options;
    await page.press('.guide__picks', right);
    await page.until(`document.querySelector('.guide__text')?.textContent.startsWith('Right!')`);
    assert.deepEqual(page.errors, []);
    await page.close();
  });

  it('lives at the keyboard: types, and explains the tool', async () => {
    const page = await open('/');
    await page.run(`document.querySelector('.kb-bar').scrollIntoView({ block: 'end', behavior: 'instant' })`);
    const lit = `document.querySelector('.kb-key[data-lit]:not(.kb-cell--name *)')?.closest('[data-tool]')?.dataset.tool`;
    const first = await page.run(lit);
    await page.until(`!!document.querySelector('.kb-throw')`);
    await page.until(`!document.querySelector('.kb-throw') && ${lit} !== ${JSON.stringify(first)}`);
    // Every key is in its place, down to the last row, and the one on the page stays in.
    assert.deepEqual(await page.run(`[...document.querySelectorAll('.kb-cell')].filter((el) => !['none', '0px'].includes(getComputedStyle(el).translate)).length`), 0);
    assert.equal(await page.run(`!!document.querySelector('.guide')`), false);
    const before = questions().length;
    await page.run(`document.querySelector('.kb-space').click()`);
    await page.until(`!!document.querySelector('.kb-told .gb')`);
    assert.match(await page.text('.kb-told .guide__top p'), /^How well does Ayush know /);
    await page.key('Escape', 27);
    await page.until(`!document.querySelector('.kb-told')`);
    assert.equal(questions().length, before);
    assert.deepEqual(page.errors, []);
    await page.close();
  });

  it('does the same in a project\'s dialog, and Escape closes its answer first', async () => {
    const page = await open('/projects/hrms', { width: 390, height: 844, mobile: true });
    await page.until(`!!document.querySelector('.pm-body > .guide .guide__words')`);
    await page.run(`document.querySelector('.guide__chiku').click()`);
    await page.until(ANSWERED);
    assert.match(await page.text('.guide__top p'), /HRMS|projects/);
    await page.key('Escape', 27);
    await page.until(`!document.querySelector('.guide__bubble.is-answer')`);
    assert.ok(await page.run(`!!document.querySelector('.project-modal')`), 'the dialog went, too');
    assert.equal(await page.run(`document.activeElement.className`), 'guide__chiku');
    assert.deepEqual(page.errors, []);
    await page.close();
  });

  it('goes into a button and comes out again, and leaves everything as it was', async () => {
    const page = await open('/');
    await page.run(`sessionStorage.setItem('portfolio-guide-next', 'dive')`);
    await page.tab('Page.reload');
    await page.until(`!!document.querySelector('.ai-dock') && !document.querySelector('.splash, #boot')`);
    await chance(page, 0.7);
    await page.run(`scrollTo({ top: document.querySelector('[data-project] .pc-foot').getBoundingClientRect().top + scrollY - innerHeight * 0.6, behavior: 'instant' })`);
    await page.until(`document.querySelector('.guide.is-inside')?.dataset.does === 'dive'`);
    await page.until(`!!document.querySelector('.guide') && !document.querySelector('.guide').dataset.does`);
    assert.equal(await page.run(`document.querySelector('.guide').className`), 'guide');
    assert.equal(await page.run(`document.querySelectorAll('.pc-foot .gb[style*="translate"], .pc-foot .gb[style*="scale"]').length`), 0);
    // It does something else next time.
    assert.notEqual(await page.run(`sessionStorage.getItem('portfolio-guide-next')`), 'dive');
    assert.deepEqual(page.errors, []);
    await page.close();
  });

  it('lets go of a card it is pushing as soon as it is pressed', async () => {
    const page = await open('/');
    await page.run(`sessionStorage.setItem('portfolio-guide-next', 'shove')`);
    await page.tab('Page.reload');
    await page.until(`!!document.querySelector('.ai-dock') && !document.querySelector('.splash, #boot')`);
    await chance(page, 0.7);
    await page.run(`scrollTo({ top: document.querySelector('[data-project]').getBoundingClientRect().top + scrollY - 130, behavior: 'instant' })`);
    const shoved = `[...document.querySelectorAll('#main *')].filter((el) => el.getAnimations().some((run) => !(run instanceof CSSAnimation || run instanceof CSSTransition) && run.effect.getKeyframes().some((step) => 'translate' in step)))`;
    await page.until(`document.querySelector('.guide')?.dataset.does === 'shove' && ${shoved}.length > 0`);
    await page.run(`document.querySelector('.guide__chiku').click()`);
    await page.until(ANSWERED);
    await page.until(`${shoved}.length === 0`);
    assert.equal(await page.run(`document.querySelectorAll('.guide__prop').length`), 0);
    assert.deepEqual(page.errors, []);
    await page.close();
  });

  it('does on a card what goes with it: the doctor on the EMR', async () => {
    const page = await open('/');
    await page.run(`scrollTo({ top: document.querySelector('[data-project="emr-healthcare"]').getBoundingClientRect().top + scrollY - 130, behavior: 'instant' })`);
    await page.until(`document.querySelector('.guide')?.dataset.does === 'doctor' && !!document.querySelector('.guide__pulse')`);
    await page.until(`!!document.querySelector('.guide') && !document.querySelector('.guide').dataset.does && !document.querySelector('.guide__prop')`);
    assert.deepEqual(page.errors, []);
    await page.close();
  });

  it('knows something to do for every project, and only for projects there are', async () => {
    const { TRADES, BY_PROJECT } = await modules.load('/src/lib/trades.ts');
    const { PROJECTS } = await modules.load('/src/data/projects.ts');
    assert.deepEqual(Object.keys(BY_PROJECT).sort(), PROJECTS.map(({ id }) => id).sort());
    for (const name of Object.values(BY_PROJECT)) assert.equal(typeof TRADES[name], 'function', name);
  });

  it('can be picked up and thrown, which asks nothing', async () => {
    const page = await open('/');
    const before = questions().length;
    await page.run(`scrollTo({ top: document.querySelector('[data-project]').getBoundingClientRect().top + scrollY - 130, behavior: 'instant' })`);
    await page.until(OFFERS);
    const { x, y } = await page.run(`(() => { const r = document.querySelector('.guide__chiku').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + 20 }; })()`);
    const mouse = (type, dx, dy) => page.tab('Input.dispatchMouseEvent', { type, x: x + dx, y: y + dy, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 });
    await mouse('mousePressed', 0, 0);
    for (let i = 1; i <= 10; i++) await mouse('mouseMoved', i * 14, i * 9);
    assert.equal(await page.run(`document.querySelector('.guide').dataset.does`), 'fly');
    await mouse('mouseReleased', 140, 90);
    await page.until(`!!document.querySelector('.guide__bubble.is-cry')`);
    // On its feet again: on an edge, not beside one.
    assert.ok(await page.run(`(() => { const feet = document.querySelector('.guide__chiku').getBoundingClientRect().bottom, edge = document.querySelector('.guide').getBoundingClientRect().top; return Math.abs(feet - edge) < 12; })()`));
    await page.until(`document.querySelector('.guide')?.dataset.does !== 'fly'`);
    assert.equal(questions().length, before);
    assert.deepEqual(page.errors, []);
    await page.close();
  });

  it('stays away for the visit once it is sent away', async () => {
    const page = await open('/');
    await page.until(OFFERS);
    await page.press('.guide__bubble', 'Send Chiku away');
    await page.until(`!document.querySelector('.guide')`);
    await page.tab('Page.reload');
    await page.until(`!!document.querySelector('.ai-dock') && !document.querySelector('.splash, #boot')`);
    // It would have come after two seconds.
    await new Promise((resolve) => setTimeout(resolve, 4000));
    assert.equal(await page.run(`!!document.querySelector('.guide')`), false);
    assert.deepEqual(page.errors, []);
    await page.close();
  });
});
