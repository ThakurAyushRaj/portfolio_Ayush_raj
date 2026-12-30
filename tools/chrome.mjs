// A Chrome of its own, spoken to over its debugging port: for the share
// pictures (share-cards.mjs) and for the tests (../tests). It needs Node 22 or
// newer, and Chrome (or say where: CHROME_PATH=...).
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

export const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function openChrome(flags = []) {
  const chrome = [
    process.env.CHROME_PATH,
    `${process.env.PROGRAMFILES}\\Google\\Chrome\\Application\\chrome.exe`,
    `${process.env.LOCALAPPDATA}\\Google\\Chrome\\Application\\chrome.exe`,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
  ].find((file) => file && existsSync(file));
  if (!chrome) throw new Error('Chrome was not found: set CHROME_PATH');
  const profile = mkdtempSync(path.join(tmpdir(), 'portfolio-chrome-'));
  const browser = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--hide-scrollbars', '--mute-audio', ...flags, 'about:blank']);
  const gone = new Promise((resolve) => browser.once('exit', resolve));
  const address = await new Promise((resolve, reject) => {
    let said = '';
    browser.stderr.on('data', (text) => {
      said += text;
      const found = /ws:\/\/\S+/.exec(said);
      if (found) resolve(found[0]);
    });
    void gone.then(() => reject(new Error(`Chrome did not start\n${said}`)));
  });
  const socket = new WebSocket(address);
  await new Promise((resolve) => socket.addEventListener('open', resolve, { once: true }));
  const waiting = new Map();
  const listeners = new Map();
  let last = 0;
  socket.addEventListener('message', ({ data }) => {
    const { id, result, error, method, params, sessionId } = JSON.parse(data);
    if (method) return listeners.get(sessionId)?.(method, params);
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

  /** A page with nothing stored from an earlier one. `before` runs ahead of its own scripts; `still` asks it for less motion. */
  const openTab = async (url, { width, height, mobile = false, still = false, before = '', heard = undefined }) => {
    const { browserContextId } = await ask('Target.createBrowserContext');
    // A window of its own: a tab behind another one draws nothing.
    const { targetId } = await ask('Target.createTarget', { url: 'about:blank', newWindow: true, browserContextId });
    const { sessionId } = await ask('Target.attachToTarget', { targetId, flatten: true });
    const tab = (method, params) => ask(method, params, sessionId);
    if (heard) listeners.set(sessionId, (method, params) => heard(method, params, tab));
    await tab('Page.enable');
    await tab('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile });
    if (still) await tab('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    if (before) await tab('Page.addScriptToEvaluateOnNewDocument', { source: before });
    if (heard) {
      await tab('Runtime.enable');
      await tab('Fetch.enable', { patterns: [{ urlPattern: 'https://*' }] });
    }
    await tab('Page.navigate', { url });
    const run = async (code) => {
      const { result, exceptionDetails } = await tab('Runtime.evaluate', { expression: code, returnByValue: true, awaitPromise: true });
      if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
      return result.value;
    };
    const until = async (code, most = 40_000) => {
      for (const end = Date.now() + most; !(await run(code)); await wait(40)) if (Date.now() > end) throw new Error(`Waited in vain for ${code}`);
    };
    const close = async () => {
      listeners.delete(sessionId);
      await ask('Target.disposeBrowserContext', { browserContextId });
    };
    return { tab, run, until, close };
  };

  const close = async () => {
    // It may be gone before it has answered, so only that is waited for.
    void ask('Browser.close').catch(() => {});
    await gone;
    // Windows lets go of the files a moment later.
    rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
  };
  return { openTab, close };
}
