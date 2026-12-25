import React, { useEffect, useRef } from 'react';
import { onViewportScroll, viewport } from '@/lib/viewport';

// A band of the tools from the CV that drifts sideways. Scrolling speeds it
// up and turns it to follow the scroll direction, then it eases back to its
// own pace.
//
// The browser runs the drift by itself, all the time. While the page scrolls,
// a few times a second, it is only told how fast to go and how far to lean;
// it gets from one to the next on its own. Moved from here in every frame, the
// band made the whole page be put together again each time.

const ROW = [
  'React.js',
  'TypeScript',
  'Node.js',
  'Express',
  'React Native',
  'Flutter',
  'Supabase',
  'MongoDB',
  'MySQL',
  'OpenAI API',
  'Sarvam AI',
  'LiveKit',
  'WhatsApp API',
  'AWS',
];

const BASE_SPEED = 40; // px per second at rest
const BOOST = 0.9; // how strongly scroll speed adds to it
const MAX_SPEED = 900;
const LAPS = 4000;
const BEAT_MS = 90; // how often it is told, while the page scrolls
const EASE = 0.42; // share of the way to its new speed at each beat

export const TechMarquee: React.FC = () => {
  const bandRef = useRef<HTMLDivElement>(null);
  const leanRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const band = bandRef.current;
    const leaning = leanRef.current;
    const track = trackRef.current;
    if (!band || !leaning || !track) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let drift: Animation | null = null;
    let onScreen = false;
    let beats = 0;
    let last = 0;
    let lastScroll = 0;
    let direction = 1;
    let speed = BASE_SPEED;
    let rate = 1;
    let lean = 0;

    // One copy of the row is half the track; a lap ends where the next begins.
    // It starts in the middle of a few thousand laps (a day or more), so that
    // it can run backwards as well: an endless one cannot.
    const start = () => {
      const progress = drift?.effect?.getComputedTiming().progress ?? 0;
      drift?.cancel();
      const half = track.scrollWidth / 2 || 1;
      const lap = (half / BASE_SPEED) * 1000;
      drift = track.animate([{ transform: 'translate3d(0, 0, 0)' }, { transform: `translate3d(${-half}px, 0, 0)` }], {
        duration: lap,
        iterations: LAPS,
      });
      drift.currentTime = lap * (LAPS / 2 + progress);
      drift.playbackRate = rate;
      if (!onScreen) drift.pause();
    };
    const go = (next: number) => {
      if (Math.abs(next - rate) < 0.04 && next !== direction) return;
      rate = next;
      drift?.updatePlaybackRate(rate);
    };
    const leanTo = (degrees: number) => {
      if (degrees === lean) return;
      lean = degrees;
      leaning.style.transform = lean ? `skewX(${lean}deg)` : '';
    };

    const beat = () => {
      const now = performance.now();
      const flow = ((viewport.scrollY - lastScroll) / Math.max(16, now - last)) * 1000;
      last = now;
      lastScroll = viewport.scrollY;
      if (Math.abs(flow) > 20) direction = flow > 0 ? 1 : -1;
      const target = Math.min(MAX_SPEED, BASE_SPEED + Math.abs(flow) * BOOST);
      speed += (target - speed) * EASE;
      leanTo(Math.round(Math.max(-8, Math.min(8, -flow / 260))));
      if (Math.abs(flow) < 1 && speed < BASE_SPEED * 1.06) {
        rest();
        go(direction);
      } else {
        go((direction * speed) / BASE_SPEED);
      }
    };
    const rest = () => {
      window.clearInterval(beats);
      beats = 0;
      speed = BASE_SPEED;
      leanTo(0);
    };
    const follow = () => {
      if (!onScreen || beats) return;
      last = performance.now();
      lastScroll = viewport.scrollY;
      beats = window.setInterval(beat, BEAT_MS);
    };

    start();
    const observer = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      if (onScreen) {
        drift?.play();
        return;
      }
      rest();
      go(direction);
      drift?.pause();
    });
    observer.observe(band);
    const resized = new ResizeObserver(start);
    resized.observe(track);
    const offScroll = onViewportScroll(follow);

    return () => {
      offScroll();
      resized.disconnect();
      observer.disconnect();
      rest();
      drift?.cancel();
    };
  }, []);

  const items = [...ROW, ...ROW];

  return (
    <div ref={bandRef} className="tech-marquee" aria-label="Tools I work with">
      <div ref={leanRef} className="tech-marquee__lean">
        <div ref={trackRef} className="tech-marquee__track">
          {items.map((name, i) => (
            <span key={i} className="tech-marquee__item" aria-hidden={i >= ROW.length ? 'true' : undefined}>
              {name}
              <span className="tech-marquee__dot" aria-hidden="true" />
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};
