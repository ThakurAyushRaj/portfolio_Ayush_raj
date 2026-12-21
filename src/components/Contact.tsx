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
  type LucideIcon,
} from 'lucide-react';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { SpotlightCard } from '@/components/ui/SpotlightCard';
import { LocalTime } from '@/components/ui/LocalTime';
import { EASE_OUT } from '@/lib/motionVariants';
import { sendContactEmail } from '@/lib/sendEmail';

// Contact, set as a messenger: a profile card (animated cover, avatar with a
// turning ring and online dot, quick facts, channels) beside a chat. The chat
// asks one thing at a time (name, email, topic, message) with a typing
// indicator before each question, shows a review bubble, then "sends".
// Validation is the same as the old form; problems come back as replies.
// Motion is framer-motion throughout. After 21st "Animated Form" (Forge UI)
// for per-step feedback and "Border Beam Panel" for the travelling border.

const EMAIL = 'rajayush226@gmail.com';
const PHONE = '+91 91358 31645';
const LOGO = '/image_77dcd00e-removebg-preview.png';
const MESSAGE_MAX = 1000;
const MESSAGE_MIN = 10;
const TOPICS = ['Job opportunity', 'Freelance project', 'Collaboration', 'Just saying hi'];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface Channel {
  label: string;
  value: string;
  href: string;
  icon: LucideIcon;
  external?: boolean;
  download?: string;
  copy?: string;
}

const CHANNELS: Channel[] = [
  { label: 'Email', value: EMAIL, href: `mailto:${EMAIL}`, icon: Mail, copy: EMAIL },
  { label: 'Phone · WhatsApp', value: PHONE, href: `tel:${PHONE.replace(/\s+/g, '')}`, icon: Phone, copy: PHONE },
  { label: 'GitHub', value: 'ThakurAyushRaj', href: 'https://github.com/ThakurAyushRaj', icon: Github, external: true },
  { label: 'LinkedIn', value: 'ayush-raj-8348a9260', href: 'https://www.linkedin.com/in/ayush-raj-8348a9260', icon: Linkedin, external: true },
  { label: 'Resume', value: 'Download PDF', href: '/Ayush_Raj_CV.pdf', icon: FileText, download: 'Ayush_Raj_CV.pdf' },
];

// ── Variants ──────────────────────────────────────────────────────────
const cardStagger: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.09, delayChildren: 0.1 } } };
const rise: Variants = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE_OUT } },
};
const tileStagger: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.07, delayChildren: 0.05 } } };
const tile: Variants = {
  hidden: { opacity: 0, x: -18 },
  show: { opacity: 1, x: 0, transition: { type: 'spring', stiffness: 260, damping: 24 } },
  hover: { x: 5, transition: { type: 'spring', stiffness: 400, damping: 22 } },
};
const tileIcon: Variants = {
  hover: { rotate: [0, -14, 10, -6, 0], scale: 1.08, transition: { duration: 0.55 } },
};
const tileArrow: Variants = {
  hover: { rotate: 45, transition: { type: 'spring', stiffness: 380, damping: 18 } },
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
const ProfileCover: React.FC = () => {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref);
  const reduce = useReducedMotion();
  const run = inView && !reduce;
  const loop = (duration: number) => (run ? { duration, repeat: Infinity, ease: 'easeInOut' as const } : { duration: 0 });
  return (
    <div ref={ref} className="ct-cover" aria-hidden="true">
      <motion.span
        className="ct-cover__blob ct-cover__blob--a"
        animate={run ? { x: [0, 60, -20, 0], y: [0, -14, 12, 0], scale: [1, 1.2, 0.9, 1] } : {}}
        transition={loop(11)}
      />
      <motion.span
        className="ct-cover__blob ct-cover__blob--b"
        animate={run ? { x: [0, -50, 20, 0], y: [0, 16, -10, 0], scale: [1, 0.9, 1.15, 1] } : {}}
        transition={loop(13)}
      />
      <span className="ct-cover__grid" />
      {/* Little chat bubbles float up through the cover */}
      {[0, 1, 2].map((k) => (
        <motion.span
          key={k}
          className="ct-cover__msg"
          style={{ left: `${58 + k * 13}%` }}
          animate={run ? { y: [40, -70], opacity: [0, 1, 1, 0] } : { opacity: 0 }}
          transition={run ? { duration: 4.2, repeat: Infinity, delay: k * 1.4, ease: 'easeOut', times: [0, 0.2, 0.75, 1] } : { duration: 0 }}
        >
          <span />
          <span />
          <span />
        </motion.span>
      ))}
    </div>
  );
};

const Avatar: React.FC<{ size?: 'lg' | 'sm' }> = ({ size = 'lg' }) => {
  const reduce = useReducedMotion();
  return (
    <span className={`ct-avatar ct-avatar--${size}`}>
      <motion.span
        className="ct-avatar__ring"
        animate={reduce ? undefined : { rotate: 360 }}
        transition={{ duration: 6, repeat: Infinity, ease: 'linear' }}
        aria-hidden="true"
      />
      <span className="ct-avatar__face">
        <img src={LOGO} alt="" data-brand-logo className="w-[70%] h-[70%] object-contain" />
      </span>
      <span className="ct-avatar__status" aria-hidden="true">
        <span className="motion-safe:animate-ping absolute inset-0 rounded-full bg-fam-success opacity-60" />
      </span>
    </span>
  );
};

// ── Chat ──────────────────────────────────────────────────────────────
type Step = 'intro' | 'name' | 'email' | 'subject' | 'message' | 'review' | 'sending' | 'done' | 'failed';
type Kind = 'error' | 'review' | 'done' | 'bad';
interface Msg {
  id: number;
  from: 'bot' | 'me';
  text: string;
  kind?: Kind;
  time: string;
}

const clock = () =>
  new Intl.DateTimeFormat('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());
const firstName = (n: string) => n.trim().split(/\s+/)[0];

const PLACEHOLDER: Record<Step, string> = {
  intro: 'Say hello…',
  name: 'Type your name…',
  email: 'you@company.com',
  subject: 'Pick a topic above or type your own…',
  message: 'Write your message… (Shift+Enter for a new line)',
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

const TypingDots: React.FC = () => (
  <span className="ct-typing" aria-label="Ayush is typing">
    {[0, 1, 2].map((i) => (
      <motion.span
        key={i}
        animate={{ y: [0, -4, 0], opacity: [0.4, 1, 0.4] }}
        transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15, ease: 'easeInOut' }}
      />
    ))}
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

  const nextId = useRef(0);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);
  const later = (ms: number, fn: () => void) => {
    timers.current.push(window.setTimeout(fn, ms));
  };

  const push = (from: Msg['from'], text: string, kind?: Kind) =>
    setMsgs((m) => [...m, { id: nextId.current++, from, text, kind, time: clock() }]);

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

  useEffect(() => {
    if (started) greet();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started]);

  // Keep the newest bubble in view, inside the thread only.
  useEffect(() => {
    const el = threadRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: reduce ? 'auto' : 'smooth' });
  }, [msgs, typing, step, reduce]);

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
        push('me', v);
        setDraft('');
        say([{ text: `Nice to meet you, ${firstName(v)}! What's the best email to reach you?` }], 'email');
        return;
      }
      case 'email': {
        if (!v) return shake('Email address is required');
        push('me', v, EMAIL_RE.test(v) ? undefined : 'bad');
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
        push('me', v);
        setDraft('');
        say([{ text: 'Great. Tell me a little about it.' }], 'message');
        return;
      }
      case 'message': {
        if (!v) return shake('Message content is required');
        push('me', v, v.length >= MESSAGE_MIN ? undefined : 'bad');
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
      <div className="relative flex items-center gap-3 px-4 sm:px-6 py-3.5 border-b border-fam-line">
        <Avatar size="sm" />
        <div className="min-w-0 flex-1">
          <p className="font-display text-lg leading-tight text-fam-text">Ayush Raj</p>
          <p className="h-4 font-mono text-[11px] text-fam-muted" aria-live="polite">
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={typing ? 'typing' : 'online'}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.18 }}
                className={`inline-block ${typing ? 'text-fam-accent' : ''}`}
              >
                {typing ? 'typing…' : 'Online · replies within 24 hours'}
              </motion.span>
            </AnimatePresence>
          </p>
        </div>
        <span className="hidden sm:inline-flex font-mono text-[11px] uppercase tracking-[0.14em] text-fam-muted tabular-nums">
          Step {Math.min(4, answered + (step === 'done' ? 0 : 1))}/4
        </span>
        <motion.span
          className="cf-progress"
          initial={false}
          animate={{ scaleX: step === 'done' ? 1 : answered / 4 }}
          transition={{ type: 'spring', stiffness: 160, damping: 22 }}
          aria-hidden="true"
        />
      </div>

      {/* Thread: an absolutely placed scroller, so new bubbles never grow the card */}
      <div className="relative flex-1 min-h-[24rem]">
        <div
          ref={threadRef}
          data-lenis-prevent
          role="log"
          aria-live="polite"
          aria-label="Conversation with Ayush"
          className="ct-thread absolute inset-0 overflow-y-auto px-4 sm:px-6 py-5 space-y-3"
        >
          <p className="ct-day"><span>Today</span></p>
          <AnimatePresence initial={false}>
            {msgs.map((m, i) => {
              const mine = m.from === 'me';
              const read = mine && i < lastBot;
              return (
                <motion.div
                  key={m.id}
                  layout={reduce ? false : 'position'}
                  initial={{ opacity: 0, y: 12, scale: 0.92, x: mine ? 16 : -16 }}
                  animate={{ opacity: 1, y: 0, scale: 1, x: 0 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                  className={`flex ${mine ? 'justify-end' : 'justify-start'}`}
                  style={{ transformOrigin: mine ? 'bottom right' : 'bottom left' }}
                >
                  {m.kind === 'review' ? (
                    <div className="ct-msg ct-msg--bot ct-review">
                      <dl>
                        <div><dt>From</dt><dd>{data.name}</dd></div>
                        <div><dt>Email</dt><dd>{data.email}</dd></div>
                        <div><dt>Re</dt><dd>{data.subject}</dd></div>
                      </dl>
                      <p className="ct-review__body">{data.message}</p>
                      <span className="ct-msg__meta">{m.time}</span>
                    </div>
                  ) : m.kind === 'done' ? (
                    <div className="ct-msg ct-msg--bot ct-msg--done">
                      <span className="ct-done-icon">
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
                      <span className="ct-msg__meta">
                        {m.time}
                        {mine && (
                          <span className={read ? 'text-fam-accent' : ''}>
                            {read ? <CheckCheck className="w-3.5 h-3.5" /> : <Check className="w-3.5 h-3.5" />}
                          </span>
                        )}
                      </span>
                    </div>
                  )}
                </motion.div>
              );
            })}
            {step === 'sending' && (
              <motion.p
                key="sending"
                className="ct-sending"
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
                className="flex justify-start"
                initial={{ opacity: 0, y: 8, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ type: 'spring', stiffness: 420, damping: 28 }}
              >
                <div className="ct-msg ct-msg--bot ct-msg--typing">
                  <TypingDots />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Quick replies */}
          <AnimatePresence mode="wait">
            {replies.length > 0 && (
              <motion.div
                key={step}
                className="flex flex-wrap justify-end gap-2 pt-1"
                variants={replyStagger}
                initial="hidden"
                animate="show"
                exit={{ opacity: 0, transition: { duration: 0.15 } }}
              >
                {replies.map(({ label, onClick, primary, icon: Icon }) => (
                  <motion.button
                    key={label}
                    type="button"
                    variants={reply}
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.94 }}
                    onClick={onClick}
                    className={`cf-topic ${primary ? 'is-on' : ''}`}
                  >
                    {primary && <span className="cf-topic__pill" />}
                    <span className="relative inline-flex items-center gap-1.5">
                      {Icon && <Icon className="w-3.5 h-3.5" />}
                      {label}
                    </span>
                  </motion.button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Input bar */}
      <form
        className="border-t border-fam-line px-3 sm:px-5 py-3"
        onSubmit={(e) => {
          e.preventDefault();
          answer(draft);
        }}
      >
        <div ref={barScope} className={`ct-compose ${inputOpen && !busy ? '' : 'is-off'}`}>
          <label htmlFor="ct-compose-input" className="sr-only">{INPUT_LABEL[step]}</label>
          <textarea
            id="ct-compose-input"
            ref={inputRef}
            rows={1}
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
              {draft.length}/{MESSAGE_MAX}
            </span>
          )}
          <motion.button
            type="submit"
            className="ct-compose__send"
            disabled={!inputOpen || busy || !draft.trim()}
            whileTap={{ scale: 0.88 }}
            aria-label="Send reply"
          >
            <Send className="w-4 h-4" />
          </motion.button>
        </div>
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

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
          {/* ── Profile ───────────────────────────────────────────────── */}
          <SpotlightCard className="lg:col-span-5 h-full" tilt={1.2}>
            <motion.div
              className="flex flex-col h-full p-4 sm:p-5 gap-5"
              variants={cardStagger}
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, amount: 0.25 }}
            >
              <motion.div variants={rise} className="relative">
                <ProfileCover />
                <div className="absolute inset-x-0 top-0 flex items-center justify-between gap-3 p-3">
                  <p className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-fam-text/80">Reach me directly</p>
                  <span className="spot-chip !text-fam-text !bg-fam-bg/70 backdrop-blur-sm whitespace-nowrap">
                    <span className="relative flex h-1.5 w-1.5" aria-hidden="true">
                      <span className="motion-safe:animate-ping absolute inline-flex h-full w-full rounded-full bg-fam-success opacity-60" />
                      <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-fam-success" />
                    </span>
                    Open to SDE roles
                  </span>
                </div>
              </motion.div>

              <motion.div variants={rise} className="-mt-14 px-2 space-y-3">
                <Avatar />
                <div>
                  <h3 className="font-display text-[1.9rem] leading-none tracking-[-0.02em] text-fam-text">Ayush Raj</h3>
                  <p className="mt-1.5 text-sm text-fam-muted">Software Development Engineer · aNquest Media</p>
                </div>
              </motion.div>

              <motion.dl variants={rise} className="grid grid-cols-3 gap-2 px-1">
                <div className="ct-stat">
                  <dt>Local time</dt>
                  <dd><LocalTime /></dd>
                </div>
                <div className="ct-stat">
                  <dt>Replies</dt>
                  <dd>&lt; 24 hours</dd>
                </div>
                <div className="ct-stat">
                  <dt>Based in</dt>
                  <dd>Greater Noida</dd>
                </div>
              </motion.dl>

              <motion.ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2" variants={tileStagger}>
                {CHANNELS.map(({ label, value, href, icon: Icon, external, download, copy: copyValue }) => (
                  <motion.li key={label} variants={tile} whileHover={reduce ? undefined : 'hover'} className="ct-tile">
                    <a
                      href={href}
                      className="ct-tile__link"
                      aria-label={`${label}: ${value}`}
                      {...(external ? { target: '_blank', rel: 'noreferrer' } : {})}
                      {...(download ? { download } : {})}
                    />
                    <motion.span variants={tileIcon} className="ct-tile__icon"><Icon className="w-4 h-4" /></motion.span>
                    <span className="min-w-0">
                      <span className="ct-tile__label">{label}</span>
                      <span className="ct-tile__value truncate">{value}</span>
                    </span>
                    {copyValue ? (
                      <motion.button
                        type="button"
                        onClick={() => copy(copyValue)}
                        className="ct-tile__action relative z-[2]"
                        aria-label={copied === copyValue ? `${label} copied` : `Copy ${label.toLowerCase()}`}
                        whileTap={{ scale: 0.85 }}
                      >
                        <CopiedBubble show={copied === copyValue} />
                        {copied === copyValue ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      </motion.button>
                    ) : (
                      <motion.span variants={tileArrow} className="ct-tile__action ct-tile__arrow" aria-hidden="true">
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </motion.span>
                    )}
                  </motion.li>
                ))}
              </motion.ul>
            </motion.div>
          </SpotlightCard>

          {/* ── Chat ──────────────────────────────────────────────────── */}
          <SpotlightCard className="spot-card--beam lg:col-span-7 h-full" tilt={0}>
            <ChatCard />
          </SpotlightCard>
        </div>
      </div>
    </section>
  );
};
