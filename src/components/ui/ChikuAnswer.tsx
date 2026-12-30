import React, { useCallback, useRef, useState } from 'react';
import { MessageCircle, RotateCcw } from 'lucide-react';
import { CloseButton } from '@/components/ui/CloseButton';
import { GlassButton } from '@/components/ui/GlassButton';
import { Rich, Writing } from '@/components/ui/RichText';
import { askAssistant } from '@/lib/assistant';

export interface Answer {
  question: string;
  text: string;
  state: 'coming' | 'there' | 'failed';
}

/** What is in the bubble in which Chiku answers, out on the page (ChikuGuide.tsx) and at the keyboard (KeyboardChiku.tsx). */
export const ChikuAnswer: React.FC<Answer & { onClose: () => void; onAgain?: () => void }> = ({ question, text, state, onClose, onAgain }) => (
  <>
    <div className="guide__top">
      <p>{question}</p>
      <CloseButton size="sm" className="guide__off" label="Close the answer" onClick={onClose} />
    </div>
    <div className="guide__text" aria-live="polite" aria-busy={state === 'coming'}>
      {!text ? (
        <span className="ai-thinking" aria-label="Thinking"><span className="ai-shimmer">Thinking</span><span className="ai-thinking__dots"><i /><i /><i /></span></span>
      ) : state === 'failed' ? <p className="guide__sorry">{text}</p> : <Told key={question} text={text} more={state === 'coming'} />}
    </div>
    {state === 'failed' && onAgain && <GlassButton size="xs" icon={<RotateCcw />} does="turn" onClick={onAgain}>Try again</GlassButton>}
    {state === 'there' && <GlassButton size="xs" icon={<MessageCircle />} onClick={() => askAssistant({ question, answer: text })}>Go on in the chat</GlassButton>}
  </>
);

/** Its answer, written out as it comes. */
const Told: React.FC<{ text: string; more: boolean }> = ({ text, more }) => {
  const [done, setDone] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const follow = useCallback(() => {
    const words = box.current?.parentElement;
    if (more && words && words.scrollHeight - words.scrollTop - words.clientHeight < 60) words.scrollTop = words.scrollHeight;
  }, [more]);
  const end = useCallback(() => setDone(true), []);
  return <div ref={box}>{done ? <Rich text={text} /> : <Writing text={text} more={more} onGrow={follow} onDone={end} />}</div>;
};
