import React, { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, AudioLines, Brain, Briefcase, Code2, Layers, Mic, Volume2 } from 'lucide-react';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { ResumeCard } from '@/components/ui/ResumeCard';
import { GlassButton } from '@/components/ui/GlassButton';
import { StepBar } from '@/components/ui/ProjectScene';
import { ToolMark } from '@/components/ui/ToolMark';
import { WorkFigure, type WorkFigureKind } from '@/components/ui/WorkFigure';
import { useFlow, useSeenAtRest } from '@/lib/useFlow';
import { useLit } from '@/lib/lit';
import { showProject } from '@/lib/projectLink';
import { tint, toolTone } from '@/lib/toolTone';
import { PROJECT_COVERS } from '@/data/projectCovers';
import { PROJECTS } from '@/data/projects';
import { TOOLS } from '@/data/skills';

/**
 * Professional experience ("Experience" in index.css).
 *
 * 1. What I work on: three areas beside one drawing. It is made of the same
 *    three plates each time, which move over to the next area's arrangement:
 *    three products, three layers, three stages of a voice. Each area has a
 *    colour of its own: the stage takes it on, and runs out into the area it
 *    shows, like a folder and its tab. The areas take turns for as long as the
 *    sheet is on screen; pointing at one makes it the current one, and the
 *    turns go on from there.
 * 2. The months at the company as a path: up from the first day, then level until
 *    today, over a strip of colour for each month. A light runs along it and
 *    sets off the months it passes. The pointer reads out each month.
 * 3. The job: its facts on a cover, where three ribbons in the colours of the
 *    three products flow, then what I did, each with a small drawing and the
 *    projects it went into, and the tools it was done with.
 *
 * After 21st "Impact Experience" (uilayout.contact) for the facts as labels and
 * values, "Gantt Chart" (klyv-ui) for the months and the mark on today, and
 * "Ribbon Flow" (ham7a311) for the ribbons.
 */

interface LogEntry {
  topic: string;
  text: string;
  figure: WorkFigureKind;
  /** Ids of the projects this work went into. */
  projects?: string[];
}
/** In the colour of the first of them. */
const toneOf = ({ projects }: LogEntry) => projects && tint(PROJECT_COVERS[projects[0]].tone);

const JOB = {
  role: 'Software Development Engineer',
  type: 'SDE Role',
  company: 'aNquest Media',
  location: 'Ghaziabad, India',
  /** Its first month (1-12), and the year. */
  from: { month: 2, year: 2026 },
  description: 'Build production EMR (healthcare), HRMS and CRM (real estate) products at aNquest Media with React.js, TypeScript, Node.js, Supabase and MongoDB.',
  /** The tools, by their names in data/skills.ts. */
  skills: ['React.js', 'TypeScript', 'Node.js', 'Express.js', 'Supabase (PostgreSQL)', 'MongoDB & Mongoose', 'OpenAI API', 'Sarvam AI (STT / TTS)', 'LiveKit', 'Vobiz Voice API', 'Meta WhatsApp Business API', 'REST APIs'],
};

const LOG: LogEntry[] = [
  {
    topic: 'EMR',
    figure: 'records',
    text: 'Built the modules of the EMR (healthcare): appointments, prescriptions that suggest medicines from the stock, inventory, billing, WhatsApp messages and the super admin. With React.js, TypeScript, Node.js and Supabase (PostgreSQL).',
    projects: ['emr-healthcare'],
  },
  {
    topic: 'HRMS',
    figure: 'days',
    text: 'Built the complete HRMS (Human Resource Management System) on my own: biometric attendance by shift, leave, recruitment with interview rounds, onboarding and appraisals. With React.js, Node.js, Express.js and MongoDB.',
    projects: ['hrms'],
  },
  {
    topic: 'Live AI calling',
    figure: 'voice',
    text: 'Added live AI calling to the CRM. Integrated and compared OpenAI, Claude, Sarvam AI, LiveKit and Plivo, wrote the prompts, tuned temperature and response delay to reduce hallucinations, and built the tools and permissions with which the agent calls new leads, saves notes, updates the status and follows up.',
    projects: ['ai-voice-calling'],
  },
  {
    topic: 'WhatsApp & calling',
    figure: 'call',
    text: 'Delivered WhatsApp automation for the EMR, from Meta\'s template approval to the OTPs and the automatic messages on appointments, prescriptions and leave, plus lead follow-ups in the CRM. Also integrated Vobiz into the CRM: calls straight from the browser, and number-masked bridge calls.',
    projects: ['whatsapp-automation', 'in-app-calling-bridge'],
  },
  {
    topic: 'CRM, APIs & UI',
    figure: 'parts',
    text: 'Worked on the interface of the CRM (real estate), and built its REST APIs, its Supabase schema, the saving and assigning of leads, and the permissions that decide which features each user gets.',
    projects: ['crm-real-estate'],
  },
  { topic: 'Team', figure: 'team', text: 'Work in an agile team with sprints and code reviews.' },
];

// ---- 1. What I work on ----
// Three plates seen from above at an angle ("Plates" in index.css). Each has a
// face for every area; the arrangement comes from the stage's data-step.

// What each product handles turns beside its plate. The first of a reel comes
// round again at its end, so the loop has no seam.
const PRODUCTS: [string, string[], string][] = [
  ['EMR', ['Patients', 'Prescriptions', 'Billing'], 'emr-healthcare'],
  ['HRMS', ['Attendance', 'Leave', 'Hiring'], 'hrms'],
  ['CRM', ['Leads', 'Calls', 'WhatsApp'], 'crm-real-estate'],
];
const LAYERS: [string, string][] = [['React.js', 'client'], ['Node.js', 'server'], ['Supabase', 'data']];
const VOICE = [
  { does: 'hears', by: 'Sarvam AI', Icon: Mic },
  { does: 'thinks', by: 'OpenAI', Icon: Brain },
  { does: 'speaks', by: 'Sarvam AI', Icon: Volume2 },
];
const WAVE = [0.18, 0.3, 0.52, 0.36, 0.74, 0.5, 0.92, 0.62, 0.4, 0.8, 1, 0.58, 0.86, 0.44, 0.7, 0.96, 0.54, 0.34, 0.66, 0.46, 0.78, 0.38, 0.24, 0.42, 0.2];
const nth = (i: number) => ({ '--i': i }) as React.CSSProperties;
/** A plate and its label, in the colour of its product. It keeps that wherever it moves. */
const plate = (i: number) => ({ ...nth(i), ...tint(PROJECT_COVERS[PRODUCTS[i][2]].tone) }) as React.CSSProperties;
const times = (n: number) => Array.from({ length: n }, (_, i) => i);

// The products: a pulse, a month of attendance, leads in a list.
const PRODUCT_ART = [
  <svg key="emr" className="xp-pulse" viewBox="0 0 160 40"><path pathLength={1} d="M0 24H46L54 12 64 36 74 4 84 30 90 24H160" /></svg>,
  <span key="hrms" className="xp-days">{times(18).map((i) => <i key={i} data-in={i % 5 !== 3 || undefined} />)}</span>,
  <span key="crm" className="xp-rows">{[0.62, 0.8, 0.48].map((w) => <i key={w} style={{ '--w': w } as React.CSSProperties} />)}</span>,
];
// The layers: a page, a program, a table.
const LAYER_ART = [
  <span key="page" className="xp-page"><i /><i /><i /><i /></span>,
  <span key="code" className="xp-code">{[0.5, 0.72, 0.4, 0.6, 0.3].map((w, i) => <i key={i} style={{ '--w': w, '--in': i % 4 ? 1 : 0 } as React.CSSProperties} />)}</span>,
  <span key="table" className="xp-table">{times(12).map((i) => <i key={i} />)}</span>,
];

const Plates: React.FC<{ step: number }> = ({ step }) => {
  const on = (at: number) => step === at || undefined;
  return (
    <div className="xp" data-step={step} aria-hidden="true">
      <div className="xp__guides"><i /><i /><i /></div>
      {times(3).map((i) => {
        const Icon = VOICE[i].Icon;
        return (
          <div key={i} className="xp__plate kb-tone" style={plate(i)}>
            <div className="xp__sheet">
              <div className="xp__face" data-on={on(0)}><b>{PRODUCTS[i][0]}</b>{PRODUCT_ART[i]}</div>
              <div className="xp__face" data-on={on(1)}>{LAYER_ART[i]}<em /></div>
              <div className="xp__face xp__face--mid" data-on={on(2)}><Icon strokeWidth={1.25} /></div>
            </div>
          </div>
        );
      })}
      <i className="xp__bead" />

      <div className="xp__notes" data-on={on(0)}>
        {PRODUCTS.map(([name, parts], i) => (
          <span key={name} className="xp__note kb-tone" style={plate(i)}>
            <span className="xp-reel">{[...parts, parts[0]].map((part, k) => <span key={k}>{part}</span>)}</span>
          </span>
        ))}
      </div>
      <div className="xp__notes" data-on={on(1)}>
        {LAYERS.map(([name, layer], i) => <span key={name} className="xp__note kb-tone" style={plate(i)}><b>{name}</b>{layer}</span>)}
      </div>
      <div className="xp__notes" data-on={on(2)}>
        <div className="xp-wave">{WAVE.map((h, i) => <i key={i} style={{ '--h': h, '--i': i } as React.CSSProperties} />)}</div>
        {VOICE.map(({ does, by }, i) => <span key={does} className="xp__note" style={nth(i)}><b>{does}</b>{by}</span>)}
      </div>
    </div>
  );
};

const FOCUS = [
  {
    kicker: 'Work products',
    Icon: Layers,
    title: 'EMR, HRMS & CRM Systems',
    body: 'The modules of the EMR, the complete HRMS, and the APIs, schema and AI calling of the CRM.',
    tags: ['EMR', 'HRMS', 'CRM', 'REST APIs'],
  },
  {
    kicker: 'Full stack',
    Icon: Code2,
    title: 'Full-Stack React & Node',
    body: 'Full-stack features with React.js, TypeScript and Node.js, on Supabase (PostgreSQL) and MongoDB.',
    tags: ['React.js', 'TypeScript', 'Node.js', 'Supabase'],
  },
  {
    kicker: 'AI & voice',
    Icon: AudioLines,
    title: 'AI Voice & Communication',
    body: 'An AI agent that calls new leads, writes their description and follows up, plus Vobiz calling and WhatsApp automation.',
    tags: ['OpenAI', 'Sarvam AI', 'LiveKit', 'WhatsApp API'],
  },
];

const twoDigits = (n: number) => String(n).padStart(2, '0');

/** The three areas' grounds, one on top of the other: the current one shows. */
const Grounds: React.FC = () => <>{times(3).map((i) => <i key={i} className="xf__ground" data-tone={i} />)}</>;

const FocusSheet: React.FC = () => {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useSeenAtRest(ref, 0.12);
  const { step, setStep, next } = useFlow(FOCUS.length, seen, 0);
  const shown = Math.max(step, 0);
  return (
    <div ref={ref} className="x-sheet xf" data-stop data-arrives data-step={shown} data-playing={seen || undefined}>
      <div className="xf__stage">
        <Grounds />
        <Plates step={shown} />
      </div>
      <div className="xf__areas">
        <span className="xf__tab" style={{ '--at': shown } as React.CSSProperties} aria-hidden="true"><Grounds /></span>
        <ol className="xf__list">
          {FOCUS.map(({ kicker, Icon, title, body, tags }, i) => (
            <li key={title} className="xf__item" data-tone={i} data-on={shown === i || undefined} onMouseEnter={() => setStep(i)}>
              <span className="spot-numeral" aria-hidden="true">{twoDigits(i + 1)}</span>
              <p className="xf__kicker"><span className="xf__icon" aria-hidden="true"><Icon /></span>{kicker}</p>
              <h3>
                {/* The button covers the whole item. */}
                <button type="button" aria-pressed={shown === i} onClick={() => setStep(i)}>{title}</button>
              </h3>
              <p className="xf__body">{body}</p>
              <ul className="xf__tags">{tags.map((tag) => <li key={tag}>{tag}</li>)}</ul>
              <StepBar state={step === i ? 'now' : undefined} onEnd={next} />
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
};

// ---- 2. The months ----

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** Months are numbered from the year 0 on. */
const FIRST = JOB.from.year * 12 + JOB.from.month - 1;
const nameOf = (month: number) => `${MONTHS[month % 12]} ${Math.floor(month / 12)}`;
/** Months in the job, the first and the present one included, as a CV counts them. */
const monthsSoFar = () => Math.max(1, new Date().getFullYear() * 12 + new Date().getMonth() - FIRST + 1);
const inWords = (months: number) => {
  const years = Math.floor(months / 12);
  const rest = months % 12;
  return [years && `${years} yr`, rest && `${rest} mo`].filter(Boolean).join(' ');
};

/** The months counted up to today, one under the other: the scroll rolls them past ("The months" in index.css). */
const Roll: React.FC<{ to: number }> = ({ to }) => (
  <p className="xt__big">
    <span className="sr-only">{to}</span>
    <span className="xt__roll" aria-hidden="true"><span>{times(to).map((i) => <span key={i}>{i + 1}</span>)}</span></span>
  </p>
);

// The scroll draws the path from the left while the months roll past. Then a
// light goes up it and along, each month flashes as it comes by, and "Now"
// beats when it gets there.
/** Where it begins and where it is level, in hundredths of the plot's height, and how many months it climbs. */
const LOW = 74;
const HIGH = 34;
const CLIMB = 2.4;
/** How much of its height it has gained after a part of the climb, both 0 to 1: the curve of `line` below. */
const rise = (part: number) => {
  if (part >= 1) return 1;
  let [from, to] = [0, 1];
  for (let i = 0; i < 20; i++) {
    const t = (from + to) / 2;
    if (1.5 * t * (1 - t) + t ** 3 < part) from = t;
    else to = t;
  }
  return from * from * (3 - 2 * from);
};
/** The colours of the three products, and what lies between them at a point of the way, 0 to 1. */
const TONES = PRODUCTS.map(([, , id]) => PROJECT_COVERS[id].tone);
const toneAt = (part: number) => {
  const [first, second] = part < 0.5 ? [TONES[0], TONES[1]] : [TONES[1], TONES[2]];
  const share = Math.round((part < 0.5 ? part : part - 0.5) * 200);
  return tint([0, 1].map((k) => `color-mix(in oklab, ${second[k]} ${share}%, ${first[k]})`));
};
/** The light is up the climb after this share of its round, and at "Now" after that one ("xt-along" in index.css). */
const UP_BY = 0.26;
const THERE_BY = 0.8;
const TenureRuler: React.FC = () => {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useSeenAtRest(ref, 0.5);
  const [pointed, setPointed] = useState<number | null>(null);
  const months = monthsSoFar();
  // Every month is named while there is room; later, only every third.
  const every = months > 15 ? 3 : 1;
  const climb = Math.min(CLIMB, months * 0.5) * 100;
  const line = `M0 ${LOW}C${climb * 0.5} ${LOW} ${climb * 0.5} ${HIGH} ${climb} ${HIGH}H${months * 100}`;
  const level = climb / 100 / months;
  /** How far down the path is at a point of its length, 0 to 1. */
  const down = (at: number) => LOW - (LOW - HIGH) * rise(at / level);
  const under = [...times(13).map((i) => (i / 12) * level), 1].map((at) => `${(at * 100).toFixed(2)}% ${down(at).toFixed(2)}%`);

  /** A month in its colour, and when in its round the light comes up to it. */
  const strip = (i: number) => {
    const at = (i + 0.5) / months;
    const when = at < level ? (at / level) * UP_BY : UP_BY + ((at - level) / (1 - level)) * (THERE_BY - UP_BY);
    return { ...toneAt(months > 1 ? i / (months - 1) : 0), '--when': Math.max(0, when - 0.035).toFixed(3) } as React.CSSProperties;
  };

  return (
    <div
      ref={ref}
      className="x-sheet xt"
      data-stop
      data-arrives
      data-playing={seen || undefined}
      style={{ '--months': months, '--low': `${LOW}%`, '--high': `${HIGH}%`, '--level': level } as React.CSSProperties}
    >
      <div className="xt__count">
        <Roll to={months} />
        <p>
          <b>{months === 1 ? 'month' : 'months'}</b> at {JOB.company},
          <br />
          since {nameOf(FIRST)}
        </p>
      </div>

      {/* What it says stands in words beside it and on the card below. */}
      <div
        className="xt__plot"
        aria-hidden="true"
        onPointerMove={(e) => {
          if (e.pointerType === 'touch') return;
          const box = e.currentTarget.getBoundingClientRect();
          setPointed(Math.min(months - 1, Math.max(0, Math.floor(((e.clientX - box.left) / box.width) * months))));
        }}
        onPointerLeave={() => setPointed(null)}
      >
        <div className="xt__wipe">
          <div>
            <div className="xt__art">
              <div className="xt__strips" style={{ clipPath: `polygon(${under.join(', ')}, 100% 100%, 0% 100%)` }}>
                {times(months).map((i) => <i key={i} className="kb-tone" data-on={pointed === i || undefined} style={strip(i)} />)}
              </div>
              <svg viewBox={`0 0 ${months * 100} 100`} preserveAspectRatio="none">
                <defs>
                  <linearGradient id="xt-line" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={months * 100} y2="0">
                    {TONES.map((tone, i) => <stop key={i} offset={i / 2} className="kb-tone" stopColor="var(--tone)" style={tint(tone)} />)}
                  </linearGradient>
                </defs>
                <path className="xt__line" stroke="url(#xt-line)" d={line} />
              </svg>
              {times(months).map((i) => <i key={i} className="xt__mark kb-tone" data-on={pointed === i || undefined} style={{ ...strip(i), left: `${((i + 0.5) / months) * 100}%`, top: `${down((i + 0.5) / months)}%` }} />)}
              <p className="xt__joined"><i />Joined</p>
              <p className="xt__role">
                <span>Current role</span>
                <b><span className="xt__long">{JOB.role}</span><span className="xt__short">SDE</span></b>
                <small>{inWords(months)}</small>
              </p>
              <span className="xt__light"><span><i /></span></span>
              <span className="xt__now"><i /><b>Now</b></span>
            </div>
          </div>
        </div>
        {pointed !== null && (
          <span className="xt__cursor kb-tone" style={{ ...strip(pointed), left: `${((pointed + 0.5) / months) * 100}%` }} data-edge={pointed < 2 ? 'left' : pointed > months - 3 ? 'right' : undefined}>
            <span><b>{nameOf(FIRST + pointed)}</b>Month {pointed + 1}</span>
          </span>
        )}
      </div>
      <ol className="xt__months" aria-hidden="true">
        {times(months).map((i) => (
          <li key={i} data-on={pointed === i || undefined} data-now={i === months - 1 || undefined}>{i % every === 0 && <span>{MONTHS[(FIRST + i) % 12]}</span>}</li>
        ))}
      </ol>
    </div>
  );
};

// ---- 3. The job ----

/**
 * A ribbon, twice as long as the cover and the second half like the first, so
 * that it drifts by one half without a seam. Its two edges swing apart and
 * together, which is what makes it turn.
 */
const ribbon = (middle: number, swing: number, wide: number, turn: number) => {
  const edge = (side: number) => times(97).map((i) => {
    const at = (i / 48) * Math.PI * 2 + turn;
    return `${i * 25} ${(middle + Math.sin(at) * swing + side * wide * (0.62 + 0.38 * Math.sin(at + 1.9)) + Math.sin(at * 2 + turn) * swing * 0.22).toFixed(1)}`;
  });
  return `M${edge(-1).join('L')}L${edge(1).reverse().join('L')}Z`;
};
const RIBBONS = [ribbon(150, 78, 56, 0.4), ribbon(205, 88, 48, 2.5), ribbon(250, 70, 40, 4.4)];

const JobSheet: React.FC = () => {
  const cover = useRef<HTMLDivElement>(null);
  const flows = useSeenAtRest(cover, 0.15);
  const did = useRef<HTMLOListElement>(null);
  const seen = useSeenAtRest(did, 0.2);
  // The first time it is seen each drawing plays once, one after another.
  const [show, setShow] = useState<'soon' | 'now' | 'over'>('soon');
  useEffect(() => { if (seen) setShow((was) => (was === 'soon' ? 'now' : was)); }, [seen]);
  useEffect(() => {
    if (show !== 'now') return;
    const over = window.setTimeout(() => setShow('over'), 1900);
    return () => window.clearTimeout(over);
  }, [show]);
  const lit = useLit();
  const months = monthsSoFar();
  const facts = [
    ['Period', `${nameOf(FIRST)} – Present`],
    ['Length', months < 12 ? `${months} ${months === 1 ? 'month' : 'months'}` : inWords(months)],
    ['Type', JOB.type],
    ['Location', JOB.location],
  ];
  return (
    <article className="x-sheet xr" data-stop {...lit}>
      <div ref={cover} className="xr__cover" data-playing={flows || undefined}>
        <div className="xr__ribbons" aria-hidden="true">
          {RIBBONS.map((d, i) => <svg key={i} className="kb-tone" style={{ ...tint(TONES[i]), ...nth(i) }} viewBox="0 0 2400 400" preserveAspectRatio="none"><path d={d} /></svg>)}
        </div>
        <span className="spot-numeral" aria-hidden="true">01</span>
        <p className="xr__state"><span className="pc-live" aria-hidden="true" />Current role</p>
        <h4>{JOB.role}</h4>
        <p className="xr__company">{JOB.company}</p>
        <p className="xr__about">{JOB.description}</p>
        <dl className="xr__facts">
          {facts.map(([label, value], i) => <div key={label} className="kb-tone" style={{ ...toneAt(i / (facts.length - 1)), ...nth(i) }}><dt>{label}</dt><dd>{value}</dd></div>)}
        </dl>
      </div>

      <div className="xr__work">
        <ol ref={did}>
          {LOG.map((entry, i) => (
            <li key={entry.topic} className={entry.projects && 'kb-tone'} style={{ ...toneOf(entry), ...nth(i) }} data-show={show === 'now' || undefined} {...lit}>
              <WorkFigure kind={entry.figure} />
              <span className="xr__n" aria-hidden="true">{twoDigits(i + 1)}</span>
              <h5>{entry.topic}</h5>
              <p>{entry.text}</p>
              {entry.projects && (
                <span className="xr__links">
                  {PROJECTS.filter((project) => entry.projects?.includes(project.id)).map((project) => (
                    <GlassButton
                      key={project.id}
                      size="xs"
                      atEnd
                      icon={<ArrowUpRight />}
                      does="out"
                      onClick={() => showProject(project.id)}
                      aria-label={`Go to project ${project.indexNum}, ${project.title}`}
                    >
                      <b>{project.indexNum}</b>{project.title}
                    </GlassButton>
                  ))}
                </span>
              )}
            </li>
          ))}
        </ol>
      </div>

      <div className="xr__stack">
        <p>Stack</p>
        <ul>
          {TOOLS.filter((tool) => JOB.skills.includes(tool.name)).map((tool) => (
            <li key={tool.name} className="kb-tone" style={toolTone(tool) as React.CSSProperties}><ToolMark name={tool.name} />{tool.short ?? tool.name}</li>
          ))}
        </ul>
      </div>
    </article>
  );
};

export const Experience: React.FC = () => (
  <section id="experience" className="py-12 md:py-16 border-t border-fam-line">
    <div className="space-y-10 md:space-y-12">
      {/* Section header, with the CV to take along */}
      <SectionHeader
        index="01"
        label="Work history"
        icon={<Briefcase />}
        lead="Professional"
        accent="Experience"
        aside={
          <div className="flex justify-center lg:justify-end lg:-mt-6 lg:w-[21rem] shrink-0">
            <ResumeCard />
          </div>
        }
        ask="What does Ayush do at aNquest Media?"
      >
        Software Development Engineer at <strong className="text-fam-text font-semibold">aNquest Media</strong> building production EMR, HRMS, and CRM products alongside communication API integrations.
      </SectionHeader>

      <FocusSheet />

      {/* The job */}
      <div className="space-y-6">
        <div className="flex items-baseline justify-between gap-4">
          <h3 className="font-display text-3xl md:text-4xl tracking-[-0.02em] text-fam-text">
            Work <em className="italic text-fam-accent">experience</em>
          </h3>
          <span className="font-mono text-xs uppercase tracking-[0.16em] text-fam-muted">{JOB.company}</span>
        </div>
        <TenureRuler />
        <JobSheet />
      </div>
    </div>
  </section>
);
