// Draws the pictures of the theme change off the page's own thread (lib/skyPlates.ts asks for them).
import { paintSky, type Plate } from './skyArt';

export interface SkyOrder { w: number; h: number; scale: number }

self.onmessage = ({ data: { w, h, scale } }: MessageEvent<SkyOrder>) => {
  paintSky(w, h, scale, (plate) => self.postMessage(plate, { transfer: [plate.px.buffer] }));
  self.postMessage('done' satisfies Plate | 'done');
};
