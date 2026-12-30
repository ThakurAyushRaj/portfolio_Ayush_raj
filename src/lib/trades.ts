import { HALF } from '@/lib/footing';
import { isLeftAlone, makeRoomFor, pick, slide, stand, throwBits, throwSign, type Antic, type Stage } from '@/lib/stage';
import { pace } from '@/lib/pace';

// What Chiku does on a card because of what that card is about: the doctor on the
// EMR, the clock on the HRMS, a house on the CRM. The rest of what it is up to
// goes on any card (lib/antics.ts).
//
// Things are drawn in the colours of the three areas: teal, violet, crimson.

const TEAL = '#17879f';
const VIOLET = '#7d5fd0';
const RED = '#d3291f';
const INK = '#23343d';
const STEEL = '#a9bac1';
const PAPER = '#fffdf8';
const svg = (width: number, height: number, art: string) => `<svg viewBox="0 0 ${width} ${height}" fill="none" stroke-linecap="round" stroke-linejoin="round">${art}</svg>`;

/** In its paw, on that side. */
const inPaw = ({ prop }: Stage, kind: string, html: string, [width, height]: [number, number], way: number, up = 12) => {
  const thing = prop(kind, html, true);
  thing.style.cssText = `left:${way * 19 - width / 2}px;top:${-height - up}px;width:${width}px;height:${height}px;transform-origin:50% 80%`;
  thing.animate([{ transform: 'scale(0)' }, { transform: 'scale(1.15)', offset: 0.7 }, { transform: 'none' }], 260);
  return thing;
};
const part = (thing: Element, name: string) => [...thing.querySelectorAll<SVGElement>(`.${name}`)];
/** Parts that are not there yet come down from above, one after the other. */
const dropIn = (node: Element, high = 40) => {
  node.classList.add('is-in');
  node.animate([{ transform: `translateY(${-high}px)`, opacity: 0, easing: 'cubic-bezier(0.5, 0, 0.8, 0.45)' }, { transform: 'none', opacity: 1, offset: 0.6 }, { transform: 'translateY(-4px)', offset: 0.78 }, { transform: 'none', opacity: 1 }], 420);
};
const finish = async ({ me, beat, cry }: Stage, side: number, ...words: string[]) => {
  me.wear('happy');
  me.lookTo(0, 0);
  me.cheer();
  cry(pick(...words), side);
  await beat(1900);
  return true;
};

const PULSE = svg(90, 30, `<path class="is-pulse" stroke="${TEAL}" stroke-width="2.4" d="M1 21h16l4-7 5 7h7l5-18 7 25 5-12 3 5h12l4-6 4 6h16"/>`);
const STETHOSCOPE = svg(40, 40, `<path stroke="${INK}" stroke-width="2.4" d="M4 6c0 9 12 9 12 0M10 13c0 14 20 4 21 20"/><circle cx="31" cy="35" r="4.2" fill="${STEEL}" stroke="${INK}" stroke-width="1.6"/>`);
/** It listens to the card's heart. */
const doctor: Antic = async (stage) => {
  const { me, at, layer, beat, cry, shake } = stage;
  const way = await makeRoomFor(stage, 90);
  if (!way) return false;
  const tube = stage.prop('tube', STETHOSCOPE, true);
  tube.style.cssText = `left:${way > 0 ? -10 : -30}px;top:-31px;width:36px;height:36px;scale:${way} 1`;
  me.lookTo(way, 1.2);
  cry(pick('Say aaah!', 'Deep breath, please!', 'Let me listen…'), -way);
  await beat(1200);
  const pulse = stand(stage, 'pulse', PULSE, [90, 30], way);
  for (let i = 0; i < 3; i++) {
    pulse.animate([{ clipPath: 'inset(-4px 100% -4px 0)' }, { clipPath: 'inset(-4px 0 -4px 0)' }], { duration: 760, easing: 'linear' });
    if (!pace().level && isLeftAlone(at.el)) shake(at.el, [slide(0), slide(0, -2.5), slide(0), slide(0, -1.5), slide(0)], 420, true);
    throwSign(layer, me.at() + way * (40 + i * 22), -30, '♥');
    await beat(800);
  }
  return finish(stage, -way, 'Healthy as can be!', 'Good heart, this card!', 'Doctor Chiku says: all fine!');
};

const TERMINAL = svg(30, 40, `<rect x="1.5" y="1.5" width="27" height="36" rx="5" fill="${INK}" stroke="${VIOLET}" stroke-width="1.6"/><rect x="5.5" y="5.5" width="19" height="9" rx="2" fill="#cfc3f3"/><path class="is-late is-ok" stroke="#1d8a56" stroke-width="2.2" d="m11 10 3 2.6L19.5 7.5"/><g stroke="#b7a5f0" stroke-width="1.5"><path d="M10 31c-1-7 1-11 5-11s6 4 5 11"/><path d="M13 32c-1-5 0-8 2-8s3 3 2 8"/></g>`);
/** On time, with its paw. */
const clockIn: Antic = async (stage) => {
  const { me, layer, beat, cry } = stage;
  const way = await makeRoomFor(stage, 30);
  if (!way) return false;
  const terminal = stand(stage, 'terminal', TERMINAL, [30, 40], way);
  me.lookTo(way, 0);
  cry(pick('Am I late?', 'Quick, before nine!', 'Paw on the reader…'), -way);
  await beat(1300);
  const ms = me.reach(way, 900, 96);
  await beat(ms * 0.45);
  part(terminal, 'is-ok').forEach((mark) => dropIn(mark, 5));
  terminal.animate([{ transform: 'none' }, { transform: 'rotate(-3deg)' }, { transform: 'rotate(3deg)' }, { transform: 'none' }], 260);
  throwSign(layer, me.at() + way * 40, -48, 'beep!');
  await beat(ms * 0.55);
  return finish(stage, -way, '9:00 sharp. Present!', 'Checked in!', 'On time, as always!');
};

const HOUSE = svg(48, 46, `<g class="is-late"><rect x="8" y="22" width="32" height="22" fill="${PAPER}" stroke="${INK}" stroke-width="1.6"/></g><g class="is-late"><path d="M3.5 23 24 5l20.5 18z" fill="${RED}" stroke="${INK}" stroke-width="1.6"/></g><g class="is-late"><rect x="20" y="31" width="8.5" height="13" fill="${VIOLET}" stroke="${INK}" stroke-width="1.4"/><rect x="11.5" y="27" width="6" height="6" fill="#bfe3ea" stroke="${INK}" stroke-width="1.2"/><rect x="31" y="27" width="6" height="6" fill="#bfe3ea" stroke="${INK}" stroke-width="1.2"/></g>`);
/** Walls, roof, door. */
const build: Antic = async (stage) => {
  const { me, layer, beat, cry } = stage;
  const way = await makeRoomFor(stage, 48);
  if (!way) return false;
  const house = stand(stage, 'house', HOUSE, [48, 46], way);
  me.lookTo(way, 0);
  cry(pick('A house for a new lead!', 'Hard work, real estate!', 'Stand back, building!'), -way);
  await beat(700);
  for (const piece of part(house, 'is-late')) {
    me.reach(way, 620, 60);
    dropIn(piece);
    await beat(300);
    throwBits(layer, me.at() + way * (HALF + 28), -4, Array(4).fill(''));
    await beat(420);
  }
  return finish(stage, -way, 'Ready to move in!', 'Two windows, sea view!', 'Who wants the keys?');
};

const PLANE = svg(26, 20, `<path d="M1 9 25 1l-7 18-6-7z" fill="${PAPER}" stroke="${TEAL}" stroke-width="1.5"/><path d="M12 12 25 1" stroke="${TEAL}" stroke-width="1.3"/>`);
const ENVELOPE = svg(26, 20, `<rect x="1" y="2" width="24" height="16" rx="2" fill="${PAPER}" stroke="${RED}" stroke-width="1.5"/><path d="m2 4 11 8 11-8" stroke="${RED}" stroke-width="1.4"/>`);
/** Off it goes, three times. */
const post = (art: string, before: string[], sign: string, after: string[]): Antic => async (stage) => {
  const { me, at, layer, beat, cry, prop } = stage;
  if (at.perch.sits) return false;
  const way = at.to - me.at() > me.at() - at.from ? 1 : -1;
  me.lookTo(way, -0.5);
  cry(pick(...before), -way);
  await beat(1200);
  for (let i = 0; i < 3; i++) {
    me.reach(way, 520, 40);
    await beat(150);
    const plane = prop('plane', art);
    plane.style.cssText = `left:${me.at() - 13}px;top:-46px;width:26px;height:20px`;
    const [far, high] = [(120 + i * 34) * way, -26 - i * 14];
    plane.animate([
      { transform: `translate(${14 * way}px, 0) scaleX(${way})`, opacity: 1 },
      { transform: `translate(${far * 0.5}px, ${high * 0.4}px) scaleX(${way}) rotate(9deg)`, opacity: 1, offset: 0.4 },
      { transform: `translate(${far}px, ${high}px) scaleX(${way}) rotate(-12deg) scale(0.6)`, opacity: 0 },
    ], { duration: 900, easing: 'ease-out', fill: 'forwards' });
    await beat(430);
    throwSign(layer, me.at() + far * 0.6, -50, sign);
  }
  await beat(300);
  return finish(stage, -way, ...after);
};

const TELEPHONE = svg(38, 28, `<path d="M7 13h24l4 13H3z" fill="${RED}" stroke="${INK}" stroke-width="1.6"/><circle cx="19" cy="19.5" r="4.3" fill="${PAPER}" stroke="${INK}" stroke-width="1.3"/><path class="is-receiver" d="M4 9.5C6 1 32 1 34 9.5l-6.5 1.8-1.5-4H12l-1.5 4z" fill="${RED}" stroke="${INK}" stroke-width="1.6"/>`);
const RECEIVER = svg(12, 30, `<path d="M9.5 2C1 4 1 26 9.5 28l1.5-6-4-1.5v-11L11 8z" fill="${RED}" stroke="${INK}" stroke-width="1.6"/>`);
/** It rings, and who picks up? */
const answerPhone: Antic = async (stage) => {
  const { me, layer, beat, cry } = stage;
  const way = await makeRoomFor(stage, 38);
  if (!way) return false;
  const phone = stand(stage, 'phone', TELEPHONE, [38, 28], way);
  await beat(420);
  me.wear('wow');
  me.lookTo(way, 0);
  for (let i = 0; i < 2; i++) {
    phone.animate(Array.from({ length: 11 }, (_, n) => ({ transform: n % 10 ? `translateY(${n % 2 ? -2 : 0}px) rotate(${n % 2 ? 7 : -7}deg)` : 'none' })), 620);
    throwSign(layer, me.at() + way * 42, -34, 'ring!');
    await beat(820);
  }
  const ms = me.reach(way, 500, 84);
  await beat(ms * 0.6);
  part(phone, 'is-receiver').forEach((node) => { node.style.visibility = 'hidden'; });
  const receiver = stage.prop('receiver', RECEIVER, true);
  receiver.style.cssText = `left:${way > 0 ? 13 : -25}px;top:-50px;width:12px;height:30px;scale:${-way} 1`;
  me.wear('happy');
  me.lookTo(0, 0);
  cry(pick('Hello? Chiku speaking!', 'Yes, this is the AI!', 'Hello! 2 BHK or 3 BHK?'), -way);
  for (const note of ['hmm', 'yes', 'ok!']) {
    me.nod();
    throwSign(layer, me.at() + way * 34, -40, note);
    await beat(640);
  }
  return finish(stage, -way, 'Notes taken. Next call!', 'Follow-up on Monday!', 'That was a nice one!');
};

/** A command, letter by letter. */
const command: Antic = async (stage) => {
  const { me, layer, beat, cry } = stage;
  const way = await makeRoomFor(stage, 74);
  if (!way) return false;
  const box = stand(stage, 'command', '<b>#attendance</b><u></u>', [74, 36], way);
  const line = box.querySelector('u') as HTMLElement;
  me.lookTo(way, 0);
  cry(pick('No form. One command!', 'Watch my typing!'), -way);
  await beat(900);
  for (const text of ['/', '/i', '/in']) {
    me.type();
    line.textContent = text;
    await beat(420);
  }
  me.reach(way, 500);
  await beat(260);
  line.textContent = '✓ in the sheet';
  box.classList.add('is-sent');
  throwBits(layer, me.at() + way * 60, -34, Array(5).fill(''));
  await beat(300);
  return finish(stage, -way, 'Three letters. Done!', 'The bot wrote it down!');
};

const CAN = `<rect x="2" y="2" width="14" height="17" rx="2" fill="${STEEL}" stroke="${INK}" stroke-width="1.5"/><path d="M2 7h14M2 14h14" stroke="${INK}" stroke-width="1"/>`;
/** Two cans and a string: the oldest bridge call there is. */
const cans: Antic = async (stage) => {
  const { me, layer, beat, cry } = stage;
  // As long as there is room for.
  const long = Math.max(74, Math.min(112, stage.at.to - stage.at.from - 8));
  const way = await makeRoomFor(stage, long);
  if (!way) return false;
  const line = stand(stage, 'cans', svg(long, 40, `<g transform="translate(${way > 0 ? long - 18 : 0} 20)">${CAN}</g>`), [long, 40], way);
  const string = document.createElement('s');
  line.append(string);
  const own = inPaw(stage, 'can', svg(18, 21, CAN), [15, 17], way, 20);
  me.lookTo(way, 0);
  cry(pick('Hello? Can you hear me?', 'Chiku to can two!'), -way);
  await beat(700);
  for (const word of ['hello', 'hello?', 'hello!']) {
    own.animate([{ transform: 'none' }, { transform: 'scale(1.18)' }, { transform: 'none' }], 300);
    string.animate([{ transform: 'none' }, { transform: 'translateY(-3px)' }, { transform: 'translateY(3px)' }, { transform: 'translateY(-2px)' }, { transform: 'none' }], 460);
    await beat(420);
    throwSign(layer, me.at() + way * (long + 10), -26, word);
    await beat(330);
  }
  return finish(stage, -way, 'And nobody saw my number!', 'Connected! No number shown.');
};

const row = (y: number) => `<rect x="6" y="${y}" width="6" height="6" rx="1.5" stroke="${INK}" stroke-width="1.2"/><path d="M15.5 ${y + 3}H30" stroke="${STEEL}" stroke-width="2"/><path class="is-late" d="m7 ${y + 3} 2 2.2 4-5" stroke="${RED}" stroke-width="2.2"/>`;
const LIST = svg(36, 44, `<rect x="1.5" y="4" width="33" height="38.5" rx="3" fill="${PAPER}" stroke="${INK}" stroke-width="1.6"/><path d="M1.5 12h33V7a3 3 0 0 0-3-3h-27a3 3 0 0 0-3 3z" fill="${TEAL}"/><path d="M10 1.5v5M26 1.5v5" stroke="${INK}" stroke-width="2"/>${row(16)}${row(25)}${row(34)}`);
/** Three things to do. */
const tick: Antic = async (stage) => {
  const { me, layer, beat, cry } = stage;
  const way = await makeRoomFor(stage, 36);
  if (!way) return false;
  const list = stand(stage, 'list', LIST, [36, 44], way);
  me.lookTo(way, 0);
  cry(pick('What is on for today?', 'Three things to do!'), -way);
  await beat(1200);
  const jobs = ['hop', 'explain', 'nap'];
  for (const [i, mark] of part(list, 'is-late').entries()) {
    me.reach(way, 520, 96 - i * 6);
    await beat(180);
    dropIn(mark, 4);
    throwSign(layer, me.at() + way * 44, -46, jobs[i]);
    await beat(480);
  }
  return finish(stage, -way, 'All done for today!', 'List empty. Nap time?');
};

const PAGE = svg(38, 46, `<rect x="1.5" y="1.5" width="35" height="43" rx="2.5" fill="${PAPER}" stroke="${INK}" stroke-width="1.6"/><path class="is-late" d="M7 9h18" stroke="${RED}" stroke-width="3"/><path class="is-late" d="M7 17h24" stroke="${STEEL}" stroke-width="2"/><path class="is-late" d="M7 23h24" stroke="${STEEL}" stroke-width="2"/><path class="is-late" d="M7 29h15" stroke="${STEEL}" stroke-width="2"/><path class="is-late" d="M7 37h10" stroke="${VIOLET}" stroke-width="3"/>`);
const QUILL = svg(16, 34, `<path d="M4 32C5 18 7 8 14 1.5 16 12 12 20 6.5 24" fill="#e9e2fb" stroke="${VIOLET}" stroke-width="1.5"/><path d="M4 32 11 10" stroke="${VIOLET}" stroke-width="1.2"/>`);
/** The next article. */
const write: Antic = async (stage) => {
  const { me, beat, cry } = stage;
  const way = await makeRoomFor(stage, 38);
  if (!way) return false;
  const page = stand(stage, 'page', PAGE, [38, 46], way);
  const quill = inPaw(stage, 'quill', QUILL, [16, 34], way, 14);
  me.lookTo(way, 0.6);
  cry(pick('Once upon a time…', 'A good headline first!', 'The muse is here!'), -way);
  await beat(900);
  for (const line of part(page, 'is-late')) {
    line.classList.add('is-in');
    line.animate([{ clipPath: 'inset(-3px 100% -3px 0)' }, { clipPath: 'inset(-3px 0 -3px 0)' }], 420);
    quill.animate([{ transform: 'none' }, { transform: 'rotate(14deg)' }, { transform: 'rotate(-6deg)' }, { transform: 'rotate(12deg)' }, { transform: 'none' }], 420);
    await beat(470);
  }
  quill.remove();
  return finish(stage, -way, 'Published!', 'My best one yet!');
};

const STOPWATCH = svg(20, 24, `<path d="M10 1.5v4M7 1.5h6" stroke="${INK}" stroke-width="2"/><circle cx="10" cy="14" r="8" fill="${PAPER}" stroke="${TEAL}" stroke-width="2"/><path class="is-hand" d="M10 14V8.5" stroke="${RED}" stroke-width="1.8"/>`);
/** There and back, against the clock. */
const race: Antic = async (stage) => {
  const { me, at, beat, cry } = stage;
  const start = me.at();
  const far = at.to - start > start - at.from ? Math.min(at.to, start + 210) : Math.max(at.from, start - 210);
  if (at.perch.sits || Math.abs(far - start) < 80) return false;
  const way = Math.sign(far - start);
  const watch = inPaw(stage, 'watch', STOPWATCH, [20, 24], -way, 14);
  me.lookTo(way, 0);
  cry(pick('Ready, steady…', 'Time me!'), -way);
  await beat(1200);
  cry(null);
  part(watch, 'is-hand').forEach((hand) => hand.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(720deg)' }], 2200));
  await beat(me.walk(far, 26) + 40);
  await beat(me.walk(start, 26) + 120);
  me.wear('asleep');
  await beat(350);
  return finish(stage, way, 'New record! I think.', 'Eight hours of work, done!', 'Puff… Check me out!');
};

const BOX = (tone: string) => `<rect x="1" y="1" width="26" height="17" rx="1.5" fill="${tone}" stroke="${INK}" stroke-width="1.5"/><path d="M11 1h6v6h-6z" fill="${PAPER}"/>`;
const BOXES = svg(32, 58, [[2, 39, VIOLET], [3, 20.5, TEAL], [1, 2, RED]].map(([x, y, tone]) => `<g class="is-late"><g transform="translate(${x} ${y})">${BOX(tone as string)}</g></g>`).join(''));
/** One on top of the other. Do not breathe. */
const stack: Antic = async (stage) => {
  const { me, layer, beat, cry } = stage;
  const way = await makeRoomFor(stage, 34);
  if (!way) return false;
  const boxes = stand(stage, 'boxes', BOXES, [32, 58], way);
  me.lookTo(way, -0.4);
  cry(pick('New stock is in!', 'One, two…', 'Careful, fragile!'), -way);
  await beat(600);
  for (const [i, box] of part(boxes, 'is-late').entries()) {
    me.reach(way, 560, 70 - i * 18);
    dropIn(box, 46);
    await beat(300);
    throwSign(layer, me.at() + way * 42, -20 - i * 18, String(i + 1));
    await beat(360);
  }
  me.wear('wow');
  boxes.animate([{ transform: 'none' }, { transform: 'rotate(6deg)' }, { transform: 'rotate(-6deg)' }, { transform: 'rotate(4deg)' }, { transform: 'rotate(-2deg)' }, { transform: 'none' }], { duration: 1100, easing: 'ease-in-out' });
  await beat(1100);
  return finish(stage, -way, 'Three in stock. Counted!', 'It holds! It holds!');
};

const LENS = svg(26, 32, `<path d="m17 19 6 10" stroke="${INK}" stroke-width="3.6"/><circle cx="11" cy="11" r="9" fill="#dff1f5" fill-opacity="0.6" stroke="${INK}" stroke-width="2"/>`);
const PIN = svg(24, 34, `<g class="is-late"><path d="M12 32C5 21 2 17 2 11.5a10 10 0 0 1 20 0C22 17 19 21 12 32Z" fill="${RED}" stroke="${INK}" stroke-width="1.5"/><circle cx="12" cy="11.5" r="3.8" fill="${PAPER}"/></g>`);
/** Looking for a place to live. */
const search: Antic = async (stage) => {
  const { me, at, layer, beat, cry } = stage;
  if (at.perch.sits || at.to - at.from < 90) return false;
  const lens = inPaw(stage, 'lens', LENS, [26, 32], me.at() > (at.from + at.to) / 2 ? -1 : 1, 10);
  me.lookTo(0, 1.2);
  cry(pick('Where would I live?', 'Looking for a view…'));
  await beat(1200);
  cry(null);
  const to = me.at() > (at.from + at.to) / 2 ? Math.max(at.from, me.at() - 130) : Math.min(at.to, me.at() + 130);
  await beat(me.walk(to, 9) + 60);
  const way = await makeRoomFor(stage, 24);
  if (!way) return false;
  lens.remove();
  const pin = stand(stage, 'pin', PIN, [24, 34], way);
  part(pin, 'is-late').forEach((node) => dropIn(node, 60));
  await beat(280);
  throwBits(layer, me.at() + way * 36, 0);
  await beat(200);
  return finish(stage, -way, 'Here! I move in.', 'Found it. What a view!');
};

/** Every key has its note. */
const piano: Antic = async (stage) => {
  const { me, at, layer, beat, cry, shake } = stage;
  const keys = [...at.host.querySelectorAll<HTMLElement>('#skills .kb-key')].filter(isLeftAlone);
  if (at.perch.sits || !keys.length || at.to - at.from < 100) return false;
  cry(pick('Listen, I can play!', 'My favourite song!'));
  await beat(1100);
  cry(null);
  const from = Math.floor(Math.random() * Math.max(1, keys.length - 8));
  for (let i = 0; i < 7; i++) {
    const to = Math.min(at.to, Math.max(at.from, me.at() + (i % 4 < 2 ? 38 : -38)));
    const ms = me.hop(to, 14);
    await beat(ms * 0.8);
    const key = keys[(from + i * 2) % keys.length];
    if (!pace().level) shake(key, [slide(0), slide(0, 5), slide(0, -2), slide(0)], 300);
    throwSign(layer, me.at(), -52, i % 2 ? '♫' : '♪');
    await beat(ms * 0.2 + 30);
  }
  return finish(stage, 0, 'Thank you, thank you!', 'That was React in C major!');
};

const BOOK = svg(40, 26, `<path d="M20 5C15 1.5 8 1.5 2 3.5v19c6-2 13-2 18 1.5 5-3.5 12-3.5 18-1.5v-19c-6-2-13-2-18 1.5Z" fill="${RED}" stroke="${INK}" stroke-width="1.5"/><path d="M20 5v19" stroke="${INK}" stroke-width="1.5"/><path d="M6 8c3-.7 7-.6 10 .8M24 8.8c3-1.4 7-1.5 10-.8" stroke="${PAPER}" stroke-width="1.5"/>`);
/** One evening before the exam. */
const study: Antic = async (stage) => {
  const { me, layer, beat, cry } = stage;
  me.sit(true);
  await beat(340);
  const book = stage.prop('book', BOOK, true);
  book.style.cssText = 'left:-20px;top:-25px;width:40px;height:26px;transform-origin:50% 100%';
  book.animate([{ transform: 'scale(0.2)' }, { transform: 'scale(1.1)', offset: 0.7 }, { transform: 'none' }], 300);
  me.lookTo(0, 1.2);
  cry(pick('Exam tomorrow!', 'Just one more page…', 'Shh, studying!'));
  for (const sign of ['π', 'x²', '∑', '√x', 'O(n)']) {
    throwSign(layer, me.at() - 6, -44, sign);
    book.animate([{ transform: 'none' }, { transform: 'scaleX(0.9)' }, { transform: 'none' }], 300);
    if (sign === '∑') me.wear('yawn');
    if (sign === '√x') me.wear('calm');
    await beat(620);
  }
  return finish(stage, 0, 'I know this one!', 'Full marks for me!');
};

const CAMERA = svg(34, 26, `<path d="M11 6l2.5-4h7L23 6" fill="${INK}" stroke="${INK}" stroke-width="1.5"/><rect x="1.5" y="6" width="31" height="18.5" rx="3.5" fill="${INK}" stroke="${STEEL}" stroke-width="1"/><circle cx="17" cy="15" r="6.2" fill="${TEAL}" stroke="${PAPER}" stroke-width="1.6"/><circle cx="15" cy="13" r="1.6" fill="${PAPER}"/><circle cx="28" cy="10" r="1.5" fill="${RED}"/>`);
/** Of whoever is looking. */
const photo: Antic = async (stage) => {
  const { me, beat, cry } = stage;
  const camera = stage.prop('camera', CAMERA, true);
  camera.style.cssText = 'left:-17px;top:-26px;width:34px;height:26px;transform-origin:50% 60%';
  camera.animate([{ transform: 'scale(0.2)' }, { transform: 'scale(1.12)', offset: 0.7 }, { transform: 'none' }], 300);
  me.lookTo(0, 0);
  cry(pick('You there! Smile!', 'A photo of my visitor!', 'Say cheese!'));
  await beat(1500);
  camera.animate([{ transform: 'none' }, { transform: 'translateY(-19px) scale(1.06)' }], { duration: 260, fill: 'forwards', easing: 'ease-out' });
  await beat(700);
  const flash = stage.prop('flash', '', true);
  flash.animate([{ opacity: 0, transform: 'scale(0.3)' }, { opacity: 1, transform: 'scale(1)', offset: 0.25 }, { opacity: 0, transform: 'scale(1.25)' }], { duration: 420, fill: 'forwards' });
  await beat(420);
  camera.animate([{ transform: 'translateY(-19px) scale(1.06)' }, { transform: 'none' }], { duration: 240, fill: 'forwards' });
  return finish(stage, 0, 'Got you! Looking good.', 'One for my album!');
};

const planes = post(PLANE, ['Three messages to send!', 'Your OTP is… a secret!'], '✓✓', ['Delivered. All read!', 'Sent, sent and sent!']);
const letters = post(ENVELOPE, ['I am the postman today!', 'Any mail for Ayush?'], '@', ['Your turn. Write to him!', 'All posted!']);

export const TRADES: Record<string, Antic> = { doctor, clockIn, build, planes, answerPhone, command, cans, tick, write, race, stack, search, piano, study, letters, photo };

export const BY_PROJECT: Record<string, string> = {
  'emr-healthcare': 'doctor',
  hrms: 'clockIn',
  'crm-real-estate': 'build',
  'whatsapp-automation': 'planes',
  'ai-voice-calling': 'answerPhone',
  'slack-bot': 'command',
  'in-app-calling-bridge': 'cans',
  'calendar-todo-app': 'tick',
  'blog-website': 'write',
  'attendance-tracker-app': 'race',
  'erp-website': 'stack',
  'real-estate-app': 'search',
};
/** In a part of the page that is about several things, by what is written there. */
const BY_WORDS: [RegExp, string][] = [[/whatsapp/i, 'planes'], [/call|voice/i, 'answerPhone'], [/hrms|human resource|attendance/i, 'clockIn'], [/crm|real estate|leads/i, 'build'], [/emr|patient|clinic/i, 'doctor']];
const BY_PLACE: [string, string][] = [['.xt', 'tick'], ['#skills', 'piano'], ['#education', 'study'], ['#contact', 'letters'], ['.site-footer', 'photo'], ['.hero-ask, .hero__facts', 'photo']];

/** What there is to do on it, if anything. */
export const tradeAt = (el: HTMLElement, project: string | undefined): string | null => {
  if (project && BY_PROJECT[project]) return BY_PROJECT[project];
  const place = BY_PLACE.find(([selector]) => el.closest(selector));
  if (place) return place[1];
  if (!el.matches('.xf__item, .xr__work li')) return null;
  const words = el.textContent ?? '';
  return BY_WORDS.find(([test]) => test.test(words))?.[1] ?? null;
};
