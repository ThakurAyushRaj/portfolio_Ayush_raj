import React, { useEffect, useRef, type RefObject } from 'react';
import { clamp, damp, lerp } from '@/lib/ease';
import { pace } from '@/lib/pace';
import { DOT_RADIUS, dotColour, readPrint } from '@/lib/photoPrint';
import { PRINT_OUTLINE } from '@/components/ui/portraitPrint';
import { PRINT_NIGHT } from '@/components/ui/portraitPrintNight';

/**
 * The photo on the CV's folder, in the dust of the hero's portrait like the one
 * on the loading screen. When the folder comes on screen, they come off the rings round the red
 * disc, fly in on a spiral and settle, the face first. On the way each turns
 * from red into its colour, and as they settle, the paper they lie on, cut out
 * along his outline, spreads under them. After that they stand still, and only
 * make way for the pointer.
 *
 * It is drawn dot by dot into a picture of its own, which takes a millisecond
 * or two, and only while something moves. Lengths are in units of the folder,
 * which is 336 of them wide (ResumeCard.tsx, .cvf__face in index.css).
 */
const FOLDER = 336;
const WIDTH = 194;
const HEIGHT = 241.2;
/** Where the picture's corner is on the folder (from its top), and the disc's middle in the picture. */
const CORNER = { x: 147, y: 28 };
const DISC = { x: 124, y: 102.2 };
const RINGS = [71, 80, 89, 98];
/** The photo's pixels in units, and what of it is cut off on the left and left free above. */
const SCALE = 0.6;
const LEFT = 14;
const TOP = 16.8;
const FACE = { x: 226, y: 100 };
/** What they lie on, and their colour while they are loose. */
const PAPER = { day: 0xfffaf3, night: 0x131315 };
const LOOSE = { day: 0xbf2e1b, night: 0xee5b44 };

const GATHER_MS = 1700;
/** How far round the pointer dots make way, and by how much. */
const REACH = 21;
const PUSH = 9;

const smooth = (t: number) => {
  const n = clamp(t, 0, 1);
  return n * n * (3 - 2 * n);
};

/** The colour on the way from one to the other, each as 0xrrggbb. */
const between = (from: number, to: number, share: number) =>
  (lerp(from >> 16, to >> 16, share) << 16) | (lerp((from >> 8) & 255, (to >> 8) & 255, share) << 8) | lerp(from & 255, to & 255, share);

/** How far from his face, for the order in which it all comes; the photo's lower corners are at about 1.4. */
const farOff = (x: number, y: number) => Math.hypot(x - FACE.x, (y - FACE.y) * 0.75) / 300;

/** Everything about the dots of a theme that does not change: ink on paper, and by night light on black. */
const readDots = (night: boolean) =>
  readPrint(night ? PRINT_NIGHT : undefined)
    .map((dot) => {
      const x = (dot.x - LEFT) * SCALE;
      const y = dot.y * SCALE + TOP;
      const angle = Math.random() * Math.PI * 2;
      const ring = RINGS[Math.floor(Math.random() * RINGS.length)];
      return {
        x, y, r: DOT_RADIUS * SCALE, colour: dotColour(dot, night, night ? PAPER.night : PAPER.day),
        fromX: DISC.x + Math.cos(angle) * ring, fromY: DISC.y + Math.sin(angle) * ring,
        start: Math.min(1, farOff(dot.x, dot.y) * 0.8 + Math.random() * 0.2) * 0.62,
      };
    })
    .filter(({ x, y }) => x < WIDTH + 2 && y < HEIGHT + 2);

/** The paper in a picture of this size: what of each pixel it covers, and, in steps of 1/160, how far off that is. */
const cutPaper = (width: number, height: number, unit: number) => {
  const sheet = Object.assign(document.createElement('canvas'), { width, height });
  const pen = sheet.getContext('2d', { willReadFrequently: true });
  const cover = new Uint8Array(width * height);
  const far = new Uint8Array(width * height);
  if (!pen) return { cover, far };
  pen.setTransform(SCALE * unit, 0, 0, SCALE * unit, -LEFT * SCALE * unit, TOP * unit);
  pen.fill(new Path2D(`M${PRINT_OUTLINE}Z`));
  const { data } = pen.getImageData(0, 0, width, height);
  for (let at = 0; at < cover.length; at++) {
    cover[at] = data[at * 4 + 3];
    if (cover[at]) far[at] = Math.min(255, farOff((at % width) / unit / SCALE + LEFT, (at / width / unit - TOP) / SCALE) * 160);
  }
  return { cover, far };
};

const start = (canvas: HTMLCanvasElement, card: HTMLElement) => {
  const context = canvas.getContext('2d');
  if (!context) return undefined;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches || pace().level > 0;
  const isNight = () => document.documentElement.classList.contains('dark');
  let night = isNight();
  let dots = readDots(night);
  let width = 0;
  let height = 0;
  let unit = 1;
  let picture = context.createImageData(1, 1);
  let paper = cutPaper(1, 1, 1);
  // What of each pixel a dot covers, and the colour of that dot.
  let ink = new Uint8Array(1);
  let tint = new Uint32Array(1);
  let gathered = -1; // how far, 0 to 1; below 0 it waits to be seen
  const pointer = { x: 0, y: 0, on: false, atX: 0, atY: 0, power: 0 };
  let last = 0;
  let frame = 0;

  const put = (x: number, y: number, r: number, colour: number) => {
    const reach = r + 0.5;
    const [top, bottom] = [Math.max(0, Math.floor(y - reach)), Math.min(height - 1, Math.ceil(y + reach))];
    const [left, right] = [Math.max(0, Math.floor(x - reach)), Math.min(width - 1, Math.ceil(x + reach))];
    for (let j = top; j <= bottom; j++) {
      for (let i = left; i <= right; i++) {
        const cover = clamp(reach - Math.hypot(i + 0.5 - x, j + 0.5 - y), 0, 1) * 255;
        const at = j * width + i;
        if (cover <= ink[at]) continue;
        ink[at] = cover;
        tint[at] = colour;
      }
    }
  };

  const draw = () => {
    if (!width || gathered < 0) return;
    const [sheet, loose] = night ? [PAPER.night, LOOSE.night] : [PAPER.day, LOOSE.day];
    ink.fill(0);
    dots.forEach((dot) => {
      const land = smooth((gathered - dot.start) / 0.38);
      const shown = smooth((land - 0.72) / 0.28);
      // Round the disc, ever closer to its place.
      const turn = (1 - land) * (1.5 + gathered);
      const [wayX, wayY] = [lerp(dot.fromX, dot.x, land) - DISC.x, lerp(dot.fromY, dot.y, land) - DISC.y];
      let x = DISC.x + wayX * Math.cos(turn) - wayY * Math.sin(turn);
      let y = DISC.y + wayX * Math.sin(turn) + wayY * Math.cos(turn);
      let near = 0;
      if (pointer.power > 0.01) {
        const [dx, dy] = [x - pointer.atX, y - pointer.atY];
        const far = Math.hypot(dx, dy) || 1;
        near = Math.exp(-((far / REACH) ** 2)) * pointer.power;
        x += (dx / far) * near * PUSH;
        y += (dy / far) * near * PUSH;
      }
      const fade = Math.min(1, gathered * 8);
      put(x * unit, y * unit, lerp(0.75 * fade, dot.r * (1 + near * 0.35), shown) * unit, between(loose, dot.colour, smooth((land - 0.15) / 0.45)));
    });
    // How far the paper has spread by now.
    const spread = Array.from({ length: 256 }, (_, far) => smooth((gathered - 0.26 - (far / 160) * 0.46) / 0.24));
    const { data } = picture;
    for (let at = 0, to = 0; at < ink.length; at++, to += 4) {
      const cover = Math.max(paper.cover[at] * spread[paper.far[at]], ink[at]);
      data[to + 3] = cover;
      if (!cover) continue;
      const share = ink[at] / cover;
      const colour = between(sheet, tint[at], share);
      data[to] = colour >> 16;
      data[to + 1] = (colour >> 8) & 255;
      data[to + 2] = colour & 255;
    }
    context.putImageData(picture, 0, 0);
  };

  const run = (now: number) => {
    // A frame is dated from its start, which may be before `go` was called.
    const dt = clamp((now - last) / 1000, 0, 0.05);
    last = now;
    if (gathered >= 0) gathered = Math.min(1, gathered + (dt * 1000) / GATHER_MS);
    pointer.atX = damp(pointer.atX, pointer.x, 16, dt);
    pointer.atY = damp(pointer.atY, pointer.y, 16, dt);
    pointer.power = damp(pointer.power, pointer.on ? 1 : 0, 7, dt);
    const left = Math.hypot(pointer.x - pointer.atX, pointer.y - pointer.atY);
    const settled = pointer.on ? left < 0.1 && pointer.power > 0.99 : pointer.power < 0.01;
    draw();
    frame = gathered === 1 && settled ? 0 : requestAnimationFrame(run);
  };
  const go = () => {
    if (frame || gathered < 0) return;
    last = performance.now();
    frame = requestAnimationFrame(run);
  };

  const measure = new ResizeObserver(() => {
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    const [w, h] = [Math.round(canvas.offsetWidth * ratio), Math.round(canvas.offsetHeight * ratio)];
    if (!w || (w === width && h === height)) return;
    [width, height, unit] = [w, h, w / WIDTH];
    [canvas.width, canvas.height] = [w, h];
    picture = context.createImageData(w, h);
    paper = cutPaper(w, h, unit);
    [ink, tint] = [new Uint8Array(w * h), new Uint32Array(w * h)];
    draw();
  });
  measure.observe(canvas);
  const themes = new MutationObserver(() => {
    if (night === isNight()) return;
    night = !night;
    dots = readDots(night);
    draw();
  });
  themes.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

  // Measured on the card, which stands still, not on the photo, which leans.
  const onMove = (event: PointerEvent) => {
    if (still || event.pointerType === 'touch') return;
    const box = card.getBoundingClientRect();
    const share = FOLDER / box.width;
    pointer.x = (event.clientX - box.left) * share - CORNER.x;
    pointer.y = (event.clientY - box.top) * share - CORNER.y;
    if (!pointer.on && pointer.power < 0.05) [pointer.atX, pointer.atY] = [pointer.x, pointer.y];
    pointer.on = true;
    go();
  };
  const onLeave = () => {
    pointer.on = false;
    go();
  };
  card.addEventListener('pointermove', onMove);
  card.addEventListener('pointerleave', onLeave);

  return {
    show: () => {
      if (gathered >= 0) return;
      gathered = still ? 1 : 0;
      go();
    },
    stop: () => {
      cancelAnimationFrame(frame);
      measure.disconnect();
      themes.disconnect();
      card.removeEventListener('pointermove', onMove);
      card.removeEventListener('pointerleave', onLeave);
    },
  };
};

/** `card` is what the pointer moves over; the dots gather when it is first seen. */
export const DotPhoto: React.FC<{ card: RefObject<HTMLElement>; seen: boolean }> = ({ card, seen }) => {
  const canvas = useRef<HTMLCanvasElement>(null);
  const photo = useRef<ReturnType<typeof start>>();
  useEffect(() => {
    if (!canvas.current || !card.current) return;
    photo.current = start(canvas.current, card.current);
    return () => photo.current?.stop();
  }, [card]);
  useEffect(() => {
    if (seen) photo.current?.show();
  }, [seen]);
  return <canvas ref={canvas} data-lean="0" />;
};
