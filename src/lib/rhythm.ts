// Whether frames come in time: for the page's own thread (lib/pace.ts) and for
// the worker that draws the figure (ui/sculpture/scene.ts).

// A stretch: this many frames, or this long where frames are few; and the share
// of late ones that is a stutter.
const STRETCH = 80;
const STRETCH_MS = 1500;
const TOO_MANY = 0.3;
/** With this many late ones a single stretch is enough. */
const FAR_TOO_MANY = 0.65;
/** Longer than this is not a rhythm: a pause, another tab. */
const PAUSE_MS = 1200;

/** Returns a function to call with every gap between two frames. It answers 1
    when too many were later than `late` in two stretches in a row, or far too
    many in one; 2 when they took `crawl` or more on average; 0 otherwise. */
export function createRhythm(late: number, crawl = Infinity): (gap: number) => 0 | 1 | 2 {
  let [frames, time, lates, bad] = [0, 0, 0, 0];
  return (gap) => {
    if (gap > PAUSE_MS) return 0;
    frames++;
    time += gap;
    if (gap > late) lates++;
    if (frames < STRETCH && (time < STRETCH_MS || frames < 6)) return 0;
    const [share, mean] = [lates / frames, time / frames];
    bad = share > FAR_TOO_MANY ? 2 : share > TOO_MANY ? bad + 1 : 0;
    [frames, time, lates] = [0, 0, 0];
    if (mean < crawl && bad < 2) return 0;
    bad = 0;
    return mean < crawl ? 1 : 2;
  };
}
