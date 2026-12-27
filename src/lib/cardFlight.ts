import { useLayoutEffect, useRef, type RefObject } from 'react';
import { useMotionValue, usePresence } from 'framer-motion';

/**
 * How the project dialog comes and goes: the card is a pair of doors. The pen of
 * the page's connector (ui/ScrollConnector.tsx) draws a line down its middle,
 * the card opens along it, both halves swinging out towards the reader, and the
 * paper behind them grows to the size of the dialog. Closing is the same film
 * run backwards, a little quicker, into the card of the project shown last.
 * After "Foldable" (https://21st.dev/@ncdai/components/chanhdai-foldable) and
 * "Morphing Dialog" (https://21st.dev/@ibelick/components/morphing-dialog).
 *
 * All of it is one timeline of browser animations on transforms and opacity,
 * which the graphics chip plays by itself: it stays smooth while React and the
 * page are busy. The halves are still copies of the card, so the first frame
 * looks as if nothing had happened, and the film starts once that is painted.
 */

type Box = { x: number; y: number; w: number; h: number };
/** What is animated, how, and from when for how long (ms). */
type Step = [el: Element, frames: Keyframe[], delay: number, duration: number, easing?: string];

/** The length of the film, and how much faster it runs backwards. */
const END = 1040;
const BACK = 1.8;
/**
 * The copies come up over the card, so that what floats above the page (the
 * header, the chat's button) goes under them softly; the line is drawn; then the
 * doors open.
 */
const COVERED = 120;
const DRAWN = 200;
const GROW = 'cubic-bezier(0.6, 0, 0.15, 1)';
const SWING = 'cubic-bezier(0.45, 0, 0.3, 1)';

const NOT_A_PROPERTY = new Set(['offset', 'computedOffset', 'easing', 'composite']);

/**
 * The card as it stands at this moment. Nothing plays in the copy (.pm-door in
 * index.css): where the card's scene is in the middle of a movement, the copy is
 * given the values of the moment.
 */
const copyOf = (card: HTMLElement) => {
  const copy = card.cloneNode(true) as HTMLElement;
  const twins = copy.querySelectorAll<HTMLElement>('*');
  const place = new Map([...card.querySelectorAll('*')].map((el, i) => [el, i] as const));
  card.getAnimations({ subtree: true }).forEach(({ effect }) => {
    if (!(effect instanceof KeyframeEffect) || !effect.target || effect.pseudoElement) return;
    const twin = twins[place.get(effect.target) ?? -1];
    if (!twin) return;
    const now = getComputedStyle(effect.target);
    const names = new Set(effect.getKeyframes().flatMap((frame) => Object.keys(frame)));
    names.forEach((name) => {
      if (!NOT_A_PROPERTY.has(name)) Object.assign(twin.style, { [name]: now[name as keyof CSSStyleDeclaration] });
    });
  });
  copy.removeAttribute('id');
  twins.forEach((el) => el.removeAttribute('id'));
  return copy;
};

const box = (className: string, ...children: Element[]) => {
  const el = document.createElement('div');
  el.className = className;
  el.append(...children);
  return el;
};

/** One half of the card: .pm-door moves with the paper, .pm-leaf turns in it. */
const doorOf = (copy: HTMLElement, side: 'l' | 'r', w: number, h: number, width: number) => {
  copy.style.width = `${w}px`;
  copy.style.height = `${h}px`;
  if (side === 'r') copy.style.marginLeft = `${width - w}px`;
  const leaf = box('pm-leaf', box('pm-leaf__front', copy, box('pm-leaf__dark')), box('pm-leaf__back'));
  const door = box(`pm-door pm-door--${side}`, leaf);
  door.style.cssText = `width:${width}px;height:${h}px;perspective:${Math.max(1300, width * 3)}px`;
  return door;
};

/** A card, where it is, and its two halves with their widths. */
export type Berth = { card: HTMLElement; at: Box; doors: [el: HTMLElement, width: number][] };

/**
 * Takes the card's measure and its copies. To be called before the dialog is
 * rendered or removed: in the middle of that every look at the page has the
 * browser lay it out once more.
 */
export const berthOf = (card: HTMLElement | null | undefined): Berth | null => {
  if (!card) return null;
  // Its size as laid out: under the pointer it may be tilted.
  const seen = card.getBoundingClientRect();
  const w = card.offsetWidth;
  const h = card.offsetHeight;
  const half = Math.round(w / 2);
  const copy = copyOf(card);
  // Onto whole pixels of the screen, where the browser has drawn the card.
  const dot = window.devicePixelRatio || 1;
  const whole = (n: number) => Math.round(n * dot) / dot;
  return {
    card,
    at: { x: whole(seen.left + (seen.width - w) / 2), y: whole(seen.top + (seen.height - h) / 2), w, h },
    doors: [
      [doorOf(copy, 'l', w, h, half), half],
      [doorOf(copy.cloneNode(true) as HTMLElement, 'r', w, h, w - half), w - half],
    ],
  };
};

/**
 * @param berth the card to come out of, and by the time it closes the one to go back to
 * @param still reduced motion: a plain fade
 * @param onOpen called when it sets off, so the contents keep to the film
 */
export const useCardFlight = (berth: RefObject<Berth | null>, still: boolean, onOpen: () => void) => {
  const [isPresent, leave] = usePresence();
  const flyRef = useRef<HTMLDivElement>(null);
  const scrimRef = useRef<HTMLDivElement>(null);
  /** Where in the film it is (ms), so one closed on its way in turns round there. */
  const at = useRef(0);
  // Another function after every move to the next project.
  const leaveRef = useRef(leave);
  useLayoutEffect(() => {
    leaveRef.current = leave;
  });
  /** How far a drag has pulled the sheet down. */
  const pull = useMotionValue(0);

  useLayoutEffect(() => {
    const fly = flyRef.current;
    const scrim = scrimRef.current;
    const dialog = fly?.parentElement;
    if (!fly || !scrim || !dialog) return undefined;
    const part = (name: string) => fly.querySelector<HTMLElement>(`:scope > .pm-${name}`)!;
    const [shade, paper, sheet, seam] = [part('shade'), part('paper'), part('sheet'), part('seam')];

    if (still || !berth.current) {
      const frames = [{ opacity: 0 }, { opacity: 1 }];
      const timing = { duration: 220, easing: 'ease-out', fill: 'both', direction: isPresent ? 'normal' : 'reverse' } as const;
      shade.style.opacity = '1';
      if (isPresent) onOpen();
      const fades = [scrim.animate(frames, timing), fly.animate(frames, timing)];
      if (!isPresent) fades[1].onfinish = () => leaveRef.current?.();
      return () => { fades[1].onfinish = null; };
    }

    pull.stop();
    const { card, at: from, doors } = berth.current;
    const to: Box = { x: dialog.offsetLeft, y: dialog.offsetTop + pull.get(), w: dialog.offsetWidth, h: dialog.offsetHeight };
    // From here on in the dialog's own measure, and no more looks at the page:
    // each would have the browser lay out everything written so far.
    const x = from.x - to.x;
    const y = from.y - to.y;
    fly.append(...doors.map(([door]) => door));
    fly.dataset.flying = '';
    seam.style.cssText = `left:${x + doors[0][1]}px;top:${y}px;height:${from.h}px`;

    const [ink, nib] = seam.children;
    const steps: Step[] = [
      [scrim, [{ opacity: 0 }, { opacity: 1 }], 60, 420],
      // The pen.
      [ink, [{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], 0, DRAWN + 20, 'cubic-bezier(0.5, 0, 0.6, 1)'],
      [nib, [{ transform: 'translateY(0px)' }, { transform: `translateY(${from.h}px)` }], 0, DRAWN + 20, 'cubic-bezier(0.5, 0, 0.6, 1)'],
      [seam, [{ opacity: 0 }, { opacity: 1, offset: 60 / (DRAWN + 160) }, { opacity: 1, offset: (DRAWN + 40) / (DRAWN + 160) }, { opacity: 0 }], 0, DRAWN + 160],
      // The card itself is there until its copies cover it, and not behind them
      // once they move.
      [card, [{ opacity: 1 }, { opacity: 0 }], COVERED, 1],
      [paper, [{ opacity: 0 }, { opacity: 1 }], COVERED, 1],
      // The paper. Just within the card at first, whose corners are rounder.
      [paper, [{ transform: `translate(${x + 3}px, ${y + 3}px) scale(${(from.w - 6) / to.w}, ${(from.h - 6) / to.h})` }, { transform: 'none' }], DRAWN, 620, GROW],
      [paper.children[0], [{ opacity: 1 }, { opacity: 0 }], DRAWN + 120, 560],
      [shade, [{ opacity: 0 }, { opacity: 1 }], END - 260, 260],
      // The doors keep to its left and right edge.
      ...doors.flatMap(([door, w], i): Step[] => {
        const leaf = door.firstElementChild!;
        const start = `translate(${i ? x + from.w - w : x}px, ${y}px) scaleY(1)`;
        const end = `translate(${i ? to.w - w : 0}px, 0px) scaleY(${to.h / from.h})`;
        return [
          [door, [{ transform: start }, { transform: end }], DRAWN, 620, GROW],
          [leaf, [{ transform: 'rotateY(0deg)' }, { transform: `rotateY(${i ? 122 : -122}deg)` }], DRAWN, 760, SWING],
          [leaf.querySelector('.pm-leaf__dark')!, [{ opacity: 0 }, { opacity: 1 }], DRAWN, 480],
          // Not quite 0 at the end: on the way back the browser then has it drawn in time.
          [door, [{ opacity: 0 }, { opacity: 1, offset: COVERED / END }, { opacity: 1, offset: 1 - 270 / END }, { opacity: 0.01, offset: 1 - 70 / END }, { opacity: 0.01 }], 0, END],
        ];
      }),
    ];
    const film = steps.map(([el, frames, delay, duration, easing = 'linear']) => {
      const one = el.animate(frames, { delay, duration, endDelay: END - delay - duration, easing, fill: 'both' });
      one.pause();
      one.currentTime = at.current;
      return one;
    });
    const roll = (rate: number, done: () => void) => {
      film[0].onfinish = done;
      film.forEach((one) => {
        one.playbackRate = rate;
        one.play();
      });
    };

    // The page may be scrolled on while the dialog is on its way back.
    const scrolled = window.scrollY;
    const follow = () => { fly.style.translate = `0 ${scrolled - window.scrollY}px`; };

    let frame = 0;
    // Two frames: the first, with all the work of the contents or the copies, is
    // painted while nothing seems to have moved.
    const setOff = (start: () => void) => {
      if (at.current > 0 && at.current < END) start();
      else frame = requestAnimationFrame(() => { frame = requestAnimationFrame(start); });
    };
    const clear = () => {
      film[0].onfinish = null;
      film.forEach((one) => one.cancel());
      doors.forEach(([door]) => door.remove());
      delete fly.dataset.flying;
    };

    if (isPresent) {
      setOff(() => {
        onOpen();
        roll(1, () => {
          at.current = END;
          scrim.style.opacity = '1';
          shade.style.opacity = '1';
          clear();
        });
      });
    } else {
      window.addEventListener('scroll', follow, { passive: true });
      // Its contents, whatever they were at, gone as the doors come round.
      sheet.animate([{ opacity: 0 }], { duration: 270, easing: 'ease-in', fill: 'forwards' });
      const landed = () => {
        // The red runs out along the card's edge.
        card.querySelector('.spot-card__ring')?.animate([{ opacity: 1, backgroundColor: 'var(--fam-accent)', offset: 0 }], { duration: 700, easing: 'ease-out' });
        leaveRef.current?.();
      };
      if (at.current > 0) setOff(() => roll(-BACK, landed));
      else landed();
    }

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', follow);
      if (at.current < END || !isPresent) at.current = Number(film[0].currentTime ?? at.current);
      clear();
    };
  }, [isPresent, still, berth, onOpen, pull]);

  return { isPresent, flyRef, scrimRef, pull };
};
