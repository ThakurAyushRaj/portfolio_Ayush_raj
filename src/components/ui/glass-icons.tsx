import React from 'react';

export interface GlassIconsItem {
  icon: React.ReactElement;
  color: string;
  label: string;
  customClass?: string;
  onClick?: () => void;
}

export interface GlassIconsProps {
  items: GlassIconsItem[];
  className?: string;
}

// One metal family: each filter keeps its own tone, all from the site's
// brass palette (blue -> brass, purple -> bronze, green -> olive ...).
const gradientMapping: Record<string, string> = {
  blue: 'linear-gradient(hsl(38, 48%, 58%), hsl(32, 42%, 44%))',
  purple: 'linear-gradient(hsl(26, 42%, 46%), hsl(20, 40%, 32%))',
  red: 'linear-gradient(hsl(8, 42%, 44%), hsl(2, 40%, 30%))',
  indigo: 'linear-gradient(hsl(18, 46%, 52%), hsl(12, 42%, 38%))',
  orange: 'linear-gradient(hsl(42, 52%, 70%), hsl(36, 44%, 54%))',
  green: 'linear-gradient(hsl(58, 24%, 46%), hsl(52, 24%, 32%))',
  slate: 'linear-gradient(hsl(32, 10%, 36%), hsl(30, 10%, 20%))'
};

export const GlassIcons: React.FC<GlassIconsProps> = ({ items = [], className = '' }) => {
  const getBackgroundStyle = (color: string) => {
    if (gradientMapping[color]) {
      return { background: gradientMapping[color] };
    }
    return { background: color };
  };

  return (
    <div className={`flex flex-nowrap justify-start lg:justify-center items-center gap-x-5 md:gap-x-8 mx-auto pt-[2.5em] pb-[2.5em] px-4 overflow-x-auto overflow-y-visible w-full ${className || ''}`}>
      {items.map((item, index) => (
          <button
            key={index}
            type="button"
            aria-label={item.label}
            onClick={item.onClick}
            className={`relative bg-transparent outline-none border-none flex-shrink-0 cursor-pointer w-[3.5em] h-[3.5em] [perspective:24em] [transform-style:preserve-3d] [-webkit-tap-highlight-color:transparent] group ${
              item.customClass || ''
            }`}
          >
          <span
            className="absolute top-0 left-0 w-full h-full rounded-[1.25em] block transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.83,0,0.17,1)] origin-[100%_100%] rotate-[15deg] [will-change:transform] group-hover:[transform:rotate(25deg)_translate3d(-0.5em,-0.5em,0.5em)]"
            style={{
              ...getBackgroundStyle(item.color),
              boxShadow: '0.5em -0.5em 0.75em hsla(223, 10%, 10%, 0.15)'
            }}
          ></span>

          <span
            className="absolute top-0 left-0 w-full h-full rounded-[1.25em] bg-[hsla(0,0%,100%,0.15)] transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.83,0,0.17,1)] origin-[80%_50%] flex backdrop-blur-[0.75em] [-webkit-backdrop-filter:blur(0.75em)] [-moz-backdrop-filter:blur(0.75em)] [will-change:transform] transform group-hover:[transform:translate3d(0,0,2em)]"
            style={{
              boxShadow: '0 0 0 0.1em hsla(0, 0%, 100%, 0.3) inset'
            }}
          >
            <span className="m-auto w-[1.5em] h-[1.5em] flex items-center justify-center text-white" aria-hidden="true">
              {item.icon}
            </span>
          </span>

          <span className="absolute top-full left-0 right-0 text-center whitespace-nowrap leading-[2] text-base opacity-0 transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.83,0,0.17,1)] translate-y-0 group-hover:opacity-100 group-hover:[transform:translateY(20%)]">
            {item.label}
          </span>
        </button>
      ))}
    </div>
  );
};

export default GlassIcons;
