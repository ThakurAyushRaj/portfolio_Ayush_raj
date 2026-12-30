import { HALF, type Footing } from '@/lib/footing';
import type { Moves } from '@/lib/chikuMoves';

// What all of Chiku's acts on the page work with (lib/antics.ts, lib/trades.ts).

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
export type Antic = (stage: Stage) => Promise<boolean>;

export const slide = (x: number, y = 0) => ({ translate: `${x.toFixed(1)}px ${y.toFixed(1)}px` });
export const pick = <T,>(...of: T[]) => of[Math.floor(Math.random() * of.length)];

/** A card, not a whole section and not a button. */
export const isCard = ({ el, perch }: Pick<Footing, 'el' | 'perch'>) =>
  !perch.sits && !el.matches('section, footer, .tech-marquee') && el.offsetWidth >= 200 && el.offsetHeight >= 100 && el.offsetHeight < window.innerHeight * 1.8;
/** Nobody is about to press it. */
export const isLeftAlone = (el: Element) => !el.matches(':hover, :focus-within');

/** What flies about: little squares, or signs. */
export const throwBits = (layer: HTMLElement, x: number, y: number, signs: string[] = Array(8).fill('')) => {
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
export const throwSign = (layer: HTMLElement, x: number, y: number, sign: string) => {
  const bit = document.createElement('i');
  bit.className = `guide__bit is-sign${/[♥♪♫]/.test(sign) ? ' is-big' : ''}`;
  bit.textContent = sign;
  layer.append(bit);
  const drift = (Math.random() - 0.5) * 44;
  bit.animate([{ transform: `translate(${x}px, ${y}px) scale(0.4)`, opacity: 0 }, { opacity: 1, offset: 0.2 }, { transform: `translate(${x + drift}px, ${y - 46}px) rotate(${drift / 2}deg)`, opacity: 0 }], { duration: 1100, easing: 'ease-out', fill: 'both' }).onfinish = () => bit.remove();
};

/** On which side of it something so wide can stand; it walks on a little for that. 0: on neither. */
export const makeRoomFor = async ({ me, at, beat }: Stage, wide: number) => {
  const [low, high] = [at.from - HALF, at.to + HALF];
  const need = HALF + 4 + wide;
  if (me.at() + need <= high) return 1;
  if (me.at() - need >= low) return -1;
  if (at.perch.sits || high - low < need + HALF) return 0;
  await beat(me.walk(Math.max(at.from, high - need), 15) + 60);
  return 1;
};

/** Puts something on the edge beside it. It grows out of the edge. */
export const stand = ({ me, prop }: Stage, kind: string, html: string, [width, height]: [number, number], way: number) => {
  const thing = prop(kind, html);
  const left = me.at() + way * (HALF + 4 + width / 2) - width / 2;
  thing.style.cssText = `left:${left}px;top:${-height}px;width:${width}px;height:${height}px;transform-origin:50% 100%`;
  thing.animate([{ transform: 'scale(0.3, 0)' }, { transform: 'scale(0.94, 1.14)', offset: 0.6 }, { transform: 'none' }], { duration: 340, easing: 'ease-out' });
  return thing;
};
