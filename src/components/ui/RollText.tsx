import React from 'react';

/**
 * Letters that roll up to a fresh copy of themselves when what they stand in
 * is pointed at (".roll" in index.css; after 21st "Hover Brand Logo"). `from`
 * offsets the stagger, for a word that goes on where another ends. They are
 * hidden from screen readers: the link around them carries the words.
 */
export const RollText: React.FC<{ text: string; from?: number }> = ({ text, from = 0 }) => (
  <>
    {[...text].map((c, i) => (
      <span key={i} className="roll" style={{ '--i': from + i } as React.CSSProperties} aria-hidden="true">
        <span>{c === ' ' ? '\u00a0' : c}</span>
        <span>{c === ' ' ? '\u00a0' : c}</span>
      </span>
    ))}
  </>
);
