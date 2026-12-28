import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useAnimate, useInView, useReducedMotion, type Variants } from 'framer-motion';
import {
  Mail,
  Send,
  Check,
  CheckCheck,
  Copy,
  Phone,
  Github,
  Linkedin,
  FileText,
  ArrowUpRight,
  RotateCcw,
  ExternalLink,
  MessageSquareReply,
  MapPin,
  type LucideIcon,
} from 'lucide-react';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { SpotlightCard } from '@/components/ui/SpotlightCard';
import { AskBar } from '@/components/ui/AskBar';
import { LocalTime, ClockGlyph } from '@/components/ui/LocalTime';
import { GlassButton } from '@/components/ui/GlassButton';
import { LockButton } from '@/components/ui/LockButton';
import { GlassIcon } from '@/components/ui/GlassIcon';
import { SendButton } from '@/components/ui/SendButton';
import { EASE_OUT, calm } from '@/lib/motionVariants';
import { sendContactEmail } from '@/lib/sendEmail';
import { ARMark, BrandTile } from '@/components/ui/BrandMark';
import { ASSISTANT } from '@/data/site';
import { whenAtRest } from '@/lib/viewport';
import { useLit } from '@/lib/lit';

// Contact, set as a messenger: a profile card (animated cover, avatar with a
// turning ring and online dot, quick facts, channels) beside a chat. The chat
// asks one thing at a time (name, email, topic, message) with a typing
// indicator before each question, shows a review bubble, then "sends".
// Validation is the same as the old form; problems come back as replies.
// Motion is framer-motion throughout. After 21st "Animated Form" (Forge UI)
// for per-step feedback and "Border Beam Panel" for the travelling border.

const EMAIL = 'rajayush226@gmail.com';
const PHONE = '+91 91358 31645';
const MESSAGE_MAX = 1000;
const MESSAGE_MIN = 10;
const TOPICS = ['Job opportunity', 'Freelance project', 'Collaboration', 'Just saying hi'];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const ASK_FIRST = ['Is he open to new roles?', 'Which AI projects has he built?', 'What is his tech stack?', 'How soon can he reply?'];

interface Channel {
  label: string;
  value: string;
  href: string;
  icon: LucideIcon;
  external?: boolean;
  download?: string;
  copy?: string;
}

// On the narrowest phones the tile values may wrap (see .ct-tile__value in index.css);
// this lets an email break cleanly after the "@" instead of mid-word.
const softBreak = (s: string) => {
  const at = s.indexOf('@');
  return at < 0 ? s : <>{s.slice(0, at + 1)}<wbr />{s.slice(at + 1)}</>;
};

const CHANNELS: Channel[] = [
  { label: 'Email', value: EMAIL, href: `mailto:${EMAIL}`, icon: Mail, copy: EMAIL },
  { label: 'Phone · WhatsApp', value: PHONE, href: `tel:${PHONE.replace(/\s+/g, '')}`, icon: Phone, copy: PHONE },
  { label: 'GitHub', value: 'ThakurAyushRaj', href: 'https://github.com/ThakurAyushRaj', icon: Github, external: true },
  { label: 'LinkedIn', value: 'ayush-raj-8348a9260', href: 'https://www.linkedin.com/in/ayush-raj-8348a9260', icon: Linkedin, external: true },
  { label: 'Resume', value: 'Download PDF', href: '/Ayush_Raj_CV.pdf', icon: FileText, download: 'Ayush_Raj_CV.pdf' },
];

// ── Variants ──────────────────────────────────────────────────────────
// Entrances move with transform strings, so they run on the GPU:
// they play while the page is still scrolling, and as separate x / y values
// they restyled a dozen elements in every frame of it. Reduced motion gets the
// calm() ones.
const cardStagger: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.09, delayChildren: 0.1 } } };
const rise: Variants = {
  hidden: { opacity: 0, transform: 'translateY(18px)' },
  show: { opacity: 1, transform: 'translateY(0px)', transition: { duration: 0.6, ease: EASE_OUT } },
};
// The three quick facts rise one after another, inside the card's own stagger.
const factStagger: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.08 } } };
const fact: Variants = {
  hidden: { opacity: 0, transform: 'translateY(12px)' },
  show: { opacity: 1, transform: 'translateY(0px)', transition: { duration: 0.55, ease: EASE_OUT } },
};
const replyStagger: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.06 } } };
const reply: Variants = {
  hidden: { opacity: 0, y: 10, scale: 0.9 },
  show: { opacity: 1, y: 0, scale: 1, transition: { type: 'spring', stiffness: 420, damping: 26 } },
};

// ── Profile pieces ────────────────────────────────────────────────────
const CopiedBubble: React.FC<{ show: boolean }> = ({ show }) => (
  <AnimatePresence>
    {show && (
      <motion.span
        className="ct-bubble"
        initial={{ opacity: 0, y: 6, scale: 0.8 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -4, scale: 0.9 }}
        transition={{ type: 'spring', stiffness: 420, damping: 26 }}
        aria-hidden="true"
      >
        Copied
      </motion.span>
    )}
  </AnimatePresence>
);

// Slow drifting colour fields behind a dot grid; runs only while on screen.
// Transform strings, so the browser moves them on the GPU: as separate x / y /
// scale values they were redrawn, gradients and all, in every frame of a scroll.
const DRIFT_A = [
  'translate(0px, 0px) scale(1)',
  'translate(60px, -14px) scale(1.2)',
  'translate(-20px, 12px) scale(0.9)',
  'translate(0px, 0px) scale(1)',
];
const DRIFT_B = [
  'translate(0px, 0px) scale(1)',
  'translate(-50px, 16px) scale(0.9)',
  'translate(20px, -10px) scale(1.15)',
  'translate(0px, 0px) scale(1)',
];
const ProfileCover: React.FC = () => {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref);
  const reduce = useReducedMotion();
  const run = inView && !reduce;
  // One ease per leg of the drift.
  const ease = ['easeInOut' as const, 'easeInOut' as const, 'easeInOut' as const];
  const loop = (duration: number) => (run ? { duration, repeat: Infinity, ease } : { duration: 0 });
  return (
    <div ref={ref} className="ct-cover" aria-hidden="true">
      <motion.span
        className="ct-cover__blob ct-cover__blob--a"
        animate={run ? { transform: DRIFT_A } : {}}
        transition={loop(11)}
      />
      <motion.span
        className="ct-cover__blob ct-cover__blob--b"
        animate={run ? { transform: DRIFT_B } : {}}
        transition={loop(13)}
      />
      <span className="ct-cover__grid" />
      {/* Little chat bubbles float up through the cover */}
      {[0, 1, 2].map((k) => (
        <motion.span
          key={k}
          className="ct-cover__msg"
          style={{ left: `${58 + k * 13}%` }}
          animate={run ? { transform: ['translateY(40px)', 'translateY(-70px)'], opacity: [0, 1, 1, 0] } : { opacity: 0 }}
          transition={
            run
              ? {
                  duration: 4.2,
                  repeat: Infinity,
                  delay: k * 1.4,
                  ease: 'easeOut',
                  opacity: { duration: 4.2, repeat: Infinity, delay: k * 1.4, ease: 'easeOut', times: [0, 0.2, 0.75, 1] },
                }
              : { duration: 0 }
          }
        >
          <span />
          <span />
          <span />
        </motion.span>
      ))}
    </div>
  );
};

const Avatar: React.FC<{ size?: 'lg' | 'sm' }> = ({ size = 'lg' }) => (
  <span className={`ct-avatar ct-avatar--${size}`}>
    <BrandTile />
    <span className="ct-avatar__status" aria-hidden="true">
      <span className="motion-safe:animate-ping absolute inset-0 rounded-full bg-fam-success opacity-60" />
    </span>
  </span>
);

// ── Chat ──────────────────────────────────────────────────────────────
type Step = 'intro' | 'name' | 'email' | 'subject' | 'message' | 'review' | 'sending' | 'done' | 'failed';
type Kind = 'error' | 'review' | 'done' | 'bad';
interface Msg {
  id: number;
  from: 'bot' | 'me';
  text: string;
  kind?: Kind;
  react?: string; // Ayush's reaction badge on a reply
  time: string;
}

const clock = () =>
  new Intl.DateTimeFormat('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());
const firstName = (n: string) => n.trim().split(/\s+/)[0];

const PLACEHOLDER: Record<Step, string> = {
  intro: 'Say hello…',
  name: 'Type your name…',
  email: 'you@company.com',
  subject: 'Pick a topic or type one…',
  message: 'Write your message…',
  review: 'Choose an option above',
  sending: 'Sending…',
  done: 'Message sent',
  failed: 'Choose an option above',
};
const INPUT_LABEL: Record<Step, string> = {
  intro: 'Reply',
  name: 'Your full name',
  email: 'Your email address',
  subject: 'Subject',
  message: 'Your message',
  review: 'Reply',
  sending: 'Reply',
  done: 'Reply',
  failed: 'Reply',
};

// Transform strings (not y) run as browser animations on the GPU. Reduced
// motion keeps the dots in place and only fades them, as before.
const TypingDots: React.FC = () => {
  const reduce = useReducedMotion();
  return (
    <span className="ct-typing" aria-label="Ayush is typing">
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          animate={
            reduce
              ? { opacity: [0.4, 1, 0.4] }
              : { transform: ['translateY(0px)', 'translateY(-4px)', 'translateY(0px)'], opacity: [0.4, 1, 0.4] }
          }
          transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15, ease: 'easeInOut' }}
        />
      ))}
    </span>
  );
};

// A ring of sparks thrown off the "Message sent" check.
const SentBurst: React.FC = () => (
  <span className="ct-burst" aria-hidden="true">
    {Array.from({ length: 10 }, (_, i) => {
      const a = (i / 10) * Math.PI * 2;
      const r = 22 + (i % 3) * 6;
      return (
        <motion.span
          key={i}
          initial={{ x: 0, y: 0, scale: 1, opacity: 1 }}
          animate={{ x: Math.cos(a) * r, y: Math.sin(a) * r, scale: 0, opacity: 0 }}
          transition={{ duration: 0.75, delay: 0.25, ease: EASE_OUT }}
        />
      );
    })}
  </span>
);

const STEP_LABELS = ['Name', 'Email', 'Topic', 'Message'];

const CALM = { rise: calm(rise), fact: calm(fact) };

// The postmark: a dial with the place and the time, and waves that run off to
// its side, away from the stamp. Measured from the middle of the dial.
const WAVES = [-15, -5, 5, 15].map((y) => `M-49 ${y}q-6-5.5-12 0t-12 0-12 0-12 0-12 0-12 0`).join('');
const Postmark: React.FC = () => {
  const [day] = useState(() => new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }).toUpperCase());
  const [time] = useState(clock);
  return (
    <svg className="po__mark" viewBox="-124 -46 170 92" fill="none">
      <defs>
        <linearGradient id="po-fade" gradientUnits="userSpaceOnUse" x1="-49" y1="0" x2="-122" y2="0"><stop offset="0.35" stopColor="#bf2e1b" /><stop offset="1" stopColor="#bf2e1b" stopOpacity="0" /></linearGradient>
        <path id="po-over" d="M-32.5 0A32.5 32.5 0 0 1 32.5 0" />
        <path id="po-under" d="M-37.5 0A37.5 37.5 0 0 0 37.5 0" />
      </defs>
      <path className="po__waves" stroke="url(#po-fade)" d={WAVES} />
      <circle className="po__splash" r="42" />
      <g className="po__dial">
        <circle r="42" strokeWidth="2.2" />
        <circle r="28" />
        <text className="po__fine"><textPath href="#po-over" startOffset="50%">GREATER NOIDA</textPath></text>
        <text className="po__fine"><textPath href="#po-under" startOffset="50%">INDIA</textPath></text>
        <text className="po__fine po__when" y="-14.5">{day}</text>
        <text className="po__fine po__when" y="21">{time}</text>
        <rect x="-45" y="-10.5" width="90" height="21" rx="3" />
        <text className="po__word" y="6">SENT</text>
      </g>
    </svg>
  );
};

// The message as a postcard, written while the chat goes on: every answer
// lands on its line, and the postmark comes down once it is sent. Decorative:
// the chat says all of it in words.
const POST_LINES: ['name' | 'email' | 'subject', string][] = [['name', 'From'], ['email', 'Reply to'], ['subject', 'About']];
const Postcard: React.FC<{ data: { name: string; email: string; subject: string; message: string }; step: Step }> = ({ data, step }) => (
  <div className="po" data-sent={step === 'done' || undefined} aria-hidden="true">
    <div className="po__text" data-now={step === 'message' || undefined}>
      <p className="po__hello">Dear Ayush,</p>
      <p className="po__body" key={data.message}>{data.message}</p>
      <p className="po__sign" key={`by-${data.name}`}>{data.name && firstName(data.name)}</p>
    </div>
    <div className="po__side">
      <span className="po__stamp"><span><ARMark still /></span></span>
      {step === 'done' && <Postmark />}
      <dl>
        {POST_LINES.map(([field, label]) => (
          <div key={field} data-now={step === field || undefined}>
            <dt>{label}</dt>
            <dd key={data[field]}>{data[field]}</dd>
          </div>
        ))}
      </dl>
    </div>
  </div>
);

const BotFace: React.FC<{ show: boolean }> = ({ show }) => (
  <span className={`ct-face ${show ? '' : 'is-hidden'}`} aria-hidden="true">
    <BrandTile still />
  </span>
);

const ChatCard: React.FC = () => {
  const reduce = useReducedMotion();
  const cardRef = useRef<HTMLDivElement>(null);
  const started = useInView(cardRef, { once: true, amount: 0.35 });
  const threadRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const [barScope, animateBar] = useAnimate();

  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [step, setStep] = useState<Step>('intro');
  const [typing, setTyping] = useState(false);
  const [busy, setBusy] = useState(true);
  const [draft, setDraft] = useState('');
  const [hint, setHint] = useState('');
  const [data, setData] = useState({ name: '', email: '', subject: '', message: '' });
  const [sent, setSent] = useState(0); // bumps on every reply, to fly the paper plane

  const nextId = useRef(0);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);
  const later = (ms: number, fn: () => void) => {
    timers.current.push(window.setTimeout(fn, ms));
  };

  const push = (from: Msg['from'], text: string, kind?: Kind) => {
    const id = nextId.current++;
    setMsgs((m) => [...m, { id, from, text, kind, time: clock() }]);
    return id;
  };
  // Ayush "reacts" to a good answer with a small badge, as he starts typing.
  const react = (id: number, emoji: string) =>
    later(reduce ? 0 : 550, () => setMsgs((m) => m.map((x) => (x.id === id ? { ...x, react: emoji } : x))));

  // The bot "types" each line before it appears, then hands over the step.
  const say = (lines: { text: string; kind?: Kind }[], next: Step) => {
    setBusy(true);
    let t = reduce ? 0 : 250;
    lines.forEach((line, i) => {
      const typingFor = reduce ? 0 : Math.min(1200, 450 + line.text.length * 11);
      later(t, () => setTyping(true));
      t += typingFor;
      later(t, () => {
        setTyping(false);
        push('bot', line.text, line.kind);
        if (i === lines.length - 1) {
          setStep(next);
          setBusy(false);
        }
      });
      t += reduce ? 0 : 260;
    });
  };

  const greet = () =>
    say(
      [{ text: "Hi, I'm Ayush. Thanks for stopping by!" }, { text: "What's your name?" }],
      'name',
    );

  // The first lines are typed once the visitor has stopped here: each one
  // renders the chat again, which would show in a scroll still going on.
  useEffect(() => {
    if (started) return whenAtRest(greet);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started]);

  // Keep the newest bubble in view, inside the thread only.
  useEffect(() => {
    const el = threadRef.current;
    if (el && msgs.length) el.scrollTo({ top: el.scrollHeight, behavior: reduce ? 'auto' : 'smooth' });
  }, [msgs, typing, step, reduce]);

  // The thread fades under the header and the compose bar only once it is long
  // enough to scroll. Until then nothing reaches those edges, and the fade made
  // the browser redraw the whole thread in every frame, as rings turn inside it.
  useEffect(() => {
    const el = threadRef.current;
    const content = el?.firstElementChild;
    if (!el || !content) return;
    const observer = new ResizeObserver(() => el.toggleAttribute('data-scrolls', el.scrollHeight - el.clientHeight > 1));
    observer.observe(el);
    observer.observe(content);
    return () => observer.disconnect();
  }, []);

  // The thread scrolls first; once it can't move further that way, the
  // wheel goes on to the page. Lenis listens on window, so a wheel the
  // thread can still use stops here and scrolls the thread natively.
  useEffect(() => {
    const el = threadRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      const max = el.scrollHeight - el.clientHeight;
      if (max <= 1 || e.deltaY === 0) return;
      const canMove = e.deltaY > 0 ? el.scrollTop < max - 1 : el.scrollTop > 0;
      if (canMove) e.stopPropagation();
    };
    el.addEventListener('wheel', onWheel, { passive: true });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  const shake = (text: string) => {
    setHint(text);
    if (!reduce && barScope.current) animateBar(barScope.current, { x: [0, -8, 7, -5, 4, -2, 0] }, { duration: 0.45 });
  };

  const answer = (raw: string) => {
    const v = raw.trim();
    if (busy) return;
    setHint('');
    switch (step) {
      case 'name': {
        if (!v) return shake('Full name is required');
        setData((d) => ({ ...d, name: v }));
        react(push('me', v), '👋');
        setSent((n) => n + 1);
        setDraft('');
        say([{ text: `Nice to meet you, ${firstName(v)}! What's the best email to reach you?` }], 'email');
        return;
      }
      case 'email': {
        if (!v) return shake('Email address is required');
        push('me', v, EMAIL_RE.test(v) ? undefined : 'bad');
        setSent((n) => n + 1);
        setDraft('');
        if (!EMAIL_RE.test(v)) {
          say([{ text: "Hmm, that doesn't look like a valid email address. Could you check it?", kind: 'error' }], 'email');
          return;
        }
        setData((d) => ({ ...d, email: v }));
        say([{ text: "Got it. What's this about? Pick one below or type your own." }], 'subject');
        return;
      }
      case 'subject': {
        if (!v) return shake('Subject is required');
        setData((d) => ({ ...d, subject: v }));
        react(push('me', v), '👍');
        setSent((n) => n + 1);
        setDraft('');
        say([{ text: 'Great. Tell me a little about it.' }], 'message');
        return;
      }
      case 'message': {
        if (!v) return shake('Message content is required');
        const msgId = push('me', v, v.length >= MESSAGE_MIN ? undefined : 'bad');
        if (v.length >= MESSAGE_MIN) react(msgId, '❤️');
        setSent((n) => n + 1);
        setDraft('');
        if (v.length < MESSAGE_MIN) {
          say([{ text: `Could you say a bit more? At least ${MESSAGE_MIN} characters, please.`, kind: 'error' }], 'message');
          return;
        }
        setData((d) => ({ ...d, message: v }));
        say([{ text: "Here's what I'll receive. Ready to send?" }, { text: '', kind: 'review' }], 'review');
        return;
      }
      default:
    }
  };

  // Sends through EmailJS (src/lib/sendEmail.ts). The loading bar shows for
  // at least a moment so a fast reply does not flash.
  const send = async (label = 'Send message') => {
    if (busy) return;
    setStep('sending');
    setBusy(true);
    push('me', label);
    const minWait = new Promise((r) => window.setTimeout(r, reduce ? 0 : 700));
    try {
      await Promise.all([sendContactEmail(data), minWait]);
      setBusy(false);
      say(
        [
          { text: 'Message sent', kind: 'done' },
          { text: `Thanks for writing, ${firstName(data.name)}. Your message is in my inbox and I'll reply soon.` },
        ],
        'done',
      );
    } catch (err) {
      console.error('Contact message failed to send', err);
      await minWait;
      setBusy(false);
      say(
        [
          { text: "Sorry, your message couldn't be sent just now.", kind: 'error' },
          { text: `You can try again, or open your email app with the message ready to send to ${EMAIL}.` },
        ],
        'failed',
      );
    }
  };

  // Fallback: the same message, prefilled in the visitor's own mail app.
  const mailtoHref = `mailto:${EMAIL}?subject=${encodeURIComponent(data.subject)}&body=${encodeURIComponent(
    `${data.message}\n\n— ${data.name} (${data.email})`,
  )}`;

  const restart = (label: string) => {
    if (busy) return;
    push('me', label);
    setData({ name: '', email: '', subject: '', message: '' });
    setDraft('');
    setHint('');
    say([{ text: "Sure, let's start again. What's your name?" }], 'name');
  };

  const answered = ['name', 'email', 'subject', 'message'].filter((k) => data[k as keyof typeof data]).length;
  const inputOpen = ['name', 'email', 'subject', 'message'].includes(step);
  const lastBot = msgs.reduce((acc, m, i) => (m.from === 'bot' ? i : acc), -1);
  const stepNo = Math.min(4, answered + (step === 'done' ? 0 : 1));
  const canRestart = !busy && answered > 0 && step !== 'done' && step !== 'failed';

  // Quick replies under the newest bubble, depending on the step.
  const replies: { label: string; onClick: () => void; primary?: boolean; icon?: LucideIcon }[] =
    busy
      ? []
      : step === 'subject'
        ? TOPICS.map((t) => ({ label: t, onClick: () => answer(t) }))
        : step === 'review'
          ? [
              { label: 'Send message', onClick: () => send(), primary: true, icon: Send },
              { label: 'Start over', onClick: () => restart('Start over'), icon: RotateCcw },
            ]
          : step === 'done'
            ? [{ label: 'Send another message', onClick: () => restart('Send another message'), icon: RotateCcw }]
            : step === 'failed'
              ? [
                  { label: 'Try again', onClick: () => send('Try again'), primary: true, icon: Send },
                  { label: 'Open email app', onClick: () => window.open(mailtoHref, '_self'), icon: ExternalLink },
                  { label: 'Start over', onClick: () => restart('Start over'), icon: RotateCcw },
                ]
              : [];

  return (
    <div ref={cardRef} className="flex flex-col h-full">
      {/* Chat header */}
      <div className="ct-head relative flex items-center gap-3 px-4 sm:px-6 py-3.5 border-b border-fam-line">
        <Avatar size="sm" />
        <div className="min-w-0 flex-1">
          <p className="font-display text-lg leading-tight text-fam-text whitespace-nowrap">Ayush Raj</p>
          <p className="h-4 font-mono text-[11px] text-fam-muted truncate" aria-live="polite">
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={typing ? 'typing' : 'online'}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18 }}
                className={`inline-block ${typing ? 'text-fam-accent' : ''}`}
              >
                {typing ? 'typing…' : (
                  <>
                    Online now
                  </>
                )}
              </motion.span>
            </AnimatePresence>
          </p>
        </div>
        {/* Four steps: name, email, topic, message */}
        <ol className="ct-steps" aria-label={`Step ${stepNo} of 4`}>
          {STEP_LABELS.map((label, i) => {
            const done = i < answered || step === 'done';
            const now = !done && i === answered;
            return (
              <li key={label} className={`ct-steps__item ${done ? 'is-done' : ''} ${now ? 'is-now' : ''}`}>
                <span className="ct-steps__num">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.span
                      key={done ? 'done' : 'num'}
                      className="grid place-items-center"
                      initial={{ scale: 0.4, opacity: 0, rotate: done ? -90 : 0 }}
                      animate={{ scale: 1, opacity: 1, rotate: 0 }}
                      exit={{ scale: 0.4, opacity: 0 }}
                      transition={{ type: 'spring', stiffness: 420, damping: 22 }}
                    >
                      {done ? <Check className="w-3 h-3" strokeWidth={3} /> : i + 1}
                    </motion.span>
                  </AnimatePresence>
                </span>
                <span className="ct-steps__label">{label}</span>
              </li>
            );
          })}
        </ol>
        <AnimatePresence>
          {canRestart && (
            <motion.span
              initial={{ opacity: 0, scale: 0.6, rotate: 90 }}
              animate={{ opacity: 1, scale: 1, rotate: 0 }}
              exit={{ opacity: 0, scale: 0.6 }}
              transition={{ type: 'spring', stiffness: 320, damping: 20 }}
            >
              <LockButton size="sm" data-does="turn" onClick={() => restart('Start over')} aria-label="Start over" data-tip="Start over"><RotateCcw aria-hidden="true" /></LockButton>
            </motion.span>
          )}
        </AnimatePresence>
        <motion.span
          className="cf-progress"
          initial={false}
          animate={{ scaleX: step === 'done' ? 1 : answered / 4 }}
          transition={{ type: 'spring', stiffness: 160, damping: 22 }}
          aria-hidden="true"
        />
      </div>

      <Postcard data={data} step={step} />

      {/* Thread: an absolutely placed scroller, so new bubbles never grow the
          card. Wheel and touch scroll it while it can move, then hand over to
          the page (wheel handler above; no overscroll lock). */}
      <div className="ct-stage relative flex-1 min-h-[min(20rem,52svh)] sm:min-h-[20rem]">
        <div
          ref={threadRef}
          role="log"
          aria-live="polite"
          aria-label="Conversation with Ayush"
          tabIndex={0}
          className="ct-thread absolute inset-0 overflow-y-auto px-3 sm:px-5 py-5 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-fam-accent"
        >
          <div className="min-h-full flex flex-col">
          <div className="mt-auto pt-6">
          <p className="ct-day"><span>Today</span></p>
          <AnimatePresence initial={false}>
            {msgs.map((m, i) => {
              const mine = m.from === 'me';
              const prev = msgs[i - 1];
              const next = msgs[i + 1];
              const first = !prev || prev.from !== m.from; // opens a run: name + time line
              const continued = !mine && typing && i === msgs.length - 1;
              const last = (!next || next.from !== m.from) && !continued;
              const lastMine = mine && i === msgs.map((x) => x.from).lastIndexOf('me');
              const read = mine && i < lastBot;
              return (
                <motion.div
                  key={m.id}
                  layout={reduce ? false : 'position'}
                  initial={mine ? { opacity: 0, y: 46, x: 24, scale: 0.55 } : { opacity: 0, y: 10, x: -8, scale: 0.6 }}
                  animate={{ opacity: 1, y: 0, scale: 1, x: 0 }}
                  transition={mine ? { type: 'spring', stiffness: 380, damping: 26, mass: 0.8 } : { type: 'spring', stiffness: 460, damping: 24 }}
                  className={`ct-row ${mine ? 'is-me' : 'is-bot'} ${first ? 'is-first' : ''} ${last ? 'has-tail' : ''}`}
                  style={{ transformOrigin: mine ? 'bottom right' : 'bottom left' }}
                >
                  {!mine && <span className="ct-row__face">{first && <BotFace show />}</span>}
                  <div className={`ct-row__body ${mine ? 'items-end' : 'items-start'}`}>
                    {first && (
                      <p className="ct-row__who">
                        <span className="ct-row__name">{mine ? 'You' : 'Ayush'}</span>
                        <span>{m.time}</span>
                      </p>
                    )}
                    {m.kind === 'review' ? (
                      <div className="ct-msg ct-msg--bot ct-review">
                        <p className="ct-review__title"><Mail className="w-3.5 h-3.5" /> Message preview</p>
                        <dl>
                          <div><dt>From</dt><dd>{data.name}</dd></div>
                          <div><dt>Email</dt><dd>{data.email}</dd></div>
                          <div><dt>Re</dt><dd>{data.subject}</dd></div>
                        </dl>
                        <p className="ct-review__body">{data.message}</p>
                      </div>
                    ) : m.kind === 'done' ? (
                      <div className="ct-msg ct-msg--bot ct-msg--done">
                        <span className="ct-done-icon">
                          {!reduce && <SentBurst />}
                          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <motion.path
                              d="M5 12.5l4.5 4.5L19 7.5"
                              initial={{ pathLength: reduce ? 1 : 0 }}
                              animate={{ pathLength: 1 }}
                              transition={{ duration: 0.5, delay: 0.15, ease: EASE_OUT }}
                            />
                          </svg>
                        </span>
                        {m.text}
                      </div>
                    ) : (
                      <div
                        className={`ct-msg ${mine ? 'ct-msg--me' : 'ct-msg--bot'}${m.kind === 'error' ? ' ct-msg--error' : ''}${m.kind === 'bad' ? ' ct-msg--bad' : ''}`}
                      >
                        <span className="whitespace-pre-wrap [overflow-wrap:anywhere]">{m.text}</span>
                      </div>
                    )}
                    <AnimatePresence>
                      {m.react && (
                        <motion.span
                          className="ct-react"
                          initial={{ scale: 0, rotate: -40, opacity: 0 }}
                          animate={{ scale: 1, rotate: 0, opacity: 1 }}
                          transition={{ type: 'spring', stiffness: 520, damping: 14 }}
                          aria-label={`Ayush reacted ${m.react}`}
                          role="img"
                        >
                          {m.react}
                        </motion.span>
                      )}
                    </AnimatePresence>
                    {lastMine && (
                      <AnimatePresence mode="wait" initial={false}>
                        <motion.span
                          key={read ? 'read' : 'sent'}
                          className={`ct-receipt ${m.kind === 'bad' ? 'is-bad' : read ? 'is-read' : ''}`}
                          initial={{ opacity: 0, y: -3 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                          transition={{ duration: 0.2 }}
                        >
                          {m.kind === 'bad' ? null : read ? <CheckCheck className="w-3.5 h-3.5" /> : <Check className="w-3.5 h-3.5" />}
                          {m.kind === 'bad' ? 'Needs a fix' : read ? `Read ${msgs[i + 1]?.time ?? ''}` : 'Delivered'}
                        </motion.span>
                      </AnimatePresence>
                    )}
                  </div>
                </motion.div>
              );
            })}
            {step === 'sending' && (
              <motion.p
                key="sending"
                className="ct-sending mt-2"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <span className="ct-sending__bar" />
                Sending…
              </motion.p>
            )}
            {typing && (
              <motion.div
                key="typing"
                className={`ct-row is-bot has-tail ${msgs[msgs.length - 1]?.from === 'bot' ? '' : 'is-first'}`}
                initial={{ opacity: 0, y: 8, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ type: 'spring', stiffness: 420, damping: 28 }}
              >
                <span className="ct-row__face">{msgs[msgs.length - 1]?.from !== 'bot' && <BotFace show />}</span>
                <div className="ct-row__body items-start">
                  <div className="ct-msg ct-msg--bot ct-msg--typing">
                    <TypingDots />
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          </div>
          </div>
        </div>
      </div>

      {/* Footer: quick replies sit just above the compose bar; when the next
          step is a choice, they replace it. */}
      <form
        data-dial-avoid
        className="ct-foot border-t border-fam-line px-3 sm:px-5 py-3"
        onSubmit={(e) => {
          e.preventDefault();
          answer(draft);
        }}
      >
        <AnimatePresence mode="wait" initial={false}>
          {replies.length > 0 && (
            <motion.div
              key={step}
              className="ct-chips"
              variants={replyStagger}
              initial="hidden"
              animate="show"
              exit={{ opacity: 0, y: 6, transition: { duration: 0.15 } }}
            >
              {replies.map(({ label, onClick, primary, icon: Icon }) => (
                <motion.span key={label} variants={reply}>
                  <GlassButton size="sm" icon={Icon && <Icon />} on={primary} onClick={onClick}>{label}</GlassButton>
                </motion.span>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
        {(inputOpen || replies.length === 0) && (
          <div ref={barScope} className={`ct-compose ${inputOpen && !busy ? '' : 'is-off'}`}>
            <label htmlFor="ct-compose-input" className="sr-only">{INPUT_LABEL[step]}</label>
            <textarea
              id="ct-compose-input"
              ref={inputRef}
              rows={1}
              enterKeyHint={step === 'message' ? 'enter' : 'send'}
              value={draft}
              maxLength={step === 'message' ? MESSAGE_MAX : 200}
              disabled={!inputOpen}
              placeholder={busy && inputOpen ? 'Ayush is typing…' : PLACEHOLDER[step]}
              aria-invalid={hint ? true : undefined}
              aria-describedby={hint ? 'ct-compose-hint' : undefined}
              autoComplete={step === 'email' ? 'email' : step === 'name' ? 'name' : 'off'}
              onChange={(e) => {
                setDraft(e.target.value);
                if (hint) setHint('');
                const el = e.currentTarget;
                el.style.height = 'auto';
                el.style.height = `${Math.min(el.scrollHeight, 128)}px`;
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  answer(draft);
                  e.currentTarget.style.height = 'auto';
                }
              }}
              className="ct-compose__input"
            />
            {step === 'message' && (
              <span className="ct-compose__count" aria-hidden="true">
                <span className="hidden sm:inline">Shift+Enter for a new line · </span>
                {draft.length}/{MESSAGE_MAX}
              </span>
            )}
            <SendButton state={!inputOpen || busy ? 'off' : draft.trim() ? 'ready' : 'empty'} label="Send reply" sent={sent} />
          </div>
        )}
        <AnimatePresence>
          {hint && (
            <motion.p
              id="ct-compose-hint"
              role="alert"
              className="cf-error px-2 pt-1.5"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              {hint}
            </motion.p>
          )}
        </AnimatePresence>
      </form>
    </div>
  );
};

// ── Section ───────────────────────────────────────────────────────────
export const Contact: React.FC = () => {
  const reduce = useReducedMotion();
  const moves = reduce ? CALM : { rise, fact };
  const tileHover = useLit();
  const [copied, setCopied] = useState<string | null>(null);

  const copy = (value: string) => {
    navigator.clipboard.writeText(value);
    setCopied(value);
    setTimeout(() => setCopied((c) => (c === value ? null : c)), 1800);
  };

  return (
    <section id="contact" className="py-12 md:py-16 border-t border-fam-line relative">
      <div className="space-y-8 md:space-y-10">
        <SectionHeader index="05" label="Get in touch" icon={<Mail />} lead="Let's Build" accent="Together">
          Open to Software Development Engineer roles and full-stack project work. Email, call, or send a message below.
        </SectionHeader>

        {/* A quick question does not have to wait for a reply */}
        <div className="ct-ask" data-stop>
          <div>
            <p className="ct-ask__title">Need an answer <em>right now?</em></p>
            <p className="ct-ask__text">{ASSISTANT}, my AI assistant, knows this portfolio and replies in seconds.</p>
          </div>
          <AskBar questions={ASK_FIRST} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
          {/* ── Profile ───────────────────────────────────────────────── */}
          <SpotlightCard className="lg:col-span-5 h-full" tilt={1.2}>
            <motion.div
              className="ct-profile flex flex-col h-full p-4 sm:p-5 gap-5"
              variants={cardStagger}
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, amount: 0.25 }}
            >
              <motion.div variants={moves.rise} className="relative">
                <ProfileCover />
                <div className="absolute inset-x-0 top-0 flex items-center justify-between gap-3 p-3">
                  <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-fam-text/80">Reach me directly</p>
                  <span className="spot-chip !text-fam-text !bg-fam-bg/85 whitespace-nowrap">
                    <span className="relative flex h-1.5 w-1.5" aria-hidden="true">
                      <span className="motion-safe:animate-ping absolute inline-flex h-full w-full rounded-full bg-fam-success opacity-60" />
                      <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-fam-success" />
                    </span>
                    Open to SDE roles
                  </span>
                </div>
              </motion.div>

              <motion.div variants={moves.rise} data-dial-avoid="dial" className="-mt-14 px-2 space-y-3">
                <Avatar />
                <div>
                  <h3 className="font-display text-[1.9rem] leading-none tracking-[-0.02em] text-fam-text">Ayush Raj</h3>
                  <p className="mt-1.5 text-sm text-fam-muted">Software Development Engineer · aNquest Media</p>
                </div>
              </motion.div>

              {/* Quick facts: one strip of three readouts, the time with a live clock face. */}
              <motion.dl variants={factStagger} data-dial-avoid="dial" className="ct-stats">
                <motion.div variants={moves.fact} className="ct-stat">
                  <dt><ClockGlyph className="ct-stat__icon" />Local time</dt>
                  <dd><LocalTime /></dd>
                </motion.div>
                <motion.div variants={moves.fact} className="ct-stat">
                  <dt><MessageSquareReply className="ct-stat__icon" aria-hidden="true" />Replies</dt>
                  <dd>&lt; 24 <span className="ct-stat__unit">hours</span></dd>
                </motion.div>
                <motion.div variants={moves.fact} className="ct-stat">
                  <dt><MapPin className="ct-stat__icon" aria-hidden="true" />Based in</dt>
                  <dd>Greater Noida</dd>
                </motion.div>
              </motion.dl>

              <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
                {CHANNELS.map(({ label, value, href, icon: Icon, external, download, copy: copyValue }) => (
                  <li key={label} {...tileHover} className="ct-tile">
                    <a
                      href={href}
                      className="ct-tile__link"
                      aria-label={`${label}: ${value}`}
                      {...(external ? { target: '_blank', rel: 'noreferrer' } : {})}
                      {...(download ? { download } : {})}
                    />
                    <span className="ct-tile__icon">
                      <GlassIcon><Icon /></GlassIcon>
                    </span>
                    <span className="min-w-0">
                      <span className="ct-tile__label">{label}</span>
                      <span className="ct-tile__value truncate">{softBreak(value)}</span>
                    </span>
                    {copyValue ? (
                      <span className="ct-tile__copy">
                        <CopiedBubble show={copied === copyValue} />
                        <GlassButton
                          size="xs"
                          icon={copied === copyValue ? <Check /> : <Copy />}
                          on={copied === copyValue}
                          onClick={() => copy(copyValue)}
                          aria-label={copied === copyValue ? `${label} copied` : `Copy ${label.toLowerCase()}`}
                        />
                      </span>
                    ) : (
                      <ArrowUpRight className="ct-tile__arrow" aria-hidden="true" />
                    )}
                  </li>
                ))}
              </ul>
            </motion.div>
          </SpotlightCard>

          {/* ── Chat ──────────────────────────────────────────────────── */}
          <SpotlightCard className="spot-card--chat lg:col-span-7 h-full" tilt={0}>
            <ChatCard />
          </SpotlightCard>
        </div>
      </div>
    </section>
  );
};
