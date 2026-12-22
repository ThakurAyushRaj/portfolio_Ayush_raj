/*
 * From Uiverse.io by Galahhad - https://uiverse.io/Galahhad/silent-robin-40
 * MIT License, Copyright (c) Galahhad (Galahad)
 *
 * Theme switch: unchecked is the desert day (light theme), checked is the
 * starry night (dark theme). Styles live in index.css under "BB-8 theme switch".
 */
import React from 'react';

interface BB8ToggleProps {
  isDark: boolean;
  onToggle: (isDark: boolean) => void;
  /** Base font size. The whole switch is drawn in em, so this scales it. */
  size?: string;
  className?: string;
}

export const BB8Toggle: React.FC<BB8ToggleProps> = ({
  isDark,
  onToggle,
  size = '6px',
  className = '',
}) => (
  <label
    className={`bb8-toggle ${className}`}
    style={{ '--toggle-size': size } as React.CSSProperties}
    data-tip={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
  >
    <input
      className="bb8-toggle__checkbox"
      type="checkbox"
      role="switch"
      aria-label="Dark mode"
      checked={isDark}
      onChange={(e) => onToggle(e.target.checked)}
    />
    <div className="bb8-toggle__container" aria-hidden="true">
      <div className="bb8-toggle__scenery">
        <div className="bb8-toggle__star" />
        <div className="bb8-toggle__star" />
        <div className="bb8-toggle__star" />
        <div className="bb8-toggle__star" />
        <div className="bb8-toggle__star" />
        <div className="bb8-toggle__star" />
        <div className="bb8-toggle__star" />
        <div className="bb8-toggle__sun-1" />
        <div className="bb8-toggle__sun-2" />
        <div className="bb8-toggle__planet-1" />
        <div className="bb8-toggle__planet-2" />
        <div className="bb8-toggle__planet-3" />
        <div className="bb8-toggle__cloud" />
        <div className="bb8-toggle__cloud" />
        <div className="bb8-toggle__cloud" />
      </div>
      <div className="bb8">
        <div className="bb8__head-container">
          <div className="bb8__antenna" />
          <div className="bb8__antenna" />
          <div className="bb8__head" />
        </div>
        <div className="bb8__body" />
      </div>
      <div className="bb8-toggle__shadow-clip">
        <div className="bb8__shadow" />
      </div>
    </div>
  </label>
);
