import tailwindcss from 'tailwindcss';
import autoprefixer from 'autoprefixer';

// `.card :is(.a, .b)` is one rule the browser tries on every element of the
// page; `.card .a, .card .b` are two that it only looks at for an .a or a .b.
// The stylesheet is written the short way and goes out the fast way: the page's
// styles are worked out several times a second, and in every frame of a scroll.
//
// Only where both mean exactly the same: the list stands alone at the end of
// the selector, and everything in it is plain and weighs the same.
const LIST = /^(.*[\s>+~])?:is\(([^()]+)\)((?:::?[\w-]+(?:\([^()]*\))?|\[[^\]]+\])*)$/s;
const weight = (part) => {
  if (/[\s>+~:*]/.test(part)) return null;
  const ids = (part.match(/#/g) ?? []).length;
  const classes = (part.match(/\.|\[/g) ?? []).length;
  return `${ids}-${classes}-${/^[a-z]/i.test(part) ? 1 : 0}`;
};
const unfold = (selector) => {
  const found = LIST.exec(selector);
  if (!found) return selector;
  const [, before = '', list, after] = found;
  const parts = list.split(',').map((part) => part.trim());
  const weights = new Set(parts.map(weight));
  if (weights.size !== 1 || weights.has(null)) return selector;
  return parts.map((part) => `${before}${part}${after}`);
};
const unfoldLists = {
  postcssPlugin: 'unfold-lists',
  OnceExit(root) {
    root.walkRules((rule) => {
      if (!rule.selector.includes(':is(') || rule.parent?.name?.endsWith('keyframes')) return;
      const next = rule.selectors.flatMap(unfold);
      if (next.length !== rule.selectors.length) rule.selectors = next;
    });
  },
};

export default { plugins: [tailwindcss, autoprefixer, unfoldLists] };
