import * as THREE from 'three';
import { seeded, lerp, clamp } from './math.js';

// Tileable cloud noise in four channels, made once on the CPU.
export function noiseTexture(n = 512, sharp = 8) {
  const layer = (seed, freq, oct, sx = 1) => {
    const r = seeded(seed), out = new Float32Array(n * n); let amp = 1, sum = 0;
    for (let o = 0; o < oct; o++) {
      const f = freq << o, fx = Math.max(1, Math.round(f * sx)), g = Float32Array.from({ length: fx * f }, () => r());
      for (let y = 0; y < n; y++) { const v = (y / n) * f, j = v | 0, b = v - j, tb = b * b * (3 - 2 * b), j1 = (j + 1) % f; for (let x = 0; x < n; x++) { const u = (x / n) * fx, i = u | 0, a = u - i, ta = a * a * (3 - 2 * a), i1 = (i + 1) % fx; out[y * n + x] += amp * lerp(lerp(g[j * fx + i], g[j * fx + i1], ta), lerp(g[j1 * fx + i], g[j1 * fx + i1], ta), tb); } }
      sum += amp; amp *= 0.55;
    }
    return out.map((v) => v / sum);
  };
  const a = layer(3, 4, 6), b = layer(8, 5, 6), c = layer(15, 32, 3), d = layer(21, 4, 5, 6), px = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) { px[i * 4] = clamp((a[i] - 0.5) * 1.7 + 0.5) * 255; px[i * 4 + 1] = clamp((b[i] - 0.5) * 1.7 + 0.5) * 255; px[i * 4 + 2] = c[i] * 255; px[i * 4 + 3] = d[i] * 255; }
  return repeat(new THREE.DataTexture(px, n, n), sharp);
}
function repeat(t, sharp) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = sharp; t.needsUpdate = true; return t; }
