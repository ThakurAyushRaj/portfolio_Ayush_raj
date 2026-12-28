// The site in a real browser, for the tests that need one. No email leaves
// it, and no question reaches the real AI.
import { openChrome } from '../tools/chrome.mjs';
import { serveSite } from './site.mjs';

/** The built site in a Chrome of its own, with the given answers from /api. */
export async function openSite(replies) {
  const site = await serveSite(replies);
  // Whatever the page asks for outside this computer, it does not get.
  const chrome = await openChrome(['--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1']);

  /** Opens a page and waits until its loading screen is gone. */
  const open = async (at = '/', { width = 1366, height = 768, mobile = false } = {}) => {
    const errors = [];
    const mails = [];
    const page = await chrome.openTab(site.url + at, {
      width,
      height,
      mobile,
      heard: (method, params, tab) => {
        if (method === 'Runtime.exceptionThrown') errors.push(params.exceptionDetails.exception?.description ?? params.exceptionDetails.text);
        if (method === 'Runtime.consoleAPICalled' && params.type === 'error') errors.push(params.args.map((arg) => arg.value ?? arg.description).join(' '));
        if (method !== 'Fetch.requestPaused') return;
        // The email service, played: it takes the message and says OK.
        const { requestId, request } = params;
        const mail = request.url.startsWith('https://api.emailjs.com/');
        if (mail && request.method === 'POST') mails.push(JSON.parse(request.postData));
        const allow = ['Origin', 'Headers', 'Methods'].map((what) => ({ name: `Access-Control-Allow-${what}`, value: '*' }));
        void (mail
          ? tab('Fetch.fulfillRequest', { requestId, responseCode: 200, responseHeaders: allow, body: Buffer.from('OK').toString('base64') })
          : tab('Fetch.failRequest', { requestId, errorReason: 'BlockedByClient' })
        ).catch(() => {});
      },
    });
    await page.until(`!!document.querySelector('.ai-dock') && !document.querySelector('.splash, #boot')`);
    const key = async (name, code, modifiers = 0) => {
      for (const type of ['rawKeyDown', 'keyUp']) await page.tab('Input.dispatchKeyEvent', { type, key: name, code: name.length === 1 ? `Key${name.toUpperCase()}` : name, windowsVirtualKeyCode: code, modifiers });
    };
    /** Clicks a button or link by what is written on it. */
    const press = (inside, words) =>
      page.run(`(() => {
        const found = [...document.querySelectorAll(${JSON.stringify(`${inside} :is(button, a)`)})].find((el) => (el.textContent + ' ' + el.ariaLabel).includes(${JSON.stringify(words)}));
        if (!found) throw new Error(${JSON.stringify(`No button "${words}" in ${inside}`)});
        found.click();
      })()`);
    const write = (field, text) =>
      page.run(`(() => {
        const el = document.querySelector(${JSON.stringify(field)});
        Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value').set.call(el, ${JSON.stringify(text)});
        el.dispatchEvent(new Event('input', { bubbles: true }));
      })()`);
    const text = (of) => page.run(`document.querySelector(${JSON.stringify(of)})?.textContent ?? ''`);
    return { ...page, errors, mails, key, press, write, text };
  };

  const close = async () => {
    await chrome.close();
    await site.close();
  };
  return { url: site.url, asked: site.asked, open, close };
}
