// The theme change: the sky of the header's switch, over the whole page.
//
//   1. The sky of the present theme comes over the page. Its sun (or moon)
//      flies out of the switch to its place in it, and land rises below. The
//      sun is Chiku in dark glasses, and in the moon Chiku lies asleep.
//   2. Out of sight the theme changes, while the wheel turns: the sun goes
//      down behind the land, the sky burns out, and the moon comes up on the
//      other side with the stars; a lighthouse lights its lamp. Or the other
//      way round, from night to day.
//   3. There Chiku has a word: "Good night!" from the rocking moon, "Good
//      morning!" as the sun.
//   4. The new sky clears to the new page, and the moon flies back into the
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

import { CLOUD, DAY, NIGHT, RAYS, restIn, STAR, TO_DAY, TO_NIGHT, VIEW } from '@/lib/sky';

// All times in ms from the press.
const COVERED = 340;
const TURN_FROM = 280;
const TURNED = 1130;
// Chiku speaks as the wheel comes to rest, and the new sky clears once that is read.
const SPEAKS = 960;
const CLEAR_FROM = { day: 1560, night: 1660 };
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
const SAYS = { day: 'Good morning!', night: 'Good night!' };
const ZZ = '<svg viewBox="0 0 10 12"><path d="M1.500 2H8.500L1.500 10H8.500"/></svg>'.repeat(3);

/** Chiku as the sun or in the moon, as the switch has it (ui/ThemeToggle.tsx). */
const chiku = (as: 'sun' | 'moon') => `<svg viewBox="-12 -12 24 24">${document.querySelector(`.tt [data-chiku="${as}"]`)?.outerHTML ?? ''}</svg>`;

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
  const wheel = layer('wheel', `<div class="sky__orb"><div><svg viewBox="-12 -12 24 24"><path d="${RAYS}"/></svg><i>${chiku('sun')}</i></div></div><div class="sky__orb"><div><i>${chiku('moon')}</i></div></div>`);
  const landWas = layer('land', land(was));
  const beam = layer('beam');
  const landWill = layer('land', land(will));
  const zz = layer('zz', dark ? ZZ : '');
  const says = layer(`says is-${will}`, SAYS[will]);

  // The wheel stands on the horizon; its size follows the smaller side.
  const radius = Math.min(W * 0.4, H * 0.5);
  const orb = Math.max(136, Math.min(230, Math.min(W, H) * 0.34));
  sky.style.setProperty('--r', `${radius}px`);
  sky.style.setProperty('--orb', `${orb}px`);
  const landScale = Math.max(W / LAND.w, (H * 0.36) / LAND.h);
  beam.style.left = `${W / 2 + (LAND.lampX - LAND.w / 2) * landScale}px`;
  beam.style.top = `${H - (LAND.h - LAND.lampY) * landScale}px`;

  const run = (node: Element, frames: Keyframe[], from: number, to: number, easing = 'ease-in-out') =>
    node.animate(frames, { duration: to - from, delay: from, easing, fill: 'both' });
  const show = [{ opacity: 0 }, { opacity: 1 }];
  const hide = [{ opacity: 1 }, { opacity: 0 }];

  // Where the sun or the moon rests in the sky, and from there to its place in the switch.
  const restOf = (night: boolean) => {
    const angle = ((night ? NIGHT - 180 : DAY) * Math.PI) / 180;
    return { x: W / 2 + radius * Math.sin(angle), y: H * 0.74 - radius * Math.cos(angle) };
  };
  const box = pressedWindow();
  const toSwitch = (night: boolean) => {
    if (!box) return 'scale(0)';
    const inWindow = restIn(night);
    const inSky = restOf(night);
    const unit = Math.max(box.width / VIEW.w, box.height / VIEW.h);
    const x = box.left + box.width / 2 + (inWindow.x - VIEW.w / 2) * unit - inSky.x;
    const y = box.top + box.height / 2 + (inWindow.y - VIEW.h / 2) * unit - inSky.y;
    return `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${((unit * 24) / orb).toFixed(3)})`;
  };
  const [sun, moon] = [...wheel.querySelectorAll('.sky__orb > div')];
  const [leaving, coming] = dark ? [sun, moon] : [moon, sun];

  // What it says stands beside it, on a narrow screen below it.
  const rest = restOf(dark);
  const beside = W >= 640;
  says.classList.toggle('is-below', !beside);
  says.style.left = `${beside ? rest.x + orb * (dark ? 0.5 : 0.58) : rest.x}px`;
  says.style.top = `${beside ? rest.y - orb * 0.06 : rest.y + orb * 0.5}px`;
  zz.style.left = `${rest.x + orb * 0.42}px`;
  zz.style.top = `${rest.y - orb * 0.6}px`;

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

  // 3. Chiku is there: as the sun it nods and its rays turn, in the moon it is rocked.
  const spin = sun.querySelector('svg');
  if (spin) run(spin, [{ transform: 'none' }, { transform: `rotate(${dark ? 90 : 180}deg)` }], 0, CLEAR_FROM.day + CLEARING, 'linear');
  const face = coming.querySelector('i');
  if (face) {
    run(face, dark
      ? [{ transform: 'rotate(-16deg)' }, { transform: 'rotate(9deg)' }, { transform: 'rotate(-6deg)' }, { transform: 'none' }]
      : [{ transform: 'none' }, { transform: 'rotate(-13deg) scale(1.12)' }, { transform: 'rotate(11deg) scale(1.12)' }, { transform: 'none' }],
    dark ? 760 : SPEAKS, CLEAR_FROM[will]);
  }
  run(says, [{ opacity: 0, transform: 'scale(0.3) rotate(-10deg)' }, { opacity: 1, transform: 'none' }], SPEAKS, SPEAKS + 320, 'cubic-bezier(0.34, 1.6, 0.6, 1)');
  [...zz.children].forEach((z, i) => run(z, [{ opacity: 0, transform: 'translate(-60%, 90%) scale(0.5)' }, { opacity: 1, offset: 0.35 }, { opacity: 0, transform: 'translate(60%, -90%) scale(1.1)' }], SPEAKS + i * 230, SPEAKS + i * 230 + 900, 'ease-out'));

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

  // 4. The new sky clears, never before the page under it is ready.
  const rested = run(sky, [], 0, CLEAR_FROM[will]);
  Promise.all([changed, rested.finished.catch(() => undefined)]).then(() => {
    airWas.remove();
    glow.remove();
    landWas.remove();
    leaving.remove();
    zz.remove();
    run(says, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(0.7)' }], 0, 170, 'ease-in');
    run(airWill, hide, 40, CLEARING);
    run(landWill, [{ transform: 'none' }, { transform: 'translateY(101%)' }], 0, CLEARING, 'cubic-bezier(0.5, 0, 0.75, 0.4)');
    run(dark ? starry : cloudy, hide, 0, CLEARING * 0.8);
    run(coming, [{ transform: 'none' }, { transform: toSwitch(dark) }], 0, CLEARING + 60, 'cubic-bezier(0.5, 0, 0.2, 1)')
      .finished.catch(() => undefined).then(finish);
  });
};
