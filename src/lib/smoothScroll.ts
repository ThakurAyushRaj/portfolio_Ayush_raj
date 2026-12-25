import Lenis from 'lenis';
import { cancelFrame, frame } from 'framer-motion';
import { frameTime } from '@/lib/frameTime';
import { onPace } from '@/lib/pace';
import { startScrollShield } from '@/lib/scrollShield';
import { setExternalScroll, setScrollY, whenAtRest } from '@/lib/viewport';

// Wheel and trackpad scrolling eased with Lenis, so a mouse wheel glides
// instead of jumping ~100px per notch. Touch keeps the browser's own native
// scrolling, which is already smooth, and reduced motion turns it all off.
// Every scripted scroll on the site goes through smoothScrollTo, so clicks
// on nav links use the same easing as the wheel instead of fighting it.
//
// Trackpads go through Lenis too. Scrolled natively, the page moves on the
// compositor while the dial, the beam, the sculpture and the marquee follow
// it from the main thread a frame later, so they shake against the page;
// and a Windows touchpad's uneven deltas reach the screen unsmoothed. With
// Lenis the page and everything tied to it move together, in one frame.
//
// It only runs while there is something to move: a loop that ran all the time
// kept the whole page drawing 60 frames a second while nobody touched it. And
// where the page cannot keep that up (lib/pace.ts), the browser scrolls by
// itself again: its own scrolling does not wait for the page.

const NAV_OFFSET = 75;
const easeOutExpo = (t: number) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t));

// How a wheel, trackpad or key scroll glides to its target: it covers the same
// share of what is left in every frame (Lenis's own easing at lerp 0.1) until
// it has slowed to one device pixel a frame, then keeps that speed and stops.
//
// Without the second part the easing never arrives: the screen can only show
// whole pixels, so the last dozen came one at a time with longer and longer
// waits between them, over half a second. That crawl is what read as a slow,
// shaky end to every scroll, most of all at the top and bottom of the page,
// where there is no further scroll to cover it.
const EASE_RATE = 6; // share of the distance per second (lerp 0.1 at 60 Hz)
// The shortest glide, in seconds. A slow trackpad pan sends a pixel at a time;
// it stays one motion instead of stopping after each.
const MIN_GLIDE = 0.08;

function glide(distance: number, landingSpeed: number) {
  const slowDown = landingSpeed / EASE_RATE; // the distance left where the speed gets there
  const left = Math.max(distance, 0.01);
  if (left <= slowDown) return { duration: Math.max(MIN_GLIDE, left / landingSpeed), easing: (t: number) => t };
  const easeTime = Math.log(left / slowDown) / EASE_RATE;
  const duration = easeTime + slowDown / landingSpeed;
  return {
    duration,
    easing: (t: number) => {
      const time = t * duration;
      const rest = time < easeTime ? left * Math.exp(-EASE_RATE * time) : (duration - time) * landingSpeed;
      return 1 - rest / left;
    },
  };
}

let lenis: Lenis | null = null;

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function startSmoothScroll(): () => void {
  if (lenis || prefersReducedMotion()) return () => {};
  let stop: (() => void) | undefined;
  let cancel: (() => void) | undefined;
  const stopShield = startScrollShield();
  const offPace = onPace(({ level }) => {
    if (level < 2) stop ??= startLenis();
    else if (stop) {
      cancel = whenAtRest(() => {
        stop?.();
        stop = () => {};
      });
    }
  });
  return () => {
    offPace();
    stopShield();
    cancel?.();
    stop?.();
  };
}

function startLenis(): () => void {
  // Touch-only devices: nothing to smooth, native momentum scrolling wins.
  if (!window.matchMedia('(any-pointer: fine)').matches) return () => {};

  // Time between frames, in ms: the shortest recent one, so a late frame does
  // not count. The landing moves one device pixel every frame at 60 Hz, every
  // second frame at 120 Hz, and so on: always an even step.
  let framePeriod = 1000 / 60;
  let lastFrame = 0;
  const landingSpeed = () => {
    const framesPerPixel = Math.max(1, Math.round(1000 / 60 / framePeriod));
    return 1000 / (framePeriod * framesPerPixel) / (window.devicePixelRatio || 1);
  };

  const instance = new Lenis({
    // Set for each gesture, just before Lenis starts moving for it.
    virtualScroll: ({ deltaY }) => {
      const target = Math.min(instance.limit, Math.max(0, instance.targetScroll + deltaY));
      Object.assign(instance.options, glide(Math.abs(target - instance.animatedScroll), landingSpeed()));
      return true;
    },
    smoothWheel: true,
    syncTouch: false,
    // Arrow keys, Space and Page Up/Down glide the same way as the wheel.
    smoothKeyboard: true,
    // Driven from framer-motion's frame loop below, not a rAF of its own.
    autoRaf: false,
    // Scrollable panels (command palette list, project dialog) scroll natively.
    allowNestedScroll: true,
  });
  lenis = instance;

  // Lenis works out the new position first thing in each frame, in the read
  // step, and every per-frame loop follows that position. The page itself is
  // moved last, once they have all written their styles: moving it makes the
  // browser bring style and layout up to date on the spot, and done first that
  // was repeated at the end of the frame, for everything written since. The
  // last step of a scroll is written at once, as Lenis reads it back.
  let pendingY: number | null = null;
  const movePage = () => {
    if (pendingY === null) return;
    const top = pendingY;
    pendingY = null;
    window.scrollTo({ top, behavior: 'instant' });
  };
  const internals = instance as unknown as { setScroll: (y: number) => void; startRaf: () => void; time: number; readonly isAnimating: boolean };
  internals.setScroll = (y) => {
    pendingY = y;
    if (internals.isAnimating) frame.postRender(movePage);
    else movePage();
  };

  // It eases by the frame's own time (see frameTime), so each step is even.
  let running = false;
  const step = ({ timestamp }: { timestamp: number }) => {
    const now = frameTime(timestamp);
    const gap = now - lastFrame;
    if (lastFrame && gap > 2) framePeriod = Math.min(gap, framePeriod * 1.02);
    // The first frame of a scroll is as long as any other.
    if (!lastFrame) internals.time = now - framePeriod;
    lastFrame = now;
    instance.raf(now);
    if (internals.isAnimating) return;
    running = false;
    cancelFrame(step);
  };
  // Lenis calls this whenever it has something to move.
  internals.startRaf = () => {
    if (running) return;
    running = true;
    lastFrame = 0;
    frame.read(step, true);
  };
  setExternalScroll(true);
  const offScroll = instance.on('scroll', () => setScrollY(instance.animatedScroll));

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
    cancelFrame(step);
    cancelFrame(movePage);
    offScroll();
    instance.destroy();
    lenis = null;
    setExternalScroll(false);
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
