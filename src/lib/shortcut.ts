// The search shortcut as the visitor's own keyboard writes it: ⌘K on Apple
// devices (Mac, iPad, iPhone), Ctrl K everywhere else. Both keys open the
// palette on every system (the listener in App.tsx takes either).
const isApple = (() => {
  if (typeof navigator === 'undefined') return false;
  const nav = navigator as Navigator & { userAgentData?: { platform?: string } };
  const platform = nav.userAgentData?.platform || nav.platform || nav.userAgent || '';
  return /mac|iphone|ipad|ipod/i.test(platform);
})();

export const SEARCH_SHORTCUT = isApple ? '⌘K' : 'Ctrl K';
// The same, for aria-keyshortcuts.
export const SEARCH_SHORTCUT_ARIA = isApple ? 'Meta+K' : 'Control+K';
