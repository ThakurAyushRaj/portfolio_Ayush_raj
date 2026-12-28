// The assistant in a real browser: a question and a message.
import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { openSite } from './browser.mjs';

const ANSWER = 'He built the **HRMS** on his own.\n- Attendance by shift\n- Recruitment with interview rounds';

let site;
let open;
before(async () => {
  site = await openSite({ '/api/chat': ANSWER });
  ({ open } = site);
});
after(() => site?.close());

describe('the assistant', () => {
  it('answers a question and leads to the project it names', async () => {
    const page = await open();
    await page.press('.ai-dock', 'Ask Chiku');
    await page.until(`!!document.querySelector('.ai-compose textarea')`);
    await page.write('.ai-compose textarea', 'What did he build on his own?');
    await page.run(`document.querySelector('.ai-compose').requestSubmit()`);
    await page.until(`!!document.querySelector('.ai-msg--bot .ai-named')`);
    assert.equal(await page.run(`document.querySelectorAll('.ai-msg--bot li:not(.ai-named li)').length`), 2);
    assert.match(await page.text('.ai-msg--bot strong'), /HRMS/);
    assert.deepEqual(site.asked.findLast(({ to }) => to === '/api/chat').body, { messages: [{ role: 'user', text: 'What did he build on his own?' }] });
    await page.press('.ai-named', 'HRMS');
    await page.until(`(() => { const r = document.querySelector('[data-project="hrms"]').getBoundingClientRect(); return r.top < innerHeight * 0.6 && r.bottom > innerHeight * 0.4; })()`);
    assert.deepEqual(page.errors, []);
    await page.close();
  });

  it('sends a message to Ayush, with the chat attached', async () => {
    const page = await open('/', { width: 390, height: 844, mobile: true });
    await page.press('.ai-dock', 'Ask Chiku');
    await page.until(`!!document.querySelector('.ai-compose textarea')`);
    await page.write('.ai-compose textarea', 'Is he open to new roles?');
    await page.run(`document.querySelector('.ai-compose').requestSubmit()`);
    await page.until(`!!document.querySelector('.ai-next')`);
    await page.press('.ai-tabs', 'Send a message');
    await page.until(`!!document.querySelector('.ai-form')`);
    assert.equal(await page.text('.ai-tabs [aria-pressed="true"]'), 'Send a message');
    // Nothing filled in: it says what is missing and sends nothing.
    await page.press('.ai-form', 'Send to Ayush');
    await page.until(`document.querySelectorAll('.ai-form .is-invalid').length === 3`);
    assert.equal(page.mails.length, 0);
    await page.press('.ai-form', 'A job');
    await page.write('.ai-form input[type="text"]', 'Test Recruiter');
    await page.write('.ai-form input[type="email"]', 'recruiter@example.com');
    await page.write('.ai-form textarea', 'Can we talk about a job?');
    await page.press('.ai-form', 'Send to Ayush');
    await page.until(`!!document.querySelector('.ai-sent')`);
    assert.equal(page.mails.length, 1);
    const { user_id: account, template_params: mail } = page.mails[0];
    assert.equal(account, 'test-key');
    assert.equal(mail.email, 'recruiter@example.com');
    assert.match(mail.subject, /^A job/);
    assert.match(mail.message, /Can we talk about a job\?[^]*Visitor: Is he open to new roles\?[^]*Assistant: /);
    assert.deepEqual(page.errors, []);
    await page.close();
  });
});
