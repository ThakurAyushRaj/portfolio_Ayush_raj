// Runs the fluid off the page's own thread (see scene.ts).
import { createFluid, type Fluid, type FluidNote } from './scene';

export type ToFluid = { canvas: OffscreenCanvas; first: Extract<FluidNote, { is: 'screen' }>; light: boolean } | FluidNote;

const scope = self as unknown as {
  onmessage: ((event: MessageEvent<ToFluid>) => void) | null;
  postMessage: (message: 'no-webgl') => void;
};
let fluid: Fluid | null = null;

scope.onmessage = ({ data }) => {
  if (!('canvas' in data)) return fluid?.note(data);
  fluid = createFluid(data.canvas, data.first, data.light);
  if (!fluid) scope.postMessage('no-webgl');
};
