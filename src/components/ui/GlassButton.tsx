import React from 'react';

/**
 * The header's Search and Ask Chiku button, and with it every button on the site
 * but the few large CreepyButtons: a glass tile with a red one behind it. The
 * red tips out and the glass clears while the button is pointed at, and stays
 * out while it is the chosen one (aria-pressed, aria-selected) or has
 * something to send (`on`). The look is "Glass buttons" in index.css.
 *
 * With a word (children) the red tilts a little, with an icon alone it tips
 * right over. An <a> when `href` is given, otherwise a <button>.
 */

interface OwnProps {
  icon?: React.ReactNode;
  /** A key that does the same, shown in a chip at the end. */
  keys?: string;
  size?: 'xs' | 'sm' | 'lg';
  /** The icon stands after the word. */
  atEnd?: boolean;
  /** The red tile stays out. */
  on?: boolean;
  /** Where the icon goes under the pointer. Without it, it leans. */
  does?: 'up' | 'down' | 'left' | 'right' | 'out' | 'turn';
  type?: 'button' | 'submit';
  disabled?: boolean;
  href?: string;
  target?: string;
  rel?: string;
  download?: string;
}

type Props = OwnProps & Omit<React.HTMLAttributes<HTMLElement>, keyof OwnProps>;

export const GlassButton = React.forwardRef<HTMLButtonElement, Props>(
  ({ icon, keys, size, atEnd, on, does, type = 'button', disabled, href, target, rel, download, className = '', children, ...rest }, ref) => {
    const own = {
      ...rest,
      className: `Btn gb ${size ? `gb--${size}` : ''} ${children || keys ? '' : 'gb--bare'} ${className}`,
      'data-does': does,
      'data-end': atEnd || undefined,
      'data-on': on || undefined,
    };
    const inside = (
      <>
        <span className="BG" aria-hidden="true" />
        <span className="svgContainer">
          {icon && <span className="gb__icon" aria-hidden="true">{icon}</span>}
          {children && <span className="gb__label">{children}</span>}
          {keys && <kbd className="gb__keys" aria-hidden="true">{keys}</kbd>}
        </span>
      </>
    );
    if (href !== undefined) return <a {...own} href={href} target={target} rel={rel} download={download}>{inside}</a>;
    return <button {...own} ref={ref} type={type} disabled={disabled}>{inside}</button>;
  },
);
GlassButton.displayName = 'GlassButton';
