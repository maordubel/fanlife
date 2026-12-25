"""LIFE · the paper films: the things taken from the house's own art library on Drive (rule our-own-art-first), found through its index
(docs/fanlife/drive-library/index.json). Each piece is fetched by its id, cut from its background, taken down to newsprint grey
and given a paper edge, so a radio of one pack and a shirt of another lie on one sheet as one hand's cuttings. What was red in
the source (a scarf, a shirt) goes to a second file, `<name>-c.webp`, a mask the page fills with the club's own colour: one
picture, every club, and never another club's red. Run: python3 scripts/life/paper/drive.py [folder to keep the sources in] [names]"""
from PIL import Image, ImageFilter, ImageOps
from scipy import ndimage as nd
import numpy as np, pathlib, sys, tempfile, urllib.request
OUT = pathlib.Path('public/life/paper'); KEEP = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else tempfile.mkdtemp()); ONLY = set(sys.argv[2:]); KEEP.mkdir(parents=True, exist_ok=True)
ELECTRIC, BOXES, SCHOOL, BAGS = '1HzKbzePImZJL1oWMFQQ_PnxJKKgJk9nv', '1SxdvES-wJRXsY7Zdi4R3Gc-45VTkrPLr', '1tkYhn23rv4PxQGliow6waH5XCRUUk4lB', '1OFXOsa_SSiC8T6UOyYsiyGUFfA0c7FUw'
# name: (Drive id, box in the source or None for the whole of it, 'a' it has its own edge / 'k' a light background is taken off, longest side)
CUTS = {
  'phone99': (ELECTRIC, (157, 16, 335, 327), 'a', 300), 'phone10': (ELECTRIC, (674, 15, 863, 325), 'a', 300), 'transistor': (ELECTRIC, (94, 345, 425, 637), 'a', 380),
  'kitbag': (SCHOOL, (1035, 332, 1496, 640), 'a', 440), 'leaf': (BOXES, (1064, 655, 1486, 981), 'a', 420), 'bigdrum': (SCHOOL, (98, 9, 464, 339), 'a', 400), 'ticket': (BOXES, (42, 691, 489, 961), 'a', 360),
  'keys': (BAGS, (1203, 45, 1508, 309), 'a', 380), 'envelope': ('1TWoan-mk-icDiP68c-5-2TeI8Eq70wPu', None, 'a', 380), 'shirt': ('1kz9_rAsSUArZpD5mFGOE-lT8pSUi099c', None, 'a', 460), 'scarf': ('11kuAmD1cNgocBNBc0OI1Eg5tlftrVukk', None, 'a', 380),
  'boombox': ('1Wr8cCvHQmFn3LMZsc8RhrmRxlq0URxFs', (440, 10, 1120, 576), 'k', 420), 'newspaper': (ELECTRIC, (1086, 661, 1492, 1003), 'a', 440), 'tv80': ('1gT1wMxNxQKMdwnlGUwCw4b-HbLZp0RuB', None, 'k', 380),
  'child-hand': ('1WFQgoo9mdTo54Y00IQGxV0xPTKyIjkJe', None, 'k', 600), 'hug': ('1sLUsBbMkun3htpKKdzfKX9hlfSbgDo8f', None, 'k', 540), 'old': ('1ljZuhlkzYor0P5GOEBkidXDtgRtu5VKS', None, 'k', 540), 'walk': ('1oiBV6eaLtgBQdSRbaKOkzUKu5XTBwjvQ', None, 'k', 540), 'bus-seat': ('1eeau5tz6hAzPNRLSZgawxbMMEoc2rIyE', None, 'k', 520),
}
# whole pictures, printed: (Drive id, crop as parts of its width and height)
PRINTS = {'home-radio': ('1_NumPOzB5u2tpshqJ0kfpv04fVLGq_3C', (.135, .1, .9, .92)), 'team-bus': ('17uPGtrC1oWXOH3dcihPVoMoGcjb5xXGX', (.1, .08, .92, .98)), 'bootlaces': ('1-3uWGa4a9WwBQI89hNw124HPHW4HQVjz', (.14, 0, .94, 1))}
INK, PAPER = np.array([32, 30, 36.]), np.array([240, 232, 220.])
def source(i: str) -> Image.Image:
    f = KEEP / i
    if not f.exists(): f.write_bytes(urllib.request.urlopen(f'https://drive.usercontent.google.com/download?id={i}&export=download&confirm=t', timeout=60).read())
    return Image.open(f).convert('RGBA')
def grey(rgb: np.ndarray, lift: np.ndarray | None = None) -> np.ndarray:
    g = np.asarray(ImageOps.autocontrast(Image.fromarray(rgb.astype('uint8')).convert('L'), cutoff=.5), float) / 255
    if lift is not None: g = np.where(lift > .3, np.clip(g * 1.25 + .3, 0, 1), g)   # under the club's colour the paper is light, and the colour multiplies on it
    y, x = np.mgrid[0:g.shape[0], 0:g.shape[1]]; dot = np.sin((x + y) * np.pi / 2.6) * np.sin((x - y) * np.pi / 2.6) * .07
    return INK + (PAPER - INK) * np.clip(.03 + g ** .9 * .95 + dot * (1 - abs(g - .5)), 0, 1)[..., None]
def red(rgb: np.ndarray) -> np.ndarray:
    r, g, b = (rgb[..., i].astype(float) for i in range(3)); return np.clip((r - np.maximum(g, b) - 46) / 40, 0, 1)
def cut(name: str, i: str, box, how: str, side: int) -> None:
    im = source(i)
    if box: im = im.crop(box)
    if how == 'k':   # the paper behind it: what is like the border and joined to it, its soft shadow with it
        a = np.asarray(im.convert('RGB'), float); edge = np.concatenate([a[:6].reshape(-1, 3), a[:, :6].reshape(-1, 3), a[:, -6:].reshape(-1, 3)]); bg = np.median(edge, 0)
        lum, sat = a.mean(2), a.max(2) - a.min(2); blur = ndblur(a); rough = np.abs(a - blur).mean(2)
        like = (np.abs(a / np.maximum(lum, 1)[..., None] - bg / bg.mean()).max(2) < .075) & (lum > bg.mean() * .6) & (rough < 9)
        L, _ = nd.label(like); out = np.isin(L, np.unique(np.concatenate([L[0], L[:, 0], L[:, -1], L[-1]]))) & like
        solid = nd.binary_opening(~out, iterations=2); L, n = nd.label(nd.binary_dilation(solid, iterations=4)); size = nd.sum(solid, L, range(1, n + 1)); keep = np.isin(L, 1 + np.flatnonzero(size > size.max() * .06)) & solid
        im.putalpha(Image.fromarray((nd.binary_fill_holes(keep) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(.8)))
    im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 60 else 0).getbbox()); im.thumbnail((side, side), Image.LANCZOS)
    pad = Image.new('RGBA', (im.width + 20, im.height + 20)); pad.paste(im, (10, 10)); al = pad.getchannel('A')
    flat = Image.alpha_composite(Image.new('RGBA', pad.size, (120, 120, 120, 255)), pad); rgb = np.asarray(flat.convert('RGB')); hot = red(rgb) * (np.asarray(al) / 255)
    ring = al.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(1)); out = Image.new('RGBA', pad.size, (247, 242, 233, 255)); out.putalpha(ring)
    top = Image.fromarray(grey(rgb, hot).astype('uint8')).convert('RGBA'); top.putalpha(al); out.alpha_composite(top); out.save(OUT / f'{name}.webp', quality=72, method=6)
    if (hot > .5).mean() > .012: m = Image.new('RGBA', pad.size, (0, 0, 0, 0)); m.putalpha(Image.fromarray((hot * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(.7))); m.save(OUT / f'{name}-c.webp', quality=60, method=6); print(name, pad.size, 'club colour')
    else: (OUT / f'{name}-c.webp').unlink(missing_ok=True); print(name, pad.size)
def ndblur(a: np.ndarray) -> np.ndarray: return np.stack([nd.uniform_filter(a[..., i], 9) for i in range(3)], 2)
for name, (i, box, how, side) in CUTS.items():
    if not ONLY or name in ONLY: cut(name, i, box, how, side)
for name, (i, (a, b, c, d)) in PRINTS.items():
    if ONLY and name not in ONLY: continue
    im = source(i).convert('RGB'); w, h = im.size; im = ImageOps.fit(im.crop((int(a * w), int(b * h), int(c * w), int(d * h))), (600, 430), Image.LANCZOS)
    Image.fromarray(grey(np.asarray(im)).astype('uint8')).save(OUT / f'{name}.webp', quality=60, method=6); print(name)
