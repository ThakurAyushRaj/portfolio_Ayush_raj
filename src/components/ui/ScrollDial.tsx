import React, { useEffect, useRef } from 'react';
import { cancelFrame, frame } from 'framer-motion';
import { appSignals } from '@/lib/appSignals';
import { FOR_DIAL, watchCovering } from '@/lib/covering';
import { onViewportResize, onViewportScroll, viewport } from '@/lib/viewport';
import { activeSection, onActiveSection, type SectionId } from '@/lib/activeSection';
import { clamp } from '@/lib/ease';
import { smoothScrollTo } from '@/lib/smoothScroll';
import { pageScroll, scrub, type Scrub } from '@/lib/scrub';
import { BezelTicks, DIAL_CENTER, DIAL_ORBIT, DIAL_ORBIT_R, DIAL_RING_R } from '@/components/ui/DialBezel';

// The loading screen's gauge does not disappear: it already sits in the
// bottom-left corner, drawn like this one, and when the page opens this gauge
// takes over in its place. The ring fills as the page scrolls, the bezel turns
// with it, the label names the section being read, and a click goes back to
// the top.
//
// Its needle belongs to the scroll, not to the page's own thread, which would
// have it a few pictures late: everything that goes round is a turn tied to the
// scroll (pageScroll in lib/scrub.ts), so the browser moves it together with the
// page. The ring is two half rings behind two half windows for that: a turn is
// all it takes to fill it. The number and the ticks are written a few times a
// second. In browsers that cannot tie it the turns are set by hand.

const SECTION_NAMES: Record<SectionId, string> = {
  hero: 'Intro',
  experience: 'Experience',
  projects: 'Projects',
  skills: 'Skills',
  education: 'Education',
  contact: 'Contact',
};
const GLYPHS = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#%&<>/';
/** How often the number and the ticks are written while the page moves. */
const READ_MS = 100;
/** From full, on the loading screen, to where the page stands. */
const DRAIN_MS = 950;
/** How long it stays above the loading screen, while that clears. */
const RAISED_MS = 1200;

export const ScrollDial: React.FC = () => {
  const rootRef = useRef<HTMLButtonElement | null>(null);
  const rightRef = useRef<SVGSVGElement | null>(null);
  const leftRef = useRef<SVGSVGElement | null>(null);
  const headRef = useRef<SVGSVGElement | null>(null);
  const orbitRef = useRef<SVGSVGElement | null>(null);
  const ticksRef = useRef<SVGGElement | null>(null);
  const pctRef = useRef<SVGTextElement | null>(null);
  const labelRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const root = rootRef.current;
    const [right, left, head, orbit] = [rightRef.current, leftRef.current, headRef.current, orbitRef.current];
    const ticks = ticksRef.current;
    const pct = pctRef.current;
    const label = labelRef.current;
    if (!root || !right || !left || !head || !orbit || !ticks || !pct || !label) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let maxScroll = 1;
    let litTicks = 0;
    let shownPercent = -1;
    let visible = false;
    let currentSection = activeSection();
    let announceTimer = 0;
    let decodeFrame = 0;
    const timers: number[] = [];

    const measure = () => {
      maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    };
    const whereNow = () => clamp(viewport.scrollY / maxScroll, 0, 1);

    // How far each part is turned at the top, in the middle and at the end of
    // the page. The line outside the bezel makes one and a half turns back.
    const turns: [Element, number[]][] = [
      [right, [0, 180, 180]],
      [left, [0, 0, 180]],
      [head, [0, 180, 360]],
      [orbit, [0, -270, -540]],
    ];
    const path = (way: number[]) => way.map((degrees) => `rotate(${degrees}deg)`);
    const parts = turns.map(([el, way]): Scrub => {
      if (!pageScroll) return scrub(el, path(way));
      const tied = el.animate({ transform: path(way) }, { timeline: pageScroll, fill: 'both' });
      return { to: () => {}, stop: () => tied.cancel() };
    });
    const turn = () => parts.forEach((part) => part.to(whereNow() * 1000));

    // The number and the ticks.
    let readTimer = 0;
    let drainedAt = 0;
    /** With this share of the time still to go. */
    const draining = (rest: number, to: number) => to + (1 - to) * clamp(rest, 0, 1) ** 3;
    const read = () => {
      const rest = (drainedAt - performance.now()) / DRAIN_MS;
      const p = draining(rest, whereNow());
      const lit = Math.round(p * ticks.children.length);
      while (litTicks < lit) ticks.children[litTicks++]?.classList.add('is-lit');
      while (litTicks > lit) ticks.children[--litTicks]?.classList.remove('is-lit');
      const percent = Math.round(p * 100);
      if (percent !== shownPercent) {
        shownPercent = percent;
        pct.textContent = String(percent).padStart(2, '0');
      }
      if (rest > 0) readSoon();
    };
    const readSoon = () => {
      if (readTimer) return;
      readTimer = window.setTimeout(() => {
        readTimer = 0;
        frame.render(read);
      }, READ_MS);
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
      if (!visible) return;
      if (!pageScroll) frame.render(turn);
      readSoon();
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
      if (visible) onScroll();
    });
    resizeObserver.observe(document.body);
    const offScroll = onViewportScroll(onScroll);
    const offResize = onViewportResize(checkTuck);

    const show = () => {
      visible = true;
      root.classList.add('is-visible');
      measure();
      turn();
      if (reducedMotion || !document.querySelector('.splash__dial')) {
        read();
        checkTuck();
        return;
      }
      // Take over the full ring of the loading screen and drain it to the
      // scroll position.
      root.classList.add('is-raised');
      const to = whereNow();
      turns.forEach(([el, [top, middle, end]]) => {
        const at = (p: number) => (p < 0.5 ? top + (middle - top) * p * 2 : middle + (end - middle) * (p * 2 - 1));
        el.animate({ transform: path(Array.from({ length: 33 }, (_, i) => at(draining(1 - i / 32, to)))) }, DRAIN_MS);
      });
      drainedAt = performance.now() + DRAIN_MS;
      read();
      timers.push(
        window.setTimeout(() => {
          announce();
          checkTuck();
        }, 700),
        window.setTimeout(() => root.classList.remove('is-raised'), RAISED_MS),
      );
    };
    const offReveal = appSignals.on('splash-reveal', show);

    return () => {
      offReveal();
      parts.forEach((part) => part.stop());
      cancelFrame(turn);
      cancelFrame(read);
      window.clearTimeout(readTimer);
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
        <svg ref={orbitRef} className="scroll-dial__svg scroll-dial__part dial-svg dial-orbit dial-orbit--outer" viewBox="0 0 240 240" aria-hidden="true">
          <circle cx={DIAL_CENTER} cy={DIAL_CENTER} r={DIAL_ORBIT_R} pathLength={DIAL_ORBIT} />
        </svg>
        {/* Each half ring starts out of sight, on the other side of its window. */}
        <span className="scroll-dial__half scroll-dial__half--right">
          <svg ref={rightRef} className="dial-svg" viewBox="0 0 240 240" aria-hidden="true">
            <linearGradient id="scroll-dial-brass" gradientUnits="userSpaceOnUse" x1="0" y1={DIAL_CENTER + DIAL_RING_R} x2="0" y2={DIAL_CENTER - DIAL_RING_R}>
              <stop offset="0" style={{ stopColor: 'var(--dial-brass-light)' }} />
              <stop offset="0.9" style={{ stopColor: 'var(--dial-brass)' }} />
            </linearGradient>
            <path className="dial-ring" style={{ stroke: 'url(#scroll-dial-brass)' }} d={`M${DIAL_CENTER} ${DIAL_CENTER + DIAL_RING_R}a${DIAL_RING_R} ${DIAL_RING_R} 0 0 1 0 ${-2 * DIAL_RING_R}`} />
          </svg>
        </span>
        <span className="scroll-dial__half scroll-dial__half--left">
          <svg ref={leftRef} className="dial-svg" viewBox="0 0 240 240" aria-hidden="true">
            <path className="dial-ring" d={`M${DIAL_CENTER} ${DIAL_CENTER - DIAL_RING_R}a${DIAL_RING_R} ${DIAL_RING_R} 0 0 1 0 ${2 * DIAL_RING_R}`} />
          </svg>
        </span>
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
