# Lays screenshots side by side. Usage: python tools/grid.py columns scale name name ...
import sys
from PIL import Image
c, k, names = int(sys.argv[1]), float(sys.argv[2]), sys.argv[3:]
r = [Image.open(f'shots/{n}.png').convert('RGB') for n in names]; r = [m.resize((int(m.width * k), int(m.height * k)), Image.LANCZOS) for m in r]
W, H = max(m.width for m in r), max(m.height for m in r); s = Image.new('RGB', (W * c, H * -(-len(r) // c)), '#333')
for i, m in enumerate(r): s.paste(m, ((i % c) * W, (i // c) * H))
s.save('shots/grid.png'); print(s.size)
