import sys, numpy as np
from PIL import Image
n = sys.argv[1]; a, b = [Image.open(f'shots/dusk-{k}-{n}.png').convert('RGB') for k in 'ab']; w, h = a.size
s = Image.new('RGB', (w * 2 + 8, h)); s.paste(a, (0, 0)); s.paste(b, (w + 8, 0)); s.save(f'shots/dusk-{n}.png')
g = [np.asarray(i.convert('L'), float) for i in (a, b)]; e = [np.minimum(np.hypot(*np.gradient(q)), 12) for q in g]
# The best match in each quarter of the picture: a shift shows in all four, a wrong size pulls them apart
out = []
for x0, x1 in ((9, w // 2), (w // 2, w - 9)):
    for y0, y1 in ((9, h // 2), (h // 2, h - 9)):
        part = e[1][y0:y1, x0:x1]; out.append(min((np.abs(e[0][max(0, y0 + dy):y1 + dy, x0 + dx:x1 + dx] - part).mean(), dx, dy) for dx in range(-6, 7) for dy in range(-6, 7))[1:] if part.max() > 6 else None)
print('shift in the four quarters', out, 'mean brightness difference', round(float(np.abs(g[0] - g[1]).mean()), 2))
