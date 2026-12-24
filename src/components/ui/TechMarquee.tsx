import React, { useEffect, useRef } from 'react';
import { cancelFrame, frame } from 'framer-motion';
import { frameTime } from '@/lib/frameTime';
import { onViewportResize, viewport } from '@/lib/viewport';

// A band of the tools from the CV that drifts sideways. Scrolling speeds it
// up and turns it to follow the scroll direction, then it eases back to its
// own pace. It only animates while on screen, in framer-motion's render step
// (after the frame's reads), from the shared scroll position.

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
const FLOW_LAMBDA = 14; // smoothing of the scroll speed it reacts to (~70 ms)

export const TechMarquee: React.FC = () => {
  const bandRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const band = bandRef.current;
    const track = trackRef.current;
    if (!band || !track) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let running = false;
    let last = 0;
    let offset = 0;
    let direction = 1;
    let speed = BASE_SPEED;
    let lastScroll = viewport.scrollY;
    let flow = 0;
    let half = 1;
    const measure = () => {
      half = track.scrollWidth / 2 || 1;
    };

    const tick = ({ timestamp }: { timestamp: number }) => {
      // By the frame's own time, so the drift moves in even steps.
      const now = frameTime(timestamp);
      const gap = last ? Math.max(0, now - last) / 1000 : 0;
      const dt = Math.min(0.05, gap);
      last = now;

      // Scroll speed, smoothed over a few frames: the page's per-frame steps
      // are uneven (touch scrolling, a frame the phone dropped), and the skew
      // and the boost would shake with them.
      const scrollY = viewport.scrollY;
      if (gap > 0) {
        const scrollSpeed = (scrollY - lastScroll) / gap;
        flow += (scrollSpeed - flow) * (1 - Math.exp(-FLOW_LAMBDA * gap));
      }
      lastScroll = scrollY;
      if (Math.abs(flow) > 20) direction = flow > 0 ? 1 : -1;

      const target = Math.min(MAX_SPEED, BASE_SPEED + Math.abs(flow) * BOOST);
      speed += (target - speed) * Math.min(1, dt * 6);

      // One copy of the row is half the track; wrap within it.
      offset = (offset + direction * speed * dt) % half;
      if (offset < 0) offset += half;
      // The row leans as one: every word is as tall as the row, so this looks
      // the same as leaning each of them. Set per word, all the text in the
      // band was restyled and redrawn in every frame of a scroll.
      const skew = Math.max(-8, Math.min(8, -flow / 260));
      track.style.transform = `translate3d(${-offset}px, 0, 0) skewX(${skew.toFixed(2)}deg)`;
    };

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !running) {
        running = true;
        measure();
        last = 0;
        lastScroll = viewport.scrollY;
        flow = 0;
        frame.render(tick, true);
      } else if (!entry.isIntersecting && running) {
        running = false;
        cancelFrame(tick);
      }
    });
    observer.observe(band);
    const offResize = onViewportResize(measure);

    return () => {
      offResize();
      observer.disconnect();
      cancelFrame(tick);
    };
  }, []);

  const items = [...ROW, ...ROW];

  return (
    <div ref={bandRef} className="tech-marquee" aria-label="Tools I work with">
      <div ref={trackRef} className="tech-marquee__track">
        {items.map((name, i) => (
          <span key={i} className="tech-marquee__item" aria-hidden={i >= ROW.length ? 'true' : undefined}>
            {name}
            <span className="tech-marquee__dot" aria-hidden="true" />
          </span>
        ))}
      </div>
    </div>
  );
};
