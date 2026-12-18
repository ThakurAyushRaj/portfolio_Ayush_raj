// One-shot signals between the splash screen and the 3D robot.
//
// robot-settled  the robot model has loaded, or failed to; the splash stops
//                waiting for it either way.
// splash-reveal  the splash has started opening onto the page; the robot pops
//                in and greets only from this moment, so its entrance is seen.
type SignalName = 'robot-settled' | 'splash-reveal';

const fired: Record<SignalName, boolean> = {
  'robot-settled': false,
  'splash-reveal': false,
};
const target = new EventTarget();

export const appSignals = {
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
