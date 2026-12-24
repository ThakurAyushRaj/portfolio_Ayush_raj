// Page sections far from the viewport skip style, layout and paint
// (content-visibility: auto). Without this, Chrome re-composites the whole
// ~8000px page on every scroll frame; with it, each frame only handles what
// is near the screen, which is what keeps wheel scrolling at the display's
// full frame rate on integrated graphics.
//
// A skipped section is laid out at a placeholder height. Each section's real
// height is measured first and used as that placeholder, and `auto` lets the
// browser keep it current from then on, so the page length, nav targets and
// the scroll gauge stay exact.

// Sections wrapped by the scroll connector sit one level deeper.
const SELECTOR = 'main > section, main > [data-connector] > section, body footer';
const CLASS = 'cv-auto';

const supported = () =>
  typeof CSS !== 'undefined' && CSS.supports('content-visibility', 'auto');

// The placeholder stands in for the content box only: the browser adds the
// section's padding and border on top of it. Measured with them included, each
// section came out ~130px too tall until it was first rendered, so the page
// got shorter while it was being scrolled, most of all near its end.
function contentHeight(el: HTMLElement): number {
  const style = getComputedStyle(el);
  const edges = [style.paddingTop, style.paddingBottom, style.borderTopWidth, style.borderBottomWidth];
  return edges.reduce((height, edge) => height - (parseFloat(edge) || 0), el.getBoundingClientRect().height);
}

function measureAndSkip(sections: HTMLElement[]) {
  // All reads first, then all writes: one layout, no thrashing.
  const heights = sections.map(contentHeight);
  sections.forEach((el, i) => {
    el.style.containIntrinsicSize = `auto ${Math.max(1, heights[i]).toFixed(2)}px`;
    el.classList.add(CLASS);
  });
}

export function startOffscreenSections(): () => void {
  if (!supported()) return () => {};
  const sections = [...document.querySelectorAll<HTMLElement>(SELECTOR)];
  if (sections.length === 0) return () => {};

  measureAndSkip(sections);

  // A width change reflows every section, and the heights the browser
  // remembered for the skipped ones go stale. Render everything for one frame
  // so it records fresh sizes, then skip again. Height-only resizes (a mobile
  // URL bar sliding away) don't change section heights, so they are ignored.
  let width = window.innerWidth;
  let timer = 0;
  let frame = 0;
  const onResize = () => {
    if (window.innerWidth === width) return;
    width = window.innerWidth;
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      sections.forEach((el) => el.classList.remove(CLASS));
      frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(() => {
          frame = 0;
          measureAndSkip(sections);
        });
      });
    }, 250);
  };
  window.addEventListener('resize', onResize);

  return () => {
    window.removeEventListener('resize', onResize);
    window.clearTimeout(timer);
    if (frame) cancelAnimationFrame(frame);
    sections.forEach((el) => {
      el.classList.remove(CLASS);
      el.style.containIntrinsicSize = '';
    });
  };
}
