import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowUp, ArrowUpRight, Briefcase, Check, CheckCircle2, Copy, Layers, Mail, Plus, RotateCcw, Send, Sparkles, UserCheck, X, Bot } from 'lucide-react';
import { ARMark } from '@/components/ui/BrandMark';
import { CloseButton } from '@/components/ui/CloseButton';
import { LockButton } from '@/components/ui/LockButton';
import { sendContactEmail } from '@/lib/sendEmail';

// Portfolio assistant: a chat that answers questions about Ayush from the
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
// "Message Ayush": visitors can leave their name, email and message right in
// the chat (optionally with the chat attached). It goes out through EmailJS
// with the same template as the Contact section (src/lib/sendEmail.ts).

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
const panelBox = (from: Box, narrow: boolean): Box => {
  const v = viewport();
  return narrow ? { w: v.w, h: v.h, r: 0, b: 0 } : { w: Math.min(410, v.w - 32), h: Math.min(660, v.h - 100), r: from.r, b: from.b };
};

const SUGGESTIONS: { q: string; Icon: React.ComponentType<{ className?: string }> }[] = [
  { q: 'What does Ayush do at aNquest Media?', Icon: Briefcase },
  { q: 'Which AI projects has he built?', Icon: Bot },
  { q: 'What is his tech stack?', Icon: Layers },
  { q: 'Is he open to new roles?', Icon: UserCheck },
  { q: 'How can I contact him?', Icon: Mail },
];

const load = (): Turn[] => {
  try {
    const raw = sessionStorage.getItem(STORE_KEY);
    const turns = raw ? (JSON.parse(raw) as Turn[]) : [];
    return Array.isArray(turns) ? turns.filter((t) => !t.error && t.text) : [];
  } catch {
    return [];
  }
};

const useNarrow = () => {
  const query = '(max-width: 639px)';
  const [narrow, setNarrow] = useState(() => typeof window !== 'undefined' && window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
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

const Rich: React.FC<{ text: string; streaming?: boolean }> = ({ text, streaming }) => {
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
  const body = () => (withChat && transcript ? `${message.trim()}\n\n---\nTheir chat with the portfolio assistant:\n${transcript}` : message.trim());

  const submit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setTouched(true);
    if (!valid || status === 'sending') return;
    setStatus('sending');
    try {
      await sendContactEmail({ name: name.trim(), email: email.trim(), subject: 'Message via the portfolio assistant', message: body() });
      onSent({ name: name.trim(), email: email.trim() });
    } catch (err) {
      console.error('Assistant message failed to send', err);
      setStatus('error');
    }
  };

  const mailto = `mailto:${EMAIL}?subject=${encodeURIComponent('Message via the portfolio assistant')}&body=${encodeURIComponent(`${body()}\n\n${name.trim()}`)}`;
  const show = (k: keyof typeof errors) => touched && errors[k];

  return (
    <form className="ai-form" onSubmit={submit} noValidate aria-label="Leave Ayush a message">
      <div className="ai-form__head">
        <span className="ai-form__icon" aria-hidden="true">
          <Mail className="w-4 h-4" />
        </span>
        <div className="min-w-0">
          <p className="ai-form__title">Leave Ayush a message</p>
          <p className="ai-form__sub">It goes straight to his inbox. He usually replies within 24 hours.</p>
        </div>
      </div>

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
      <label className={`ai-field ${show('message') ? 'is-invalid' : ''}`}>
        <span className="ai-field__label">Message</span>
        <textarea rows={3} value={message} onChange={(e) => setMessage(e.target.value)} maxLength={1500} placeholder="A job, a project, or just hello…" />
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
        <button type="button" className="ai-btn ai-btn--ghost" onClick={onCancel} disabled={status === 'sending'}>
          Cancel
        </button>
        <button type="submit" className="ai-btn ai-btn--primary" disabled={status === 'sending'}>
          {status === 'sending' ? (
            <>
              <span className="ai-spin" aria-hidden="true" /> Sending…
            </>
          ) : (
            <>
              <Send className="w-3.5 h-3.5" /> {status === 'error' ? 'Try again' : 'Send to Ayush'}
            </>
          )}
        </button>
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
  const [nudge, setNudge] = useState(false);
  const [geo, setGeo] = useState<Geo | null>(null);
  const [writing, setWriting] = useState(false);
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
    if (!el || !dock || !('IntersectionObserver' in window)) return undefined;
    // An observer whose root is shrunk to the launcher's box reports when a
    // marked control enters or leaves it, so scrolling reads no layout at all.
    // The box is measured again on resize and once the entrance has settled.
    const covered = new Set<Element>();
    let observer: IntersectionObserver | null = null;
    const watch = () => {
      observer?.disconnect();
      covered.clear();
      const r = el.getBoundingClientRect();
      if (!r.width) return;
      const vw = document.documentElement.clientWidth;
      const vh = window.innerHeight;
      const px = (n: number) => `${-Math.max(0, Math.round(n))}px`;
      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.intersectionRatio > 0) covered.add(entry.target);
            else covered.delete(entry.target);
          }
          dock.classList.toggle('is-tucked', covered.size > 0);
        },
        // 0.001 also reports a control that first touched the edge moving in.
        { rootMargin: `${px(r.top)} ${px(vw - r.right)} ${px(vh - r.bottom)} ${px(r.left)}`, threshold: [0, 0.001] },
      );
      document.querySelectorAll('[data-dial-avoid]').forEach((node) => observer?.observe(node));
    };
    watch();
    // The hero's buttons rise in after the splash; measure again once they settle.
    const late = window.setTimeout(watch, 1400);
    window.addEventListener('resize', watch);
    return () => {
      window.clearTimeout(late);
      window.removeEventListener('resize', watch);
      observer?.disconnect();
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

  // One gentle hint per visit, a few seconds after the site appears.
  useEffect(() => {
    if (hidden || open) return;
    let seen = false;
    try {
      seen = sessionStorage.getItem(NUDGE_KEY) === '1';
    } catch {
      /* ignore */
    }
    if (seen || turns.length) return;
    const show = window.setTimeout(() => setNudge(true), 4200);
    const hide = window.setTimeout(() => setNudge(false), 4200 + 7000);
    return () => {
      window.clearTimeout(show);
      window.clearTimeout(hide);
    };
  }, [hidden, open, turns.length]);

  useEffect(() => {
    if (!nudge) return;
    try {
      sessionStorage.setItem(NUDGE_KEY, '1');
    } catch {
      /* ignore */
    }
  }, [nudge]);

  // Newest message in view.
  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: reduce ? 'auto' : 'smooth' });
  }, [turns, busy, open, reduce]);

  const openPanel = useCallback(() => {
    setNudge(false);
    const el = launcherRef.current;
    if (el) {
      const r = el.getBoundingClientRect();
      const v = viewport();
      const from = { w: r.width, h: r.height, r: v.w - r.right, b: v.h - r.bottom };
      setGeo({ from, to: panelBox(from, narrow) });
    }
    setOpen(true);
  }, [narrow]);

  // Keep the open panel fitted to the window.
  useEffect(() => {
    if (!open) return;
    const onResize = () => setGeo((g) => (g ? { ...g, to: panelBox(g.from, window.matchMedia('(max-width: 639px)').matches) } : g));
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [open]);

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
        setReply(error instanceof Error && error.message ? error.message : 'Something went wrong. Please try again.', true);
      } finally {
        setBusy(false);
        abortRef.current = null;
      }
    },
    [busy, turns],
  );

  const reset = () => {
    abortRef.current?.abort();
    setBusy(false);
    setWriting(false);
    setTurns([]);
    inputRef.current?.focus();
  };

  const openForm = () => {
    setWriting(true);
    window.setTimeout(() => {
      const el = listRef.current;
      if (el) el.scrollTo({ top: el.scrollHeight, behavior: reduce ? 'auto' : 'smooth' });
    }, 60);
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
  const answered = !busy && !writing && last?.role === 'model' && !last.error && !last.sent && Boolean(last.text);
  const followUps = answered ? SUGGESTIONS.filter((s) => !asked.has(s.q)).slice(0, 3) : [];
  // The model is told to point to the "Message Ayush" button; put it right there.
  const offerMessage = answered && /message ayush/i.test(last.text);
  const streamingIndex = busy && last?.role === 'model' && last.text ? turns.length - 1 : -1;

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
                initial={{ opacity: 0, y: 8, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.97 }}
                transition={{ type: 'spring', stiffness: 360, damping: 28 }}
              >
                <button type="button" className="ai-nudge__body" onClick={openPanel}>
                  <span className="ai-nudge__kicker">Portfolio assistant</span>
                  Got a question? Ask me about Ayush&rsquo;s work.
                </button>
                <button type="button" className="ai-nudge__close" onClick={() => setNudge(false)} aria-label="Dismiss">
                  <X className="w-3 h-3" />
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          <motion.button
            ref={launcherRef}
            type="button"
            className="ai-launch"
            onClick={openPanel}
            whileTap={reduce ? undefined : { scale: 0.97 }}
            aria-label="Ask the portfolio assistant about Ayush"
            aria-haspopup="dialog"
            aria-expanded={false}
          >
            <motion.span className="ai-launch__inner" {...fadeIn}>
              <span className="ai-launch__icon" aria-hidden="true">
                <Sparkles className="w-[18px] h-[18px]" />
              </span>
              <span className="ai-launch__text">
                <span className="ai-launch__label">Ask about Ayush</span>
                <span className="ai-launch__meta">
                  <span className="ai-launch__dot" aria-hidden="true" />
                  AI assistant
                </span>
              </span>
              <span className="ai-launch__bars" aria-hidden="true">
                <i />
                <i />
                <i />
                <i />
              </span>
            </motion.span>
          </motion.button>
        </motion.div>
      )}

      {open && (
        <motion.section
          key="panel"
          className={`ai-panel ${morph ? 'is-morph' : ''}`}
          role="dialog"
          aria-modal={narrow ? true : undefined}
          aria-label="Portfolio assistant"
          {...(morph
            ? {
                initial: shape(geo.from, geo.from.h / 2),
                animate: { ...shape(geo.to, narrow ? 0 : 20), transition: MORPH },
                exit: { ...shape(geo.from, geo.from.h / 2), transition: { type: 'spring', bounce: 0, duration: 0.38 } },
              }
            : { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } })}
        >
          <motion.div className="ai-panel__inner" style={morph ? { width: geo.to.w, height: geo.to.h } : undefined} {...fadeIn}>
            <header className="ai-head">
              <span className={`ai-avatar ${busy ? 'is-busy' : ''}`} aria-hidden="true">
                <ARMark still />
              </span>
              <div className="min-w-0 flex-1">
                <p className="ai-head__title">Ask about Ayush</p>
                <p className="ai-head__sub" aria-live="polite">
                  <span className={`ai-head__dot ${busy ? 'is-busy' : ''}`} aria-hidden="true" />
                  {busy ? <span className="ai-shimmer">Thinking…</span> : 'Online · from this site'}
                </p>
              </div>
              {/* One group of tiles, the close button last, clear of the corner bracket. */}
              <div className="ai-head__actions">
                <LockButton size="sm" className="ai-icon-btn ai-icon-btn--mail" onClick={openForm} aria-label="Message Ayush" data-tip="Message Ayush" disabled={writing}>
                  <Mail className="w-4 h-4" aria-hidden="true" />
                </LockButton>
                {turns.length > 0 && (
                  <LockButton size="sm" className="ai-icon-btn ai-icon-btn--new" onClick={reset} aria-label="Start a new chat" data-tip="New chat">
                    <Plus className="w-4 h-4" aria-hidden="true" />
                  </LockButton>
                )}
                <CloseButton size="sm" label="Close the assistant" tip="Close" delay={0.25} onClick={close} />
              </div>
            </header>

            <div ref={listRef} className="ai-list" data-lenis-prevent role="log" aria-live="polite" aria-busy={busy}>
              {turns.length === 0 && !writing && (
                <div className="ai-intro">
                  <div className="ai-intro__mark" aria-hidden="true">
                    <span className="ai-intro__ring" />
                    <span className="ai-intro__ring is-2" />
                    <ARMark still />
                  </div>
                  <p className="ai-intro__hi">
                    Hi, I&rsquo;m Ayush&rsquo;s <em>assistant.</em>
                  </p>
                  <p className="ai-intro__text">Ask about his work, projects, skills, education or how to reach him. Every answer comes from this portfolio.</p>
                  {!writing && (
                    <motion.button
                      type="button"
                      className="ai-cta"
                      onClick={openForm}
                      initial={reduce ? false : { opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.18, duration: 0.3 }}
                    >
                      <span className="ai-cta__icon" aria-hidden="true">
                        <Mail className="w-4 h-4" />
                      </span>
                      <span className="ai-cta__text">
                        <span className="ai-cta__title">Leave Ayush a message</span>
                        <span className="ai-cta__sub">Your name, email and message go straight to his inbox.</span>
                      </span>
                      <ArrowUpRight className="ai-cta__go w-4 h-4" aria-hidden="true" />
                    </motion.button>
                  )}
                  <p className="ai-intro__label">Or try asking</p>
                  <ul className="ai-suggest">
                    {SUGGESTIONS.map(({ q, Icon }, i) => (
                      <motion.li key={q} initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.22 + i * 0.05, duration: 0.3 }}>
                        <button type="button" className="ai-suggest__btn" onClick={() => ask(q)}>
                          <span className="ai-suggest__icon" aria-hidden="true">
                            <Icon className="w-3.5 h-3.5" />
                          </span>
                          <span className="ai-suggest__q">{q}</span>
                          <ArrowUpRight className="ai-suggest__go w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </motion.li>
                    ))}
                  </ul>
                </div>
              )}

              {turns.map((t, i) =>
                t.sent ? (
                  <motion.div key={i} className="ai-row is-bot" initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
                    <span className="ai-row__mark" aria-hidden="true">
                      <ARMark still />
                    </span>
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
                    <span className="ai-row__mark" aria-hidden="true">
                      <ARMark still />
                    </span>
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
                      ) : (
                        <Rich text={t.text} streaming={i === streamingIndex} />
                      )}
                      {t.text && !t.error && i !== streamingIndex && (
                        <div className="ai-msg__acts">
                          <CopyButton text={t.text} />
                        </div>
                      )}
                    </div>
                  </motion.div>
                ),
              )}

              {showRetry && (
                <button type="button" className="ai-pill ai-pill--retry" onClick={() => ask(lastUser!.text)}>
                  <RotateCcw className="w-3.5 h-3.5" /> Try again
                </button>
              )}

              {offerMessage && (
                <motion.button
                  type="button"
                  className="ai-cta ai-cta--inline"
                  onClick={openForm}
                  initial={reduce ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                >
                  <span className="ai-cta__icon" aria-hidden="true">
                    <Mail className="w-4 h-4" />
                  </span>
                  <span className="ai-cta__text">
                    <span className="ai-cta__title">Message Ayush</span>
                    <span className="ai-cta__sub">Name, email and message, straight to his inbox.</span>
                  </span>
                  <ArrowUpRight className="ai-cta__go w-4 h-4" aria-hidden="true" />
                </motion.button>
              )}

              {answered && (
                <motion.div className="ai-next" initial={reduce ? false : { opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
                  <span className="ai-next__label">Ask next</span>
                  <div className="ai-next__row">
                    {followUps.map(({ q }) => (
                      <button key={q} type="button" className="ai-pill" onClick={() => ask(q)}>
                        {q}
                      </button>
                    ))}
                    {!offerMessage && (
                      <button type="button" className="ai-pill ai-pill--mail" onClick={openForm}>
                        <Mail className="w-3.5 h-3.5" aria-hidden="true" /> Leave a message
                      </button>
                    )}
                  </div>
                </motion.div>
              )}

              {writing && (
                <motion.div className="ai-row is-bot" initial={reduce ? false : { opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ type: 'spring', stiffness: 380, damping: 32 }}>
                  <span className="ai-row__mark" aria-hidden="true">
                    <ARMark still />
                  </span>
                  <MessageForm
                    transcript={transcript}
                    onCancel={() => {
                      setWriting(false);
                      inputRef.current?.focus({ preventScroll: true });
                    }}
                    onSent={(who) => {
                      setWriting(false);
                      setTurns((all) => [...all.filter((t) => !t.error), { role: 'model', text: 'Message sent', sent: who }]);
                    }}
                  />
                </motion.div>
              )}
            </div>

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
                placeholder="Ask anything about Ayush…"
                data-tip="Enter to send, Shift+Enter for a new line"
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
              {draft.length > MAX_CHARS - 150 && (
                <span className="ai-compose__count">
                  {draft.length}/{MAX_CHARS}
                </span>
              )}
              <span id="ai-compose-hint" className="sr-only">Enter to send, Shift+Enter for a new line</span>
              <button type="submit" className="ai-compose__send" disabled={busy || !draft.trim()} aria-label="Send" data-tip="Send (Enter)">
                <ArrowUp className="w-4 h-4" strokeWidth={2.5} />
              </button>
            </form>
            )}
            <p className="ai-foot">
              AI can make mistakes.{' '}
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
