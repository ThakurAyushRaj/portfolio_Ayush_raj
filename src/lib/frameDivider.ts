// Heavy canvases (the sculpture, the fluid cursor) draw about 60 times a
// second at most, at an even rhythm: every frame on a 60 to 119 Hz screen,
// every 2nd frame at 120 to 179 Hz, every 3rd at 180 Hz, every 4th at 240 Hz.
//
// Skipping frames that come "too soon" after the last draw, by time, gives an
// uneven 1-2-1-2 rhythm on 90, 100 or 165 Hz screens (45 to 53 draws a second
// with mixed gaps), which reads as judder. Counting frames does not.
//
// The screen's frame time is the median of the last 60 frame deltas, so a few
// late frames don't move it, and a new divisor must come up twice in a row
// (about 2 s) before it is used, so a rate on a boundary doesn't flip.

const SAMPLES = 60;
const TARGET_MS = 1000 / 60;

/** Returns a function to call once per frame with the time since the last
 *  frame (ms); it answers whether to draw this frame. */
export function createFrameDivider(): (deltaMs: number) => boolean {
  const samples: number[] = [];
  let every = 1;
  let pending = 1;
  let streak = 0;
  let count = 0;
  return (deltaMs) => {
    // Ignore the first frame after a pause and anything that isn't a frame.
    if (deltaMs > 2 && deltaMs < 50) {
      samples.push(deltaMs);
      if (samples.length > SAMPLES) samples.shift();
    }
    count++;
    if (count % SAMPLES === 0 && samples.length >= SAMPLES / 2) {
      const sorted = [...samples].sort((a, b) => a - b);
      const frameMs = sorted[sorted.length >> 1];
      const next = Math.max(1, Math.floor(TARGET_MS / frameMs + 0.1));
      if (next === every) streak = 0;
      else if (next === pending) {
        if (++streak >= 2) {
          every = next;
          streak = 0;
        }
      } else {
        pending = next;
        streak = 1;
      }
    }
    return count % every === 0;
  };
}
