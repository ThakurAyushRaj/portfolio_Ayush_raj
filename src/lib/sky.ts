// The sky the site changes its theme by: a sun and a moon at the two ends of a
// wheel that turns behind the sea. This is the measure of the small window on to
// it, the switch in the header (ui/ThemeToggle.tsx). Pressing it plays day and
// night over the whole page (lib/themeTransition.ts): the sun or the moon flies
// out of the switch and grows, and the other one comes home to it.

/** Sun and moon are as large as this in the switch, in a box of 24 round them. */
export const ORB_RADIUS = 8.5;

// The wheel's angle. The sun is at its top and the moon at its foot, so by day
// the sun rests a little left of the middle, and by night the moon a little
// right of it. It only ever turns one way, as the sky does.
export const DAY = -27;
export const NIGHT = 207;
export const TO_NIGHT = NIGHT - DAY;
export const TO_DAY = 360 - TO_NIGHT;

/** The switch's window, in its own units, and where its wheel stands. */
export const VIEW = { w: 84, h: 43, x: 42, y: 41, r: 26 };
/** Where the sun (by day) or the moon (by night) rests in the window. */
export const restIn = (night: boolean) => {
  const angle = ((night ? NIGHT - 180 : DAY) * Math.PI) / 180;
  return { x: VIEW.x + VIEW.r * Math.sin(angle), y: VIEW.y - VIEW.r * Math.cos(angle) };
};
