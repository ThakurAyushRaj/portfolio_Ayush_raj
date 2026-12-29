// Runs the dust figure off the page's own thread (see scene.ts).
import { createSculpture, type Note, type Sculpture, type SculptureOptions } from './scene';

export type ToWorker = { start: SculptureOptions; canvas: OffscreenCanvas } | Note;
export type FromWorker = 'ready' | 'formed' | 'software' | 'late' | 'no-webgl';

const scope = self as unknown as {
  onmessage: ((event: MessageEvent<ToWorker>) => void) | null;
  postMessage: (message: FromWorker) => void;
  requestAnimationFrame: (callback: (now: number) => void) => number;
};

let sculpture: Sculpture | null = null;

scope.onmessage = ({ data }) => {
  if (!('start' in data)) return sculpture?.note(data);
  sculpture = createSculpture(data.canvas, data.start, (event) => scope.postMessage(event));
  if (!sculpture) return scope.postMessage('no-webgl');
  const loop = (now: number) => {
    sculpture?.frame(now);
    scope.requestAnimationFrame(loop);
  };
  scope.requestAnimationFrame(loop);
  scope.postMessage('ready');
};
