// The theme change: day turns to night over the whole page, or night to day.
//
//   1. The sky of the present theme comes over the page. Its sun (or moon)
//      flies out of the header's switch to its place in it, and the hills and
//      the sea rise below.
//   2. Out of sight the theme changes, while the wheel turns: the sun goes
//      down behind the sea, the sky turns to dusk, and the moon comes up on the
//      other side with the stars, its light on the water. Or the other way
//      round, from night to day. The view shifts a little meanwhile, the near
//      more than the far.
//   3. Chiku comes down through it on a parachute and says "Good night!" or
//      "Good morning!".
//   4. The new sky clears to the new page, the moon flies back into the switch,
//      and Chiku falls into the assistant's box (lib/chikuDrop.ts).
//
// Sun, moon, hills, sea and stars are pictures made of fine dots, drawn ahead
// by a worker (lib/skyArt.ts, lib/skyPlates.ts). Here each is a layer of its
// own that only moves, turns or fades, so it is the graphics card's work: while
// the page takes its new colours, a long job on a slow computer, the sky goes on
// without a stutter.
//
// This is a plain fixed overlay on purpose. The View Transitions API (the
// browser snapshots the whole page) crashed the tab in some browsers with the
// page's WebGL canvases. With reduced motion the theme simply changes.
// Styles: index.css, "Theme change".

import { dropChiku } from '@/lib/chikuDrop';
import { DAY, moonOf, NIGHT, RAYS, restIn, sunOf, TO_DAY, TO_NIGHT, VIEW } from '@/lib/sky';
import { measures } from '@/lib/skyArt';
import { prepareSky } from '@/lib/skyPlates';

// All times in ms from the press.
const COVERED = 340;
const TURN_FROM = 280;
const TURNED = 1130;
// Chiku comes while the wheel turns and speaks as it comes to rest, and the new sky clears once that is read.
const COMES = 300;
const THERE = 1180;
const SPEAKS = 900;
const CLEAR_FROM = 1660;
const CLEARING = 480;
/** The pictures are ready long before, as a rule. If not, the sky waits for them this long at the most, and then goes on without. */
const PATIENCE = 5000;

const SOFT = 'cubic-bezier(0.22, 1, 0.36, 1)';
const TURN = 'cubic-bezier(0.5, 0.05, 0.25, 1)';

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
  void play(apply, dark);
};

const play = async (apply: () => void, dark: boolean) => {
  const root = document.documentElement;
  const W = root.clientWidth;
  const H = window.innerHeight;
  const size = measures(W, H);
  const { orb } = size;
  const [was, will] = dark ? (['day', 'night'] as const) : (['night', 'day'] as const);

  const sky = document.createElement('div');
  sky.className = 'sky';
  sky.setAttribute('aria-hidden', 'true');
  const layer = (name: string, html = '', into: Element = sky) => {
    const node = document.createElement('div');
    node.className = `sky__${name}`;
    node.innerHTML = html;
    into.append(node);
    return node;
  };
  // The places of the pictures, empty until those are there.
  const places = new Map<string, Element>();
  const picture = (name: string, into: Element) => {
    const place = document.createElement('div');
    place.className = 'sky__art';
    into.append(place);
    places.set(name, place);
    return place;
  };

  const airWas = layer(`air sky__air--${was}`);
  const glow = layer('air sky__air--glow');
  const airWill = layer(`air sky__air--${will}`);
  const starry = layer('stars');
  picture('stars', starry);
  // Each of the two is a picture in the sky (i) and a small drawing in the switch (b).
  const orbOf = (time: 'day' | 'night', drawing: string) => `<div class="sky__orb is-${time}"><div><i></i><b><svg viewBox="-12 -12 24 24">${drawing}</svg></b></div></div>`;
  const wheel = layer('wheel', orbOf('day', `<path d="${RAYS}"/>${sunOf('sky-sun')}`) + orbOf('night', moonOf('sky-moon')));
  const [sun, moon] = [...wheel.querySelectorAll('.sky__orb > div')];
  picture('sun', sun.children[0]);
  picture('moon', moon.children[0]);
  const fall = layer('fall');
  const cloudy = layer('clouds');
  picture('clouds', cloudy);
  // The range behind and the one before it, each by day and by night.
  const ranges = ['far', 'near'].map((range) => {
    const node = layer('hills', '<div></div>');
    const [inWas, inWill] = [was, will].map((time) => picture(`hills-${time}-${range}`, node.children[0]));
    return { node, inWas, inWill };
  });
  const sea = layer('sea', `<b class="is-${was}"></b><b class="is-${will}"></b>`);
  const waves = [5, 6].map((seed) => picture(`waves-${seed}`, sea));
  const [wayWas, wayWill] = [was, will].map((time) => {
    const way = layer('way', '', sea);
    [2, 7].forEach((seed) => picture(`way-${time}-${seed}`, way));
    return way;
  });

  // The wheel stands on the horizon, a little to the left, as Chiku comes down on the right; its size follows the smaller side.
  const radius = Math.min(W * 0.4, H * 0.5);
  const middle = W * 0.45;
  Object.entries({ r: radius, orb, middle, sea: size.sea, hills: size.hills, wide: size.wide }).forEach(([name, value]) => sky.style.setProperty(`--${name}`, `${value}px`));
  // All that stands below the horizon comes up, and goes down again, by this much.
  const sunk = { transform: `translateY(${size.sea + size.hills}px)` };
  const up = { transform: 'none' };

  const run = (node: Element, frames: Keyframe[], from: number, to: number, easing = 'ease-in-out') =>
    node.animate(frames, { duration: to - from, delay: from, easing, fill: 'both' });
  const show = [{ opacity: 0 }, { opacity: 1 }];
  const hide = [{ opacity: 1 }, { opacity: 0 }];

  // Where the sun or the moon rests in the sky, and from there to its place in the switch.
  const restOf = (night: boolean) => {
    const angle = ((night ? NIGHT - 180 : DAY) * Math.PI) / 180;
    return { x: middle + radius * Math.sin(angle), y: H * 0.74 - radius * Math.cos(angle) };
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
  const [leaving, coming] = dark ? [sun, moon] : [moon, sun];
  // On the way the drawing turns into the picture, and back.
  const small = { opacity: 0, transform: 'scale(0.6)' };
  const large = { opacity: 1, transform: 'none' };
  wayWas.style.left = `${restOf(!dark).x - size.way / 2}px`;
  wayWill.style.left = `${restOf(dark).x - size.way / 2}px`;

  const later = [glow, airWill, starry, fall, cloudy, ranges[0].node, ranges[1].node, sea, coming] as HTMLElement[];
  later.forEach((node) => { node.style.visibility = 'hidden'; });
  document.body.append(sky);
  root.classList.add('sky-over');

  // 1. The present sky comes over the page, at once.
  const covered = run(airWas, show, 0, COVERED, 'ease-out');
  run(leaving, [{ transform: toSwitch(!dark) }, up], 0, 520, SOFT);
  // Rays belong to the small drawing only.
  const rays = sun.querySelector('path');
  if (rays && dark) run(rays, hide, 0, 200);

  // The rest as soon as there are the pictures. They are kept for the next time.
  const late = new Promise<null>((done) => setTimeout(done, PATIENCE, null));
  const plates = (await Promise.race([prepareSky(), late]))?.plates;
  plates?.forEach((canvas, name) => places.get(name)?.append(canvas));
  later.forEach((node) => { node.style.visibility = ''; });
  const chiku = dropChiku(sky, will, { from: COMES, there: THERE, speaks: SPEAKS });
  // Without its picture the sun or the moon stays the drawing.
  if (plates) {
    run(leaving.children[0], [small, { opacity: 1, offset: 0.4 }, large], 0, 260, 'ease-out');
    run(leaving.children[1], hide, 20, 170);
    run(coming.children[1], [{ opacity: 0 }, { opacity: 0 }], 0, 1);
  }
  [ranges[0].node, ranges[1].node, sea].forEach((node, i) => run(node, [sunk, up], 0, 660 - i * 70, SOFT));

  // 2. The wheel turns, and with it the sky.
  const start = dark ? DAY : NIGHT;
  // Small screens show the whole wheel: the one below waits until the land is up.
  run(coming, show, 500, 520);
  run(wheel, [{ transform: `rotate(${start}deg)` }, { transform: `rotate(${start + (dark ? TO_NIGHT : TO_DAY)}deg)` }], TURN_FROM, TURNED, TURN);
  run(coming.children[0], [{ transform: 'scale(0.9)' }, { transform: 'scale(1.05)', offset: 0.5 }, { transform: 'none' }], 700, CLEAR_FROM);
  run(glow, show, 360, 620);
  run(airWill, show, 600, 900);
  run(sea.children[1], show, 520, 900);
  ranges.forEach(({ inWas, inWill }) => {
    run(inWas, hide, 640, 940);
    run(inWill, show, 520, 860);
  });

  // The view goes along with the wheel all the while, what is near further than what is far.
  const whole = CLEAR_FROM + CLEARING;
  const side = dark ? 1 : -1;
  const across = (part: number) => `translateX(${(size.wide * part * side).toFixed(1)}px)`;
  ranges.forEach(({ node }, i) => {
    const share = 0.01 + i * 0.012;
    run(node.children[0], [{ transform: across(share) }, { transform: across(-share) }], 0, whole);
  });
  // Two pictures of the waves, against each other and by turns: the water is never still.
  waves.forEach((wave, i) => {
    const share = i ? -0.012 : 0.034;
    run(wave, (i ? [0.35, 1, 0.4, 1, 0.35, 0.9] : [1, 0.45, 1, 0.4, 1, 0.5]).map((opacity, k) => ({ opacity, transform: across(share * (1 - k / 2.5)) })), 0, whole, 'linear');
  });
  run(wayWas, [{ opacity: 0, transform: 'scaleX(0.4)' }, { opacity: 1, transform: 'none', offset: 0.55 }, { opacity: 0, transform: 'scaleX(0.7)' }], 160, 760);
  run(wayWill, [{ opacity: 0, transform: 'scaleX(0.25)' }, { opacity: 1, transform: 'none' }], 860, 1320, SOFT);
  [wayWas, wayWill].forEach((way) => [...way.children].forEach((light, i) => run(light, [0, 1, 0, 1, 0, 1, 0, 1].map((o) => ({ opacity: o === i ? 1 : 0.3 })), 0, whole, 'linear')));

  if (dark) {
    run(cloudy, [{ opacity: 0, transform: across(0.03) }, { opacity: 1, offset: 0.2 }, { opacity: 0.22, offset: 0.55 }, { opacity: 0.3, transform: across(-0.03) }], 0, whole);
    run(starry, [{ opacity: 0, transform: 'rotate(-13deg)' }, { opacity: 1, offset: 0.45 }, { opacity: 1, transform: 'none' }], 560, CLEAR_FROM, SOFT);
    run(fall, [{ opacity: 0, transform: 'rotate(-24deg) translateX(34vmin)' }, { opacity: 1, offset: 0.3 }, { opacity: 0, transform: 'rotate(-24deg) translateX(-34vmin)' }], 1020, 1500, 'ease-in');
  } else {
    fall.remove();
    run(cloudy, [{ opacity: 0, transform: across(0.03) }, { opacity: 0.3, offset: 0.15 }, { opacity: 0.3, offset: 0.35 }, { opacity: 1, offset: 0.6 }, { opacity: 1, transform: across(-0.03) }], 0, whole);
    run(starry, [{ opacity: 0, transform: 'none' }, { opacity: 1, offset: 0.4 }, { opacity: 0, transform: 'rotate(9deg)' }], 0, 760);
  }
  // The sun's rays turn as long as it is a drawing.
  run(sun.children[1].children[0], [{ transform: 'none' }, { transform: `rotate(${dark ? 90 : 180}deg)` }], 0, whole, 'linear');

  const finish = () => {
    sky.remove();
    running = false;
    const next = queued;
    queued = null;
    if (next && next.dark !== dark) runThemeTransition(next.apply, next.dark);
  };

  // The theme changes once nothing of the page shows. Colour transitions are
  // off for that moment, so what comes out from under the sky is final.
  const changed = covered.finished.catch(() => undefined).then(() => {
    chiku.leave();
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
  const rested = run(sky, [], 0, CLEAR_FROM);
  Promise.all([changed, rested.finished.catch(() => undefined)]).then(() => {
    [airWas, glow, wayWas, leaving, sea.children[0], ...ranges.map(({ inWas }) => inWas)].forEach((node) => node.remove());
    run(airWill, hide, 40, CLEARING);
    [ranges[0].node, ranges[1].node, sea].forEach((node, i) => run(node, [up, sunk], i * 30, CLEARING - 40 + i * 20, 'cubic-bezier(0.5, 0, 0.75, 0.4)'));
    run(wayWill, hide, 0, 160);
    run(starry, hide, 0, CLEARING * 0.8);
    run(cloudy, hide, 0, CLEARING * 0.8);
    if (plates) {
      run(coming.children[0], [large, small], 220, CLEARING + 40, 'ease-in');
      run(coming.children[1], show, 220, 440);
    }
    const home = run(coming, [up, { transform: toSwitch(dark) }], 0, CLEARING + 60, 'cubic-bezier(0.5, 0, 0.2, 1)')
      .finished.catch(() => undefined).then(() => {
        root.classList.remove('sky-over');
        wheel.remove();
      });
    Promise.all([home, chiku.fall()]).then(finish, finish);
  });
};
