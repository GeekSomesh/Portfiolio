# Paints the near side of the Moon for the opening: its seas, its rays and its larger craters where they really are, the many small ones
# by chance but as common as they are up there, all of it lit from one side so that every wall and rim shows.
# Usage: python tools/moonmap.py [size [quality]]      -> src/world/moon.webp      (needs numpy, scipy, numba, Pillow)
import sys, time
import numpy as np
from numba import njit, prange
from scipy.ndimage import gaussian_filter
from PIL import Image

OUT = int(sys.argv[1]) if len(sys.argv) > 1 else 2048; QUALITY = int(sys.argv[2]) if len(sys.argv) > 2 else 80
EDGE = 1.02; N = OUT * 3 // 2; R = N / 2 / EDGE; KM = 1737.4 / R                 # a picture point in km
t0 = time.time(); rad = np.pi / 180; rng = np.random.default_rng(1969)
def say(what): print(f'{time.time() - t0:5.1f} s  {what}', flush=True)
def sph(lon, lat): a, b = np.asarray(lon) * rad, np.asarray(lat) * rad; return np.stack([np.cos(b) * np.sin(a), np.sin(b), np.cos(b) * np.cos(a)], -1)

@njit(cache=True)
def h3(i, j, k, s):
    h = (i * 374761393 + j * 668265263 + k * 1440662683 + s * 1274126177) & 0xffffffff; h = ((h ^ (h >> 13)) * 1274126177) & 0xffffffff; h = ((h ^ (h >> 16)) * 2246822519) & 0xffffffff; return ((h ^ (h >> 15)) & 0xffffffff) / 4294967296.0
@njit(cache=True)
def n3(x, y, z, s):
    i, j, k = int(np.floor(x)), int(np.floor(y)), int(np.floor(z)); f, g, h = x - i, y - j, z - k; f = f * f * f * (f * (f * 6 - 15) + 10); g = g * g * g * (g * (g * 6 - 15) + 10); h = h * h * h * (h * (h * 6 - 15) + 10); r = 0.0
    for a in range(2):
        for b in range(2):
            for c in range(2): r += h3(i + a, j + b, k + c, s) * (f if a else 1 - f) * (g if b else 1 - g) * (h if c else 1 - h)
    return r
@njit(cache=True)
def fbm(x, y, z, o, s, gain=0.5):
    a, t, w = 1.0, 0.0, 0.0
    for q in range(o): t += a * n3(x, y, z, s + q); w += a; a *= gain; x, y, z = x * 2.03 + 7.1, y * 2.03 + 3.3, z * 2.03 + 5.7
    return t / w
@njit(cache=True)
def step(a, b, v): t = min(1.0, max(0.0, (v - a) / (b - a))); return t * t * (3 - 2 * t)

# Seas: longitude, latitude, radius in degrees, how dark
SEAS = np.array([[-16, 34, 17.6, .84], [-24, 27, 9, .84], [18, 27.5, 11.2, .82], [31, 8.5, 12.5, .98], [23, 5, 7.5, .98], [38, 13, 7, .96], [27, -1, 6, .95], [59, 17, 8.4, .97], [51, -3, 9, .90], [52, -13, 6.4, .86], [47, 1.5, 6, .88], [35, -15.2, 5.6, .90], [-15, -20, 9, .78], [-8, -18.5, 5, .74], [-22, -26, 6, .74], [-38.6, -24.2, 6.9, .94], [-23, -10, 6, .80], [-57, 20, 14, .84], [-52, 7, 13, .90], [-45, -4, 10.5, .86], [-62, 35, 9.5, .80], [-60, 46, 6.8, .74], [-47, 31, 11, .82], [-39, 11, 9.5, .74], [-33, -11, 7, .72], [-31, 3, 7.5, .80], [3.6, 13.3, 4.3, .88], [1.4, 2.2, 4.6, .74], [-8.8, 10.9, 4.9, .80],
  [-40, 57, 5, .62], [-28, 58, 4.8, .62], [-15, 58, 4.4, .62], [-3, 57.5, 4.4, .64], [9, 57, 4.6, .64], [20, 56, 4.6, .62], [31, 54, 4, .56], [-31.5, 44.1, 4.1, .82], [31, 37.5, 4.6, .60], [27, 45, 2.5, .60], [-28, -32, 3.6, .62], [27.4, -5.4, 3.2, .74], [81.5, 57, 3.6, .8], [86, 13, 6.4, .8], [87.5, -2, 6.6, .85], [69, 7.5, 3.6, .7], [65, 1.3, 2.4, .7], [88, -42, 8, .5], [-68.6, -5.4, 2.35, 1.0], [-74.6, -2.6, 1.1, .7], [-9.4, 51.6, 1.55, .96], [-4, 29.7, 1.1, .5], [39.6, 19.5, 3.4, .7], [-1.5, 27, 3, .7]])
# Craters: longitude, latitude, width in km, how fresh (1 new, 0 worn), central peak
CRATERS = np.array([[-11.2, -43.3, 86, 1, 1], [-20.1, 9.6, 96, .95, 1], [-38, 8.1, 31, .95, 0], [-47.5, 23.7, 40, 1, 0], [-9.4, 51.6, 101, .6, 0], [-14.4, -58.4, 231, .42, 0], [-1.9, -9.3, 154, .34, 0], [-2.8, -13.4, 111, .5, 1], [-1.9, -18.2, 97, .8, 1], [-68.6, -5.4, 172, .3, 0], [-39.9, -17.6, 111, .55, 1], [60.9, -8.9, 132, .88, 1], [60.4, -25.3, 184, .72, 1], [26.4, -11.4, 99, .9, 1], [24, -13.2, 98, .55, 1], [23.6, -18, 104, .4, 0], [-4, 29.7, 81, .75, 0], [17.4, 50.2, 88, .9, 0], [16.3, 44.3, 70, .9, 1], [-11.3, 14.5, 59, .92, 1], [46.8, 16.1, 27, 1, 0], [29.9, 31.8, 95, .5, 0], [44.4, 46.7, 87, .8, 1], [39.1, 46.7, 69, .7, 0], [56.5, 53.6, 123, .5, 0], [55.5, 27.7, 126, .5, 1], [46, 21.3, 64, .85, 1], [-54.6, -44.4, 206, .4, 0], [-39.9, -51.8, 120, .4, 0], [-21.7, -49.5, 157, .4, 0], [-6.2, -50.5, 194, .3, 0], [6, -41.1, 126, .42, 0], [14, -41.8, 114, .55, 1], [.7, -33.1, 134, .4, 1], [-1.9, -25.5, 115, .4, 0], [-1, -28.4, 108, .4, 0], [-5.2, -32.5, 227, .22, 0], [5.2, -5.5, 138, .25, 0], [4.1, -11.3, 129, .4, 1], [-22.2, -20.7, 61, .92, 1], [-13.5, -29.8, 101, .45, 0], [33, -21.2, 121, .35, 0], [32.2, -29.7, 88, .85, 1], [41.5, -44.9, 190, .3, 0], [61.8, -16.3, 141, .3, 0], [60.4, -36.3, 135, .45, 0], [54.2, -32.5, 72, .9, 1], [-67.6, 2.2, 114, .5, 1], [-66.8, 5.1, 58, .75, 0], [-74.3, -3.3, 156, .3, 0], [-49.2, -21.5, 84, .5, 0], [-56.3, -29.2, 87, .5, 0], [-65.3, -24.7, 84, .5, 0], [-63, 63.5, 145, .8, 1], [-42, 62, 165, .3, 0], [-43.4, 52.7, 40, .95, 0], [9.6, 0.4, 14, .9, 0], [-26.9, -33.5, 42, .5, 0], [25.5, -21.9, 30, .8, 0], [-8.7, -3.2, 45, .6, 0], [-3.4, -5.6, 75, .3, 0],
  [15.9, 16.3, 27, .95, 0], [24.3, 21.5, 17, .95, 0], [36.7, 31.2, 40, .7, 0], [47.7, 41, 45, .8, 0], [14.1, -4.6, 18, .9, 0], [19.4, 2.8, 26, .9, 0], [23, -7.9, 24, .85, 0], [13.9, -16.1, 50, .6, 0], [18.9, -26, 64, .5, 1], [19.4, -33.2, 80, .4, 0], [26, -37, 90, .4, 0], [16.9, -52.9, 74, .5, 0], [22, -58, 118, .3, 0], [36.2, -63, 95, .4, 0], [-30, -62, 105, .4, 0], [-46, -62, 110, .35, 0], [-62, -50.6, 84, .3, 0], [-60, -36, 60, .5, 0], [47, -14, 45, .6, 0], [70, -20, 92, .5, 1], [76, -12, 80, .4, 0], [73, 12, 70, .5, 0], [67, 40, 100, .5, 1], [73, 31, 113, .5, 0], [-10.1, 73.4, 50, 1, 0], [50.3, 61.8, 31, 1, 0], [53.7, -31.8, 9, 1, 0], [-63.7, -24.5, 17, 1, 0], [-3.4, 1.7, 8, .9, 0], [-28.6, -23.4, 22, .9, 0], [-30.6, -29, 48, .4, 0], [47.6, -1.9, 9, 1, 0], [-31.8, 35.6, 16, .95, 0], [-13.4, 40.4, 25, .9, 0], [-22.6, 37.7, 13, .95, 0], [-35.9, 20.7, 22, .9, 0], [-23.1, 21.6, 19, .95, 0], [5, 41, 12, .9, 0], [4.7, 34, 39, .85, 0], [-1.5, 33.9, 55, .85, 0], [-54.6, 12, 23, .8, 0], [-50, -2, 26, .8, 0], [-45.4, 40.8, 25, .85, 0], [-56, 41, 35, .8, 0]], float)

@njit(parallel=True, cache=True)
def ground(N, EDGE, seas, sr, sd):
    sea = np.zeros((N, N), np.float32); tone = np.zeros((N, N), np.float32); h = np.zeros((N, N), np.float32); hue = np.zeros((N, N), np.float32)
    for j in prange(N):
        y = EDGE - (j + .5) / N * 2 * EDGE
        for i in range(N):
            x = (i + .5) / N * 2 * EDGE - EDGE; r2 = x * x + y * y
            if r2 >= 1.0: k = 1 / np.sqrt(r2) * .99999; x_, y_ = x * k, y * k
            else: x_, y_ = x, y
            z = np.sqrt(max(1 - x_ * x_ - y_ * y_, 0.0)); w = np.zeros(3)
            for a in range(3): w[a] = .170 * (fbm(x_ * 4, y_ * 4, z * 4, 2, 11 + a * 9) - .5) + .150 * (fbm(x_ * 11, y_ * 11, z * 11, 3, 51 + a * 9) - .5) + .045 * (fbm(x_ * 48, y_ * 48, z * 48, 3, 91 + a * 9) - .5)
            px, py, pz = x_ + w[0], y_ + w[1], z + w[2]; l = np.sqrt(px * px + py * py + pz * pz); px /= l; py /= l; pz /= l; keep = 1.0
            for q in range(len(seas)): a = np.arccos(min(1.0, max(-1.0, px * seas[q, 0] + py * seas[q, 1] + pz * seas[q, 2]))) * 57.29578; keep *= 1 - sd[q] * step(sr[q] + 1.9, sr[q] - 1.7, a)
            s = 1 - keep; land = 1 - step(.10, .85, s); f = fbm(x_ * 9, y_ * 9, z * 9, 5, 201); g = fbm(x_ * 34, y_ * 34, z * 34, 5, 231, .58); m = fbm(x_ * 5 + g * .4, y_ * 5, z * 5, 4, 261); c = fbm(x_ * 150, y_ * 150, z * 150, 3, 291)
            sea[j, i] = s; hue[j, i] = fbm(x_ * 3.1, y_ * 3.1, z * 3.1, 3, 321)
            tone[j, i] = (1 - land) * ((m - .5) * .95 + (f - .5) * .45 + (g - .5) * .34 + (c - .5) * .10) + land * ((m - .5) * .55 + (f - .5) * .50 + (g - .5) * .36 + (c - .5) * .12); sea[j, i] = min(1., max(0., s * 1.12 - .04 + (g - .5) * 1.5 * 4 * s * (1 - s) + (c - .5) * .5 * 4 * s * (1 - s)))
            # rugged highlands, the ring of mountains round the great northern basin, and low wrinkles that run through the seas
            e = np.arccos(min(1.0, max(-1.0, x_ * -.2309 + y_ * .5519 + z * .8013))) * 57.29578; ridge = 1 - abs(2 * fbm(x_ * 26, y_ * 26, z * 26, 4, 351, .55) - 1); ring = np.exp(-((e - 20.6) / 2.1) ** 2) * step(.12, .52, .5 + .5 * (x_ * .55 - y_ * .30 + .35)) * (1 - step(.5, .8, s))
            v = 1 - abs(2 * fbm(x_ * 8.5 + g * .3, y_ * 8.5, z * 8.5, 2, 381) - 1); wr = step(.955, .995, v) * (1 - land)
            h[j, i] = land * ((f - .5) * 7.0 + (g - .5) * 3.3 + ridge * ridge * 1.0 + (c - .5) * .55 + .5) + ring * (1.0 + 4.6 * ridge * ridge) + wr * .34 + (1 - land) * ((c - .5) * .10 + (g - .5) * .34)
    return sea, tone, h, hue

# One crater after the other, oldest first. c: where, km: radius, new: how fresh, peak: whether it has one, kind: 1 leaves a bright apron
@njit(cache=True)
def dig(H, A, sea, N, EDGE, KM, c, km, new, peak, bright, seed):
    R = N / 2 / EDGE
    for q in range(len(c)):
        r = km[q] / 1737.4; X, Y, Z = c[q]; cx, cy = (X + EDGE) * R, (EDGE - Y) * R; reach = 2.5 if km[q] > 4 else 2.0; w = int(r * reach * R) + 2; i0, i1, j0, j1 = max(0, int(cx) - w), min(N, int(cx) + w + 1), max(0, int(cy) - w), min(N, int(cy) + w + 1); D = 2 * km[q]
        if D < 16: deep, rim, flat = .190 * D, .036 * D, .0
        else: deep, rim, flat = 1.04 * D ** .301, .236 * D ** .399, min(.72, .30 + .10 * np.log2(D / 16))
        old = new[q]; deep *= .16 + .84 * old; rim *= .22 + .78 * old; ci, cj = min(N - 1, max(0, int(cx))), min(N - 1, max(0, int(cy))); base = 0.0; cnt = 0; big = km[q] > 7
        if big:
            for a in range(24): ii, jj = int(cx + np.cos(a * .2618) * r * R * 1.05), int(cy + np.sin(a * .2618) * r * R * 1.05); ii, jj = min(N - 1, max(0, ii)), min(N - 1, max(0, jj)); base += H[jj, ii]; cnt += 1
            base /= cnt
        for j in range(j0, j1):
            y = EDGE - (j + .5) / R
            for i in range(i0, i1):
                x = (i + .5) / R - EDGE; z2 = 1 - x * x - y * y
                if z2 <= 0: continue
                z = np.sqrt(z2); dx, dy, dz = x - X, y - Y, z - Z; d = np.sqrt(dx * dx + dy * dy + dz * dz) / r
                if d >= reach: continue
                if big: d *= 1 + .13 * (n3(x / r * 1.6 + 5, y / r * 1.6, z / r * 1.6, seed + q) - .5) + .085 * (n3(x / r * 4.2, y / r * 5 + 3, z / r * 5, seed + q) - .5)
                if d < 1:
                    if flat > 0:
                        t = max(0.0, (d - flat) / (1 - flat)); u = n3(x / r * 3.1 + 9, y / r * 3.1, z / r * 3.1, seed + q + 5); v = n3(x / r * 8, y / r * 8 + 2, z / r * 8, seed + q + 6); wall = min(1.05, max(0., t + ((.10 * max(0., u - .35) * np.sin(t * 9.4 + u * 9.) + .16 * (v - .5) * t * (1 - t) * 4) if old > .35 else .10 * (v - .5) * t * (1 - t) * 4))); p = -deep + (deep + rim) * wall ** 1.15
                        if d < flat: p += .10 * deep * (n3(x / r * 9, y / r * 9, z / r * 9, seed + q + 7) - .5) * 2
                        if peak[q] > 0 and d < .32: k = n3(x / r * 7 + 2, y / r * 7, z / r * 7, seed + q + 9); p += deep * (.62 * np.exp(-(d / .105) ** 2) + .55 * np.exp(-(d / .17) ** 2) * max(0., k - .42) * 2.2) * (.4 + .6 * old)
                    else: p = -deep + (deep + rim) * d ** 2.2
                    if big: k = step(1., .82, d) * (.55 + .45 * old); H[j, i] = H[j, i] * (1 - k) + (base + p) * k + (1 - k) * p
                    else: H[j, i] += p
                else: p = rim * d ** -3.1 * (1 - step(reach * .72, reach, d)); H[j, i] += p * ((.65 + .7 * n3(x / r * 6, y / r * 6, z / r * 6, seed + q + 3)) if big else 1.)
                if bright[q] > 0: A[j, i] += bright[q] * ((.55 * step(1.05, .8, d) + .8 * np.exp(-((d - .98) / .13) ** 2)) if d < 1.15 else 0) + bright[q] * .55 * np.exp(-max(0., d - 1) * 1.7)

# Bright rays: streaks of dust thrown out by the youngest craters. Each streak has its own way, length and width, and breaks up on the way
@njit(parallel=True, cache=True)
def rays(A, N, EDGE, c, e1, e2, ang, far, wide, lum, bend, seed):
    for j in prange(N):
        y = EDGE - (j + .5) / N * 2 * EDGE
        for i in range(N):
            x = (i + .5) / N * 2 * EDGE - EDGE; z2 = 1 - x * x - y * y
            if z2 <= 0: continue
            z = np.sqrt(z2); d = np.arccos(min(1., max(-1., x * c[0] + y * c[1] + z * c[2]))) * 57.29578; u, v = x * e1[0] + y * e1[1] + z * e1[2], x * e2[0] + y * e2[1] + z * e2[2]; t = np.arctan2(v, u); s = 0.; n = fbm(x * 30, y * 30, z * 30, 3, seed); m = fbm(x * 95, y * 95, z * 95, 3, seed + 40)
            for q in range(len(ang)):
                if d > far[q]: continue
                a = t - ang[q] - bend[q] * d / far[q]; a = np.arctan2(np.sin(a), np.cos(a))
                if abs(a) > .6: continue
                side = np.sin(a) * min(d, 57.) ; w = wide[q] * (.55 + .8 * d / far[q]); k = np.exp(-(side / w) ** 2)
                if k < .01: continue
                s += lum[q] * k * (1 - d / far[q]) ** .8 * step(.30, .62, n + .18 * (1 - d / far[q])) * (.45 + 1.1 * m)
            A[j, i] += 1.8 * s / (1.2 + s)

@njit(parallel=True, cache=True)
def shade(H, N, EDGE, lx, ly, el, gain, KM):
    out = np.zeros((N, N), np.float32); R = N / 2 / EDGE; ce, se = np.cos(el), np.sin(el)
    for j in prange(1, N - 1):
        y = EDGE - (j + .5) / R
        for i in range(1, N - 1):
            x = (i + .5) / R - EDGE; z2 = 1 - x * x - y * y
            if z2 <= .0004: out[j, i] = 1; continue
            z = np.sqrt(z2); g = gain / 1737.4 * (.45 + .55 * min(1., z / .55)); hx = (H[j, i + 1] - H[j, i - 1]) * .5 * R * g; hy = (H[j - 1, i] - H[j + 1, i]) * .5 * R * g        # slope in the picture plane
            # the picture plane's slope carried over to the ground there: along the ground a step in x is longer near the edge
            nx, ny, nz = x, y, z; ax, ay, az = hx, hy, 0.; k = ax * nx + ay * ny; ax -= k * nx; ay -= k * ny; az -= k * nz; nx -= ax; ny -= ay; nz -= az; l = np.sqrt(nx * nx + ny * ny + nz * nz)
            tx, ty, tz = lx, ly, 0.; k = tx * x + ty * y; tx -= k * x; ty -= k * y; tz -= k * z; m = np.sqrt(tx * tx + ty * ty + tz * tz); tx /= m; ty /= m; tz /= m; Lx, Ly, Lz = x * se + tx * ce, y * se + ty * ce, z * se + tz * ce
            out[j, i] = max(0., (nx * Lx + ny * Ly + nz * Lz) / l) / se
    return out

seas = sph(SEAS[:, 0], SEAS[:, 1]); sea, tone, H, hue = ground(N, EDGE, seas, SEAS[:, 2], SEAS[:, 3]); say('ground'); A = np.zeros((N, N), np.float32)
# Chance craters: on the highlands ten times as many as in the seas; the smaller, the more. The sea has drowned most of the old ones
def chance(n, lo, hi, power, fresh):
    u = rng.random(n); km = (lo ** -power + u * (hi ** -power - lo ** -power)) ** (-1 / power); a = rng.random(n) * 2 * np.pi; z = rng.random(n); s = np.sqrt(1 - z * z); c = np.stack([s * np.cos(a), s * np.sin(a), z], 1); i = np.clip(((c[:, 0] + EDGE) * R).astype(int), 0, N - 1); j = np.clip(((EDGE - c[:, 1]) * R).astype(int), 0, N - 1)
    keep = rng.random(n) < np.where(sea[j, i] > .45, .085, 1 - .75 * sea[j, i]); c, km = c[keep], km[keep]; new = np.clip(rng.random(len(km)) ** fresh, 0, 1); return c, km, new
def put(c, km, new, peak=None, bright=None, seed=500): dig(H, A, sea, N, EDGE, KM, c, km, new, np.zeros(len(km)) if peak is None else peak, np.zeros(len(km)) if bright is None else bright, seed)
c, km, new = chance(1500, 11, 78, 1.6, 1.25); o = np.argsort(-km + 14 * new); put(c[o], km[o], .06 + new[o] * .62, (rng.random(len(o)) < .22) * 1.); say(f'{len(km)} old large craters')
o = np.argsort(CRATERS[:, 3]); C = CRATERS[o]; put(sph(C[:, 0], C[:, 1]), C[:, 2] / 2, C[:, 3], C[:, 4], np.where(C[:, 3] >= 1, .42, 0.), 900); say('named craters')
c, km, new = chance(6800, 4.6, 15, 2.0, 2.4); o = np.argsort(-km); put(c[o], km[o], .05 + new[o] * .80, seed=2000); say(f'{len(km)} middle ones')
c, km, new = chance(int(1.5e5 * (OUT / 2048) ** 1.2), 1.5 * KM, 5.2, 1.85, 1.7); put(c, km, .04 + new * .80, bright=np.where(rng.random(len(km)) < .035, rng.random(len(km)) * .55, 0.)); say(f'{len(km)} small ones')

def star(lon, lat, count, far, wide, lum, seed, ways=None, bend=.10):
    g = np.random.default_rng(seed); c = sph(lon, lat); e1 = np.cross([0, 1, 0], c); e1 /= np.linalg.norm(e1); e2 = np.cross(c, e1); ang = g.random(count) * 2 * np.pi if ways is None else np.asarray(ways, float) * rad; n = len(ang); k = g.random(n) if ways is None else np.ones(n) * .8; return rays(A, N, EDGE, c, e1, e2, ang, far * (.30 + .70 * k ** 1.4), wide * (.6 + .8 * g.random(n)), lum * (.45 + .75 * g.random(n)), (g.random(n) - .5) * bend, seed * 100)
# Angles run from east over north
star(-11.2, -43.3, 34, 30, .75, .62, 3); star(-11.2, -43.3, 0, 74, 1.05, .95, 4, [54, 47, 97, 103, 76, 28, 8, -20, -48, 140, 122, -95]); star(-11.2, -43.3, 60, 7.5, .5, .75, 5)
star(-20.1, 9.6, 46, 15, .62, .66, 6, bend=.9); star(-20.1, 9.6, 34, 7, .5, .70, 7, bend=.5); star(-38, 8.1, 34, 12, .55, .78, 8, bend=.5); star(-47.5, 23.7, 26, 9, .5, .85, 9, bend=.4); star(46.8, 16.1, 0, 11, .8, .9, 10, [8, 60, 78, 118, -28, -52]); star(60.9, -8.9, 20, 13, .7, .42, 11); star(53.7, -31.8, 26, 15, .5, .72, 12); star(-63.7, -24.5, 24, 13, .55, .8, 13); star(-10.1, 73.4, 22, 17, .7, .75, 14); star(50.3, 61.8, 18, 15, .7, .7, 15); star(47.6, -1.9, 0, 6, .28, 1.0, 16, [176, 184]); star(15.9, 16.3, 14, 7, .35, .55, 17); star(26.4, -11.4, 16, 7, .4, .35, 18); star(-22.2, -20.7, 16, 5, .4, .35, 19); star(17.4, 50.2, 16, 6, .4, .35, 20); say('rays')

# Light: from the side the Sun is on just before full moon, low enough to show relief everywhere
light = np.array([.90, .43]); light /= np.linalg.norm(light); S = shade(H, N, EDGE, light[0], light[1], 31 * rad, 2.35, KM); hollow = H - gaussian_filter(H, 7 * N / 3072); wide = H - gaussian_filter(H, 34 * N / 3072); say('light')
ys, xs = np.mgrid[0:N, 0:N]; x, y = (xs + .5) / R - EDGE, EDGE - (ys + .5) / R; r2 = np.minimum(x * x + y * y, 1); z = np.sqrt(1 - r2)
land = 1 - sea; alb = (.600 * land + .205 * sea) * (1 + tone); alb *= 1 - .16 * np.exp(-(((x - .02) / .22) ** 2 + ((y + .10) / .20) ** 2)) * land; alb *= 1 + .10 * np.exp(-(((x + .12) / .42) ** 2 + ((y + .72) / .30) ** 2)) * land
dust = np.clip(A, 0, 1.8); alb = alb + (1.02 - alb) * (1 - np.exp(-dust * (.66 * land + .44 * sea))); alb = np.clip(alb, .07, 1.1)
relief = np.clip(S, 0, 2.4) ** .95; cav = np.clip(1 + .070 * np.clip(hollow, -4, 3) + .030 * np.clip(wide, -6, 4), .55, 1.25)
side = .80 + .20 * np.clip((x * light[0] + y * light[1]) * .70 + z * .72, -1, 1); limb = .74 + .26 * z ** .5; L = alb * (.20 + .80 * relief) * cav * side * limb
warm = (hue - .5) * 2; rgb = np.stack([L * (1.000 + .030 * land + .070 * sea * warm), L * (.985 + .004 * land), L * (.950 - .020 * land - .075 * sea * warm + .040 * sea)], -1)
L99 = np.percentile(L[r2 < .9], 99.3); rgb = rgb / L99 * .92; rgb = np.where(rgb > .70, .70 + (1 - np.exp(-(rgb - .70) / .30)) * .30, rgb); say(f'grade, brightest {L99:.2f}')
srgb = np.where(rgb <= .0031308, rgb * 12.92, 1.055 * np.clip(rgb, 0, 1) ** (1 / 2.4) - .055); img = Image.fromarray((np.clip(srgb, 0, 1) * 255 + .5).astype(np.uint8)).resize((OUT, OUT), Image.LANCZOS)
where = sys.argv[3] if len(sys.argv) > 3 else 'src/world/moon.webp'; img.save(where, quality=QUALITY, method=6); import os; say(f'{where} {OUT} px, {os.path.getsize(where) // 1024} KB')
