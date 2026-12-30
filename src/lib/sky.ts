// The sky the site changes its theme by: a sun and a moon at the two ends of a
// wheel that turns behind the sea. These are the shapes of the small window on
// to it, the switch in the header (ui/ThemeToggle.tsx). Pressing it plays day
// and night over the whole page (lib/themeTransition.ts), where sun and moon are
// pictures of their own (lib/skyArt.ts); they leave and enter the switch as these.

/** Sun and moon stand round (0, 0) in a box of 24. */
export const SUN_RADIUS = 6.3;
export const RAYS = Array.from({ length: 8 }, (_, i) => {
  const angle = (i * Math.PI) / 4;
  const at = (radius: number) => [Math.cos(angle), Math.sin(angle)].map((v) => (v * radius).toFixed(2)).join(' ');
  return `M${at(8.9)}L${at(11.3)}`;
}).join('');
const MOON = 'M-1.04-8.34A8.4 8.4 0 1 0 8.24 1.65A6.9 6.9 0 1 1-1.04-8.34Z';
/** The two themselves. `id` names the colour run of each, and has to be new on the page. */
export const sunOf = (id: string) =>
  `<radialGradient id="${id}" cx="0.36" cy="0.28" r="0.85"><stop stop-color="#f0605c"/><stop offset="0.45" stop-color="#da3127"/><stop offset="1" stop-color="#a81e17"/></radialGradient><circle r="${SUN_RADIUS}" fill="url(#${id})"/>`;
export const moonOf = (id: string) =>
  `<radialGradient id="${id}" cx="0.2" cy="0.62" r="0.9"><stop stop-color="#fffdf7"/><stop offset="0.6" stop-color="#f3ead9"/><stop offset="1" stop-color="#cdbcd4"/></radialGradient><path fill="url(#${id})" d="${MOON}"/><path fill="#b9a3c4" fill-opacity="0.55" d="M-6.5 1.2a0.9 0.9 0 1 0 1.8 0a0.9 0.9 0 1 0-1.8 0ZM-4.15 5.3a1.15 1.15 0 1 0 2.3 0a1.15 1.15 0 1 0-2.3 0ZM1.5 6.5a0.7 0.7 0 1 0 1.4 0a0.7 0.7 0 1 0-1.4 0Z"/>`;
/** In boxes of 24 x 24 and 64 x 40. */
export const STAR = 'M12 0c1 7 5 11 12 12-7 1-11 5-12 12-1-7-5-11-12-12 7-1 11-5 12-12z';
export const CLOUD = 'M18 38h32a12 12 0 0 0 1-24A17 17 0 0 0 19 12 13 13 0 0 0 18 38z';
/** Two gulls, in a box of 16 x 8. */
export const GULLS = 'M0 3q2.2-2.6 4 0 1.8-2.6 4 0M9 6.5q1.7-2 3 0 1.3-2 3 0';
/** The light of the sun or the moon on the water, round x = 0 and down from the horizon. */
export const SHINE = 'M-5 0H5M-2.5 2.3H4M-4.5 4.6H1.5M-1.5 6.9H3.5';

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
