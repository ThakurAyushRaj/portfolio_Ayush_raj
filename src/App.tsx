import { useState, useEffect, lazy, memo, Suspense } from 'react';
import { flushSync } from 'react-dom';
import { MotionConfig } from 'framer-motion';
import { Navbar } from '@/components/Navbar';
import { Hero } from '@/components/Hero';
import { Experience } from '@/components/Experience';
import { Projects } from '@/components/Projects';
import { Skills } from '@/components/Skills';
import { Education } from '@/components/Education';
import { Contact } from '@/components/Contact';
import { Footer } from '@/components/Footer';
import { SplashCursor } from '@/components/ui/SplashCursor';
import { SplashScreen } from '@/components/SplashScreen';
import { ScrollDial } from '@/components/ui/ScrollDial';
import { AssistantBot } from '@/components/AssistantBot';
import { TooltipLayer } from '@/components/ui/Tooltip';
import { PageGrid } from '@/components/ui/PageGrid';
import { startSmoothScroll } from '@/lib/smoothScroll';
import { startMotion } from '@/lib/motion';
import { TechMarquee } from '@/components/ui/TechMarquee';
import { ScrollConnector } from '@/components/ui/ScrollConnector';
import { startOffscreenAnimations } from '@/lib/offscreenAnimations';
import { startOffscreenSections } from '@/lib/offscreenSections';
import { runThemeTransition } from '@/lib/themeTransition';

// three.js is the largest library on the page. Loading the sculpture
// separately lets the splash paint first; the splash already waits for the
// scene ('scene-settled') before it opens, so nothing is skipped.
const BrassSculpture = lazy(() =>
  import('@/components/ui/BrassSculpture').then((m) => ({ default: m.BrassSculpture })),
);

// Loaded the first time it is opened (Ctrl/Cmd+K or the search button).
const CommandPalette = lazy(() =>
  import('@/components/CommandPalette').then((m) => ({ default: m.CommandPalette })),
);

// The fluid cursor is pure decoration: skip it for reduced motion and on
// touch-only screens, where there is no cursor to follow.
const showFluidCursor =
  typeof window !== 'undefined' &&
  !window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
  window.matchMedia('(any-pointer: fine)').matches;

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
      <Suspense fallback={null}>
        <BrassSculpture />
      </Suspense>

      {/* React Bits: Optimized Hardware-Accelerated Fluid Splash Cursor */}
      {showFluidCursor && (
        <SplashCursor
          SIM_RESOLUTION={64}
          DYE_RESOLUTION={512}
          PRESSURE_ITERATIONS={10}
          DENSITY_DISSIPATION={3.5}
          VELOCITY_DISSIPATION={2}
        />
      )}
    </>
  );
});

const PageContent = memo(function PageContent() {
  return (
    <>
      {/* Main Page Layout Container */}
      <main id="main" tabIndex={-1} className="max-w-7xl mx-auto px-4 md:px-6 relative z-10 focus:outline-none">
        <Hero />
        <TechMarquee />
        {/* One signal line runs through Experience, Projects and Skills */}
        <ScrollConnector stops={CONNECTOR_STOPS}>
          <Experience />
          <Projects />
          <Skills />
        </ScrollConnector>
        <Education />
        <Contact />
      </main>

      {/* Footer */}
      <Footer />

      {/* The splash dial lands here and becomes the scroll gauge */}
      <ScrollDial />
    </>
  );
});

const Assistant = memo(AssistantBot);
const Tooltips = memo(TooltipLayer);

// Kept outside App so the connector measures once, not on every render.
const CONNECTOR_STOPS = [
  { id: 'experience', label: 'Experience' },
  { id: 'projects', label: 'Projects' },
  { id: 'skills', label: 'Tech Stack' },
];

const THEME_KEY = 'portfolio-theme';
const savedTheme = () => {
  try { return localStorage.getItem(THEME_KEY); } catch { return null; }
};
// The page background in each theme, for the browser's own bar.
const THEME_COLOR = { dark: '#101010', light: '#f5f4f0' };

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
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  // Keep the palette mounted after its first open so reopening is instant.
  const [paletteMounted, setPaletteMounted] = useState(false);
  useEffect(() => {
    if (commandPaletteOpen) setPaletteMounted(true);
  }, [commandPaletteOpen]);
  // A saved choice wins; otherwise the page opens in light mode, whatever
  // the system theme (index.html applies the same rule before the app loads).
  const [isDark, setIsDark] = useState<boolean>(() => savedTheme() === 'dark');

  // Sync theme class on <html> element
  useEffect(() => {
    applyThemeClass(isDark);
  }, [isDark]);

  // The theme changes under the curtain in one go: the class is applied
  // directly and React renders synchronously, so no half-switched frame shows.
  const changeTheme = (dark: boolean) => {
    // Only an explicit choice is remembered.
    try { localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light'); } catch { /* private mode */ }
    runThemeTransition(() => {
      applyThemeClass(dark);
      flushSync(() => setIsDark(dark));
    }, dark);
  };

  // The switch follows the page, not the press: it flips when the curtain has
  // covered the page, and its sky plays the sun-to-moon once the waves have
  // cleared (ThemeToggle), so the change is seen rather than hidden under them.

  // Eased wheel scrolling for the whole page (see src/lib/smoothScroll.ts)
  useEffect(() => startSmoothScroll(), []);

  // Once the splash is gone, sections far off screen stop rendering until
  // they come near, so each scroll frame stays cheap.
  useEffect(() => (appLoaded ? startOffscreenSections() : undefined), [appLoaded]);
  useEffect(() => (appLoaded ? startOffscreenAnimations() : undefined), [appLoaded]);

  // Scroll reveals and the card spotlight start once the splash has gone,
  // so headings animate when they are reached, not behind the splash.
  useEffect(() => (appLoaded ? startMotion() : undefined), [appLoaded]);

  // Keyboard shortcut listener for Cmd+K / Ctrl+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen(prev => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    // reducedMotion="user": framer-motion drops transform animations for
    // visitors who ask the system for less motion.
    <MotionConfig reducedMotion="user">
    <div className={`min-h-screen font-sans selection:bg-fam-accent/30 relative overflow-x-hidden transition-colors duration-500 bg-fam-bg text-fam-text ${
      isDark ? '' : 'light'
    }`}>
      <a href="#main" className="skip-link" onClick={() => document.getElementById('main')?.focus({ preventScroll: true })}>
        Skip to content
      </a>

      {/* The splash tracks real loading and plays its own exit, then removes itself. */}
      {!appLoaded && <SplashScreen isDark={isDark} onFinish={() => setAppLoaded(true)} />}

      <Backdrop />

      {/* Global Navbar with the sky theme switch */}
      <Navbar
        onOpenCommandPalette={() => setCommandPaletteOpen(true)}
        isDark={isDark}
        onToggleTheme={changeTheme}
      />

      <PageContent />

      {/* Portfolio assistant (Gemini via /api/chat), shown once the splash is gone */}
      <Assistant hidden={!appLoaded} />
      <Tooltips />

      {/* Global Command Palette Modal */}
      {paletteMounted && (
        <Suspense fallback={null}>
        <CommandPalette
          isOpen={commandPaletteOpen}
          onClose={() => setCommandPaletteOpen(false)}
        />
        </Suspense>
      )}
    </div>
    </MotionConfig>
  );
}

export default App;
