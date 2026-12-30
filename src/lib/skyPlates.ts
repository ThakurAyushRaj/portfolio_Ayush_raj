// The pictures of the theme change, kept ready for it: they are drawn once for a
// window's size, by a worker, when the page has nothing else to do or the
// pointer comes to the switch (ui/ThemeToggle.tsx).

import type { Plate } from '@/lib/skyArt';
import type { SkyOrder } from '@/lib/skyArt.worker';

/** Finished pictures by name (lib/skyArt.ts), and the window they were drawn for. */
export interface SkyPlates { w: number; h: number; plates: Map<string, HTMLCanvasElement> }

let asked: { w: number; h: number; ready: Promise<SkyPlates | null> } | null = null;

const toCanvas = ({ w, h, W, H, px }: Plate) => {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  // Kept in plain memory: it is set once and never drawn on again.
  canvas.getContext('2d', { willReadFrequently: true })?.putImageData(new ImageData(px, W, H), 0, 0);
  return canvas;
};

const draw = (order: SkyOrder) => new Promise<SkyPlates | null>((done) => {
  const plates = new Map<string, HTMLCanvasElement>();
  let worker: Worker;
  const end = (whole: boolean) => { worker?.terminate(); done(whole ? { w: order.w, h: order.h, plates } : null); };
  try {
    worker = new Worker(new URL('./skyArt.worker.ts', import.meta.url), { type: 'module' });
  } catch {
    done(null);
    return;
  }
  worker.onmessage = ({ data }: MessageEvent<Plate | 'done'>) => { if (data === 'done') end(true); else plates.set(data.name, toCanvas(data)); };
  worker.onerror = () => end(false);
  worker.postMessage(order);
});

/**
 * Has the pictures drawn for the window as it is now, or gives those there are.
 * A phone's address bar comes and goes: a little more or less height is no new window.
 */
export const prepareSky = () => {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return Promise.resolve(null);
  const w = document.documentElement.clientWidth;
  const h = window.innerHeight;
  if (asked && asked.w === w && Math.abs(asked.h - h) < h * 0.2) return asked.ready;
  const order = { w, h, scale: Math.min(window.devicePixelRatio || 1, 1.5, 2200 / w) };
  asked = { w, h, ready: draw(order) };
  return asked.ready;
};
