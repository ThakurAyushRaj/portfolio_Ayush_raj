import React from 'react';

// Splits a heading into words, each inside a clipping box, so the words can
// rise into view one after another (see "Scroll reveals" in index.css).
// `start` continues the stagger count across several <Words> in one heading.

interface WordsProps {
  text: string;
  start?: number;
  className?: string;
}

export const Words: React.FC<WordsProps> = ({ text, start = 0, className = '' }) => (
  <>
    {text.split(' ').map((word, i, all) => (
      <React.Fragment key={`${word}-${i}`}>
        <span className="rv-w">
          <span className={`rv-i ${className}`} style={{ '--i': start + i } as React.CSSProperties}>
            {word}
          </span>
        </span>
        {i < all.length - 1 ? ' ' : null}
      </React.Fragment>
    ))}
  </>
);

export default Words;
