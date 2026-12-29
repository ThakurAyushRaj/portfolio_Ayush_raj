// Where the dust figure stands, for the page, which slides its canvas there,
// and for whoever draws it: a worker, that knows nothing of the page.

import { clamp, lerp, type Curve } from '@/lib/ease';

/** What its place depends on, in pixels of the screen. */
export interface Room {
  /** The canvas's size on screen, and the screen's. */
  size: number;
  vw: number;
  vh: number;
  /** A phone. */
  compact: boolean;
  /** How far the text of the page runs over it: 1 all of it, 0 hardly. */
  behind: number;
  /** Its corner when it rests beside the text. */
  rest: { left: number; top: number };
  /** The middle of the portrait, and its scale: in the viewfinder of the first section... */
  held: { cx: number; cy: number; scale: number };
  /** ...and between the brackets of the loading screen. */
  boot: { cx: number; cy: number; scale: number };
}

export interface Stand { left: number; top: number; scale: number }

// How far toward the middle it swoops between two figures, as a share of the
// screen's width, and how much it lifts on the way.
const SWOOP_X = 0.2;
const SWOOP_Y = 0.06;

/** From the loading screen to its place, in step with the rest of the opening (lib/opening.ts). */
export const GLIDE_MS = 1150;
export const GLIDE: Curve = [0.65, 0, 0.35, 1];

const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** At `stage`: 2 is the third section's figure, 2.5 is halfway to the fourth. */
export const standAt = ({ size, vw, vh, compact, rest, held }: Room, stage: number): Stand => {
  const morph = stage - Math.floor(stage);
  // 1 while the viewfinder holds the portrait, easing out as it changes.
  const hold = stage < 1 ? 1 - easeInOutCubic(morph) : 0;
  const swoop = Math.sin(Math.PI * easeInOutCubic(morph));
  return {
    left: lerp(rest.left - (compact ? 0 : swoop * vw * SWOOP_X), held.cx - size / 2, hold),
    top: lerp(rest.top - swoop * vh * SWOOP_Y, held.cy - size / 2, hold),
    // The brackets it stands in give it its size.
    scale: lerp(1, held.scale, hold),
  };
};

/** Between the brackets of the loading screen. */
export const startOf = ({ size, boot }: Room): Stand => ({ left: boot.cx - size / 2, top: boot.cy - size / 2, scale: boot.scale });

/** The stage at a place on the page, from where each section takes over the
    screen. The change takes the screen or so before a section. */
export const stageAt = (anchors: number[], vh: number, y: number) => {
  let i = 0;
  while (i < anchors.length - 1 && y >= anchors[i + 1]) i++;
  if (i >= anchors.length - 1) return i;
  const { from, to } = changeBefore(anchors, vh, i + 1);
  return i + clamp((y - from) / (to - from), 0, 1);
};

/** From where to where on the page the figure changes into the one of section i. */
export const changeBefore = (anchors: number[], vh: number, i: number) => ({
  from: anchors[i] - Math.max(1, Math.min(vh * 0.9, (anchors[i] - anchors[i - 1]) * 0.75)),
  to: anchors[i],
});
