import React from 'react';

// The glass icon tile of the navbar's download button (.Btn), for an icon that
// sits inside a bigger target such as a contact tile or a skill card. The red
// tile behind the glass tips out when that parent is hovered (see .Btn--icon).
export const GlassIcon: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => (
  <span className={`Btn Btn--icon ${className}`} aria-hidden="true">
    <span className="BG" />
    <span className="svgContainer">{children}</span>
  </span>
);

export default GlassIcon;
