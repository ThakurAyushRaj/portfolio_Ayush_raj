import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useSpring,
  useTransform,
  type MotionStyle,
  type MotionValue,
  type Variants,
} from 'framer-motion';
import { appSignals } from '@/lib/appSignals';
import { EASE_OUT } from '@/lib/motionVariants';
import { ARMark } from '@/components/ui/BrandMark';
import { BezelTicks, DIAL_CENTER, DIAL_RING_C, DIAL_RING_R } from '@/components/ui/DialBezel';

// The splash is an instrument coming online. Corner brackets and readouts
// frame the screen (a live IST clock, the three real loads with their own
// bars, a segmented progress strip); in the middle, dust gathers into Ayush's
// portrait (BrassSculpture, after ReactHive's "Grain Dissolve" on 21st) inside
// a ticked ring that fills with real load progress (fonts, the page's own
// load, the WebGL scene), the monogram as a badge on the ring's foot and the
// name rising letter by letter beneath. The load gauge already sits where the
// scroll gauge lives, bottom-left.
//
// Framer Motion runs the choreography: one progress motion value drives the
// ring, the gauge, the strip and a big outlined counter that rolls like an
// odometer and fills with red; variants stage the entrance and the exit. A
// power-on line opens it, readouts decode out of random glyphs (as the scroll
// gauge's label does), and the frame drifts a little with the pointer. At
// 100% the ring locks: pulses run out from it and the badge gives a beat. On
// exit the ink lifts away in shutters, centre first, each with a red edge,
// while every piece goes to its place on the page: the portrait glides into
// the hero, the monogram to the navbar logo, the name into the headline, and
// the gauge simply becomes the scroll gauge (ScrollDial).
//
// The dot field is live too: its dots light red in a wave that runs out from
// the portrait at power-on and again as the ring locks, and around the
// pointer (after 21st "Spotlight Grid" by ham7a311 and Hyperiux's "Dotted
// Grid"). As the ring locks, the corner brackets close in and turn red like a
// viewfinder finding focus, and the status types behind a block caret (after
// 21st "Terminal" from thegridcn).
//
// It stays at least MIN_DURATION so it can be seen, and never longer than
// MAX_WAIT, even if something fails to load.
const MIN_DURATION = 1800;
const MAX_WAIT = 5000;
// How long the name takes to rise once the fonts are in; progress holds just
// short of full until then, so the name never flies half-formed.
const NAME_RISE_MS = 1650;
const LOGO_FLIGHT_MS = 900;
const NAME_FLIGHT_MS = 1000;
const FLIGHT_EASING = 'cubic-bezier(0.65, 0, 0.25, 1)';
// The beat on the finished portrait before it moves: long enough to see the
// ring lock.
const READY_BEAT_MS = 480;
// The pointer's spotlight on the dot field, in px.
const SPOT_R = 150;
// Glyphs for the decode, the same set the scroll gauge's label uses.
const GLYPHS = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#%&<>/';
// An odometer column scrolls through these; the extra 0 lets 9 roll on to 0.
const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0'];

// Exit: the ink lifts in shutters, from the middle outwards.
const SHUTTERS = 7;
const SHUTTER_S = 0.9;
const SHUTTER_STAGGER_S = 0.06;
const SHUTTER_EASE = [0.76, 0, 0.24, 1] as const;
const REVEAL_MS = (SHUTTER_S + SHUTTER_STAGGER_S * Math.floor(SHUTTERS / 2)) * 1000;

const NAME = [
  { text: 'Ayush', accent: false },
  { text: 'Raj', accent: true },
];
// The monogram as a file, for the glint's mask (BrandMark.tsx draws it inline).
const LOGO_SRC = '/ar-mark.svg';
// The CV headline, in two parts so it can wrap between them on phones.
const ROLE = ['Full Stack Developer', 'AI Voice & CRM Systems'];

// The three loads the splash really waits for, in the readout's order.
const STEPS = [
  { key: 'fonts', label: 'Fonts' },
  { key: 'page', label: 'Interface' },
  { key: 'scene', label: 'Portrait' },
] as const;
type Loads = Record<(typeof STEPS)[number]['key'], boolean>;
const SEGMENTS = 24;
// The widest status, which sizes the pill so it never jumps between them.
const STATUS_SIZER = 'Assembling interface';

// The ring around the portrait: an SVG in a 200-unit box.
const ORBIT_C = 100;
const ORBIT_R = 94;
const ORBIT_LEN = 2 * Math.PI * ORBIT_R;
const ORBIT_TICKS = Array.from({ length: 72 }, (_, i) => {
  const angle = (i / 72) * Math.PI * 2;
  const major = i % 6 === 0;
  const inner = ORBIT_R - (major ? 6.5 : 3.5);
  const outer = ORBIT_R - 1.8;
  return {
    major,
    x1: ORBIT_C + Math.sin(angle) * inner,
    y1: ORBIT_C - Math.cos(angle) * inner,
    x2: ORBIT_C + Math.sin(angle) * outer,
    y2: ORBIT_C - Math.cos(angle) * outer,
  };
});

type Phase = 'show' | 'exit' | 'fade';

interface SplashScreenProps {
  isDark: boolean;
  onFinish: () => void;
}

// "Ready" waits for the gauge to fill, not just for the loads, since the
// gauge runs for at least MIN_DURATION.
const statusFor = (loads: Loads, progress: number) => {
  if (!loads.fonts) return 'Loading type';
  if (!loads.page) return 'Assembling interface';
  if (!loads.scene || progress < 0.98) return 'Tuning the signal';
  return 'Ready';
};

// Local time in India, as the footer and the contact card show it.
const clockFormat = (() => {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
  } catch {
    return null;
  }
})();
const clockNow = () => clockFormat?.format(new Date()) ?? '';

// ── Motion ───────────────────────────────────────────────────────────────
const fadeOut = { opacity: 0, transition: { duration: 0.35, ease: 'easeOut' } };

const shutterV: Variants = {
  hidden: { y: '0%' },
  show: { y: '0%' },
  exit: (distance: number) => ({
    y: '-101%',
    transition: { duration: SHUTTER_S, ease: SHUTTER_EASE, delay: distance * SHUTTER_STAGGER_S },
  }),
};
const backdropV: Variants = { hidden: { opacity: 1 }, show: { opacity: 1 }, fade: fadeOut };
// A power-on line across the screen at the portrait's height.
const bootV: Variants = {
  hidden: { opacity: 0, scaleX: 0 },
  show: {
    opacity: [0, 1, 1, 0],
    scaleX: [0, 1, 1, 1],
    transition: { duration: 1.5, times: [0, 0.35, 0.65, 1], ease: EASE_OUT },
  },
};
// The lit dots leave with the glow (the shutters lift past them).
const litV: Variants = {
  hidden: { opacity: 1 },
  show: { opacity: 1 },
  exit: { opacity: 0, transition: { duration: 0.35, ease: 'easeIn' } },
};
const glowV: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: 1.2, ease: 'easeOut', delay: 0.1 } },
  exit: { opacity: 0, transition: { duration: 0.3, ease: 'easeIn' } },
};

const hudV: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07, delayChildren: 0.1 } },
  exit: { transition: { staggerChildren: 0.03 } },
  fade: fadeOut,
};
const cornerV: Variants = {
  hidden: { opacity: 0, scale: 0.3 },
  show: { opacity: 1, scale: 1, transition: { duration: 0.7, ease: EASE_OUT } },
  exit: { opacity: 0, scale: 1.8, transition: { duration: 0.45, ease: 'easeIn' } },
};
const lineV: Variants = {
  hidden: { y: '110%' },
  show: { y: '0%', transition: { duration: 0.7, ease: EASE_OUT } },
  exit: { y: '-110%', transition: { duration: 0.35, ease: 'easeIn' } },
};
const counterV: Variants = {
  hidden: { opacity: 0, x: -24 },
  show: { opacity: 1, x: 0, transition: { duration: 0.9, ease: EASE_OUT, delay: 0.2 } },
  exit: { opacity: 0, x: -40, transition: { duration: 0.4, ease: 'easeIn' } },
};
const stepsV: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08, delayChildren: 0.35 } },
  exit: { opacity: 0, y: 10, transition: { duration: 0.35, ease: 'easeIn' } },
};
const stepV: Variants = {
  hidden: { opacity: 0, x: 18 },
  show: { opacity: 1, x: 0, transition: { duration: 0.6, ease: EASE_OUT } },
};

const orbitV: Variants = {
  hidden: { opacity: 0, scale: 0.9, rotate: -24 },
  show: { opacity: 1, scale: 1, rotate: 0, transition: { duration: 1.1, ease: EASE_OUT, delay: 0.12 } },
  exit: { opacity: 0, scale: 1.35, transition: { duration: 0.75, ease: [0.6, 0, 0.3, 1] } },
};
const ticksV: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.009, delayChildren: 0.25 } },
};
const tickV: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: 0.3 } },
};
const trackV: Variants = {
  hidden: { pathLength: 0 },
  show: { pathLength: 1, transition: { duration: 1.4, ease: EASE_OUT, delay: 0.2 } },
};
const markV: Variants = {
  hidden: { opacity: 0, scale: 0.55, filter: 'blur(10px)' },
  show: {
    opacity: 1,
    scale: 1,
    filter: 'blur(0px)',
    transition: {
      default: { duration: 0.7, ease: EASE_OUT, delay: 0.3 },
      scale: { type: 'spring', stiffness: 260, damping: 17, delay: 0.3 },
    },
  },
  // The ring has locked: the badge gives a beat.
  lock: { opacity: 1, scale: [1, 1.14, 1], filter: 'blur(0px)', transition: { duration: 0.45, ease: EASE_OUT } },
};

const charV: Variants = {
  // Far enough below the slot that no part of a tilted letter peeks out.
  hidden: { y: '160%', rotate: 8 },
  show: (i: number) => ({ y: '0%', rotate: 0, transition: { duration: 0.95, ease: EASE_OUT, delay: 0.08 + i * 0.055 } }),
};

const roleV: Variants = {
  hidden: {},
  show: { transition: { delayChildren: 0.75, staggerChildren: 0.09 } },
  exit: fadeOut,
  fade: fadeOut,
};
const ruleV: Variants = {
  hidden: { scaleX: 0 },
  show: { scaleX: 1, transition: { duration: 0.8, ease: EASE_OUT } },
};
const roleWordV: Variants = {
  hidden: { y: '110%' },
  show: { y: '0%', transition: { duration: 0.75, ease: EASE_OUT } },
};
const sepV: Variants = {
  hidden: { opacity: 0, scale: 0 },
  show: { opacity: 1, scale: 1, transition: { type: 'spring', stiffness: 400, damping: 15 } },
};

// The gauge never moves on exit: ScrollDial takes over from it in place.
const gaugeV: Variants = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE_OUT, delay: 0.25 } },
  exit: { opacity: 1, y: 0 },
  fade: fadeOut,
};
const pillV: Variants = {
  hidden: { opacity: 0, x: -10 },
  show: { opacity: 1, x: 0, transition: { duration: 0.6, ease: EASE_OUT, delay: 0.45 } },
  exit: { opacity: 0, x: -10, transition: { duration: 0.3, ease: 'easeIn' } },
};

// Text that rolls one character at a time, like an odometer.
const Roll: React.FC<{ text: string }> = ({ text }) => (
  <span className="splash-roll">
    {text.split('').map((char, i) => (
      <span key={i} className="splash-roll__slot">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={char}
            className="splash-roll__char"
            initial={{ y: '-100%' }}
            animate={{ y: '0%' }}
            exit={{ y: '100%' }}
            transition={{ duration: 0.4, ease: EASE_OUT }}
          >
            {char}
          </motion.span>
        </AnimatePresence>
      </span>
    ))}
  </span>
);

const scramble = (text: string, settled: number) => {
  let out = '';
  for (let i = 0; i < text.length; i++) {
    out += i < settled || text[i] === ' ' ? text[i] : GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
  }
  return out;
};

// Text that decodes out of flickering glyphs, a letter every 38 ms after
// `delay`; it decodes again whenever the text changes.
const DecodeText: React.FC<{ text: string; delay?: number }> = ({ text, delay = 0 }) => {
  const ref = useRef<HTMLSpanElement | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el.textContent = text;
      return undefined;
    }
    let frame = 0;
    let start = 0;
    const run = (now: number) => {
      if (!start) start = now;
      const settled = Math.max(0, Math.floor((now - start - delay) / 38));
      el.textContent = scramble(text, settled);
      if (settled < text.length) frame = requestAnimationFrame(run);
    };
    el.textContent = scramble(text, 0);
    frame = requestAnimationFrame(run);
    return () => cancelAnimationFrame(frame);
  }, [text, delay]);
  return <span ref={ref} />;
};

// Where an odometer column stands for a value: it moves on only while the
// column to its right rolls from 9 to 0.
const rollAt = (value: number, step: number) =>
  Math.floor(value / step) + Math.min(1, Math.max(0, (value % step) - (step - 1)));

const OdoColumn: React.FC<{ pos: MotionValue<number>; cells: string[] }> = ({ pos, cells }) => {
  const y = useTransform(pos, (v) => `${(-v).toFixed(3)}em`);
  return (
    <span className="odo__col">
      <motion.span className="odo__strip" style={{ y }}>
        {cells.map((cell, i) => (
          <span key={i}>{cell}</span>
        ))}
      </motion.span>
    </span>
  );
};

// The big counter: outlined like the site's card numerals, and filled with
// red from the bottom as the load completes.
const Counter: React.FC<{ progress: MotionValue<number> }> = ({ progress }) => {
  const hundreds = useTransform(progress, (p) => rollAt(p * 100, 100));
  const tens = useTransform(progress, (p) => rollAt(p * 100, 10));
  const units = useTransform(progress, (p) => (p * 100) % 10);
  const fill = useTransform(progress, (p) => `inset(${((1 - p) * 100).toFixed(2)}% 0 0 0)`);
  const digits = (layer: string) => (
    <span className={`splash__count-digits ${layer}`}>
      <OdoColumn pos={hundreds} cells={['0', '1']} />
      <OdoColumn pos={tens} cells={DIGITS} />
      <OdoColumn pos={units} cells={DIGITS} />
    </span>
  );
  return (
    <>
      <span className="splash__count-label">
        <DecodeText text="Progress" delay={350} />
      </span>
      <span className="splash__count-num">
        {digits('is-outline')}
        <motion.span className="splash__count-fill" style={{ clipPath: fill }}>
          {digits('is-fill')}
        </motion.span>
        <span className="splash__count-pct">%</span>
      </span>
    </>
  );
};

const Segment: React.FC<{ index: number; progress: MotionValue<number> }> = ({ index, progress }) => {
  const fill = useTransform(progress, [index / SEGMENTS, (index + 1) / SEGMENTS], [0, 1]);
  return (
    <span className="splash__seg">
      <motion.span className="splash__seg-fill" style={{ scaleX: fill, originX: 0 }} />
    </span>
  );
};

const Step: React.FC<{ index: number; label: string; done: boolean }> = ({ index, label, done }) => (
  <motion.div className={`splash__step${done ? ' is-done' : ''}`} variants={stepV}>
    <span className="splash__step-no">{String(index + 1).padStart(2, '0')}</span>
    <span className="splash__step-label">
      <DecodeText text={label} delay={520 + index * 140} />
    </span>
    <span className="splash__step-bar">
      <motion.span
        className="splash__step-fill"
        style={{ originX: 0 }}
        initial={{ scaleX: 0 }}
        animate={{ scaleX: done ? 1 : 0.3 }}
        transition={done ? { type: 'spring', stiffness: 120, damping: 20 } : { duration: 1.2, ease: EASE_OUT, delay: 0.5 }}
      />
    </span>
    <span className="splash__step-state">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={done ? 'ok' : 'wait'}
          initial={{ y: '100%', opacity: 0 }}
          animate={{ y: '0%', opacity: 1 }}
          exit={{ y: '-100%', opacity: 0 }}
          transition={{ duration: 0.35, ease: EASE_OUT }}
        >
          {done ? 'OK' : '···'}
        </motion.span>
      </AnimatePresence>
    </span>
    {/* A band of light runs across the row as its load completes. */}
    {done && (
      <motion.span
        className="splash__step-sweep"
        initial={{ x: '-100%' }}
        animate={{ x: '100%' }}
        transition={{ duration: 0.8, ease: EASE_OUT }}
      />
    )}
  </motion.div>
);

export const SplashScreen: React.FC<SplashScreenProps> = ({ isDark, onFinish }) => {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const dialRef = useRef<HTMLDivElement | null>(null);
  const markRef = useRef<HTMLDivElement | null>(null);
  const headRef = useRef<SVGGElement | null>(null);
  const ticksRef = useRef<SVGGElement | null>(null);
  const orbitTicksRef = useRef<SVGGElement | null>(null);
  const orbitHeadRef = useRef<SVGGElement | null>(null);
  const counterRef = useRef<SVGTextElement | null>(null);
  const nameRef = useRef<HTMLDivElement | null>(null);
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  const [fontsReady, setFontsReady] = useState(false);
  const [loads, setLoads] = useState<Loads>({ fonts: false, page: false, scene: false });
  const [status, setStatus] = useState('Loading type');
  const [phase, setPhase] = useState<Phase>('show');
  const [ready, setReady] = useState(false);
  const [clock, setClock] = useState(clockNow);

  // One value, 0 to 1, drives every readout of the load.
  const progress = useMotionValue(0);
  const orbitOffset = useTransform(progress, (p) => ORBIT_LEN * (1 - p));
  const ringOffset = useTransform(progress, (p) => DIAL_RING_C * (1 - p));

  // The parts that are not styles: rotations about the ring's centre, the
  // counter's digits, lit ticks and the progressbar's value.
  const shown = useRef({ percent: -1, lit: 0, orbitLit: 0 });
  useMotionValueEvent(progress, 'change', (p) => {
    appSignals.loadProgress = p;
    orbitHeadRef.current?.setAttribute('transform', `rotate(${(p * 360).toFixed(2)} ${ORBIT_C} ${ORBIT_C})`);
    headRef.current?.setAttribute('transform', `rotate(${(p * 360).toFixed(2)} ${DIAL_CENTER} ${DIAL_CENTER})`);
    const percent = Math.round(p * 100);
    if (percent !== shown.current.percent) {
      shown.current.percent = percent;
      if (counterRef.current) counterRef.current.textContent = String(percent).padStart(2, '0');
      rootRef.current?.setAttribute('aria-valuenow', String(percent));
    }
    const light = (group: SVGGElement | null, key: 'lit' | 'orbitLit') => {
      if (!group) return;
      const lit = Math.min(group.children.length, Math.floor(p * group.children.length + 0.001));
      while (shown.current[key] < lit) {
        group.children[shown.current[key]]?.classList.add('is-lit');
        shown.current[key] += 1;
      }
    };
    light(ticksRef.current, 'lit');
    light(orbitTicksRef.current, 'orbitLit');
  });

  // The frame drifts a little against the pointer, on a spring.
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const driftX = useSpring(pointerX, { stiffness: 60, damping: 18 });
  const driftY = useSpring(pointerY, { stiffness: 60, damping: 18 });
  const hudX = useTransform(driftX, (v) => v * -9);
  const hudY = useTransform(driftY, (v) => v * -6);

  // The dot field's spotlight follows the pointer on a spring; it opens on
  // the first move, where the pointer is.
  const spotX = useMotionValue(0);
  const spotY = useMotionValue(0);
  const spotR = useMotionValue(0);
  const spotXs = useSpring(spotX, { stiffness: 220, damping: 30 });
  const spotYs = useSpring(spotY, { stiffness: 220, damping: 30 });
  const spotStyle = {
    '--sx': useTransform(spotXs, (v) => `${v.toFixed(1)}px`),
    '--sy': useTransform(spotYs, (v) => `${v.toFixed(1)}px`),
    '--sr': useTransform(spotR, (v) => `${v.toFixed(1)}px`),
  } as unknown as MotionStyle;

  useEffect(() => {
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!finePointer || reduce) return undefined;
    let opened = false;
    const onMove = (e: PointerEvent) => {
      pointerX.set((e.clientX / window.innerWidth) * 2 - 1);
      pointerY.set((e.clientY / window.innerHeight) * 2 - 1);
      if (!opened) {
        opened = true;
        spotXs.jump(e.clientX);
        spotYs.jump(e.clientY);
        animate(spotR, SPOT_R, { duration: 0.6, ease: EASE_OUT });
      }
      spotX.set(e.clientX);
      spotY.set(e.clientY);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [pointerX, pointerY, spotX, spotY, spotXs, spotYs, spotR]);

  // The wave on the dot field: a ring of lit dots, its radius in px, that
  // runs out from the portrait at power-on and again as the ring locks,
  // fading as it nears the screen's corners.
  const wave = useMotionValue(0);
  const waveReach = useRef(1);
  const waveStyle = {
    '--wave': useTransform(wave, (v) => `${v.toFixed(1)}px`),
    opacity: useTransform(wave, (v) => {
      const t = v / waveReach.current;
      return t < 0.25 ? 1 : Math.max(0, 1 - (t - 0.25) / 0.75);
    }),
  } as unknown as MotionStyle;
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    waveReach.current = Math.hypot(window.innerWidth, window.innerHeight) * 0.8;
    wave.jump(0);
    const controls = animate(wave, waveReach.current, {
      duration: ready ? 1.4 : 1.9,
      delay: ready ? 0 : 0.18,
      ease: [0.3, 0.6, 0.4, 1],
    });
    return () => controls.stop();
  }, [ready, wave]);

  // The clock ticks on the second.
  useEffect(() => {
    if (!clockFormat) return;
    let timer = 0;
    const tick = () => {
      setClock(clockNow());
      timer = window.setTimeout(tick, 1000 - (Date.now() % 1000) + 5);
    };
    timer = window.setTimeout(tick, 1000 - (Date.now() % 1000) + 5);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let cancelled = false;
    const state: Loads = {
      fonts: false,
      page: document.readyState === 'complete',
      scene: appSignals.has('scene-settled'),
    };
    let fontsAt = Infinity;
    let value = 0;
    let shownStatus = '';
    let shownLoads = '';
    let frame = 0;
    let flyer: HTMLDivElement | null = null;
    let brand: HTMLElement | null = null;
    const timers: number[] = [];
    const start = performance.now();
    let last = start;

    // The backdrop glow is centred on the portrait.
    const centreOnStage = () => {
      const stage = stageRef.current?.getBoundingClientRect();
      if (!stage) return;
      root.style.setProperty('--cx', `${stage.left + stage.width / 2}px`);
      root.style.setProperty('--cy', `${stage.top + stage.height / 2}px`);
    };
    centreOnStage();
    window.addEventListener('resize', centreOnStage);

    const markFontsReady = () => {
      if (cancelled || state.fonts) return;
      state.fonts = true;
      fontsAt = performance.now();
      setFontsReady(true);
    };
    const fontSet = document.fonts;
    if (fontSet) {
      Promise.all([
        fontSet.load('400 48px Newsreader'),
        fontSet.load('500 16px "IBM Plex Sans"'),
        fontSet.load('500 16px "JetBrains Mono"'),
      ]).then(markFontsReady, markFontsReady);
    } else {
      markFontsReady();
    }
    // Never hold the name back for slow fonts.
    timers.push(window.setTimeout(markFontsReady, 700));

    const onLoad = () => {
      state.page = true;
    };
    window.addEventListener('load', onLoad);
    const offScene = appSignals.on('scene-settled', () => {
      state.scene = true;
    });

    // The monogram lifts out of its badge and lands on the navbar logo.
    const flyLogo = () => {
      const mark = markRef.current;
      brand = document.querySelector<HTMLElement>('[data-brand-logo]');
      if (reducedMotion || !mark || !brand) return;
      const from = mark.getBoundingClientRect();
      const box = brand.getBoundingClientRect();
      if (!from.width || !box.width) return;

      // The navbar image is object-contain in a square box: find the drawn logo.
      const aspect = from.width / from.height;
      const drawnW = Math.min(box.width, box.height * aspect);
      const scale = drawnW / from.width;
      const dx = box.left + box.width / 2 - (from.left + from.width / 2);
      const dy = box.top + box.height / 2 - (from.top + from.height / 2);

      // The flying copy is the splash's own drawing, already drawn in.
      flyer = document.createElement('div');
      flyer.className = 'splash-flyer';
      const drawing = mark.querySelector('svg')?.cloneNode(true) as SVGElement | undefined;
      if (drawing) {
        drawing.classList.add('is-still');
        flyer.appendChild(drawing);
      }
      Object.assign(flyer.style, {
        left: `${from.left}px`,
        top: `${from.top}px`,
        width: `${from.width}px`,
        height: `${from.height}px`,
      });
      document.body.appendChild(flyer);
      mark.style.visibility = 'hidden';
      brand.style.opacity = '0';

      const animation = flyer.animate(
        [
          { transform: 'translate(0, 0) scale(1)', filter: 'drop-shadow(0 6px 14px rgb(0 0 0 / 0.45))' },
          {
            offset: 0.3,
            transform: `translate(${dx * 0.08}px, ${dy * 0.08 - 14}px) scale(1.08)`,
            filter: 'brightness(1.25) drop-shadow(0 18px 26px rgb(0 0 0 / 0.5))',
          },
          {
            transform: `translate(${dx}px, ${dy}px) scale(${scale})`,
            filter: 'brightness(1) drop-shadow(0 4px 10px rgb(0 0 0 / 0.4))',
          },
        ],
        { duration: LOGO_FLIGHT_MS, easing: FLIGHT_EASING, fill: 'forwards' },
      );
      const landed = brand;
      animation.finished
        .catch(() => undefined)
        .then(() => {
          landed.style.opacity = '';
          flyer?.remove();
          flyer = null;
        });
    };

    // The name glides from the splash into the hero headline, which holds
    // the same words at their final place, and the two cross-fade there.
    const flyName = () => {
      const name = nameRef.current;
      const target = document.querySelector<HTMLElement>('[data-hero-name]');
      if (!name) return false;
      const from = name.getBoundingClientRect();
      const to = target?.getBoundingClientRect();
      const onScreen = to && to.width > 0 && to.bottom > 0 && to.top < window.innerHeight;
      if (!target || !to || !onScreen || !from.width) {
        name.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' });
        return false;
      }
      const scale = to.width / from.width;
      const dx = to.left + to.width / 2 - (from.left + from.width / 2);
      const dy = to.top + to.height / 2 - (from.top + from.height / 2);
      name.animate(
        [
          { transform: 'none', opacity: 1 },
          { opacity: 1, offset: 0.78 },
          { transform: `translate(${dx}px, ${dy}px) scale(${scale})`, opacity: 0 },
        ],
        { duration: NAME_FLIGHT_MS, easing: FLIGHT_EASING, fill: 'forwards' },
      );
      target.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 260,
        delay: NAME_FLIGHT_MS * 0.74,
        easing: 'ease-out',
        fill: 'backwards',
      });
      return true;
    };

    const reveal = () => {
      centreOnStage();
      // Everything that has a twin on the page goes to it: the monogram to
      // the navbar logo, the name to the hero headline, the portrait into the
      // hero (BrassSculpture listens for splash-reveal). The gauge is already
      // in the scroll gauge's place; ScrollDial takes over from it there.
      flyLogo();
      const nameFlew = !reducedMotion && flyName();
      if (document.querySelector('.scroll-dial') && dialRef.current) {
        dialRef.current.style.visibility = 'hidden';
      }
      appSignals.emit('splash-reveal');
      setPhase(reducedMotion ? 'fade' : 'exit');
      const finishIn = reducedMotion ? 380 : Math.max(REVEAL_MS, nameFlew ? NAME_FLIGHT_MS : 0) + 60;
      timers.push(window.setTimeout(() => onFinishRef.current(), finishIn));
    };

    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      const elapsed = now - start;

      const loaded = 0.12 + (state.fonts ? 0.2 : 0) + (state.page ? 0.28 : 0) + (state.scene ? 0.4 : 0);
      let target = Math.min(loaded, elapsed / MIN_DURATION);
      // Hold just short of full until the name has risen.
      if (now - fontsAt < NAME_RISE_MS) target = Math.min(target, 0.97);
      if (elapsed > MAX_WAIT) target = 1;
      value += (target - value) * (1 - Math.exp(-(reducedMotion ? 30 : 9) * dt));
      if (target >= 1 && 1 - value < 0.004) value = 1;
      progress.set(value);

      const loadsKey = `${+state.fonts}${+state.page}${+state.scene}`;
      if (loadsKey !== shownLoads) {
        shownLoads = loadsKey;
        setLoads({ ...state });
      }
      const text = statusFor(state, value);
      if (text !== shownStatus) {
        shownStatus = text;
        setStatus(text);
      }

      if (value >= 1) {
        // The ring locks, and a beat later everything moves.
        setReady(true);
        timers.push(window.setTimeout(reveal, reducedMotion ? 0 : READY_BEAT_MS));
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      timers.forEach((id) => window.clearTimeout(id));
      window.removeEventListener('load', onLoad);
      window.removeEventListener('resize', centreOnStage);
      offScene();
      if (flyer) {
        flyer.remove();
        if (brand) brand.style.opacity = '';
      }
    };
  }, [progress]);

  let charIndex = 0;

  return (
    <div
      ref={rootRef}
      className={[
        'splash',
        isDark ? 'splash--dark' : 'splash--light',
        fontsReady ? 'is-fonts-ready' : '',
        ready ? 'is-ready' : '',
        phase === 'exit' ? 'is-exiting' : '',
        phase === 'fade' ? 'is-fading' : '',
      ].join(' ')}
      role="progressbar"
      aria-label="Loading Ayush Raj's portfolio"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={0}
    >
      {/* Ink: shutters that lift on exit, and the glow, grain and dot grid
          over them. The sculpture's canvas sits above this, below the rest. */}
      <motion.div className="splash__backdrop" aria-hidden="true" initial="hidden" animate={phase} variants={backdropV}>
        {Array.from({ length: SHUTTERS }, (_, i) => (
          <motion.span key={i} className="splash__shutter" variants={shutterV} custom={Math.abs(i - (SHUTTERS - 1) / 2)} />
        ))}
        <motion.span className="splash__glow" variants={glowV}>
          <span className="splash__scan" />
        </motion.span>
        {/* The same dots lit red: in the wave, and around the pointer. */}
        <motion.span className="splash__lit-wrap" variants={litV}>
          <motion.span className="splash__lit splash__lit--wave" style={waveStyle} />
          <motion.span className="splash__lit splash__lit--spot" style={spotStyle} />
        </motion.span>
        <motion.span className="splash__boot" variants={bootV} />
        {/* Light flares behind the portrait as the ring locks. */}
        <motion.span
          className="splash__flash"
          initial={{ opacity: 0 }}
          animate={ready ? { opacity: [0, 1, 0] } : { opacity: 0 }}
          transition={{ duration: 1.1, times: [0, 0.16, 1], ease: 'easeOut' }}
        />
      </motion.div>

      {/* Instrument frame: corner brackets and readouts. */}
      <motion.div
        className="splash__hud"
        aria-hidden="true"
        initial="hidden"
        animate={phase}
        variants={hudV}
        style={{ x: hudX, y: hudY }}
      >
        <motion.span className="splash__corner splash__corner--tl" variants={cornerV} />
        <motion.span className="splash__corner splash__corner--tr" variants={cornerV} />
        <motion.span className="splash__corner splash__corner--br" variants={cornerV} />

        <div className="splash__meta splash__meta--tl">
          <span className="splash-mask">
            <motion.span variants={lineV}>
              <b>AR</b> / <DecodeText text="Portfolio" delay={250} />
            </motion.span>
          </span>
          <span className="splash-mask">
            <motion.span variants={lineV}>
              <DecodeText text="Greater Noida, IN" delay={380} />
            </motion.span>
          </span>
        </div>

        <div className="splash__meta splash__meta--tr">
          <span className="splash-mask">
            <motion.span variants={lineV}>
              <DecodeText text="Local time" delay={300} />
            </motion.span>
          </span>
          {clock && (
            <span className="splash-mask">
              <motion.span variants={lineV}>
                <b>
                  <Roll text={clock} />
                </b>{' '}
                IST
              </motion.span>
            </span>
          )}
        </div>

        <motion.div className="splash__count" variants={counterV}>
          <Counter progress={progress} />
        </motion.div>

        <motion.div className="splash__steps" variants={stepsV}>
          {STEPS.map((step, i) => (
            <Step key={step.key} index={i} label={step.label} done={loads[step.key]} />
          ))}
          <motion.div className="splash__segs" variants={stepV}>
            {Array.from({ length: SEGMENTS }, (_, i) => (
              <Segment key={i} index={i} progress={progress} />
            ))}
          </motion.div>
        </motion.div>
      </motion.div>

      <div className="splash__layer">
        {/* The portrait gathers here (drawn by BrassSculpture, which measures
            this box); the monogram sits as a badge on the ring's foot. */}
        <div ref={stageRef} className="splash__stage">
          <motion.svg
            className="splash__orbit"
            viewBox="0 0 200 200"
            aria-hidden="true"
            initial="hidden"
            animate={phase}
            variants={orbitV}
          >
            <defs>
              <linearGradient id="splash-orbit-brass" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" style={{ stopColor: 'var(--dial-brass-deep)' }} />
                <stop offset="50%" style={{ stopColor: 'var(--dial-brass-light)' }} />
                <stop offset="100%" style={{ stopColor: 'var(--dial-brass)' }} />
              </linearGradient>
            </defs>
            <g className="splash__orbit-spin">
              <circle cx={ORBIT_C} cy={ORBIT_C} r={ORBIT_R + 4.5} />
            </g>
            <motion.g ref={orbitTicksRef} className="splash__orbit-ticks" variants={ticksV}>
              {ORBIT_TICKS.map((tick, i) => (
                <motion.line
                  key={i}
                  className={tick.major ? 'is-major' : undefined}
                  variants={tickV}
                  x1={tick.x1}
                  y1={tick.y1}
                  x2={tick.x2}
                  y2={tick.y2}
                />
              ))}
            </motion.g>
            <motion.circle
              className="splash__orbit-track"
              variants={trackV}
              cx={ORBIT_C}
              cy={ORBIT_C}
              r={ORBIT_R}
              transform={`rotate(-90 ${ORBIT_C} ${ORBIT_C})`}
            />
            <motion.circle
              className="splash__orbit-arc"
              cx={ORBIT_C}
              cy={ORBIT_C}
              r={ORBIT_R}
              strokeDasharray={ORBIT_LEN}
              style={{ strokeDashoffset: orbitOffset }}
              transform={`rotate(-90 ${ORBIT_C} ${ORBIT_C})`}
            />
            {/* Two pulses run out from the ring as it locks. */}
            {[0, 0.16].map((delay) => (
              <motion.circle
                key={delay}
                className="splash__orbit-pulse"
                cx={ORBIT_C}
                cy={ORBIT_C}
                r={ORBIT_R}
                initial={{ opacity: 0, scale: 1 }}
                animate={ready ? { opacity: [0, 0.85, 0], scale: [1, 1.02, 1.26] } : { opacity: 0, scale: 1 }}
                transition={{ duration: 1, delay, times: [0, 0.12, 1], ease: EASE_OUT }}
              />
            ))}
            <g ref={orbitHeadRef} className="splash__orbit-head">
              <circle cx={ORBIT_C} cy={ORBIT_C - ORBIT_R} r={5} className="splash__orbit-glow" />
              <circle cx={ORBIT_C} cy={ORBIT_C - ORBIT_R} r={1.8} />
            </g>
          </motion.svg>
          <motion.div
            ref={markRef}
            className="splash__mark"
            initial="hidden"
            animate={ready ? 'lock' : 'show'}
            variants={markV}
          >
            <ARMark />
            <span
              className="splash__glint"
              aria-hidden="true"
              style={{ WebkitMaskImage: `url(${LOGO_SRC})`, maskImage: `url(${LOGO_SRC})` }}
            />
          </motion.div>
        </div>

        <div ref={nameRef} className="splash__name" aria-hidden="true">
          {NAME.map((word) => (
            <span key={word.text} className={word.accent ? 'splash__word splash__word--accent' : 'splash__word'}>
              {word.text.split('').map((char) => {
                const index = charIndex++;
                return (
                  <span key={index} className="splash__char-mask">
                    <motion.span
                      className="splash__char"
                      style={{ '--i': index } as React.CSSProperties}
                      custom={index}
                      variants={charV}
                      initial="hidden"
                      animate={fontsReady ? 'show' : 'hidden'}
                    >
                      {char}
                    </motion.span>
                  </span>
                );
              })}
            </span>
          ))}
        </div>

        <motion.p className="splash__role" aria-hidden="true" initial="hidden" animate={phase} variants={roleV}>
          <motion.span className="splash__rule splash__rule--l" variants={ruleV} style={{ originX: 1 }} />
          <span className="splash__role-text">
            <span className="splash-mask">
              <motion.span variants={roleWordV}>{ROLE[0]}</motion.span>
            </span>
            <motion.span className="splash__role-sep" variants={sepV}>
              ·
            </motion.span>
            <span className="splash-mask">
              <motion.span variants={roleWordV}>{ROLE[1]}</motion.span>
            </span>
          </span>
          <motion.span className="splash__rule splash__rule--r" variants={ruleV} style={{ originX: 0 }} />
        </motion.p>
      </div>

      {/* Load gauge, drawn exactly like the scroll gauge and in its place. */}
      <motion.div className="splash__gauge" aria-hidden="true" initial="hidden" animate={phase} variants={gaugeV}>
        <div ref={dialRef} className="splash__dial">
          <svg className="splash__dial-svg dial-svg" viewBox="0 0 240 240">
            <defs>
              <linearGradient id="splash-brass" x1="0" y1="0" x2="1" y2="1">
                {/* var() only works through style, not the stop-color attribute */}
                <stop offset="0%" style={{ stopColor: 'var(--dial-brass-deep)' }} />
                <stop offset="55%" style={{ stopColor: 'var(--dial-brass)' }} />
                <stop offset="100%" style={{ stopColor: 'var(--dial-brass-light)' }} />
              </linearGradient>
            </defs>
            <circle className="splash__face" cx={DIAL_CENTER} cy={DIAL_CENTER} r={116} />
            <g className="dial-orbit dial-orbit--outer">
              <circle cx={DIAL_CENTER} cy={DIAL_CENTER} r={124} />
            </g>
            <BezelTicks ref={ticksRef} className="dial-tick splash__tick" />
            <circle className="dial-track" cx={DIAL_CENTER} cy={DIAL_CENTER} r={DIAL_RING_R} />
            <motion.circle
              className="dial-ring"
              cx={DIAL_CENTER}
              cy={DIAL_CENTER}
              r={DIAL_RING_R}
              strokeDasharray={DIAL_RING_C}
              style={{ stroke: 'url(#splash-brass)', strokeDashoffset: ringOffset }}
              transform={`rotate(-90 ${DIAL_CENTER} ${DIAL_CENTER})`}
            />
            <g ref={headRef} className="dial-head">
              <circle className="dial-head-glow" cx={DIAL_CENTER} cy={DIAL_CENTER - DIAL_RING_R} r={7} />
              <circle className="dial-head-dot" cx={DIAL_CENTER} cy={DIAL_CENTER - DIAL_RING_R} r={2.6} />
            </g>
            <text
              ref={counterRef}
              className="splash__pct"
              x={DIAL_CENTER}
              y={DIAL_CENTER}
              textAnchor="middle"
              dominantBaseline="central"
            >
              00
            </text>
          </svg>
        </div>
        <motion.span className="splash__pill" variants={pillV}>
          <span className="splash__pill-dot" />
          <span className="splash__pill-text">
            <span className="splash__pill-sizer" aria-hidden="true">
              {STATUS_SIZER}
              <span className="splash__caret" />
            </span>
            <span className="splash__pill-status">
              <DecodeText text={status} />
              <span className="splash__caret" />
            </span>
          </span>
        </motion.span>
      </motion.div>
    </div>
  );
};
