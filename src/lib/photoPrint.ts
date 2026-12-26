import { PRINT_DAY } from '@/components/ui/portraitPrint';

// The hero's portrait for the CV's folder (ui/DotPhoto.tsx), dot by dot: at the
// same places, as strong and in the same colours as the figure's own grains
// (ui/sculpture/scene.ts), but light enough to be drawn without a graphics card.

export interface PrintDot {
  /** Its middle, in the photo's pixels. */
  x: number;
  y: number;
  /** How strong it is, 0 to 1. */
  tone: number;
}

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
/** How many of the photo's pixels lie in a row of `steps`. */
const ROW = 2.5;

/**
 * Its dots. In `steps` there is a letter for each, how many half pixels it is
 * from the one before it ('/': 62, and then some), and a full stop after each
 * row. Its letter in `tones` says in which quarter of the row it is, and which
 * of 16 tones it has.
 */
export const readPrint = ({ steps, tones } = PRINT_DAY): PrintDot[] => {
  const dots: PrintDot[] = [];
  let [row, x] = [0, 0];
  for (const letter of steps) {
    const step = LETTERS.indexOf(letter);
    if (step < 0) [row, x] = [row + 1, 0];
    else if (step === 63) x += 62;
    else {
      x += step;
      const tone = LETTERS.indexOf(tones[dots.length]);
      dots.push({ x: x / 2, y: (row + (Math.floor(tone / 16) + 0.5) / 4) * ROW, tone: (tone % 16) / 15 });
    }
  }
  return dots;
};

const channels = (colour: number) => [(colour >> 16) & 255, (colour >> 8) & 255, colour & 255];
const asColour = (parts: number[]) => parts.reduce((all, part) => (all << 8) | Math.min(255, Math.round(part)), 0);

/** Ink laid on the paper, or by night light added to it, with up to 45% of red in it; a few are all red. */
const GRAIN = {
  day: { grain: channels(0x0b1d26), red: channels(0xbf2e1b), strength: 0.72 },
  night: { grain: channels(0x9a9a9a), red: channels(0xd8301a), strength: 0.95 },
};

/** A dot's colour on this paper, each as 0xrrggbb. */
export const dotColour = ({ tone }: PrintDot, night: boolean, paper: number) => {
  const { grain, red, strength } = night ? GRAIN.night : GRAIN.day;
  const share = Math.random() < 0.03 ? 1 : Math.random() * 0.45;
  const cover = tone * strength;
  return asColour(channels(paper).map((under, i) => {
    // Mixed as light.
    const over = (grain[i] ** 2.2 * (1 - share) + red[i] ** 2.2 * share) ** (1 / 2.2);
    return under * (night ? 1 : 1 - cover) + over * cover;
  }));
};

/** Their radius in the photo's pixels. */
export const DOT_RADIUS = 1.75;
