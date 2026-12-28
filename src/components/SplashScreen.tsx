import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { AiFace } from '@/components/ui/AiFace';
import { BrandTile } from '@/components/ui/BrandMark';
import { BezelTicks, DIAL_CENTER, DIAL_ORBIT, DIAL_ORBIT_R, DIAL_RING_C, DIAL_RING_R } from '@/components/ui/DialBezel';
import { MarkTile, type TileId } from '@/components/ui/MarkTile';
import { appSignals } from '@/lib/appSignals';
import type { Curve } from '@/lib/ease';
import { click, hop, jumpHome, lettersOn, rejoice, startDepth, strike } from '@/lib/loaderMotion';
import { buildSections, releaseSections } from '@/lib/offscreenSections';
import { bladeAt, LANDED_MS, launch, LOCKED, middle, MOVE_MS, prepareOpening, tilesOn } from '@/lib/opening';
import { onViewportScroll, viewport } from '@/lib/viewport';

/**
 * The loading screen. Its picture is in index.html (#boot) and on screen before
 * this file has arrived: the name in outline round a viewfinder that hunts for
 * focus. Here it comes to life. As the fonts, the page and the portrait load, a
 * nib fills the name with ink and lifts each letter it passes under, the blades
 * of the lens open and let the light in, and in front of it dots fly in from all
 * round and become his photo (BrassSculpture). Out of the lens come the tools
 * and products he works with, one after another, and float round the name. Below
 * it all runs the ruler of the page's connector: its ink is what has loaded, its
 * three diamonds turn as fonts, page and portrait come in, and the site's
 * assistant hops along it. The whole picture has depth and gives way to the
 * pointer (lib/loaderMotion.ts, framer-motion).
 *
 * It never stands still. It is there before the page is (App.tsx), and all that
 * moves on it is handed over whole: ink, lens, number and tiles to the
 * compositor, the photo to its worker. So they go on while the page is being
 * built behind them and nothing else gets a turn.
 *
 * Nothing on it is thrown away. The logo and the gauge already stand where the
 * header and the scroll gauge have theirs. Once everything is in, the shutter
 * clicks and the brackets lock; then the lens opens over the whole page, and
 * all that is here moves to its place in the first screen, while the rest of
 * that comes out of the lens (lib/opening.ts). Last of all the bear jumps into
 * the assistant's button.
 */

// It stays long enough to be seen, counted from the start of the visit and from
// the moment it comes to life, and never longer than MAX_MS, even if something
// fails to load.
const MIN_VISIT_MS = 2400;
const MIN_LIVE_MS = 1900;
const MAX_MS = 5000;
/** Slow fonts are not waited for any longer than this. */
const FONTS_MS = 2500;
/** The beat between the brackets locking and everything moving. */
const BEAT_MS = 420;

type Place = [x: number, y: number];
/**
 * The tiles, as they come out of the lens: where each floats, and how large it
 * is. The two layouts are those of #boot (index.html). On a wide screen the
 * places are in em of the name's type from the middle of it. On a tall one so is
 * the first number; the second is how far down the photo's side a tile is, of 1,
 * or more than 1 for those below the name: 1 and so many rem.
 */
const TILES: [TileId, wide: Place, tall: Place, size: number][] = [
  ['react', [-0.85, -0.87], [-2.16, 0.37], 1.12],
  ['native', [2.42, 0.93], [0.85, 5.6], 0.94],
  ['mongodb', [-2.45, -0.92], [2.16, 0.23], 1],
  ['crm', [-0.72, 0.8], [0, 3.7], 1.12],
  ['node', [2.66, -0.8], [2.16, 0.5], 1.06],
  ['emr', [-2.22, 0.82], [-1.65, 3.6], 1.12],
  ['express', [-1.66, -1.08], [-2.16, 0.1], 0.94],
  ['flutter', [1.84, 0.74], [2.16, 0.78], 1.06],
  ['angular', [1.96, -0.98], [-2.16, 0.64], 1],
  ['hrms', [-1.46, 0.97], [-0.85, 5.6], 1],
  ['aws', [2.92, 0.6], [1.65, 3.6], 0.94],
];
/** Tiles larger than this float in front, the others further back. */
const NEAR = 1.03;
/** When the first tile comes out, and how long after it each of the others. */
const FIRST_OUT_MS = 150;
const APART_MS = 140;

const LOADS = [
  { key: 'fonts', label: 'Fonts', busy: 'Loading fonts' },
  { key: 'page', label: 'Interface', busy: 'Laying out the page' },
  { key: 'scene', label: 'Portrait', busy: 'Drawing the portrait' },
] as const;
type Loads = Record<(typeof LOADS)[number]['key'], boolean>;

const statusOf = (loads: Loads) => LOADS.find(({ key }) => !loads[key])?.busy ?? 'Ready';
// The ink while something is still to come: quick at first, then ever slower, and
// on its way for longer than a slow computer needs. So it never stands still.
const WAIT_FOR = 0.86;
const WAIT_MS = 16000;
const WAIT: Curve = [0.03, 0.45, 0.2, 1];
/** While it waits, the ring and the number on the lens follow only this often: whatever this thread draws, the page has to wait for. */
const LOOK_MS = 120;
// And home, once everything is in: evenly, so that it does not seem to wait
// just before the end.
const FILL_MS = 700;
const FILL: Curve = [0.35, 0.25, 0.7, 0.9];

/** What share of the ink the first word takes: it is that much of the name. */
const FIRST_WORD = 0.665;
const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
/** What share of a word is filled. */
const inWord = (load: number, word: number) => clamp01(word ? (load - FIRST_WORD) / (1 - FIRST_WORD) : load / FIRST_WORD);
/** What shows the ink in a word, and how it stands with a share of the word filled (index.html). */
const INK: [part: string, at: (n: number) => Keyframe][] = [
  ['.boot__well', (n) => ({ transform: `translateX(${(n - 1) * 100}%)` })],
  ['.boot__well > span', (n) => ({ transform: `translateX(${(1 - n) * 100}%)` })],
  ['.boot__front', (n) => ({ transform: `translateX(${n * 120 - 10}%)`, opacity: Math.min(1, n * 30, (1 - n) * 30) })],
];
/** How far the lens is open (of 1) with a share of the page loaded; index.html has it at the start. */
const openAt = (load: number) => 0.1 + 0.9 * load;
/** All the numbers it counts, one below the other, and how tall a line of them is (.splash__pct). */
const NUMBERS = Array.from({ length: 101 }, (_, n) => String(n).padStart(2, '0')).join('\n');
const NUMBER_EM = 1.2;
/** What a photographer would call the opening. */
const STOPS = ['f/22', 'f/16', 'f/11', 'f/8', 'f/5.6', 'f/4', 'f/2.8', 'f/2', 'f/1.4'];
/** Steps of one run of the ink: enough for the second word to start where the first ends. The letters need more, as each is up for a moment only. */
const STEPS = 24;
const LETTER_STEPS = 72;

/** The fonts of the page: four files, each with all its weights. */
const FONTS = ['48px Newsreader', 'italic 48px Newsreader', '16px "IBM Plex Sans"', '12px "JetBrains Mono"'];

const wait = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

export const SplashScreen: React.FC<{ onFinish: () => void }> = ({ onFinish }) => {
  const root = useRef<HTMLDivElement>(null);
  const dial = useRef<HTMLDivElement>(null);
  const ring = useRef<SVGCircleElement>(null);
  const head = useRef<SVGGElement>(null);
  const ticks = useRef<SVGGElement>(null);
  const numbers = useRef<HTMLSpanElement>(null);
  const marks = useRef<HTMLUListElement>(null);
  const runner = useRef<HTMLDivElement>(null);
  const bear = useRef<HTMLSpanElement>(null);
  const shadow = useRef<HTMLElement>(null);
  const finish = useRef(onFinish);
  finish.current = onFinish;
  const [loads, setLoads] = useState<Loads>({ fonts: false, page: false, scene: false });
  const [ready, setReady] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [stage] = useState(() => document.getElementById('boot'));

  useEffect(() => {
    const boot = document.getElementById('boot');
    // Gone already: the component was mounted again, by a hot reload.
    if (!boot) {
      releaseSections();
      appSignals.emit('splash-reveal');
      finish.current();
      return;
    }
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const state: Loads = { fonts: false, page: false, scene: appSignals.has('scene-settled') };
    const timers: number[] = [];
    const start = performance.now();
    let gone = false;
    let lit = 0;
    let frame = 0;
    let look = 0;
    let opening: ReturnType<typeof prepareOpening> | undefined;

    const done = (key: keyof Loads) => {
      if (gone) return;
      state[key] = true;
      setLoads({ ...state });
      if (look) {
        window.clearTimeout(look);
        look = 0;
        frame = requestAnimationFrame(tick);
      }
      // A ring runs out from the lens for everything that has come in, and its diamond on the ruler turns.
      if (reduce) return;
      strike(marks.current?.children[LOADS.findIndex((load) => load.key === key)]?.querySelector('b') ?? null);
      const wave = boot.querySelector('.boot__wave');
      wave?.getAnimations().forEach((animation) => animation.cancel());
      wave?.animate([{ opacity: 0.55, transform: 'none' }, { opacity: 0, transform: 'scale(2.3)' }], { duration: 1200, easing: 'cubic-bezier(0.2, 0.6, 0.35, 1)' });
    };
    setLoads({ ...state });
    // The sections are laid out with their own fonts, so only once.
    const fonts = Promise.race([Promise.allSettled(FONTS.map((font) => document.fonts.load(font))), wait(FONTS_MS)]);
    const mounted = new Promise<void>((resolve) => appSignals.on('page-mounted', resolve));
    const files = document.readyState === 'complete' ? undefined : new Promise((resolve) => window.addEventListener('load', resolve, { once: true }));
    fonts.then(() => done('fonts'));
    Promise.all([fonts, mounted]).then(() => (gone ? undefined : Promise.all([buildSections(() => gone), files]))).then(() => done('page'));
    const offScene = appSignals.on('scene-settled', () => done('scene'));

    // The ink. Every part of it runs in an animation of the same length and
    // easing, and the first of them is the clock that all else is read from.
    const lens = [
      ...[...boot.querySelectorAll<HTMLElement>('.boot__iris i')].map((el, i) => ({ el, at: (load: number): Keyframe => bladeAt(i, openAt(load)) })),
      { el: boot.querySelector<HTMLElement>('.boot__sun'), at: (load: number): Keyframe => ({ transform: `scale(${openAt(load)})` }) },
    ];
    const words = [...boot.querySelectorAll<HTMLElement>('.boot__word')].flatMap((word, i) =>
      INK.map(([part, at]) => ({
        el: word.querySelector<HTMLElement>(part),
        at: (load: number) => at(inWord(load, i)),
      })),
    );
    const letters = lettersOn(boot);
    const ruler = [
      { el: runner.current, at: (load: number): Keyframe => ({ transform: `translateX(${load * 100}%)` }) },
      ...[...(marks.current?.querySelectorAll('i') ?? [])].map((el, i) => ({ el, at: (load: number): Keyframe => ({ transform: `scaleX(${clamp01(load * LOADS.length - i)})` }) })),
    ];
    const parts: { el: Element | null; at: (load: number) => Keyframe; steps?: number }[] = [
      ...words,
      ...lens,
      ...ruler,
      ...(reduce ? [] : letters.map(({ el, word, at }) => ({ el, at: (load: number) => at(inWord(load, word)), steps: LETTER_STEPS }))),
    ];
    let ink: Animation[] = [];
    let from = 0;
    let to = 0;
    const inked = () => from + (to - from) * (ink[0]?.effect?.getComputedTiming().progress ?? 1);
    const flow = (goal: number, duration: number, curve: Curve) => {
      const easing = `cubic-bezier(${curve})`;
      from = inked();
      to = goal;
      const before = ink;
      ink = parts.flatMap(({ el, at, steps = STEPS }) => {
        const run = Array.from({ length: steps + 1 }, (_, i) => at(from + ((to - from) * i) / steps));
        return el ? [el.animate(run, { duration, easing, fill: 'forwards' })] : [];
      });
      const [first, last] = [from, to].map((load) => Math.round(load * 100));
      const count = Array.from({ length: Math.max(2, last - first + 1) }, (_, i) => ({ transform: `translateY(${-Math.min(last, first + i) * NUMBER_EM}em)`, easing: 'step-end' }));
      if (numbers.current) ink.push(numbers.current.animate(count, { duration, easing, fill: 'forwards' }));
      before.forEach((animation) => animation.cancel());
      appSignals.setLoad({ value: goal, ms: duration, curve });
    };

    // All tiles are sent off at once, each with its own wait: the page can keep
    // the main thread busy for as long as it likes, and still they come one by one.
    if (!reduce) {
      const source = middle((boot.querySelector('.boot__iris') as HTMLElement).getBoundingClientRect());
      const tiles = tilesOn(boot);
      TILES.forEach(([id], i) => {
        const tile = tiles.find((one) => one.id === id);
        if (tile) launch(tile, source, FIRST_OUT_MS + i * APART_MS);
      });
      if (bear.current && shadow.current) hop(bear.current, shadow.current);
    }
    const depth = reduce ? undefined : startDepth();

    // The gauge and the number on the lens keep step with it.
    const stop = boot.querySelector('.boot__stop');
    const show = (value: number) => {
      root.current?.setAttribute('aria-valuenow', String(Math.round(value * 100)));
      if (stop) stop.textContent = STOPS[Math.min(STOPS.length - 1, Math.floor(value * STOPS.length))];
      ring.current?.setAttribute('stroke-dashoffset', String(DIAL_RING_C * (1 - value)));
      head.current?.setAttribute('transform', `rotate(${(value * 360).toFixed(1)} ${DIAL_CENTER} ${DIAL_CENTER})`);
      const lines = ticks.current?.children;
      while (lines && lit < Math.floor(value * lines.length + 0.001)) lines[lit++].classList.add('is-lit');
    };

    // Nothing scrolls behind it, or the visitor would land somewhere below.
    const hold = (event: Event) => event.preventDefault();
    const letGo = () => ['wheel', 'touchmove'].forEach((way) => window.removeEventListener(way, hold));
    ['wheel', 'touchmove'].forEach((way) => window.addEventListener(way, hold, { passive: false }));

    let offScroll = () => {};
    const end = () => {
      offScroll();
      opening?.stop();
      if (!reduce) jumpHome(bear.current);
      boot.remove();
      finish.current();
    };

    let headline: HTMLElement | null = null;
    const open = () => {
      letGo();
      // First, as smooth scrolling starts with it and measures the page: that is
      // cheap while nothing here has changed yet.
      appSignals.emit('splash-reveal');
      // A reload further down the page has no first screen to move to.
      const at = headline?.getBoundingClientRect();
      const moves = opening && at?.width && at.bottom >= 0 && at.top <= window.innerHeight;
      if (moves) opening?.go();
      else opening?.stop();
      // The scroll gauge takes over from this one in its place (ScrollDial).
      if (document.querySelector('.scroll-dial') && dial.current) dial.current.style.visibility = 'hidden';
      setLeaving(true);
      boot.setAttribute('data-open', '');
      document.documentElement.classList.remove('is-loading');
      if (!moves) {
        boot.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 350, fill: 'forwards' });
        timers.push(window.setTimeout(end, 380));
        return;
      }
      timers.push(window.setTimeout(() => opening?.meet(), MOVE_MS + 20));
      timers.push(window.setTimeout(end, LANDED_MS));
      // Whoever scrolls already does not wait for it: the page is there.
      const startY = viewport.scrollY;
      offScroll = onViewportScroll(() => {
        if (Math.abs(viewport.scrollY - startY) < 4) return;
        timers.forEach((id) => window.clearTimeout(id));
        end();
      });
    };

    /** In focus: ring and brackets stop hunting, the brackets close in, and the shutter clicks. */
    const lock = () => {
      // Usually long done. What is measured below has to be in its place.
      releaseSections();
      boot.setAttribute('data-ready', '');
      headline = document.querySelector<HTMLElement>('[data-hero-name]');
      setReady(true);
      if (reduce) return;
      appSignals.emit('shutter');
      click(boot, letters);
      if (bear.current && shadow.current) rejoice(bear.current, shadow.current);
      const settle = (part: string, rest: string) => {
        const el = boot.querySelector<HTMLElement | SVGElement>(part);
        if (!el) return;
        const now = getComputedStyle(el).transform;
        el.style.animation = 'none';
        el.animate([{ transform: now }, { transform: rest }], { duration: 360, easing: 'cubic-bezier(0.34, 1.7, 0.5, 1)', fill: 'forwards' });
      };
      settle('.boot__frame', `scale(${LOCKED})`);
      settle('.boot__ring', 'none');
      lens.forEach(({ el, at }) => el?.animate(
        [{ ...at(1), easing: 'cubic-bezier(0.5, 0, 0.9, 0.5)' }, { ...at(0.08), offset: 0.36, easing: 'cubic-bezier(0.15, 0.7, 0.3, 1)' }, at(1)],
        { duration: BEAT_MS, fill: 'forwards' },
      ));
      depth?.level(() => {
        if (headline) opening = prepareOpening(boot, headline);
      });
    };

    const tick = (now: number) => {
      const all = LOADS.every(({ key }) => state[key]);
      if (all || (now - start > MAX_MS && appSignals.has('page-mounted'))) {
        if (to < 1) flow(1, Math.max(FILL_MS, start + MIN_LIVE_MS - now, MIN_VISIT_MS - now), FILL);
      } else if (!to) flow(WAIT_FOR, WAIT_MS, WAIT);
      const value = inked();
      show(value);
      if (value < 1) {
        look = 0;
        if (to === 1) frame = requestAnimationFrame(tick);
        else look = window.setTimeout(() => tick(performance.now()), LOOK_MS);
        return;
      }
      lock();
      timers.push(window.setTimeout(open, reduce ? 0 : BEAT_MS));
    };
    frame = requestAnimationFrame(tick);

    return () => {
      gone = true;
      cancelAnimationFrame(frame);
      window.clearTimeout(look);
      timers.forEach((id) => window.clearTimeout(id));
      ink.forEach((animation) => animation.cancel());
      opening?.stop();
      depth?.stop();
      letGo();
      offScroll();
      offScene();
    };
  }, []);

  const status = statusOf(loads);

  return (
    <div
      ref={root}
      className="splash"
      data-leaving={leaving || undefined}
      role="progressbar"
      aria-label="Loading Ayush Raj's portfolio"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={0}
    >
      {stage && createPortal(
        // The large ones are nearer than the small ones.
        [false, true].map((near) => (
          <div key={String(near)} className={`boot__tiles ${near ? 'is-near' : 'is-far'}`}>
            {TILES.map(([id, wide, tall, size], i) => size > NEAR === near && (
              <span key={id} className={`boot__tile ${tall[1] > 1 ? 'is-low' : ''}`} data-id={id} style={{ '--x': wide[0], '--y': wide[1], '--tx': tall[0], '--ty': tall[1], '--s': size, '--i': i } as React.CSSProperties}>
                <span><span><MarkTile id={id} /></span></span>
              </span>
            ))}
          </div>
        )),
        stage,
      )}

      {/* The header's logo, in the header's own place. */}
      <div className="splash__head py-4" aria-hidden="true">
        <div className="max-w-7xl mx-auto px-4 md:px-6">
          <span className="brand inline-flex p-1"><BrandTile /></span>
        </div>
      </div>

      {/* The connector's ruler, and the assistant on its way along it. */}
      <div className="splash__track" aria-hidden="true">
        <span className="splash__rule" />
        <ul ref={marks} className="splash__loads">
          {LOADS.map(({ key, label }) => (
            <li key={key} data-in={loads[key] || undefined}>
              <i />
              <b><span /><span /></b>
              <span>{label}</span>
            </li>
          ))}
        </ul>
        <div ref={runner} className="splash__runner">
          <em ref={shadow} />
          <span ref={bear}><AiFace lively={!ready} mood={ready ? 'happy' : undefined} /></span>
        </div>
        <p className="splash__status">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={status}
              initial={{ opacity: 0, transform: 'translateY(90%)' }}
              animate={{ opacity: 1, transform: 'translateY(0%)' }}
              exit={{ opacity: 0, transform: 'translateY(-90%)' }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            >
              {status}
            </motion.span>
          </AnimatePresence>
        </p>
      </div>

      {/* The scroll gauge, already in its corner. */}
      <div className="splash__gauge" aria-hidden="true">
        <div ref={dial} className="splash__dial">
          <svg className="dial-svg dial-orbit dial-orbit--outer" viewBox="0 0 240 240">
            <circle cx={DIAL_CENTER} cy={DIAL_CENTER} r={DIAL_ORBIT_R} pathLength={DIAL_ORBIT} />
          </svg>
          <svg className="dial-svg" viewBox="0 0 240 240">
            <linearGradient id="splash-brass" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" style={{ stopColor: 'var(--dial-brass-deep)' }} />
              <stop offset="0.55" style={{ stopColor: 'var(--dial-brass)' }} />
              <stop offset="1" style={{ stopColor: 'var(--dial-brass-light)' }} />
            </linearGradient>
            <circle className="splash__face" cx={DIAL_CENTER} cy={DIAL_CENTER} r={116} />
            <BezelTicks ref={ticks} className="dial-tick" />
            <circle className="dial-track" cx={DIAL_CENTER} cy={DIAL_CENTER} r={DIAL_RING_R} />
            <circle
              ref={ring}
              className="dial-ring"
              cx={DIAL_CENTER}
              cy={DIAL_CENTER}
              r={DIAL_RING_R}
              style={{ stroke: 'url(#splash-brass)' }}
              strokeDasharray={DIAL_RING_C}
              strokeDashoffset={DIAL_RING_C}
              transform={`rotate(-90 ${DIAL_CENTER} ${DIAL_CENTER})`}
            />
            <g ref={head}>
              <circle className="dial-head-glow" cx={DIAL_CENTER} cy={DIAL_CENTER - DIAL_RING_R} r={7} />
              <circle className="dial-head-dot" cx={DIAL_CENTER} cy={DIAL_CENTER - DIAL_RING_R} r={2.6} />
            </g>
          </svg>
          <span className="splash__pct"><span ref={numbers}>{NUMBERS}</span></span>
        </div>
      </div>
    </div>
  );
};
