import React, { useRef } from 'react';

// Creepy Button: the face of the button tips up on hover and a pair of eyes
// underneath follows the cursor and blinks. Adapted to the brass family
// palette; styles live in index.css under "Creepy button".
//
// Renders an <a> when `href` is given, otherwise a <button>.

type Variant = 'solid' | 'ghost';

type CommonProps = {
  children?: React.ReactNode;
  className?: string;
  /** Classes for the face (the part that tips up), e.g. padding or font. */
  coverClassName?: string;
  variant?: Variant;
};

type LinkProps = CommonProps &
  Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, keyof CommonProps> & { href: string };

type ButtonProps = CommonProps &
  Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, keyof CommonProps> & { href?: undefined };

export type CreepyButtonProps = LinkProps | ButtonProps;

// How far (in px) the free end of the face lifts. A fixed angle would swing a
// wide button (like a full-width submit) far over the content around it.
const LIFT_PX = 30;
const MAX_TILT_DEG = 12;
const MAGNET_PX = 5;

export function CreepyButton(props: CreepyButtonProps) {
  const { children, className = '', coverClassName = '', variant = 'solid', ...rest } = props;
  const rootRef = useRef<HTMLElement | null>(null);
  const eyesRef = useRef<HTMLSpanElement>(null);

  const setTilt = () => {
    const root = rootRef.current;
    if (!root) return;
    const width = root.offsetWidth || 1;
    const deg = Math.min(MAX_TILT_DEG, (Math.asin(Math.min(1, LIFT_PX / width)) * 180) / Math.PI);
    root.style.setProperty('--cb-tilt', `${(-deg).toFixed(2)}deg`);
  };

  const look = (clientX: number, clientY: number) => {
    const root = rootRef.current;
    const eyes = eyesRef.current;
    if (!root || !eyes) return;
    // Magnetic pull: the button leans a few px toward the cursor.
    const box = root.getBoundingClientRect();
    const mx = ((clientX - (box.left + box.width / 2)) / box.width) * MAGNET_PX * 2;
    const my = ((clientY - (box.top + box.height / 2)) / box.height) * MAGNET_PX * 2;
    root.style.setProperty('--cb-mx', `${mx.toFixed(1)}px`);
    root.style.setProperty('--cb-my', `${my.toFixed(1)}px`);
    const rect = eyes.getBoundingClientRect();
    const dx = clientX - (rect.left + rect.width / 2);
    const dy = clientY - (rect.top + rect.height / 2);
    const d = Math.hypot(dx, dy) || 1;
    const reach = Math.min(d, 200);
    const x = Math.max(-1, Math.min(1, ((dx / d) * reach) / 150));
    const y = Math.max(-1, Math.min(1, ((dy / d) * reach) / 100));
    root.style.setProperty('--cb-px', x.toFixed(3));
    root.style.setProperty('--cb-py', y.toFixed(3));
  };

  const resetEyes = () => {
    const style = rootRef.current?.style;
    if (!style) return;
    style.setProperty('--cb-px', '0');
    style.setProperty('--cb-py', '0');
    style.setProperty('--cb-mx', '0px');
    style.setProperty('--cb-my', '0px');
  };

  const handlers = {
    onPointerEnter: setTilt,
    onFocus: setTilt,
    onPointerMove: (e: React.PointerEvent) => look(e.clientX, e.clientY),
    onPointerLeave: resetEyes,
  };

  const inner = (
    <>
      <span className="creepy-btn__eyes" ref={eyesRef} aria-hidden="true">
        <span className="creepy-btn__eye">
          <span className="creepy-btn__pupil" />
        </span>
        <span className="creepy-btn__eye">
          <span className="creepy-btn__pupil" />
        </span>
      </span>
      <span className={`creepy-btn__cover ${coverClassName}`}>{children}</span>
    </>
  );

  const classes = `creepy-btn creepy-btn--${variant} ${className}`;

  if (typeof rest.href === 'string') {
    const linkProps = rest as Omit<LinkProps, keyof CommonProps>;
    return (
      <a
        {...linkProps}
        {...handlers}
        ref={(el) => (rootRef.current = el)}
        className={classes}
      >
        {inner}
      </a>
    );
  }

  const { type = 'button', ...buttonProps } = rest as Omit<ButtonProps, keyof CommonProps>;
  return (
    <button
      {...buttonProps}
      {...handlers}
      type={type}
      ref={(el) => (rootRef.current = el)}
      className={classes}
    >
      {inner}
    </button>
  );
}

export default CreepyButton;
