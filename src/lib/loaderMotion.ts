import { animateMini as animate, spring, stagger } from 'framer-motion';
import { damp } from '@/lib/ease';

/**
 * What is alive on the loading screen (SplashScreen), beside what shows how far
 * the page is: the letters that rise as the nib passes under them, the drops
 * of ink that it loses, the bear that hops along the ruler and then into its
 * button, the diamonds, the depth that opens under the pointer, and the flash
 * and all that it sets going when the shutter clicks.
 *
 * All of it is framer-motion's small `animate`, and only ever on translate,
 * rotate, scale, transform and opacity. It hands a whole movement to the
 * compositor at once, springs too, so it goes on while the page is being built
 * behind the loading screen and nothing else gets a turn. The large `animate`
 * and the motion components start a frame later and may run on that busy thread.
 * Only the depth follows the pointer there, for a reason (startDepth).
 */

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

// ---- The letters ----

/** How high a letter goes when the nib is under it, in em, and how far it leans on the way. */
const LIFT = 0.13;
const LEAN = 7;

export interface Letter { el: SVGElement; word: number; at: (inked: number) => Keyframe }

/** Every letter, twice: in outline and in ink. Where the nib is tells how each one stands. */
export const lettersOn = (boot: HTMLElement): Letter[] =>
  [...boot.querySelectorAll<HTMLElement>('.boot__word')].flatMap((word, n) => {
    const widths = [...word.querySelectorAll<SVGElement>('.boot__rise svg')].map((el) => parseFloat(el.style.width));
    const whole = widths.reduce((sum, width) => sum + width, 0);
    return ['.boot__rise svg', '.boot__ink svg'].flatMap((part) => {
      let left = 0;
      return [...word.querySelectorAll<SVGElement>(part)].map((el, i) => {
        const middle = (left + widths[i] / 2) / whole;
        const reach = 0.5 / whole;
        left += widths[i];
        return {
          el,
          word: n,
          at: (inked) => {
            const off = (inked - middle) / reach;
            // Flat at both ends of the word, where the nib only comes or goes.
            const up = Math.exp(-1.6 * off * off) * clamp01(inked * 9) * clamp01((1 - inked) * 9);
            return { translate: `0em ${(-LIFT * up).toFixed(4)}em`, rotate: `${(LEAN * off * up).toFixed(2)}deg` };
          },
        };
      });
    });
  });

/** Drops of ink come off the nib, on both words: the one that is not written on has its nib hidden. */
export const drip = (boot: HTMLElement) => boot.querySelectorAll('.boot__front').forEach((front) => {
  const drops = front.appendChild(document.createElement('span'));
  drops.className = 'boot__drops';
  drops.append(...Array.from({ length: 5 }, () => document.createElement('i')));
  [...drops.children].forEach((drop, i) => {
    // To the left, where it has been, and a few ahead of it.
    const side = [-1, 0.4, -0.55, -1.2, 0.25][i];
    const size = [1, 0.7, 0.85, 0.6, 0.9][i];
    animate(drop, {
      transform: [
        `translate(0em, 0em) scale(${size})`,
        `translate(${side * 0.1}em, ${-0.05 - size * 0.03}em) scale(${size})`,
        `translate(${side * 0.19}em, 0.3em) scale(${size * 0.4})`,
      ],
      opacity: [0, 1, 0],
    }, { duration: 0.95, times: [0, 0.3, 1], ease: ['easeOut', 'easeIn'], delay: i * 0.19, repeat: Infinity });
  });
});

/** The whole name jumps, outwards from the lens. */
const cheer = (letters: Letter[]) => {
  const turns = letters.map(({ el, word }) => {
    const row = [...(el.parentElement?.children ?? [])];
    return word ? row.indexOf(el) : row.length - 1 - row.indexOf(el);
  });
  animate(letters.map(({ el }) => el), { translate: ['0em 0em', '0em -0.15em', '0em 0.02em', '0em 0em'] }, {
    duration: 0.52,
    times: [0, 0.4, 0.78, 1],
    ease: ['easeOut', 'easeIn', 'easeOut'],
    delay: (i: number) => turns[i] * 0.035,
  });
};

/** Sparks and diamonds fly out of the lens. */
const burst = (boot: HTMLElement) => {
  const ring = document.createElement('span');
  ring.className = 'boot__burst';
  ring.append(...Array.from({ length: 24 }, (_, i) => {
    const spark = document.createElement('i');
    spark.style.rotate = `${i * 15}deg`;
    return spark;
  }));
  boot.querySelector('.boot__lens')?.append(ring);
  animate([...ring.children], {
    transform: ['translateY(-1em) scale(0.2, 0.2)', 'translateY(-1.5em) scale(1, 1)', 'translateY(-1.95em) scale(0.6, 0.1)'],
    opacity: [0, 1, 0],
  }, { duration: 0.75, times: [0, 0.35, 1], ease: ['easeOut', 'easeOut'], delay: stagger(0.004, { from: 'center' }) });
};

/** The flash goes off round him: his photo lies over it and keeps its colours. */
const flash = (boot: HTMLElement, x: number, y: number) => {
  const light = boot.appendChild(document.createElement('span'));
  light.className = 'boot__flash';
  light.style.setProperty('--at', `${x}px ${y}px`);
  animate(light, { opacity: [0, 1, 0] }, { duration: 0.42, times: [0, 0.16, 1], ease: ['easeOut', 'easeOut'] }).then(() => light.remove());
};

/** It pushes the tiles away from the lens, the nearest first and furthest, and they swing back. */
const shove = (boot: HTMLElement, x: number, y: number) => boot.querySelectorAll('.boot__tile .mk').forEach((tile) => {
  const box = tile.getBoundingClientRect();
  const [dx, dy] = [box.left + box.width / 2 - x, box.top + box.height / 2 - y];
  const far = Math.hypot(dx, dy) || 1;
  const push = Math.min(window.innerWidth * 0.03, Math.max(14, 46 - far * 0.05));
  const to = (part: number) => `${((dx / far) * push * part).toFixed(1)}px ${((dy / far) * push * part).toFixed(1)}px`;
  animate(tile, { translate: ['0px 0px', to(1), to(-0.22), '0px 0px'], rotate: ['0deg', `${dx > 0 ? 16 : -16}deg`, `${dx > 0 ? -5 : 5}deg`, '0deg'] }, {
    duration: 0.52,
    times: [0, 0.26, 0.68, 1],
    ease: ['easeOut', 'easeInOut', 'easeOut'],
    delay: far * 0.00008,
  });
});

/** Everything is in: the shutter clicks. */
export const click = (boot: HTMLElement, letters: Letter[]) => {
  const lens = boot.querySelector('.boot__iris')?.getBoundingClientRect();
  if (lens) {
    const [x, y] = [lens.left + lens.width / 2, lens.top + lens.height / 2];
    shove(boot, x, y);
    flash(boot, x, y);
  }
  // The name is written.
  boot.querySelectorAll('.boot__drops').forEach((drops) => drops.remove());
  cheer(letters);
  burst(boot);
  // The ring on the barrel gives a little, as at the end of its turn.
  const barrel = boot.querySelector('.boot__barrel');
  if (barrel) animate(barrel, { transform: ['rotate(0deg) scale(1)', 'rotate(-7deg) scale(1.045)', 'rotate(0deg) scale(1)'] }, { duration: 0.42, times: [0, 0.3, 1], ease: ['easeOut', 'easeInOut'] });
};

// ---- The ruler ----

/** Something has come in: its diamond turns on its corner, and a ring runs out from it. */
export const strike = (mark: Element | null) => {
  if (!mark) return;
  const [stone, ring] = mark.children;
  animate(stone, { transform: ['rotate(0deg) scale(1)', 'rotate(45deg) scale(1.3)'] }, { type: spring, stiffness: 420, damping: 11 });
  animate(ring, { transform: ['scale(0.6)', 'scale(4.2)'], opacity: [0.9, 0] }, { duration: 0.9, ease: 'easeOut' });
};

// ---- The bear ----

const HOP = 0.54;
const TIMES = [0, 0.15, 0.5, 0.85, 1];
/** It hops from the first moment to the last, over the shadow that it throws, and splashes in the ink whenever it lands. */
export const hop = (bear: HTMLElement, shadow: HTMLElement) => {
  const again = { duration: HOP, times: TIMES, repeat: Infinity };
  animate(bear, {
    transform: [
      'translateY(0%) rotate(0deg) scale(1.16, 0.82)',
      'translateY(-6%) rotate(-5deg) scale(0.94, 1.08)',
      'translateY(-62%) rotate(4deg) scale(1, 1)',
      'translateY(-6%) rotate(5deg) scale(0.95, 1.07)',
      'translateY(0%) rotate(0deg) scale(1.16, 0.82)',
    ],
  }, { ...again, ease: ['easeOut', [0.2, 0.6, 0.4, 1], [0.6, 0, 0.8, 0.4], 'easeIn'] });
  animate(shadow, { transform: ['scale(1.15)', 'scale(1)', 'scale(0.5)', 'scale(1)', 'scale(1.15)'] }, { ...again, ease: 'linear' });
  [...shadow.children].forEach((drop, i, { length }) => {
    const side = (i / (length - 1)) * 2 - 1;
    const high = 1 - Math.abs(side) * 0.55;
    animate(drop, {
      transform: ['translate(0em, 0em) scale(1)', `translate(${side * 0.85}em, ${-1.15 * high}em) scale(0.9)`, `translate(${side * 1.35}em, 0em) scale(0.3)`, `translate(${side * 1.35}em, 0em) scale(0)`],
      opacity: [1, 1, 0.6, 0],
    }, { ...again, times: [0, 0.3, 0.62, 1], ease: ['easeOut', 'easeIn', 'linear'] });
  });
};

/** At the end of the ruler: the flash goes off at its antenna, it turns over in the air for joy, once, and hops on where it is. */
export const rejoice = (bear: HTMLElement, shadow: HTMLElement) => {
  const spark = document.createElement('b');
  spark.className = 'splash__spark';
  bear.after(spark);
  animate(spark, { transform: ['scale(0.2) rotate(0deg)', 'scale(1) rotate(35deg)', 'scale(0.1) rotate(80deg)'], opacity: [1, 1, 0] }, { duration: 0.42, times: [0, 0.3, 1], ease: ['easeOut', 'easeIn'] }).then(() => spark.remove());
  animate(bear, {
    transform: [
      null,
      // It stands on its feet, but turns round its middle.
      ...([[0, 0, 1.2, 0.76], [-70, 110, 0.96, 1.06], [-115, 200, 1, 1], [-55, 310, 0.96, 1.06], [0, 360, 1.2, 0.8], [0, 360, 1, 1]].map(
        ([y, turn, wide, tall]) => `translateY(${y - 46}%) rotate(${turn}deg) translateY(46%) scale(${wide}, ${tall})`,
      )),
    ],
  }, { duration: 0.78, times: [0, 0.12, 0.32, 0.5, 0.72, 0.88, 1], ease: ['easeOut', 'easeOut', 'easeOut', 'easeIn', 'easeIn', 'easeOut'] }).then(() => bear.isConnected && hop(bear, shadow));
  animate(shadow, { transform: ['scale(1.2)', 'scale(0.35)', 'scale(1.2)'] }, { duration: 0.67, ease: 'easeInOut' });
};

const FLIGHT = 0.66;
/**
 * The loading screen is gone, and the assistant's button comes up in the
 * corner: the bear jumps into it and is the face on it from then on. To be
 * called while it still stands on the ruler; it takes a copy along.
 */
export const jumpHome = (bear: HTMLElement | null) => {
  const from = bear?.getBoundingClientRect();
  const drawing = bear?.firstElementChild;
  if (!from?.width || !drawing) return;
  const across = document.body.appendChild(document.createElement('span'));
  const up = across.appendChild(document.createElement('span'));
  across.className = 'splash__jumper';
  across.setAttribute('aria-hidden', 'true');
  Object.assign(across.style, { left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px`, height: `${from.height}px` });
  up.append(drawing.cloneNode(true));
  /** Nowhere to go: a hop, and down over the edge of the screen. */
  const leave = () => animate(up, { translate: ['0px 0px', `0px ${-from.height}px`, `0px ${window.innerHeight - from.top + 20}px`] }, { duration: 0.55, times: [0, 0.4, 1], ease: ['easeOut', 'easeIn'] }).then(() => across.remove());
  const since = performance.now();
  let seen = 0;
  const look = () => {
    const face = document.querySelector<SVGElement>('.ai-launch .ai-face');
    const dock = face?.closest('.ai-dock');
    if (!face || !dock) {
      if (performance.now() - since < 1500) requestAnimationFrame(look);
      else leave();
      return;
    }
    // On a small screen the button steps aside for the page's own, and says so within a moment.
    if (seen++ < 3) {
      requestAnimationFrame(look);
      return;
    }
    if (dock.classList.contains('is-tucked')) {
      leave();
      return;
    }
    // The button itself is still on its way up.
    const rise = new DOMMatrix(getComputedStyle(dock).transform).f;
    const to = face.getBoundingClientRect();
    const [x, y] = [to.left + to.width / 2 - from.left - from.width / 2, to.top - rise + to.height / 2 - from.top - from.height / 2];
    face.style.opacity = '0';
    animate(across, { translate: ['0px 0px', `${x}px 0px`] }, { duration: FLIGHT, ease: [0.45, 0, 0.55, 1] });
    animate(up, {
      translate: ['0px 0px', `0px ${Math.min(0, y) - from.height * 1.5}px`, `0px ${y}px`],
      rotate: ['0deg', '-190deg', '-360deg'],
      scale: ['1', '1.2', String(to.width / from.width)],
    }, { duration: FLIGHT, times: [0, 0.46, 1], ease: ['easeOut', 'easeIn'] }).then(() => {
      face.style.opacity = '';
      across.remove();
      const pill = dock.querySelector<HTMLElement>('.ai-dock__pill');
      if (pill) animate(pill, { transform: ['scale(1.05, 0.9)', 'scale(1, 1)'] }, { type: spring, stiffness: 520, damping: 12 }).then(() => { pill.style.transform = ''; });
    });
  };
  requestAnimationFrame(look);
};

// ---- Depth ----

/** What gives way to the pointer, and by how many px with the pointer at the edge of the screen: with it in front, against it behind. */
const LAYERS: [part: string, px: number][] = [
  ['#boot .boot__barrel', -24],
  ['#boot .boot__word', -11],
  ['#boot .boot__lens', -9],
  ['.brass-rail.is-intro', 9],
  ['#boot .boot__tiles.is-far', 16],
  ['#boot .boot__tiles.is-near', 34],
];
/** How quickly it follows, per second: twice over, so that it neither starts nor turns with a jerk. */
const FOLLOW = 9;
/** After a longer pause than this (the page is being built) it goes on from where it is, and does not catch up. */
const LONGEST = 34;

/**
 * This is the one movement here that runs on the page's own thread, frame by
 * frame. A new animation for every move of the pointer had to ask where the last
 * one stood, and on a busy thread that answer is old: the layers jumped back by
 * as much as 20px. This way they may wait for a moment, but never jump.
 */
export const startDepth = () => {
  const [want, lag, at] = [{ x: 0, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 0 }];
  let frame = 0;
  let last = 0;
  const moved = new Map<HTMLElement, string>();
  const step = (now: number) => {
    const dt = Math.min(LONGEST, now - last) / 1000;
    last = now;
    (['x', 'y'] as const).forEach((way) => {
      lag[way] = damp(lag[way], want[way], FOLLOW, dt);
      at[way] = damp(at[way], lag[way], FOLLOW, dt);
    });
    LAYERS.forEach(([part, px]) => document.querySelectorAll<HTMLElement>(part).forEach((el) => {
      if (!moved.has(el)) el.style.willChange = 'translate';
      const to = `${(at.x * px).toFixed(2)}px ${(at.y * px * 0.7).toFixed(2)}px`;
      moved.set(el, to);
      el.style.translate = to;
    }));
    frame = Math.hypot(want.x - at.x, want.y - at.y) > 0.002 ? requestAnimationFrame(step) : 0;
  };
  const move = (e: PointerEvent) => {
    if (e.pointerType === 'touch') return;
    want.x = (e.clientX / window.innerWidth) * 2 - 1;
    want.y = (e.clientY / window.innerHeight) * 2 - 1;
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(step);
  };
  window.addEventListener('pointermove', move, { passive: true });
  const stop = () => {
    window.removeEventListener('pointermove', move);
    cancelAnimationFrame(frame);
  };
  return {
    stop,
    /** Back to level for good. What is measured in `measure` stands there already. */
    level(measure: () => void) {
      stop();
      moved.forEach((_, el) => { el.style.translate = ''; });
      measure();
      moved.forEach((now, el) => {
        animate(el, { translate: [now, '0px 0px'] }, { duration: 0.32, ease: 'easeInOut' }).then(() => {
          el.style.translate = '';
          el.style.willChange = '';
        });
      });
    },
  };
};
