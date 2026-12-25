// Where the camera stands for each hour of the night.
// at: position, to: look-at, t: hour of the night 0..1, m: how far the moon has climbed from its place in the O, sx/sy: picture shift, side: where the words are, veil: how much that side is dimmed, dim: from where to where across the picture,
// see: what must stay clear of the words, as x, y, z, half width, half height; slim: the same for a narrow window, where it differs.
// span: in a wide window, what must find room between the words and the edge: the corner of the terrace, the last fire, and where he stands when that is too much. low: a roof that must stay below the words.
// deep: how much darker that side gets when the picture has to move over, because the temple next door comes in there.
// boat: x, z, heading, lamp. via: points the camera passes on the way here from the stop before.
import { EYE } from './plan.js';

export const STOPS = [
  { id: 'hero', at: [0, EYE, 0], to: [0, EYE, -50], fov: 36, t: 0, m: 0, sy: -0.3, boat: [4.6, -21, 2.75, 1], veil: 0 },
  { id: 'soren', at: [-18.9, 1.5, -53.9], to: [-23.6, 1.85, -57.6], fov: 40, t: 0.07, m: 0.05, sx: 0.21, boat: [-26.6, -52.6, 0.25, 1.2], key: [-20.7, 2.2, -54.4, 0.9], see: [-23.25, 1.85, -57.5, 0.9, 1.75], span: [[-29.3, 0.26, -56.76], [-21.57, 1.29, -58.14]], veil: 0.5, via: [[-6, 1.0, -26]] },
  { id: 'montas', at: [-17.4, 0.9, -68], to: [-18.8, 10.4, -76], fov: 54, t: 0.15, m: 0.10, side: 'r', boat: [-13, -66, 0.4, 1.2], see: [-22.6, 8.6, -76.5, 5.6, 5.4], slim: [-22.4, 10.6, -76.5, 5.6, 7.2], low: [-15.35, 15.26, -90.21], veil: 0.35, via: [[-16.6, 1.5, -62]], bvia: [[-17, -52], [-7.6, -59]] },
  { id: 'brain', at: [-1.2, 5.2, -58.2], to: [-5.2, 0.8, -64.6], fov: 42, t: 0.22, m: 0.15, sx: 0.12, boat: [1.4, -65.6, 1.75, 1.2], key: [-0.6, 3.0, -61.4, 0.7], see: [-4.72, 1.0, -64.4, 2.4, 1.6], veil: 0.45, via: [[-12.4, 2.6, -62.6], [-7.2, 4.4, -58.4]], bvia: [[-9.4, -61], [-3.6, -59.8]] },
  { id: 'entity', at: [14.6, 1.3, -57.2], to: [8.4, 2.0, -52.4], fov: 44, t: 0.30, m: 0.19, sx: 0.10, boat: [5.4, -48.6, 0, 1.2], key: [13, 3.4, -57.4, 1.0], see: [8.6, 1.9, -54.0, 1.6, 1.8], veil: 0.35, via: [[1.0, 3.2, -51.4], [7, 1.9, -45.8], [14, 1.5, -51]], bvia: [[0.4, -55]] },
  { id: 'cobol', at: [11.6, 1.5, -70.6], to: [16.29, 2.2, -79.43], fov: 42, t: 0.38, m: 0.26, sx: 0.21, boat: [5.4, -84.5, 2.6, 1.2], key: [11, 4, -72, 0.9], see: [15.1, 1.9, -79.2, 1.7, 1.9], span: [[12.08, 0.17, -77.57], [23.78, 1.58, -79.46], [18.54, 0.17, -79.95]], veil: 0.58, deep: 1.1, via: [[14.8, 1.8, -65]], bvia: [[13.4, -52], [14, -67], [8.6, -76]] },
  { id: 'vox', at: [27, 1.3, -62.8], to: [19.4, 1.6, -58.4], fov: 42, t: 0.46, m: 0.27, sx: 0.16, boat: [18.3, -55.9, 0, 1.2], key: [25, 2.4, -62, 0.6], see: [20.8, 1.5, -61.0, 1.5, 1.7], veil: 0.35, via: [[16.5, 1.7, -75.4], [25.6, 1.7, -74.6], [26.4, 1.5, -67]], bvia: [[9.4, -76.5], [15.4, -70], [15.4, -59]] },
  { id: 'town', at: [1, 37, 2], to: [2, 0, -74], fov: 42, t: 0.56, m: 0.27, sx: 0.33, sy: -0.115, boat: [0, -44, 2.9, 1], see: [1, 2, -74, 37, 20], veil: 0.86, dim: [0.44, 0.27], via: [[31, 9, -44], [24, 24, -16]] },
  { id: 'sky', at: [40, 14, -30], to: [10, 28, -60], fov: 56, t: 0.66, m: 0.26, sx: 0.06, boat: [10, -30, -0.6, 1], veil: 0.35, via: [[26, 30, -4]] },
  { id: 'study', at: [11.6, 0.8, -18], to: [7, 1.35, -12.6], fov: 42, t: 0.75, m: 0.20, sx: 0.34, boat: [8.8, -14.4, 0.5, 1.3], see: [8.8, 0.62, -14.4, 1.75, 0.95], veil: 0.3, via: [[26, 4, -26]] },
  { id: 'marks', at: [-20, 1.3, -20], to: [-27, 2.2, -24], fov: 42, t: 0.86, m: 0.12, sx: 0.24, boat: [-22.6, -25.6, 0.2, 1.2], key: [-22, 3, -20, 0.5], see: [-26.9, 2.3, -24.6, 1.7, 2.3], veil: 0.25, via: [[-4, 1.6, -21]], bvia: [[-8, -19]] },
  { id: 'last', at: [0, EYE, 0], to: [0, EYE, -50], fov: 40, t: 1, m: 0, sy: -0.3, boat: [-4.4, -19, 0.35, 1], veil: 0, via: [[-9, 1, -8]], bvia: [[-14, -27]] }
];
// From the last view on to the first: the boat comes about and sails back to where the night began
export const HOME = [[1.2, -20.4], [6.6, -19.7], [8.9, -17.9], [7.0, -17.6]];
