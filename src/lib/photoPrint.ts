import { PORTRAIT_PRINT } from '@/components/ui/portraitPrint';

// The photo as a printer would have it: dots in even rows, larger where there
// is more ink. The loading screen gathers its portrait from them
// (ui/sculpture/scene.ts), and the CV's folder carries it (ui/DotPhoto.tsx).
// Face, hair and T-shirt are in ink; the shirt has the colours it has in the
// photo, light blue with white stripes.

const { cols, letters, cells } = PORTRAIT_PRINT;
/** From one dot to the next, in the photo's pixels. */
export const PITCH = PORTRAIT_PRINT.pitch;
const ROW = PITCH * Math.sqrt(0.75);
/** A radius of this share of the pitch: next to each other, such dots just close. */
const FULL = 0.56;
// Towards the waist they get smaller, until there are none.
const FADE_FROM = 495;
const FADE = 105;

/** Ink on paper, and by night light on black. */
const INK = { day: 0x0b1d26, night: 0xe2dcd4 };
/**
 * The shirt, from its darkest folds to its stripes: how light, and in what
 * colour. By day the blue is a little stronger than in the photo, as the paper
 * shows between the dots.
 */
const SHIRT = {
  day: [[0, 0x0b3a72], [0.35, 0x1c62ab], [0.62, 0x3f93de], [0.8, 0x62aeea], [1, 0xa5d6f6]],
  night: [[0, 0x1a5aa6], [0.35, 0x2f7cc8], [0.62, 0x5aa6ea], [0.82, 0x93cdf8], [1, 0xeaf8ff]],
};

export interface PrintDot {
  /** Its middle, in the photo's pixels. */
  x: number;
  y: number;
  /** From dark, 0, to light, 1. */
  light: number;
  shirt: boolean;
}

export const printDots = (): PrintDot[] =>
  [...cells].flatMap((letter, at) => {
    const code = letters.indexOf(letter);
    if (code < 0) return [];
    const row = Math.floor(at / cols);
    return [{ x: ((at % cols) + 0.5 + (row % 2) / 2) * PITCH, y: (row + 0.5) * ROW, light: (code % 32) / 31, shirt: code > 31 }];
  });

/** A dot's colour, as 0xrrggbb. */
export const dotColour = ({ light, shirt }: PrintDot, night: boolean) => {
  const when = night ? 'night' : 'day';
  if (!shirt) return INK[when];
  const steps = SHIRT[when];
  const next = Math.max(1, steps.findIndex(([from]) => light <= from));
  const [[from, dark], [to, bright]] = [steps[next - 1], steps[next]];
  const share = (light - from) / (to - from);
  return [16, 8, 0].reduce((all, at) => {
    const [a, b] = [(dark >> at) & 255, (bright >> at) & 255];
    return all | (Math.round(a + (b - a) * share) << at);
  }, 0);
};

/** A dot's radius, as a share of the pitch. */
export const dotRadius = ({ y, light, shirt }: PrintDot, night: boolean) => {
  const dark = 1 - light;
  // The shirt's dots lie closer, or its colour would not be seen.
  const cloth = night ? 0.3 + 0.68 * light ** 1.1 : 0.22 + 0.78 * Math.min(1, dark / 0.42) ** 0.9;
  const share = shirt ? cloth : night ? 0.07 + 0.8 * light ** 1.3 : 0.12 + 0.88 * dark ** 1.35;
  return FULL * Math.sqrt(share) * Math.min(1, Math.max(0, 1 - (y - FADE_FROM) / FADE));
};
