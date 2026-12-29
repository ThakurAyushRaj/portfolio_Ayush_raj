// Small sums for movement, shared by the page and its workers.

export const clamp = (x: number, low: number, high: number) => Math.min(high, Math.max(low, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** On the way to target, by the same share of what is left in every second, whatever the frame rate. */
export const damp = (current: number, target: number, lambda: number, dt: number) =>
  current + (target - current) * (1 - Math.exp(-lambda * dt));

/** The two handles of a curve, as in cubic-bezier(). */
export type Curve = [x1: number, y1: number, x2: number, y2: number];
/** What cubic-bezier() gives after a share t of the time, for what no animation can move. */
export const onCurve = ([x1, y1, x2, y2]: Curve, t: number) => {
  if (t <= 0 || t >= 1) return t <= 0 ? 0 : 1;
  const at = (a: number, b: number, u: number) => 3 * a * u * (1 - u) ** 2 + 3 * b * u * u * (1 - u) + u ** 3;
  let [low, high] = [0, 1];
  for (let i = 0; i < 16; i++) {
    const u = (low + high) / 2;
    if (at(x1, x2, u) < t) low = u;
    else high = u;
  }
  return at(y1, y2, (low + high) / 2);
};

/** One easing for every entrance: a quick start that settles softly. */
export const EASE_OUT = [0.22, 1, 0.36, 1] as const;
