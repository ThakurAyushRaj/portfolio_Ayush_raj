import { useState, useEffect } from 'react';
import { flushSync } from 'react-dom';
import { Navbar } from '@/components/Navbar';
import { Hero } from '@/components/Hero';
import { Experience } from '@/components/Experience';
import { Projects } from '@/components/Projects';
import { Skills } from '@/components/Skills';
import { Education } from '@/components/Education';
import { Contact } from '@/components/Contact';
import { Footer } from '@/components/Footer';
import { CommandPalette } from '@/components/CommandPalette';
import { SplashCursor } from '@/components/ui/SplashCursor';
import { BrassSculpture } from '@/components/ui/BrassSculpture';
import { SplashScreen } from '@/components/SplashScreen';
import { ScrollDial } from '@/components/ui/ScrollDial';
import { PageGrid } from '@/components/ui/PageGrid';
import { startSmoothScroll } from '@/lib/smoothScroll';
import { startOffscreenSections } from '@/lib/offscreenSections';
import { runThemeTransition } from '@/lib/themeTransition';

const applyThemeClass = (dark: boolean) => {
  const root = document.documentElement;
  root.classList.toggle('dark', dark);
  root.classList.toggle('light', !dark);
};

function App() {
  const [appLoaded, setAppLoaded] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [isDark, setIsDark] = useState<boolean>(() => {
    const saved = localStorage.getItem('portfolio-theme');
    return saved !== null ? saved === 'dark' : true;
  });

  // Sync theme class on <html> element
  useEffect(() => {
    applyThemeClass(isDark);
    localStorage.setItem('portfolio-theme', isDark ? 'dark' : 'light');
  }, [isDark]);

  // The theme changes under the curtain in one go: the class is applied
  // directly and React renders synchronously, so no half-switched frame shows.
  const changeTheme = (dark: boolean) => {
    setSwitchDark(dark);
    runThemeTransition(() => {
      applyThemeClass(dark);
      flushSync(() => setIsDark(dark));
    }, dark);
  };

  // The switch flips at once (so its own animation plays with the press);
  // the page follows when the curtain has covered it.
  const [switchDark, setSwitchDark] = useState(isDark);
  useEffect(() => setSwitchDark(isDark), [isDark]);

  // Eased wheel scrolling for the whole page (see src/lib/smoothScroll.ts)
  useEffect(() => startSmoothScroll(), []);

  // Once the splash is gone, sections far off screen stop rendering until
  // they come near, so each scroll frame stays cheap.
  useEffect(() => (appLoaded ? startOffscreenSections() : undefined), [appLoaded]);

  // Keyboard shortcut listener for Cmd+K / Ctrl+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setCommandPaletteOpen(prev => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <div className={`min-h-screen font-sans selection:bg-[#c5a476]/30 relative overflow-x-hidden transition-colors duration-500 ${
      isDark ? 'bg-black text-zinc-100' : 'bg-[#f8fafc] text-slate-900 light'
    }`}>
      {/* The splash tracks real loading and plays its own exit, then removes itself. */}
      {!appLoaded && <SplashScreen isDark={isDark} onFinish={() => setAppLoaded(true)} />}

      {/* The splash screen's dot grid stays behind the hero after it opens */}
      <PageGrid />

      {/* Brass particle sculpture that changes shape with each section */}
      <BrassSculpture />

      {/* React Bits: Optimized Hardware-Accelerated Fluid Splash Cursor */}
      <SplashCursor
        SIM_RESOLUTION={64}
        DYE_RESOLUTION={512}
        PRESSURE_ITERATIONS={10}
        DENSITY_DISSIPATION={3.5}
        VELOCITY_DISSIPATION={2}
      />

      {/* Global Navbar with BB-8 Theme Switcher */}
      <Navbar
        onOpenCommandPalette={() => setCommandPaletteOpen(true)}
        isDark={switchDark}
        onToggleTheme={changeTheme}
      />

      {/* Main Page Layout Container */}
      <main className="max-w-7xl mx-auto px-4 md:px-6 relative z-10 space-y-10 md:space-y-14">
        <Hero />
        <Experience />
        <Projects />
        <Skills />
        <Education />
        <Contact />
      </main>

      {/* Footer */}
      <Footer />

      {/* The splash dial lands here and becomes the scroll gauge */}
      <ScrollDial />

      {/* Global Command Palette Modal */}
      <CommandPalette
        isOpen={commandPaletteOpen}
        onClose={() => setCommandPaletteOpen(false)}
      />
    </div>
  );
}

export default App;
