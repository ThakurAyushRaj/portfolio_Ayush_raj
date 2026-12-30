import { FACES, type Face } from '@/lib/chikuBody';

// How Chiku moves about on the page (components/ChikuGuide.tsx). Every movement
// ends: at rest nothing of it runs, so it costs a scroll nothing, and it goes
// along with whatever it stands on.
//
// What it does for fun is put together in lib/antics.ts.
//
// `stand` is the spot its feet are on and moves sideways, `jump` within it moves
// up and down, and the body in that one bends.

const x = (n: number) => `translateX(${n.toFixed(1)}px)`;
const y = (n: number) => `translateY(${n.toFixed(1)}px)`;
const turn = (n: number) => `rotate(${n}deg)`;
const RISE = 'cubic-bezier(0.2, 0.7, 0.5, 1)';
const FALL = 'cubic-bezier(0.5, 0, 0.8, 0.45)';

/** How deep it sits: its legs hang over the edge. */
const SEAT = 8;
/** Its middle is so far over its feet. */
const MIDDLE = 27;
/** Its paws, held up, are so far over its feet, and its face's middle. */
const PAWS = 41;
const EYES = 37;
/** It falls so much faster each second. */
export const GRAVITY = 2300;
/** So high it shoots up out of a button. */
export const SHOT = 48;

export const createMoves = (stand: HTMLElement, jump: HTMLElement, calm: boolean) => {
  const find = (name: string) => jump.querySelector(name) as HTMLElement;
  const [body, head, look, lamp, antenna] = ['.chiku', '.chiku__head', '.chiku__look', '.chiku__lamp', '.is-antenna'].map(find);
  const [legs, arms] = ['.is-leg', '.is-arm'].map((name) => [...body.querySelectorAll<HTMLElement>(name)]);
  let at = 0;
  let deep = 0;
  let seated = false;
  let aside = 0;

  const play = (node: HTMLElement, frames: Keyframe[], duration: number, options: KeyframeAnimationOptions = {}) =>
    calm ? undefined : node.animate(frames, { duration, easing: 'ease-in-out', ...options });
  let face: Face = 'calm';
  const show = (which: Face) => [...look.children].forEach((node, i) => node.toggleAttribute('data-on', FACES[i] === which));
  const wear = (next: Face) => show((face = next));
  const lookTo = (dx: number, dy: number) => { look.style.transform = `translate(${(dx * 2).toFixed(2)}px, ${(dy * 1.5).toFixed(2)}px)`; };
  /** `down`: on something below the edge. */
  const put = (to: number, down = 0) => {
    at = to;
    deep = down;
    stand.style.transform = down ? `${x(to)} ${y(down)}` : x(to);
  };
  const lower = (by: number) => { jump.style.transform = by ? y(by) : ''; };
  /** Its arms: straight up at 0, hanging down at 118. */
  const raise = (degrees: number, long = 0.86) => [-1, 1].map((side) => ({ transform: `${turn(degrees * side)} scale(${long})` }));
  const both = (nodes: HTMLElement[], frames: (side: 0 | 1) => Keyframe[], ms: number, options?: KeyframeAnimationOptions) =>
    nodes.forEach((node, i) => play(node, frames(i as 0 | 1), ms, options));
  /** Round a point so far over its feet. */
  const round = (over: number, degrees: number) => `${y(-over)} ${turn(degrees)} ${y(over)}`;
  const sit = (on: boolean) => {
    if (seated === on) return;
    seated = on;
    jump.style.transform = on ? y(SEAT) : '';
    play(jump, [{ transform: on ? 'none' : y(SEAT) }, { transform: on ? y(-9) : y(-6), offset: 0.45 }, { transform: on ? y(SEAT) : 'none' }], 320);
  };
  /** The body gives way, stretches, and gives way again as it lands. */
  const bend = (ms: number) => {
    play(body, [
      { transform: 'none' },
      { transform: 'scale(1.12, 0.84)', offset: 0.14 },
      { transform: 'scale(0.93, 1.09)', offset: 0.36 },
      { transform: 'scale(0.98, 1.03)', offset: 0.72 },
      { transform: 'scale(1.12, 0.85)', offset: 0.86 },
      { transform: 'none' },
    ], ms, { easing: 'linear' });
    arms.forEach((arm, i) => play(arm, [{}, { transform: `${turn(i ? 46 : -46)} scale(0.78)`, offset: 0.45 }, {}], ms));
    legs.forEach((leg, i) => play(leg, [{ transform: 'none' }, { transform: turn(i ? -24 : 24), offset: 0.4 }, { transform: 'none' }], ms));
    play(antenna, [{ transform: 'none' }, { transform: turn(-14 * aside), offset: 0.3 }, { transform: turn(16 * aside), offset: 0.8 }, { transform: turn(-6 * aside), offset: 0.92 }, { transform: 'none' }], ms * 1.25);
  };

  return {
    at: () => at,
    down: () => deep,
    put,
    lower,
    wear,
    lookTo,
    sit,
    blink() {
      if (face !== 'calm') return;
      show('asleep');
      window.setTimeout(() => show(face), 120);
    },
    /** One hop, to another spot of the edge. Returns how long it takes. */
    hop(to: number, high = 20) {
      const [from, ms] = [at, 430];
      aside = Math.sign(to - from);
      sit(false);
      put(to);
      if (calm) return 0;
      lookTo(aside, 0);
      const air = { duration: ms * 0.72, delay: ms * 0.14, fill: 'backwards' as const };
      play(stand, [{ transform: x(from) }, { transform: x(to) }], 0, { ...air, easing: 'linear' });
      play(jump, [{ transform: 'none', easing: RISE }, { transform: y(-high), easing: FALL }, { transform: 'none' }], 0, air);
      bend(ms);
      return ms;
    },
    /** A long jump along the edge, head over heels when there is the room for it. */
    vault(to: number, high: number) {
      const from = at;
      aside = Math.sign(to - from);
      sit(false);
      put(to);
      if (calm) return 0;
      const ms = 560 + Math.abs(to - from) * 0.7;
      const air = { duration: ms, delay: 110, fill: 'backwards' as const };
      lookTo(aside, -0.3);
      wear('happy');
      play(stand, [{ transform: x(from) }, { transform: x(to) }], 0, { ...air, easing: 'linear' });
      play(jump, [{ transform: 'none', easing: RISE }, { transform: y(-high), easing: FALL }, { transform: 'none' }], 0, air);
      // It turns round its middle, not round its feet.
      const roll = (degrees: number, wide = 1, tall = 1) => ({ transform: `${y(-MIDDLE)} ${turn(degrees * aside)} ${y(MIDDLE)} scale(${wide}, ${tall})` });
      if (high > 30) play(body, [roll(0), { ...roll(0, 1.14, 0.82), offset: 0.13 }, { ...roll(24), offset: 0.27 }, { ...roll(336), offset: 0.76 }, { ...roll(360), offset: 0.85 }, { ...roll(360, 1.14, 0.84), offset: 0.92 }, roll(360)], ms + 200, { easing: 'linear' });
      else bend(ms + 200);
      window.setTimeout(() => wear('calm'), ms + 420);
      return ms + 200;
    },
    /** From where it was, `dx` and `dy` away from its new spot, in one bow through the air. */
    leap(to: number, dx: number, dy: number, below = 0, lift = 34) {
      aside = -Math.sign(dx);
      sit(false);
      put(to, below);
      if (calm) return 0;
      lookTo(aside, dy > 0 ? -0.6 : 0.6);
      const far = Math.hypot(dx, dy);
      const top = Math.min(0, dy) - lift - far * 0.0026 * lift;
      const ms = 420 + far * 0.75;
      // As long up and down as the heights take, so that it flies like something thrown.
      const [up, down] = [Math.sqrt(dy - top), Math.sqrt(-top)];
      const air = { duration: ms, delay: 90, fill: 'backwards' as const };
      play(stand, [{ transform: `${x(to + dx)} ${y(below)}` }, { transform: `${x(to)} ${y(below)}` }], 0, { ...air, easing: 'linear' });
      play(jump, [{ transform: y(dy), easing: RISE }, { transform: y(top), offset: up / (up + down), easing: FALL }, { transform: 'none' }], 0, air);
      bend(ms + 170);
      wear('wow');
      if (far > 170) play(head, [{ transform: 'none' }, { transform: turn(8 * aside), offset: 0.5 }, { transform: 'none' }], ms);
      return ms + 170;
    },
    /** Up from behind the edge: first its eyes, then all of it. (It is cut off at the edge meanwhile: .is-behind.) */
    climb(to: number, tall: number) {
      sit(false);
      put(to);
      lookTo(0, 0);
      if (calm) {
        stand.animate([{ opacity: 0 }, { opacity: 1 }], 200);
        return 0;
      }
      play(jump, [{ transform: y(tall) }, { transform: y(tall * 0.55), offset: 0.26, easing: 'ease-out' }, { transform: y(tall * 0.55), offset: 0.58 }, { transform: y(-12), offset: 0.82 }, { transform: 'none' }], 1050);
      play(antenna, [{ transform: turn(12) }, { transform: turn(-10) }, { transform: turn(5) }, { transform: 'none' }], 1100);
      return 1050;
    },
    /** Down behind it again. */
    duck(tall: number) {
      sit(false);
      play(jump, [{ transform: 'none' }, { transform: y(-9), offset: 0.3 }, { transform: y(tall) }], 360, { fill: 'forwards' });
      return calm ? 0 : 360;
    },
    /** It raises a paw. */
    wave() {
      play(arms[1], [{}, { transform: 'rotate(26deg) scale(0.86)', offset: 0.18 }, { transform: 'rotate(60deg) scale(0.86)', offset: 0.36 }, { transform: 'rotate(24deg) scale(0.86)', offset: 0.54 }, { transform: 'rotate(58deg) scale(0.86)', offset: 0.72 }, { transform: 'rotate(28deg) scale(0.86)', offset: 0.86 }, {}], 1100);
      play(head, [{ transform: 'none' }, { transform: turn(-7), offset: 0.25 }, { transform: turn(-5), offset: 0.75 }, { transform: 'none' }], 1100);
    },
    /** For joy, on the spot. */
    bounce() {
      if (!seated) {
        play(jump, [{ transform: 'none', easing: RISE }, { transform: y(-15), easing: FALL }, { transform: 'none' }], 300, { iterations: 2 });
        bend(320);
      }
      arms.forEach((arm, i) => play(arm, [{}, { transform: `${turn(i ? 20 : -20)} scale(0.86)`, offset: 0.3 }, { transform: `${turn(i ? 30 : -30)} scale(0.86)`, offset: 0.7 }, {}], 620));
    },
    /** Its legs swing, or it looks to one side and the other. */
    idle() {
      if (seated) legs.forEach((leg, i) => play(leg, [{ transform: 'none' }, { transform: turn(16) }, { transform: turn(-12) }, { transform: 'none' }], 900, { delay: i * 160, iterations: 2 }));
      else play(head, [{ transform: 'none' }, { transform: turn(-6), offset: 0.2 }, { transform: turn(-6), offset: 0.4 }, { transform: turn(6), offset: 0.6 }, { transform: turn(6), offset: 0.8 }, { transform: 'none' }], 1700);
    },
    /** Everything it was in the middle of is over. */
    still() {
      [stand, jump, body, head, antenna, ...arms, ...legs].forEach((node) => node.getAnimations().forEach((run) => run.cancel()));
      lower(seated ? SEAT : 0);
    },
    /** Steps, not hops. */
    walk(to: number, perStep = 9) {
      const from = at;
      const steps = Math.max(2, Math.round(Math.abs(to - from) / perStep));
      const ms = steps * 150;
      aside = Math.sign(to - from);
      sit(false);
      put(to);
      if (calm) return 0;
      lookTo(aside, 0);
      const each = (even: string, odd: string) => Array.from({ length: steps * 2 + 1 }, (_, i) => ({ transform: i % 2 === 0 ? 'none' : (i >> 1) % 2 ? odd : even }));
      play(stand, [{ transform: x(from) }, { transform: x(to) }], ms, { easing: 'linear' });
      play(jump, each(y(-3.5), y(-3.5)), ms);
      play(body, each(turn(5), turn(-5)), ms);
      both(legs, (i) => each(i ? turn(-26) : turn(10), i ? turn(10) : turn(-26)), ms);
      return ms;
    },
    /** From where it was in a bow, and head first down behind the edge. Returns how long that takes, and when it is at the top. */
    dive(to: number, dx: number, dy: number, deepDown: number) {
      const top = Math.min(0, dy) - 46;
      const [up, down] = [Math.sqrt(dy - top), Math.sqrt(deepDown - top)];
      const ms = 520 + Math.hypot(dx, dy) * 0.7;
      const turnAt = up / (up + down);
      aside = -Math.sign(dx) || 1;
      sit(false);
      put(to);
      play(stand, [{ transform: x(to + dx) }, { transform: x(to), offset: Math.min(0.92, turnAt + 0.3) }, { transform: x(to) }], ms, { easing: 'linear' });
      play(jump, [{ transform: y(dy), easing: RISE }, { transform: y(top), offset: turnAt, easing: FALL }, { transform: y(deepDown) }], ms, { fill: 'forwards', easing: 'linear' });
      play(body, [{ transform: round(MIDDLE, 0) }, { transform: round(MIDDLE, 180 * aside), offset: Math.min(0.85, turnAt + 0.2) }, { transform: round(MIDDLE, 180 * aside) }], ms, { fill: 'forwards', easing: 'linear' });
      both(arms, (i) => [{}, { ...raise(4, 1)[i], offset: 0.4 }, raise(4, 1)[i]], ms, { fill: 'forwards' });
      return { ms, top: ms * turnAt };
    },
    /** Its eyes come up over the edge, and stay there. */
    peek(tall: number) {
      play(jump, [{ transform: y(tall) }, { transform: y(tall * 0.5) }], 260, { fill: 'forwards', easing: 'ease-out' });
      return 420;
    },
    /** Out like a cork. */
    shoot(tall: number) {
      lookTo(0, -1);
      play(jump, [{ transform: y(tall * 0.5) }, { transform: y(tall * 0.62), offset: 0.3, easing: RISE }, { transform: y(-SHOT) }], 380, { fill: 'forwards' });
      both(arms, (i) => [{}, raise(10, 1)[i]], 380, { fill: 'forwards' });
      return 370;
    },
    /** Within something `middle * 2` high: its face goes to `to`, to and fro if that is where it is. */
    roam(to: number, middle: number, ms: number) {
      const from = at;
      this.still();
      put(to);
      const low = EYES + middle;
      lower(low);
      wear('happy');
      const way = Math.sign(to - from);
      play(stand, Math.abs(to - from) < 14 ? [x(from), x(to - 7), x(to + 7), x(to)].map((transform) => ({ transform })) : [{ transform: x(from) }, { transform: x(to), offset: 0.85 }, { transform: x(to) }], ms);
      play(jump, Array.from({ length: 9 }, (_, i) => ({ transform: y(low + (i % 2 ? -4 : 2)) })), ms);
      play(head, [{ transform: 'none' }, { transform: turn(10 * way), offset: 0.25 }, { transform: turn(-8), offset: 0.5 }, { transform: turn(9), offset: 0.75 }, { transform: 'none' }], ms);
      return ms;
    },
    /** Leans on what is beside it, and goes along as far as that moves. */
    push(way: number, far: number[], when: number[], ms: number) {
      wear('asleep');
      play(stand, far.map((d, i) => ({ transform: `${x(at + d * way)} ${y(deep)}`, offset: when[i] })), ms);
      const lean = [0, -9, 17, 6, 20, 8, 25, 25];
      play(body, lean.map((degrees, i) => ({ transform: turn(degrees * way), offset: when[i] })), ms);
      // Both paws forward: the one there straight, the other across its belly.
      const forward = (i: number) => ({ transform: `${turn(way * ((i === 1) === way > 0 ? 66 : 104))} scale(1)` });
      both(arms, (i) => [{}, { ...forward(i), offset: 0.14 }, { ...forward(i), offset: 0.96 }, {}], ms);
      both(legs, (i) => Array.from({ length: 19 }, (_, n) => ({ transform: turn(n === 0 || n === 18 ? 0 : ((n + i) % 2 ? 30 : -14) * -way) })), ms);
      play(head, Array.from({ length: 15 }, (_, i) => ({ transform: i % 14 ? `translateX(${i % 2 ? 0.7 : -0.7}px) ${turn(4 * way)}` : 'none' })), ms);
    },
    /** Head over heels while it flies. */
    roll(ms: number, way: number) {
      play(body, [{ transform: round(MIDDLE, 0) }, { transform: round(MIDDLE, 0), offset: 0.15 }, { transform: round(MIDDLE, 360 * way), offset: 0.85 }, { transform: round(MIDDLE, 360 * way) }], ms, { easing: 'linear' });
    },
    /** Straight up and down again. */
    spring(high: number, over: boolean) {
      sit(false);
      const ms = 330 + high * 5;
      play(jump, [{ transform: 'none', easing: RISE }, { transform: y(-high), easing: FALL }, { transform: 'none' }], ms);
      if (over) this.roll(ms, Math.random() < 0.5 ? 1 : -1);
      else play(body, [{ transform: 'scale(1.16, 0.8)' }, { transform: 'scale(0.92, 1.1)', offset: 0.3 }, { transform: 'none', offset: 0.75 }, { transform: 'scale(1.12, 0.86)' }], ms);
      both(arms, (i) => [{}, { ...raise(12)[i], offset: 0.5 }, {}], ms);
      both(legs, (i) => [{ transform: 'none' }, { transform: turn(i ? -30 : 30), offset: 0.5 }, { transform: 'none' }], ms);
      return ms;
    },
    /** Off the edge; its paws just catch it. */
    slip() {
      sit(false);
      wear('wow');
      const ms = 620;
      play(body, [{ transform: 'none' }, { transform: turn(-13), offset: 0.2 }, { transform: turn(12), offset: 0.4 }, { transform: turn(-9), offset: 0.55 }, { transform: 'none' }], ms);
      play(jump, [{ transform: 'none' }, { transform: 'none', offset: 0.5 }, { transform: y(PAWS + 7), offset: 0.85 }, { transform: y(PAWS) }], ms, { fill: 'forwards' });
      both(arms, (i) => [{}, { ...raise(70)[i], offset: 0.25 }, { ...raise(30)[i], offset: 0.5 }, { ...raise(0, 1)[i], offset: 0.8 }, raise(0, 1)[i]], ms, { fill: 'forwards' });
      return ms;
    },
    dangle() {
      const ms = 2100;
      // It swings round its paws, which are at the edge.
      play(body, [0, 15, -14, 12, -9, 5, 0].map((degrees) => ({ transform: round(PAWS, degrees) })), ms);
      both(legs, (i) => Array.from({ length: 15 }, (_, n) => ({ transform: turn(n % 14 ? ((n + i) % 2 ? 32 : -22) : 0) })), ms);
      return ms;
    },
    pullUp() {
      const ms = 760;
      lower(0);
      wear('asleep');
      play(jump, [{ transform: y(PAWS) }, { transform: y(PAWS * 0.55), offset: 0.3 }, { transform: y(PAWS * 0.62), offset: 0.42 }, { transform: y(-9), offset: 0.82 }, { transform: 'none' }], ms, { fill: 'forwards' });
      both(arms, (i) => [raise(0, 1)[i], { ...raise(48, 0.8)[i], offset: 0.6 }, {}], ms, { fill: 'forwards' });
      window.setTimeout(() => this.still(), ms + 30);
      return ms + 60;
    },
    /** One paw goes out to that side, and taps. */
    reach(way: number, ms = 700, high = 74) {
      const arm = way < 0 ? 0 : 1;
      play(arms[arm], [{}, { ...raise(high, 1)[arm], offset: 0.25 }, { ...raise(high + 12, 0.9)[arm], offset: 0.45 }, { ...raise(high, 1)[arm], offset: 0.65 }, {}], ms);
      play(body, [{ transform: 'none' }, { transform: turn(6 * way), offset: 0.3 }, { transform: turn(5 * way), offset: 0.7 }, { transform: 'none' }], ms);
      return ms;
    },
    /** Both paws up. */
    cheer() {
      both(arms, (i) => [{}, { ...raise(14)[i], offset: 0.3 }, { ...raise(30)[i], offset: 0.5 }, { ...raise(12)[i], offset: 0.7 }, {}], 900);
      return 900;
    },
    /** Picked up by its head: it kicks until it is let go. */
    hold() {
      this.still();
      sit(false);
      this.still();
      wear('wow');
      both(arms, (i) => [raise(38, 0.9)[i], raise(64, 0.9)[i], raise(38, 0.9)[i]], 420, { iterations: Infinity });
      both(legs, (i) => [{ transform: turn(i ? 24 : -30) }, { transform: turn(i ? -30 : 24) }, { transform: turn(i ? 24 : -30) }], 360, { iterations: Infinity });
    },
    swing(degrees: number) { body.style.transform = degrees ? turn(degrees) : ''; },
    /** Thrown: from `dx`, `dy` away in one bow down on to its new spot. `force`: how hard, in pixels a second. */
    fly(to: number, dx: number, dy: number, force: number, seconds: number) {
      this.still();
      this.swing(0);
      put(to);
      const ms = seconds * 1000;
      const STEPS = 24;
      const path = Array.from({ length: STEPS + 1 }, (_, i) => {
        const part = i / STEPS;
        const left = 1 - part;
        return [to + dx * left, dy * left - (GRAVITY * seconds * seconds * part * left) / 2];
      });
      play(stand, path.map(([px]) => ({ transform: x(px) })), ms, { easing: 'linear' });
      play(jump, path.map(([, py]) => ({ transform: y(py) })), ms, { easing: 'linear' });
      const turns = Math.round(Math.min(2, force / 700)) * 360 * (dx > 0 ? -1 : 1);
      if (turns) play(body, [{ transform: round(MIDDLE, 0) }, { transform: round(MIDDLE, turns), offset: 0.88 }, { transform: round(MIDDLE, turns) }], ms, { easing: 'ease-out' });
      both(arms, (i) => [raise(20)[i], { ...raise(40)[i], offset: 0.5 }, raise(16)[i]], ms);
      window.setTimeout(() => play(body, [{ transform: 'scale(1.26, 0.66)' }, { transform: 'scale(0.92, 1.12)', offset: 0.45 }, { transform: 'none' }], 380), ms);
      return ms;
    },
    /** A few keys, with both paws. */
    type() {
      const ms = 520;
      both(arms, (i) => Array.from({ length: 7 }, (_, n) => raise((n + i) % 2 ? 128 : 112, 0.62)[i]), ms);
      play(head, [{ transform: 'none' }, { transform: `translateY(1px) ${turn(2)}` }, { transform: 'none' }, { transform: `translateY(1px) ${turn(-2)}` }, { transform: 'none' }], ms);
      return ms;
    },
    /** On wheels to another spot, so high over the edge. */
    ride(to: number, high: number) {
      const from = at;
      const way = Math.sign(to - from);
      const ms = 500 + Math.abs(to - from) * 4.2;
      put(to);
      lookTo(way, 0);
      play(stand, [{ transform: x(from) }, { transform: x(to) }], ms, { easing: 'cubic-bezier(0.45, 0, 0.3, 1)' });
      play(body, [0, -10, 9, 14, 10, -13, 0].map((degrees) => ({ transform: turn(degrees * way) })), ms);
      play(jump, [{ transform: y(-high) }, { transform: y(-high) }, { transform: y(-high - 13), offset: 0.5 }, { transform: y(-high), offset: 0.62 }, { transform: y(-high) }], ms);
      both(arms, (i) => [{}, { ...raise(62)[i], offset: 0.15 }, { ...raise(84)[i], offset: 0.5 }, { ...raise(58)[i], offset: 0.8 }, {}], ms);
      return ms;
    },
    /** Slowly up, swinging, and stays there. */
    float(high: number, ms: number) {
      play(jump, [{ transform: 'none' }, { transform: y(-high * 0.45), offset: 0.35 }, { transform: y(-high * 0.4), offset: 0.5 }, { transform: y(-high) }], ms, { fill: 'forwards' });
      play(body, [0, 7, -8, 7, -5, 0].map((degrees) => ({ transform: round(PAWS + 14, degrees) })), ms);
      both(legs, (i) => Array.from({ length: 11 }, (_, n) => ({ transform: turn(n % 10 ? ((n + i) % 2 ? 22 : -16) : 0) })), ms);
      play(arms[1], [{}, { ...raise(8, 1)[1], offset: 0.1 }, raise(8, 1)[1]], ms, { fill: 'forwards' });
      return ms;
    },
    /** All at once down again. */
    drop(high: number) {
      this.still();
      const ms = 190 + high * 4;
      play(jump, [{ transform: y(-high) }, { transform: y(-high), offset: 0.3, easing: FALL }, { transform: 'none' }], ms);
      both(arms, (i) => [raise(8, 1)[i], raise(8, 1)[i], {}], ms);
      window.setTimeout(() => play(body, [{ transform: 'scale(1.26, 0.66)' }, { transform: 'scale(0.92, 1.12)', offset: 0.45 }, { transform: 'none' }], 380), ms);
      return ms + 300;
    },
    /** To the music: one step to the left, one to the right. */
    dance(beats: number) {
      const ms = beats * 300;
      const each = (even: string, odd: string) => Array.from({ length: beats + 1 }, (_, i) => ({ transform: i === 0 || i === beats ? 'none' : i % 2 ? odd : even }));
      play(stand, each(x(at + 7), x(at - 7)).map((frame, i) => (i === 0 || i === beats ? { transform: x(at) } : frame)), ms);
      play(jump, Array.from({ length: beats * 2 + 1 }, (_, i) => ({ transform: i % 2 ? y(-7) : 'none' })), ms);
      play(body, each(turn(11), turn(-11)), ms);
      play(head, each(turn(-9), turn(9)), ms);
      both(arms, (i) => Array.from({ length: beats + 1 }, (_, n) => (n === 0 || n === beats ? {} : raise((n + i) % 2 ? 12 : 82)[i])), ms);
      return ms;
    },
    /** Both paws in turn, as fast as it can. */
    juggle(ms: number) {
      both(arms, (i) => Array.from({ length: Math.round(ms / 190) + 1 }, (_, n, last = Math.round(ms / 190)) => (n === 0 || n === last ? {} : raise((n + i) % 2 ? 52 : 74, 0.94)[i])), ms);
      play(head, [{ transform: 'none' }, { transform: turn(5) }, { transform: turn(-5) }, { transform: turn(5) }, { transform: 'none' }], ms);
      return ms;
    },
    /** It comes, it comes… and there it is. */
    sneeze() {
      const ms = 1500;
      play(body, [{ transform: 'none' }, { transform: turn(-6), offset: 0.2 }, { transform: turn(-4), offset: 0.3 }, { transform: turn(-13), offset: 0.55 }, { transform: turn(-15), offset: 0.7 }, { transform: turn(26), offset: 0.78 }, { transform: turn(18), offset: 0.86 }, { transform: 'none' }], ms);
      play(head, [{ transform: 'none' }, { transform: turn(-8), offset: 0.2 }, { transform: turn(-5), offset: 0.3 }, { transform: turn(-15), offset: 0.7 }, { transform: turn(20), offset: 0.78 }, { transform: 'none' }], ms);
      both(arms, (i) => [{}, { ...raise(92, 0.7)[i], offset: 0.6 }, { ...raise(48)[i], offset: 0.8 }, {}], ms);
      return ms * 0.76;
    },
    /** Its antenna is lit while it thinks. */
    think(on: boolean) { lamp.toggleAttribute('data-on', on); },
    nod() { play(head, [{ transform: 'none' }, { transform: 'translateY(1.5px) rotate(3deg)' }, { transform: 'translateY(-0.5px) rotate(-2deg)' }, { transform: 'none' }], 520); },
  };
};
export type Moves = ReturnType<typeof createMoves>;
