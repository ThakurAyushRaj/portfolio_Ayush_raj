// Tells when a control that floats over the page (the scroll dial, the chat
// launcher) sits on one of the page's main controls, marked data-dial-avoid
// (the hero's buttons, the footer's last row), so it can step aside. Marked
// data-dial-avoid="dial", it is only the dial that steps aside for it.
//
// An observer whose root is shrunk to the control's own box reports when a
// marked element enters or leaves it, so scrolling reads no layout at all.
// Reading the boxes instead made the browser lay out the hero and the footer
// in every frame of a scroll, even while they were skipped off screen.

const px = (n: number) => `${-Math.max(0, Math.round(n))}px`;

export const FOR_ALL = '[data-dial-avoid]:not([data-dial-avoid="dial"])';
export const FOR_DIAL = '[data-dial-avoid]';

export function watchCovering(el: HTMLElement, onChange: (covering: boolean) => void, marked = FOR_ALL) {
  const covered = new Set<Element>();
  let observer: IntersectionObserver | null = null;

  const stop = () => {
    observer?.disconnect();
    covered.clear();
  };

  /** Read the control's box again: once it is in place, and when the window resizes. `below`: how many px it is still under its place, on its way up. */
  const measure = (below = 0) => {
    stop();
    if (!('IntersectionObserver' in window)) return;
    const box = el.getBoundingClientRect();
    if (!box.width) return;
    const r = new DOMRect(box.x, box.y - below, box.width, box.height);
    const vw = document.documentElement.clientWidth;
    const vh = window.innerHeight;
    observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.intersectionRatio > 0) covered.add(entry.target);
          else covered.delete(entry.target);
        }
        onChange(covered.size > 0);
      },
      // 0.001 also reports an element that first touched the edge moving in.
      { rootMargin: `${px(r.top)} ${px(vw - r.right)} ${px(vh - r.bottom)} ${px(r.left)}`, threshold: [0, 0.001] },
    );
    document.querySelectorAll(marked).forEach((node) => observer?.observe(node));
  };

  return { measure, stop };
}
