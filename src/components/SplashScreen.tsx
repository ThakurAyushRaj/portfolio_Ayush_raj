import React, { useEffect, useRef, useState } from 'react';
import { appSignals } from '@/lib/appSignals';
import { ARMark } from '@/components/ui/BrandMark';
import { BezelTicks, DIAL_CENTER, DIAL_RING_C, DIAL_RING_R } from '@/components/ui/DialBezel';

// The splash is where the brass is cast. In the middle, dust gathers into
// Ayush's portrait (after ReactHive's "Grain Dissolve" on 21st) in step with
// real load progress (fonts, the page's own load, the WebGL scene), inside a
// brass ring that fills with the same progress, with the monogram as a badge
// on the ring's foot and the name rising beneath. The load gauge already sits where the scroll gauge
// lives, bottom-left. When loading is done every piece goes to its place on
// the page: the sphere glides into the hero (BrassSculpture), the monogram to
// the navbar logo, the name into the headline, and the gauge simply becomes
// the scroll gauge (ScrollDial), while an iris opens from the ring's foot.
//
// It stays at least MIN_DURATION so the casting can be seen, and never longer
// than MAX_WAIT, even if something fails to load.
const MIN_DURATION = 1800;
const MAX_WAIT = 5000;
// How long the name takes to rise once the fonts are in (index.css,
// splash-char-in); the reveal waits for it so it never flies half-formed.
const NAME_RISE_MS = 1650;
const REVEAL_MS = 1000;
const LOGO_FLIGHT_MS = 900;
const NAME_FLIGHT_MS = 1000;
const FLIGHT_EASING = 'cubic-bezier(0.65, 0, 0.25, 1)';

const NAME = [
  { text: 'Ayush', accent: false },
  { text: 'Raj', accent: true },
];
// The monogram as a file, for the glint's mask (BrandMark.tsx draws it inline).
const LOGO_SRC = '/ar-mark.svg';
// The CV headline, in two parts so it can wrap between them on phones.
const ROLE = ['Full Stack Developer', 'AI Voice & CRM Systems'];

// The ring around the sphere: an SVG in a 200-unit box.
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

interface SplashScreenProps {
  isDark: boolean;
  onFinish: () => void;
}

// "Ready" waits for the gauge to fill, not just for the loads, since the
// gauge runs for at least MIN_DURATION.
const statusFor = (fonts: boolean, page: boolean, scene: boolean, progress: number) => {
  if (!fonts) return 'Loading type';
  if (!page) return 'Assembling interface';
  if (!scene || progress < 0.98) return 'Tuning the signal';
  return 'Ready';
};

export const SplashScreen: React.FC<SplashScreenProps> = ({ isDark, onFinish }) => {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const dialRef = useRef<HTMLDivElement | null>(null);
  const markRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<SVGCircleElement | null>(null);
  const headRef = useRef<SVGGElement | null>(null);
  const ticksRef = useRef<SVGGElement | null>(null);
  const counterRef = useRef<SVGTextElement | null>(null);
  const statusRef = useRef<HTMLSpanElement | null>(null);
  const nameRef = useRef<HTMLDivElement | null>(null);
  const orbitArcRef = useRef<SVGCircleElement | null>(null);
  const orbitHeadRef = useRef<SVGGElement | null>(null);
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  const [fontsReady, setFontsReady] = useState(false);
  const [exit, setExit] = useState<'none' | 'iris' | 'fade'>('none');

  useEffect(() => {
    const root = rootRef.current;
    const ring = ringRef.current;
    const head = headRef.current;
    const ticks = ticksRef.current;
    const counter = counterRef.current;
    const status = statusRef.current;
    if (!root || !ring || !head || !ticks || !counter || !status) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // The iris animates a registered custom property; without @property the
    // splash falls back to a plain fade.
    const canIris = !reducedMotion && typeof CSS !== 'undefined' && 'registerProperty' in CSS;

    let cancelled = false;
    let fonts = false;
    let fontsAt = Infinity;
    let page = document.readyState === 'complete';
    let scene = appSignals.has('scene-settled');
    let progress = 0;
    let shownPercent = -1;
    let shownStatus = '';
    let litTicks = 0;
    let frame = 0;
    let flyer: HTMLDivElement | null = null;
    let brand: HTMLElement | null = null;
    const timers: number[] = [];
    const start = performance.now();
    let last = start;

    // The backdrop glow is centred on the portrait; the iris opens from the
    // ring's foot (--iy, where the monogram badge sits), not over the face.
    const centreOnStage = () => {
      const stage = stageRef.current?.getBoundingClientRect();
      if (!stage) return;
      root.style.setProperty('--cx', `${stage.left + stage.width / 2}px`);
      root.style.setProperty('--cy', `${stage.top + stage.height / 2}px`);
      root.style.setProperty('--iy', `${stage.top + stage.height}px`);
    };
    centreOnStage();
    window.addEventListener('resize', centreOnStage);

    const markFontsReady = () => {
      if (cancelled || fonts) return;
      fonts = true;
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
      page = true;
    };
    window.addEventListener('load', onLoad);
    const offScene = appSignals.on('scene-settled', () => {
      scene = true;
    });

    const render = () => {
      appSignals.loadProgress = progress;
      orbitArcRef.current?.style.setProperty('stroke-dashoffset', String(ORBIT_LEN * (1 - progress)));
      orbitHeadRef.current?.setAttribute('transform', `rotate(${(progress * 360).toFixed(2)} ${ORBIT_C} ${ORBIT_C})`);
      ring.style.strokeDashoffset = String(DIAL_RING_C * (1 - progress));
      head.setAttribute('transform', `rotate(${(progress * 360).toFixed(2)} ${DIAL_CENTER} ${DIAL_CENTER})`);
      const percent = Math.round(progress * 100);
      if (percent !== shownPercent) {
        shownPercent = percent;
        counter.textContent = String(percent).padStart(2, '0');
        root.setAttribute('aria-valuenow', String(percent));
      }
      const text = statusFor(fonts, page, scene, progress);
      if (text !== shownStatus) {
        shownStatus = text;
        status.textContent = text;
      }
      const lit = Math.min(ticks.children.length, Math.floor(progress * ticks.children.length + 0.001));
      while (litTicks < lit) {
        ticks.children[litTicks]?.classList.add('is-lit');
        litTicks += 1;
      }
    };

    // The monogram lifts out of the sphere and lands on the navbar logo.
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
      // visibility, not opacity: the entrance animation's fill holds opacity.
      mark.style.visibility = 'hidden';
      brand.style.opacity = '0';

      const animation = flyer.animate(
        [
          {
            transform: 'translate(0, 0) scale(1)',
            filter: 'drop-shadow(0 6px 14px rgb(0 0 0 / 0.45))',
          },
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
      // the navbar logo, the name to the hero headline, the sphere into the
      // hero (BrassSculpture listens for splash-reveal). The gauge is already
      // in the scroll gauge's place; ScrollDial takes over from it there.
      flyLogo();
      const nameFlew = canIris && flyName();
      if (document.querySelector('.scroll-dial') && dialRef.current) {
        dialRef.current.style.visibility = 'hidden';
      }
      appSignals.emit('splash-reveal');
      setExit(canIris ? 'iris' : 'fade');
      const finishIn = canIris ? Math.max(REVEAL_MS, nameFlew ? NAME_FLIGHT_MS : 0) + 40 : 380;
      timers.push(window.setTimeout(() => onFinishRef.current(), finishIn));
    };

    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      const elapsed = now - start;

      const loaded = 0.12 + (fonts ? 0.2 : 0) + (page ? 0.28 : 0) + (scene ? 0.4 : 0);
      let target = Math.min(loaded, elapsed / MIN_DURATION);
      // Hold just short of full until the name has risen.
      if (now - fontsAt < NAME_RISE_MS) target = Math.min(target, 0.97);
      if (elapsed > MAX_WAIT) target = 1;
      progress += (target - progress) * (1 - Math.exp(-(reducedMotion ? 30 : 9) * dt));
      if (target >= 1 && 1 - progress < 0.004) progress = 1;
      render();

      if (progress >= 1) {
        // A beat on the finished sphere before it moves.
        timers.push(window.setTimeout(reveal, reducedMotion ? 0 : 260));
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
  }, []);

  let charIndex = 0;

  return (
    <div
      ref={rootRef}
      className={[
        'splash',
        isDark ? 'splash--dark' : 'splash--light',
        fontsReady ? 'is-fonts-ready' : '',
        exit === 'iris' ? 'is-revealing' : '',
        exit === 'fade' ? 'is-fading' : '',
      ].join(' ')}
      role="progressbar"
      aria-label="Loading Ayush Raj's portfolio"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={0}
    >
      {/* Ink backdrop: the only part the iris cuts away. The sculpture's
          canvas sits between it and the layers below while the splash is up. */}
      <div className="splash__backdrop" aria-hidden="true">
        <span className="splash__scan" />
      </div>

      <div className="splash__layer">
        {/* The portrait gathers here (drawn by BrassSculpture, which measures
            this box); the monogram sits as a badge on the ring's foot. */}
        <div ref={stageRef} className="splash__stage">
          {/* Brass ring that fills with the load, ticked like the gauge. */}
          <svg className="splash__orbit" viewBox="0 0 200 200" aria-hidden="true">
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
            <g className="splash__orbit-ticks">
              {ORBIT_TICKS.map((tick, i) => (
                <line key={i} className={tick.major ? 'is-major' : undefined} x1={tick.x1} y1={tick.y1} x2={tick.x2} y2={tick.y2} />
              ))}
            </g>
            <circle className="splash__orbit-track" cx={ORBIT_C} cy={ORBIT_C} r={ORBIT_R} />
            <circle
              ref={orbitArcRef}
              className="splash__orbit-arc"
              cx={ORBIT_C}
              cy={ORBIT_C}
              r={ORBIT_R}
              strokeDasharray={ORBIT_LEN}
              strokeDashoffset={ORBIT_LEN}
              transform={`rotate(-90 ${ORBIT_C} ${ORBIT_C})`}
            />
            <g ref={orbitHeadRef} className="splash__orbit-head">
              <circle cx={ORBIT_C} cy={ORBIT_C - ORBIT_R} r={5} className="splash__orbit-glow" />
              <circle cx={ORBIT_C} cy={ORBIT_C - ORBIT_R} r={1.8} />
            </g>
          </svg>
          <div ref={markRef} className="splash__mark">
            <ARMark />
            <span
              className="splash__glint"
              aria-hidden="true"
              style={{ WebkitMaskImage: `url(${LOGO_SRC})`, maskImage: `url(${LOGO_SRC})` }}
            />
          </div>
        </div>

        <div ref={nameRef} className="splash__name" aria-hidden="true">
          {NAME.map((word) => (
            <span key={word.text} className={word.accent ? 'splash__word splash__word--accent' : 'splash__word'}>
              {word.text.split('').map((char) => {
                const index = charIndex++;
                return (
                  <span key={index} className="splash__char" style={{ '--i': index } as React.CSSProperties}>
                    {char}
                  </span>
                );
              })}
            </span>
          ))}
        </div>

        <p className="splash__role" aria-hidden="true">
          <span className="splash__rule" />
          <span className="splash__role-text">
            <span>{ROLE[0]}</span>
            <span className="splash__role-sep">·</span>
            <span>{ROLE[1]}</span>
          </span>
          <span className="splash__rule" />
        </p>
      </div>

      {/* Load gauge, drawn exactly like the scroll gauge and in its place. */}
      <div className="splash__gauge" aria-hidden="true">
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
            <circle
              ref={ringRef}
              className="dial-ring"
              style={{ stroke: 'url(#splash-brass)' }}
              cx={DIAL_CENTER}
              cy={DIAL_CENTER}
              r={DIAL_RING_R}
              strokeDasharray={DIAL_RING_C}
              strokeDashoffset={DIAL_RING_C}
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
        <span className="splash__pill">
          <span className="splash__pill-dot" />
          <span ref={statusRef}>Loading type</span>
        </span>
      </div>
    </div>
  );
};
