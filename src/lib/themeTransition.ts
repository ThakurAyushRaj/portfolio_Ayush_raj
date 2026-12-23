// Theme switch animation, in two waves from the point where the switch was
// pressed:
//
//   1. In:  a wave in the new theme's background colour spreads out with a
//           soft, feathered edge lit by a brass glow, while brass sparks burst
//           from the press and a small sun (to light) or moon (to dark) turns
//           in at the centre.
//   2. Out: the theme changes underneath, and a second wave opens from the
//           same point, uncovering the page in its new colours edge to edge.
//
// This is a plain fixed overlay on purpose. The View Transitions API (the
// browser snapshots the whole page) crashed the tab in some browsers with the
// page's WebGL canvases. The waves are a mask driven by two registered CSS
// custom properties (--tc-r, --tc-h); without @property support the curtain
// falls back to a hard-edged circle. With reduced motion the theme simply
// changes. Styles: index.css, "Theme switch waves".

const IN_MS = 520;
const OUT_MS = 680;
const IN_EASING = 'cubic-bezier(0.6, 0, 0.3, 1)';
const OUT_EASING = 'cubic-bezier(0.22, 0.7, 0.25, 1)';
// Width of the wave's soft edge, in px.
const FEATHER = 110;
const SPARKS = 18;
// --fam-bg of each theme (index.css, "Ink & Signal"). The curtain must be
// exactly the page colour it lands on, or the page jumps when it opens.
const BACKGROUND = { dark: '#101010', light: '#f5f4f0' };

// Filled sun with a ring of rays, and a half moon, drawn big at the press.
const SUN_SVG =
  '<svg viewBox="0 0 64 64"><g class="tg-rays" stroke="currentColor" stroke-width="3" stroke-linecap="round">' +
  '<path d="M32 4v7M32 53v7M4 32h7M53 32h7M12.2 12.2l5 5M46.8 46.8l5 5M12.2 51.8l5-5M46.8 17.2l5-5"/></g>' +
  '<circle cx="32" cy="32" r="13" fill="currentColor"/></svg>';
const MOON_SVG =
  '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>' +
  '<circle cx="9" cy="11" r="0.9" fill="rgba(3,19,27,0.16)"/><circle cx="11" cy="16.5" r="1.3" fill="rgba(3,19,27,0.12)"/></svg>';
// Particles thrown from the press: four-point stars to dark, clouds to light.
const STAR_SVG = '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 0c1 7 5 11 12 12-7 1-11 5-12 12-1-7-5-11-12-12 7-1 11-5 12-12z"/></svg>';
const CLOUD_SVG =
  '<svg viewBox="0 0 64 40"><path fill="currentColor" d="M18 38h32a12 12 0 0 0 1-24A17 17 0 0 0 19 12 13 13 0 0 0 18 38z"/></svg>';
const CLOUDS = 9;

/** Fired on document once the big sun or moon at the press has faded, so the
 *  switch under it can play its own change in view (ui/ThemeToggle). */
export const PRESS_CLEAR_EVENT = 'themeswitch:clear';
/** Fired on document when both waves are over. */
export const SWITCH_DONE_EVENT = 'themeswitch:done';

let lastPress = { x: 0, y: 0, at: -Infinity };
if (typeof window !== 'undefined') {
  window.addEventListener(
    'pointerdown',
    (event) => {
      lastPress = { x: event.clientX, y: event.clientY, at: performance.now() };
    },
    { capture: true, passive: true },
  );
}

/** Where the switch was pressed, or the focused control for keyboard use. */
const origin = () => {
  if (performance.now() - lastPress.at < 1500) return { x: lastPress.x, y: lastPress.y };
  const focused = document.activeElement;
  if (focused instanceof HTMLElement && focused !== document.body) {
    const rect = focused.getBoundingClientRect();
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  }
  return { x: window.innerWidth - 80, y: 40 };
};

// index.css registers --tc-r and --tc-h with @property, which is what makes
// them animatable; browsers with @property also have CSS.registerProperty.
const supportsWaves = () =>
  typeof CSS !== 'undefined' &&
  'registerProperty' in CSS &&
  CSS.supports('mask-image', 'radial-gradient(circle, #000, transparent)');

const el = (className: string) => {
  const node = document.createElement('div');
  node.className = className;
  node.setAttribute('aria-hidden', 'true');
  return node;
};

// 'in' while the first wave covers the page, 'out' while the second opens it.
let phase: 'idle' | 'in' | 'out' = 'idle';
// The latest switch press wins. A press during the first wave only changes
// which theme it lands on; a press during the second waits for it to finish
// and then runs a fresh pair of waves.
let latestApply: (() => void) | null = null;
let queued: { apply: () => void; dark: boolean } | null = null;

/** Whether the waves are running (the theme has not finished changing). */
export const isThemeSwitching = () => phase !== 'idle';

/**
 * Switches the theme between the two waves. `apply` updates the DOM to the
 * new theme; `dark` is the theme being switched to.
 */
export const runThemeTransition = (apply: () => void, dark: boolean) => {
  if (phase === 'in') {
    latestApply = apply;
    return;
  }
  if (phase === 'out') {
    queued = { apply, dark };
    return;
  }
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !document.body.animate) {
    apply();
    return;
  }
  phase = 'in';
  latestApply = apply;

  const { x, y } = origin();
  const reach = Math.ceil(Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y)));
  const waves = supportsWaves();
  const full = reach + FEATHER;

  // ---------------------------------------------------------------- curtain
  // The curtain is the new theme's colour with a texture of its own: stars
  // twinkling on the way to dark, sun rays from the press on the way to light.
  const curtain = el(`theme-curtain ${dark ? 'to-dark' : 'to-light'}`);
  curtain.style.backgroundColor = dark ? BACKGROUND.dark : BACKGROUND.light;
  curtain.style.setProperty('--tc-x', `${x}px`);
  curtain.style.setProperty('--tc-y', `${y}px`);
  if (waves) {
    curtain.classList.add('is-wave');
    curtain.style.setProperty('--tc-x', `${x}px`);
    curtain.style.setProperty('--tc-y', `${y}px`);
    curtain.style.setProperty('--tc-f', `${FEATHER}px`);
  } else {
    curtain.style.clipPath = `circle(0px at ${x}px ${y}px)`;
  }

  // Brass glow riding the wave's edge, one for each wave.
  const ring = (cls: string) => {
    const node = el(`theme-curtain-ring ${cls}`);
    Object.assign(node.style, {
      left: `${x - full}px`,
      top: `${y - full}px`,
      width: `${full * 2}px`,
      height: `${full * 2}px`,
    });
    return node;
  };
  const ringIn = ring('is-in');
  const ringOut = ring('is-out');

  // Sun or moon turning in at the press.
  const glyph = el('theme-glyph');
  glyph.innerHTML = dark ? MOON_SVG : SUN_SVG;
  glyph.classList.add(dark ? 'to-dark' : 'to-light');
  glyph.style.left = `${x}px`;
  glyph.style.top = `${y}px`;

  // Ripples: thin accent rings running out from the press after the wave.
  const ripples = [0, 1, 2].map(() => {
    const node = el('theme-ripple');
    node.style.left = `${x}px`;
    node.style.top = `${y}px`;
    return node;
  });

  // Light pouring out of the sun or moon.
  const halo = el(`theme-halo ${dark ? 'to-dark' : 'to-light'}`);
  halo.style.left = `${x}px`;
  halo.style.top = `${y}px`;

  // Stars scatter on the way to dark, clouds drift out on the way to light.
  const sparks: HTMLDivElement[] = [];
  const count = dark ? SPARKS : CLOUDS;
  for (let i = 0; i < count; i += 1) {
    const spark = el(dark ? 'theme-star' : 'theme-cloud');
    spark.innerHTML = dark ? STAR_SVG : CLOUD_SVG;
    spark.style.left = `${x}px`;
    spark.style.top = `${y}px`;
    sparks.push(spark);
  }

  document.body.append(curtain, ringIn, ringOut, ...ripples, halo, ...sparks, glyph);

  const finish = () => {
    document.documentElement.classList.remove('theme-switching');
    document.dispatchEvent(new Event(SWITCH_DONE_EVENT));
    curtain.remove();
    ringIn.remove();
    ringOut.remove();
    glyph.remove();
    halo.remove();
    ripples.forEach((node) => node.remove());
    sparks.forEach((spark) => spark.remove());
    phase = 'idle';
    const next = queued;
    queued = null;
    if (next) runThemeTransition(next.apply, next.dark);
  };

  // ------------------------------------------------------------- the press
  sparks.forEach((spark, i) => {
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.6;
    if (dark) {
      // Stars: shoot out, twinkle once on the way, settle and fade.
      const distance = 90 + Math.random() * 220;
      const dx = Math.cos(angle) * distance;
      const dy = Math.sin(angle) * distance;
      const size = 0.5 + Math.random() * 0.9;
      spark.animate(
        [
          { transform: `translate(-50%, -50%) translate(0, 0) scale(0) rotate(0deg)`, opacity: 0 },
          { opacity: 1, offset: 0.15 },
          { transform: `translate(-50%, -50%) translate(${dx * 0.7}px, ${dy * 0.7}px) scale(${size * 1.5}) rotate(45deg)`, opacity: 1, offset: 0.55 },
          { transform: `translate(-50%, -50%) translate(${dx}px, ${dy}px) scale(${size * 0.6}) rotate(90deg)`, opacity: 0 },
        ],
        { duration: 1000 + Math.random() * 500, delay: 80 + Math.random() * 160, easing: 'cubic-bezier(0.15, 0.7, 0.3, 1)', fill: 'both' },
      );
    } else {
      // Clouds: puff up and drift outward, slower and softer.
      const distance = 120 + Math.random() * 200;
      const dx = Math.cos(angle) * distance;
      const dy = Math.sin(angle) * distance * 0.6;
      const size = 0.6 + Math.random() * 0.8;
      spark.animate(
        [
          { transform: `translate(-50%, -50%) translate(0, 0) scale(0.2)`, opacity: 0 },
          { opacity: 0.95, offset: 0.25 },
          { transform: `translate(-50%, -50%) translate(${dx}px, ${dy}px) scale(${size})`, opacity: 0 },
        ],
        { duration: 1300 + Math.random() * 400, delay: Math.random() * 180, easing: 'cubic-bezier(0.2, 0.6, 0.3, 1)', fill: 'both' },
      );
    }
  });

  halo.animate(
    [
      { transform: 'translate(-50%, -50%) scale(0.2)', opacity: 0 },
      { transform: 'translate(-50%, -50%) scale(1)', opacity: 1, offset: 0.35 },
      { transform: 'translate(-50%, -50%) scale(2.6)', opacity: 0 },
    ],
    { duration: IN_MS + OUT_MS, easing: 'cubic-bezier(0.2, 0.6, 0.3, 1)', fill: 'both' },
  );

  const glyphRun = glyph.animate(
    [
      { transform: 'translate(-50%, -50%) scale(0.3) rotate(-90deg)', opacity: 0 },
      { transform: 'translate(-50%, -50%) scale(1.15) rotate(8deg)', opacity: 1, offset: 0.45 },
      { transform: 'translate(-50%, -50%) scale(1) rotate(0deg)', opacity: 1, offset: 0.7 },
      { transform: 'translate(-50%, -50%) scale(1.4) rotate(0deg)', opacity: 0 },
    ],
    { duration: IN_MS + OUT_MS * 0.6, easing: 'ease-out', fill: 'forwards' },
  );
  glyphRun.finished.catch(() => undefined).then(() => document.dispatchEvent(new Event(PRESS_CLEAR_EVENT)));

  const rippleScale = (reach * 0.9) / 40; // ripples are 80px across
  ripples.forEach((node, i) => {
    node.animate(
      [
        { transform: 'translate(-50%, -50%) scale(0.2)', opacity: 0 },
        { opacity: 0.85 - i * 0.2, offset: 0.12 },
        { transform: `translate(-50%, -50%) scale(${rippleScale})`, opacity: 0 },
      ],
      { duration: IN_MS + OUT_MS, delay: i * 140, easing: 'cubic-bezier(0.2, 0.6, 0.3, 1)', fill: 'both' },
    );
  });

  // ---------------------------------------------------------------- wave in
  // The ring's scale is linear in the eased progress, like the wave's
  // radius, so it stays on the wave's edge.
  ringIn.animate(
    [
      { transform: 'scale(0)', opacity: 0.9 },
      { transform: 'scale(0.8)', opacity: 1, offset: 0.8 },
      { transform: 'scale(1)', opacity: 0 },
    ],
    { duration: IN_MS, easing: IN_EASING, fill: 'forwards' },
  );
  const grow = waves
    ? curtain.animate({ '--tc-r': ['0px', `${full}px`] } as PropertyIndexedKeyframes, {
        duration: IN_MS,
        easing: IN_EASING,
        fill: 'forwards',
      })
    : curtain.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${reach}px at ${x}px ${y}px)`] },
        { duration: IN_MS, easing: IN_EASING, fill: 'forwards' },
      );

  grow.finished
    .catch(() => undefined)
    .then(() => {
      // Colour transitions are off while the theme flips, so what the second
      // wave uncovers is already the final colour, not a half-way tween.
      document.documentElement.classList.add('theme-switching');
      latestApply?.();
      latestApply = null;
      phase = 'out';
      // Give the new theme a frame to paint under the curtain, then open it.
      // Two frames, not one: this runs in a frame's animation step, so a
      // single requestAnimationFrame would still land before that frame's
      // style pass, and the flip and the line below would be styled together.
      requestAnimationFrame(() => requestAnimationFrame(() => {
        // Transitions come back on while the curtain still covers the page.
        // The colours have already changed, so none of them starts, and the
        // page is restyled once here, unseen, not as the second wave ends.
        document.documentElement.classList.remove('theme-switching');
        // --------------------------------------------------------- wave out
        const open = waves
          ? curtain.animate({ '--tc-h': ['0px', `${full}px`] } as PropertyIndexedKeyframes, {
              duration: OUT_MS,
              easing: OUT_EASING,
              fill: 'forwards',
            })
          : curtain.animate({ opacity: [1, 0] }, { duration: OUT_MS * 0.6, easing: 'ease-out', fill: 'forwards' });
        if (waves) {
          ringOut.animate(
            [
              { transform: 'scale(0)', opacity: 0.8 },
              { transform: 'scale(0.75)', opacity: 0.6, offset: 0.75 },
              { transform: 'scale(1)', opacity: 0 },
            ],
            { duration: OUT_MS, easing: OUT_EASING, fill: 'forwards' },
          );
        }
        open.finished.catch(() => undefined).then(finish);
      }));
    });
};
