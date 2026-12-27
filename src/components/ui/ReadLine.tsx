import { useEffect, useRef, useState, type RefObject } from 'react';
import { Nib } from '@/components/ui/Nib';
import { scrub } from '@/lib/scrub';

/**
 * How far one has read, as the page's connector shows it (ScrollConnector.tsx):
 * a line of ink written by a nib over a ruler, here from left to right along the
 * dialog's top row. A diamond stands for each part further down (data-mark) and
 * fills as the line gets there; going back the nib turns round.
 */
export const ReadLine: React.FC<{ box: RefObject<HTMLElement | null>; id: string }> = ({ box, id }) => {
  const lineRef = useRef<HTMLSpanElement>(null);
  const [marks, setMarks] = useState<number[]>([]);
  const drawRef = useRef(() => {});

  useEffect(() => {
    const body = box.current;
    const line = lineRef.current;
    if (!body || !line) return undefined;
    const [pane, ink, tip] = ['pane', 'ink', 'tip'].map((name) => line.querySelector<HTMLElement>(`.pm-line__${name}`)!);
    const nib = tip.querySelector('.tb-nib')!;
    let stop = () => {};
    let room = 1;
    let width = 1;
    let from = body.scrollTop;
    let back = false;

    const measure = () => {
      stop();
      width = line.offsetWidth || 1;
      room = Math.max(1, body.scrollHeight - body.clientHeight);
      const parts = [
        scrub(pane, [`translateX(${-width}px)`, 'translateX(0px)'], width),
        scrub(ink, [`translateX(${width}px)`, 'translateX(0px)'], width),
        scrub(tip, ['translateX(0px)', `translateX(${width}px)`], width),
      ];
      stop = () => parts.forEach((part) => part.stop());
      drawRef.current = () => {
        const p = Math.min(1, Math.max(0, body.scrollTop / room));
        parts.forEach((part) => part.to(p * width));
        line.querySelectorAll<HTMLElement>('.pm-line__mark').forEach((mark) => mark.toggleAttribute('data-on', p >= Number(mark.dataset.at)));
      };
      const next = [...body.querySelectorAll<HTMLElement>('[data-mark]')].map((el) => Math.round(((el.offsetTop - body.offsetTop) / body.scrollHeight) * 1000) / 1000);
      setMarks((old) => (old.join() === next.join() ? old : next));
      drawRef.current();
    };
    const read = () => {
      const now = body.scrollTop;
      if (now < from === back) from = now;
      else if (Math.abs(now - from) > 24) {
        back = !back;
        from = now;
        nib.classList.toggle('is-up', back);
      }
      drawRef.current();
    };
    nib.classList.remove('is-up');
    measure();
    const size = new ResizeObserver(measure);
    size.observe(body);
    body.addEventListener('scroll', read, { passive: true });
    return () => {
      size.disconnect();
      body.removeEventListener('scroll', read);
      stop();
    };
  }, [box, id]);
  useEffect(() => drawRef.current(), [marks]);

  return (
    <span ref={lineRef} className="pm-line" aria-hidden="true">
      <span className="pm-line__rule" />
      <span className="pm-line__pane"><span className="pm-line__rule pm-line__ink" /></span>
      {marks.map((at) => <i key={at} className="pm-line__mark" data-at={at} style={{ left: `${at * 100}%` }} />)}
      <span className="pm-line__tip"><span className="tb-tip__wet" /><span className="tb-nib"><Nib /></span></span>
    </span>
  );
};
