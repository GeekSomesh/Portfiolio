# Lays close-ups side by side. Usage: python tools/crops.py columns width name:x0,y0,x1,y1 ...   (names without shots/ and .png) -> shots/crops.png
import sys
from PIL import Image
cols, width = int(sys.argv[1]), int(sys.argv[2]); cells = []
for a in sys.argv[3:]:
    n, b = a.rsplit(':', 1); im = Image.open(f'shots/{n}.png').convert('RGB').crop(tuple(map(int, b.split(',')))); cells.append(im.resize((width, round(im.height * width / im.width)), Image.LANCZOS))
h = max(c.height for c in cells); sheet = Image.new('RGB', (cols * width, h * -(-len(cells) // cols)), (40, 40, 40))
for i, c in enumerate(cells): sheet.paste(c, ((i % cols) * width, (i // cols) * h))
sheet.save('shots/crops.png'); print(sheet.size)
