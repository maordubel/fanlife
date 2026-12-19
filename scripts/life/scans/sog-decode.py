# decode SOG v2 tiles (means, sh0 colour+opacity, scales) into one npz. usage: sog_decode.py <dir> <out.npz> tiles...
# Step 1 for splat-mesh.py: the SOG LOD tiles of arrival.space/old_jaffa (Jaffa3), fetched to a directory outside the repository.
import sys, json, numpy as np
from PIL import Image
root, out, tiles = sys.argv[1], sys.argv[2], sys.argv[3:]
SH_C0 = 0.28209479177387814
P, C, S = [], [], []
for t in tiles:
    m = json.load(open(f'{root}/{t}/meta.json')); n = m['count']
    im = lambda f: np.asarray(Image.open(f'{root}/{t}/{f}').convert('RGBA')).reshape(-1, 4)[:n].astype(np.float64)
    lo, hi = im('means_l.webp'), im('means_u.webp')
    q = (hi[:, :3] * 256 + lo[:, :3]) / 65535.0
    mn, mx = np.array(m['means']['mins']), np.array(m['means']['maxs'])
    v = mn + q * (mx - mn)
    p = np.sign(v) * (np.exp(np.abs(v)) - 1)
    sh = im('sh0.webp'); cb = np.array(m['sh0']['codebook'])
    col = np.clip(0.5 + SH_C0 * cb[sh[:, :3].astype(int)], 0, 1)
    a = sh[:, 3] / 255.0
    sc = im('scales.webp'); scb = np.array(m['scales']['codebook'])
    s = np.exp(scb[sc[:, :3].astype(int)]).max(1)
    P.append(p); C.append(np.c_[col, a]); S.append(s)
P, C, S = np.vstack(P), np.vstack(C), np.concatenate(S)
np.savez_compressed(out, p=P.astype(np.float32), c=C.astype(np.float32), s=S.astype(np.float32))
print(len(P), P.min(0), P.max(0), np.percentile(P, [5, 50, 95], axis=0))
