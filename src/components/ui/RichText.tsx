import React, { memo, useEffect, useState } from 'react';
import { useReducedMotion } from 'framer-motion';

// The AI's answers, in the chat (AssistantBot.tsx) and in the bubble on the page
// (ChikuGuide.tsx).

// A small, safe renderer for the replies: **bold**, [links](url), bare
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

export const Rich = memo<{ text: string; streaming?: boolean }>(({ text, streaming }) => {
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
Rich.displayName = 'Rich';

// Half a link, or a **bold** not closed yet, at the end of a text still coming in.
const soFar = (text: string) => {
  const whole = text.replace(/\[([^\]]*)(\]\([^)]*|\])?$/, '$1').replace(/\*+$/, '');
  return (whole.match(/\*\*/g)?.length ?? 0) % 2 ? `${whole}**` : whole;
};

/** An answer on its way. It comes in pieces of a sentence or more and is written
    out evenly, a little faster the more there is to catch up on. */
export const Writing: React.FC<{ text: string; more: boolean; onGrow?: () => void; onDone: () => void }> = ({ text, more, onGrow, onDone }) => {
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(0);
  const left = text.length - shown;
  useEffect(() => {
    onGrow?.();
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
