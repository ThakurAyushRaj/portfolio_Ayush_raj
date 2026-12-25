import { PORTRAIT_PRINT } from '@/components/ui/portraitPrint';

// The photo as a printer would have it: dots in even rows, larger where there
// is more ink. The loading screen gathers its portrait from them
// (ui/sculpture/scene.ts), and the CV's folder carries it (ui/DotPhoto.tsx).

const { cols, letters, cells } = PORTRAIT_PRINT;
/** From one dot to the next, in the photo's pixels. */
export const PITCH = PORTRAIT_PRINT.pitch;
const ROW = PITCH * Math.sqrt(0.75);
/** A radius of this share of the pitch: next to each other, such dots just close. */
const FULL = 0.56;
// Towards the waist they get smaller, until there are none.
const FADE_FROM = 495;
const FADE = 105;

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

/** A dot's radius, as a share of the pitch: ink on paper, or by night light on black. */
export const dotRadius = ({ y, light, shirt }: PrintDot, night: boolean) => {
  const dark = 1 - light;
  const share = night ? 0.07 + (shirt ? 0.7 : 0.8) * light ** 1.3 : shirt ? 0.14 + 0.66 * dark ** 1.1 : 0.12 + 0.88 * dark ** 1.35;
  return FULL * Math.sqrt(share) * Math.min(1, Math.max(0, 1 - (y - FADE_FROM) / FADE));
};
