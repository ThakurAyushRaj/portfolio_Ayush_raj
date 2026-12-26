import React from 'react';

export interface GlassIconsItem {
  icon: React.ReactElement;
  color: string;
  label: string;
  /** How many things the filter holds, shown after its label. */
  count?: number;
  customClass?: string;
  active?: boolean;
  onClick?: () => void;
}

export interface GlassIconsProps {
  items: GlassIconsItem[];
  className?: string;
  /** Show every label, not only the hovered and the selected one. On phones they
      stand three to a row, and two that are left over stand in the middle. */
  labelled?: boolean;
}

// Filter row (Projects, Skills): the same icon button as the navbar's
// download button (.Btn), larger, with the label shown under it on hover.
// The selected filter stays filled in the signal colour.
export const GlassIcons: React.FC<GlassIconsProps> = ({ items = [], className = '', labelled = false }) => (
  <div
    className={`${labelled ? 'grid grid-cols-6 [&>*]:col-span-2 [&>:nth-child(4):nth-last-child(2)]:col-start-2 justify-items-center gap-y-11 max-w-sm sm:max-w-none sm:flex sm:gap-x-11 md:gap-x-14' : 'flex flex-wrap gap-x-4 gap-y-10 sm:gap-x-6 md:gap-x-8'} justify-center items-center mx-auto pt-[0.5em] pb-[1.9em] px-2 sm:px-4 w-full ${className}`}
    role="group"
    aria-label="Filter"
  >
    {items.map((item) => (
      <button
        key={item.label}
        type="button"
        aria-label={item.count === undefined ? item.label : `${item.label}, ${item.count} ${item.count === 1 ? 'project' : 'projects'}`}
        aria-pressed={item.active}
        onClick={item.onClick}
        className={`Btn Btn--filter ${labelled ? 'Btn--labelled' : ''} ${item.active ? 'is-active' : ''} ${item.customClass || ''}`}
      >
        <span className="BG" aria-hidden="true" />
        <span className="svgContainer" aria-hidden="true">
          {item.icon}
        </span>
        <span className="Btn__label" aria-hidden="true">
          {item.label}
          {item.count !== undefined && <span className="Btn__count">{item.count}</span>}
        </span>
      </button>
    ))}
  </div>
);
