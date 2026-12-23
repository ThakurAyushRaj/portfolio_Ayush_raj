import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'framer-motion';
import { onViewportResize, onViewportScroll, viewport } from '@/lib/viewport';

// A beam down the left gutter of the sections it wraps, after Aceternity's
// "Timeline" and "Tracing Beam" on 21st
// (https://21st.dev/@manuarora700/components/timeline,
//  https://21st.dev/@manuarora700/components/tracing-beam), in the site's
// tokens. A faint track runs the whole way; scrolling fills it with an
// accent gradient that ends in a glowing tip. Each section has a ring
// marker level with its heading number; it lights, pulses once and shows its
// number when the beam reaches it, and the heading number glows with it.
// Wide gutters also show the section's name. Decorative (aria-hidden).

interface Stop {
  id: string;
  label: string;
}

interface Geo {
  W: number;
  H: number;
  wide: boolean;
  x: number;
  top: number;
  bottom: number;
  nodes: { y: number; label: string; index: string }[];
}

interface ScrollConnectorProps {
  children: ReactNode;
  stops: Stop[];
}

// Where the tip sits in the viewport while the wrapper scrolls past.
const HEAD_LINE = 0.55;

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
  const reduce = useReducedMotion();
  const [geo, setGeo] = useState<Geo | null>(null);
  const [reached, setReached] = useState(-1);

  // Measure headings and gutter width; rebuild when either changes.
  useEffect(() => {
    const root = ref.current;
    const rail = railRef.current;
    if (!root || !rail) return;
    const measure = () => {
      const W = rail.offsetWidth;
      const H = root.offsetHeight;
      const wide = W >= 56;
      const nodes: Geo['nodes'] = [];
      stops.forEach((s, i) => {
        const mark = root.querySelector<HTMLElement>(`#${s.id} .sec-head__index`);
        if (!mark) return;
        nodes.push({
          y: offsetWithin(mark, root) + mark.offsetHeight / 2,
          label: s.label,
          index: String(i + 1).padStart(2, '0'),
        });
      });
      if (nodes.length === 0) {
        setGeo(null);
        return;
      }
      const top = Math.max(0, nodes[0].y - 120);
      setGeo({ W, H, wide, x: Math.round(W * (wide ? 0.42 : 0.5)), top, bottom: H - 40, nodes });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(root);
    ro.observe(rail);
    return () => ro.disconnect();
  }, [stops]);

  // Distance of the viewport's head line below the wrapper top. The wrapper's
  // page offset is measured whenever it or the page resizes (offscreen
  // sections change height as they render), so scrolling reads no layout:
  // only the shared scroll position.
  const reach = useMotionValue(0);
  const topRef = useRef(0);
  const read = () => viewport.height * HEAD_LINE - (topRef.current - viewport.scrollY);
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const update = () => reach.set(read());
    const measureTop = () => {
      topRef.current = root.getBoundingClientRect().top + window.scrollY;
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
  const eased = useSpring(reach, { stiffness: 150, damping: 28, mass: 0.4 });
  const progress = reduce ? reach : eased;

  const geoRef = useRef<Geo | null>(null);
  geoRef.current = geo;
  // Filled length of the track, from its top.
  const fill = useTransform(progress, (y) => {
    const g = geoRef.current;
    if (!g) return 0;
    return Math.max(0, Math.min(g.bottom, y) - g.top);
  });
  const tipY = useTransform(fill, (f) => (geoRef.current?.top ?? 0) + f);
  const tipOn = useTransform(fill, (f) => (f > 2 ? 1 : 0));

  useMotionValueEvent(tipY, 'change', (y) => {
    const g = geoRef.current;
    if (!g) return;
    let r = -1;
    if (fill.get() > 2) {
      g.nodes.forEach((n, i) => {
        if (y >= n.y - 1) r = i;
      });
    }
    setReached(r);
  });

  // The heading number of each reached section glows too.
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    stops.forEach((s, i) =>
      root.querySelector(`#${s.id} .sec-head__index`)?.classList.toggle('is-powered', i <= reached),
    );
  }, [reached, stops]);

  return (
    <div ref={ref} data-connector className="relative">
      <div
        ref={railRef}
        aria-hidden="true"
        className="scroll-connector pointer-events-none absolute top-0 bottom-0 z-[1] w-[14px] -left-[14px] md:w-[22px] md:-left-[22px] min-[1340px]:w-[60px] min-[1340px]:-left-[60px] min-[1680px]:w-[104px] min-[1680px]:-left-[104px]"
      >
        {geo && (
          <>
            {/* Track, then the beam filling it */}
            <span className="tb-track" style={{ left: geo.x, top: geo.top, height: geo.bottom - geo.top }} />
            <motion.span className="tb-fill" style={{ left: geo.x, top: geo.top, height: fill }} />
            <motion.span className="tb-tip" style={{ left: geo.x, top: 0, y: tipY, opacity: tipOn }}>
              {!reduce && <span className="tb-tip__ping" />}
            </motion.span>

            {geo.nodes.map((n, i) => {
              const on = i <= reached;
              return (
                <span
                  key={n.index}
                  className={`tb-node ${geo.wide ? 'is-wide' : ''} ${on ? 'is-on' : ''} ${i === reached ? 'is-current' : ''}`}
                  style={{ left: geo.x, top: n.y }}
                >
                  <span className="tb-node__dot" />
                  {geo.wide && <span className="tb-node__num">{n.index}</span>}
                  {!reduce && on && <span className="tb-node__pulse" />}
                </span>
              );
            })}
            {geo.wide &&
              geo.nodes.map((n, i) => (
                <span
                  key={`l${n.index}`}
                  className={`tb-label ${i <= reached ? 'is-on' : ''}`}
                  style={{ left: geo.x, top: n.y + 30 }}
                >
                  {n.label}
                </span>
              ))}
            <span
              className={`tb-end ${reached === geo.nodes.length - 1 ? 'is-on' : ''}`}
              style={{ left: geo.x, top: geo.bottom }}
            />
          </>
        )}
      </div>
      {children}
    </div>
  );
}
