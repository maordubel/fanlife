#!/usr/bin/env python3 -I
"""Football Kit Archive shirt photographs → public/club-kits/<club>/photos/fka-<id>.webp (29.11.2026).

Input: the zip the owner's Chrome saved from the club's FKA page (fka-photos-<club>.zip: fka-<id>.jpg, the full picture of every
outfield kit the page lists). Kept under the 8.10.2026 kit-source rule for kit photos.

Every picture is CUT OUT of its background (rembg isnet-general-use, the same cut as scripts/kits/ingest-club-photos.py): the largest
piece only, small holes filled, cropped, centred on a transparent 640×640 square. A picture that is not a clean product shot is NOT
kept — the card then shows our drawing alone:
  - worn: a person in the shirt (skin over 2.5% of the cut — arms, neck, face);
  - broken: the cut lost pieces of the shirt (solidity under 0.70 — a shirt with sleeves sits near 0.8), is too small, or stands
    far taller than wide (a whole figure, not a shirt).
Every decision goes to photos/cut.json. Then `npm run kits:svgs -- --club <club>` links what is kept (index `image`).

  python3 scripts/kits/ingest-fka-photos.py <club> <zip> [--jobs 2]
"""
import io, json, os, re, sys, zipfile
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image

SIZE, PAD = 640, 24
_S = None


def _session():
    global _S
    if _S is None:
        from rembg import new_session
        _S = new_session('isnet-general-use')
    return _S


def cut(data):
    import cv2
    from rembg import remove
    im = Image.open(io.BytesIO(data)).convert('RGB')
    im.thumbnail((1000, 1000))
    out = remove(im, session=_session(), post_process_mask=True)
    a = np.array(out); al = a[..., 3]
    n, lab, st, _ = cv2.connectedComponentsWithStats((al > 128).astype(np.uint8), 8)
    if n > 1:
        k = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA])); al = np.where(lab == k, al, 0).astype(np.uint8)
    m = (al > 128).astype(np.uint8)
    inv = (1 - m).astype(np.uint8)
    n2, lab2, st2, _ = cv2.connectedComponentsWithStats(inv, 4)
    H, W = m.shape; area = int(m.sum()); filled = m.copy()
    for k in range(1, n2):
        x, y, w_, h_, ar = st2[k]
        if x > 0 and y > 0 and x + w_ < W and y + h_ < H and ar < 0.06 * max(area, 1):
            filled[lab2 == k] = 1
    al = np.maximum(al, (filled * 255).astype(np.uint8)); a[..., :3] = np.array(im); a[..., 3] = al
    cnts, _ = cv2.findContours(filled, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    sol = 1.0
    if cnts:
        c = max(cnts, key=cv2.contourArea); ha = cv2.contourArea(cv2.convexHull(c))
        sol = float(cv2.contourArea(c) / ha) if ha else 1.0
    # skin on the cut: YCrCb skin box on opaque pixels
    ycc = cv2.cvtColor(np.array(im), cv2.COLOR_RGB2YCrCb)
    skin = (ycc[..., 1] >= 138) & (ycc[..., 1] <= 173) & (ycc[..., 2] >= 77) & (ycc[..., 2] <= 127) & (ycc[..., 0] > 60)
    vis = al > 128
    skin_pct = float((skin & vis).sum()) / max(int(vis.sum()), 1) * 100
    cover = float(vis.sum()) / (H * W) * 100
    img = Image.fromarray(a); bb = img.getbbox()
    return (img.crop(bb) if bb else img), round(sol, 3), round(skin_pct, 2), round(cover, 1)


def mirror(img):
    """How well the cut matches its own mirror image (IoU). A shirt laid flat is close to symmetric;
    a cut that kept a hanger, a hand or a torn half is not."""
    a = np.array(img.convert('RGBA'))[..., 3] > 128
    if not a.any():
        return 0.0
    ys, xs = np.where(a); a = a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    m = a[:, ::-1]
    return round(float((a & m).sum()) / max(int((a | m).sum()), 1), 3)


MIRROR_MIN = 0.66


def place(c):
    w, h = c.size; s = (SIZE - 2 * PAD) / max(w, h)
    im = c.resize((max(1, round(w * s)), max(1, round(h * s))), Image.LANCZOS)
    canvas = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0))
    canvas.paste(im, ((SIZE - im.width) // 2, (SIZE - im.height) // 2), im)
    return canvas


def job(args):
    fid, data, out = args
    try:
        c, sol, skin, cover = cut(data)
    except Exception as e:  # noqa: BLE001
        return fid, {'kept': False, 'why': f'cut failed: {str(e)[:80]}'}
    rec = {'solidity': sol, 'skinPct': skin, 'coverPct': cover, 'mirror': mirror(c)}
    path = f'{out}/fka-{fid}.webp'
    flat = skin <= 12 and rec['mirror'] >= 0.85 and sol >= 0.85  # a red shirt laid flat reads as 'skin'
    if skin > 2.5 and not flat:
        rec.update(kept=False, why='worn: a person in the shirt')
    elif sol < 0.70 or cover < 8 or c.height > 1.6 * c.width or rec['mirror'] < MIRROR_MIN:
        rec.update(kept=False, why='broken cut')
    else:
        place(c).save(path, 'WEBP', quality=86, method=6)
        rec['kept'] = True
    if not rec['kept'] and os.path.exists(path):
        os.remove(path)
    return fid, rec


def prune(club):
    """Re-check the cut-outs already on disk with the mirror test and drop the lopsided ones."""
    out = f'public/club-kits/{club}/photos'
    meta = json.load(open(f'{out}/cut.json'))
    for k, rec in meta['photos'].items():
        path = f'{out}/{k}.webp'
        if not rec.get('kept') or not os.path.exists(path):
            continue
        rec['mirror'] = mirror(Image.open(path))
        if rec['mirror'] < MIRROR_MIN:
            rec.update(kept=False, why='broken cut'); os.remove(path)
    meta['kept'] = sum(r['kept'] for r in meta['photos'].values())
    json.dump(meta, open(f'{out}/cut.json', 'w'), indent=1)
    print(club, 'kept', meta['kept'], 'of', len(meta['photos']))


if __name__ == '__main__':
    if sys.argv[1] == '--prune':
        for c in sys.argv[2:]:
            prune(c)
        sys.exit(0)
    club, zpath = sys.argv[1:3]
    redo = None
    if '--redo-worn' in sys.argv:  # re-judge only the 'worn' rejects that might be red fabric
        prev = json.load(open(f'public/club-kits/{club}/photos/cut.json'))['photos']
        redo = {k[4:] for k, r in prev.items() if r.get('why', '').startswith('worn') and r.get('skinPct', 99) <= 12}
    jobs = int(sys.argv[sys.argv.index('--jobs') + 1]) if '--jobs' in sys.argv else 2
    out = f'public/club-kits/{club}/photos'
    os.makedirs(out, exist_ok=True)
    with zipfile.ZipFile(zpath) as z:
        work = [(m[1], z.read(n), out) for n in z.namelist() if (m := re.fullmatch(r'fka-(\d+)\.jpg', os.path.basename(n))) and (redo is None or m[1] in redo)]
    log = json.load(open(f'{out}/cut.json'))['photos'] if redo is not None else {}
    with ProcessPoolExecutor(jobs) as ex:
        for fid, rec in ex.map(job, work, chunksize=4):
            log[f'fka-{fid}'] = rec
    json.dump({'club': club, 'model': 'isnet-general-use', 'kept': sum(r['kept'] for r in log.values()), 'photos': dict(sorted(log.items()))},
              open(f'{out}/cut.json', 'w'), indent=1)
    print(f'{club}: {sum(r["kept"] for r in log.values())} cut out, {sum(not r["kept"] for r in log.values())} left out')
