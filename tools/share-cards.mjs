// The pictures that WhatsApp, LinkedIn and the rest show for a link to the site:
// public/og/home.jpg and one for each project, photographed from the site itself.
// Run it again after a change to a project's name, text or drawing:
//
//   npm run dev                                       (in one terminal)
//   node tools/share-cards.mjs http://localhost:5173  (in another)
//
// It needs Node 22 or newer, and Chrome (or say where: CHROME_PATH=...).
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const site = (process.argv[2] ?? 'http://localhost:5173').replace(/\/$/, '');
const folder = path.join(path.dirname(fileURLToPath(import.meta.url)), '../public/og');
const [WIDTH, HEIGHT] = [1200, 630];
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// ---- A browser of its own, spoken to over its debugging port
const chrome = [
  process.env.CHROME_PATH,
  `${process.env.PROGRAMFILES}\\Google\\Chrome\\Application\\chrome.exe`,
  `${process.env.LOCALAPPDATA}\\Google\\Chrome\\Application\\chrome.exe`,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].find((file) => file && existsSync(file));
if (!chrome) throw new Error('Chrome was not found: set CHROME_PATH');
const browser = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${mkdtempSync(path.join(tmpdir(), 'share-cards-'))}`, '--no-first-run', '--hide-scrollbars', '--mute-audio', 'about:blank']);
const address = await new Promise((resolve, reject) => {
  let said = '';
  browser.stderr.on('data', (text) => {
    said += text;
    const found = /ws:\/\/\S+/.exec(said);
    if (found) resolve(found[0]);
  });
  browser.on('exit', () => reject(new Error(`Chrome did not start\n${said}`)));
});
const socket = new WebSocket(address);
await new Promise((resolve) => socket.addEventListener('open', resolve, { once: true }));
const waiting = new Map();
let last = 0;
socket.addEventListener('message', ({ data }) => {
  const { id, result, error } = JSON.parse(data);
  if (!waiting.has(id)) return;
  const [resolve, reject] = waiting.get(id);
  waiting.delete(id);
  if (error) reject(new Error(error.message));
  else resolve(result);
});
const ask = (method, params = {}, sessionId = undefined) =>
  new Promise((resolve, reject) => {
    waiting.set(++last, [resolve, reject]);
    socket.send(JSON.stringify({ id: last, method, params, sessionId }));
  });

const openTab = async (before = '') => {
  // A window of its own: a tab behind another one draws nothing.
  const { targetId } = await ask('Target.createTarget', { url: 'about:blank', newWindow: true });
  const { sessionId } = await ask('Target.attachToTarget', { targetId, flatten: true });
  const tab = (method, params) => ask(method, params, sessionId);
  await tab('Page.enable');
  await tab('Emulation.setDeviceMetricsOverride', { width: WIDTH, height: HEIGHT, deviceScaleFactor: 1, mobile: false });
  await tab('Page.addScriptToEvaluateOnNewDocument', { source: `localStorage.setItem('portfolio-theme', 'light');${before}` });
  await tab('Page.navigate', { url: `${site}/` });
  const run = async (code) => {
    const { result, exceptionDetails } = await tab('Runtime.evaluate', { expression: code, returnByValue: true, awaitPromise: true });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
    return result.value;
  };
  const until = async (code, most = 40_000) => {
    for (const end = Date.now() + most; !(await run(code)); await wait(40)) if (Date.now() > end) throw new Error(`Waited in vain for ${code}`);
  };
  const photograph = async (name) => {
    const { data } = await tab('Page.captureScreenshot', { format: 'jpeg', quality: 88 });
    const picture = Buffer.from(data, 'base64');
    writeFileSync(path.join(folder, `${name}.jpg`), picture);
    console.log(`${name}.jpg`, `${Math.round(picture.length / 1024)} KB`);
  };
  return { tab, run, until, photograph };
};

// ---- The site: the last moment of the loading screen, held, and his work under it
const homeCard = async () => {
  const { run, until, photograph } = await openTab(`
    const later = window.setTimeout;
    window.setTimeout = (fn, ms = 0, ...rest) => later(fn, document.getElementById('boot')?.hasAttribute('data-ready') ? ms + 60000 : ms, ...rest);`);
  await until(`document.getElementById('boot')?.hasAttribute('data-ready') ?? false`);
  await run(`document.head.insertAdjacentHTML('beforeend', \`<style>
    .splash__gauge, .splash__loads, .boot__stop, .ai-dock { visibility: hidden !important; }
    .share-home { position: fixed; z-index: 10002; inset: auto 0 38px; text-align: center; color: var(--fam-text); }
    .share-home b { display: block; font: 400 38px/1.2 Newsreader, serif; letter-spacing: -0.02em; }
    .share-home span { display: block; margin-top: 12px; font: 500 19px/1.3 'JetBrains Mono', monospace; color: var(--fam-muted); }
    .share-home i { margin: 0 0.55em; font-style: normal; color: var(--fam-accent); }
  </style>\`);
  document.body.insertAdjacentHTML('beforeend', '<div class="share-home"><b>Software Development Engineer at aNquest Media</b><span>EMR<i>◆</i>HRMS<i>◆</i>CRM<i>◆</i>AI voice calling<i>◆</i>Mobile apps</span></div>');`);
  await wait(900);
  await photograph('home');
};

// ---- A project: its card's words, and its drawing with everything in it
const STYLE = `
  .share { position: fixed; z-index: 99999; inset: 0; overflow: hidden; color: var(--fam-text); background: radial-gradient(circle, var(--fam-line) 1.1px, transparent 1.6px) 0 0 / 24px 24px, var(--fam-bg); }
  .share__words { position: absolute; left: 64px; top: 52px; bottom: 96px; width: 508px; display: flex; flex-direction: column; }
  .share__name { display: flex; align-items: center; gap: 16px; font: 400 34px/1 Newsreader, serif; letter-spacing: -0.02em; }
  .share__name img { width: 54px; height: 54px; }
  .share__name em { color: var(--fam-accent); }
  .share__kind { display: flex; align-items: center; gap: 14px; margin: auto 0 0; font: 500 19px/1 'JetBrains Mono', monospace; letter-spacing: 0.05em; text-transform: uppercase; color: var(--fam-muted); }
  .share__kind b { display: flex; align-items: center; gap: 10px; font-weight: 500; color: var(--fam-accent); }
  .share__kind b::before { content: ''; width: 9px; height: 9px; border-radius: 50%; background: var(--fam-accent); }
  .share__title { margin: 18px 0 0; font: 400 80px/0.98 Newsreader, serif; letter-spacing: -0.035em; text-wrap: balance; }
  .share__sub { margin: 18px 0 0; font: 400 27px/1.35 'IBM Plex Sans', sans-serif; text-wrap: balance; color: var(--fam-muted); }
  .share__mine { margin: 26px 0 auto; padding-top: 22px; border-top: 1px solid var(--fam-line); font: 400 31px/1.2 Newsreader, serif; letter-spacing: -0.015em; }
  .share__mine span { margin-right: 14px; font: 500 18px/1 'JetBrains Mono', monospace; letter-spacing: 0.06em; text-transform: uppercase; color: var(--fam-accent); }
  .share__number { position: absolute; right: 62px; top: 26px; font-size: 128px !important; }
  .share__stage { position: absolute; right: 64px; top: 176px; width: 524px; padding: 26px 14px; border: 1px solid var(--fam-line); border-radius: 22px; background: var(--fam-surface); box-shadow: 0 26px 50px -30px rgba(11, 29, 38, 0.35); }
  .share__stage .scene { --sc-max: 100px; width: 100% !important; margin: 0 !important; overflow: visible; }
  .share__corner { position: absolute; width: 40px; height: 40px; fill: none; stroke: var(--fam-accent); stroke-width: 3; }
  .share__line { position: absolute; left: 64px; right: 64px; bottom: 50px; height: 14px; border-top: 2px solid var(--fam-accent); background: repeating-linear-gradient(90deg, var(--fam-accent) 0 1.5px, transparent 1.5px 14px) 0 0 / 100% 7px no-repeat; }
  .share__line i { position: absolute; top: -8px; width: 13px; height: 13px; margin-left: -7px; rotate: 45deg; border: 2px solid var(--fam-accent); background: var(--fam-bg); }
  .share__line i[data-here] { background: var(--fam-accent); scale: 1.5; }`;

const projectCards = async () => {
  const { tab, run, until, photograph } = await openTab();
  await until(`!!document.querySelector('[data-project]') && !document.getElementById('boot')`);
  await tab('Animation.enable');
  await run(`document.head.insertAdjacentHTML('beforeend', ${JSON.stringify(`<style>${STYLE}</style>`)})`);
  const ids = await run(`[...document.querySelectorAll('[data-project]')].map((card) => card.dataset.project)`);
  for (const id of ids) {
    const card = `document.querySelector('[data-project="${id}"]')`;
    // The drawing plays while it is on screen. Fast forward, to its last step.
    await tab('Animation.setPlaybackRate', { playbackRate: 6 });
    await run(`window.scrollTo({ top: ${card}.querySelector('.pc-scene').getBoundingClientRect().top + scrollY - 130, behavior: 'instant' })`);
    await until(`(([at, of]) => at === of)(${card}.querySelector('.pc-scene__count').textContent.split('/'))`);
    await tab('Animation.setPlaybackRate', { playbackRate: 1 });
    await run(`(() => {
      const card = ${card};
      const text = (part) => card.querySelector(part)?.textContent.trim() ?? '';
      const number = Number(text('.spot-numeral'));
      const corner = (style) => '<svg class="share__corner" viewBox="0 0 36 36" style="' + style + '"><path d="M2 34V16A14 14 0 0 1 16 2h18"/></svg>';
      const share = document.createElement('div');
      share.className = 'share';
      share.innerHTML = '<div class="share__words"><p class="share__name"><img src="/ar-mark.svg" alt=""><span>Ayush <em>Raj</em></span></p><p class="share__kind"></p><h1 class="share__title"></h1><p class="share__sub"></p><p class="share__mine"><span>My part</span></p></div>'
        + '<span class="spot-numeral share__number"></span><div class="share__stage">'
        + corner('left:-14px;top:-14px') + corner('right:-14px;top:-14px;rotate:90deg') + corner('right:-14px;bottom:-14px;rotate:180deg') + corner('left:-14px;bottom:-14px;rotate:270deg')
        + '</div><div class="share__line">' + Array.from({ length: ${ids.length} }, (_, i) => '<i style="left:' + (i * 100) / ${ids.length - 1} + '%"' + (i + 1 === number ? ' data-here' : '') + '></i>').join('') + '</div>';
      const put = (part, words) => share.querySelector(part).append(words);
      put('.share__kind', card.querySelector('.pc-meta > span').textContent);
      if (card.querySelector('.pc-meta__live')) share.querySelector('.share__kind').insertAdjacentHTML('beforeend', '<b>Production</b>');
      // What stands in brackets stays on one line.
      put('.share__title', text('.pc-open').replace(/\\(.*\\)/, (aside) => aside.replaceAll(' ', '\\u00a0')));
      put('.share__sub', text('.pc-sub'));
      put('.share__mine', text('.pc-mine b'));
      put('.share__number', text('.spot-numeral'));
      const stage = share.querySelector('.share__stage');
      const drawing = card.querySelector('.scene').cloneNode(true);
      stage.append(drawing);
      document.querySelector('.share')?.remove();
      document.body.append(share);
      // In the middle between the number and the line.
      stage.style.top = 158 + (396 - stage.offsetHeight) / 2 + 'px';
      const title = share.querySelector('.share__title');
      for (let size = 80; size > 50 && (title.offsetHeight > size * 2.1 || title.scrollWidth > title.offsetWidth); size -= 2) title.style.fontSize = size - 2 + 'px';
    })()`);
    await wait(2200);
    await photograph(id);
    await run(`document.querySelector('.share').remove()`);
  }
};

mkdirSync(folder, { recursive: true });
try {
  await Promise.all([homeCard(), projectCards()]);
} finally {
  await ask('Browser.close').catch(() => {});
}
