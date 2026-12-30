import { DIALOG_PERCHES, PAGE_PERCHES, type Perch } from '@/data/perches';
import { isPageMoving } from '@/lib/viewport';

// Finds a place for Chiku to stand (components/ChikuGuide.tsx): a stretch of the
// upper edge of something on the screen (data/perches.ts) with nothing over it
// that is there to be read or pressed.
//
// Where that is depends on the width of the window, the filter chosen, the text.
// So it is looked at and not written down: where all the words and controls on
// the screen are is read once, a few at a time between two pictures and not at all
// while the page moves; the rest is arithmetic. (To ask the browser what lies at a
// point would be simpler, and costs a millisecond for each point on this page.)

export interface Footing {
  perch: Perch;
  el: HTMLElement;
  /** What it scrolls along with: the page, or the text of the open dialog. */
  host: HTMLElement;
  /** The edge's left end within the host. */
  left: number;
  top: number;
  /** From where to where on it Chiku can stand, from the left end. */
  from: number;
  to: number;
}

/** Chiku's room: half its width, and its height with the antenna. */
export const HALF = 20;
export const TALL = 62;
/** So long it may ask between two pictures. */
const SLICE_MS = 3;
/** Words closer than this are stood on. */
const CLEAR = 7;
/** Under the header. */
const HEADER = 74;
/** At least so much over its head. */
const AIR = 4;

/** The open dialog's text, or else the page. */
export const hostNow = () => {
  if (!document.documentElement.classList.contains('has-project-dialog')) return document.getElementById('main')?.parentElement ?? null;
  // Not on its way, but landed.
  return document.querySelector<HTMLElement>('.pm-fly:not([data-flying]) .pm-body');
};
const isDialog = (host: HTMLElement) => host.classList.contains('pm-body');

/** Its place in the host, whatever a pointer or the scroll moves it by at the moment. */
export const placeIn = (host: HTMLElement, el: HTMLElement) => {
  let [left, top] = [0, 0];
  let node: HTMLElement | null = el;
  while (node && node !== host) {
    if (node !== el) {
      left += node.clientLeft;
      top += node.clientTop;
    }
    left += node.offsetLeft;
    top += node.offsetTop;
    node = node.offsetParent as HTMLElement | null;
  }
  return node ? { left, top } : null;
};

/** So far a card under the pointer lifts what is in it: a few pixels. More is an entrance under way. */
const LIFTED = 16;
/** By how much its edge is off its place just now. */
export const liftOf = ({ host, el, top }: Pick<Footing, 'host' | 'el' | 'top'>) => el.getBoundingClientRect().top - (host.getBoundingClientRect().top + host.clientTop - host.scrollTop + top);

/** The part of the window the host is seen in. */
export const frameOf = (host: HTMLElement) => {
  const [width, height] = [document.documentElement.clientWidth, window.innerHeight];
  if (!isDialog(host)) return { left: 0, right: width, top: HEADER, bottom: height };
  const box = host.getBoundingClientRect();
  return { left: Math.max(0, box.left), right: Math.min(width, box.right), top: box.top + 4, bottom: Math.min(height, box.bottom) };
};

/** How high it can hop there without its head going under the header. */
export const airOver = ({ host, el }: Footing) => el.getBoundingClientRect().top - TALL - frameOf(host).top + 6;

/** Is it still there, with Chiku on it in the picture? */
export const isInSight = ({ host, el }: Footing) => {
  if (!el.isConnected || !host.isConnected) return false;
  const { top, bottom } = frameOf(host);
  const edge = el.getBoundingClientRect().top;
  return edge - TALL * 0.5 > top && edge < bottom - 6;
};

/** Lets the browser draw whenever a slice is over. False once the page moves: all that was seen is out of date. */
const createTurn = () => {
  let start = performance.now();
  return async () => {
    if (performance.now() - start > SLICE_MS) {
      await new Promise<void>((resolve) => { requestAnimationFrame(() => window.setTimeout(resolve)); });
      start = performance.now();
    }
    return !isPageMoving();
  };
};

type Box = Pick<DOMRect, 'left' | 'right' | 'top' | 'bottom'>;
const CONTROLS = 'button, a, input, textarea, select, label';
/** What floats over the page, or shows something else by and by, has its place to itself. */
const FLOATS = '.ai-dock, .scroll-dial, .tech-marquee, .kb-screen';

/** Everything within the frame that is there to be read or pressed. Null if the page moved meanwhile. */
const readFrame = async (host: HTMLElement, frame: Box, goesOn: () => Promise<boolean>) => {
  const found: Box[] = [];
  const range = document.createRange();
  const isIn = (box: Box) => box.bottom > frame.top && box.top < frame.bottom && box.right > frame.left && box.left < frame.right;
  const left: Element[] = [host];
  for (let el = left.pop(), n = 0; el; el = left.pop(), n++) {
    if (n % 24 === 0 && !(await goesOn())) return null;
    if (el instanceof SVGElement || el.matches('.guide, header:not(.pm-id), canvas, img, .footer-wordmark')) continue;
    const box = el.getBoundingClientRect();
    // One without a size of its own may still have something in it.
    if (box.width && box.height && !isIn(box)) continue;
    // Not what is only a tile to press: it has room beside its words.
    if (el.matches(FLOATS) || (el.matches(CONTROLS) && !(box.width > 240 && box.height > 52))) {
      found.push(box);
      continue;
    }
    for (const node of el.childNodes) {
      if (node.nodeType !== Node.TEXT_NODE || !node.nodeValue?.trim()) continue;
      range.selectNodeContents(node);
      for (const line of range.getClientRects()) if (line.width > 2 && isIn(line)) found.push(line);
    }
    left.push(...el.children);
  }
  return found;
};

/** The longest stretch of its edge that is free, or null. */
const standOn = (host: HTMLElement, el: HTMLElement, perch: Perch, frame: Box, taken: Box[]): Footing | null => {
  const place = placeIn(host, el);
  if (!place) return null;
  const box = el.getBoundingClientRect();
  // Half way through its entrance it is not where it is going to be.
  if (Math.abs(liftOf({ host, el, ...place })) > LIFTED) return null;
  const round = perch.sits ? 2 : 10;
  const last = Math.min(box.right - round, frame.right - 6);
  let start = Math.max(box.left + round, frame.left + 6);
  let best: [number, number] = [0, 0];
  const over = taken
    .filter((it) => it.bottom > box.top - TALL + 10 && it.top < box.top - 5)
    .sort((a, b) => a.left - b.left);
  for (const it of [...over, { left: last + CLEAR, right: last }]) {
    const end = Math.min(last, it.left - CLEAR);
    if (end - start > best[1] - best[0]) best = [start, end];
    start = Math.max(start, it.right + CLEAR);
  }
  const wide = best[1] - best[0];
  if (wide < HALF * 1.8) return null;
  const from = best[0] - box.left + Math.min(HALF, wide / 2);
  return { perch, el, host, ...place, from, to: Math.max(from, best[1] - box.left - HALF) };
};

/** Things in a project's scene come and go. */
const isShown = (el: Element) => (el as Element & { checkVisibility?: (how: object) => boolean }).checkVisibility?.({ opacityProperty: true, visibilityProperty: true }) ?? true;

const meets = (a: Box, b: Box) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

/** Room beside a card to push it from: how far down, and which way that would be. */
export const findSide = async ({ host, el }: Footing) => {
  const frame = frameOf(host);
  const taken = await readFrame(host, frame, createTurn());
  if (!taken) return null;
  const box = el.getBoundingClientRect();
  const eye = (frame.top + frame.bottom) / 2;
  let best: { x: number; down: number; way: 1 | -1; far: number } | null = null;
  for (const way of Math.random() < 0.5 ? ([1, -1] as const) : ([-1, 1] as const)) {
    // Close to the card's side, with its paws on it, and all of it on the screen.
    const x = way > 0 ? Math.max(frame.left + HALF, box.left - 9) : Math.min(frame.right - HALF, box.right + 9);
    if (way > 0 ? x > box.left + 9 : x < box.right - 9) continue;
    for (let y = Math.max(box.top + 48, frame.top + TALL + 34); y < Math.min(box.bottom - 12, frame.bottom - 30); y += 18) {
      const far = Math.abs(y - eye);
      if (best && best.way !== way && best.far < 160) break;
      if (best && far >= best.far) continue;
      const room = { left: x - 17, right: x + 17, top: y - TALL + 8, bottom: y + 3 };
      if (!taken.some((it) => meets(it, room))) best = { x: x - box.left, down: y - box.top, way, far };
    }
  }
  return best;
};

/** The nearest spot of the edge with no words under it, where it can hang down. */
export const findUnder = async ({ host, el, from, to }: Footing, near: number) => {
  const frame = frameOf(host);
  const taken = await readFrame(host, frame, createTurn());
  const box = el.getBoundingClientRect();
  const [top, bottom] = [box.top + 2, box.top + TALL - 6];
  if (!taken || bottom > frame.bottom || box.height < TALL) return null;
  const under = taken.filter((it) => it.top < bottom && it.bottom > top);
  let best: number | null = null;
  for (let x = from; x <= to; x += 12) {
    if (best !== null && Math.abs(x - near) >= Math.abs(best - near)) continue;
    if (!under.some((it) => it.left < box.left + x + HALF && it.right > box.left + x - HALF)) best = x;
  }
  return best;
};

/** Buttons near by, and what looks like one, that it could dive into. It does not stand on them, so there may be words over them. */
export const findDoors = async ({ host, el: under, left, top }: Footing): Promise<Footing[]> => {
  const frame = frameOf(host);
  const found: (Footing & { far: number })[] = [];
  for (const perch of (isDialog(host) ? DIALOG_PERCHES : PAGE_PERCHES).filter(({ sits }) => sits)) {
    for (const el of host.querySelectorAll<HTMLElement>(perch.at)) {
      const box = el.getBoundingClientRect();
      if (el === under || box.height < 26 || box.height > 64 || box.top < frame.top + TALL || box.bottom > frame.bottom - 8 || !isShown(el)) continue;
      const place = placeIn(host, el);
      const far = place && Math.hypot(place.left - left, place.top - top);
      if (place && far && far < 1000) found.push({ perch, el, host, ...place, from: Math.min(24, box.width / 2), to: Math.max(box.width - 24, box.width / 2), far });
    }
  }
  return found.sort((a, b) => a.far - b.far);
};

/** It goes so much further for a place where there is room for what it is up to. */
const NEAR_BY = 700;
interface Wish {
  been: Set<Element>;
  but?: Element;
  near: { x: number; y: number } | null;
  /** How many pixels nearer it is to be taken for. */
  rather?: (footing: Pick<Footing, 'el' | 'perch'>) => number;
  /** How long a stretch it needs there for what it is up to. A shorter one will do if there is no other near by. */
  room?: (el: HTMLElement) => number;
}

/** The best place on the screen: one it was not at yet, near to what is looked at. */
export const findFooting = async (host: HTMLElement, { been, but, near, rather, room }: Wish) => {
  const frame = frameOf(host);
  const eye = near ?? { x: (frame.left + frame.right) / 2, y: (frame.top + frame.bottom) * 0.5 };
  const seen: { el: HTMLElement; perch: Perch; far: number }[] = [];
  for (const perch of isDialog(host) ? DIALOG_PERCHES : PAGE_PERCHES) {
    for (const el of host.querySelectorAll<HTMLElement>(perch.at)) {
      if (el === but) continue;
      const box = el.getBoundingClientRect();
      if (!box.width || !isShown(el) || box.top - TALL - AIR < frame.top || box.top > frame.bottom - 40) continue;
      const x = Math.min(Math.max(eye.x, box.left), box.right);
      seen.push({ el, perch, far: Math.hypot(x - eye.x, box.top - eye.y) + (been.has(el) ? 5000 : 0) - (rather?.({ el, perch }) ?? 0) });
    }
  }
  seen.sort((a, b) => a.far - b.far);
  if (!seen.length) return null;
  const taken = await readFrame(host, frame, createTurn());
  if (!taken) return null;
  let narrow: Footing | null = null;
  let last = Infinity;
  for (const { el, perch, far } of seen) {
    if (far > last) break;
    const footing = standOn(host, el, perch, frame, taken);
    if (footing && footing.to - footing.from >= (room?.(el) ?? 0)) return footing;
    if (footing && !narrow) {
      narrow = footing;
      last = far + NEAR_BY;
    }
  }
  return narrow;
};

/** Where it comes down when it is let go of at `from` with so many pixels a second: on the first edge in its way, or else the nearest. */
export const findLanding = async (host: HTMLElement, from: { x: number; y: number }, [vx, vy]: [number, number], gravity: number) => {
  const frame = frameOf(host);
  const taken = await readFrame(host, frame, createTurn());
  if (!taken) return null;
  let best: { footing: Footing; to: number; seconds: number; cost: number } | null = null;
  for (const perch of isDialog(host) ? DIALOG_PERCHES : PAGE_PERCHES) {
    if (perch.sits) continue;
    for (const el of host.querySelectorAll<HTMLElement>(perch.at)) {
      const box = el.getBoundingClientRect();
      if (!box.width || !isShown(el) || box.top - TALL - AIR < frame.top || box.top > frame.bottom - 20) continue;
      const footing = standOn(host, el, perch, frame, taken);
      if (!footing) continue;
      const under = vy * vy + 2 * gravity * (box.top - from.y);
      const seconds = under > 0 ? (-vy + Math.sqrt(under)) / gravity : 0;
      const falls = seconds > 0.05;
      const x = from.x + (falls ? vx * seconds : 0) - box.left;
      const to = Math.min(footing.to, Math.max(footing.from, x));
      // It may drift a little to get there, but rather falls on what lies under it.
      const cost = (falls ? seconds * 400 : 900 + Math.abs(box.top - from.y)) + Math.abs(to - x) * 5;
      if (!best || cost < best.cost) best = { footing, to, seconds: Math.min(1.3, falls ? seconds : 0.7), cost };
    }
  }
  return best;
};
