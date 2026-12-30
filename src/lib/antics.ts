import { TALL, airOver, findDoors, findSide, findUnder, type Footing } from '@/lib/footing';
import { SHOT, type Moves } from '@/lib/chikuMoves';
import { pace } from '@/lib/pace';

// What Chiku is up to on the page when it does not explain (ChikuGuide.tsx): it
// dives into a button and looks out of another one, shoves a card, uses it as a
// trampoline, slips and hangs from its edge, writes code, paints the border, goes
// fishing for bugs.
//
// A card or a button is moved by `translate` and `scale` alone, for a moment and
// always back to where it was, so whatever else moves it goes on doing so, and
// nothing on the page has to be laid out again.

export interface Stage {
  me: Moves;
  at: Footing;
  layer: HTMLElement;
  /** Waits so long, and until the page rests. Ends the act when it is over for some other reason. */
  beat: (ms: number) => Promise<void>;
  /** `side`: rather there, if there is the room. */
  cry: (words: string | null, side?: number) => void;
  /** Moves something on the page, and Chiku along with it if it stands on it. */
  shake: (el: Element, frames: Keyframe[], ms: number, along?: boolean) => void;
  /** Something it holds, or draws: gone when the act is over. */
  prop: (kind: string, html?: string, held?: boolean) => HTMLElement;
  /** Puts it somewhere else, at once. */
  go: (to: Footing) => void;
}

/** Runs it, or says that this is no place for it. */
type Antic = (stage: Stage) => Promise<boolean>;

const slide = (x: number, y = 0) => ({ translate: `${x.toFixed(1)}px ${y.toFixed(1)}px` });
const pick = <T,>(...of: T[]) => of[Math.floor(Math.random() * of.length)];

/** A card, not a whole section and not a button. */
const isCard = ({ el, perch }: Pick<Footing, 'el' | 'perch'>) =>
  !perch.sits && !el.matches('section, footer, .tech-marquee') && el.offsetWidth >= 200 && el.offsetHeight >= 100 && el.offsetHeight < window.innerHeight * 1.8;
/** Nobody is about to press it. */
const isLeftAlone = (el: Element) => !el.matches(':hover, :focus-within');

/** What flies about: little squares, or signs. */
const throwBits = (layer: HTMLElement, x: number, y: number, signs: string[] = Array(8).fill('')) => {
  signs.forEach((sign, i) => {
    const bit = document.createElement('i');
    bit.className = 'guide__bit';
    bit.textContent = sign;
    layer.append(bit);
    const [dx, dy] = [(i - (signs.length - 1) / 2) * 11 + (Math.random() - 0.5) * 8, -22 - Math.random() * 26];
    const to = (part: number, fall: number, turn: number) => `translate(${x + dx * part}px, ${y + dy * part + fall}px) rotate(${turn}deg)`;
    bit.animate(
      [{ transform: to(0, 0, 0), opacity: 1, easing: 'ease-out' }, { transform: to(1, 0, 120), opacity: 1, offset: 0.5, easing: 'ease-in' }, { transform: to(1.4, 34, 260), opacity: 0 }],
      { duration: 620 + i * 25, fill: 'both' },
    ).onfinish = () => bit.remove();
  });
};
const throwSign = (layer: HTMLElement, x: number, y: number, sign: string) => {
  const bit = document.createElement('i');
  bit.className = 'guide__bit is-sign';
  bit.textContent = sign;
  layer.append(bit);
  const drift = (Math.random() - 0.5) * 44;
  bit.animate([{ transform: `translate(${x}px, ${y}px) scale(0.4)`, opacity: 0 }, { opacity: 1, offset: 0.2 }, { transform: `translate(${x + drift}px, ${y - 46}px) rotate(${drift / 2}deg)`, opacity: 0 }], { duration: 1100, easing: 'ease-out', fill: 'both' }).onfinish = () => bit.remove();
};

const SQUASH: Keyframe[] = [{ scale: '1 1' }, { scale: '1.08 0.78', offset: 0.2 }, { scale: '0.95 1.12', offset: 0.45 }, { scale: '1.03 0.95', offset: 0.7 }, { scale: '1 1' }];

/** From where it stands head first into a button, about in there, a look out of it or of another one, and back. */
const dive: Antic = async (stage) => {
  const { me, at: home, layer, beat, cry, shake, go } = stage;
  const doors = (await findDoors(home)).filter(({ el }) => isLeftAlone(el));
  if (!doors.length) return false;
  const [door, other = door] = doors;
  const spot = me.at();
  /** How far this place is from that one, seen from there. */
  const between = (from: Footing, x: number, to: Footing, y: number) => [from.left + x - to.left - y, from.top - to.top] as const;
  me.wear('wow');
  me.lookTo(Math.sign(door.left - home.left - spot), 1);
  cry(pick('What is in that button?', 'I think I fit in there!', 'Watch this!'));
  await beat(1300);
  let x = (door.from + door.to) / 2;
  const [dx, dy] = between(home, spot, door, x);
  go(door);
  const { ms, top } = me.dive(x, dx, dy, TALL + 30);
  await beat(top);
  // From up there it goes in behind the button's edge.
  layer.classList.add('is-behind');
  await beat(ms - top - 130);
  shake(door.el, SQUASH, 460);
  throwBits(layer, x, 0);
  await beat(250);
  // Its face behind the glass, from one end to the other.
  const [width, height] = [door.el.offsetWidth, door.el.offsetHeight];
  layer.style.setProperty('--w', `${width}px`);
  layer.style.setProperty('--h', `${height}px`);
  layer.style.setProperty('--r', getComputedStyle(door.el).borderTopLeftRadius);
  layer.classList.replace('is-behind', 'is-inside');
  const rattle = Array.from({ length: 13 }, (_, i) => slide(i === 12 ? 0 : i % 2 ? 2 : -2, i % 3 === 1 ? -1.5 : 0.5));
  for (const to of width < 80 ? [width / 2] : [door.from, door.to]) {
    const roams = me.roam(to, height / 2, 420 + Math.abs(to - me.at()) * 5);
    shake(door.el, rattle, roams, true);
    await beat(roams);
  }
  x = me.at();
  layer.classList.replace('is-inside', 'is-behind');
  me.still();
  me.lower(TALL + 30);
  if (other !== door) {
    await beat(380);
    go(other);
    x = (other.from + other.to) / 2;
    me.put(x);
    shake(other.el, rattle, 460);
    await beat(420);
  }
  // Its eyes over the edge.
  me.wear('calm');
  await beat(me.peek(TALL));
  me.lookTo(-1, 0);
  await beat(330);
  me.lookTo(1, 0);
  await beat(330);
  shake(other.el, SQUASH, 460);
  throwBits(layer, x, 0);
  me.wear('happy');
  const up = me.shoot(TALL);
  await beat(up);
  const [bx, by] = between(other, x, home, spot);
  me.still();
  go(home);
  layer.classList.remove('is-behind');
  await beat(me.leap(spot, bx, by - SHOT, 0, 6));
  me.wear('happy');
  cry(other === door ? pick('Boo!', 'Cosy in there!', 'Nobody home!') : pick('Shortcut!', 'Other door, ha!', 'It is a tunnel!'));
  me.bounce();
  await beat(1500);
  return true;
};

/** Against the side of a card with all it has. The card is stronger. */
const shove: Antic = async (stage) => {
  const { me, at, layer, beat, cry, shake } = stage;
  if (!isCard(at) || pace().level || !isLeftAlone(at.el)) return false;
  const side = await findSide(at);
  if (!side) return false;
  const { x, down, way } = side;
  const ledge = stage.prop('ledge');
  ledge.style.cssText = `left:${x - 21}px;top:${down}px;transform-origin:${way > 0 ? '100%' : '0'} 50%`;
  ledge.animate([{ transform: 'scaleX(0)' }, { transform: 'none' }], { duration: 260, easing: 'ease-out' });
  const home = way > 0 ? at.from : at.to;
  await beat(200);
  await beat(me.leap(x, me.at() - x, -down, down) + 120);
  me.wear('calm');
  me.lookTo(way, 0);
  cry(pick('Move over!', 'This has to go there!', 'A bit to the side!'));
  await beat(1000);
  cry(pick('Hnnngh!', 'Heave! Ho!', 'Nnngh!'));
  const PUSH_MS = 2300;
  const far = [0, 0, 5, 4, 10, 9, 18, 18];
  const when = [0, 0.1, 0.22, 0.34, 0.48, 0.58, 0.84, 1];
  const frames = far.map((d, i) => ({ ...slide(d * way), offset: when[i] }));
  shake(at.el, frames, PUSH_MS);
  me.push(way, far, when, PUSH_MS);
  await beat(PUSH_MS - 30);
  // Back it comes.
  shake(at.el, [slide(18 * way), { ...slide(-7 * way), offset: 0.35 }, { ...slide(3 * way), offset: 0.65 }, slide(0)], 480);
  throwBits(layer, x + 14 * way, down - 26, Array(5).fill(''));
  cry(null);
  me.wear('wow');
  const flight = me.leap(home, x - home, down);
  me.roll(flight, -way);
  ledge.animate([{ transform: 'none' }, { transform: 'scaleX(0)' }], { duration: 240, fill: 'forwards' });
  await beat(flight + 150);
  me.sit(true);
  cry(pick('Phew. Too heavy!', 'It won!', 'So much inside!'));
  await beat(1900);
  return true;
};

/** Higher and higher; the card gives way under it. */
const jumpOn: Antic = async ({ me, at, layer, beat, cry, shake }) => {
  const air = Math.min(64, airOver(at) + 6);
  if (!isCard(at) || pace().level || air < 24 || !isLeftAlone(at.el)) return false;
  me.wear('happy');
  for (const [high, deep] of [[0.4, 3], [0.7, 6], [1, 10]]) {
    const ms = me.spring(air * high, high === 1);
    if (high === 1) cry(pick('Wheee!', 'Boing!', 'Trampoline!'));
    await beat(ms);
    shake(at.el, [slide(0), { ...slide(0, deep), offset: 0.22 }, { ...slide(0, -deep * 0.45), offset: 0.5 }, { ...slide(0, deep * 0.2), offset: 0.75 }, slide(0)], 440, true);
    if (high === 1) throwBits(layer, me.at(), 0);
    await beat(130);
  }
  await beat(1100);
  return true;
};

/** One step too many. */
const hang: Antic = async ({ me, at, beat, cry }) => {
  const spot = at.perch.sits ? null : await findUnder(at, me.at());
  if (spot === null || Math.abs(spot - me.at()) > 260) return false;
  if (Math.abs(spot - me.at()) > 6) await beat(me.walk(spot, 15) + 60);
  await beat(me.slip());
  cry(pick('Whoa!', 'Help!', 'Do not look down!'));
  await beat(me.dangle());
  cry(null);
  await beat(me.pullUp());
  me.wear('happy');
  cry(pick('Phew!', 'I meant to do that.', 'Nobody saw that.'));
  await beat(1500);
  return true;
};

const LAPTOP = '<svg viewBox="0 0 34 22"><path class="is-lid" d="M6.2 1.5h21.6a2 2 0 0 1 2 1.8l1.2 13H3l1.2-13a2 2 0 0 1 2-1.8Z"/><path class="is-mark" d="M14.2 6.2 11.4 9l2.8 2.8M19.8 6.2 22.6 9l-2.8 2.8"/><rect class="is-base" x="0.5" y="16.3" width="33" height="3.6" rx="1.8"/></svg>';
/** It works, too. */
const code: Antic = async ({ me, layer, beat, cry, prop }) => {
  me.sit(true);
  await beat(340);
  prop('laptop', LAPTOP, true).animate([{ transform: 'scale(0.2)', opacity: 0 }, { transform: 'scale(1.12)', opacity: 1, offset: 0.7 }, { transform: 'none' }], 300);
  me.lookTo(0, 1.2);
  cry(pick('Busy. Fixing a bug.', 'One more line of code…', 'Works on my card!'));
  const signs = ['{ }', '</>', ';', '=>', '01', '( )'];
  for (let i = 0; i < 6; i++) {
    const ms = me.type();
    throwSign(layer, me.at() - 8, -34, signs[i]);
    await beat(ms);
  }
  me.wear('happy');
  me.lookTo(0, 0);
  cry(pick('Shipped!', 'Done. It runs!', 'Zero errors!'));
  me.nod();
  await beat(1600);
  return true;
};

const BRUSH = '<svg viewBox="0 0 14 30"><path class="is-stick" d="M7 1.5v15"/><path class="is-band" d="M3.6 16h6.8v4H3.6z"/><path class="is-hair" d="M3.2 20h7.6c0 4-1.4 6.6-3.8 9.2C4.6 26.6 3.2 24 3.2 20Z"/></svg>';
/** The border gets a new colour, for a while. */
const paint: Antic = async ({ me, at, beat, cry, prop }) => {
  const start = me.at();
  const to = at.to - start > start - at.from ? Math.min(at.to, start + 230) : Math.max(at.from, start - 230);
  if (at.perch.sits || Math.abs(to - start) < 90) return false;
  const way = Math.sign(to - start);
  const brush = prop('brush', BRUSH, true);
  brush.style.left = `${way * -21 - 7}px`;
  cry(pick('This border needs colour!', 'Fresh paint, careful!', 'A little more red…'));
  me.wear('happy');
  await beat(1200);
  cry(null);
  const line = prop('paint');
  line.style.cssText = `left:${Math.min(start, to) - (way > 0 ? 21 : -21)}px;width:${Math.abs(to - start)}px;transform-origin:${way > 0 ? 0 : '100%'} 50%`;
  const ms = me.walk(to, 13);
  line.animate([{ transform: 'scaleX(0)' }, { transform: 'none' }], ms);
  brush.animate(Array.from({ length: 13 }, (_, i) => ({ transform: `rotate(${i % 2 ? 13 : -13}deg)` })), ms);
  await beat(ms);
  brush.remove();
  me.lookTo(-way, 0.8);
  cry(pick('Beautiful!', 'Much better.', 'Do not touch, wet!'));
  await beat(1700);
  line.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, fill: 'forwards' });
  await beat(420);
  return true;
};

const ROD = '<svg viewBox="0 0 40 34"><path class="is-rod" d="M2 32C10 20 20 6 38 3"/></svg>';
const BUG = '<svg viewBox="0 0 18 18"><path class="is-legs" d="M5 7 1.5 5M5 10H1M5 12.5 2 15.5M13 7l3.5-2M13 10h4M13 12.5l3 3M7 3.6 5.5 1.2M11 3.6l1.5-2.4"/><ellipse class="is-shell" cx="9" cy="10.4" rx="4.7" ry="5.9"/><path class="is-seam" d="M9 6v10M5 7.4h8"/></svg>';
/** As in index.css (.guide__line). */
const LINE = 86;
/** Patience. What bites is a bug. */
const fish: Antic = async ({ me, at, layer, beat, cry, prop, shake }) => {
  const way = at.to - me.at() > me.at() - at.from ? 1 : -1;
  const room = (way > 0 ? at.to : at.from) - me.at();
  if (at.perch.sits || Math.abs(room) < 30 || at.el.offsetHeight < 90) return false;
  me.sit(true);
  await beat(340);
  const rod = prop('rod', ROD, true);
  rod.style.scale = `${way} 1`;
  const line = prop('line', `<s></s><i>${BUG}</i>`);
  line.style.left = `${me.at() + way * 46}px`;
  const [string, hook] = line.children;
  /** Let out, or wound in, to so many parts of its length. */
  const reel = (parts: number[], ms: number, options?: KeyframeAnimationOptions) => {
    string.animate(parts.map((part) => ({ transform: `scaleY(${part})` })), { duration: ms, ...options });
    hook.animate(parts.map((part) => ({ transform: `translateY(${((part - 1) * LINE).toFixed(1)}px)` })), { duration: ms, ...options });
  };
  me.lookTo(way, 1);
  reel([0.1, 1], 500, { easing: 'ease-out' });
  cry(pick('Shh. Fishing for bugs.', 'Any bugs in here?'), -way);
  await beat(1500);
  me.wear('asleep');
  reel([1, 0.94, 1], 700, { iterations: 2, easing: 'ease-in-out' });
  await beat(1400);
  cry('!', -way);
  me.wear('wow');
  rod.animate([{ transform: 'none' }, { transform: 'rotate(9deg) scaleY(0.86)' }, { transform: 'rotate(3deg)' }, { transform: 'rotate(10deg) scaleY(0.84)' }, { transform: 'none' }], 700);
  reel([1, 1.1, 0.96, 1.12, 1], 700);
  if (!pace().level && isLeftAlone(at.el)) shake(at.el, [slide(0), slide(0, -2), slide(0, 1), slide(0, -2), slide(0)], 700, true);
  await beat(700);
  line.classList.add('has-bug');
  reel([1, 0.3], 480, { easing: 'cubic-bezier(0.3, 0, 0.3, 1.3)', fill: 'forwards' });
  await beat(480);
  throwBits(layer, me.at() + way * 47, -30, Array(5).fill(''));
  me.wear('happy');
  me.nod();
  cry(pick('Got one! One bug less.', 'A bug! Fixed.'), -way);
  await beat(1900);
  return true;
};

/** In the order they come in; one that does not go here waits for its turn. */
export const ANTICS: Record<string, Antic> = { dive, shove, code, jumpOn, hang, fish, paint };
/** Where it needs to be for it. */
export const wantsCard = (name: string) => name === 'shove' || name === 'jumpOn';
export { isCard };
