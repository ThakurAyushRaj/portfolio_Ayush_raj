import Lenis from 'lenis';

// Wheel and trackpad scrolling eased with Lenis, so a mouse wheel glides
// instead of jumping ~100px per notch. Touch keeps the browser's own native
// scrolling, which is already smooth, and reduced motion turns it all off.
// Every scripted scroll on the site goes through smoothScrollTo, so clicks
// on nav links use the same easing as the wheel instead of fighting it.

const NAV_OFFSET = 75;
const easeOutExpo = (t: number) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t));

let lenis: Lenis | null = null;

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function startSmoothScroll(): () => void {
  if (lenis || prefersReducedMotion()) return () => {};
  // Touch-only devices: nothing to smooth, native momentum scrolling wins.
  if (!window.matchMedia('(any-pointer: fine)').matches) return () => {};

  const instance = new Lenis({
    lerp: 0.1,
    smoothWheel: true,
    syncTouch: false,
    // Arrow keys, Space and Page Up/Down glide the same way as the wheel.
    smoothKeyboard: true,
    autoRaf: true,
    // Scrollable panels (command palette list, project dialog) scroll natively.
    allowNestedScroll: true,
  });
  lenis = instance;

  // Modals lock the page by setting overflow: hidden on <body>; Lenis must
  // stop too, or the wheel would keep scrolling the page behind the modal.
  const syncLock = () => {
    if (document.body.style.overflow === 'hidden') instance.stop();
    else instance.start();
  };
  const lockObserver = new MutationObserver(syncLock);
  lockObserver.observe(document.body, { attributes: true, attributeFilter: ['style'] });

  // Plain in-page links (footer) get the same eased scroll as the navbar.
  const onClick = (event: MouseEvent) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey) return;
    const link = (event.target as Element | null)?.closest?.('a[href^="#"]');
    const id = link?.getAttribute('href')?.slice(1);
    const target = id ? document.getElementById(id) : null;
    if (!target) return;
    event.preventDefault();
    smoothScrollTo(target);
  };
  document.addEventListener('click', onClick);

  return () => {
    document.removeEventListener('click', onClick);
    lockObserver.disconnect();
    instance.destroy();
    lenis = null;
  };
}

/** Scroll to a page offset, or to an element's top minus the navbar height. */
export function smoothScrollTo(target: number | HTMLElement, offset = target instanceof HTMLElement ? -NAV_OFFSET : 0) {
  const top =
    typeof target === 'number'
      ? target + offset
      : target.getBoundingClientRect().top + window.scrollY + offset;
  const y = Math.max(0, top);

  if (lenis) {
    lenis.scrollTo(y, {
      duration: 1.15,
      easing: easeOutExpo,
      // Off-screen sections render as they come near and can settle a few
      // pixels off their placeholder height; land exactly on the element.
      onComplete:
        typeof target === 'number'
          ? undefined
          : () => {
              const limit = document.documentElement.scrollHeight - window.innerHeight;
              const exact = Math.min(limit, Math.max(0, target.getBoundingClientRect().top + window.scrollY + offset));
              if (Math.abs(exact - window.scrollY) > 2) lenis?.scrollTo(exact, { duration: 0.35, easing: easeOutExpo });
            },
    });
    return;
  }
  window.scrollTo({ top: y, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
}
