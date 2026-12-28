import React, { useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowUp, ArrowUpRight } from 'lucide-react';
import { GlassButton } from '@/components/ui/GlassButton';
import { AiTag } from '@/components/ui/AiTag';
import { AiFace } from '@/components/ui/AiFace';
import { ASSISTANT } from '@/data/site';
import { askAssistant } from '@/lib/assistant';
import { EASE_OUT } from '@/lib/motionVariants';
import { useSeenAtRest } from '@/lib/useFlow';

/**
 * Ways into the assistant from the page itself.
 *
 * AskBar: a question field with a light that travels round its edge. It writes
 * example questions into itself; sent empty, it asks the one it shows.
 * AskChip: one ready question, under a section's heading.
 *
 * After 21st "AI Assistant Interface" (rafa-porto) for the open field with its
 * send button and "Suggestions" (Agent Elements) for the ready questions.
 */

export const AskBar: React.FC<{ questions: string[]; className?: string }> = ({ questions, className = '' }) => {
  const id = useId();
  const form = useRef<HTMLFormElement>(null);
  // Its light starts once the page is at rest, never in the middle of a scroll.
  const inView = useSeenAtRest(form, 0.6);
  const reduce = useReducedMotion();
  const [value, setValue] = useState('');
  const [shown, setShown] = useState(0);
  const idle = value === '';

  useEffect(() => {
    if (!idle || !inView || reduce) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) setShown((n) => (n + 1) % questions.length);
    }, 3400);
    return () => window.clearInterval(timer);
  }, [idle, inView, reduce, questions.length]);

  return (
    <form
      ref={form}
      className={`ask ${className}`}
      data-dial-avoid
      data-playing={(inView && !reduce) || undefined}
      onSubmit={(e) => {
        e.preventDefault();
        askAssistant({ question: value.trim() || questions[shown] });
        setValue('');
      }}
    >
      <span className="ask__edge" aria-hidden="true"><span className="ask__beam" /></span>
      <label htmlFor={id} className="ask__tag">
        <AiFace />
        <span>Ask {ASSISTANT}<AiTag /></span>
      </label>
      <span className="ask__field">
        <input id={id} type="text" value={value} maxLength={400} autoComplete="off" enterKeyHint="send" aria-label={`Ask ${ASSISTANT}, my AI assistant, about my work`} onChange={(e) => setValue(e.target.value)} />
        {idle && (
          <span className="ask__hint" aria-hidden="true">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={shown}
                initial={{ transform: 'translateY(100%)', opacity: 0 }}
                animate={{ transform: 'translateY(0%)', opacity: 1 }}
                exit={{ transform: 'translateY(-100%)', opacity: 0 }}
                transition={{ duration: 0.45, ease: EASE_OUT }}
              >
                {questions[shown]}
              </motion.span>
            </AnimatePresence>
          </span>
        )}
      </span>
      <GlassButton type="submit" atEnd icon={<ArrowUp />} does="up" className="ask__send" on={value.trim() !== ''} aria-label={idle ? `Ask: ${questions[shown]}` : 'Ask'}>
        Ask
      </GlassButton>
    </form>
  );
};

export const AskChip: React.FC<{ question: string }> = ({ question }) => (
  <GlassButton icon={<AiFace />} className="ask-chip" onClick={() => askAssistant({ question })}>
    <span><b>Ask {ASSISTANT}</b>{question}</span>
    <ArrowUpRight aria-hidden="true" />
  </GlassButton>
);
