// The site in a real browser: opening it, the links, the width of a phone, day
// and night.
import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { openSite } from './browser.mjs';

let site;
let open;
before(async () => {
  site = await openSite({});
  ({ open } = site);
});
after(() => site?.close());

describe('the page', () => {
  it('opens with all 12 projects and without an error', async () => {
    const page = await open();
    assert.equal(await page.run(`document.querySelectorAll('[data-project]').length`), 12);
    assert.match(await page.text('h1'), /Ayush/);
    // Down the whole page, so that everything on it has been on screen once.
    await page.run(`(async () => { for (let y = 0; y < document.body.scrollHeight; y += innerHeight) { scrollTo({ top: y, behavior: 'instant' }); await new Promise((r) => setTimeout(r, 60)); } })()`);
    assert.deepEqual(page.errors, []);
    await page.close();
  });

  it('loads with the bear on the ruler, who ends up in the assistant\'s button', async () => {
    const page = await open('/', { width: 1440, height: 900 });
    // The loading screen has just gone: the bear is in the air, or there already.
    await page.until(`!document.querySelector('.splash__jumper')`);
    const { dock, face } = await page.run(`(() => { const dock = document.querySelector('.ai-dock'); return { dock: dock.className, face: getComputedStyle(dock.querySelector('.ai-launch .ai-face')).opacity }; })()`);
    assert.doesNotMatch(dock, /is-tucked/);
    assert.equal(face, '1');
    // And once more, watched while it loads: the ruler's ink and the number go on, and its diamonds turn.
    await page.tab('Page.reload');
    await page.until(`document.querySelector('.splash__says')?.textContent === 'Welcome back!'`);
    await page.until(`document.querySelectorAll('.splash__loads li[data-in]').length === 3`);
    await page.until(`document.querySelector('.splash__says')?.textContent === 'Say cheese!'`);
    const turns = await page.run(`['.boot__scale', '.boot__blades', '.boot__ring'].map((part) => document.querySelector(part).getAnimations()
      .filter((run) => run.effect.getKeyframes().some((step) => step.transform)).map((run) => { const { iterations, easing } = run.effect.getTiming(); return (iterations === Infinity) + ' ' + easing + ' ' + run.effect.getKeyframes()[0].easing; }).join())`);
    assert.deepEqual(turns, Array(3).fill('true linear linear'), 'a part of the lens does not turn evenly by itself');
    assert.equal(await page.run(`document.querySelectorAll('.splash__runner .ai-face').length`), 1);
    assert.ok(await page.run(`document.querySelector('.splash__runner > span').getAnimations().length > 0`), 'the bear stands still');
    await page.until(`!!document.querySelector('.ai-dock') && !document.querySelector('.splash, #boot, .splash__jumper')`);
    assert.deepEqual(page.errors, []);
    await page.close();
  });

  it('shows the whole ring of the lens while it loads, on every shape of screen', async () => {
    const page = await open();
    await page.tab('Page.reload');
    await page.until(`!!document.querySelector('.boot__barrel circle')`);
    for (const [width, height] of [[390, 844], [844, 390], [1280, 600], [1920, 1080]]) {
      await page.tab('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
      // From the middle of the lens to the outermost circle: a box round something that turns would be too large.
      const room = await page.run(`(() => {
        const slot = document.querySelector('.boot__slot').getBoundingClientRect();
        const [x, y] = [slot.left + slot.width / 2, slot.top + slot.height * 0.41];
        const edges = [...document.querySelectorAll('.boot__barrel circle')].map((c) => (c.r.baseVal.value + parseFloat(getComputedStyle(c).strokeWidth) / 2) * parseFloat(getComputedStyle(c.ownerSVGElement).width) / c.ownerSVGElement.viewBox.baseVal.width);
        return Math.min(x, innerWidth - x, y, innerHeight - y) - Math.max(...edges);
      })()`);
      assert.ok(room > 5, `cut off at ${width} x ${height}: ${room.toFixed(1)}px to the edge of the screen`);
    }
    await page.close();
  });

  it('links only to places that exist, and opens other sites safely', async () => {
    const page = await open();
    const links = await page.run(`[...document.querySelectorAll('a[href]')].map((a) => ({ href: a.getAttribute('href'), target: a.target, rel: a.rel, there: !a.getAttribute('href').startsWith('#') || !!document.querySelector(a.getAttribute('href')) }))`);
    assert.ok(links.length > 30, `only ${links.length} links`);
    for (const { href, target, rel, there } of links) {
      assert.ok(there, `${href} leads nowhere on the page`);
      assert.match(href, /^(#.|\/|https:\/\/|mailto:.+@|tel:\+)/, `an odd link: ${href}`);
      if (target === '_blank') assert.match(rel, /noopener|noreferrer/, href);
      if (href.startsWith('/')) assert.equal((await fetch(site.url + href)).status, 200, href);
    }
    await page.close();
  });

  for (const width of [320, 390, 768]) {
    it(`fits a screen ${width} wide`, async () => {
      const page = await open('/', { width, height: 800, mobile: true });
      assert.equal(await page.run(`document.documentElement.scrollWidth`), width);
      await page.press('header', 'Open navigation menu');
      await page.until(`document.querySelectorAll('.mnav__list :is(a, button)').length >= 6`);
      assert.deepEqual(page.errors, []);
      await page.close();
    });
  }

  it('gives each product a colour of its own in Experience', async () => {
    const page = await open();
    const plates = await page.run(`[...document.querySelectorAll('.xp__plate')].map((el) => getComputedStyle(el.querySelector('.xp__sheet')).backgroundColor)`);
    assert.equal(new Set(plates).size, 3, plates.join());
    await page.close();
  });

  it('changes between day and night, and remembers it', async () => {
    const page = await open();
    const dark = `document.documentElement.classList.contains('dark')`;
    assert.equal(await page.run(dark), false);
    await page.run(`document.querySelector('header [role="switch"], header [aria-label*="theme" i], header [aria-label*="dark" i]').click()`);
    // Sun and moon are themselves; Chiku comes down beside them, and its box is empty meanwhile.
    const its = `document.querySelector('.ai-dock .ai-face').style.opacity`;
    await page.until(`document.querySelector('.sky__says')?.textContent === 'Good night!'`);
    // Sun, moon, hills, sea and stars are pictures drawn ahead, and none of them is empty.
    await page.until(`document.querySelectorAll('.sky canvas').length === 16`);
    assert.ok(await page.run(`[...document.querySelectorAll('.sky canvas')].every((c) => c.getContext('2d').getImageData(0, 0, c.width, c.height).data.some((v, i) => i % 4 === 3 && v))`));
    assert.equal(await page.run(`document.querySelectorAll('.tt .ai-face, .sky__wheel .ai-face').length`), 0);
    // It has all its parts, and is glad as it speaks.
    assert.ok(await page.run(`[...document.querySelectorAll('.sky__chiku use')].every((use) => document.querySelector(use.getAttribute('href')))`));
    await page.until(`getComputedStyle(document.querySelector('.sky__chiku .chiku__look .is-happy')).opacity === '1'`);
    assert.equal(await page.run(`[...document.querySelectorAll('.sky__chiku .chiku__look b')].filter((face) => getComputedStyle(face).opacity === '1').length`), 1);
    await page.until(dark);
    await page.until(`${its} === '0'`);
    // It falls in: the part of the sky it is in ends at the upper edge of its box.
    await page.until(`document.querySelector('.sky__splash')`);
    const [left, top] = await page.run(`(() => { const at = document.querySelector('.sky__splash').style; return [parseFloat(at.left), parseFloat(at.top)]; })()`);
    const box = await page.run(`(() => { const { left, right } = document.querySelector('.ai-dock__pill').getBoundingClientRect(); const dock = document.querySelector('.ai-dock').getBoundingClientRect(); return { left, right, bottom: dock.bottom }; })()`);
    assert.ok(left > box.left && left < box.right && top < box.bottom && top > box.bottom - 80, `it fell in at ${left}, ${top}, and its box is ${JSON.stringify(box)}`);
    await page.until(`!document.querySelector('.sky') && getComputedStyle(document.querySelector('header .tt__lean')).opacity === '1'`);
    assert.equal(await page.run(its), '');
    // Nothing of the page stays hidden after it was drawn in its new colours.
    await page.until(`!document.querySelector('.is-waiting, .is-restyling')`);
    await page.tab('Page.reload');
    await page.until(`!!document.querySelector('.ai-dock') && !document.querySelector('.splash, #boot') && ${dark}`);
    await page.close();
  });
});
