"""LIFE · the site shop's designs, made ready to be worn in the game (lib/life/store/prints.ts).

  python3 -I scripts/life/prints/bake.py <club-colours.json> <download folder> [id …]

FULL PRINT: the flat art on the body, the printer's own sleeve (`/api/shop/pf-art`, the site's recolouring) on the arm, a
strip of the art round the neck. A chest print: the art cut to its own edges, white paper taken off a black ink. Every
product keeps its shop photograph for the hanger. Where a chest print lies is measured on that photograph and printed out.
"""
import io, json, os, sys, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageOps

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..', '..')
OUT = os.path.join(ROOT, 'public', 'life', 'cloth', 'prints'); D = json.load(open(os.path.join(HERE, 'designs.json')))
COL = json.load(open(sys.argv[1])); TMP = sys.argv[2]; ONLY = set(sys.argv[3:])

def get(url, name):
    p = os.path.join(TMP, name)
    if not os.path.exists(p):
        with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'}), timeout=90) as r: b = r.read()
        open(p, 'wb').write(b)
    return Image.open(p)

def save(im, id, f, q=84):
    os.makedirs(os.path.join(OUT, id), exist_ok=True); im.save(os.path.join(OUT, id, f + '.webp'), quality=q, method=6)

def photo(im, side=512):
    """a product's photograph on white, squared on the garment: what the game cuts its hanger from"""
    im = im.convert('RGBA'); bg = Image.new('RGBA', im.size, 'white'); bg.alpha_composite(im); im = bg.convert('RGB')
    box = ImageChops.difference(im, Image.new('RGB', im.size, 'white')).convert('L').point(lambda v: 255 if v > 9 else 0).getbbox() or (0, 0, *im.size)
    s = int(max(box[2] - box[0], box[3] - box[1]) * 1.06); cx, cy = (box[0] + box[2]) // 2, (box[1] + box[3]) // 2
    c = Image.new('RGB', (s, s), 'white'); c.paste(im.crop(box), (s // 2 - cx + box[0], s // 2 - cy + box[1])); return c.resize((side, side), Image.LANCZOS)

BLANK = 'https://images-api.printify.com/mockup/6b0bfe213f5b22f96901f601/18540/102044/a.jpg?camera_label=front-2&s=1200'
def clear(im):
    """the white round a printed garment taken off, two pixels into the cloth, so no pale line shows round it on the hanger"""
    m = im.convert('RGB'); key = (255, 0, 255)
    for at in ((0, 0), (m.width - 1, 0), (0, m.height - 1), (m.width - 1, m.height - 1)): ImageDraw.floodfill(m, at, key, thresh=45)
    a = ImageChops.difference(m, Image.new('RGB', m.size, key)).convert('L').point(lambda v: 255 if v else 0).filter(ImageFilter.MinFilter(5)); o = im.convert('RGBA'); o.putalpha(a); return o

def hung(art, arm):
    """the printed tee without a person in it: the shop photographs it on a model, so the art goes on the shop's own blank tee"""
    t = get(BLANK, 'blank').convert('RGB'); on = ImageChops.difference(t, Image.new('RGB', t.size, 'white')).convert('L').point(lambda v: 255 if v > 6 else 0)
    ImageDraw.floodfill(on, (0, 0), 128); on = on.point(lambda v: 0 if v == 128 else 255)
    c = Image.new('RGB', t.size, 'white'); c.paste(art.resize((640, 958), Image.LANCZOS), (280, 134))
    for flip in (False, True):
        a = arm.rotate(35 if not flip else -35, expand=True, resample=Image.BICUBIC, fillcolor=arm.resize((1, 1)).getpixel((0, 0))).resize((520, 520)); m = Image.new('L', t.size, 0)
        pts = [(385, 150), (300, 470), (330, 640), (60, 640), (60, 150)]; ImageDraw.Draw(m).polygon([(1200 - x if flip else x, y) for x, y in pts], fill=255)
        layer = Image.new('RGB', t.size); layer.paste(a, (20 if not flip else 660, 140)); c.paste(layer, (0, 0), m)
    c = ImageChops.multiply(c, t.point(lambda v: min(255, int(max(0, v - 150) * 2.5)))); out = Image.new('RGB', t.size, 'white'); out.paste(c, (0, 0), on); return out

def whole(im):
    """a panel the shop's photograph shows with no print yet (plain grey) takes the same panel of the other side"""
    im = im.convert('RGBA'); r, g, b, a = im.split(); hi = ImageChops.lighter(ImageChops.lighter(r, g), b); lo = ImageChops.darker(ImageChops.darker(r, g), b)
    m = ImageChops.subtract(hi, lo).point(lambda v: 255 if v < 8 else 0); m = ImageChops.multiply(m, hi.point(lambda v: 255 if 70 < v < 175 else 0)); m = ImageChops.multiply(m, a)
    m = m.filter(ImageFilter.MinFilter(9)).filter(ImageFilter.MaxFilter(15)); im.paste(ImageOps.mirror(im), (0, 0), ImageChops.multiply(m, a)); return im

def full(id, d):
    art = get(D['store'] + d['art'], id + '-art').convert('RGB').resize((802, 1200), Image.LANCZOS)
    save(art, id, 'body', 86); save(art.crop((200, 300, 602, 392)).resize((900, 206), Image.LANCZOS), id, 'collar')
    q = urllib.parse.urlencode({'src': D['store'] + d['art'], 'p': 'sleeve_left', 'w': 1000, 'h': 560, 'c': COL[d['subject']].lstrip('#'), 'v': 3})
    arm = get('https://fanlife.dubelteam.com/api/shop/pf-art?' + q, id + '-arm').convert('RGB'); save(arm.crop((0, 0, 1000, 511)).resize((800, 409), Image.LANCZOS), id, 'arm')
    save(clear(photo(hung(art, arm.crop((0, 0, 1000, 511))))), id, 'tee'); save(clear(photo(get(D['store'] + d['bucket'], id + '-bucket'))), id, 'bucket'); save(clear(photo(whole(get(D['store'] + d['sweat'], id + '-sweat')))), id, 'sweat')
    mean = lambda im: '#%02x%02x%02x' % im.resize((1, 1), Image.BOX).getpixel((0, 0))
    return f"{id}: base {mean(art)} sleeve {mean(arm)}"

def chest(id, d):
    art = get(D['store'] + d['art'], id + '-art').convert('RGBA')
    if d.get('ink'): L = art.convert('L'); art = Image.new('RGBA', art.size, (18, 18, 20, 255)); art.putalpha(L.point(lambda v: 255 - v))
    art = art.crop(art.getchannel('A').point(lambda v: 255 if v > 12 else 0).getbbox()); w = min(640, art.width); art = art.resize((w, round(art.height * w / art.width)), Image.LANCZOS); save(art, id, 'print', 86)
    im = get('https://images-api.printify.com/mockup/' + d['photo'] + '&s=1200', id + '-photo').convert('RGB'); save(photo(im), id, 'tee')
    # the print's own box on the photograph: what is not the shirt's cloth, inside the body and under the neck
    x0, y0, x1, y1 = 330, 310, 870, 960; c = im.crop((x0, y0, x1, y1)).convert('HSV'); _, s, v = c.split()
    m = v.point(lambda q: 255 if q > 110 else 0) if d.get('dark') else ImageChops.lighter(v.point(lambda q: 255 if q < 175 else 0), s.point(lambda q: 255 if q > 60 else 0))
    b = m.getbbox(); k = 0.000785 # metres on a grown man's shirt to one pixel of the shop's photograph (its length is 0.75)
    return f"{id}: w {(b[2] - b[0]) * k:.3f} x {((b[0] + b[2]) / 2 + x0 - 600) * k:.3f} y {(1092 - (b[1] + b[3]) / 2 - y0) * k:.3f} r {art.height / art.width:.4f} (photo {(b[3] - b[1]) / (b[2] - b[0]):.3f})"

jobs = [(full, i, d) for i, d in D['full'].items()] + [(chest, i, d) for i, d in D['chest'].items()]
with ThreadPoolExecutor(6) as ex:
    for r in ex.map(lambda j: j[0](j[1], j[2]), [j for j in jobs if not ONLY or j[1] in ONLY]): print(r)
