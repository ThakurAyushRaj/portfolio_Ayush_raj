// The time of the frame being drawn: the same value in every callback of
// that frame, and steps that match the display exactly.
//
// framer-motion stamps each frame with performance.now() when its callbacks
// start, which lands anywhere from 0 to a few ms after the frame began,
// depending on what ran first (the wheel handler, other callbacks). Anything
// eased by those uneven gaps (the smooth scroll, the dial needle, the
// marquee) moves in uneven steps, and on a steady 60 or 120 Hz screen that
// reads as jitter. The document timeline's time is the frame's own start
// time, the one requestAnimationFrame passes, in Chrome, Safari and Firefox.
export function frameTime(fallback: number): number {
  const time = (document.timeline as DocumentTimeline | undefined)?.currentTime;
  return typeof time === 'number' ? time : fallback;
}
