// The lie of the land: how high the ground is at any point, below zero where the river covers it.
import { seeded, clamp, lerp, smooth } from './math.js';

const N = 128, table = (() => { const r = seeded(97); return Float32Array.from({ length: N * N }, r); })();
const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), at = (a, b) => table[(a & (N - 1)) + N * (b & (N - 1))]; return lerp(lerp(at(i, j), at(i + 1, j), u), lerp(at(i, j + 1), at(i + 1, j + 1), u), v); };

// x, z, height, turn, how much of the smooth casing is left at the top
export const PYRAMIDS = [[196, -760, 190, 0.52, 0], [392, -930, 176, 0.52, 0.27], [470, -820, 74, 0.52, 0], [-560, -1050, 120, 0.30, 0.16], [-430, -1180, 96, 0.30, 0], [262, -622, 31, 0.52, 0], [311, -647, 28, 0.52, 0], [357, -672, 26, 0.52, 0]];
const PAD = 9.5;
// Sandbanks in the town: x, z, half length, half width, height, turn. They carry the palms.
export const BANKS = [[-35.2, -66.4, 9.5, 5.6, 0.72, 1.25], [33.4, -65.6, 6.6, 4.4, 0.62, 0.9], [64.5, -116, 12, 7, 0.85, 0.5], [-47, -85, 10, 5.5, 0.70, 0.7], [-11, -131, 17, 6.5, 0.80, 0.08], [30.5, -99, 9.5, 5.0, 0.66, 0.35], [-62, -120, 20, 9, 0.80, 0.4], [20, -141, 16, 6, 0.62, -0.15], [92, -88, 17, 7, 0.75, 1.0], [-86, -70, 16, 8, 0.75, 1.3]];

export const shore = (x) => -188 - 19 * Math.sin(x * 0.012 + 1.1) - 8 * Math.sin(x * 0.031 + 0.4) - 24 * (vn(x * 0.024 + 40, 3.7) - 0.5) + Math.min(460, 118 * Math.pow(Math.abs(x) / 250, 2.4));
const ease = (t) => t * t * (3 - 2 * t);

export function ground(x, z) {
  const d = shore(x) - z; let h = d > 0 ? 1.7 * (1 - Math.exp(-d / 48)) : Math.max(-6, d * 0.032);
  if (d > -90 && d < 20) h += 1.7 * smooth(0.60, 0.86, vn(x * 0.031 + 12, z * 0.062 + 7)) * smooth(-90, -20, d) * smooth(20, -4, d);
  if (d > 8) {                                                                // dunes: a long windward slope, a short steep lee
    const s = (x * 0.42 + z * 0.91) * 0.0125 + 1.7 * vn(x * 0.0050 + 9, z * 0.0050 + 5) + 0.22 * vn(x * 0.021, z * 0.021), f = s - Math.floor(s), p = f < 0.70 ? ease(f / 0.70) : ease((1 - f) / 0.30);
    h += (11 * smooth(20, 300, d) * (0.25 + 1.0 * vn(x * 0.0062 + 3, z * 0.0062 + 4)) * p) + 8.5 * smooth(260, 560, d) + 0.7 * vn(x * 0.07, z * 0.07) * smooth(6, 60, d) + 30 * smooth(820, 1250, d) * vn(x * 0.0045, 1.5) * (0.6 + 0.4 * vn(x * 0.013, 8.2));
    for (const [px, pz, H] of PYRAMIDS) { const r = Math.hypot(x - px, z - pz) / (H * 1.18 + 14); if (r < 1.5) h = lerp(h, PAD, smooth(1.5, 0.85, r)); }
  }
  if (z > -160 && Math.abs(x) < 120) for (const [bx, bz, a, b, top, turn] of BANKS) { const c = Math.cos(turn), s = Math.sin(turn), u = ((x - bx) * c + (z - bz) * s) / a, v = (-(x - bx) * s + (z - bz) * c) / b, q = Math.hypot(u, v) + 0.42 * (vn(x * 0.21 + bx, z * 0.21) - 0.5); if (q < 1.9) h = Math.max(h, top - (top + 0.9) * q * q); }
  return h;
}
export { vn, PAD, clamp };
