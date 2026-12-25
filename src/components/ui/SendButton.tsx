import React from 'react';
import { Send } from 'lucide-react';
import { GlassButton } from '@/components/ui/GlassButton';

interface SendButtonProps {
  /** `off` cannot be reached at all; `empty` only has nothing to send yet. */
  state: 'off' | 'empty' | 'ready' | 'busy';
  label?: string;
  /** Goes up with every message sent: the plane takes off each time. */
  sent?: number;
  onStop?: () => void;
}

/**
 * The send button of both chats, the assistant's and Contact's: a glass button
 * whose red tile comes out as soon as there is something to send. While an
 * answer is on its way it is the stop button, and the tile goes round behind
 * the glass ("Glass buttons" in index.css).
 *
 * After 21st "Send / Stop Button" (lumesec).
 */
export const SendButton: React.FC<SendButtonProps> = ({ state, label = 'Send', sent = 0, onStop }) => {
  const busy = state === 'busy';
  return (
    <GlassButton
      type={busy ? 'button' : 'submit'}
      className="send"
      data-state={state}
      data-tip={onStop && (busy ? 'Stop' : 'Send')}
      on={state === 'ready' || busy}
      does="out"
      disabled={state === 'off'}
      aria-disabled={state === 'empty' || undefined}
      aria-label={busy ? 'Stop the answer' : label}
      icon={<><Send key={sent} data-off={sent > 0 || undefined} /><i /></>}
      onClick={(e) => {
        if (!busy) return;
        // Stopping makes this a submit button again before the browser has
        // finished with the click, which would then send what is in the field.
        e.preventDefault();
        onStop?.();
      }}
    />
  );
};
