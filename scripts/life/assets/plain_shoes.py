"""LIFE · the trainer most people wear (MakeHuman shoes05, CC0) came as one modern make: its mark and stripes, a neon
sole, dark plastic heels that read as bare skin under a white toe. A street of the 1980s wears a plain white canvas
shoe with a rubber sole, and nobody wears a maker's mark. Rewrites that one picture inside every body that carries it;
shape, UVs and everything else stay. Run by finish.py after a build; a second run changes nothing.
  python3 plain_shoes.py public/life/assets/cast/*.glb"""
import io, json, struct, sys
import numpy as np
from PIL import Image, ImageFilter

NAME, DONE = 'shoes05_diffuse', 'plain'

def plain(im):
    im = im.convert('RGB'); w, h = im.size; a = np.asarray(im).astype(float).mean(2)
    soft = np.asarray(Image.fromarray(a.astype('uint8')).filter(ImageFilter.GaussianBlur(w / 40))).astype(float)
    y, x = np.mgrid[0:h, 0:w]; y = y / h; x = x / w
    seams = np.clip((a - soft) * 0.12, -5, 5)                       # the stitching and the folds, never the stripes' colour
    weave = 2.2 * np.sin(x * w * 1.9) * np.sin(y * h * 1.9)
    canvas = np.stack([c + seams + weave for c in (232, 229, 220)], 2)
    sole = (y < 0.275) & (x > 0.25) & (y < 0.285 - 0.09 * np.clip((x - 0.55) / 0.2, 0, 1))
    tread = 6 * np.sign(np.sin(x * w * 0.55))
    canvas[sole] = np.stack([np.full_like(a, c) + tread for c in (176, 150, 120)], 2)[sole]
    return Image.fromarray(np.clip(canvas, 0, 255).astype('uint8'))

def rewrite(path):
    raw = open(path, 'rb').read(); n = struct.unpack('<I', raw[12:16])[0]
    doc = json.loads(raw[20:20 + n]); body = raw[28 + n:]
    todo = [i for i in doc.get('images', []) if i.get('name') == NAME and not i.get('extras', {}).get(DONE)]
    if not todo: return False
    place = [v.get('extensions', {}).get('EXT_meshopt_compression', v) for v in doc['bufferViews']]
    views = [bytes(body[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']]) for v in place]
    for i in todo:
        b = io.BytesIO(); plain(Image.open(io.BytesIO(views[i['bufferView']]))).save(b, i['mimeType'].split('/')[1].upper(), quality=86)
        views[i['bufferView']] = b.getvalue(); i.setdefault('extras', {})[DONE] = True
    out = b''
    for v, d in zip(place, views): v['byteOffset'] = len(out); v['byteLength'] = len(d); out += d + b'\0' * (-len(d) % 4)
    doc['buffers'][0]['byteLength'] = len(out)
    js = json.dumps(doc, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4)
    open(path, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(out)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(out), 0x004E4942) + out)
    return True

if __name__ == '__main__':
    print('[shoes]', sum(rewrite(p) for p in sys.argv[1:]), 'of', len(sys.argv) - 1)
