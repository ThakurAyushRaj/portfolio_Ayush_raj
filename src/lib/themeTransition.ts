// The theme change: the sky of the header's switch, over the whole page.
//
//   1. The sky of the present theme comes over the page. Its sun (or moon)
//      flies out of the switch to its place in it, and land rises below.
//   2. Out of sight the theme changes, while the wheel turns: the sun goes
//      down behind the land, the sky burns out, and the moon comes up on the
//      other side with the stars; a lighthouse lights its lamp. Or the other
//      way round, from night to day.
//   3. The new sky clears to the new page, and the moon flies back into the
//      switch.
//
// Everything that moves is a layer of its own that only moves, turns or fades,
// so it is the graphics card's work: while the page takes its new colours, a
// long job on a slow computer, the sky goes on without a stutter.
//
// This is a plain fixed overlay on purpose. The View Transitions API (the
// browser snapshots the whole page) crashed the tab in some browsers with the
// page's WebGL canvases. With reduced motion the theme simply changes.
// Shapes: lib/sky.ts. Styles: index.css, "Theme change".

import { CLOUD, DAY, MOON, NIGHT, RAYS, restIn, STAR, SUN_RADIUS, TO_DAY, TO_NIGHT, VIEW } from '@/lib/sky';

// All times in ms from the press.
const COVERED = 340;
const TURN_FROM = 280;
const TURNED = 1130;
// The new sky clears as the wheel comes to rest; by night the beam goes round first.
const CLEAR_FROM = { day: 1000, night: 1140 };
const CLEARING = 480;

const SOFT = 'cubic-bezier(0.22, 1, 0.36, 1)';
const TURN = 'cubic-bezier(0.5, 0.05, 0.25, 1)';

// The land, drawn 1440 wide and 320 high; narrow screens show its middle.
const LAND = { w: 1440, h: 320, lampX: 880, lampY: 86 };
const land = (time: 'day' | 'night') => `<svg viewBox="0 0 ${LAND.w} ${LAND.h}" preserveAspectRatio="xMidYMax slice" class="is-${time}">
  <path class="sky__far" d="M0 150C160 90 300 70 470 110S760 190 930 120 1230 60 1440 130V320H0Z"/>
  <path class="sky__near" d="M0 236C180 176 360 192 540 228S800 262 890 206 1180 156 1440 220V320H0Z"/>
  <path class="sky__tower" d="M864 216L869 100H891L896 216Z"/><path class="sky__band" d="M867.200 142H892.800L894 170H866Z"/>
  <path class="sky__lamp" d="M870 74h20v22h-20z"/><path class="sky__cap" d="M864 102v-7h32v7zM866 75l14-17 14 17z"/></svg>`;
const SUN = `<svg viewBox="-12 -12 24 24"><path d="${RAYS}" stroke="#c4301c" stroke-width="1.6" stroke-linecap="round"/><circle r="${SUN_RADIUS}" fill="#c4301c"/></svg>`;
const MOON_SVG = `<svg viewBox="-12 -12 24 24"><path transform="scale(0.86)" d="${MOON}" fill="#e2452f"/></svg>`;

const stars = () =>
  `<svg width="100%" height="100%">${Array.from({ length: 34 }, (_, i) => {
    const size = 4 + Math.random() * (i % 5 ? 6 : 16);
    return `<svg x="${(Math.random() * 98).toFixed(1)}%" y="${(Math.random() * 92).toFixed(1)}%" width="${size}" height="${size}" viewBox="0 0 24 24"><path d="${STAR}" fill="${i % 6 ? '#f1efec' : '#e0563f'}"/></svg>`;
  }).join('')}</svg>`;
const clouds = () =>
  [[14, 24, 150], [66, 14, 210], [82, 38, 110]]
    .map(([x, y, w]) => `<svg viewBox="0 0 64 40" style="left:${x}%;top:${y}%;width:min(${w}px,${w / 6}vw)"><path d="${CLOUD}" fill="#fff"/></svg>`)
    .join('');

let lastPress = { x: -1, y: -1 };
if (typeof window !== 'undefined') {
  window.addEventListener('pointerdown', (event) => { lastPress = { x: event.clientX, y: event.clientY }; }, { capture: true, passive: true });
}

/** The window of the switch that was pressed; the phone menu has one of its own. */
const pressedWindow = () => {
  const boxes = [...document.querySelectorAll('.tt__window')].map((view) => view.getBoundingClientRect()).filter((box) => box.width > 0);
  return boxes.find((box) => lastPress.x >= box.left && lastPress.x <= box.right && lastPress.y >= box.top && lastPress.y <= box.bottom) ?? boxes[0];
};

let running = false;
let queued: { apply: () => void; dark: boolean } | null = null;

/**
 * Changes the theme under the sky. `apply` updates the page to the new theme,
 * `dark` is the theme it changes to. Pressed again meanwhile, it runs once
 * more afterwards.
 */
export const runThemeTransition = (apply: () => void, dark: boolean) => {
  if (running) {
    queued = { apply, dark };
    return;
  }
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !document.body.animate) {
    apply();
    return;
  }
  running = true;
  const root = document.documentElement;
  const W = root.clientWidth;
  const H = window.innerHeight;

  const sky = document.createElement('div');
  sky.className = 'sky';
  sky.setAttribute('aria-hidden', 'true');
  const layer = (name: string, html = '') => {
    const node = document.createElement('div');
    node.className = `sky__${name}`;
    node.innerHTML = html;
    sky.append(node);
    return node;
  };
  const [was, will] = dark ? (['day', 'night'] as const) : (['night', 'day'] as const);

  const airWas = layer(`air sky__air--${was}`);
  const glow = layer('air sky__air--glow');
  const airWill = layer(`air sky__air--${will}`);
  const starry = layer('stars', stars());
  const cloudy = layer('clouds', clouds());
  const wheel = layer('wheel', `<div class="sky__orb"><div>${SUN}</div></div><div class="sky__orb"><div>${MOON_SVG}</div></div>`);
  const landWas = layer('land', land(was));
  const beam = layer('beam');
  const landWill = layer('land', land(will));

  // The wheel stands on the horizon; its size follows the smaller side.
  const radius = Math.min(W * 0.4, H * 0.5);
  const orb = Math.max(84, Math.min(148, Math.min(W, H) * 0.17));
  sky.style.setProperty('--r', `${radius}px`);
  sky.style.setProperty('--orb', `${orb}px`);
  const landScale = Math.max(W / LAND.w, (H * 0.36) / LAND.h);
  beam.style.left = `${W / 2 + (LAND.lampX - LAND.w / 2) * landScale}px`;
  beam.style.top = `${H - (LAND.h - LAND.lampY) * landScale}px`;

  const run = (node: Element, frames: Keyframe[], from: number, to: number, easing = 'ease-in-out') =>
    node.animate(frames, { duration: to - from, delay: from, easing, fill: 'both' });
  const show = [{ opacity: 0 }, { opacity: 1 }];
  const hide = [{ opacity: 1 }, { opacity: 0 }];

  // From its place in the sky to its place in the switch, for the sun or the moon.
  const box = pressedWindow();
  const toSwitch = (night: boolean) => {
    if (!box) return 'scale(0)';
    const angle = ((night ? NIGHT - 180 : DAY) * Math.PI) / 180;
    const inWindow = restIn(night);
    const unit = Math.max(box.width / VIEW.w, box.height / VIEW.h);
    const x = box.left + box.width / 2 + (inWindow.x - VIEW.w / 2) * unit - (W / 2 + radius * Math.sin(angle));
    const y = box.top + box.height / 2 + (inWindow.y - VIEW.h / 2) * unit - (H * 0.74 - radius * Math.cos(angle));
    return `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${((unit * 24) / orb).toFixed(3)})`;
  };
  const [sun, moon] = [...wheel.querySelectorAll('.sky__orb > div')];
  const [leaving, coming] = dark ? [sun, moon] : [moon, sun];

  document.body.append(sky);
  root.classList.add('sky-over');

  // 1. The present sky comes over the page.
  const covered = run(airWas, show, 0, COVERED, 'ease-out');
  run(leaving, [{ transform: toSwitch(!dark) }, { transform: 'none' }], 0, 520, SOFT);
  run(landWas, [{ transform: 'translateY(101%)' }, { transform: 'none' }], 0, 520, SOFT);

  // 2. The wheel turns, and with it the sky.
  const start = dark ? DAY : NIGHT;
  // Small screens show the whole wheel: the one below waits until the land is up.
  run(coming, [{ opacity: 0 }, { opacity: 1 }], 500, 520);
  run(wheel, [{ transform: `rotate(${start}deg)` }, { transform: `rotate(${start + (dark ? TO_NIGHT : TO_DAY)}deg)` }], TURN_FROM, TURNED, TURN);
  run(glow, show, 360, 620);
  run(airWill, show, 600, 900);
  run(landWill, show, 520, 860);
  if (dark) {
    run(cloudy, [{ opacity: 0, transform: 'none' }, { opacity: 0.9, offset: 0.45 }, { opacity: 0, transform: 'translateX(-7vw)' }], 0, 760);
    run(starry, [{ opacity: 0, transform: 'scale(1.12)' }, { opacity: 1, transform: 'none' }], 660, 1080, SOFT);
    run(beam, [
      { opacity: 0, transform: 'rotate(3deg) scaleX(0.05)' },
      { opacity: 0.85, transform: 'rotate(3deg) scaleX(1)', offset: 0.4 },
      { opacity: 0.3, transform: 'rotate(3deg) scaleX(0)', offset: 0.68 },
      { opacity: 0, transform: 'rotate(3deg) scaleX(-0.8)' },
    ], 800, 1500);
  } else {
    beam.remove();
    run(starry, [{ opacity: 0 }, { opacity: 1, offset: 0.45 }, { opacity: 0, transform: 'scale(1.08)' }], 0, 640);
    run(cloudy, [{ opacity: 0, transform: 'translateX(5vw)' }, { opacity: 0.9, transform: 'none' }], 760, 1130, SOFT);
  }

  const finish = () => {
    root.classList.remove('sky-over');
    sky.remove();
    running = false;
    const next = queued;
    queued = null;
    if (next && next.dark !== dark) runThemeTransition(next.apply, next.dark);
  };

  // The theme changes once nothing of the page shows. Colour transitions are
  // off for that moment, so what comes out from under the sky is final.
  const changed = covered.finished.catch(() => undefined).then(() => {
    root.classList.add('theme-switching');
    apply();
    // Two frames, not one: this runs in a frame's animation step, so a single
    // requestAnimationFrame would still land before that frame's style pass.
    return new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => {
      root.classList.remove('theme-switching');
      done();
    })));
  });

  // 3. The new sky clears, never before the page under it is ready.
  const rested = run(sky, [], 0, CLEAR_FROM[will]);
  Promise.all([changed, rested.finished.catch(() => undefined)]).then(() => {
    airWas.remove();
    glow.remove();
    landWas.remove();
    leaving.remove();
    run(airWill, hide, 40, CLEARING);
    run(landWill, [{ transform: 'none' }, { transform: 'translateY(101%)' }], 0, CLEARING, 'cubic-bezier(0.5, 0, 0.75, 0.4)');
    run(dark ? starry : cloudy, hide, 0, CLEARING * 0.8);
    run(coming, [{ transform: 'none' }, { transform: toSwitch(dark) }], 0, CLEARING + 60, 'cubic-bezier(0.5, 0, 0.2, 1)')
      .finished.catch(() => undefined).then(finish);
  });
};
