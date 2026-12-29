import { useEffect, useRef, useState, type ReactNode } from 'react';
import { cancelFrame, frame, useMotionValue, useMotionValueEvent, useReducedMotion, useSpring, useTransform } from 'framer-motion';
import { Nib } from '@/components/ui/Nib';
import { appSignals } from '@/lib/appSignals';
import { pageScroll, scrub, type Scrub } from '@/lib/scrub';
import { onViewportResize, onViewportScroll, viewport } from '@/lib/viewport';

// One line of ink runs down the left gutter from Experience to Contact. A pen
// nib at its end writes it as the page scrolls (and turns round to take it
// back), over a faint ruler. At each section the line branches into the
// heading, and it branches again to every card marked data-stop, so the line
// joins what it passes. Decorative (aria-hidden).
//
// After Aceternity's "Timeline" and "Tracing Beam"
// (https://21st.dev/@manuarora700/components/timeline,
//  https://21st.dev/@manuarora700/components/tracing-beam) and the ruler of
// "Scroll Bars" (https://21st.dev/@radiumcoders/components/scroll-bars).
//
// The written part is a full-length copy of the line behind a window: the
// window slides down while the copy slides up by as much, so it stays put.
// Both only slide, so the line grows without a layout, a repaint or new layers.
//
// The browser moves the page on a thread of its own (lib/smoothScroll.ts). A nib
// set from here would follow a frame later, or many on a busy page, and shake
// against it. So line and nib are tied to the scroll itself, on that same thread
// (ScrollTimeline). Browsers without that (Firefox, older Safari) have them
// follow on a spring, which hides the shake.

interface Stop {
  id: string;
  label: string;
}

/** Somewhere the line branches off: a section heading, or a card. */
interface Mark {
  y: number;
  /** Which section heading this is; left out for a card. */
  section?: number;
}

interface Geo {
  wide: boolean;
  x: number;
  width: number;
  top: number;
  length: number;
  marks: Mark[];
}

interface ScrollConnectorProps {
  children: ReactNode;
  stops: Stop[];
}

// Where the nib sits in the viewport while the wrapper scrolls past.
const HEAD_LINE = 0.55;
// How far down a card its branch meets it, unless data-stop says so.
const CARD_Y = 32;
const twoDigits = (n: number) => String(n).padStart(2, '0');

// offsetTop summed up to `root`: unaffected by reveal transforms in flight.
function offsetWithin(el: HTMLElement, root: HTMLElement) {
  let y = 0;
  let n: HTMLElement | null = el;
  while (n && n !== root) {
    y += n.offsetTop;
    n = n.offsetParent as HTMLElement | null;
  }
  return y;
}

export function ScrollConnector({ children, stops }: ScrollConnectorProps) {
  const ref = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const windowRef = useRef<HTMLSpanElement>(null);
  const inkRef = useRef<HTMLSpanElement>(null);
  const tipRef = useRef<HTMLSpanElement>(null);
  const nibRef = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();
  const [geo, setGeo] = useState<Geo | null>(null);
  // How many marks the line has reached.
  const [reached, setReached] = useState(0);
  // How far the page has scrolled when the nib is at the wrapper's top.
  const [start, setStart] = useState(0);

  // Measure headings, cards and gutter width; again when any of them changes.
  useEffect(() => {
    const root = ref.current;
    const rail = railRef.current;
    if (!root || !rail) return;
    const measure = () => {
      if (!appSignals.has('page-built')) return;
      const width = rail.offsetWidth;
      const wide = width >= 56;
      const headings: Mark[] = [];
      stops.forEach((s, section) => {
        const index = root.querySelector<HTMLElement>(`#${s.id} .sec-head__index`);
        if (index) headings.push({ section, y: offsetWithin(index, root) + index.offsetHeight / 2 });
      });
      if (headings.length < 2) {
        setGeo(null);
        return;
      }
      const end = headings[headings.length - 1].y;
      // Not the cards a filter is just taking away (AnimatePresence popLayout).
      const cards = [...root.querySelectorAll<HTMLElement>('[data-stop]:not([data-motion-pop-id])')]
        .map((el) => ({ y: offsetWithin(el, root) + (Number(el.dataset.stop) || CARD_Y) }))
        .filter((mark) => mark.y < end);
      const top = Math.max(0, headings[0].y - 120);
      setGeo({
        wide,
        width,
        x: Math.round(width * (wide ? 0.42 : 0.5)),
        top,
        length: end - top,
        marks: [...headings, ...cards].sort((a, b) => a.y - b.y),
      });
    };
    const offBuilt = appSignals.on('page-built', measure);
    const ro = new ResizeObserver(measure);
    ro.observe(root);
    ro.observe(rail);
    return () => {
      offBuilt();
      ro.disconnect();
    };
  }, [stops]);

  // Distance of the viewport's head line below the wrapper top. The wrapper's
  // page offset is measured whenever it or the page resizes (offscreen
  // sections change height as they render), so scrolling reads no layout:
  // only the shared scroll position. The screen's height is the one that stays
  // when a phone's address bar slides away, or the nib would jump with that.
  const reach = useMotionValue(0);
  const startRef = useRef(0);
  const read = () => viewport.scrollY - startRef.current;
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const update = () => reach.set(read());
    const measureTop = () => {
      startRef.current = Math.round(root.getBoundingClientRect().top + window.scrollY - document.documentElement.clientHeight * HEAD_LINE);
      setStart(startRef.current);
      update();
    };
    measureTop();
    const ro = new ResizeObserver(measureTop);
    ro.observe(root);
    ro.observe(document.body);
    const offScroll = onViewportScroll(update);
    const offResize = onViewportResize(measureTop);
    return () => {
      ro.disconnect();
      offScroll();
      offResize();
    };
  }, [reach]);
  useEffect(() => {
    const v = read();
    // New geometry with an unchanged scroll still has to re-run the transforms.
    reach.set(v === reach.get() ? v + 0.01 : v);
  }, [geo, reach]);
  const eased = useSpring(pageScroll ? 0 : reach, { stiffness: 150, damping: 28, mass: 0.4 });
  const progress = pageScroll || reduce ? reach : eased;

  const geoRef = useRef<Geo | null>(null);
  geoRef.current = geo;
  // Written length of the line, from its top.
  const written = useTransform(progress, (y) => {
    const g = geoRef.current;
    return g ? Math.max(0, Math.min(g.length, y - g.top)) : 0;
  });
  const length = geo?.length ?? 0;
  const from = start + (geo?.top ?? 0);
  useEffect(() => {
    const [pane, ink, tip] = [windowRef.current, inkRef.current, tipRef.current];
    if (!length || !pane || !ink || !tip) return;
    const ways: [HTMLElement, string[]][] = [
      [pane, [`translateY(${-length}px)`, 'translateY(0px)']],
      [ink, [`translateY(${length}px)`, 'translateY(0px)']],
      [tip, ['translateY(0px)', `translateY(${length}px)`]],
    ];
    const parts = ways.map(([el, way]): Scrub => {
      if (!pageScroll) return scrub(el, way, length);
      const tied = el.animate({ transform: way }, { timeline: pageScroll, rangeStart: `${from}px`, rangeEnd: `${from + length}px`, fill: 'both' });
      return { to: () => {}, stop: () => tied.cancel() };
    });
    let shown = false;
    const draw = () => {
      const w = written.get();
      parts.forEach((part) => part.to(w));
      if (w > 2 === shown) return;
      shown = !shown;
      tip.style.opacity = shown ? '1' : '0';
    };
    tip.style.opacity = '0';
    draw();
    const off = written.on('change', () => frame.render(draw));
    return () => {
      off();
      cancelFrame(draw);
      parts.forEach((part) => part.stop());
    };
  }, [length, from, written]);

  const turn = useRef({ from: 0, up: false });
  useMotionValueEvent(written, 'change', (w) => {
    const g = geoRef.current;
    if (!g) return;
    const y = g.top + w;
    setReached(w > 2 ? g.marks.filter((mark) => mark.y <= y + 1).length : 0);
    // The nib turns once the line has clearly changed direction.
    const t = turn.current;
    if (w === t.from) return;
    if (w < t.from === t.up) {
      t.from = w;
    } else if (Math.abs(w - t.from) > 24) {
      t.up = !t.up;
      t.from = w;
      nibRef.current?.classList.toggle('is-up', t.up);
    }
  });

  // The heading number of each reached section glows too.
  const current = geo ? Math.max(-1, ...geo.marks.slice(0, reached).map((mark) => mark.section ?? -1)) : -1;
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    stops.forEach((s, i) => root.querySelector(`#${s.id} .sec-head__index`)?.classList.toggle('is-powered', i <= current));
  }, [current, stops]);

  const line = geo && { left: geo.x, top: geo.top, height: geo.length };
  return (
    <div ref={ref} data-connector className="relative">
      <div
        ref={railRef}
        aria-hidden="true"
        className="scroll-connector pointer-events-none absolute top-0 bottom-0 z-[1] w-[14px] -left-[14px] md:w-[22px] md:-left-[22px] min-[1340px]:w-[60px] min-[1340px]:-left-[60px] min-[1680px]:w-[104px] min-[1680px]:-left-[104px]"
      >
        {geo && line && (
          <div className={geo.wide ? 'tb is-wide' : 'tb'}>
            <span className="tb-line" style={line} />
            <span ref={windowRef} className="tb-window" style={line}>
              <span ref={inkRef} className="tb-line tb-line--ink" style={{ height: geo.length }} />
            </span>

            {geo.marks.map((mark, i) => {
              const on = i < reached;
              const branch = { left: geo.x, top: mark.y, width: geo.width - geo.x };
              if (mark.section === undefined) return <span key={`c${i}`} className={`tb-branch ${on ? 'is-on' : ''}`} style={branch}><i /></span>;
              const { section } = mark;
              const last = section === stops.length - 1;
              return (
                <span key={`s${section}`}>
                  <span className={`tb-branch tb-branch--head ${on ? 'is-on' : ''}`} style={{ ...branch, width: branch.width - 6 }} />
                  <span
                    className={`tb-node ${last ? 'is-last' : ''} ${on ? 'is-on' : ''} ${section === current ? 'is-current' : ''}`}
                    style={{ left: geo.x, top: mark.y }}
                  >
                    {geo.wide ? <span className="tb-node__num">{twoDigits(section + 1)}</span> : <span className="tb-node__dot" />}
                    {!reduce && on && <span className="tb-node__pulse" />}
                  </span>
                  {geo.wide && (
                    <span className={`tb-label ${on ? 'is-on' : ''}`} style={{ left: geo.x, top: mark.y + 32 }}>
                      {stops[section].label}
                    </span>
                  )}
                </span>
              );
            })}

            <span ref={tipRef} className="tb-tip" style={{ left: geo.x, top: geo.top }}>
              <span className="tb-tip__wet" />
              <span ref={nibRef} className="tb-nib">
                <Nib />
              </span>
            </span>
          </div>
        )}
      </div>
      {children}
    </div>
  );
}
