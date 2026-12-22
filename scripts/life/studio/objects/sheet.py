"""LIFE · studio: lay look.py's pictures out as one sheet a model (views, flat materials, colour maps, names)."""
import glob, json, os
from PIL import Image, ImageDraw
OUT = os.environ['OUT']
for f in sorted(glob.glob('/tmp/look-*.json')):
    d = json.load(open(f)); tag = os.path.basename(f)[5:-5]; ims = [Image.open(p) for p in d.pop('files')]; maps = d.pop('maps'); w, h = ims[0].size
    names = sorted(d['materials'], key=lambda n: -d['materials'][n]['tri']); rows = (len(maps) + 7) // 8
    s = Image.new('RGB', (w * 2, h * 2 + rows * 200 + 14 * ((len(names) + 3) // 4) + 20), 'white'); g = ImageDraw.Draw(s)
    for i, im in enumerate(ims): s.paste(im, (i % 2 * w, i // 2 * h))
    y = h * 2
    for i, n in enumerate(names):
        m = d['materials'][n]; x, yy = i % 4 * 380, y + i // 4 * 14; g.rectangle((x, yy + 2, x + 10, yy + 12), fill=tuple(m.get('flat', (0, 0, 0)))); g.text((x + 14, yy), f"{n[:34]} {m['tri']}".encode('ascii', 'replace').decode(), fill='black')
    y += 14 * ((len(names) + 3) // 4) + 6
    for i, (p, n) in enumerate(maps):
        s.paste(Image.open(p).convert('RGB').resize((186, 186)), (i % 8 * 190, y + i // 8 * 200)); g.text((i % 8 * 190, y + i // 8 * 200 + 187), n[:30].encode('ascii', 'replace').decode(), fill='black')
    s.save(f'{OUT}/{tag}.jpg', quality=82); json.dump(d, open(f'{OUT}/{tag}.json', 'w'), indent=0, ensure_ascii=False)
