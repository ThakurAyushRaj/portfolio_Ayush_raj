import React from 'react';

export interface GlassIconsItem {
  icon: React.ReactElement;
  color: string;
  label: string;
  customClass?: string;
  active?: boolean;
  onClick?: () => void;
}

export interface GlassIconsProps {
  items: GlassIconsItem[];
  className?: string;
}

// Filter row (Projects, Skills): the same icon button as the navbar's
// download button (.Btn), larger, with the label shown under it on hover.
// The selected filter stays filled in the signal colour.
export const GlassIcons: React.FC<GlassIconsProps> = ({ items = [], className = '' }) => (
  <div
    className={`flex flex-wrap justify-center items-center gap-x-4 gap-y-10 sm:gap-x-6 md:gap-x-8 mx-auto pt-[0.5em] pb-[1.9em] px-2 sm:px-4 w-full ${className}`}
    role="group"
    aria-label="Filter"
  >
    {items.map((item) => (
      <button
        key={item.label}
        type="button"
        aria-label={item.label}
        aria-pressed={item.active}
        onClick={item.onClick}
        className={`Btn Btn--filter ${item.active ? 'is-active' : ''} ${item.customClass || ''}`}
      >
        <span className="BG" aria-hidden="true" />
        <span className="svgContainer" aria-hidden="true">
          {item.icon}
        </span>
        <span className="Btn__label" aria-hidden="true">
          {item.label}
        </span>
      </button>
    ))}
  </div>
);

export default GlassIcons;
