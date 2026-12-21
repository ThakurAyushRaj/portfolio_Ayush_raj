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
const BACKGROUND = { dark: '#03131b', light: '#f5f4f0' };

const SUN_SVG =
  '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round">' +
  '<circle cx="24" cy="24" r="8.5"/>' +
  '<path d="M24 5v5M24 38v5M5 24h5M38 24h5M10.6 10.6l3.5 3.5M33.9 33.9l3.5 3.5M10.6 37.4l3.5-3.5M33.9 14.1l3.5-3.5"/></svg>';
const MOON_SVG =
  '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round">' +
  '<path d="M38 29.5A15 15 0 0 1 18.5 10a15 15 0 1 0 19.5 19.5z"/>' +
  '<path d="M33 9.5l.9 2.3 2.3.9-2.3.9-.9 2.3-.9-2.3-2.3-.9 2.3-.9z" stroke-width="1.6"/></svg>';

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

  // Sparks thrown out from the press.
  const sparks: HTMLDivElement[] = [];
  for (let i = 0; i < SPARKS; i += 1) {
    const spark = el('theme-spark');
    spark.style.left = `${x}px`;
    spark.style.top = `${y}px`;
    sparks.push(spark);
  }

  document.body.append(curtain, ringIn, ringOut, ...ripples, ...sparks, glyph);

  const finish = () => {
    document.documentElement.classList.remove('theme-switching');
    curtain.remove();
    ringIn.remove();
    ringOut.remove();
    glyph.remove();
    ripples.forEach((node) => node.remove());
    sparks.forEach((spark) => spark.remove());
    phase = 'idle';
    const next = queued;
    queued = null;
    if (next) runThemeTransition(next.apply, next.dark);
  };

  // ------------------------------------------------------------- the press
  sparks.forEach((spark, i) => {
    const angle = (i / SPARKS) * Math.PI * 2 + Math.random() * 0.5;
    const distance = 70 + Math.random() * 120;
    const dx = Math.cos(angle) * distance;
    const dy = Math.sin(angle) * distance;
    const size = 0.6 + Math.random() * 0.9;
    spark.animate(
      [
        { transform: `translate(-50%, -50%) translate(0, 0) scale(${size})`, opacity: 0 },
        { opacity: 1, offset: 0.15 },
        { transform: `translate(-50%, -50%) translate(${dx}px, ${dy}px) scale(0)`, opacity: 0 },
      ],
      { duration: 700 + Math.random() * 350, easing: 'cubic-bezier(0.15, 0.7, 0.3, 1)', fill: 'forwards' },
    );
  });

  glyph.animate(
    [
      { transform: 'translate(-50%, -50%) scale(0.3) rotate(-90deg)', opacity: 0 },
      { transform: 'translate(-50%, -50%) scale(1.15) rotate(8deg)', opacity: 1, offset: 0.45 },
      { transform: 'translate(-50%, -50%) scale(1) rotate(0deg)', opacity: 1, offset: 0.7 },
      { transform: 'translate(-50%, -50%) scale(1.4) rotate(0deg)', opacity: 0 },
    ],
    { duration: IN_MS + OUT_MS * 0.6, easing: 'ease-out', fill: 'forwards' },
  );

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
      requestAnimationFrame(() => {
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
      });
    });
};
