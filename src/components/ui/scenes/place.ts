// How a scene places its parts (see ui/ProjectScene.tsx).
import type { CSSProperties } from 'react';

export type State = 'now' | 'past' | undefined;

export interface SceneProps {
  step: number;
  /** The state of a part that arrives in step k and stays. */
  s: (k: number) => State;
}

/** The stage: 260 x 176 units, ten of them to an em. */
export const STAGE = '0 0 260 176';
export const at = (x: number, y: number, w: number, h: number): CSSProperties => ({
  left: `${x / 2.6}%`,
  top: `${y / 1.76}%`,
  width: `${w / 2.6}%`,
  height: `${h / 1.76}%`,
});

/** Later parts of one step arrive a little after the first. --sc-rate: quick on a card, slow in the dialog. */
export const lag = (seconds: number) => ({ '--d': `calc(${seconds}s * var(--sc-rate, 1))` }) as CSSProperties;
