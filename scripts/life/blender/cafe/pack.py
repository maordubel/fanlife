"""LIFE · the cafe's pictures, from what room.py rendered to what the game downloads: public/life/cafe/<then|now>.webp and
the mask of the club's own things beside it (<era>-club.webp, white where the page lays the club's colour).
  python -> pack.py <folder room.py wrote>
"""
import os, sys
from PIL import Image, ImageFilter
SRC, OUT = sys.argv[1], 'public/life/cafe'
os.makedirs(OUT, exist_ok=True)
for era in ('then', 'now'):
    f = os.path.join(SRC, f'cafe-{era}.png')
    if not os.path.exists(f): continue
    a = Image.open(f).convert('RGB').filter(ImageFilter.UnsharpMask(1.2, 45, 2)); a.save(f'{OUT}/{era}.webp', quality=82, method=6)
    m = Image.open(os.path.join(SRC, f'club-{era}.png')).convert('L').resize((1600, 800), Image.LANCZOS); c = Image.new('RGBA', m.size, (255, 255, 255, 0)); c.putalpha(m); c.save(f'{OUT}/{era}-club.webp', quality=60, method=6, alpha_quality=70)
    print(era, os.path.getsize(f'{OUT}/{era}.webp') // 1024, 'KB', os.path.getsize(f'{OUT}/{era}-club.webp') // 1024, 'KB')
