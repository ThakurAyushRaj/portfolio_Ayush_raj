// The sky the site changes its theme by: a sun and a moon at the two ends of a
// wheel that turns behind a hill. The switch in the header (ui/ThemeToggle.tsx)
// is a small window on to it, and pressing it plays the same sky over the
// whole page (lib/themeTransition.ts), so both are drawn from these shapes.

/** Sun and moon stand round (0, 0) in a box of 24. Chiku is the sun (ui/AiFace.tsx); this is the radius of its head. */
export const SUN_RADIUS = 6.300;
/** Its antenna points up between two of them. */
export const RAYS = Array.from({ length: 8 }, (_, i) => {
  const angle = ((i + 0.5) * Math.PI) / 4;
  const at = (radius: number) => [Math.cos(angle), Math.sin(angle)].map((v) => (v * radius).toFixed(2)).join(' ');
  return `M${at(8.900)}L${at(11.300)}`;
}).join('');
export const MOON = 'M-1.04-8.34A8.4 8.4 0 1 0 8.24 1.65A6.9 6.9 0 1 1-1.04-8.34Z';
/** In boxes of 24 x 24 and 64 x 40. */
export const STAR = 'M12 0c1 7 5 11 12 12-7 1-11 5-12 12-1-7-5-11-12-12 7-1 11-5 12-12z';
export const CLOUD = 'M18 38h32a12 12 0 0 0 1-24A17 17 0 0 0 19 12 13 13 0 0 0 18 38z';

// The wheel's angle. The sun is at its top and the moon at its foot, so by day
// the sun rests a little left of the middle, and by night the moon a little
// right of it. It only ever turns one way, as the sky does.
export const DAY = -27;
export const NIGHT = 207;
export const TO_NIGHT = NIGHT - DAY;
export const TO_DAY = 360 - TO_NIGHT;

/** The switch's window, in its own units, and where its wheel stands. */
export const VIEW = { w: 76, h: 43, x: 38, y: 40, r: 26 };
/** Where the sun (by day) or the moon (by night) rests in the window. */
export const restIn = (night: boolean) => {
  const angle = ((night ? NIGHT - 180 : DAY) * Math.PI) / 180;
  return { x: VIEW.x + VIEW.r * Math.sin(angle), y: VIEW.y - VIEW.r * Math.cos(angle) };
};
