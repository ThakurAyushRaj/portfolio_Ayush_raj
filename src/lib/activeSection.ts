import { useSyncExternalStore } from 'react';
import { whenAtRest } from '@/lib/viewport';

// The section being read, one answer for the whole page: the header's
// navigation, the scroll dial and the assistant's button all follow it.
//
// It is the section that crosses a line a little above the middle of the
// screen. An observer watches a thin band there, so exactly one section is
// ever in it, however tall the section is, and scrolling reads no layout.
// (Watching how much of each section shows does not work here: a section
// taller than a few screens never shows enough of itself to count.)

export const SECTION_IDS = ['hero', 'experience', 'projects', 'skills', 'education', 'contact'] as const;
export type SectionId = (typeof SECTION_IDS)[number];

/** Where the line is, as a share of the screen's height. */
const LINE = 0.38;

let current: SectionId = 'hero';
let held = false;
let observer: IntersectionObserver | null = null;
const listeners = new Set<() => void>();
const inBand = new Set<SectionId>();

const set = (id: SectionId) => {
  if (id === current) return;
  current = id;
  listeners.forEach((fn) => fn());
};

const onScreen = (): SectionId => {
  const here = SECTION_IDS.filter((id) => inBand.has(id));
  if (here.length) return here[here.length - 1];
  // Between sections (the tools strip), past the last one (the footer), or
  // after a jump: the last section that starts above the line.
  const line = window.innerHeight * LINE;
  const topOf = (id: SectionId) => document.getElementById(id)?.getBoundingClientRect().top ?? Infinity;
  return [...SECTION_IDS].reverse().find((id) => topOf(id) <= line) ?? 'hero';
};
const sync = () => {
  if (!held) set(onScreen());
};

const start = () => {
  if (observer || typeof IntersectionObserver === 'undefined') return;
  observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const id = entry.target.id as SectionId;
        if (entry.isIntersecting) inBand.add(id);
        else inBand.delete(id);
      }
      sync();
    },
    { rootMargin: `${-LINE * 100}% 0px ${-(99 - LINE * 100)}% 0px` },
  );
  for (const id of SECTION_IDS) {
    const el = document.getElementById(id);
    if (el) observer.observe(el);
  }
};

const stop = () => {
  observer?.disconnect();
  observer = null;
  inBand.clear();
};

/** Runs fn whenever another section is being read. Returns an unsubscribe. */
export function onActiveSection(fn: () => void): () => void {
  listeners.add(fn);
  start();
  return () => {
    listeners.delete(fn);
    if (!listeners.size) stop();
  };
}

export const activeSection = () => current;
export const useActiveSection = () => useSyncExternalStore(onActiveSection, activeSection, () => 'hero' as const);

/** Name the section a click is on its way to, so what follows it does not run
    through every section in between. The page answers again once it has got
    there, or as soon as the visitor scrolls somewhere else. */
let trip = 0;
export function headFor(id: SectionId) {
  const mine = ++trip;
  let until = performance.now() + 3000;
  const takeOver = () => {
    until = 0;
  };
  const ways = ['wheel', 'touchmove'] as const;
  ways.forEach((way) => window.addEventListener(way, takeOver, { passive: true, once: true }));
  held = true;
  set(id);
  // A slow computer can pause for a moment on the way: resting alone does not
  // mean the page has arrived.
  const arrive = () => {
    if (mine === trip && onScreen() !== id && performance.now() < until) return void window.setTimeout(look, 200);
    ways.forEach((way) => window.removeEventListener(way, takeOver));
    if (mine !== trip) return;
    held = false;
    sync();
  };
  const look = () => whenAtRest(arrive);
  window.setTimeout(look, 400);
}
