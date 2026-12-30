// The theme change: day turns to night over the whole page, or night to day.
//
//   1. The sky of the present theme comes over the page. Its sun (or moon)
//      flies out of the header's switch to its place in it, and the hills and
//      the sea rise below.
//   2. Out of sight the theme changes, and evening comes: the sun goes down, the
//      sky, the hills and the water turn to rose, birds fly home across it. It
//      lingers on the horizon, dusk follows, then the moon comes up on the other
//      side with the stars. From night to day it is morning in between: the moon
//      sets, the first light comes up behind the hills, the sun rises out of the
//      mist over the water, and then it is day.
//   3. Chiku comes down through it on a parachute, grows tired or wakes up with
//      the hour, and waves "Good night!" or "Good morning!".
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
import { nextFrame, restyle } from '@/lib/offscreenSections';
import { DAY, moonOf, NIGHT, RAYS, restIn, sunOf, VIEW } from '@/lib/sky';
import { measures } from '@/lib/skyArt';
import { prepareSky } from '@/lib/skyPlates';
import { setPageHeld } from '@/lib/viewport';

// All times in ms from the press.
const COVERED = 340;
// What is drawn on the page behind it starts again a little before it is seen.
const WAKES = 2360;
// Chiku comes with the evening (or the morning), and the new sky clears once what it says is read.
const COMES = 520;
const THERE = 1760;
const SPEAKS = 1860;
const CLEAR_FROM = 2600;
const CLEARING = 480;
/**
 * The way through the evening and through the morning: when each sky comes in,
 * and how far the wheel has turned by when. The sun stands on the horizon at 84
 * degrees either side of its top, and is slowest there.
 */
const HOURS = {
  evening: {
    skies: { evening: [430, 930], dusk: [1120, 1560], night: [1640, 2120] },
    wheel: [[240, DAY], [1000, 62], [1500, 79], [2280, NIGHT]],
  },
  morning: {
    skies: { dawn: [380, 860], sunrise: [980, 1440], day: [1620, 2120] },
    wheel: [[240, NIGHT], [900, 266], [1480, 291], [2280, DAY + 360]],
  },
} as const;
/** The pictures are ready long before, as a rule. If not, the sky waits for them this long at the most, and then goes on without. */
const PATIENCE = 5000;

const SOFT = 'cubic-bezier(0.22, 1, 0.36, 1)';

/** One smooth movement through points of [time, value], at rest at both ends and never beyond them. */
const glide = (points: readonly (readonly [number, number])[]) => {
  const steep = points.slice(1).map(([t, v], i) => (v - points[i][1]) / (t - points[i][0]));
  const speed = points.map((_, i) => (i && i < steep.length ? (2 * steep[i - 1] * steep[i]) / (steep[i - 1] + steep[i]) : 0));
  return (t: number) => {
    const i = Math.max(0, points.findIndex(([end]) => t <= end) - 1);
    const [[from, a], [to, b]] = [points[i], points[i + 1]];
    const long = to - from;
    const u = Math.min(1, Math.max(0, (t - from) / long));
    return a + (b - a) * u * u * (3 - 2 * u) + long * u * (1 - u) * (speed[i] * (1 - u) - speed[i + 1] * u);
  };
};

/** A few birds far away, each with its place in the flock and its size. */
const FLOCK = [[0, 0, 1], [-27, 12, 0.86], [-49, 27, 0.9], [29, 15, 0.8], [56, 26, 0.92], [-76, 39, 0.72], [86, 42, 0.7]];
const BIRD = '<svg viewBox="-12 -6 24 10"><path d="M0-1C-3-4-7-5-11.500-3.200-7.500-3.400-3.800-1.800-1.100 1L0 2.200 1.100 1C3.800-1.800 7.500-3.400 11.500-3.200 7-5 3-4 0-1Z"/></svg>';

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
    void restyle(apply);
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

  const { skies, wheel: turning } = HOURS[dark ? 'evening' : 'morning'];
  const between = dark ? 'evening' : 'sunrise';
  const airWas = layer(`air sky__air--${was}`);
  // The skies one over the other, the new theme's on top.
  const airs = Object.entries(skies).map(([name, [from, to]]) => ({ node: layer(`air sky__air--${name}`), from, to }));
  const airWill = airs[2].node;
  const starry = layer('stars');
  picture('stars', starry);
  const flare = layer(`flare is-${between}`);
  // Each of the two is a picture in the sky (i) and a small drawing in the switch (b).
  const orbOf = (time: 'day' | 'night', drawing: string) => `<div class="sky__orb is-${time}"><div><i></i><b><svg viewBox="-12 -12 24 24">${drawing}</svg></b></div></div>`;
  const wheel = layer('wheel', orbOf('day', `<path d="${RAYS}"/>${sunOf('sky-sun')}`) + orbOf('night', moonOf('sky-moon')));
  const [sun, moon] = [...wheel.querySelectorAll('.sky__orb > div')];
  picture('sun', sun.children[0]);
  picture('moon', moon.children[0]);
  const fall = layer('fall');
  const cloudy = layer('clouds');
  picture('clouds', cloudy);
  const birds = layer(`birds is-${between}`, FLOCK.map(([x, y, s], i) => `<i style="left:${x}px;top:${y}px;scale:${s};animation-delay:${-i * 0.13}s">${BIRD}</i>`).join(''));
  // The range behind and the one before it, each by day, in the low sun and by night.
  const ranges = ['far', 'near'].map((range) => {
    const node = layer('hills', '<div></div>');
    const [inWas, inLow, inWill] = [was, 'low', will].map((time) => picture(`hills-${time}-${range}`, node.children[0]));
    return { node, inWas, inLow, inWill };
  });
  const sea = layer('sea', `<b class="is-${was}"></b><b class="is-${between}"></b><b class="is-${will}"></b>`);
  const waves = [5, 6].map((seed) => picture(`waves-${seed}`, sea));
  const [wayWas, wayWill] = [was, will].map((time) => {
    const way = layer('way', '', sea);
    [2, 7].forEach((seed) => picture(`way-${time}-${seed}`, way));
    return way;
  });
  const mist = layer('mist');

  // The wheel stands on the horizon, a little to the left, as Chiku comes down on the right; its size follows the smaller side.
  const radius = Math.min(W * 0.4, H * 0.5);
  const middle = W * (W < 640 ? 0.41 : 0.45);
  Object.entries({ r: radius, orb, middle, sea: size.sea, hills: size.hills, wide: size.wide, way: size.way }).forEach(([name, value]) => sky.style.setProperty(`--${name}`, `${value}px`));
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

  const later = [...airs.map(({ node }) => node), starry, flare, fall, cloudy, birds, ranges[0].node, ranges[1].node, sea, mist, coming] as HTMLElement[];
  later.forEach((node) => { node.style.visibility = 'hidden'; });
  document.body.append(sky);
  root.classList.add('sky-over');
  // What is drawn all the time on the page behind it rests.
  setPageHeld(true);

  // 1. The present sky comes over the page, at once.
  const covered = run(airWas, show, 0, COVERED, 'ease-out');
  run(leaving, [{ transform: toSwitch(!dark) }, up], 0, 520, SOFT);
  // Rays belong to the small drawing only.
  const rays = sun.querySelector('path');
  if (rays && dark) run(rays, hide, 0, 200);

  // The rest from the next picture on, and as soon as there are the plates. They are kept for the next time.
  await nextFrame();
  const late = new Promise<null>((done) => setTimeout(done, PATIENCE, null));
  const plates = (await Promise.race([prepareSky(), late]))?.plates;
  const hang = (name: string) => { const canvas = plates?.get(name); if (canvas) places.get(name)?.append(canvas); };
  // Two a frame, as each goes to the graphics card when it is hung up or shown; what is seen at once comes first.
  // A computer too slow for that gets all that is left after a moment.
  const inSight = (name: string) => name.includes(was) || name.startsWith('waves') || (dark ? ['sun', 'clouds'] : ['moon', 'stars']).includes(name);
  const names = [...places.keys()];
  const bare = (node: HTMLElement) => { node.style.visibility = ''; };
  const first = [ranges[0].node, ranges[1].node, sea, dark ? cloudy : starry] as HTMLElement[];
  const chiku = dropChiku(sky, will, { from: COMES, there: THERE, speaks: SPEAKS });
  const hanging = (these: string[]) => these.map((name) => () => hang(name));
  const baring = (these: HTMLElement[]) => these.map((node) => () => bare(node));
  const rest = [...baring(first), ...hanging(names.filter(inSight)), ...baring(later.filter((node) => !first.includes(node))), ...baring(chiku.parts), ...hanging(names.filter((name) => !inSight(name)))];
  void (async () => {
    const start = performance.now();
    while (rest.length) {
      rest.splice(0, performance.now() - start < 300 ? 2 : rest.length).forEach((bring) => bring());
      await nextFrame();
    }
  })();
  // Without its picture the sun or the moon stays the drawing.
  if (plates) {
    run(leaving.children[0], [small, { opacity: 1, offset: 0.4 }, large], 0, 260, 'ease-out');
    run(leaving.children[1], hide, 20, 170);
    run(coming.children[1], [{ opacity: 0 }, { opacity: 0 }], 0, 1);
  }
  [ranges[0].node, ranges[1].node, sea].forEach((node, i) => run(node, [sunk, up], 0, 660 - i * 70, SOFT));

  // 2. The wheel turns, and with it the sky and all that stands in its light.
  const angleAt = glide(turning);
  const [turns, turned] = [turning[0][0], turning[3][0]];
  const steps = Array.from({ length: 73 }, (_, i) => angleAt(turns + ((turned - turns) * i) / 72));
  run(wheel, steps.map((angle) => ({ transform: `rotate(${angle.toFixed(2)}deg)` })), turns, turned, 'linear');
  // Small screens show the whole wheel: the one below waits until the land is up.
  run(coming, show, 600, 620);
  run(coming.children[0], [{ transform: 'scale(1.12)' }, { transform: 'scale(1.12)', offset: 0.3 }, { transform: 'none' }], 700, CLEAR_FROM);
  // Its light on the water goes along below it: widest and brightest with the sun or the moon just over the horizon, gone with it.
  const horizon = (H * 0.05) / radius;
  [{ way: dark ? wayWas : wayWill, half: 0 }, { way: dark ? wayWill : wayWas, half: 180 }].forEach(({ way, half }) => {
    run(way, steps.map((angle) => {
      const at = ((angle - half) * Math.PI) / 180;
      const over = Math.cos(at) - horizon;
      return { opacity: Math.min(1, Math.max(0, (over + 0.3) / 0.4)).toFixed(3), transform: `translateX(${(middle + radius * Math.sin(at)).toFixed(1)}px) scaleX(${(1.25 - 0.3 * Math.min(1, Math.max(0, over))).toFixed(3)})` };
    }), turns, turned, 'linear');
  });
  airs.forEach(({ node, from, to }) => run(node, show, from, to));
  const [low, middling, full] = airs;
  // The water is never brighter than the sky over it.
  const shining = dark ? low : middling;
  run(sea.children[1], show, shining.from, shining.to);
  run(sea.children[2], show, full.from - (dark ? 380 : 0), full.to);
  ranges.forEach(({ inWas, inLow, inWill }) => {
    const all = full.to + 100 - low.from;
    run(inLow, [{ opacity: 0 }, { opacity: 1, offset: (low.to - low.from) / all }, { opacity: 1, offset: (full.from + 200 - low.from) / all }, { opacity: 0 }], low.from, full.to + 100, 'linear');
    run(inWas, hide, low.from + 200, low.to + 100);
    run(inWill, show, full.from, full.to);
  });
  // The glow behind the hills where the sun goes down or comes up.
  flare.style.left = `${middle + radius * (dark ? 0.95 : -0.95)}px`;
  run(flare, [{ opacity: 0, transform: 'scale(0.6)' }, { opacity: 1, transform: 'none', offset: 0.45 }, { opacity: 1, offset: 0.6 }, { opacity: 0, transform: 'scale(1.15)' }], low.from, full.to);
  // Home in the evening, out in the morning.
  run(birds, [{ opacity: 0, transform: `translate(${W * (dark ? 0.2 : 0.3)}px, ${H * (dark ? 0.24 : 0.5)}px) scale(0.9)` }, { opacity: 1, offset: 0.2 }, { opacity: 1, offset: 0.75 }, { opacity: 0, transform: `translate(${W * (dark ? 0.66 : 0.74)}px, ${H * (dark ? 0.4 : 0.2)}px) scale(${dark ? 0.55 : 1.1})` }], low.from + 150, full.to + (dark ? 0 : 350), 'linear');
  if (dark) mist.remove();
  else run(mist, [{ opacity: 0, transform: 'translate(-3%, 20%)' }, { opacity: 1, offset: 0.4 }, { opacity: 0.9, offset: 0.6 }, { opacity: 0, transform: 'translate(3%, -45%)' }], low.from + 200, CLEAR_FROM);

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
    run(wave, [1, 0.42, 1, 0.4, 1, 0.45, 1, 0.5].map((o, k) => ({ opacity: i ? 1.4 - o : o, transform: across(share * (1 - k / 3.5)) })), 0, whole, 'linear');
  });
  [wayWas, wayWill].forEach((way) => [...way.children].forEach((light, i) => run(light, [0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1].map((o) => ({ opacity: o === i ? 1 : 0.3 })), 0, whole, 'linear')));

  if (dark) {
    run(cloudy, [{ opacity: 0, transform: across(0.035) }, { opacity: 1, offset: 0.16 }, { opacity: 1, offset: 0.5 }, { opacity: 0.22, offset: 0.7 }, { opacity: 0.3, transform: across(-0.035) }], 0, whole);
    run(starry, [{ opacity: 0, transform: 'rotate(-13deg)' }, { opacity: 1, offset: 0.6 }, { opacity: 1, transform: 'none' }], 1450, CLEAR_FROM, SOFT);
    run(fall, [{ opacity: 0, transform: 'rotate(-24deg) translateX(34vmin)' }, { opacity: 1, offset: 0.3 }, { opacity: 0, transform: 'rotate(-24deg) translateX(-34vmin)' }], 2060, 2500, 'ease-in');
  } else {
    fall.remove();
    run(cloudy, [{ opacity: 0, transform: across(0.035) }, { opacity: 0.3, offset: 0.12 }, { opacity: 0.4, offset: 0.25 }, { opacity: 1, offset: 0.5 }, { opacity: 1, transform: across(-0.035) }], 0, whole);
    run(starry, [{ opacity: 0, transform: 'none' }, { opacity: 1, offset: 0.35 }, { opacity: 0, transform: 'rotate(9deg)' }], 0, 940);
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

  // The theme changes once nothing of the page shows.
  const rested = run(sky, [], 0, CLEAR_FROM).finished.catch(() => undefined);
  const changed = covered.finished.catch(() => undefined).then(() => {
    chiku.leave();
    return restyle(apply, rested);
  });
  void Promise.all([changed, run(sky, [], 0, WAKES).finished.catch(() => undefined)]).then(() => setPageHeld(false));

  // 4. The new sky clears, never before the page under it is ready.
  Promise.all([changed, rested]).then(() => {
    [airWas, airs[0].node, airs[1].node, flare, birds, mist, wayWas, leaving, sea.children[0], sea.children[1], ...ranges.flatMap(({ inWas, inLow }) => [inWas, inLow])].forEach((node) => node.remove());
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
