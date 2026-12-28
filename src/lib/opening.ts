import { appSignals } from '@/lib/appSignals';
import { restIn, SUN_RADIUS, VIEW } from '@/lib/sky';

/**
 * How the loading screen (SplashScreen) turns into the first screen of the
 * page. Its paper opens like the blades of a lens, and nothing that stood on it
 * is thrown away: the name, the brackets and the tiles of the tools and
 * products move to their places, the light of the lens becomes the sun of the
 * theme switch, the nib goes on to write what he does, and the lines under what
 * has loaded become the upper edges of the three cards. Everything else on the
 * first screen comes out of the lens and falls into place between them: all
 * that has data-part, and whatever stands directly in something with
 * data-parts. What is "late" only appears once the rest is nearly there.
 *
 * It is measured behind the paper, while the shutter clicks, and set off when
 * that opens. All of it is translate, scale and opacity, so it runs on the
 * compositor and stays smooth whatever else the page has to do.
 */

/** The move, in step with the portrait's (GLIDE_TIME in BrassSculpture). */
export const MOVE_MS = 1150;
/** By then the last tile and the nib are done as well. */
export const LANDED_MS = 1380;
const MOVE = 'cubic-bezier(0.65, 0, 0.35, 1)';
/** The brackets close in to this size when they lock. */
export const LOCKED = 0.955;
/** Parts set out this long after one another, and tiles too. */
const PART_APART = 13;
const TILE_APART = 28;
const TILE_MS = 980;
/** Where the name's baseline is in its drawing, in em from the top. */
const BASELINE = 0.685;
/** The lens opening over the whole page. */
const OPEN_MS = 950;
const OPEN = 'cubic-bezier(0.62, 0, 0.3, 1)';

/** How far the blades of the lens turn while it opens, in degrees, and where the edge of one of eight begins, for an opening of 1. */
const BLADE_TURN = 100;
const EDGE = -Math.tan(Math.PI / 8);
export const bladeAt = (i: number, open: number, turn = open * BLADE_TURN, unit = 'em') => ({ transform: `rotate(${i * 45 + turn}deg) translate(${EDGE * open}${unit}, ${open}${unit})` });

interface Point { x: number; y: number }
export const middle = (r: DOMRect): Point => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
const px = (x: number, y: number) => `${x}px ${y}px`;

// ---- The tiles ----

/** A tile on the loading screen: three boxes in one another, for its way across, its way up or down, and its bobbing. */
export interface Tile { id?: string; across: HTMLElement; up: HTMLElement; bob: HTMLElement; at: Point }

export const tilesOn = (boot: HTMLElement): Tile[] =>
  [...boot.querySelectorAll<HTMLElement>('.boot__tile')].map((across) => {
    const up = across.firstElementChild as HTMLElement;
    return {
      id: across.dataset.id,
      across,
      up,
      bob: up.firstElementChild as HTMLElement,
      at: { x: across.offsetLeft + across.offsetWidth / 2, y: across.offsetTop + across.offsetHeight / 2 },
    };
  });

/** Out of the lens and round to where it floats. Its two ways have an easing each, so it flies in a curve. */
export const launch = ({ across, up, at }: Tile, lens: Point, delay: number) => {
  const timing = { duration: 1100, delay, fill: 'both' as const };
  across.animate([{ translate: px(lens.x - at.x, 0), opacity: 0 }, { opacity: 1, offset: 0.15 }, { translate: px(0, 0), opacity: 1 }], { ...timing, easing: 'cubic-bezier(0.5, 0, 0.15, 1)' });
  up.animate([{ translate: px(0, lens.y - at.y), scale: 0.1, rotate: '-70deg' }, { translate: px(0, 0), scale: 1, rotate: '0deg' }], { ...timing, easing: 'cubic-bezier(0.2, 1.3, 0.4, 1)' });
};

/** From where they float to the places that the first section's list has kept for them. */
const landTiles = (boot: HTMLElement) => {
  const tiles = tilesOn(boot);
  const homes = [...document.querySelectorAll<HTMLElement>('#hero [data-tile]')].map((el) => ({ el, box: el.getBoundingClientRect() }));
  const show = (el: HTMLElement) => { el.style.opacity = ''; };
  return {
    go() {
      const now = tiles.map(({ across, up, bob }) => {
        const { translate: x, opacity } = getComputedStyle(across);
        const { translate, scale, rotate } = getComputedStyle(up);
        const [, y = '0'] = translate.split(' ');
        // Where its bobbing has it at this moment.
        const sway = new DOMMatrix(getComputedStyle(bob).transform);
        const lean = parseFloat(rotate) || 0;
        return {
          x,
          opacity,
          up: { translate: px(0, parseFloat(y) + sway.f), scale, rotate: `${lean + (Math.atan2(sway.b, sway.a) * 180) / Math.PI}deg` },
          side: across.offsetWidth,
        };
      });
      // One animation for each way: the browser hands an element with two of
      // them on the same property back to the main thread.
      tiles.forEach(({ across, up, bob }) => {
        [across, up].forEach((el) => el.getAnimations().forEach((animation) => animation.cancel()));
        bob.style.animation = 'none';
      });
      homes.forEach(({ el, box }, i) => {
        const n = tiles.findIndex(({ id }) => id === el.dataset.tile);
        if (n < 0) return;
        const { across, up, at } = tiles[n];
        const { x, opacity, side } = now[n];
        const to = middle(box);
        const timing = { duration: TILE_MS, delay: i * TILE_APART, fill: 'both' as const };
        el.style.opacity = '0';
        across.animate([{ translate: x, opacity }, { opacity: 1, offset: 0.2 }, { translate: px(to.x - at.x, 0), opacity: 1 }], { ...timing, easing: 'cubic-bezier(0.5, -0.15, 0.25, 1)' });
        const flight = up.animate([now[n].up, { translate: px(0, to.y - at.y), scale: box.width / side, rotate: '0deg' }], { ...timing, easing: 'cubic-bezier(0.7, -0.3, 0.4, 1)' });
        // The tile in the list takes its place, and gives a little.
        flight.onfinish = () => {
          show(el);
          across.style.visibility = 'hidden';
          el.animate([{ scale: 1.45 }, { scale: 1 }], { duration: 480, easing: 'cubic-bezier(0.34, 1.8, 0.5, 1)' });
        };
      });
    },
    stop: () => homes.forEach(({ el }) => show(el)),
  };
};
// ---- What the loading screen is made of ----

/** Each word of the name to its place in the headline, where the headline's own takes over. */
const moveName = (boot: HTMLElement, headline: HTMLElement) => {
  // An empty box in the line stands on its baseline.
  const probe = document.createElement('span');
  probe.style.display = 'inline-block';
  headline.append(probe);
  const line = probe.getBoundingClientRect().bottom;
  probe.remove();
  const size = parseFloat(getComputedStyle(headline).fontSize);
  const words = [...boot.querySelectorAll<HTMLElement>('.boot__word')].map((word, i) => {
    const from = word.getBoundingClientRect();
    const to = headline.children[i].getBoundingClientRect();
    // Small type is cut a little narrower than the drawing (its optical size).
    const scale = `${to.width / from.width}, ${size / parseFloat(getComputedStyle(word).fontSize)}`;
    return { word, there: `translate(${to.left - from.left}px, ${line - BASELINE * size - from.top}px) scale(${scale})` };
  });
  return () => {
    words.forEach(({ word, there }) => {
      word.style.transformOrigin = '0 0';
      word.animate([{ transform: 'none' }, { transform: there }], { duration: MOVE_MS, easing: MOVE, fill: 'forwards' });
    });
    return headline.animate([{ opacity: 0 }, { opacity: 0, offset: 0.93 }, { opacity: 1 }], { duration: MOVE_MS });
  };
};
/** The paper in eight sheets round the light, drawn apart with a line along the edge of each. */
const openPaper = (boot: HTMLElement, light: DOMRect) => {
  const { x, y } = middle(light);
  const far = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
  // A little less than the light at first, so that the page does not show round it yet.
  const near = light.width * 0.46;
  const sheets = document.createElement('div');
  sheets.className = 'boot__sheets';
  sheets.style.left = `${x}px`;
  sheets.style.top = `${y}px`;
  for (const part of ['i', 'u']) {
    for (let i = 0; i < 8; i++) {
      const sheet = sheets.appendChild(document.createElement(part));
      sheet.animate([bladeAt(i, near, BLADE_TURN, 'px'), bladeAt(i, far, BLADE_TURN + 50, 'px')], { duration: OPEN_MS, easing: OPEN, fill: 'both' });
    }
  }
  boot.querySelector('.boot__paper')?.replaceWith(sheets);
};

/** The four brackets to the frame of the portrait (PortraitFrame), which stands in for them once they are there. */
const moveFrame = (boot: HTMLElement) => {
  const frame = boot.querySelector<HTMLElement>('.boot__frame');
  const slot = boot.querySelector('.boot__slot')?.getBoundingClientRect();
  const home = document.querySelector<HTMLElement>('.vf');
  const box = home?.getBoundingClientRect();
  // From the top left one round to the bottom left: their middles in a box.
  const middles = (r: DOMRect, half: number) => [0, 1, 2, 3].map((i) => ({ x: i === 1 || i === 2 ? r.right - half : r.left + half, y: i > 1 ? r.bottom - half : r.top + half }));
  const corners = [...(home?.querySelectorAll('.vf__corner') ?? [])].map((corner) => getComputedStyle(corner)).map(({ width, display }) => ({ width: parseFloat(width), display }));
  const own = parseFloat(getComputedStyle(frame?.firstElementChild ?? boot).width);
  return {
    go() {
      if (!frame || !slot || !box) return;
      frame.getAnimations().forEach((animation) => animation.cancel());
      frame.style.animation = 'none';
      const center = middle(slot);
      const rest = middles(slot, own / 2);
      [...frame.children].forEach((bracket, i) => {
        const { width, display } = corners[i];
        const to = middles(box, (width || own) / 2)[i];
        bracket.animate(
          [
            { translate: px((center.x - rest[i].x) * (1 - LOCKED), (center.y - rest[i].y) * (1 - LOCKED)), scale: String(LOCKED) },
            { translate: px(to.x - rest[i].x, to.y - rest[i].y), scale: String((width || own) / own), opacity: display === 'none' ? 0 : 1 },
          ],
          { duration: MOVE_MS, easing: MOVE, fill: 'forwards' },
        );
      });
    },
    meet() {
      home?.classList.add('is-met');
      appSignals.on('portrait-formed', () => window.setTimeout(() => home?.classList.remove('is-met'), 900));
    },
  };
};
/**
 * The light of the lens draws together into the sun of the theme switch, or by
 * night into its moon. Until it is there the switch has none, just as while it
 * is out over the page (html.sky-over, lib/themeTransition.ts).
 */
const moveLight = (boot: HTMLElement, light: DOMRect, view: Element | null) => {
  const lens = boot.querySelector<HTMLElement>('.boot__lens');
  const box = view?.getBoundingClientRect();
  const root = document.documentElement;
  return {
    go() {
      const [pale, disc, ball] = ['.boot__sun', '.boot__iris', '.boot__ball'].map((part) => boot.querySelector<HTMLElement>(part));
      pale?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: MOVE_MS * 0.5, fill: 'forwards' });
      if (!lens || !box?.width) return;
      root.classList.add('sky-over');
      const night = root.classList.contains('dark');
      const rest = restIn(night);
      const unit = Math.max(box.width / VIEW.w, box.height / VIEW.h);
      const from = middle(light);
      const to = middle(box);
      const goal = { translate: px(0, to.y + (rest.y - VIEW.h / 2) * unit - from.y), scale: String((2 * SUN_RADIUS * (night ? 1.3 : 1) * unit) / light.width) };
      lens.animate([{ translate: px(0, 0) }, { translate: px(to.x + (rest.x - VIEW.w / 2) * unit - from.x, 0) }], { duration: MOVE_MS, easing: 'cubic-bezier(0.7, 0, 0.35, 1)', fill: 'forwards' });
      [disc, ball].forEach((el) => el?.animate([{ translate: px(0, 0), scale: '1' }, goal], { duration: MOVE_MS, easing: 'cubic-bezier(0.5, 0, 0.3, 1)', fill: 'forwards' }));
      ball?.animate([{ opacity: 0 }, { opacity: 0, offset: 0.28 }, { opacity: 1, offset: 0.6 }, { opacity: 1 }], { duration: MOVE_MS, fill: 'forwards' });
    },
    meet() {
      if (!root.classList.contains('sky-over')) return;
      root.classList.remove('sky-over');
      view?.animate([{ scale: 1 }, { scale: 1.14 }, { scale: 1 }], { duration: 460, easing: 'ease-in-out' });
    },
  };
};
/** The nib that wrote the name goes on to the line below it, and along that as its words appear. */
const moveNib = (boot: HTMLElement) => {
  const word = boot.querySelector('.boot__word.is-last');
  const nib = word?.querySelector('.boot__front svg');
  const line = document.querySelector('.hero-roles__line[data-on]');
  const caret = line?.querySelector('.hero-roles__caret');
  if (!word || !nib || !line || !caret) return () => {};
  const from = word.getBoundingClientRect();
  const foot = from.top + BASELINE * parseFloat(getComputedStyle(word).fontSize);
  const start = line.getBoundingClientRect();
  const end = caret.getBoundingClientRect();
  return () => {
    const own = boot.appendChild(document.createElement('span'));
    own.className = 'boot__nib';
    own.append(nib.cloneNode(true));
    own.animate(
      [
        { translate: px(from.right, foot), scale: 1, rotate: '0deg', opacity: 0, easing: 'cubic-bezier(0.55, 0, 0.25, 1)' },
        { opacity: 1, offset: 0.1 },
        { translate: px(start.left, start.bottom - 3), scale: 0.7, rotate: '18deg', opacity: 1, offset: 0.5, easing: 'cubic-bezier(0.4, 0, 0.6, 1)' },
        { translate: px(end.left, end.bottom - 3), scale: 0.7, rotate: '18deg', opacity: 1, offset: 0.94 },
        { translate: px(end.left, end.bottom - 3), scale: 0.7, rotate: '18deg', opacity: 0 },
      ],
      { duration: LANDED_MS - 20, fill: 'both' },
    );
  };
};

/** The lines under what has loaded, to the upper edges of the three cards, where those are on the first screen. */
const moveLines = () => {
  const facts = document.querySelector<HTMLElement>('.hero__facts');
  const lines = [...document.querySelectorAll<HTMLElement>('.splash__loads i')].map((el) => ({ el, box: el.getBoundingClientRect() }));
  const place = facts?.getBoundingClientRect();
  const cards = [...(facts?.children ?? [])] as HTMLElement[];
  return () => {
    if (!facts || !place) return;
    lines.forEach(({ el, box }, i) => {
      const card = cards[i];
      if (!card || !box.width) return;
      // Its place without the entrance that it is waiting for.
      const x = place.left + card.offsetLeft - facts.offsetLeft;
      const y = place.top + card.offsetTop - facts.offsetTop;
      if (y > window.innerHeight - 8) return;
      el.animate(
        [
          { translate: px(0, 0), scale: '1 1', opacity: 1 },
          { opacity: 1, offset: 0.9 },
          { translate: px(x - box.left, y - box.top), scale: `${card.offsetWidth / box.width} 1`, opacity: 0 },
        ],
        { duration: MOVE_MS + 150, delay: i * 40, easing: MOVE, fill: 'both' },
      );
    });
  };
};

// ---- What only the page has ----

const PARTS = ['header', '#hero'].flatMap((place) => [`${place} [data-part]`, `${place} [data-parts] > *`]).join();

/** All parts that are on screen, waiting in the lens. The switch sets out first, together with its sun. */
const partsIn = (light: DOMRect, view: Element | null) => {
  const lens = middle(light);
  const parts = [...document.querySelectorAll<HTMLElement>(PARTS)]
    .filter((el) => el.getClientRects().length)
    .map((el) => ({ el, box: el.getBoundingClientRect() }))
    .filter(({ box }) => box.bottom > 0 && box.top < window.innerHeight);
  return parts.map(({ el, box }, i) => {
    const at = middle(box);
    const waiting = el.dataset.part === 'late'
      ? el.animate([{ opacity: 0 }, { opacity: 0, offset: 0.6 }, { opacity: 1, offset: 0.85 }, { opacity: 1 }], { duration: MOVE_MS, fill: 'backwards' })
      : el.animate(
        [
          { translate: px(lens.x - at.x, lens.y - at.y), scale: Math.min(0.4, (light.width * 0.5) / box.width), opacity: 0 },
          { opacity: 1, offset: 0.25 },
          { translate: px(0, 0), scale: 1, opacity: 1 },
        ],
        { duration: MOVE_MS, delay: el.contains(view) ? 0 : i * PART_APART, easing: MOVE, fill: 'backwards' },
      );
    waiting.pause();
    return waiting;
  });
};

/** Measures it all, behind the paper that is still closed. The parts come last: they move what the others look at. */
export const prepareOpening = (boot: HTMLElement, headline: HTMLElement) => {
  const light = (boot.querySelector('.boot__iris') as HTMLElement).getBoundingClientRect();
  const view = document.querySelector('.tt__window');
  const name = moveName(boot, headline);
  // Without WebGL there is no portrait, and no frame round nothing.
  const frame = document.querySelector('.brass-sculpture') ? moveFrame(boot) : undefined;
  const tiles = landTiles(boot);
  const sun = moveLight(boot, light, view);
  const nib = moveNib(boot);
  const barrel = boot.querySelector('.boot__barrel');
  const lines = moveLines();
  const parts = partsIn(light, view);
  let entrance: Animation | undefined;
  return {
    /** To be called before anything else changes on the page: the tiles are read once more, in full flight. */
    go() {
      tiles.go();
      openPaper(boot, light);
      entrance = name();
      if (frame) frame.go();
      else boot.querySelector('.boot__frame')?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 350, fill: 'forwards' });
      sun.go();
      // The barrel opens with the paper, and out over the edges of the screen.
      barrel?.animate([{ scale: 1, opacity: 1 }, { opacity: 0.9, offset: 0.5 }, { scale: 2.7, opacity: 0 }], { duration: OPEN_MS, easing: OPEN, fill: 'forwards' });
      nib();
      lines();
      parts.forEach((part) => part.play());
    },
    /** Name, light and brackets have arrived, and the page's own stand there now. */
    meet() {
      frame?.meet();
      sun.meet();
      boot.querySelector('.boot__row')?.remove();
    },
    /** For a visitor who scrolls already, or a page that does not open on its first screen: nothing of it stays hidden for the move. */
    stop() {
      entrance?.cancel();
      sun.meet();
      tiles.stop();
      parts.forEach((part) => part.playState === 'paused' && part.cancel());
    },
  };
};
