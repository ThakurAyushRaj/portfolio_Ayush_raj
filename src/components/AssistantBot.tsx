import React, { memo, useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowUpRight, Bot, Briefcase, Check, CheckCircle2, Copy, GraduationCap, Layers, Mail, Maximize2, Minimize2, Plus, RotateCcw, ScrollText, Send, UserCheck } from 'lucide-react';
import { CloseButton } from '@/components/ui/CloseButton';
import { AiTag } from '@/components/ui/AiTag';
import { SendButton } from '@/components/ui/SendButton';
import { GlassButton } from '@/components/ui/GlassButton';
import { LockButton } from '@/components/ui/LockButton';
import { GlassIcon } from '@/components/ui/GlassIcon';
import { AiFace, AiPet, AiTile } from '@/components/ui/AiFace';
import { ASSISTANT } from '@/data/site';
import { watchCovering } from '@/lib/covering';
import { sendContactEmail } from '@/lib/sendEmail';
import { useActiveSection, type SectionId } from '@/lib/activeSection';
import { SECTION_ASK, onAskAssistant } from '@/lib/assistant';
import { EASE_OUT } from '@/lib/ease';
import { showProject } from '@/lib/projectLink';
import { PROJECTS } from '@/data/projects';

const LAUNCH_ROUND = 14; // the launcher's corners, which the panel grows out of

// Portfolio assistant: Chiku (ui/AiFace.tsx), a chat that answers questions about Ayush from the
// site's own content. Replies stream from /api/chat (api/chat.ts, Gemini on
// the server; the key never reaches the browser). The conversation lasts
// for the browser tab (sessionStorage).
//
// The launcher and the panel are one surface: the panel starts at the
// pill's exact size and corner and grows out of it, then shrinks back into
// it on close (after Motion Primitives' "Morphing Popover" on 21st; done
// with measured sizes rather than a shared layoutId, which fixed-position
// elements in separate trees don't morph reliably). Thread, thinking state, streaming caret and
// composer follow 21st's message-thread, thinking-indicator and
// prompt-composer patterns, in the site's own tokens.
//
// The panel has two tabs: "Ask Chiku", the chat, and "Send a message", where
// visitors leave their name, email and message (optionally with the chat
// attached). It goes out through EmailJS with the same template as the Contact
// section (src/lib/sendEmail.ts).
//
// It opens from all over the page (lib/assistant.ts). The launcher follows the
// section being read: its label names what to ask about, a ring goes out from
// it when the section changes, and in a few places it offers a question.
//
// An answer that names a project leads to it: the project's card on the page is
// one click below the text. The greeting by the time of day is after 21st "AI
// Chat Card" (arihantcodes), the field with its row of tools after "AI Chat
// Composer" (emiralbayrak038).

interface Turn {
  role: 'user' | 'model';
  text: string;
  error?: boolean;
  /** A local "message sent" card: shown in the thread, never sent to the model. */
  sent?: { name: string; email: string };
}

const STORE_KEY = 'portfolio-assistant';
const NUDGE_KEY = 'portfolio-assistant-nudged';
const MAX_CHARS = 800;
const EMAIL = 'rajayush226@gmail.com';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const firstName = (n: string) => n.trim().split(/\s+/)[0];
const MORPH = { type: 'spring', bounce: 0.12, duration: 0.5 } as const;

interface Box {
  w: number;
  h: number;
  r: number;
  b: number;
}
interface Geo {
  from: Box;
  to: Box;
}

// Where the open panel sits: a card above the launcher's corner, or the
// whole screen on phones.
// (clientWidth/Height: the viewport without its scrollbar, which is what
// fixed right/bottom offsets are measured from.)
const viewport = () => ({ w: document.documentElement.clientWidth, h: document.documentElement.clientHeight });
const panelBox = (from: Box, narrow: boolean, wide: boolean): Box => {
  const v = viewport();
  if (narrow) return { w: v.w, h: v.h, r: 0, b: 0 };
  return { w: Math.min(wide ? 860 : 456, v.w - 32), h: wide ? v.h - from.b - 24 : Math.min(780, v.h - 72), r: from.r, b: from.b };
};

const greeting = () => {
  const hour = new Date().getHours();
  return hour >= 5 && hour < 12 ? 'Good morning.' : hour >= 12 && hour < 17 ? 'Good afternoon.' : 'Good evening.';
};

const SUGGESTIONS: { q: string; Icon: React.ComponentType<{ className?: string }> }[] = [
  { q: 'What does Ayush do at aNquest Media?', Icon: Briefcase },
  { q: 'Which AI projects has he built?', Icon: Bot },
  { q: 'What is his tech stack?', Icon: Layers },
  { q: 'Is he open to new roles?', Icon: UserCheck },
  { q: 'What did Ayush study?', Icon: GraduationCap },
  { q: 'Give me a quick summary of Ayush.', Icon: ScrollText },
];
// Where the launcher offers a question of its own accord, after its first one.
const OFFER_IN: SectionId[] = ['projects', 'skills'];
const TOPICS = ['A job', 'A project', 'Just hello'];

const load = (): Turn[] => {
  try {
    const raw = sessionStorage.getItem(STORE_KEY);
    const turns = raw ? (JSON.parse(raw) as Turn[]) : [];
    return Array.isArray(turns) ? turns.filter((t) => !t.error && t.text) : [];
  } catch {
    return [];
  }
};

/** Too small for a window beside the page, a phone on its side too: the chat fills the screen (index.css). */
const NARROW = '(max-width: 639px), (max-height: 479.98px)';
const useNarrow = () => {
  const [narrow, setNarrow] = useState(() => typeof window !== 'undefined' && window.matchMedia(NARROW).matches);
  useEffect(() => {
    const mq = window.matchMedia(NARROW);
    const on = () => setNarrow(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  return narrow;
};

// ── A small, safe renderer for the replies: **bold**, [links](url), bare
// URLs, emails and "- " bullets. No HTML is ever injected.
const LINK_RE = /\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/[^\s)]*|mailto:[^\s)]+)\)|\*\*([^*]+)\*\*|(https?:\/\/[^\s)]+[^\s).,!?])|([\w.+-]+@[\w-]+\.[\w.]+)/g;

const inline = (text: string, keyBase: string): React.ReactNode[] => {
  const out: React.ReactNode[] = [];
  let last = 0;
  let i = 0;
  for (const m of text.matchAll(LINK_RE)) {
    if (m.index! > last) out.push(text.slice(last, m.index));
    const key = `${keyBase}-${i++}`;
    if (m[1]) {
      const external = /^https?:/.test(m[2]);
      out.push(
        <a key={key} href={m[2]} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
          {m[1]}
        </a>,
      );
    } else if (m[3]) out.push(<strong key={key}>{m[3]}</strong>);
    else if (m[4]) out.push(<a key={key} href={m[4]} target="_blank" rel="noopener noreferrer">{m[4].replace(/^https?:\/\/(www\.)?/, '')}</a>);
    else if (m[5]) out.push(<a key={key} href={`mailto:${m[5]}`}>{m[5]}</a>);
    last = m.index! + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
};

// The projects by name, without what the title puts in brackets.
const NAMED = PROJECTS.map((project) => ({
  project,
  name: new RegExp(`\\b${project.title.replace(/\s*\(.*\)$/, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i'),
}));

/** Questions about the parts of the project a question was about. */
const partsOf = (question = '') => {
  const project = NAMED.filter(({ name }) => name.test(question)).sort((a, b) => b.project.title.length - a.project.title.length)[0]?.project;
  return (project?.areas ?? []).map(({ name }) => ({ label: `More on ${name}`, q: `Tell me more about "${name}" in the ${project!.title} project. How does it work?` }));
};

/** The projects an answer names, each a way to its card on the page. */
const Named: React.FC<{ text: string; onGo: (id: string) => void }> = ({ text, onGo }) => {
  const named = NAMED.filter(({ name }) => name.test(text)).slice(0, 4);
  if (!named.length) return null;
  return (
    <ul className="ai-named" aria-label="Projects in this answer">
      {named.map(({ project }) => (
        <li key={project.id}>
          <GlassButton size="xs" atEnd icon={<ArrowUpRight />} does="out" onClick={() => onGo(project.id)} aria-label={`Go to project ${project.indexNum}, ${project.title}`}>
            <b>{project.indexNum}</b>{project.title}
          </GlassButton>
        </li>
      ))}
    </ul>
  );
};

const Rich = memo<{ text: string; streaming?: boolean }>(({ text, streaming }) => {
  const blocks: React.ReactNode[] = [];
  let bullets: string[] = [];
  const flush = (key: string) => {
    if (!bullets.length) return;
    blocks.push(
      <ul key={key}>
        {bullets.map((b, i) => (
          <li key={i}>{inline(b, `${key}-${i}`)}</li>
        ))}
      </ul>,
    );
    bullets = [];
  };
  text.split('\n').forEach((line, i) => {
    const bullet = line.match(/^\s*[-*•]\s+(.*)$/);
    if (bullet) return void bullets.push(bullet[1]);
    flush(`ul-${i}`);
    if (line.trim()) blocks.push(<p key={`p-${i}`}>{inline(line, `p-${i}`)}</p>);
  });
  flush('ul-end');
  return (
    <div className={`ai-rich ${streaming ? 'is-streaming' : ''}`}>
      {blocks}
    </div>
  );
});

// Half a link, or a **bold** not closed yet, at the end of a text still coming in.
const soFar = (text: string) => {
  const whole = text.replace(/\[([^\]]*)(\]\([^)]*|\])?$/, '$1').replace(/\*+$/, '');
  return (whole.match(/\*\*/g)?.length ?? 0) % 2 ? `${whole}**` : whole;
};

/** An answer on its way. It comes in pieces of a sentence or more and is written
    out evenly, a little faster the more there is to catch up on. */
const Writing: React.FC<{ text: string; more: boolean; onGrow: () => void; onDone: () => void }> = ({ text, more, onGrow, onDone }) => {
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(0);
  const left = text.length - shown;
  useEffect(() => {
    onGrow();
    if (left <= 0) {
      if (!more) onDone();
      return;
    }
    if (reduce || document.hidden) {
      setShown(text.length);
      return;
    }
    const frame = requestAnimationFrame(() => setShown((n) => n + Math.max(1, Math.ceil((text.length - n) / 18))));
    return () => cancelAnimationFrame(frame);
  }, [left, text, more, reduce, onGrow, onDone]);
  return <Rich text={soFar(text.slice(0, shown))} streaming />;
};

/** It says hello, and something else when it is touched. */
const Hello: React.FC = () => {
  const [says, setSays] = useState<string | null>(null);
  return (
    <div className="ai-hello">
      <AiPet name={ASSISTANT} onSay={setSays} />
      <p>{says ?? <>{greeting()} I’m <em>{ASSISTANT}.</em> What would you like to know?</>}</p>
    </div>
  );
};

const CopyButton: React.FC<{ text: string }> = ({ text }) => {
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!done) return;
    const t = window.setTimeout(() => setDone(false), 1600);
    return () => window.clearTimeout(t);
  }, [done]);
  return (
    <button
      type="button"
      className={`ai-act ${done ? 'is-done' : ''}`}
      onClick={() => {
        navigator.clipboard?.writeText(text).then(() => setDone(true), () => undefined);
      }}
      aria-label={done ? 'Copied' : 'Copy answer'}
      data-tip={done ? 'Copied' : 'Copy'}
    >
      {done ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
      <span>{done ? 'Copied' : 'Copy'}</span>
    </button>
  );
};

// ── "Message Ayush": name, email and message, sent by email (EmailJS).
const MessageForm: React.FC<{
  transcript: string;
  onCancel: () => void;
  onSent: (who: { name: string; email: string }) => void;
}> = ({ transcript, onCancel, onSent }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [topic, setTopic] = useState('');
  const [withChat, setWithChat] = useState(Boolean(transcript));
  const [status, setStatus] = useState<'idle' | 'sending' | 'error'>('idle');
  const [touched, setTouched] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const t = window.setTimeout(() => nameRef.current?.focus({ preventScroll: true }), 80);
    return () => window.clearTimeout(t);
  }, []);

  const errors = {
    name: !name.trim() ? 'Please add your name.' : '',
    email: !email.trim() ? 'Please add your email.' : !EMAIL_RE.test(email.trim()) ? "That email doesn't look right." : '',
    message: message.trim().length < 5 ? 'Please write a short message.' : '',
  };
  const valid = !errors.name && !errors.email && !errors.message;
  const subject = `${topic ? `${topic}: message` : 'Message'} via the portfolio assistant`;
  const body = () => (withChat && transcript ? `${message.trim()}\n\n---\nTheir chat with the portfolio assistant:\n${transcript}` : message.trim());

  const submit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setTouched(true);
    if (!valid || status === 'sending') return;
    setStatus('sending');
    try {
      await sendContactEmail({ name: name.trim(), email: email.trim(), subject, message: body() });
      onSent({ name: name.trim(), email: email.trim() });
    } catch (err) {
      console.error('Assistant message failed to send', err);
      setStatus('error');
    }
  };

  const mailto = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(`${body()}\n\n${name.trim()}`)}`;
  const show = (k: keyof typeof errors) => touched && errors[k];

  return (
    <form className="ai-form" onSubmit={submit} noValidate aria-label="Leave Ayush a message">
      <div className="ai-form__head">
        <p className="ai-form__title">Leave Ayush <em>a message.</em></p>
        <p className="ai-form__sub">It goes straight to his inbox. He usually replies within 24 hours.</p>
      </div>

      <fieldset className="ai-topics">
        <legend className="ai-field__label">What is it about?</legend>
        {TOPICS.map((name) => (
          <GlassButton key={name} size="sm" aria-pressed={topic === name} onClick={() => setTopic((now) => (now === name ? '' : name))}>{name}</GlassButton>
        ))}
      </fieldset>
      <div className="ai-form__pair">
        <label className={`ai-field ${show('name') ? 'is-invalid' : ''}`}>
          <span className="ai-field__label">Your name</span>
          <input ref={nameRef} type="text" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder="Full name" />
          {show('name') && <span className="ai-field__err">{errors.name}</span>}
        </label>
        <label className={`ai-field ${show('email') ? 'is-invalid' : ''}`}>
          <span className="ai-field__label">Your email</span>
          <input type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={120} placeholder="you@example.com" />
          {show('email') && <span className="ai-field__err">{errors.email}</span>}
        </label>
      </div>
      <label className={`ai-field ${show('message') ? 'is-invalid' : ''}`}>
        <span className="ai-field__label">Message</span>
        <textarea rows={5} value={message} onChange={(e) => setMessage(e.target.value)} maxLength={1500} placeholder="A job, a project, or just hello…" />
        {show('message') && <span className="ai-field__err">{errors.message}</span>}
      </label>
      {transcript && (
        <label className="ai-check">
          <input type="checkbox" checked={withChat} onChange={(e) => setWithChat(e.target.checked)} />
          <span className="ai-check__box" aria-hidden="true">
            <Check className="w-3 h-3" strokeWidth={3} />
          </span>
          Include this chat, so he sees what you asked
        </label>
      )}

      {status === 'error' && (
        <p className="ai-form__error" role="alert">
          Sorry, it couldn&rsquo;t be sent just now. Try again, or{' '}
          <a href={mailto}>send it from your email app</a>.
        </p>
      )}

      <div className="ai-form__actions">
        <GlassButton icon={<ArrowLeft />} does="left" onClick={onCancel} disabled={status === 'sending'}>Chat</GlassButton>
        <GlassButton type="submit" icon={status === 'sending' ? <span className="ai-spin" /> : <Send />} does="out" className="ai-form__send" disabled={status === 'sending'}>
          {status === 'sending' ? 'Sending…' : status === 'error' ? 'Try again' : 'Send to Ayush'}
        </GlassButton>
      </div>
    </form>
  );
};

export const AssistantBot: React.FC<{ hidden?: boolean }> = ({ hidden = false }) => {
  const reduce = useReducedMotion();
  const narrow = useNarrow();
  const [open, setOpen] = useState(false);
  const [turns, setTurns] = useState<Turn[]>(load);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [nudge, setNudge] = useState<SectionId | null>(null);
  const section = useActiveSection();
  const [geo, setGeo] = useState<Geo | null>(null);
  const [writing, setWriting] = useState(false);
  // The last answer is still being written out, though all of it may be here.
  const [typing, setTyping] = useState(false);
  const [wide, setWide] = useState(false);
  // What it says when it is touched.
  const [says, setSays] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  // The launcher rises in once, after the splash; later it only morphs.
  const dockShown = useRef(false);
  useEffect(() => {
    if (!hidden) dockShown.current = true;
  }, [hidden]);

  // Like the scroll dial, the launcher steps aside (fades, .is-tucked) while it
  // sits on a main control marked data-dial-avoid: on phones it would cover
  // the hero's "See my projects" button on the first screen. Opacity only, so
  // its box never moves; it comes back once the page scrolls on, or on focus.
  useEffect(() => {
    if (open || hidden) return undefined;
    const el = launcherRef.current;
    const dock = el?.closest<HTMLElement>('.ai-dock');
    if (!el || !dock) return undefined;
    const { measure, stop } = watchCovering(el, (covering) => dock.classList.toggle('is-tucked', covering));
    const again = () => measure();
    // The launcher has only begun to rise in, and is measured where it will be.
    measure(new DOMMatrix(getComputedStyle(dock).transform).f);
    // The hero's buttons rise in after the splash; measure again once they settle.
    const late = window.setTimeout(again, 1400);
    window.addEventListener('resize', again);
    return () => {
      window.clearTimeout(late);
      window.removeEventListener('resize', again);
      stop();
      dock.classList.remove('is-tucked');
    };
  }, [open, hidden]);

  useEffect(() => {
    try {
      sessionStorage.setItem(STORE_KEY, JSON.stringify(turns.filter((t) => !t.error)));
    } catch {
      /* private mode: the chat just isn't kept */
    }
  }, [turns]);

  // It speaks up a few seconds after the site appears, then once more in each
  // of OFFER_IN when the visitor stays there: a question that fits what they
  // are looking at. Dismissed or used once, it keeps quiet for the visit.
  const offered = useRef(new Set<SectionId>());
  const quiet = useRef(false);
  const keepQuiet = useCallback(() => {
    quiet.current = true;
    setNudge(null);
    try {
      sessionStorage.setItem(NUDGE_KEY, '1');
    } catch {
      /* private mode */
    }
  }, []);
  useEffect(() => {
    try {
      quiet.current = quiet.current || sessionStorage.getItem(NUDGE_KEY) === '1';
    } catch {
      /* private mode */
    }
    // Not at the end of the page: there it would lie over the footer's controls.
    if (hidden || open || quiet.current || turns.length || section === 'contact' || offered.current.has(section)) return;
    const firstTime = offered.current.size === 0;
    if (!firstTime && !OFFER_IN.includes(section)) return;
    const show = window.setTimeout(() => {
      offered.current.add(section);
      setNudge(section);
    }, firstTime ? 4200 : 2600);
    return () => window.clearTimeout(show);
  }, [hidden, open, section, turns.length]);
  // It goes with the section it was about.
  useEffect(() => setNudge((now) => (now === section ? now : null)), [section]);
  useEffect(() => {
    if (!nudge) return;
    const hide = window.setTimeout(() => setNudge(null), 7500);
    return () => window.clearTimeout(hide);
  }, [nudge]);

  // Newest message in view. An answer that grows keeps its end on screen, unless
  // the reader has scrolled up to something else.
  const count = turns.length;
  const settled = !busy && !typing;
  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: reduce ? 'auto' : 'smooth' });
  }, [count, settled, open, writing, reduce]);
  const follow = useCallback(() => {
    const el = listRef.current;
    if (el && el.scrollHeight - el.scrollTop - el.clientHeight < 140) el.scrollTop = el.scrollHeight;
  }, []);
  const written = useCallback(() => setTyping(false), []);

  const openPanel = useCallback(() => {
    keepQuiet();
    const el = launcherRef.current;
    if (el) {
      const r = el.getBoundingClientRect();
      const v = viewport();
      const from = { w: r.width, h: r.height, r: v.w - r.right, b: v.h - r.bottom };
      setGeo({ from, to: panelBox(from, narrow, wide) });
    }
    setOpen(true);
  }, [narrow, wide, keepQuiet]);

  // Keep the open panel fitted to the window.
  useEffect(() => {
    if (!open) return;
    const onResize = () => setGeo((g) => (g ? { ...g, to: panelBox(g.from, window.matchMedia(NARROW).matches, wide) } : g));
    onResize();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [open, wide]);

  const close = useCallback(() => {
    setOpen(false);
    window.setTimeout(() => launcherRef.current?.focus({ preventScroll: true }), 60);
  }, []);

  // Focus the input once the panel has opened; Esc closes it.
  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => inputRef.current?.focus({ preventScroll: true }), reduce ? 40 : 420);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, close, reduce]);

  // Phones: the full-screen panel owns scrolling while it is open.
  useEffect(() => {
    if (!open || !narrow) return;
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = prev;
    };
  }, [open, narrow]);

  useEffect(() => () => abortRef.current?.abort(), []);

  const ask = useCallback(
    async (raw: string) => {
      const text = raw.trim().slice(0, MAX_CHARS);
      if (!text || busy) return;
      setDraft('');
      const kept = turns.filter((t) => !t.error);
      const history = [...kept.filter((t) => !t.sent), { role: 'user' as const, text }];
      setTurns([...kept, { role: 'user', text }, { role: 'model', text: '' }]);
      setBusy(true);
      setTyping(true);
      const controller = new AbortController();
      abortRef.current = controller;
      const setReply = (reply: string, error = false) =>
        setTurns((all) => [...all.slice(0, -1), { role: 'model', text: reply, error }]);
      try {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ messages: history.map(({ role, text: t }) => ({ role, text: t })) }),
          signal: controller.signal,
        });
        if (!res.ok || !res.body) {
          const msg = (await res.text().catch(() => '')).slice(0, 200);
          throw new Error(msg || 'The assistant is unavailable right now.');
        }
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let reply = '';
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          reply += decoder.decode(value, { stream: true });
          setReply(reply);
        }
        // Any bytes of a character split across the last two chunks.
        const tail = decoder.decode();
        if (tail) setReply((reply += tail));
        if (!reply.trim()) throw new Error('No answer came back. Please try again.');
      } catch (error) {
        if (controller.signal.aborted) return;
        setTyping(false);
        setReply(error instanceof Error && error.message ? error.message : 'Something went wrong. Please try again.', true);
      } finally {
        setBusy(false);
        abortRef.current = null;
      }
    },
    [busy, turns],
  );

  // Stopped: what is written so far stays; a question without an answer goes
  // back into the field, unless something new has been written there.
  const stop = () => {
    abortRef.current?.abort();
    setBusy(false);
    setTyping(false);
    const answer = turns[turns.length - 1];
    if (answer?.role !== 'model' || answer.text) return;
    setDraft((now) => (now.trim() ? now : turns[turns.length - 2]?.text ?? ''));
    setTurns(turns.slice(0, -2));
  };
  const reset = () => {
    abortRef.current?.abort();
    setBusy(false);
    setTyping(false);
    setWriting(false);
    setTurns([]);
    inputRef.current?.focus();
  };

  const openForm = () => setWriting(true);
  const showChat = () => {
    setWriting(false);
    window.setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 60);
  };

  // Called from somewhere else on the page.
  const answerCall = useRef<Parameters<typeof onAskAssistant>[0]>(() => undefined);
  answerCall.current = ({ question, write }) => {
    if (!open) openPanel();
    setWriting(Boolean(write));
    if (!question) return;
    // One question at a time: while an answer is on its way the next one waits
    // in the field.
    if (busy) setDraft(question);
    else void ask(question);
  };
  useEffect(() => onAskAssistant((call) => answerCall.current(call)), []);

  // On phones the panel covers the page, so it closes first.
  const goToProject = (id: string) => {
    if (narrow) close();
    window.setTimeout(() => showProject(id), narrow ? 420 : 0);
  };

  const transcript = turns
    .filter((t) => !t.error && !t.sent && t.text)
    .map((t) => `${t.role === 'user' ? 'Visitor' : 'Assistant'}: ${t.text}`)
    .join('\n')
    .slice(-3000);

  const last = turns[turns.length - 1];
  const lastUser = [...turns].reverse().find((t) => t.role === 'user');
  const showRetry = !busy && last?.error && lastUser;
  const asked = new Set(turns.filter((t) => t.role === 'user').map((t) => t.text));
  const answered = settled && !writing && last?.role === 'model' && !last.error && !last.sent && Boolean(last.text);
  // After an answer about a project: its parts first, then a general question.
  const deeper = answered ? partsOf(lastUser?.text).filter((s) => !asked.has(s.q)).slice(0, 3) : [];
  const general = answered ? SUGGESTIONS.filter((s) => !asked.has(s.q)).map(({ q }) => ({ q, label: q })) : [];
  const followUps = [...deeper, ...general.slice(0, deeper.length ? 1 : 3)];
  // The question about the section on screen comes first.
  const here = SECTION_ASK[section];
  const starters = [...SUGGESTIONS].sort((a, b) => Number(b.q === here.question) - Number(a.q === here.question)).slice(0, 5);
  // The model is told to point to the "Message Ayush" button; put it right there.
  const offerMessage = answered && /message ayush/i.test(last.text);
  const streamingIndex = typing && last?.role === 'model' && last.text ? turns.length - 1 : -1;

  const morph = !reduce && geo;
  const shape = (b: Box, round: number) => ({ width: b.w, height: b.h, right: b.r, bottom: b.b, borderRadius: round });
  const fadeIn = reduce
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : {
        initial: { opacity: 0, filter: 'blur(6px)' },
        animate: { opacity: 1, filter: 'blur(0px)', transition: { delay: 0.12, duration: 0.28 } },
        exit: { opacity: 0, filter: 'blur(6px)', transition: { duration: 0.12 } },
      };

  return (
    <AnimatePresence initial={false} mode="wait">
      {!open && !hidden && (
        <motion.div
          key="launch"
          className="ai-dock"
          initial={dockShown.current ? false : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, transition: { duration: 0 } }}
          transition={{ duration: 0.35 }}
        >
          <AnimatePresence>
            {nudge && (
              <motion.div
                className="ai-nudge"
                role="status"
                initial={{ opacity: 0, transform: 'translateY(8px) scale(0.96)' }}
                animate={{ opacity: 1, transform: 'translateY(0px) scale(1)' }}
                exit={{ opacity: 0, transform: 'translateY(6px) scale(0.97)' }}
                transition={{ type: 'spring', stiffness: 360, damping: 28 }}
              >
                <button type="button" className="ai-nudge__body" onClick={() => answerCall.current({ question: SECTION_ASK[nudge].question })}>
                  <span className="ai-nudge__kicker">You could ask</span>
                  {SECTION_ASK[nudge].question}
                </button>
                <CloseButton size="sm" className="ai-nudge__close" label="Dismiss" onClick={keepQuiet} />
              </motion.div>
            )}
          </AnimatePresence>

          <div className="ai-dock__pill">
            <button
              ref={launcherRef}
              type="button"
              className="Btn gb ai-launch"
              onClick={openPanel}
              aria-label={`Ask ${ASSISTANT}, the AI assistant, about Ayush`}
              aria-haspopup="dialog"
              aria-expanded={false}
            >
              <span className="BG" aria-hidden="true" />
              <span className="ai-launch__edge" aria-hidden="true"><span className="ai-launch__beam" /></span>
              <motion.span className="svgContainer" {...fadeIn}>
                <span className="gb__icon ai-launch__seat" aria-hidden="true"><AiFace lively /></span>
                <span className="ai-launch__text">
                  <span className="ai-launch__label">
                    <AnimatePresence mode="popLayout" initial={false}>
                      <motion.span
                        key={here.label}
                        initial={{ transform: 'translateY(110%)', opacity: 0 }}
                        animate={{ transform: 'translateY(0%)', opacity: 1 }}
                        exit={{ transform: 'translateY(-110%)', opacity: 0 }}
                        transition={{ duration: reduce ? 0 : 0.45, ease: EASE_OUT }}
                      >
                        {here.label}
                      </motion.span>
                    </AnimatePresence>
                  </span>
                  <span className="ai-launch__meta">
                    <span className="ai-launch__dot" aria-hidden="true" />
                    {ASSISTANT}, the AI
                  </span>
                </span>
                <span className="ai-launch__bars" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                  <i />
                </span>
              </motion.span>
            </button>
            {/* Goes out from the pill once, each time another section comes up */}
            <span key={section} className="ai-dock__ring" aria-hidden="true" />
          </div>
        </motion.div>
      )}

      {open && (
        <motion.section
          key="panel"
          className={`ai-panel ${morph ? 'is-morph' : ''} ${wide ? 'is-wide' : ''}`}
          role="dialog"
          aria-modal={narrow ? true : undefined}
          aria-label={`${ASSISTANT}, the AI assistant`}
          {...(morph
            ? {
                initial: shape(geo.from, LAUNCH_ROUND),
                animate: { ...shape(geo.to, narrow ? 0 : 20), transition: MORPH },
                exit: { ...shape(geo.from, LAUNCH_ROUND), transition: { type: 'spring', bounce: 0, duration: 0.38 } },
              }
            : { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } })}
        >
          <motion.div className="ai-panel__inner" style={morph ? { width: geo.to.w, height: geo.to.h } : undefined} {...fadeIn}>
            <div className="ai-head">
              <AiPet name={ASSISTANT} onSay={setSays} mood={streamingIndex >= 0 ? 'talking' : busy ? 'thinking' : undefined} />
              <div className="min-w-0 flex-1">
                <p className="ai-head__title">{ASSISTANT}<AiTag /></p>
                <p className="ai-head__sub" aria-live="polite">
                  <span className={`ai-head__dot ${busy ? 'is-busy' : ''}`} aria-hidden="true" />
                  {says ?? (busy ? <span className="ai-shimmer">Thinking…</span> : 'Ayush’s little AI assistant')}
                </p>
              </div>
              {/* One group of tiles, the close button last, clear of the corner bracket. */}
              <div className="ai-head__actions">
                {turns.length > 0 && !writing && (
                  <LockButton size="sm" data-does="turn" onClick={reset} aria-label="Start a new chat" data-tip="New chat"><Plus aria-hidden="true" /></LockButton>
                )}
                {!narrow && (
                  <LockButton size="sm" onClick={() => setWide((was) => !was)} aria-label={wide ? 'Smaller window' : 'Larger window'} data-tip={wide ? 'Smaller' : 'Larger'}>
                    {wide ? <Minimize2 aria-hidden="true" /> : <Maximize2 aria-hidden="true" />}
                  </LockButton>
                )}
                <CloseButton size="sm" label="Close the assistant" tip="Close" delay={0.25} onClick={close} />
              </div>
            </div>

            {/* Two ways in: an answer now, or a message to Ayush himself */}
            <div className="ai-tabs" role="group" aria-label={`Ask ${ASSISTANT} or write to Ayush`}>
              <GlassButton icon={<AiFace />} aria-pressed={!writing} onClick={showChat}>Ask {ASSISTANT}</GlassButton>
              <GlassButton icon={<Mail />} aria-pressed={writing} onClick={openForm}>Send a message</GlassButton>
            </div>

            <div ref={listRef} hidden={writing} className="ai-list" role="log" aria-live="polite" aria-busy={busy}>
              {turns.length === 0 && (
                <div className="ai-intro">
                  <Hello />
                  <p className="ai-intro__text">I am Ayush’s AI assistant. Ask about his work, projects, skills, education or how to reach him. Every answer comes from this portfolio.</p>
                  <ul className="ai-asks">
                    {starters.map(({ q, Icon }, i) => (
                      <motion.li key={q} initial={reduce ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 + i * 0.05, duration: 0.4, ease: EASE_OUT }}>
                        <button type="button" onClick={() => ask(q)} data-here={q === here.question || undefined}>
                          <span className="ai-asks__icon"><GlassIcon><Icon /></GlassIcon></span>
                          <span className="ai-asks__q">
                            {q === here.question && <small>About this section</small>}
                            {q}
                          </span>
                          <ArrowUpRight className="ai-asks__go" aria-hidden="true" />
                        </button>
                      </motion.li>
                    ))}
                  </ul>
                </div>
              )}

              {turns.map((t, i) =>
                t.sent ? (
                  <motion.div key={i} className="ai-row is-bot" initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
                    <AiTile size="1.95rem" mood="happy" />
                    <div className="ai-sent" role="status">
                      <p className="ai-sent__title">
                        <CheckCircle2 className="w-4 h-4" aria-hidden="true" /> Message sent
                      </p>
                      <p className="ai-sent__text">
                        Thanks, {firstName(t.sent.name)}. Ayush has your message and will reply to <strong>{t.sent.email}</strong>, usually within 24 hours.
                      </p>
                    </div>
                  </motion.div>
                ) : t.role === 'user' ? (
                  <motion.div
                    key={i}
                    className="ai-row is-me"
                    initial={reduce ? false : { opacity: 0, y: 10, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  >
                    <div className="ai-msg ai-msg--me">{t.text}</div>
                  </motion.div>
                ) : (
                  <motion.div key={i} className="ai-row is-bot" initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
                    <AiTile size="1.95rem" mood={!t.text ? 'thinking' : i === streamingIndex ? 'talking' : undefined} />
                    <div className={`ai-msg ai-msg--bot ${t.error ? 'is-error' : ''}`}>
                      {!t.text ? (
                        <span className="ai-thinking" aria-label="Thinking">
                          <span className="ai-shimmer">Thinking</span>
                          <span className="ai-thinking__dots">
                            <i />
                            <i />
                            <i />
                          </span>
                        </span>
                      ) : i === streamingIndex ? (
                        <Writing text={t.text} more={busy} onGrow={follow} onDone={written} />
                      ) : (
                        <Rich text={t.text} />
                      )}
                      {t.text && !t.error && i !== streamingIndex && (
                        <>
                          <Named text={t.text} onGo={goToProject} />
                          <div className="ai-msg__acts">
                            <CopyButton text={t.text} />
                          </div>
                        </>
                      )}
                    </div>
                  </motion.div>
                ),
              )}

              {showRetry && (
                <GlassButton size="sm" className="ai-retry" icon={<RotateCcw />} does="turn" onClick={() => ask(lastUser!.text)}>Try again</GlassButton>
              )}

              {offerMessage && (
                <motion.div className="ai-offer" initial={reduce ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
                  <GlassButton icon={<Mail />} onClick={openForm}>Message Ayush</GlassButton>
                </motion.div>
              )}

              {answered && (
                <motion.div className="ai-next" initial={reduce ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
                  <span className="ai-next__label">Ask next</span>
                  <div className="ai-next__row">
                    {followUps.map(({ q, label }) => (
                      <GlassButton key={q} size="sm" onClick={() => ask(q)}>{label}</GlassButton>
                    ))}
                    {!offerMessage && (
                      <GlassButton size="sm" icon={<Mail />} onClick={openForm}>Leave a message</GlassButton>
                    )}
                  </div>
                </motion.div>
              )}

            </div>

            {writing && (
              <motion.div className="ai-write" initial={reduce ? false : { opacity: 0, x: 18 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.3, ease: EASE_OUT }}>
                <MessageForm
                  transcript={transcript}
                  onCancel={showChat}
                  onSent={(who) => {
                    setWriting(false);
                    setTurns((all) => [...all.filter((turn) => !turn.error), { role: 'model', text: 'Message sent', sent: who }]);
                  }}
                />
              </motion.div>
            )}

            {!writing && (
            <form
              className="ai-compose"
              onSubmit={(e) => {
                e.preventDefault();
                ask(draft);
              }}
            >
              <textarea
                ref={inputRef}
                className="ai-compose__input"
                rows={1}
                value={draft}
                maxLength={MAX_CHARS}
                placeholder={turns.length ? 'Ask a follow-up…' : 'Ask me anything about Ayush…'}
                aria-label="Your question"
                aria-describedby="ai-compose-hint"
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    ask(draft);
                  }
                }}
              />
              <div className="ai-compose__bar">
                <span id="ai-compose-hint" className="ai-compose__hint">
                  {draft.length > MAX_CHARS - 150 ? `${draft.length} of ${MAX_CHARS}` : <span><kbd>Enter</kbd> to send, <kbd>Shift</kbd> + <kbd>Enter</kbd> for a new line</span>}
                </span>
                <SendButton state={busy ? 'busy' : draft.trim() ? 'ready' : 'empty'} onStop={stop} />
              </div>
            </form>
            )}
            <p className="ai-foot">
              {ASSISTANT} is an AI and can make mistakes.{' '}
              {writing ? (
                'Your message is sent by email.'
              ) : (
                <>
                  Need a personal reply?{' '}
                  <button type="button" className="ai-foot__link" onClick={openForm}>
                    Message Ayush
                  </button>
                </>
              )}
            </p>
          </motion.div>
        </motion.section>
      )}
    </AnimatePresence>
  );
};
