// The server's side of the assistant (api/chat.ts).
// Gemini is played by a function here; nothing goes over the network.
import assert from 'node:assert/strict';
import { after, before, beforeEach, describe, it } from 'node:test';
import { openModules } from './modules.mjs';

const KEY = 'a-secret-key';
for (const name of Object.keys(process.env)) if (/^(GEMINI_|CHAT_LIMIT_|UPSTASH_|KV_REST_)/.test(name)) delete process.env[name];
process.env.GEMINI_MODELS = 'model-one,model-two';
process.env.CHAT_PATIENCE_MS = '60';

let modules;
/** What was sent to Gemini, and what it answers: a function of the model's name. */
let sent = [];
let gemini;
const realFetch = globalThis.fetch;
const realError = console.error;

const event = (text, more = {}) => `data: ${JSON.stringify({ candidates: [{ content: { parts: [{ text, ...more }] } }] })}\n\n`;
const says = (...events) => new Response(events.join(''), { status: 200 });

before(async () => {
  modules = await openModules();
});
after(async () => {
  globalThis.fetch = realFetch;
  console.error = realError;
  await modules.close();
});
beforeEach(() => {
  process.env.GEMINI_API_KEY = KEY;
  sent = [];
  gemini = () => says(event('Hello '), event('there.'));
  globalThis.fetch = async (url, { headers, body }) => {
    const model = /models\/([^:]+):/.exec(String(url))?.[1];
    assert.ok(model, `an address no test expects: ${url}`);
    sent.push({ url: String(url), model, headers, body: JSON.parse(body) });
    return gemini(model);
  };
  // The server notes down why a model failed; that is no news here.
  console.error = () => {};
});

const post = (handler, body, from = '1.1.1.1') =>
  handler(new Request('http://site/api', { method: 'POST', headers: { 'content-type': 'application/json', 'x-forwarded-for': from }, body: JSON.stringify(body) }));
const question = (text) => ({ messages: [{ role: 'user', text }] });

describe('chat', () => {
  let chat;
  beforeEach(async () => {
    chat = (await modules.fresh('/api/chat.ts')).default;
  });

  it("passes the answer's text on and keeps the key to itself", async () => {
    gemini = () => says(event('a thought', { thought: true }), event('He builds '), event('EMR and HRMS.'));
    const res = await post(chat, question('What does he do?'));
    assert.equal(res.status, 200);
    assert.equal(await res.text(), 'He builds EMR and HRMS.');
    assert.equal(sent.length, 1);
    assert.equal(sent[0].headers['x-goog-api-key'], KEY);
    assert.ok(!sent[0].url.includes(KEY));
    assert.match(sent[0].body.systemInstruction.parts[0].text, /PORTFOLIO FACTS/);
  });

  it('asks the next model when one is busy', async () => {
    gemini = (model) => (model === 'model-one' ? new Response('busy', { status: 503 }) : says(event('From the second.')));
    assert.equal(await (await post(chat, question('Hi'))).text(), 'From the second.');
    // The busy one is left alone for a while.
    await (await post(chat, question('Hi again'))).text();
    assert.deepEqual(sent.map(({ model }) => model), ['model-one', 'model-two', 'model-two']);
  });

  it('does not wait long for a slow model: the next one is asked as well', async () => {
    let let1Go;
    gemini = (model) => (model === 'model-one' ? new Promise((resolve) => { let1Go = resolve; }) : says(event('From the quick one.')));
    const start = Date.now();
    assert.equal(await (await post(chat, question('Hi'), '5.5.5.5')).text(), 'From the quick one.');
    assert.ok(Date.now() - start < 2000);
    // The slow one was let go, and rests.
    let1Go(says(event('Too late.')));
    await (await post(chat, question('Hi again'), '5.5.5.5')).text();
    assert.deepEqual(sent.map(({ model }) => model), ['model-one', 'model-two', 'model-two']);
  });

  it('keeps to the first model when that one answers in time', async () => {
    gemini = async (model) => says(event(model));
    assert.equal(await (await post(chat, question('Hi'), '6.6.6.6')).text(), 'model-one');
    assert.equal(sent.length, 1);
  });

  it('says so when every quota is spent', async () => {
    gemini = () => new Response('PerDay', { status: 429 });
    const res = await post(chat, question('Hi'));
    assert.equal(res.status, 429);
    assert.match(await res.text(), /try again/i);
  });

  it('answers something even when the model returns nothing', async () => {
    gemini = () => says('data: {}\n\n');
    assert.match(await (await post(chat, question('Hi'))).text(), /ask again/i);
  });

  it('stops one visitor who asks too fast, not the others', async () => {
    const codes = [];
    for (let i = 0; i < 7; i++) codes.push((await post(chat, question('Hi'), '2.2.2.2')).status);
    assert.deepEqual(codes, [200, 200, 200, 200, 200, 200, 429]);
    assert.equal((await post(chat, question('Hi'), '3.3.3.3')).status, 200);
  });

  it('refuses what is not a question', async () => {
    assert.equal((await chat(new Request('http://site/api'))).status, 405);
    assert.equal((await post(chat, {})).status, 400);
    assert.equal((await post(chat, { messages: [{ role: 'model', text: 'Hi' }] })).status, 400);
    assert.equal((await post(chat, question('x'.repeat(801)))).status, 413);
    delete process.env.GEMINI_API_KEY;
    assert.equal((await post(chat, question('Hi'))).status, 500);
    assert.equal(sent.length, 0);
  });
});

describe('what the assistant knows', () => {
  it('goes by the same name everywhere', async () => {
    const { ASSISTANT } = await modules.load('/src/data/site.ts');
    const { PORTFOLIO_KNOWLEDGE } = await modules.load('/api/_lib/knowledge.ts');
    const chat = (await modules.fresh('/api/chat.ts')).default;
    await (await post(chat, question('Who are you?'), '4.4.4.4')).text();
    const rules = sent[0].body.systemInstruction.parts[0].text;
    for (const said of [`You are ${ASSISTANT},`, `Your name is ${ASSISTANT},`]) assert.ok(rules.includes(said), `"${said}" is missing in api/chat.ts`);
    assert.ok(PORTFOLIO_KNOWLEDGE.includes(`called ${ASSISTANT},`), 'another name in api/_lib/knowledge.ts');
  });

  it('has every project of the site, and gives no percentages', async () => {
    const { PORTFOLIO_KNOWLEDGE } = await modules.load('/api/_lib/knowledge.ts');
    const { PROJECTS } = await modules.load('/src/data/projects.ts');
    assert.equal(new Set(PROJECTS.map(({ id }) => id)).size, PROJECTS.length);
    for (const { title, share, contribution, areas, flow } of PROJECTS) {
      assert.ok(PORTFOLIO_KNOWLEDGE.includes(`### ${title} — `), `${title} is missing in api/_lib/knowledge.ts`);
      assert.ok(PORTFOLIO_KNOWLEDGE.includes(contribution), `"His part" of ${title} is not the same in api/_lib/knowledge.ts`);
      assert.doesNotMatch(`${share} ${contribution}`, /%/);
      assert.ok(flow.length >= areas.length, `${title} has parts that its drawing does not show`);
      assert.ok(PORTFOLIO_KNOWLEDGE.includes(flow.map((step, i) => `${i + 1}. ${step.title}: ${step.detail}`).join(' ')), `"How it works" of ${title} is not the same in api/_lib/knowledge.ts`);
    }
  });
});
