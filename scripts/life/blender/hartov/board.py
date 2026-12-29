"""LIFE · Har-Tov's board as it hangs today: white between two red edges, its name in both scripts (rule life-hartov-front).
  python -I board.py DIR   (writes DIR/sign.png; the letters are the house's own faces, public/fonts)"""
import os, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../../public/fonts/'); W, H = 2048, 600
im = Image.new('RGB', (W, H), '#e3e1e2'); g = ImageDraw.Draw(im); red, ink = '#d23329', '#b03a3f'
for a, b in ((0, 118), (W - 118, W)): g.rectangle((a, 0, b, H), fill=red)
lat = lambda s: ImageFont.truetype(R + 'heebo-latin-800-normal.woff2', s); heb = lambda s, w=800: ImageFont.truetype(R + f'heebo-hebrew-{w}-normal.woff2', s)
def put(t, x, y, f, gap=0):
    w = sum(f.getlength(c) + gap for c in t) - gap; x -= w / 2
    for c in t: g.text((x, y), c, font=f, fill=ink, anchor='ls'); x += f.getlength(c) + gap
rtl = lambda t: t[::-1]
put('HAR-TOV', 505, 225, lat(136), 6); put('CNC', 505, 365, lat(84), 8); put('WWW.HAR-TOV.COM', 505, 495, lat(58), 6)
H1, dash = heb(158), lat(150); y = 225; x = 1530
wt = [rtl('הר'), '-', rtl('טוב')]; put(wt[2], x - 150, y, H1, 10); put('-', x + 5, y, dash); put(wt[0], x + 125, y, H1, 10)
put(rtl('עיבוד שבבי'), 1530, 365, heb(98), 6); put('03-6814874', 1530, 495, lat(66), 6)
# the drawing between them: a turned part, in a thin pale line
L = Image.new('L', (W, H), 0); q = ImageDraw.Draw(L); cx, cy = 985, 330
for a, b, c, d in ((-125, -70, 125, 120), (-88, -42, 88, 84), (-34, -10, 34, 42)): q.ellipse((cx + a, cy + b, cx + c, cy + d), outline=150, width=7)
q.line((cx - 118, cy, cx - 60, cy - 120), fill=150, width=7); q.line((cx - 60, cy - 120, cx + 30, cy - 150), fill=150, width=7); q.line((cx + 30, cy - 150, cx + 110, cy - 20), fill=150, width=7)
im.paste(Image.new('RGB', (W, H), '#c9868c'), (0, 0), L); im.filter(ImageFilter.GaussianBlur(1.1)).save(sys.argv[1] + '/sign.png')
