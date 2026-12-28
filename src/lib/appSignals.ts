import type { Curve } from '@/lib/ease';

// One-shot signals between the splash screen and the page behind it.
//
// scene-settled  the brass sculpture's WebGL scene is ready, or failed to
//                start; the splash stops waiting for it either way.
// page-mounted   the page stands behind the splash (Page.tsx); its sections are
//                still to be laid out.
// page-built     every section is laid out (offscreenSections). Before that
//                nothing below the header has its real place or size.
// shutter        everything is in, and the splash's shutter clicks.
// splash-reveal  the splash has started opening onto the page; the sculpture
//                gathers and the hero enters only from this moment, so the
//                entrance is seen.
// figure-landed  the sculpture has come from the splash to its place behind the
//                page; until then it floats above everything.
// portrait-formed  the portrait stands in its place in the hero, all its dust
//                arrived; its frame closes in on it. Never fired without WebGL.
type SignalName = 'scene-settled' | 'page-mounted' | 'page-built' | 'shutter' | 'splash-reveal' | 'figure-landed' | 'portrait-formed';
/** The splash is on its way to this share of the load, 0 to 1, and there in `ms`, along this curve. */
export interface Load { value: number; ms: number; curve: Curve }

const fired: Record<SignalName, boolean> = {
  'scene-settled': false,
  'page-mounted': false,
  'page-built': false,
  shutter: false,
  'splash-reveal': false,
  'figure-landed': false,
  'portrait-formed': false,
};
const target = new EventTarget();
let load: Load = { value: 0, ms: 1, curve: [0, 0, 1, 1] };
const loadListeners = new Set<(load: Load) => void>();

export const appSignals = {
  /** Where the splash's progress goes next. The sculpture gathers in step with it. */
  setLoad(next: Load) {
    load = next;
    loadListeners.forEach((fn) => fn(next));
  },
  /** Runs fn with where the progress goes now, and whenever that changes. Returns an unsubscribe. */
  onLoad(fn: (load: Load) => void) {
    fn(load);
    loadListeners.add(fn);
    return () => void loadListeners.delete(fn);
  },

  emit(name: SignalName) {
    if (fired[name]) return;
    fired[name] = true;
    target.dispatchEvent(new Event(name));
  },

  has(name: SignalName) {
    return fired[name];
  },

  /** Runs the callback once the signal fires (at once if it already has). Returns an unsubscribe. */
  on(name: SignalName, callback: () => void) {
    if (fired[name]) {
      callback();
      return () => {};
    }
    target.addEventListener(name, callback, { once: true });
    return () => target.removeEventListener(name, callback);
  },

  /** Starts something at the signal. Returns what stops it again, or keeps it from starting. */
  start(name: SignalName, begin: () => () => void) {
    let stop: (() => void) | undefined;
    const off = this.on(name, () => {
      stop = begin();
    });
    return () => {
      off();
      stop?.();
    };
  },
};
