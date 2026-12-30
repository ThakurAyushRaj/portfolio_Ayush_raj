import React, { useEffect, useRef } from 'react';
import { appSignals } from '@/lib/appSignals';
import { LANDED_MS } from '@/lib/opening';
import { onPace } from '@/lib/pace';
import { isPageHeld, onPageHeld, onViewportResize, viewport } from '@/lib/viewport';
import type { FluidNote } from './fluid/scene';
import type { ToFluid } from './fluid/worker';

// A trail of ink behind the cursor: a small fluid simulation (React Bits'
// "Splash Cursor"). It is worked out and drawn in a worker (fluid/scene.ts), so
// moving the pointer never holds up the page, and it sleeps three seconds after
// the last movement.

// Start once the loading screen has set everything down (lib/opening.ts) and the
// portrait has had its ripple.
const START_MS = LANDED_MS + 1200;

const screenNow = () => ({ is: 'screen', width: viewport.width, height: viewport.height, ratio: window.devicePixelRatio || 1 }) as const;
const isLight = () => document.documentElement.classList.contains('light');

const startFluid = (host: HTMLElement): (() => void) => {
  let tell: (note: FluidNote) => void = () => {};
  let release: () => void = () => {};
  let stopped = false;

  // A fresh canvas per run, removed with its WebGL context on teardown, so
  // remounts (hot reload in development) never leave old contexts behind.
  const begin = (inWorker: boolean) => {
    const canvas = document.createElement('canvas');
    canvas.id = 'fluid';
    canvas.className = 'w-screen h-screen block pointer-events-none';
    host.appendChild(canvas);
    if (inWorker) {
      const worker = new Worker(new URL('./fluid/worker.ts', import.meta.url), { type: 'module' });
      const giveUp = () => {
        release();
        if (!stopped) begin(false);
      };
      worker.onmessage = giveUp;
      worker.onerror = giveUp;
      const offscreen = canvas.transferControlToOffscreen();
      worker.postMessage({ canvas: offscreen, first: screenNow(), light: isLight() } satisfies ToFluid, [offscreen]);
      tell = (note) => worker.postMessage(note);
      release = () => {
        worker.terminate();
        canvas.remove();
      };
      return;
    }
    release = () => canvas.remove();
    void import('./fluid/scene').then(({ createFluid }) => {
      const fluid = stopped ? null : createFluid(canvas, screenNow(), isLight());
      if (!fluid) return canvas.remove();
      tell = fluid.note;
      release = () => {
        fluid.stop();
        canvas.remove();
      };
    });
  };
  begin(typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined' && 'transferControlToOffscreen' in HTMLCanvasElement.prototype);

  let lastX = -1;
  let lastY = -1;
  const onMouseDown = (e: MouseEvent) => tell({ is: 'press', x: e.clientX, y: e.clientY });
  const onMouseMove = (e: MouseEvent) => {
    // Chrome sends a mousemove after every scroll to refresh hover state, with
    // the cursor where it was. Only real movement counts.
    if (e.clientX === lastX && e.clientY === lastY) return;
    if (isPageHeld()) return; // a dialog covers it
    lastX = e.clientX;
    lastY = e.clientY;
    tell({ is: 'move', x: lastX, y: lastY });
  };
  const onTouch = (e: TouchEvent) => {
    const touch = e.targetTouches[0];
    if (touch) tell({ is: e.type === 'touchstart' ? 'rest' : 'move', x: touch.clientX, y: touch.clientY });
  };
  const themes = new MutationObserver(() => tell({ is: 'theme', light: isLight() }));
  themes.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  window.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mousemove', onMouseMove, { passive: true });
  window.addEventListener('touchstart', onTouch, { passive: true });
  window.addEventListener('touchmove', onTouch, { passive: true });
  const offResize = onViewportResize(() => tell(screenNow()));
  const offHeld = onPageHeld(() => tell({ is: 'held', held: isPageHeld() }));

  return () => {
    stopped = true;
    themes.disconnect();
    window.removeEventListener('mousedown', onMouseDown);
    window.removeEventListener('mousemove', onMouseMove);
    window.removeEventListener('touchstart', onTouch);
    window.removeEventListener('touchmove', onTouch);
    offResize();
    offHeld();
    release();
  };
};

export const SplashCursor: React.FC = () => {
  const hostRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let stop: (() => void) | undefined;
    let timer = 0;
    // Nor on a computer that has enough to do with the page (lib/pace.ts).
    let tooMuch = false;
    const offPace = onPace(({ level }) => {
      tooMuch = level > 0;
      if (tooMuch) stop?.();
    });
    const offReveal = appSignals.on('splash-reveal', () => {
      timer = window.setTimeout(() => {
        if (hostRef.current && !tooMuch) stop = startFluid(hostRef.current);
      }, START_MS);
    });
    return () => {
      offPace();
      offReveal();
      window.clearTimeout(timer);
      stop?.();
    };
  }, []);

  return <div ref={hostRef} className="fixed top-0 left-0 z-[1] pointer-events-none w-full h-full" />;
};
