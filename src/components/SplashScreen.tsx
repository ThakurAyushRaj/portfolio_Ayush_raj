import React, { useEffect, useRef, useState } from 'react';
import { appSignals } from '@/lib/appSignals';
import { BezelTicks, DIAL_CENTER, DIAL_RING_C, DIAL_RING_R } from '@/components/ui/DialBezel';

// The splash is where the brass is cast. In the middle, brass dust gathers
// into the armillary sphere in step with real load progress (fonts, the
// page's own load, the WebGL scene), with the monogram at its heart and the
// name decoding beneath. The load gauge already sits where the scroll gauge
// lives, bottom-left. When loading is done every piece goes to its place on
// the page: the sphere glides into the hero (BrassSculpture), the monogram to
// the navbar logo, the name into the headline, and the gauge simply becomes
// the scroll gauge (ScrollDial), while an iris opens from the sphere.
//
// It stays at least MIN_DURATION so the casting can be seen, and never longer
// than MAX_WAIT, even if something fails to load.
const MIN_DURATION = 1800;
const MAX_WAIT = 5000;
const REVEAL_MS = 1000;
const LOGO_FLIGHT_MS = 900;
const NAME_FLIGHT_MS = 1000;
const FLIGHT_EASING = 'cubic-bezier(0.65, 0, 0.25, 1)';

const NAME = [
  { text: 'Ayush', accent: false },
  { text: 'Raj', accent: true },
];
const LOGO_SRC = '/image_77dcd00e-removebg-preview.png';
const GLYPHS = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#%&<>/+=';

interface SplashScreenProps {
  isDark: boolean;
  onFinish: () => void;
}

// "Ready" waits for the gauge to fill, not just for the loads, since the
// gauge runs for at least MIN_DURATION.
const statusFor = (fonts: boolean, page: boolean, scene: boolean, progress: number) => {
  if (!fonts) return 'Loading type';
  if (!page) return 'Assembling interface';
  if (!scene || progress < 0.98) return 'Casting the brass';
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
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  const [fontsReady, setFontsReady] = useState(false);
  const [exit, setExit] = useState<'none' | 'iris' | 'fade'>('none');

  // Name decode: each letter cycles through glyphs, then locks in, left to right.
  useEffect(() => {
    const name = nameRef.current;
    if (!fontsReady || !name) return;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const chars = Array.from(name.querySelectorAll<HTMLElement>('.splash__char'));
    const start = performance.now();
    let frame = 0;
    let lastSwap = 0;
    const step = (now: number) => {
      const t = now - start;
      const swap = now - lastSwap > 55;
      if (swap) lastSwap = now;
      let done = true;
      chars.forEach((char, i) => {
        const lockAt = reducedMotion ? 0 : 320 + i * 85;
        if (t >= lockAt) {
          if (!char.classList.contains('is-locked')) char.classList.add('is-locked');
          return;
        }
        done = false;
        if (t > i * 30 && swap) {
          const glyph = char.querySelector<HTMLElement>('.splash__glyph');
          if (glyph) glyph.textContent = GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
          char.classList.add('is-scrambling');
        }
      });
      if (!done) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [fontsReady]);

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
    let page = document.readyState === 'complete';
    let scene = appSignals.has('scene-settled');
    let progress = 0;
    let shownPercent = -1;
    let shownStatus = '';
    let litTicks = 0;
    let frame = 0;
    let flyer: HTMLImageElement | null = null;
    let brand: HTMLElement | null = null;
    const timers: number[] = [];
    const start = performance.now();
    let last = start;

    // The iris and the backdrop glow are centred on the sphere.
    const centreOnStage = () => {
      const stage = stageRef.current?.getBoundingClientRect();
      if (!stage) return;
      root.style.setProperty('--cx', `${stage.left + stage.width / 2}px`);
      root.style.setProperty('--cy', `${stage.top + stage.height / 2}px`);
    };
    centreOnStage();
    window.addEventListener('resize', centreOnStage);

    const markFontsReady = () => {
      if (cancelled || fonts) return;
      fonts = true;
      setFontsReady(true);
    };
    const fontSet = document.fonts;
    if (fontSet) {
      Promise.all([
        fontSet.load('800 48px Outfit'),
        fontSet.load('500 16px Inter'),
        fontSet.load('500 16px "JetBrains Mono"'),
      ]).then(markFontsReady, markFontsReady);
    } else {
      markFontsReady();
    }
    // Never hold the name back for slow fonts.
    timers.push(window.setTimeout(markFontsReady, 1200));

    const onLoad = () => {
      page = true;
    };
    window.addEventListener('load', onLoad);
    const offScene = appSignals.on('scene-settled', () => {
      scene = true;
    });

    const render = () => {
      appSignals.loadProgress = progress;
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

      flyer = document.createElement('img');
      flyer.src = LOGO_SRC;
      flyer.alt = '';
      flyer.className = 'splash-flyer';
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
          { transform: 'translate(0, 0) scale(1)', filter: 'drop-shadow(0 6px 14px rgb(0 0 0 / 0.45))' },
          {
            offset: 0.3,
            transform: `translate(${dx * 0.08}px, ${dy * 0.08 - 14}px) scale(1.08)`,
            filter: 'drop-shadow(0 18px 26px rgb(0 0 0 / 0.5)) brightness(1.25)',
          },
          {
            transform: `translate(${dx}px, ${dy}px) scale(${scale})`,
            filter: 'drop-shadow(0 4px 10px rgb(0 0 0 / 0.4))',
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
        {/* The sphere gathers here (drawn by BrassSculpture, which measures
            this box); the monogram sits at its heart. */}
        <div ref={stageRef} className="splash__stage">
          <div ref={markRef} className="splash__mark">
            <img src={LOGO_SRC} alt="" draggable={false} />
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
                  <span key={index} className="splash__char">
                    <span className="splash__final">{char}</span>
                    <span className="splash__glyph" />
                  </span>
                );
              })}
            </span>
          ))}
        </div>

        <p className="splash__role" aria-hidden="true">
          <span className="splash__rule" />
          Software Development Engineer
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
