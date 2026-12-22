import React from 'react';
import { motion, type HTMLMotionProps } from 'framer-motion';

// Icon button with the site's viewfinder lock: a quiet tile at rest with the
// icon in the text colour. Hovered or keyboard-focused, four accent corner
// brackets spring in around it (the visible focus indicator) and it tints
// red; pressed, it fills red and dips. Used by CloseButton and the
// assistant's header actions, so they always match. The look lives in
// index.css ("Lock button").

type LockButtonProps = Omit<HTMLMotionProps<'button'>, 'children'> & {
  size?: 'sm' | 'md';
  children?: React.ReactNode;
};

export const LockButton = React.forwardRef<HTMLButtonElement, LockButtonProps>(
  ({ size = 'md', className = '', type = 'button', disabled, children, ...rest }, ref) => (
    <motion.button
      ref={ref}
      type={type}
      disabled={disabled}
      className={`lock-btn lock-btn--${size} ${className}`}
      whileTap={disabled ? undefined : { scale: 0.9 }}
      transition={{ type: 'spring', stiffness: 520, damping: 24 }}
      {...rest}
    >
      <span className="lock-btn__lock" aria-hidden="true" />
      {children}
    </motion.button>
  ),
);
LockButton.displayName = 'LockButton';

export default LockButton;
