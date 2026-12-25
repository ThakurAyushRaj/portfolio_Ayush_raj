import React, { useCallback, useLayoutEffect, useRef } from 'react';
import { useActiveSection } from '@/lib/activeSection';
import { SECTION_LINKS, goToSection } from '@/lib/sections';

/**
 * The header's navigation: the sections' names straight on the header, and the
 * logo's four brackets round one of them, like a viewfinder. The section being
 * read (lib/activeSection) stands in the brackets on a tint of red, its name
 * set like the "Raj" of the wordmark.
 *
 * Pointing at another name rolls it over to that same italic and sends the
 * brackets across: the side ahead leaves first and the other follows, so the
 * frame stretches out and closes in on the name. When the pointer has gone they
 * come back to the section being read.
 *
 * After 21st "Corner Frame Animated Button" (arunachalam) for a word in four
 * corners.
 */

// How long a side of the frame is on its way: the one ahead, and the one behind.
const AHEAD = '0.36s';
const BEHIND = '0.6s';

export const SectionNav: React.FC = () => {
  const active = useActiveSection();
  const list = useRef<HTMLUListElement>(null);
  const start = useRef<HTMLSpanElement>(null);
  const end = useRef<HTMLSpanElement>(null);
  const tint = useRef<HTMLSpanElement>(null);
  const at = useRef(0);
  const tinted = useRef<[number, number] | null>(null);

  const frameOn = useCallback((link: HTMLElement | null | undefined) => {
    if (!link?.offsetWidth || !start.current || !end.current) return;
    const from = link.offsetLeft;
    const onwards = from >= at.current;
    at.current = from;
    start.current.style.transitionDuration = onwards ? BEHIND : AHEAD;
    end.current.style.transitionDuration = onwards ? AHEAD : BEHIND;
    start.current.style.transform = `translateX(${from}px)`;
    end.current.style.transform = `translateX(${from + link.offsetWidth}px)`;
  }, []);

  const current = () => list.current?.querySelector<HTMLElement>('[aria-current]');

  // Round the current section; and again when the links change size (a font that
  // arrives late, a wider screen).
  useLayoutEffect(() => {
    const ul = list.current;
    if (!ul) return;
    const place = () => {
      const link = ul.querySelector<HTMLElement>('[aria-current]');
      if (!link?.offsetWidth || !tint.current) return;
      // The tint has its new width at once and stretches over to it from where it was.
      const [left, width] = [link.offsetLeft, link.offsetWidth];
      const [wasLeft, wasWidth] = tinted.current ?? [left, width];
      tinted.current = [left, width];
      if (wasLeft !== left || wasWidth !== width || !tint.current.style.width) {
        tint.current.style.width = `${width}px`;
        tint.current.style.transform = `translateX(${left}px)`;
        if (wasLeft !== left && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          tint.current.animate([{ transform: `translateX(${wasLeft}px) scaleX(${wasWidth / width})` }, { transform: `translateX(${left}px) scaleX(1)` }], {
            duration: 500,
            easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          });
        }
      }
      frameOn(link);
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(ul);
    return () => observer.disconnect();
  }, [active, frameOn]);

  return (
    <nav className="nv" aria-label="Sections">
      <span ref={tint} data-part="late" className="nv__tint" aria-hidden="true" />
      <span ref={start} data-part="late" className="nv__side" aria-hidden="true"><i /><i /></span>
      <span ref={end} data-part="late" className="nv__side nv__side--end" aria-hidden="true"><i /><i /></span>
      <ul ref={list} data-parts onMouseLeave={() => frameOn(current())}>
        {SECTION_LINKS.map(({ id, name }) => (
          <li key={id}>
            <a
              href={`#${id}`}
              aria-current={active === id ? 'location' : undefined}
              onMouseEnter={(e) => frameOn(e.currentTarget)}
              onFocus={(e) => frameOn(e.currentTarget)}
              onBlur={() => frameOn(current())}
              onClick={(e) => {
                e.preventDefault();
                goToSection(id);
              }}
            >
              <span className="nv__name">
                <span>{name}</span>
                <em aria-hidden="true">{name}</em>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
};
