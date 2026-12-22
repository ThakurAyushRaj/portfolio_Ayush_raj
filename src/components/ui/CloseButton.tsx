import React from 'react';
import { motion } from 'framer-motion';
import { LockButton } from '@/components/ui/LockButton';

// Close button for dialogs and panels (the project dialog's and the
// assistant's), on the shared LockButton tile. After 21st "Animated Icon
// Buttons" (skiper-ui): the X's two strokes draw themselves in when it
// appears, and draw through once more on hover. `hint` puts an Esc key inside
// it, shown only where there is a keyboard and a fine pointer. The look lives
// in index.css ("Lock button" and "Close button").

interface CloseButtonProps {
  label: string;
  onClick: () => void;
  size?: 'sm' | 'md';
  hint?: boolean;
  tip?: string;
  /** Seconds before the strokes draw in, e.g. to follow a dialog's entrance. */
  delay?: number;
  className?: string;
}

export const CloseButton = React.forwardRef<HTMLButtonElement, CloseButtonProps>(
  ({ label, onClick, size = 'md', hint = false, tip, delay = 0, className = '' }, ref) => {
    const stroke = (i: number) => ({
      initial: { pathLength: 0, opacity: 0 },
      animate: { pathLength: 1, opacity: 1 },
      transition: { duration: 0.3, ease: [0.22, 1, 0.36, 1] as const, delay: delay + i * 0.08 },
    });
    return (
      <LockButton
        ref={ref}
        size={size}
        className={`close-btn${hint ? ' close-btn--hint' : ''} ${className}`}
        onClick={onClick}
        aria-label={label}
        data-tip={tip}
      >
        {hint && (
          <kbd className="close-btn__kbd" aria-hidden="true">
            Esc
          </kbd>
        )}
        <span className="close-btn__glyph" aria-hidden="true">
          <svg className="close-btn__x" viewBox="0 0 24 24">
            <motion.path className="close-btn__stroke" d="M6.75 6.75 17.25 17.25" {...stroke(0)} />
            <motion.path className="close-btn__stroke close-btn__stroke--b" d="M17.25 6.75 6.75 17.25" {...stroke(1)} />
          </svg>
        </span>
      </LockButton>
    );
  },
);
CloseButton.displayName = 'CloseButton';

export default CloseButton;
