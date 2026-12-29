import React from 'react';
import { Words } from '@/components/ui/Words';
import { AskChip } from '@/components/ui/AskBar';

// Editorial section opener shared by every section: a narrow index column
// (number + label, set in mono) beside a large serif heading whose last
// words turn italic in the signal colour. All of it comes in with the scroll
// ("Arrivals" in index.css); `aside` sits beside the intro text, and `ask` is a
// question about the section that opens the assistant.

interface SectionHeaderProps {
  index: string;
  label: string;
  icon?: React.ReactNode;
  lead: string;
  accent: string;
  children?: React.ReactNode;
  aside?: React.ReactNode;
  ask?: string;
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({ index, label, icon, lead, accent, children, aside, ask }) => (
  // A div, not <header>: older navbar rules style every <header> element.
  <div data-arrives className="sec-head grid grid-cols-12 gap-x-6 gap-y-5">
    <div className="col-span-12 md:col-span-3 flex md:flex-col items-center md:items-start gap-3 md:gap-4 font-mono text-xs md:pt-3">
      <span data-arrive="up" className="sec-head__index text-fam-accent tabular-nums">
        {index}
      </span>
      <span
        data-arrive="up"
        style={{ '--from': 8 } as React.CSSProperties}
        className="flex items-center gap-2 uppercase tracking-[0.18em] text-fam-muted [&_svg]:w-3.5 [&_svg]:h-3.5"
      >
        {icon}
        {label}
      </span>
    </div>
    <div className="col-span-12 md:col-span-9 space-y-6">
      <h2 className="sec-head__title font-display font-normal text-fam-text">
        <Words text={lead} />{' '}
        <Words text={accent} start={lead.split(' ').length} className="italic text-fam-accent" />
      </h2>
      {(children || aside) && (
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          {children && (
            <div data-arrive="up" style={{ '--from': 40 } as React.CSSProperties} className="max-w-xl space-y-5">
              <p className="text-fam-muted text-base md:text-[1.0625rem] leading-relaxed">{children}</p>
              {ask && <AskChip question={ask} />}
            </div>
          )}
          {aside}
        </div>
      )}
    </div>
  </div>
);
