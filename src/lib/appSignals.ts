// One-shot signals between the splash screen and the page behind it.
//
// scene-settled  the brass sculpture's WebGL scene is ready, or failed to
//                start; the splash stops waiting for it either way.
// splash-reveal  the splash has started opening onto the page; the sculpture
//                gathers and the hero enters only from this moment, so the
//                entrance is seen.
type SignalName = 'scene-settled' | 'splash-reveal';

const fired: Record<SignalName, boolean> = {
  'scene-settled': false,
  'splash-reveal': false,
};
const target = new EventTarget();

export const appSignals = {
  /** The splash's load progress, 0 to 1. The sculpture gathers in step with it. */
  loadProgress: 0,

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
};
