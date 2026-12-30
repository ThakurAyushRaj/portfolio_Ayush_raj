// Chiku out on the page: it has places to stand on, offers to explain one,
// explains it when it is pressed, and stays away when it is sent away.
import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { openSite } from './browser.mjs';
import { openModules } from './modules.mjs';

const ANSWER = 'He built the **HRMS** on his own, from the screens to the APIs.';
const OFFERS = `!!document.querySelector('.guide__bubble[data-side] .guide__words')`;
const ANSWERED = `!!document.querySelector('.guide__bubble.is-answer .gb')`;

let site;
let open;
let modules;
let perches;
before(async () => {
  modules = await openModules();
  perches = await modules.load('/src/data/perches.ts');
  site = await openSite({ '/api/chat': ANSWER });
  ({ open } = site);
});
after(async () => {
  await site?.close();
  await modules?.close();
});

const missing = (page, list) => page.run(`${JSON.stringify(list.map(({ at }) => at))}.filter((at) => !document.querySelector(at))`);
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

  it('explains what it stands on when it is pressed, and goes on in the chat', async () => {
    const page = await open('/');
    await page.until(OFFERS);
    const before = questions().length;
    await page.run(`document.querySelector('.guide__words').click()`);
    await page.until(ANSWERED);
    const asked = questions().slice(before);
    assert.equal(asked.length, 1);
    assert.equal(asked[0].length, 1);
    const question = await page.text('.guide__top p');
    assert.ok(question.length > 10 && asked[0][0].text.startsWith(question), asked[0][0].text);
    await page.until(`document.querySelector('.guide__text').textContent.includes('from the screens to the APIs.')`);
    await page.press('.guide__bubble', 'Go on in the chat');
    await page.until(`document.querySelectorAll('.ai-msg').length === 2`);
    assert.match(await page.text('.ai-msg--bot'), /from the screens to the APIs/);
    // The answer comes along: nobody is asked again. And Chiku is in the chat now, not on the page too.
    assert.equal(questions().length, before + 1);
    assert.equal(await page.run(`!!document.querySelector('.guide')`), false);
    assert.deepEqual(page.errors, []);
    await page.close();
  });

  it('does the same in a project\'s dialog, and Escape closes its answer first', async () => {
    const page = await open('/projects/hrms', { width: 390, height: 844, mobile: true });
    await page.until(`!!document.querySelector('.pm-body > .guide .guide__words')`);
    await page.run(`document.querySelector('.guide__chiku').click()`);
    await page.until(ANSWERED);
    assert.match(questions().at(-1)[0].text, /HRMS|projects/);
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
