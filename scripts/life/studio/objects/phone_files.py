"""LIFE · the phone's copy of every street model: `<id>.glb` → `<id>-m.glb`, the same shape with its three maps at 512 px.
A phone read the desk's 1024 px maps, unpacked them (12.6 MB a model, thirty models at once) and kept a second drawing of each,
which its browser can never give back: the street was closed two seconds after it opened (owner's report, 23.12.2026).
Usage: python3 -I scripts/life/studio/objects/phone_files.py [public/life/studio]"""
import glob, io, json, os, struct, sys
from PIL import Image
CAP = 512

def small(data):
    im = Image.open(io.BytesIO(data))
    if max(im.size) <= CAP: return data
    k = CAP / max(im.size); size = (round(im.width * k), round(im.height * k))
    # each channel by itself: the second paint's share is in the alpha, so nothing may be multiplied by it
    out = Image.merge(im.mode, [c.resize(size, Image.LANCZOS) for c in im.split()]); buf = io.BytesIO()
    out.save(buf, 'WEBP', quality=88, method=6, exact=True); return buf.getvalue()

def phone(path):
    b = open(path, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); base = 20 + n + 8
    pictures = {im['bufferView'] for im in j.get('images', [])}; body = bytearray(); views = j['bufferViews']
    spots = []  # every stretch of the file's own buffer, in order: a view's, or the packed one inside it
    for i, v in enumerate(views):
        packed = (v.get('extensions') or {}).get('EXT_meshopt_compression'); at = packed if packed else v
        if at.get('buffer', 0) == 0: spots.append((at.get('byteOffset', 0), i, at))
    for off, i, at in sorted(spots, key=lambda s: s[0]):
        d = b[base + off:base + off + at['byteLength']]
        if i in pictures: d = small(d)
        while len(body) % 8: body.append(0)
        at['byteOffset'] = len(body); at['byteLength'] = len(d); body += d
    while len(body) % 4: body.append(0)
    j['buffers'][0]['byteLength'] = len(body)
    head = json.dumps(j, separators=(',', ':')).encode(); head += b' ' * (-len(head) % 4)
    return struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(head) + 8 + len(body)) + struct.pack('<II', len(head), 0x4E4F534A) + head + struct.pack('<II', len(body), 0x004E4942) + bytes(body)

if __name__ == '__main__':
    root = sys.argv[1] if len(sys.argv) > 1 else 'public/life/studio'; out = sys.argv[2] if len(sys.argv) > 2 else root; was = now = k = 0
    for p in sorted(glob.glob(root + '/*/*.glb')):
        name = os.path.basename(p)[:-4]
        if name.endswith(('-lod1', '-m')): continue
        d = phone(p); q = os.path.join(out, os.path.basename(os.path.dirname(p)), name + '-m.glb'); os.makedirs(os.path.dirname(q), exist_ok=True)
        open(q, 'wb').write(d); was += os.path.getsize(p); now += len(d); k += 1
    print(k, 'models', round(was / 1e6, 1), 'MB to', round(now / 1e6, 1), 'MB')
