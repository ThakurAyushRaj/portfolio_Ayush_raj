import React, { useEffect, useRef } from 'react';
import { cancelFrame, frame } from 'framer-motion';
import { appSignals } from '@/lib/appSignals';
import { frameTime } from '@/lib/frameTime';
import { FOR_DIAL, watchCovering } from '@/lib/covering';
import { onViewportResize, onViewportScroll, viewport } from '@/lib/viewport';
import { activeSection, onActiveSection, type SectionId } from '@/lib/activeSection';
import { smoothScrollTo } from '@/lib/smoothScroll';
import { scrub } from '@/lib/scrub';
import { BezelTicks, DIAL_CENTER, DIAL_ORBIT, DIAL_ORBIT_R, DIAL_RING_C, DIAL_RING_R } from '@/components/ui/DialBezel';

// The loading screen's gauge does not disappear: it already sits in the
// bottom-left corner, drawn like this one, and when the page opens this gauge
// takes over in its place. The ring fills as the page scrolls, the bezel turns
// with it, the label names the section being read, and a click goes back to
// the top.
//
// It is drawn in three stacked parts: the still one (face, ticks, track, number)
// and the two that move with the scroll. In one drawing, all 60 ticks were
// redrawn in every frame. The ring and the broken line outside the bezel are
// redrawn on a layer of their own while the needle moves (.is-turning); they go
// round by where their dashes begin. The head slides round on its circle
// (lib/scrub.ts). Turned by a transform instead, both made the browser put all
// the layers of the page together again in every frame of a scroll.

const SECTION_NAMES: Record<SectionId, string> = {
  hero: 'Intro',
  experience: 'Experience',
  projects: 'Projects',
  skills: 'Skills',
  education: 'Education',
  contact: 'Contact',
};
const GLYPHS = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#%&<>/';
/** The head's way round, from the top: its shift in shares of the drawing, on a circle of 96 straight bits. */
const HEAD_PATH = Array.from({ length: 97 }, (_, i) => {
  const turn = (i / 96) * Math.PI * 2;
  const share = (n: number) => `${((n * DIAL_RING_R * 100) / 240).toFixed(3)}%`;
  return `translate(${share(Math.sin(turn))}, ${share(1 - Math.cos(turn))})`;
});
/** How long it stays above the loading screen, while that clears. */
const RAISED_MS = 1200;

export const ScrollDial: React.FC = () => {
  const rootRef = useRef<HTMLButtonElement | null>(null);
  const ringRef = useRef<SVGCircleElement | null>(null);
  const headRef = useRef<SVGSVGElement | null>(null);
  const orbitRef = useRef<SVGCircleElement | null>(null);
  const ticksRef = useRef<SVGGElement | null>(null);
  const pctRef = useRef<SVGTextElement | null>(null);
  const labelRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const root = rootRef.current;
    const ring = ringRef.current;
    const head = headRef.current;
    const orbit = orbitRef.current;
    const ticks = ticksRef.current;
    const pct = pctRef.current;
    const label = labelRef.current;
    if (!root || !ring || !head || !orbit || !ticks || !pct || !label) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let maxScroll = 1;
    let target = 0;
    let shown = 0;
    let litTicks = 0;
    let shownPercent = -1;
    let lambda = 14;
    let running = false;
    let last = 0;
    let visible = false;
    let currentSection = activeSection();
    let announceTimer = 0;
    let decodeFrame = 0;
    const timers: number[] = [];

    const measure = () => {
      maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      target = Math.min(1, Math.max(0, viewport.scrollY / maxScroll));
    };

    const headWay = scrub(head, HEAD_PATH);
    const render = (p: number) => {
      ring.style.strokeDashoffset = String(DIAL_RING_C * (1 - p));
      headWay.to(p * 1000);
      // One and a half turns back over the page.
      orbit.style.strokeDashoffset = String(p * 1.5 * DIAL_ORBIT);
      const lit = Math.round(p * ticks.children.length);
      while (litTicks < lit) ticks.children[litTicks++]?.classList.add('is-lit');
      while (litTicks > lit) ticks.children[--litTicks]?.classList.remove('is-lit');
      const percent = Math.round(p * 100);
      if (percent !== shownPercent) {
        shownPercent = percent;
        pct.textContent = String(percent).padStart(2, '0');
      }
    };

    const startTurning = () => root.classList.toggle('is-turning', running);

    // Ease the needle toward the scroll position; runs only while it moves,
    // in framer-motion's render step (after the frame's reads), by the
    // frame's own time so each step is even.
    const step = ({ timestamp }: { timestamp: number }) => {
      const now = frameTime(timestamp);
      const dt = last ? Math.min(Math.max(0, now - last) / 1000, 0.1) : 1 / 60;
      last = now;
      shown += (target - shown) * (1 - Math.exp(-lambda * dt));
      if (Math.abs(target - shown) < 0.0005) shown = target;
      render(shown);
      if (shown === target) {
        running = false;
        last = 0;
        cancelFrame(step);
        root.classList.remove('is-turning');
      }
    };
    const kick = () => {
      if (running) return;
      running = true;
      frame.render(startTurning);
      frame.render(step, true);
    };

    // On short screens the dial can sit on top of a main control (the hero
    // buttons at 1280x800, say). Anything marked data-dial-avoid makes the
    // dial fade out while they overlap. Opacity only, so its box never moves.
    const covering = watchCovering(root, (covered) => root.classList.toggle('is-tucked', covered), FOR_DIAL);
    const checkTuck = () => {
      if (visible) covering.measure();
    };

    // On phones and tablets the dial sits over the content, so it shows while
    // the page moves and steps aside once it stops (.is-rest, small screens only).
    let restTimer = 0;
    let resting = false;
    const wake = () => {
      if (resting) root.classList.remove('is-rest');
      resting = false;
      window.clearTimeout(restTimer);
      restTimer = window.setTimeout(() => {
        resting = true;
        root.classList.add('is-rest');
      }, 1400);
    };
    const onScroll = () => {
      frame.render(wake);
      target = Math.min(1, Math.max(0, viewport.scrollY / maxScroll));
      if (visible) kick();
    };

    // The section's name swaps in letter by letter.
    const decodeLabel = (text: string) => {
      cancelAnimationFrame(decodeFrame);
      if (reducedMotion) {
        label.textContent = text;
        return;
      }
      const start = performance.now();
      const tickDecode = (now: number) => {
        const t = now - start;
        const settled = Math.floor(t / 40);
        let out = '';
        for (let i = 0; i < text.length; i++) {
          out += i < settled || text[i] === ' ' ? text[i] : GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
        }
        label.textContent = out;
        if (settled < text.length) decodeFrame = requestAnimationFrame(tickDecode);
      };
      decodeFrame = requestAnimationFrame(tickDecode);
    };

    const announce = () => {
      if (!visible) return;
      decodeLabel(SECTION_NAMES[currentSection]);
      root.classList.add('is-announcing');
      window.clearTimeout(announceTimer);
      announceTimer = window.setTimeout(() => root.classList.remove('is-announcing'), 2200);
    };

    const offSection = onActiveSection(() => {
      currentSection = activeSection();
      root.setAttribute('data-section', currentSection);
      announce();
    });

    measure();
    label.textContent = SECTION_NAMES[currentSection];
    const resizeObserver = new ResizeObserver(() => {
      measure();
      if (visible) kick();
    });
    resizeObserver.observe(document.body);
    const offScroll = onViewportScroll(onScroll);
    const offResize = onViewportResize(checkTuck);

    const show = () => {
      visible = true;
      root.classList.add('is-visible');
      measure();
      if (reducedMotion || !document.querySelector('.splash__dial')) {
        shown = target;
        render(shown);
        checkTuck();
        return;
      }
      // Take over the full ring of the loading screen and drain it to the
      // scroll position.
      root.classList.add('is-raised');
      shown = 1;
      render(1);
      lambda = 3.2;
      kick();
      timers.push(
        window.setTimeout(() => {
          lambda = 14;
          announce();
          checkTuck();
        }, 700),
        window.setTimeout(() => root.classList.remove('is-raised'), RAISED_MS),
      );
    };
    const offReveal = appSignals.on('splash-reveal', show);

    return () => {
      offReveal();
      headWay.stop();
      cancelFrame(step);
      cancelFrame(startTurning);
      covering.stop();
      cancelFrame(wake);
      cancelAnimationFrame(decodeFrame);
      window.clearTimeout(announceTimer);
      window.clearTimeout(restTimer);
      timers.forEach((id) => window.clearTimeout(id));
      offScroll();
      offResize();
      resizeObserver.disconnect();
      offSection();
    };
  }, []);

  return (
    <button
      ref={rootRef}
      type="button"
      className="scroll-dial"
      aria-label="Back to top"
      data-tip="Back to top"
      data-section="hero"
      onClick={() => smoothScrollTo(0)}
    >
      <span className="scroll-dial__gauge">
        <svg className="scroll-dial__svg dial-svg" viewBox="0 0 240 240" aria-hidden="true">
          <circle className="scroll-dial__face" cx={DIAL_CENTER} cy={DIAL_CENTER} r={116} />
          <BezelTicks ref={ticksRef} className="dial-tick" />
          <circle className="dial-track" cx={DIAL_CENTER} cy={DIAL_CENTER} r={DIAL_RING_R} />
          <text
            ref={pctRef}
            className="scroll-dial__pct"
            x={DIAL_CENTER}
            y={DIAL_CENTER}
            textAnchor="middle"
            dominantBaseline="central"
          >
            00
          </text>
        </svg>
        <svg className="scroll-dial__svg scroll-dial__part scroll-dial__ring dial-svg" viewBox="0 0 240 240" aria-hidden="true">
          <defs>
            <linearGradient id="scroll-dial-brass" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" style={{ stopColor: 'var(--dial-brass-deep)' }} />
              <stop offset="55%" style={{ stopColor: 'var(--dial-brass)' }} />
              <stop offset="100%" style={{ stopColor: 'var(--dial-brass-light)' }} />
            </linearGradient>
          </defs>
          <g className="dial-orbit dial-orbit--outer">
            <circle ref={orbitRef} cx={DIAL_CENTER} cy={DIAL_CENTER} r={DIAL_ORBIT_R} pathLength={DIAL_ORBIT} />
          </g>
          <circle
            ref={ringRef}
            className="dial-ring"
            style={{ stroke: 'url(#scroll-dial-brass)' }}
            cx={DIAL_CENTER}
            cy={DIAL_CENTER}
            r={DIAL_RING_R}
            strokeDasharray={DIAL_RING_C}
            strokeDashoffset={DIAL_RING_C}
            transform={`rotate(-90 ${DIAL_CENTER} ${DIAL_CENTER})`}
          />
        </svg>
        <svg
          ref={headRef}
          className="scroll-dial__svg scroll-dial__part dial-svg dial-head"
          viewBox="0 0 240 240"
          aria-hidden="true"
        >
          <circle className="dial-head-glow" cx={DIAL_CENTER} cy={DIAL_CENTER - DIAL_RING_R} r={7} />
          <circle className="dial-head-dot" cx={DIAL_CENTER} cy={DIAL_CENTER - DIAL_RING_R} r={2.6} />
        </svg>
      </span>
      <span className="scroll-dial__label" aria-hidden="true">
        <span className="scroll-dial__label-dot" />
        <span ref={labelRef} />
      </span>
    </button>
  );
};
