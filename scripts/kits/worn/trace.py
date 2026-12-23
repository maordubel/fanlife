"""The cloth's own design, traced off the archive's catalogue drawing (public/club-kits/<club>/cof) into the shirt's metres:
panels, sashes, raglans, piping, tiger stripes, camouflage. The crest, the maker, the sponsor and the league's patches are
taken out first and the cloth under them is filled in from its own column; where they sat is measured and handed back.
    from trace import trace;  t = trace('public/club-kits/aek-athens/cof/gre_aek_1_2223.png')
"""
import numpy as np, cv2
from PIL import Image
CX, KX = 74.2, .235 / 41.8
YS = ([5, 55, 124], [.699, .336, 0.])   # the shoulder at the neck, the armpit, the hem
def X(px): return (px - CX) * KX
def Y(py): return np.where(np.asarray(py, float) < 55, .336 + (55 - np.asarray(py, float)) * (.363 / 50), (124 - np.asarray(py, float)) * (.336 / 69))
# the drawing's right sleeve: shoulder, cuff above, cuff below, armpit → across the sleeve from its top line, up from the cuff
ARM = cv2.getPerspectiveTransform(np.float32([[31, 11], [1, 37], [18, 61.5], [31, 56]]), np.float32([[0, .235], [0, 0], [.185, 0], [.225, .1]]))
def lab(rgb): return cv2.cvtColor(np.float32(rgb).reshape(1, -1, 3) / 255, cv2.COLOR_RGB2LAB)[0]
hexa = lambda c: '#%02x%02x%02x' % tuple(int(round(v)) for v in c)
def palette(px, d, most):
    """the inks, the commonest first; a colour that only ever lies between two others is their soft edge, not an ink"""
    q, n = np.unique(px, axis=0, return_counts=True); o = np.argsort(-n); q, n = q[o].astype(float), n[o]; L = lab(q); inks = []; tot = n.sum()
    for i in range(min(len(q), 400)):
        near = np.linalg.norm(L - L[i], axis=1) < d * .6; share = n[near].sum() / tot
        if share < .006 or any(np.linalg.norm(L[i] - L[j]) < d for j in inks): continue
        mix = False
        for a in inks:
            for b in inks:
                if a >= b: continue
                v = q[b] - q[a]; t = np.dot(q[i] - q[a], v) / max(1, np.dot(v, v))
                if .08 < t < .92 and np.linalg.norm(q[a] + v * t - q[i]) < (44 if share < .022 else 16) and share < .05: mix = True
        if not mix: inks.append(i)
        if len(inks) >= most: break
    return q[inks], L[inks]
def fill(lb, bad):
    """each lost pixel takes the nearest cloth above or below it, then beside it"""
    out = lb.copy(); h, w = lb.shape
    for x in range(w):
        ok = np.where(~bad[:, x])[0]
        if len(ok):
            for y in np.where(bad[:, x])[0]: out[y, x] = lb[ok[np.argmin(np.abs(ok - y))], x]
        else: out[:, x] = -1
    if (out < 0).any():
        from scipy.ndimage import distance_transform_edt as edt
        idx = edt(out < 0, return_distances=False, return_indices=True); out = out[tuple(idx)]
    return out
def cost(c, W):
    """a break between the filled part and the cloth around it weighs far more than an edge inside it"""
    v, h = c[1:] != c[:-1], c[:, 1:] != c[:, :-1]; rim = v[0].sum() + v[-1].sum() + h[:, 0].sum() + h[:, -1].sum(); return 4 * rim + .25 * (v.sum() + h.sum())
def mode(rows): return np.array([np.bincount(c).argmax() for c in rows.T])
def nearest(lb, bad):
    from scipy.ndimage import distance_transform_edt as edt
    return lb[tuple(edt(bad, return_distances=False, return_indices=True))] if bad.any() and not bad.all() else lb
def heal(lb, box, known):
    """the cloth under one mark: of the ways it could go on (the mark alone lifted off, the cloth running straight through at any
    slant, down or across) the one that leaves the fewest edges is the cloth's own"""
    x0, y0, x1, y1 = box; W = lb[y0 - 1:y1 + 1, x0 - 1:x1 + 1].copy(); h, w = W.shape; best = None
    T_, B_ = mode(lb[max(0, y0 - 4):y0, x0 - 1:x1 + 1]), mode(lb[y1:y1 + 4, x0 - 1:x1 + 1]); L_, R_ = mode(lb[y0 - 1:y1 + 1, max(0, x0 - 3):x0].T), mode(lb[y0 - 1:y1 + 1, x1:x1 + 3].T)
    def offer(c, tax=0):
        nonlocal best
        k = cost(c, W) + tax * 6
        if best is None or k < best[0]: best = (k, c)
    m = np.zeros((h, w), np.uint8)
    for v in np.unique(W):
        n, l, st, _ = cv2.connectedComponentsWithStats(np.uint8(W == v), connectivity=4)
        for i in range(1, n):
            x, y, ww, hh, _ = st[i]
            if x > 0 and y > 0 and x + ww < w and y + hh < h: m[l == i] = 1
    m = cv2.dilate(m, np.ones((3, 3), np.uint8)); m[0] = m[-1] = 0; m[:, 0] = m[:, -1] = 0
    offer(nearest(W, m > 0))
    yy, xx = np.mgrid[:h, :w]; hold = np.zeros((h, w), bool); hold[0] = hold[-1] = True; hold[:, 0] = hold[:, -1] = True
    for s in np.arange(-1.4, 1.41, .1):
        up = yy < h / 2; c = np.where(up, T_[np.clip(np.round(xx - s * yy).astype(int), 0, w - 1)], B_[np.clip(np.round(xx + s * (h - 1 - yy)).astype(int), 0, w - 1)]); offer(np.where(hold, W, c), abs(s))
        lf = xx < w / 2; c = np.where(lf, L_[np.clip(np.round(yy - s * xx).astype(int), 0, h - 1)], R_[np.clip(np.round(yy + s * (w - 1 - xx)).astype(int), 0, h - 1)]); offer(np.where(hold, W, c), abs(s))
    lb[y0 - 1:y1 + 1, x0 - 1:x1 + 1] = best[1]
def outlines(lb, n, base, to, eps=.55, least=5, k=8, soft=.6):
    """the areas of every ink but the cloth's own as smooth shapes, the big ones first"""
    out = []
    for i in range(n):
        if i == base: continue
        m = np.float32(lb == i)
        if m.sum() < least: continue
        big = cv2.GaussianBlur(cv2.resize(cv2.copyMakeBorder(m, 1, 1, 1, 1, cv2.BORDER_REPLICATE), None, fx=k, fy=k, interpolation=cv2.INTER_LINEAR), (0, 0), k * soft)
        cs, hi = cv2.findContours(np.uint8(big > .47), cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
        for c, h in zip(cs, hi[0] if hi is not None else []):
            a = cv2.contourArea(c) / k / k
            if a < least: continue
            p = cv2.approxPolyDP(c, eps * k * .5, True)[:, 0].astype(float) / k - 1 + .5 / k - .5
            if len(p) < 3: continue
            hole = h[3] >= 0; ink = i
            if hole:  # what shows through the hole is painted over it
                q = np.zeros(m.shape, np.uint8); cv2.fillPoly(q, [np.int32(np.round(p))], 1); u, v = np.unique(lb[(q > 0) & (lb != i)], return_counts=True)
                if not len(u) or u[np.argmax(v)] != base: continue
                ink = base
            out.append((a, ink, to(p)))
    if len(out) > 90: return outlines(lb, n, base, to, eps * 1.7, least * 1.7, k, soft)
    out.sort(key=lambda o: -o[0]); return [(i, p) for _, i, p in out]
def boxes(diff, x0, y0, x1, y1):
    """the ink box of what does not belong to the cloth, inside a field of the drawing"""
    f = diff[y0:y1, x0:x1]; n, l, s, c = cv2.connectedComponentsWithStats(np.uint8(cv2.dilate(np.uint8(f), np.ones((2, 3), np.uint8))), connectivity=8)
    s = [q for q in s[1:] if q[4] >= 8]
    if not s: return None
    a, b, c, d = min(q[0] for q in s), min(q[1] for q in s), max(q[0] + q[2] for q in s), max(q[1] + q[3] for q in s); return [x0 + a, y0 + b, x0 + c, y0 + d]
def trace(path, d=11, most=5, stripes=False, keep=(), sp=(43, 42, 107, 77), sym=None, cols_=0, tex=0, edge=34, eps=.55, least=5, plain=False):
    im = Image.open(path).convert('RGBA'); a = np.asarray(im)[:135, :150].astype(np.uint8); rgb = a[..., :3].astype(float); on = a[..., 3] > 200
    H, W = on.shape; yy, xx = np.mgrid[:H, :W]; n, l = cv2.connectedComponents(np.uint8(on)); on = l == l[90, 74]
    inside = cv2.erode(np.uint8(on), np.ones((5, 5), np.uint8), borderValue=0) > 0
    neck = (yy < 21) & (np.abs(xx - CX) < 19 - np.maximum(0, yy - 8) * .75); hem = yy > 121
    bad = ~inside | neck | hem; F = np.zeros((H, W), bool)
    for x0, y0, x1, y1 in [(45, 25, 61, 43), (90, 17, 114, 45), (64, 22, 88, 45), sp]:
        if (x0, y0) not in keep: F[y0:y1, x0:x1] = True
    P = np.zeros((H, W), bool)
    for m in (lambda x: x, lambda x: 2 * CX - x): u = m(xx); P |= (np.abs((u - 15) * .8 + (yy - 29) * -.6) < 9) & (np.abs((u - 15) * .6 + (yy - 29) * .8) < 10)
    cols, L = palette(rgb[inside & ~F & ~P & ~neck & ~hem], d, most); PX = lab(rgb.reshape(-1, 3)); keep_ = list(range(len(cols)))
    first = np.linalg.norm(PX[:, None] - L[None], axis=2).argmin(1).reshape(H, W)
    for i in range(len(cols) - 1, 0, -1):   # an ink that is nowhere wide and lies between two others is their blur
        k = np.uint8((first == i) & inside & ~F & ~P & ~neck & ~hem); wide = cv2.erode(k, np.ones((3, 3), np.uint8)).sum() / max(1, k.sum())
        for a_ in keep_:
            for b_ in keep_:
                if i in (a_, b_) or a_ >= b_ or i not in keep_: continue
                v = cols[b_] - cols[a_]; t = np.dot(cols[i] - cols[a_], v) / max(1, np.dot(v, v))
                if wide < .1 and .1 < t < .9 and np.linalg.norm(cols[a_] + v * t - cols[i]) < 60: keep_.remove(i)
    cols, L = cols[keep_], L[keep_]; D = np.linalg.norm(PX[:, None] - L[None], axis=2).reshape(H, W, -1); lb = D.argmin(2)
    band = np.zeros((H, W), bool)
    if stripes:  # the maker's stripes down the shoulder are sewn on by the record itself
        top = np.array([np.argmax(on[:, x]) if on[:, x].any() else 0 for x in range(W)])
        band = (yy - top[None] < 9) & (np.abs(xx - CX) > 13) & (np.abs(xx - CX) < 72) & ~((yy > 44))
    body = np.abs(xx - CX) < 42.5; arm = xx < 37
    raw = fill(lb, bad | P | band); fields = [f for f in [(64, 22, 88, 45), (45, 25, 61, 43), (90, 17, 114, 45), sp] if (f[0], f[1]) not in keep]
    mir = np.clip((2 * CX - xx).round().astype(int), 0, W - 1); known = inside & ~F & ~P & ~neck & ~hem & ~band; both = known & known[yy, mir] & body
    same = np.zeros((H, W), bool)
    for dx in (-1, 0, 1): same |= raw == raw[yy, np.clip(mir + dx, 0, W - 1)]
    even = same[both].mean()
    if cols_:   # upright stripes: under the marks they stand where they stand lower down
        for x0, y0, x1, y1 in fields + [(45, cols_, 104, 78)]: raw[y0:y1, x0:x1] = mode(raw[82:112, x0:x1])
        fields = []; sym = False
    if tex:   # a print all over: what a mark hides is taken from the same cloth lower down
        for x0, y0, x1, y1 in fields: d_ = tex if y0 > 40 else tex + 24; raw[y0:y1, x0:x1] = raw[y0 + d_:y1 + d_, x0:x1]
        sym = False; fields = []
    if sym or (sym is None and even > .92):   # a shirt with two like halves: what a mark hides on one side is seen on the other
        k0 = known | ~F; take = (xx > CX) & k0[yy, mir] & body; raw = np.where(take, raw[yy, mir], raw); left = (xx < CX) & ~k0 & k0[yy, mir] & body; raw = np.where(left, raw[yy, mir], raw)
        for f in fields: heal(raw, f, None)
        raw = np.where((xx > CX) & body, raw[yy, mir], raw)
    else:
        for f in fields: heal(raw, f, None)
    raw = fill(raw, neck)
    core = body & (yy > 24) & (yy < 121); base = int(np.bincount(raw[core], minlength=len(cols)).argmax())
    r = {'even': round(float(even), 3)}
    if not plain:
        ex = raw[:122].copy(); lo, hi = edge, 148 - edge   # past the body's edge the cloth goes on as it was
        if not tex: ex[118:] = ex[117]
        for y in range(56, 122): ex[y, :lo] = ex[y, lo]; ex[y, hi:] = ex[y, hi]
        ex = np.vstack([ex, np.repeat(ex[-1:], 12, 0)])
        r['front'] = [['poly', hexa(cols[i]), [round(float(v), 3) for q in np.stack([X(p[:, 0]), Y(p[:, 1])], 1) for v in q]] for i, p in outlines(ex[:, 18:131], len(cols), base, lambda p: p + [18, 0], eps, least)]
    # the sleeve, off the drawing's own left; the other half is its mirror
    sl = np.zeros((H, W), np.uint8); cv2.fillPoly(sl, [np.int32([[33, 8], [0, 36], [17, 62], [32, 56]])], 1); okk = (sl > 0) & inside & ~P & ~band
    s0 = int(np.bincount(raw[okk], minlength=len(cols)).argmax()); r['sleeve'] = hexa(cols[s0])
    lbk = nearest(raw, ~((sl > 0) & cv2.erode(np.uint8(on), np.ones((3, 3), np.uint8)).astype(bool) & ~P & ~band)); q = 400   # the sleeve laid flat, 2.5 mm to a cell
    gy, gx = np.mgrid[0:96, 0:100]; g = np.float32(np.stack([gx.ravel() / q, gy.ravel() / q], 1))[None]; back = cv2.perspectiveTransform(g, np.linalg.inv(ARM))[0]
    fl = lbk[np.clip(np.round(back[:, 1]).astype(int), 0, 65), np.clip(np.round(back[:, 0]).astype(int), 0, 39)].reshape(96, 100); at_ = fl[22, :90]; own = int(np.bincount(at_).argmax()); rows = []
    for y in range(20):
        c = np.bincount(fl[y, 4:80], minlength=len(cols)); rows.append(int(c.argmax()) if c.max() > .55 * c.sum() else rows[-1] if rows else -1)
    top_ = next((y for y in range(20) if all(v in (own, -1) for v in rows[y:])), 20) if rows[0] != own else 0; cuff = []
    if 0 < top_ < 20 and -1 not in rows[1:top_]:
        for v in [rows[0] if rows[0] >= 0 else rows[1]] + rows[1:top_]:
            if cuff and cuff[-1][0] == hexa(cols[v]): cuff[-1][1] = round(cuff[-1][1] + 1 / q, 4)
            else: cuff.append([hexa(cols[v]), 1 / q])
        cuff = [c for c in cuff if c[1] > .004]; fl[:top_ + 1] = fl[top_ + 1]
    if cuff: r['cuff'] = [[c, round(h * .9, 3)] for c, h in cuff]
    r['arms'] = [['polys', hexa(cols[i]), [round(float(v), 3) for c in p for v in (c[0] / q, c[1] / q)]] for i, p in outlines(fl, len(cols), s0, lambda p: p, eps * 2, least * 9, 4, 1.9) if len(p) > 2]
    r['base'] = hexa(cols[base]); r['inks'] = [hexa(c) for c in cols]
    diff = (np.linalg.norm(PX.reshape(H, W, 3) - L[raw], axis=2) > 14) & inside
    def box(b):
        b = boxes(diff, *b)
        return b and {'x': round(float(X((b[0] + b[2]) / 2)), 3), 'y': round(float(Y((b[1] + b[3]) / 2)), 3), 'w': round(float(b[2] - b[0]) * KX, 3)}
    r['at'] = {'maker': box((45, 26, 61, 43)), 'crest': box((90, 17, 114, 45)), 'mid': box((64, 22, 88, 45)), 'sponsor': box(sp)}
    c = [rgb[y, x] for y, x in ((17, 74), (8, 58), (8, 90))]; r['collar'] = hexa(rgb[9:13, 57:59].reshape(-1, 3).mean(0)); return r
if __name__ == '__main__':
    import sys, json; t = trace(sys.argv[1]); print(json.dumps(t)[:3000], len(json.dumps(t)))
