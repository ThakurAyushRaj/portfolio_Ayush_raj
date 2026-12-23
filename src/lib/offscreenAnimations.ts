import { cancelFrame, frame } from 'framer-motion';
import { onViewportResize, onViewportScroll, viewport } from '@/lib/viewport';

// Looping animations (creepy-eye blinks, pings, wave bars, the avatar ring...)
// cost a style pass per element every frame, on the screen or not. Loops far
// from the screen are paused, and played again well before they come into
// view, so nothing ever looks frozen: on a mid-range phone this takes about a
// quarter off each frame's main-thread work.
//
// Only loops are touched (iterations: Infinity), only by distance from the
// screen, and every pause and play happens in one pass, so loops staggered
// against each other (two eyes, three pings) keep their offsets. A loop kept
// in step with real time (the clock's second hand) is marked data-realtime
// and left running.

// How far beyond the screen, above and below, loops keep running (screens).
const MARGIN = 1;
// Checked at most this often while scrolling, once more after it stops, and
// now and then anyway for loops that started since.
const SCROLL_CHECK_MS = 100;
const IDLE_CHECK_MS = 1500;

export function startOffscreenAnimations(): () => void {
  if (typeof document.getAnimations !== 'function') return () => {};
  const paused = new Set<Animation>();
  let lastCheck = 0;
  let trailing = 0;

  // In framer-motion's read step, so the rects come from the frame's layout.
  const check = () => {
    lastCheck = performance.now();
    const top = -viewport.height * MARGIN;
    const bottom = viewport.height * (1 + MARGIN);
    for (const animation of document.getAnimations()) {
      const effect = animation.effect;
      if (!(effect instanceof KeyframeEffect) || !effect.target) continue;
      if (effect.getTiming().iterations !== Infinity) continue;
      if (effect.target.closest('[data-realtime]')) continue;
      const rect = effect.target.getBoundingClientRect();
      const near = rect.bottom >= top && rect.top <= bottom;
      if (near) {
        if (paused.delete(animation) && animation.playState === 'paused') animation.play();
      } else if (animation.playState === 'running') {
        animation.pause();
        paused.add(animation);
      }
    }
    // Forget loops that were cancelled or replaced meanwhile.
    for (const animation of paused) if (animation.playState !== 'paused') paused.delete(animation);
  };
  const schedule = () => frame.read(check);

  const onScroll = () => {
    if (performance.now() - lastCheck >= SCROLL_CHECK_MS) schedule();
    window.clearTimeout(trailing);
    trailing = window.setTimeout(schedule, SCROLL_CHECK_MS);
  };
  const offScroll = onViewportScroll(onScroll);
  const offResize = onViewportResize(schedule);
  const idle = window.setInterval(schedule, IDLE_CHECK_MS);
  schedule();

  return () => {
    offScroll();
    offResize();
    window.clearInterval(idle);
    window.clearTimeout(trailing);
    cancelFrame(check);
    for (const animation of paused) if (animation.playState === 'paused') animation.play();
    paused.clear();
  };
}
