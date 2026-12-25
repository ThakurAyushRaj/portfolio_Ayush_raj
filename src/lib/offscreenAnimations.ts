import { cancelFrame, frame } from 'framer-motion';
import { pace } from '@/lib/pace';

// Looping animations (creepy-eye blinks, pings, wave bars, the avatar ring...)
// cost a style pass per element every frame, on the screen or not. Loops far
// from the screen are paused, and played again well before they come into
// view, so nothing ever looks frozen: on a mid-range phone this takes about a
// quarter off each frame's main-thread work.
//
// Only loops are touched (iterations: Infinity), only by distance from the
// screen, and the loops of one element pause and play together. A loop kept
// in step with real time (the clock's second hand) is marked data-realtime
// and left running.
//
// On the slowest computers (lib/pace.ts) the page's loops end altogether, and
// each thing rests the way it does for those who ask for less motion.
//
// The distance comes from an IntersectionObserver, never from reading boxes:
// a box read inside an off-screen section (content-visibility: auto) makes
// the browser lay that whole section out on the spot, and right after a
// theme switch that cost a slow laptop most of a second.

// How far beyond the screen, above and below, loops keep running: a fifth of
// a screen, enough to be moving again before they come into view. Every loop
// counts in every frame of a scroll, so none is kept going further out.
const ROOT_MARGIN = '20% 0px 20% 0px';
// How often the page is searched for loops that started since.
const COLLECT_MS = 1500;

export function startOffscreenAnimations(): () => void {
  if (typeof document.getAnimations !== 'function' || typeof IntersectionObserver === 'undefined') {
    return () => {};
  }
  // The loops running on each observed element, and whether it is near.
  const loops = new Map<Element, Animation[]>();
  const near = new Map<Element, boolean>();
  const paused = new Set<Animation>();

  const apply = (target: Element) => {
    const isNear = near.get(target) ?? true;
    for (const animation of loops.get(target) ?? []) {
      if (isNear) {
        if (paused.delete(animation) && animation.playState === 'paused') animation.play();
      } else if (animation.playState === 'running') {
        animation.pause();
        paused.add(animation);
      }
    }
  };

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        near.set(entry.target, entry.isIntersecting);
        apply(entry.target);
      }
    },
    { rootMargin: ROOT_MARGIN },
  );

  // In framer-motion's read step, where the page's style is normally clean.
  const collect = () => {
    const found = new Map<Element, Animation[]>();
    for (const animation of document.getAnimations()) {
      const effect = animation.effect;
      if (!(effect instanceof KeyframeEffect) || !effect.target) continue;
      if (effect.getTiming().iterations !== Infinity) continue;
      const target = effect.target;
      if (target.closest('[data-realtime]')) continue;
      if (pace().level === 2 && target.closest('main, header, footer, .ai-dock')) {
        animation.cancel();
        continue;
      }
      const list = found.get(target);
      if (list) list.push(animation);
      else found.set(target, [animation]);
    }
    for (const target of loops.keys()) {
      if (found.has(target)) continue;
      observer.unobserve(target);
      near.delete(target);
    }
    for (const target of found.keys()) if (!loops.has(target)) observer.observe(target);
    loops.clear();
    found.forEach((list, target) => loops.set(target, list));
    // A loop that started on an element already known to be far away.
    near.forEach((isNear, target) => {
      if (!isNear) apply(target);
    });
    // Forget loops that were cancelled or replaced meanwhile.
    for (const animation of paused) if (animation.playState !== 'paused') paused.delete(animation);
  };
  const schedule = () => frame.read(collect);

  const timer = window.setInterval(schedule, COLLECT_MS);
  schedule();

  return () => {
    window.clearInterval(timer);
    cancelFrame(collect);
    observer.disconnect();
    for (const animation of paused) if (animation.playState === 'paused') animation.play();
    paused.clear();
  };
}
