import React, { useEffect, useRef } from 'react';

// A band of the tools from the CV that drifts sideways. Scrolling speeds it
// up and turns it to follow the scroll direction, then it eases back to its
// own pace. It only animates while on screen.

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

export const TechMarquee: React.FC = () => {
  const bandRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const band = bandRef.current;
    const track = trackRef.current;
    if (!band || !track) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let frame = 0;
    let running = false;
    let last = 0;
    let offset = 0;
    let direction = 1;
    let speed = BASE_SPEED;
    let lastScroll = window.scrollY;
    let half = 1;
    const measure = () => {
      half = track.scrollWidth / 2 || 1;
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000 || 0);
      last = now;

      const scrollY = window.scrollY;
      const scrollSpeed = dt > 0 ? (scrollY - lastScroll) / dt : 0;
      lastScroll = scrollY;
      if (Math.abs(scrollSpeed) > 20) direction = scrollSpeed > 0 ? 1 : -1;

      const target = Math.min(MAX_SPEED, BASE_SPEED + Math.abs(scrollSpeed) * BOOST);
      speed += (target - speed) * Math.min(1, dt * 6);

      // One copy of the row is half the track; wrap within it.
      offset = (offset + direction * speed * dt) % half;
      if (offset < 0) offset += half;
      track.style.transform = `translate3d(${-offset}px, 0, 0)`;
      band.style.setProperty('--mq-skew', `${Math.max(-8, Math.min(8, -scrollSpeed / 260)).toFixed(2)}deg`);

      if (running) frame = requestAnimationFrame(tick);
    };

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !running) {
        running = true;
        measure();
        last = performance.now();
        lastScroll = window.scrollY;
        frame = requestAnimationFrame(tick);
      } else if (!entry.isIntersecting && running) {
        running = false;
        cancelAnimationFrame(frame);
      }
    });
    observer.observe(band);
    window.addEventListener('resize', measure);

    return () => {
      window.removeEventListener('resize', measure);
      observer.disconnect();
      cancelAnimationFrame(frame);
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

export default TechMarquee;
