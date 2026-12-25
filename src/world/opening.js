// The first view in numbers, without three.js: how wide the name is and where it stands in a window of any size.
// Shared by the 3D world and by the still picture that stands in until the world is built.
import { clamp } from './math.js';

export const CAP = 8.4, D0 = 50, GAP = 0.055, W = { S: 0.757, O: 1, M: 1.2, E: 0.8, H: 1 }, WORD = 'SOMESH';
export const TOTAL = [...WORD].reduce((s, c) => s + W[c] + GAP, -GAP), HALF = (TOTAL * CAP) / 2;
export const NARROW = 1101;                                              // below this width the words sit under the picture
export const FILL = HALF / D0 / 0.86;                                    // half a window's width, seen from the first position, when the name takes 86% of it

// The name stands in the first and in the last view, the same size and in the same place. `end` is where the longer of the two
// blocks of words above it stops, in pixels. y: height of the horizon from the top, k: how far the lens steps back.
export const NAME = (w) => (w < 560 ? 1.14 : 1.25);                      // at least this far: a larger number makes the name smaller
export function opening(w, h, end) {
  const cap = (CAP / D0 / FILL / 2) * w * 1.02, y = clamp((end + cap / NAME(w) + 24) / h, 0.6, h < 480 ? 0.84 : w < NARROW ? 0.66 : 0.7);
  return { y, k: Math.max(NAME(w), cap / Math.max(60, y * h - end)) };
}

// The very first picture, before the visitor comes in: the Moon through a long lens, large enough to fill the window, and before it the
// Night Traveler on top of the O. d: how wide the Moon is, x and y: its middle, foot: where he stands, all in pixels.
export const DISC = 0.0305;                                              // the Moon's radius as it is seen from anywhere
// gate.webp is this moment as a picture: how far it reaches to the side, above and below the Moon's middle, counted in Moons
export const REACH = [1.1, 1.0, 0.95];
export function closeup(w, h) { const d = Math.min(1.16 * h, 1.34 * w, 0.62 * h + 0.42 * w), foot = h * (w < NARROW ? 0.66 : 0.72); return { d, x: w / 2, y: foot - d * 0.245, foot }; }
