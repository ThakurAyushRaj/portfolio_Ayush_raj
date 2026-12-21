import React, { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  motion,
  useAnimationFrame,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';

// A circuit trace down the left gutter of the sections it wraps, after the
// "Tracing Beam" and "Animated Beam" patterns on 21st
// (https://21st.dev/@manuarora700/components/tracing-beam,
//  https://21st.dev/@dillionverma/components/animated-beam), rebuilt with the
// site's tokens. The dotted trace is "unpowered"; scrolling powers it in the
// accent colour up to the head. At every section it bends 45° to a numbered
// chip with a branch into that section's heading; the chip lights when the
// power reaches it. A pulse keeps running down the powered part.
// Wide gutters get chips, branches and labels; narrow ones a plain line with
// dots. Decorative (aria-hidden): the headings carry the structure.

interface Stop {
  id: string;
  label: string;
}

interface Geo {
  W: number;
  H: number;
  wide: boolean;
  pts: [number, number][];
  nodes: { x: number; y: number; label: string; index: string }[];
  branchEnd: number;
  total: number;
}

interface ScrollConnectorProps {
  children: ReactNode;
  stops: Stop[];
}

// Where the head sits in the viewport while the wrapper scrolls past.
const HEAD_LINE = 0.55;
const PACKET = 16; // length of each data packet running down the power
const PACKET_LOOP = 2400; // ms for one packet to cross the powered length
// Comet tail behind the head: [length, opacity], longest and faintest first.
const TAIL: [number, number][] = [[64, 0.18], [34, 0.38], [14, 0.9]];
const JOG_GAP = 72; // px above a heading where the bend finishes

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

const segLen = (a: [number, number], b: [number, number]) => Math.hypot(b[0] - a[0], b[1] - a[1]);

// Along a trace that only ever runs downwards: the length and point at height y.
function atY(pts: [number, number][], y: number) {
  let len = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    const l = segLen(a, b);
    if (y >= b[1]) {
      len += l;
      continue;
    }
    const t = b[1] === a[1] ? 0 : Math.max(0, (y - a[1]) / (b[1] - a[1]));
    return { len: len + l * t, x: a[0] + (b[0] - a[0]) * t, y: Math.max(a[1], y) };
  }
  const last = pts[pts.length - 1];
  return { len, x: last[0], y: last[1] };
}

export function ScrollConnector({ children, stops }: ScrollConnectorProps) {
  const ref = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const visible = useRef(false);
  const reduce = useReducedMotion();
  const [geo, setGeo] = useState<Geo | null>(null);
  const [reached, setReached] = useState(-1);
  const [done, setDone] = useState(false);
  const [bursts, setBursts] = useState<{ id: number; x: number; y: number }[]>([]);
  const trailRef = useRef<HTMLSpanElement>(null);
  const lastSpark = useRef(0);

  // Measure headings and gutter width; rebuild the trace when either changes.
  useEffect(() => {
    const root = ref.current;
    const rail = railRef.current;
    if (!root || !rail) return;
    const measure = () => {
      const W = rail.offsetWidth;
      const H = root.offsetHeight;
      const wide = W >= 56;
      const laneA = wide ? Math.round(W * 0.36) : Math.round(W * 0.45);
      const laneB = wide ? laneA + 14 : laneA;
      const nodes: Geo['nodes'] = [];
      stops.forEach((s, i) => {
        const mark = root.querySelector<HTMLElement>(`#${s.id} .sec-head__index`);
        if (!mark) return;
        nodes.push({
          x: i % 2 === 0 ? laneA : laneB,
          y: offsetWithin(mark, root) + mark.offsetHeight / 2,
          label: s.label,
          index: String(i + 1).padStart(2, '0'),
        });
      });
      if (nodes.length === 0) {
        setGeo(null);
        return;
      }
      const pts: [number, number][] = [[nodes[0].x, nodes[0].y]];
      for (let i = 1; i < nodes.length; i++) {
        const prev = nodes[i - 1];
        const n = nodes[i];
        const dx = Math.abs(n.x - prev.x);
        const bendEnd = n.y - JOG_GAP;
        if (dx > 0) {
          pts.push([prev.x, bendEnd - dx]);
          pts.push([n.x, bendEnd]);
        }
        pts.push([n.x, n.y]);
      }
      const last = nodes[nodes.length - 1];
      pts.push([last.x, Math.max(last.y + 40, H - 56)]);
      let total = 0;
      for (let i = 1; i < pts.length; i++) total += segLen(pts[i - 1], pts[i]);
      setGeo({ W, H, wide, pts, nodes, branchEnd: W - 8, total });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(root);
    ro.observe(rail);
    const io = new IntersectionObserver(([e]) => {
      visible.current = e.isIntersecting;
    });
    io.observe(root);
    return () => {
      ro.disconnect();
      io.disconnect();
    };
  }, [stops]);

  // Distance of the viewport's head line below the wrapper top, from the
  // live rect: offscreen sections change height as they render.
  const { scrollY } = useScroll();
  const reach = useMotionValue(0);
  useMotionValueEvent(scrollY, 'change', () => {
    const root = ref.current;
    if (root) reach.set(window.innerHeight * HEAD_LINE - root.getBoundingClientRect().top);
  });
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const v = window.innerHeight * HEAD_LINE - root.getBoundingClientRect().top;
    // A new trace with an unchanged scroll still has to re-run the transforms.
    reach.set(v === reach.get() ? v + 0.01 : v);
  }, [geo, reach]);
  const eased = useSpring(reach, { stiffness: 170, damping: 30, mass: 0.35 });
  const progress = reduce ? reach : eased;

  // Geometry is read through a ref so the transforms always see the latest.
  const geoRef = useRef<Geo | null>(null);
  geoRef.current = geo;
  const at = (y: number) => (geoRef.current ? atY(geoRef.current.pts, y) : { len: 0, x: 0, y: 0 });

  const powered = useTransform(progress, (y) => at(y).len);
  const headX = useTransform(progress, (y) => at(y).x);
  const headY = useTransform(progress, (y) => at(y).y);
  const headOn = useTransform(powered, (l) => (l > 1 ? 1 : 0));
  const dash = useTransform(powered, (l) => `${l} ${(geoRef.current?.total ?? 0) + 20}`);

  // Three packets loop down the powered length, a third of a loop apart,
  // only while the wrapper is on screen.
  const packet0 = useMotionValue(0);
  const packet1 = useMotionValue(0);
  const packet2 = useMotionValue(0);
  const packets = [packet0, packet1, packet2];
  useAnimationFrame((t) => {
    if (reduce || !visible.current) return;
    const room = Math.max(0, powered.get() - PACKET);
    const base = (t / PACKET_LOOP) % 1;
    packets.forEach((mv, k) => mv.set(-(((base + k / 3) % 1) * room)));
  });

  // Comet tail: short dashes that end exactly at the head.
  const tail0 = useTransform(powered, (l) => -Math.max(0, l - TAIL[0][0]));
  const tail1 = useTransform(powered, (l) => -Math.max(0, l - TAIL[1][0]));
  const tail2 = useTransform(powered, (l) => -Math.max(0, l - TAIL[2][0]));
  const tails = [tail0, tail1, tail2];

  // How much of the trace is powered, shown beside the head on wide gutters.
  const percent = useTransform(powered, (l) => {
    const total = geoRef.current?.total ?? 0;
    return `${total ? Math.min(100, Math.round((l / total) * 100)) : 0}%`;
  });

  useMotionValueEvent(powered, 'change', (l) => {
    const g = geoRef.current;
    if (!g) return;
    const y = headY.get();
    let r = -1;
    if (l > 0.5) {
      g.nodes.forEach((n, i) => {
        if (y >= n.y - 1) r = i;
      });
    }
    setReached(r);
    setDone(l >= g.total - 1);
  });

  // A chip that lights for the first time throws a burst of sparks, and the
  // heading number it points to glows while it is powered.
  const prevReached = useRef(-1);
  useEffect(() => {
    const g = geoRef.current;
    if (g && !reduce && reached > prevReached.current && reached >= 0) {
      const n = g.nodes[reached];
      const id = performance.now();
      setBursts((b) => [...b, { id, x: n.x, y: n.y }]);
      window.setTimeout(() => setBursts((b) => b.filter((x) => x.id !== id)), 1000);
    }
    prevReached.current = reached;
    const root = ref.current;
    if (root) {
      stops.forEach((s, i) =>
        root.querySelector(`#${s.id} .sec-head__index`)?.classList.toggle('is-powered', i <= reached),
      );
    }
  }, [reached, reduce, stops]);

  // The moving head sheds small sparks behind it (Web Animations, no React work).
  useMotionValueEvent(headY, 'change', (y) => {
    const box = trailRef.current;
    if (reduce || !box || !visible.current || powered.get() < 2) return;
    const dy = y - lastSpark.current;
    if (Math.abs(dy) < 18 || box.childElementCount > 24) return;
    lastSpark.current = y;
    const el = document.createElement('span');
    el.className = 'sc-trail';
    el.style.left = `${headX.get()}px`;
    el.style.top = `${y}px`;
    box.appendChild(el);
    const driftX = (Math.random() - 0.5) * 22;
    const driftY = -Math.sign(dy) * (8 + Math.random() * 14);
    el.animate(
      [
        { transform: 'translate(-50%, -50%) scale(1)', opacity: 0.95 },
        { transform: `translate(calc(-50% + ${driftX}px), calc(-50% + ${driftY}px)) scale(0.2)`, opacity: 0 },
      ],
      { duration: 650 + Math.random() * 300, easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)' },
    ).onfinish = () => el.remove();
  });

  const d = geo ? 'M' + geo.pts.map((p) => p.join(' ')).join(' L') : '';
  const end = geo ? geo.pts[geo.pts.length - 1] : [0, 0];

  return (
    <div ref={ref} data-connector className="relative">
      <div
        ref={railRef}
        aria-hidden="true"
        className="scroll-connector pointer-events-none absolute top-0 bottom-0 z-[1] w-[14px] -left-[14px] md:w-[22px] md:-left-[22px] min-[1340px]:w-[60px] min-[1340px]:-left-[60px] min-[1680px]:w-[104px] min-[1680px]:-left-[104px]"
      >
        {geo && (
          <>
            <svg className="absolute left-0 top-0 overflow-visible" width={geo.W} height={geo.H} fill="none">
              {/* Unpowered trace and branches */}
              <path d={d} className="sc-trace" />
              {geo.wide &&
                geo.nodes.map((n) => (
                  <path key={`b${n.index}`} d={`M${n.x + 12} ${n.y} H${geo.branchEnd}`} className="sc-trace" />
                ))}
              {/* Powered part: a soft halo, the line, packets and the comet tail */}
              <motion.path d={d} className="sc-halo" style={{ strokeDasharray: dash }} />
              <motion.path d={d} className="sc-power" style={{ strokeDasharray: dash }} />
              {!reduce &&
                packets.map((mv, k) => (
                  <motion.path
                    key={`k${k}`}
                    d={d}
                    className="sc-packet"
                    style={{ strokeDasharray: `${PACKET} ${geo.total + 200}`, strokeDashoffset: mv }}
                  />
                ))}
              {TAIL.map(([len, alpha], k) => (
                <motion.path
                  key={`t${k}`}
                  d={d}
                  className="sc-tail"
                  style={{ strokeDasharray: `${len} ${geo.total + 200}`, strokeDashoffset: tails[k], opacity: alpha }}
                />
              ))}
              {geo.wide &&
                geo.nodes.map((n, i) => (
                  <g key={`p${n.index}`}>
                    <motion.path
                      d={`M${n.x + 12} ${n.y} H${geo.branchEnd}`}
                      className="sc-branch"
                      initial={false}
                      animate={{ pathLength: i <= reached ? 1 : 0, opacity: i <= reached ? 1 : 0 }}
                      transition={{ duration: reduce ? 0 : 0.55, ease: [0.22, 1, 0.36, 1] }}
                    />
                    <circle cx={geo.branchEnd} cy={n.y} r={2.5} className={`sc-tip${i <= reached ? ' is-on' : ''}`} />
                  </g>
                ))}
              {/* Terminal at the end of the trace */}
              <circle cx={end[0]} cy={end[1]} r={4} className={`sc-end${done ? ' is-on' : ''}`} />
            </svg>

            {geo.nodes.map((n, i) => (
              <span
                key={n.index}
                className={`${geo.wide ? 'sc-chip' : 'sc-dot'}${i <= reached ? ' is-on' : ''}${i === reached && !done ? ' is-current' : ''}`}
                style={{ left: n.x, top: n.y }}
              >
                {geo.wide && n.index}
              </span>
            ))}
            {geo.wide &&
              geo.nodes.map((n, i) => (
                <span
                  key={`l${n.index}`}
                  className={`sc-label${i <= reached ? ' is-on' : ''}`}
                  style={{ left: n.x - 17, top: n.y + 34 }}
                >
                  {n.label}
                </span>
              ))}

            {/* Signal running along each powered branch into its heading */}
            {geo.wide &&
              !reduce &&
              geo.nodes.map((n, i) =>
                i <= reached ? (
                  <span
                    key={`bp${n.index}`}
                    className="sc-branch-packet"
                    style={{ left: n.x + 12, top: n.y, '--len': `${geo.branchEnd - n.x - 12}px` } as React.CSSProperties}
                  />
                ) : null,
              )}

            {/* Spark bursts where a chip has just lit */}
            {bursts.map((b) => (
              <span key={b.id} className="sc-burst" style={{ left: b.x, top: b.y }}>
                {Array.from({ length: 10 }).map((_, k) => {
                  const a = (k / 10) * Math.PI * 2;
                  const dist = 24 + (k % 3) * 9;
                  return (
                    <motion.span
                      key={k}
                      className="sc-spark"
                      initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
                      animate={{ x: Math.cos(a) * dist, y: Math.sin(a) * dist, opacity: 0, scale: 0.3 }}
                      transition={{ duration: 0.8, ease: [0.2, 0.7, 0.3, 1] }}
                    />
                  );
                })}
              </span>
            ))}

            <span ref={trailRef} className="absolute inset-0" />

            <motion.span className="sc-head" style={{ x: headX, y: headY, opacity: headOn }}>
              <span className="sc-head__core" />
              {!reduce && <span className="sc-head__ping" />}
              {geo.wide && <motion.span className="sc-readout">{percent}</motion.span>}
            </motion.span>
          </>
        )}
      </div>
      {children}
    </div>
  );
}

export default ScrollConnector;
