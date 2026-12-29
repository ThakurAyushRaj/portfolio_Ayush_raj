import { StrictMode, memo, useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { MotionConfig } from 'framer-motion';
import { AiFaceInks } from '@/components/ui/AiFace';
import { BrassSculpture } from '@/components/ui/BrassSculpture';
import { SplashScreen } from '@/components/SplashScreen';
import { PageGrid } from '@/components/ui/PageGrid';
import { PortraitFrame } from '@/components/ui/PortraitFrame';
import { appSignals } from '@/lib/appSignals';
import { nextFrame, standBack } from '@/lib/offscreenSections';
import { runThemeTransition } from '@/lib/themeTransition';

// The loading screen comes first and alone. The page behind it is fetched at
// once, but only built when the loading screen is moving and the photo on it has
// begun to gather: building keeps a slow computer busy for seconds, and what has
// not started by then would wait for it. What has goes on (SplashScreen.tsx).
const PHOTO_MS = 800;
const page = import('@/Page');
const fetchPage = async () => {
  const photo = new Promise<void>((resolve) => {
    appSignals.on('scene-settled', resolve);
    window.setTimeout(resolve, PHOTO_MS);
  });
  await photo;
  await nextFrame();
  await nextFrame();
  return (await page).default;
};
type PageType = Awaited<ReturnType<typeof fetchPage>>;

// Kept out of App's renders. The page never reads the theme in JavaScript:
// its colours follow the class on <html>. So switching the theme, or opening
// the command palette, re-renders the navbar and leaves every section alone.
// The project, skill and contact lists animate their layout with
// framer-motion, and each re-render made them all measure themselves in the
// middle of the theme switch: on a slow laptop that froze it for a second.
const Backdrop = memo(function Backdrop() {
  return (
    <>
      {/* The splash screen's dot grid stays behind the hero after it opens */}
      <PageGrid />

      {/* Particle sculpture (ink & signal) that changes shape with each section */}
      <BrassSculpture />
      {/* The viewfinder that holds its first figure, the portrait */}
      <PortraitFrame />
    </>
  );
});

const THEME_KEY = 'portfolio-theme';
const savedTheme = () => {
  try { return localStorage.getItem(THEME_KEY); } catch { return null; }
};
// The page background in each theme, for the browser's own bar.
const THEME_COLOR = { dark: '#010d07', light: '#f5f4f0' };

const applyThemeClass = (dark: boolean) => {
  const root = document.documentElement;
  root.classList.toggle('dark', dark);
  root.classList.toggle('light', !dark);
  // The mobile address bar (and Safari's tab tint) matches the page's theme.
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', dark ? THEME_COLOR.dark : THEME_COLOR.light);
};

function App() {
  const [appLoaded, setAppLoaded] = useState(false);
  const [Page, setPage] = useState<PageType>();
  useEffect(() => {
    void fetchPage().then((built) => setPage(() => built));
  }, []);
  // A saved choice wins; otherwise the page opens in light mode, whatever
  // the system theme (index.html applies the same rule before the app loads).
  const [isDark, setIsDark] = useState<boolean>(() => savedTheme() === 'dark');

  // Sync theme class on <html> element
  useEffect(() => {
    applyThemeClass(isDark);
  }, [isDark]);

  // The theme changes under the sky in one go: the class is applied
  // directly and React renders synchronously, so no half-switched frame shows.
  const changeTheme = (dark: boolean) => {
    // Only an explicit choice is remembered.
    try { localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light'); } catch { /* private mode */ }
    runThemeTransition(() => {
      standBack();
      applyThemeClass(dark);
      flushSync(() => setIsDark(dark));
    }, dark);
  };

  return (
    // reducedMotion="user": framer-motion drops transform animations for
    // visitors who ask the system for less motion.
    <MotionConfig reducedMotion="user">
    <div className={`min-h-screen font-sans relative overflow-x-clip transition-colors duration-500 bg-fam-bg text-fam-text ${
      isDark ? '' : 'light'
    }`}>
      <a href="#main" className="skip-link" onClick={() => document.getElementById('main')?.focus({ preventScroll: true })}>
        Skip to content
      </a>

      {/* The colours of the assistant's face, which is on the loading screen already */}
      <AiFaceInks />

      {/* The splash tracks real loading and plays its own exit, then removes itself. */}
      {!appLoaded && <SplashScreen onFinish={() => setAppLoaded(true)} />}

      <Backdrop />

      {Page && (
        <StrictMode>
          <Page opened={appLoaded} isDark={isDark} onToggleTheme={changeTheme} />
        </StrictMode>
      )}
    </div>
    </MotionConfig>
  );
}

export default App;
