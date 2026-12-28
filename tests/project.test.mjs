// Ways to a project in a real browser: its popup with its address, and the search.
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

const popup = `document.querySelector('.pm-id__title')?.textContent ?? ''`;

describe('the project popup', () => {
  it('opens from the card, has its own address, and closes with Esc', async () => {
    const page = await open();
    await page.run(`document.querySelector('[data-project="hrms"] .pc-open').click()`);
    await page.until(`(${popup}).includes('HRMS')`);
    assert.equal(await page.run('location.pathname'), '/projects/hrms');
    assert.match(await page.run('document.title'), /HRMS/);
    await page.key('Escape', 27);
    await page.until(`!(${popup}) && location.pathname === '/'`);
    await page.run('history.forward()');
    await page.until(`(${popup}).includes('HRMS')`);
    await page.run('history.back()');
    await page.until(`!(${popup}) && location.pathname === '/'`);
    assert.deepEqual(page.errors, []);
    await page.close();
  });

  it('opens straight from a link, and goes on to the next project', async () => {
    const page = await open('/projects/emr-healthcare');
    await page.until(`(${popup}).includes('EMR')`);
    await page.key('ArrowRight', 39);
    await page.until(`(${popup}).includes('HRMS') && location.pathname === '/projects/hrms'`);
    assert.deepEqual(page.errors, []);
    await page.close();
  });

  it('has a picture of its own for every step of every project', async () => {
    const page = await open('/projects/emr-healthcare');
    await page.until(`(${popup}).includes('EMR')`);
    for (let i = 0; i < 12; i++) {
      const id = (await page.run('location.pathname')).split('/').pop();
      await page.until(`!!document.querySelector('.flow__step')`);
      const pictures = await page.run(`(async () => {
        const seen = [];
        for (const step of document.querySelectorAll('.flow__step')) {
          step.click();
          for (let frame = 0; frame < 4; frame++) await new Promise(requestAnimationFrame);
          seen.push(document.querySelector('.flow .scene__stage').innerHTML);
        }
        return { steps: seen.length, different: new Set(seen).size };
      })()`);
      assert.ok(pictures.steps >= 4, id);
      assert.equal(pictures.different, pictures.steps, `two steps of ${id} look the same`);
      // The steps fill the side beside the scene: both begin and end on one line.
      const [scene, first, last] = await page.run(`['.flow__stage', '.flow__steps li:first-child', '.flow__steps li:last-child'].map((part) => { const { top, bottom } = document.querySelector(part).getBoundingClientRect(); return { top, bottom }; })`);
      assert.ok(Math.abs(first.top - scene.top) < 2 && Math.abs(last.bottom - scene.bottom) < 2, `${id}: the steps go from ${first.top} to ${last.bottom}, the scene from ${scene.top} to ${scene.bottom}`);
      await page.key('ArrowRight', 39);
      if (i < 11) await page.until(`location.pathname !== '/projects/${id}'`);
    }
    assert.deepEqual(page.errors, []);
    await page.close();
  });

  it('shows the site for a mistyped address', async () => {
    assert.equal((await fetch(`${site.url}/projects/nothing`)).status, 404);
    const page = await open('/projects/nothing');
    assert.equal(await page.run(popup), '');
    assert.equal(await page.run(`document.querySelectorAll('[data-project]').length`), 12);
    await page.close();
  });
});

describe('the search', () => {
  it('opens with Ctrl K and leads to a project', async () => {
    const page = await open();
    await page.key('k', 75, 2);
    // Typed once the field has the cursor, as a person would: it is emptied just before that.
    await page.until(`!!document.activeElement?.matches('[role="dialog"] input')`);
    await page.write('[role="dialog"] input', 'hrms');
    await page.until(`document.querySelector('[role="option"][aria-selected="true"]')?.textContent.includes('HRMS')`);
    await page.key('Enter', 13);
    await page.until(`(() => { const r = document.querySelector('[data-project="hrms"]').getBoundingClientRect(); return !document.querySelector('[role="dialog"] input') && r.top < innerHeight * 0.6 && r.bottom > innerHeight * 0.4; })()`);
    await page.close();
  });
});
