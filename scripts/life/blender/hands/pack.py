"""LIFE · the close-up games' cut-outs, from what hands.py rendered to what the game downloads: one sheet and the mask of what
belongs to a club, half its size. The atlas (lib/life/hood/acts/scenes/hands-atlas.json) says where each stands: x, y, w, h on
the sheet, the height in metres, and where its middle is.  python -> pack.py <folder hands.py wrote>, from the root of the repository
"""
import glob, json, os, sys
from PIL import Image
SRC, W = sys.argv[1], 2048
PPM = lambda n: 0 if n.startswith('palm') else 640 if n in ('f-lad', 'f-near', 'f-star') else 250 if n.split('-')[0] in ('f', 'u', 'friend', 'cap') else 190 if '-' in n else 0
rows, x, y, tall, at = [], 0, 0, 0, {}
for f in glob.glob(os.path.join(SRC, '*.png')):
    n = os.path.basename(f)[:-4]
    if n.endswith('-club'): continue
    im = Image.open(f).convert('RGBA'); a = im.getchannel('A').point(lambda v: 255 if v > 8 else 0); x0, y0, x1, y1 = a.getbbox()
    if PPM(n): y1 = min(im.height, y1)
    m = Image.open(f[:-4] + '-club.png').convert('L'); rows.append((y1 - y0, n, im.crop((x0, y0, x1, y1)), m.crop((x0, y0, x1, y1)), (im.width / 2 - x0) / (x1 - x0)))
rows.sort(key=lambda r: (-r[0], r[1])); put = []
for h, n, im, m, ax in rows:
    w = im.width; w2, h2 = (w + 5) // 4 * 4, (h + 5) // 4 * 4  # whole mask pixels, and a gap
    if x + w2 > W: x = 0; y += tall; tall = 0
    put.append((x, y, im, m)); at[n] = [x, y, w, h, round(h / PPM(n), 3) if PPM(n) else 0, round(ax, 3) if PPM(n) else .5]; x += w2; tall = max(tall, h2)
H = y + tall; sheet = Image.new('RGBA', (W, H)); mask = Image.new('L', (W, H))
for x, y, im, m in put: sheet.paste(im, (x, y)); mask.paste(m, (x, y))
mask = mask.resize((W // 2, H // 2), Image.LANCZOS); c = Image.new('RGBA', mask.size, (255, 255, 255, 0)); c.putalpha(mask)
O = 'public/life/games/'; sheet.save(O + 'hands.webp', quality=82, method=6, alpha_quality=90); c.save(O + 'hands-club.webp', quality=40, method=6, alpha_quality=80)
json.dump(dict(sorted(at.items())), open('lib/life/hood/acts/scenes/hands-atlas.json', 'w'), separators=(',', ':')); open('lib/life/hood/acts/scenes/hands-atlas.json', 'a').write('\n')
print(W, H, len(at), [os.path.getsize(O + f) // 1024 for f in ('hands.webp', 'hands-club.webp')])
