import React, { useEffect, useRef, useState } from 'react';
import { animate, AnimatePresence, motion, useInView, useReducedMotion, type Variants } from 'framer-motion';
import { ArrowDown, ArrowRight, ArrowUpRight, Briefcase, Download, GraduationCap, type LucideIcon } from 'lucide-react';
import { AskBar } from '@/components/ui/AskBar';
import { CreepyButton } from '@/components/ui/CreepyButton';
import { GlassButton } from '@/components/ui/GlassButton';
import { MarkTile, type TileId } from '@/components/ui/MarkTile';
import { SocialLinksGroup } from '@/components/ui/SocialButton';
import { SpotlightCard } from '@/components/ui/SpotlightCard';
import { ToolMark } from '@/components/ui/ToolMark';
import { PROJECT_COVERS } from '@/data/projectCovers';
import { PROJECTS } from '@/data/projects';
import { TOOLS } from '@/data/skills';
import { MARK_COLORS } from '@/data/toolMarks';
import { appSignals } from '@/lib/appSignals';
import { EASE_OUT, calm } from '@/lib/motionVariants';
import { showProject } from '@/lib/projectLink';
import { goToSection } from '@/lib/sections';
import { tint } from '@/lib/toolTone';
import { useSeenAtRest } from '@/lib/useFlow';
import { isPageMoving } from '@/lib/viewport';

// About, the first screen: who he is on the left, his portrait in a
// viewfinder on the right (ui/PortraitFrame.tsx and ui/BrassSculpture.tsx,
// both fixed behind the page), and three facts below that slide over it.
// Phones show the portrait on top, with the name rising over its lower edge.
//
// The loading screen puts the text together (lib/opening.ts): whatever has
// data-part comes out of its lens and falls into place, and every tile of a
// tool or product flies to the one with its name in data-tile. So nothing here
// has an entrance of its own.

// Examples the question bar writes into itself.
const QUESTIONS = [
  'What does Ayush do at aNquest Media?',
  'Which AI projects has he built?',
  'Is he open to new roles?',
  'What is his tech stack?',
];

const ROLES = [
  'Full-Stack MERN & MEAN Developer',
  'EMR, HRMS & CRM Product Engineer',
  'React Native & Flutter Mobile Engineer',
  'Voice & WhatsApp API Integration Specialist',
];

const cards: Variants = {
  hidden: {},
  // Where they are on the first screen they wait until the loading screen has opened that far.
  show: (opening: boolean) => ({ transition: { staggerChildren: 0.1, delayChildren: opening ? 0.5 : 0.05 } }),
};
const rise: Variants = {
  hidden: { opacity: 0, transform: 'translateY(60px) scale(0.94)' },
  show: { opacity: 1, transform: 'translateY(0px) scale(1)', transition: { duration: 0.85, ease: EASE_OUT } },
};
const CALM_RISE = calm(rise);

/** Letters that stand up under the pointer. The heading they are in carries the words. */
const Letters: React.FC<{ text: string }> = ({ text }) => (
  <>
    {[...text].map((letter, i) => (
      <span key={i} className="hero-letter"><span>{letter}</span></span>
    ))}
  </>
);

/** What he does, one line after another: each rolls in word by word. */
const Roles: React.FC<{ on: boolean }> = ({ on }) => {
  const box = useRef<HTMLDivElement>(null);
  const seen = useSeenAtRest(box, 0.5);
  const reduce = useReducedMotion();
  const [at, setAt] = useState(0);
  const [last, setLast] = useState(-1);

  useEffect(() => {
    if (!on || !seen || reduce) return;
    const timer = window.setInterval(() => {
      if (document.hidden || isPageMoving()) return;
      setAt((now) => {
        setLast(now);
        return (now + 1) % ROLES.length;
      });
    }, 3400);
    return () => window.clearInterval(timer);
  }, [on, seen, reduce]);

  return (
    <div ref={box} data-part="late" className="hero-roles" data-first={last < 0 || undefined}>
      <p className="sr-only">{ROLES.join('. ')}.</p>
      {/* All lines share one place, so it is always as tall as the longest. */}
      {ROLES.map((role, i) => (
        <span key={role} className="hero-roles__line" data-on={i === at || undefined} data-gone={i === last || undefined} aria-hidden="true">
          {role.split(' ').map((word, w) => (
            <span key={w} className="hero-roles__word"><span style={{ '--w': w } as React.CSSProperties}>{word}</span></span>
          ))}
          <span className="hero-roles__caret" />
        </span>
      ))}
    </div>
  );
};

const nth = (i: number) => ({ '--i': i }) as React.CSSProperties;

interface PhraseProps {
  href: string;
  onGo: () => void;
  /** What follows it and must stay on its line. */
  end?: string;
  children: string;
}
/** A phrase of the text that leads to where there is more about it. */
const Phrase: React.FC<PhraseProps> = ({ href, onGo, end, children }) => (
  <span className="whitespace-nowrap">
    <a
      href={href}
      className="hero-mark"
      onClick={(e) => {
        e.preventDefault();
        onGo();
      }}
    >
      {children}
    </a>
    {end}
  </span>
);

const toSkills = () => goToSection('skills');

/** What there is to know about him, a line each: its name, a few words, and the marks of what they name. */
const LINES: { name: string; marks?: TileId[]; icon?: LucideIcon; what: React.ReactNode }[] = [
  {
    name: 'Products',
    marks: ['emr', 'hrms', 'crm'],
    what: (
      <>
        <Phrase href="#projects" onGo={() => showProject('emr-healthcare')} end=",">EMR</Phrase> <Phrase href="#projects" onGo={() => showProject('hrms')}>HRMS</Phrase> and{' '}
        <Phrase href="#projects" onGo={() => showProject('crm-real-estate')}>CRM</Phrase>, all three in production
      </>
    ),
  },
  { name: 'Web', marks: ['mongodb', 'express', 'react', 'angular', 'node'], what: <><Phrase href="#skills" onGo={toSkills}>MERN and MEAN</Phrase> stacks, TypeScript, Tailwind CSS</> },
  { name: 'Mobile', marks: ['native', 'flutter'], what: <>React Native with Expo, Flutter, Firebase</> },
  { name: 'Backend', marks: ['supabase', 'aws'], what: <>REST APIs, PostgreSQL, MySQL, MongoDB, AWS</> },
  { name: 'Voice & AI', marks: ['openai', 'whatsapp'], what: <><Phrase href="#projects" onGo={() => showProject('ai-voice-calling')}>AI voice agents</Phrase>, calling and WhatsApp APIs</> },
  { name: 'Education', icon: GraduationCap, what: <><Phrase href="#education" onGo={() => goToSection('education')} end=",">B.Tech in Computer Science</Phrase> IIMT College of Engineering, 2025</> },
  { name: 'Open to', icon: Briefcase, what: <><Phrase href="#contact" onGo={() => goToSection('contact')} end=",">SDE roles</Phrase> freelance projects and remote work</> },
];

/** Who he is in two sentences, and the rest as a short list. */
const About: React.FC = () => (
  <div data-dial-avoid className="hero-about">
    <p data-part>
      Full-stack developer in Greater Noida, building software for healthcare, HR and real estate at{' '}
      <Phrase href="#experience" onGo={() => goToSection('experience')}>aNquest Media</Phrase> since February 2026. Takes features the whole way, from database schema and REST APIs to the interface.
    </p>
    <dl className="hero-lines">
      {LINES.map(({ name, marks, icon: Icon, what }) => (
        <div key={name} data-part>
          <dt>{name}</dt>
          <dd>{what}</dd>
          <dd className="hero-lines__marks" aria-hidden="true">
            {marks?.map((id, i) => <span key={id} data-tile={id} style={nth(i)}><MarkTile id={id} /></span>)}
            {Icon && <span style={nth(0)}><span className="mk kb-tone" style={tint(['#bf2e1b', '#ee5b44'])}><Icon className="kb-mark" strokeWidth={2} /></span></span>}
          </dd>
        </div>
      ))}
    </dl>
  </div>
);

// ---- The three facts ----
// Each has a picture that never stands still while they are on screen, and all
// three play at once.

/** Counts from 0 to `count` over and over, a step every `ms`, while it may. It holds on during a scroll. */
const useBeats = (count: number, ms: number, running: boolean) => {
  const [at, setAt] = useState(0);
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      if (!document.hidden && !isPageMoving()) setAt((now) => (now + 1) % count);
    }, ms);
    return () => window.clearInterval(timer);
  }, [count, ms, running, at]);
  return [at, setAt] as const;
};

const times = (n: number) => Array.from({ length: n }, (_, i) => i);

const PULSE = 'M0 22H58L67 9L77 36L87 5L97 30L104 22H200';
// Three weeks of a team on a sheet: a few are on leave.
const ON_LEAVE = [5, 17, 24, 38];

const Sheet: React.FC<React.PropsWithChildren> = ({ children }) => <svg viewBox="0 0 200 44" fill="none">{children}</svg>;

const HIS_PRODUCTS = [
  {
    name: 'EMR',
    id: 'emr-healthcare',
    // A pulse that keeps redrawing itself: a window slides over the line, and the line back under it.
    picture: (
      <span className="hero-pulse">
        <Sheet><path className="hero-pulse__base" d={PULSE} /></Sheet>
        <span className="hero-pulse__window"><Sheet><path className="hero-pulse__line" d={PULSE} /></Sheet></span>
      </span>
    ),
  },
  {
    name: 'HRMS',
    id: 'hrms',
    // Attendance, one day after another.
    picture: <Sheet>{times(42).map((i) => (
      <rect key={i} className="hero-day" data-off={ON_LEAVE.includes(i) || undefined} style={nth(i % 14)} x={1 + (i % 14) * 14.3} y={2 + Math.floor(i / 14) * 15} width="10" height="10" rx="3" />
    ))}</Sheet>,
  },
  {
    name: 'CRM',
    id: 'crm-real-estate',
    // A lead on its way from the first stage to the deal.
    picture: (
      <Sheet>
        {times(4).map((i) => <path key={i} className="hero-stage" style={nth(i)} d={`M${2 + i * 49} 21h39l8 9-8 9H${2 + i * 49}l8-9z`} />)}
        <g className="hero-lead"><circle cx="25" cy="8" r="5.5" /><path d="m22.6 8.2 1.7 1.7 3.2-3.4" /></g>
      </Sheet>
    ),
  },
];

/** What he works on, a picture for each. */
const Now: React.FC<{ on: boolean }> = ({ on }) => {
  const [at] = useBeats(HIS_PRODUCTS.length, 2700, on);
  return (
    <div className="fact__live hero-now" aria-hidden="true">
      {HIS_PRODUCTS.map(({ name, picture }, i) => (
        <span key={name} className="hero-now__one" data-on={i === at || undefined}>
          {picture}
          <b>{name}</b>
        </span>
      ))}
    </div>
  );
};

const KEYS = [
  { letter: 'M', mark: 'MongoDB & Mongoose', name: 'MongoDB' },
  { letter: 'E', mark: 'Express.js', name: 'Express.js' },
  { letter: 'R', mark: 'React.js', name: 'React.js' },
  { letter: 'N', mark: 'Node.js', name: 'Node.js' },
];
const ANGULAR = { letter: 'A', mark: 'Angular', name: 'Angular' };

/** MERN on four keys, pressed one after another; then the third one changes, and it is MEAN. */
const Stack: React.FC<{ on: boolean }> = ({ on }) => {
  const [at] = useBeats(KEYS.length + 1, 1300, on);
  const [held, setHeld] = useState<number | null>(null);
  const mean = at === KEYS.length;
  const lit = held ?? (mean ? 2 : at);
  const keys = KEYS.map((key, i) => (i === 2 && mean ? ANGULAR : key));
  return (
    <div className="fact__live hero-stack" aria-hidden="true" onMouseLeave={() => setHeld(null)}>
      {keys.map(({ letter, mark }, i) => (
        <span key={i} className="hero-stack__key kb-tone" data-on={i === lit || undefined} style={tint(MARK_COLORS[mark]?.tone ?? [])} onMouseEnter={() => setHeld(i)}>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={letter}
              initial={{ transform: 'translateY(100%)' }}
              animate={{ transform: 'translateY(0%)' }}
              exit={{ transform: 'translateY(-100%)' }}
              transition={{ duration: 0.45, ease: EASE_OUT }}
            >
              <b>{letter}</b>
              <ToolMark name={mark} />
            </motion.span>
          </AnimatePresence>
        </span>
      ))}
      <span className="hero-stack__name">{keys[lit].name}</span>
    </div>
  );
};

const COUNT = PROJECTS.length;
const AT_ANQUEST = PROJECTS.filter((project) => project.company === 'aNquest Media').length;
/** How many places a cover is from the front one, the short way round. */
const away = (i: number, at: number) => ((i - at + COUNT * 1.5) % COUNT) - COUNT / 2;
/** Covers to be seen on either side of the front one. */
const FAN = 2;

/** Every project as a cover, held like a hand of cards: the next one comes to the front every two seconds. */
const Work: React.FC<{ on: boolean; shown: boolean }> = ({ on, shown }) => {
  const reduce = useReducedMotion();
  const [count, setCount] = useState(reduce ? COUNT : 0);
  const [held, setHeld] = useState(false);
  const [at, setAt] = useBeats(COUNT, 2100, on && !held);

  useEffect(() => {
    if (!shown || reduce) return;
    const counting = animate(0, COUNT, { duration: 1.1, delay: 0.35, ease: 'easeOut', onUpdate: (now) => setCount(Math.round(now)) });
    return () => counting.stop();
  }, [shown, reduce]);

  return (
    <>
      {/* A shortcut for the mouse: the projects themselves are a section below. */}
      <div className="fact__live hero-deck" aria-hidden="true" onMouseEnter={() => setHeld(true)} onMouseLeave={() => setHeld(false)}>
        {PROJECTS.map(({ id, indexNum }, i) => {
          const { name, icon: Icon, tone } = PROJECT_COVERS[id];
          const place = away(i, at);
          const far = Math.min(Math.abs(place), FAN + 1);
          return (
            <button
              key={id}
              type="button"
              tabIndex={-1}
              className="hero-cover"
              data-front={place === 0 || undefined}
              data-out={far > FAN || undefined}
              style={{ '--a': Math.sign(place) * far, '--far': far, '--tone': tone[0], zIndex: FAN + 1 - far } as React.CSSProperties}
              onClick={() => (place === 0 ? showProject(id) : setAt(i))}
            >
              <small>{indexNum}</small>
              <Icon strokeWidth={1.7} />
              <b>{name}</b>
            </button>
          );
        })}
        <span className="hero-deck__at"><b>{PROJECTS[at].indexNum}</b>/{COUNT}</span>
      </div>
      <p className="fact__what"><span className="sr-only">{COUNT} projects</span><span aria-hidden="true">{count} projects</span></p>
      <p className="fact__note">{AT_ANQUEST} at aNquest Media, {COUNT - AT_ANQUEST} of his own</p>
    </>
  );
};

const Fact: React.FC<{ index: string; label: string; children: React.ReactNode }> = ({ index, label, children }) => (
  <motion.div variants={useReducedMotion() ? CALM_RISE : rise} className="min-w-0">
    <SpotlightCard reveal={false} tilt={5} className="h-full">
      <div className="fact">
        <span className="spot-numeral" aria-hidden="true">{index}</span>
        <p className="fact__label">{label}</p>
        {children}
      </div>
    </SpotlightCard>
  </motion.div>
);
export const Hero: React.FC = () => {
  // Nothing plays behind the loading screen.
  const [revealed, setRevealed] = useState(() => appSignals.has('splash-reveal'));
  const opening = useRef(!revealed);
  useEffect(() => appSignals.on('splash-reveal', () => {
    setRevealed(true);
    window.setTimeout(() => { opening.current = false; }, 100);
  }), []);
  const reduce = useReducedMotion();
  const facts = useRef<HTMLDivElement>(null);
  const factsOn = useInView(facts, { once: true, amount: 0.12 }) && revealed;
  const plays = useInView(facts, { amount: 0.12 }) && revealed && !reduce;

  return (
    <section id="hero" className="hero" data-in={revealed || undefined}>
      <div className="hero__in">
        <div className="hero__text">
          <p data-part className="hero-kicker">
            <span className="text-fam-accent tabular-nums">00</span>
            <span className="hero-kicker__dot" aria-hidden="true" />
            <span><span>Software Development Engineer</span> <span>@ aNquest Media</span></span>
          </p>

          {/* The loading screen's two words move on to these two and hand over
              to them. */}
          <h1 className="hero-title" aria-label="Hi, I'm Ayush Raj">
            <span data-part className="hero-title__greet">Hi, I&rsquo;m</span>
            <span data-hero-name className="hero-title__name">
              <span><Letters text="Ayush" /></span> <em><Letters text="Raj" /></em>
            </span>
          </h1>

          <Roles on={revealed} />

          <About />

          {/* The quickest way to an answer: the AI assistant */}
          <div data-part className="hero-ask">
            <AskBar questions={QUESTIONS} />
          </div>

          <div data-dial-avoid className="hero-ways">
            <CreepyButton
              data-part
              href="#projects"
              onClick={(e: React.MouseEvent<HTMLAnchorElement>) => {
                e.preventDefault();
                goToSection('projects');
              }}
              className="text-sm font-semibold"
              coverClassName="px-7 py-3.5"
            >
              <span>See my projects</span>
              <ArrowRight className="w-4 h-4" />
            </CreepyButton>
            <CreepyButton data-part href="/Ayush_Raj_CV.pdf" download="Ayush_Raj_CV.pdf" variant="ghost" className="text-sm font-semibold" coverClassName="px-6 py-3.5">
              <Download className="w-4 h-4" />
              <span>Download CV</span>
            </CreepyButton>
            <SocialLinksGroup />
          </div>
        </div>

        <motion.div ref={facts} data-dial-avoid className="hero__facts" variants={cards} custom={opening.current} initial="hidden" animate={factsOn ? 'show' : 'hidden'} data-in={factsOn || undefined}>
          <Fact index="01" label="Now">
            <Now on={plays} />
            <p className="fact__what">SDE @ aNquest Media</p>
            <p className="fact__note">Since Feb 2026. His projects:</p>
            <div className="fact__go">
              {HIS_PRODUCTS.map(({ name, id }) => (
                <GlassButton key={id} size="xs" atEnd icon={<ArrowUpRight />} does="out" onClick={() => showProject(id)} aria-label={`See the ${name} project`}>{name}</GlassButton>
              ))}
              <GlassButton size="xs" onClick={() => goToSection('projects')} aria-label={`${COUNT - HIS_PRODUCTS.length} more projects, in the projects section`}>+{COUNT - HIS_PRODUCTS.length} more</GlassButton>
            </div>
          </Fact>

          <Fact index="02" label="Stack">
            <Stack on={plays} />
            <p className="fact__what">MERN &amp; MEAN</p>
            <p className="fact__note">TypeScript, MySQL, React Native, Flutter, voice and WhatsApp APIs, AWS</p>
            <div className="fact__go">
              <GlassButton size="xs" atEnd icon={<ArrowDown />} does="down" onClick={() => goToSection('skills')}>All {TOOLS.length} tools</GlassButton>
            </div>
          </Fact>

          <Fact index="03" label="Work">
            <Work on={plays} shown={factsOn} />
            <div className="fact__go">
              <GlassButton size="xs" atEnd icon={<ArrowDown />} does="down" onClick={() => goToSection('projects')}>See them all</GlassButton>
            </div>
          </Fact>
        </motion.div>
      </div>
    </section>
  );
};
