# Hieroglyphs for the carvings (as paths) and for the page (as a small font).
# It also puts the two text fonts in place: Cinzel, cut down to the letters the page uses, and Marcellus as it is (its license asks for that).
# Usage: python tools/signs.py      needs fontTools and brotli
import json, re, shutil
from fontTools.ttLib import TTFont
from fontTools import subset
from fontTools.pens.recordingPen import DecomposingRecordingPen

SRC = 'node_modules/@fontsource/noto-sans-egyptian-hieroglyphs/files/noto-sans-egyptian-hieroglyphs-egyptian-hieroglyphs-400-normal.woff2'
CARVE = '''132F4 1336F 13153 131CB 13219 132F9 13351 132BD 13300 1339F 131FF 131D3 131A4 133CF 132B9 13124 13193 13303 133CC 13216 1308B 131F3 131A3 13143
1305F 13062 13065 13066 13069 131EF 131FC 133D9 13080 13184 13123 133A1 130C0 1315D 133DF 13197 13150 130ED 1313F 13171 13191 1309D 132AA 1340D 13250 1337F 130A7 13000
133C7 131FE 13068 13190 130AD 131BC 13362 13386 133FA 13376 13147 1310E 131F9 1339B 133E4 130D3 13070 1315E 130E0 130E2 130E3 1300F 13171'''.split()
NUM = [*range(0x133FA, 0x13403), *range(0x13386, 0x1338F), *range(0x13362, 0x1336B), *range(0x131BC, 0x131C5), *range(0x130AD, 0x130B6), 0x13190, 0x13068]
PAGE = NUM + [int(c, 16) for c in re.findall(r'\\u\{(13[0-9A-Fa-f]{3})\}', open('src/content.js', encoding='utf8').read())]      # every sign the page uses

font = TTFont(SRC); gs = font.getGlyphSet(); cmap = font.getBestCmap(); k = 1000 / font['head'].unitsPerEm

def contours(ch):
    pen = DecomposingRecordingPen(gs); gs[cmap[ch]].draw(pen); out = []; cur = None
    for op, a in pen.value:
        if op == 'moveTo': cur = {'d': [], 'p': []}; out.append(cur); cur['d'].append(('M', [a[0]])); cur['p'].append(a[0])
        elif op == 'lineTo': cur['d'].append(('L', [a[0]])); cur['p'].append(a[0])
        elif op == 'qCurveTo':
            q = list(a)
            if q[-1] is None: q = q[:-1] + [q[0]]
            for i in range(len(q) - 1):
                e = ((q[i][0] + q[i + 1][0]) / 2, (q[i][1] + q[i + 1][1]) / 2) if i < len(q) - 2 else q[-1]
                cur['d'].append(('Q', [q[i], e])); cur['p'] += [q[i], e]
        elif op == 'curveTo': cur['d'].append(('C', list(a))); cur['p'] += list(a)
    return out

def inside(pt, poly):
    x, y = pt; r = False; j = len(poly) - 1
    for i in range(len(poly)):
        (ax, ay), (bx, by) = poly[i], poly[j]
        if (ay > y) != (by > y) and x < (bx - ax) * (y - ay) / (by - ay) + ax: r = not r
        j = i
    return r

def path(cs, x0, y1): return ''.join(''.join(o + ' '.join(f'{round((x - x0) * k)} {round((y1 - y) * k)}' for x, y in a) for o, a in c['d']) + 'Z' for c in cs)

signs = {}
for code in CARVE:
    cs = contours(int(code, 16)); pts = [p for c in cs for p in c['p']]
    x0, x1, y0, y1 = min(p[0] for p in pts), max(p[0] for p in pts), min(p[1] for p in pts), max(p[1] for p in pts)
    outer = [c for i, c in enumerate(cs) if sum(inside(c['p'][0], o['p']) for j, o in enumerate(cs) if j != i) == 0]
    signs[code] = {'w': round((x1 - x0) * k), 'h': round((y1 - y0) * k), 'mass': path(outer, x0, y1), 'line': path(cs, x0, y1)}
json.dump(signs, open('src/world/signs.json', 'w'), separators=(',', ':'))

def make(src, out, codes, features=('*',)):
    o = subset.Options(); o.flavor = 'woff2'; o.layout_features = list(features); o.notdef_outline = True; o.drop_tables += ['DSIG']
    f = subset.load_font(src, o); s = subset.Subsetter(o); s.populate(unicodes=codes); s.subset(f); subset.save_font(f, out, o)
make(SRC, 'src/fonts/hiero.woff2', PAGE, features=())
latin = [*range(0x20, 0x7F), 0xA0, 0xB5, 0xB7, 0xD7, 0xE9, 0x2013, 0x2018, 0x2019, 0x201C, 0x201D, 0x2026, 0x2192]
make('node_modules/@fontsource-variable/cinzel/files/cinzel-latin-wght-normal.woff2', 'src/fonts/cinzel.woff2', latin)
shutil.copyfile('node_modules/@fontsource/marcellus/files/marcellus-latin-400-normal.woff2', 'src/fonts/marcellus.woff2')
