"""LIFE · a leaf is green all over. The pot plant in set-home was unwrapped past its own leaf picture, so the bake gave
two thirds of every big leaf the picture's empty grey. This paints those patches (neutral, light, not metal) as leaf, in the
finished GLB, and changes nothing else. Run after the scene is baked:  python3 leaf_green.py public/life/studio/street/set-home.glb"""
import io, json, struct, sys
import numpy as np
from PIL import Image, ImageFilter

path = sys.argv[1]
raw = open(path, 'rb').read(); n = struct.unpack('<I', raw[12:16])[0]
doc = json.loads(raw[20:20 + n]); body = raw[28 + n:]
# (packed geometry lies where its meshopt extension says; its own view is only the unpacked size)
place = [v.get('extensions', {}).get('EXT_meshopt_compression', v) for v in doc['bufferViews']]
views = [bytes(body[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']]) for v in place]
mat = doc['materials'][0]['pbrMetallicRoughness']
def source(t): x = doc['textures'][t['index']]; return x.get('source', next((e['source'] for e in x.get('extensions', {}).values() if 'source' in e), None))
ia, io_ = source(mat['baseColorTexture']), source(mat['metallicRoughnessTexture'])
def load(i): return Image.open(io.BytesIO(views[doc['images'][i]['bufferView']]))
al = load(ia); a = np.asarray(al.convert('RGB')).astype(float); orm = np.asarray(load(io_).convert('RGB').resize(al.size)).astype(float)
hi, lo = a.max(2), a.min(2)
m = (hi > 105) & (hi < 200) & (hi - lo < 16) & (a[..., 2] - a[..., 0] < 9) & (a[..., 1] <= a[..., 0] + 5) & (orm[..., 2] < 60) & (orm[..., 1] > 90)
m = np.asarray(Image.fromarray((m * 255).astype('uint8')).filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.MinFilter(5))) > 0
rng = np.random.default_rng(7); h, w = m.shape
def cloud(s): return np.asarray(Image.fromarray((rng.random((h // s + 1, w // s + 1)) * 255).astype('uint8')).resize((w, h), Image.BICUBIC)) / 255
tone = 0.78 + 0.3 * cloud(24) + 0.14 * cloud(5)
veins = 1 - 0.12 * (np.sin((np.arange(w)[None, :] + 0.6 * np.arange(h)[:, None]) * 0.9) > 0.86)
out = a.copy()
for k, c in enumerate((52, 96, 34)): out[..., k][m] = np.clip(c * tone * veins, 0, 255)[m]
print('painted', int(m.sum()), 'of', m.size)
fmt = doc['images'][ia]['mimeType'].split('/')[1].upper(); buf = io.BytesIO()
Image.fromarray(out.astype('uint8')).save(buf, fmt, quality=90); views[doc['images'][ia]['bufferView']] = buf.getvalue()
bin_, at = b'', 0
for v, d in zip(place, views):
    v['byteOffset'] = len(bin_); v['byteLength'] = len(d); bin_ += d + b'\0' * (-len(d) % 4)
doc['buffers'][0]['byteLength'] = len(bin_)
js = json.dumps(doc, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4)
open(path, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(bin_)) + struct.pack('<II', len(js), 0x4E4F534A) + js + struct.pack('<II', len(bin_), 0x004E4942) + bin_)
Image.fromarray(out.astype('uint8')).save(sys.argv[2]) if len(sys.argv) > 2 else None
