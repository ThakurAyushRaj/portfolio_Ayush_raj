// Theme switch animation: a curtain in the new theme's background colour
// grows from the switch as a circle with a glowing brass ring on its edge,
// the theme changes underneath it, and the curtain fades away to show the
// page in its new colours.
//
// This is a plain fixed overlay on purpose. The View Transitions API (the
// browser snapshots the whole page) crashed the tab in some browsers with the
// page's WebGL canvases, and this needs nothing beyond CSS animations.
// With reduced motion the theme simply changes. Styles: index.css,
// "Theme switch curtain".

const GROW_MS = 560;
const FADE_MS = 420;
const EASING = 'cubic-bezier(0.65, 0, 0.25, 1)';
// --fam-bg of each theme (index.css, "One family").
const BACKGROUND = { dark: '#131210', light: '#f6f1e7' };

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

let running = false;
// The latest switch press wins: pressing again while the curtain runs only
// changes which theme it lands on.
let latestApply: (() => void) | null = null;

/**
 * Switches the theme behind the curtain. `apply` updates the DOM to the new
 * theme; `dark` is the theme being switched to.
 */
export const runThemeTransition = (apply: () => void, dark: boolean) => {
  if (running) {
    latestApply = apply;
    return;
  }
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !document.body.animate) {
    apply();
    return;
  }
  running = true;
  latestApply = apply;

  const { x, y } = origin();
  const reach = Math.ceil(Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y)));

  const curtain = document.createElement('div');
  curtain.className = 'theme-curtain';
  curtain.setAttribute('aria-hidden', 'true');
  curtain.style.background = dark ? BACKGROUND.dark : BACKGROUND.light;
  curtain.style.setProperty('--curtain-x', `${x}px`);
  curtain.style.setProperty('--curtain-y', `${y}px`);
  const ring = document.createElement('div');
  ring.className = 'theme-curtain-ring';
  ring.setAttribute('aria-hidden', 'true');
  Object.assign(ring.style, {
    left: `${x - reach}px`,
    top: `${y - reach}px`,
    width: `${reach * 2}px`,
    height: `${reach * 2}px`,
  });
  document.body.append(curtain, ring);

  const finish = () => {
    curtain.remove();
    ring.remove();
    running = false;
  };

  ring.animate(
    [
      // Linear in the eased progress, like the curtain's radius, so the ring
      // stays on the curtain's edge; it fades over the last stretch.
      { transform: 'scale(0)', opacity: 1 },
      { transform: 'scale(0.85)', opacity: 1, offset: 0.85 },
      { transform: 'scale(1)', opacity: 0 },
    ],
    { duration: GROW_MS, easing: EASING, fill: 'forwards' },
  );

  const grow = curtain.animate(
    { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${reach}px at ${x}px ${y}px)`] },
    { duration: GROW_MS, easing: EASING, fill: 'forwards' },
  );
  grow.finished
    .catch(() => undefined)
    .then(() => {
      latestApply?.();
      latestApply = null;
      // Give the new theme a frame to paint under the curtain, then lift it.
      requestAnimationFrame(() => {
        const fade = curtain.animate({ opacity: [1, 0] }, { duration: FADE_MS, easing: 'ease-out', fill: 'forwards' });
        fade.finished.catch(() => undefined).then(finish);
      });
    });
};
