"""DUBEL's coat, layer by layer, painted by hand, nothing cut from a picture.
blender -b -P dog_paint.py -- <in.blend> <out.blend> <size> <folder for the maps>"""
import bpy, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
import paint as pt
from dog_shape import TAIL

GINGER, DEEP, LIGHT = srgb('#a1683d'), srgb('#7b4a2b'), srgb('#c6a077')
WHITE, CREAM, SKIN = srgb('#eeebe4'), srgb('#ded3c2'), srgb('#d8b2a4')
FRECK, TICK, BLACK, NOSE = srgb('#b98254'), srgb('#6a625d'), srgb('#1d1a1a'), srgb('#2b2b2e')


def main(src, out, size, folder):
    size = int(size); bpy.ops.wm.open_mainfile(filepath=src); o = next(o for o in bpy.data.objects if o.type == 'MESH'); K = np.load(src + '.npz')
    pos, nor, part = pt.canvas(o, size); M = part >= 0; P, N, T = pos[M], nor[M], part[M]; dc = pt.canvas(o, size, 'disc')[0][M]; cap = dc[:, 0] > .5; N = np.where(cap[:, None], pt.canvas(o, size, 'wasn')[0][M], N); N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9; x, y, z = P.T; nx, ny, nz = N.T; ax = np.abs(x); right = x < 0; med = -np.sign(x) * nx  # med: +1 = the inner side
    mix = lambda a, b, w: a + (b - a) * np.asarray(w)[:, None]
    # ── the direction of the hair: back along the body, down the legs, up the skull from the nose
    leg = 1 - smooth(.20, .30, z); hd = smooth(.0, .04, -(y + .335) + (z - .57) * .35) * (z > .45)
    F = np.stack([np.sign(x) * .15 * (1 - hd), np.where(z > 0, 1 - leg * .9, 0) * np.ones_like(x), -.45 - leg * .8 + hd * 1.0], -1); F -= N * (F * N).sum(1, keepdims=True); F /= np.linalg.norm(F, axis=1, keepdims=True) + 1e-9; S = np.cross(N, F)
    # coordinates that run with the hair: fine across, long along (blended in blocks so the turn of the body does not smear them)
    def hair(across, along, seed):
        a = noise(np.stack([P @ v for v in np.eye(3)], 1) + F * 0, [across, along, along], seed); b = noise(P, [along, along, across], seed + 3); c = noise(P, [across, along * .9, along * .9], seed + 5)
        w1 = np.abs(nx) ** 3 * (1 - leg); w2 = leg * (np.abs(nx) + np.abs(ny)) ** 2; w3 = np.abs(nz) ** 3 + .02
        lg = noise(P, [across, across, along], seed + 7); s = noise(P, [along, along, across], seed + 9)
        return (s * w1 + lg * w2 + c * w3) / (w1 + w2 + w3)
    h1, h2 = hair(1150, 430, 1), hair(700, 270, 2); streak = .6 * h1 + .4 * h2
    big = fbm(P, 9, 11); edge = (hair(420, 80, 21) - .5) * .0075 + (fbm(P, 40, 31) - .5) * .016 + (fbm(P, 130, 32) - .5) * .006   # ragged border, along the hair
    soft = lambda d, w=.006: smooth(-w, w, d + edge)      # d > 0 is inside
    # ── WHITE, area by area (d = metres inside)
    yb = np.interp(z, [.20, .27, .33, .37, .41, .45, .49, .54], [-.262, -.262, -.262, -.250, -.236, -.222, -.206, -.192])
    yb = yb + .07 * (1 - smooth(.035, .085, ax)) * (1 - smooth(.38, .46, z)) - .0
    yb = yb + np.where(right, 0, .018 * (1 - smooth(.33, .42, z)))
    neck = soft(yb - y, .005)
    bot = np.interp(y, [-.18, -.10, -.02, .06, .14, .22, .30], [.253, .251, .266, .286, .311, .322, .321]); rise = np.interp(y, [-.2, -.12, -.03, .06, .14, .20, .245, .28], [.0, .014, .026, .040, .052, .068, .082, .0])
    belly = soft(bot + rise - z, .006) * smooth(-.20, -.14, y) * (1 - smooth(.24, .28, y)) * (1 - smooth(.10, .13, ax))
    chestu = soft(.30 - z + .10 * (1 - smooth(.03, .07, ax)), .008) * (1 - smooth(-.12, -.05, y)) * (1 - smooth(.055, .085, ax)) * smooth(-.30, -.26, y)
    front = (y < -.04) & (z < .34)
    zb = np.where(right, .132, .215) + .065 * smooth(.1, .8, -ny) + .10 * smooth(.0, .6, med) + np.where(right, 0, .11 * smooth(.2, .8, -ny))
    fleg = soft(zb - z, .010) * front
    hind = (y > .20) & (z < .42)
    zh = .138 + .055 * smooth(.2, .8, -ny) + .11 * smooth(.35, .85, med) * (1 - smooth(.33, .40, z))
    stripe = smooth(.45, .85, -ny) * (1 - smooth(.33, .355, z)) * smooth(-.2, .3, -nz + .5)
    hleg = np.maximum(soft(zh - z, .008), stripe * .55 * smooth(.38, .62, fbm(P, 30, 77) + .28)) * hind
    ts = np.zeros(len(P)); td = np.full(len(P), 9.0); TL = np.array([[0, *t] for t in TAIL])
    for i in range(len(TL) - 1): d_, t_, _q = segment(P, TL[i], TL[i + 1]); k = d_ < td; td[k] = d_[k]; ts[k] = i + t_[k]
    tl = ((td < .036) & (ts > .7) & (ax < .034)) * smooth(.7, 1.0, ts); hleg = hleg * (1 - tl); belly = belly * (1 - tl); tail_low = tl * smooth(4.30, 4.55, ts + edge * 12); tstrip = tl * smooth(.45, .9, -ny) * .8
    white = np.maximum.reduce([neck, belly, chestu, fleg, hleg, tail_low, tstrip])
    dr = np.hypot(dc[:, 1], dc[:, 2]); da = np.arctan2(dc[:, 2], dc[:, 1]); low = smooth(-.0, -.45, dc[:, 2]) * smooth(.5, -.1, dc[:, 1]); white = np.where(cap, np.maximum(white * smooth(.84, .97, dr) * low, smooth(.80, .90, dr + edge * 5) * low), white)  # the thigh he lies on: brown, a thin white line along its lower front
    # ── the head: brown over each eye and cheek, ears brown, a wide white blaze, white muzzle and throat
    head = smooth(-.012, .012, -(y + .322) + (z - .57) * .30) * (z > .47) * (T == 0)
    bw = np.interp(-y, [.33, .35, .375, .395, .41, .43], [.019, .026, .033, .032, .0275, .024]) - np.where(right, 0, .003)
    fr = np.interp(z, [.50, .53, .56, .585, .600, .615, .63], [-.392, -.406, -.416, -.421, -.4225, -.428, -.44])    # front border: mouth corner to the inner corner of the eye
    bk = np.interp(z, [.50, .53, .56, .60, .63], [-.352, -.346, -.338, -.327, -.316])
    patch = np.minimum.reduce([ax - bw, y - fr, bk - y + np.where(z > .625, .05, 0), z - .512 + .15 * (y + .39)])
    brown = soft(patch, .0045); ear = np.maximum(smooth(.632, .642, z + (ax - .06) * .5) * (ax > .050) * (y > -.40), smooth(.600, .610, z) * smooth(.062, .067, ax + (z - .60) * .2) * (y > -.375)); brown = np.maximum(brown, ear)
    white = np.where(head > .5, 1 - brown, white)
    # ── colour of the brown: deeper on the back, lighter on the flank and behind the thigh
    up = smooth(.36, .50, z) * (1 - hd); b = mix(np.tile(GINGER, (len(P), 1)), DEEP, .62 * up * smooth(.0, .8, nz) + .25 * (big - .3)); b = mix(b, LIGHT, .45 * smooth(.35, .75, fbm(P, 6, 5)) * (1 - up) + .30 * smooth(.3, .9, ny) * (z > .2)); b = mix(b, srgb('#bd9063'), .55 * smooth(.47, .37, z) * smooth(-.24, -.02, y) * (1 - tl))
    top = cap & (dr > .93) & (da > .7) & (da < 2.6); b = np.where(cap[:, None], mix(b, b[top].mean(0) if top.any() else DEEP, .92 * smooth(.05, .78, dc[:, 2])), b)  # the lying thigh runs into the back without a step
    b = mix(b, DEEP, .45 * bump(-.400, .022, y) * bump(.612, .020, z) * hd); b = b * (1 + (streak - .5) * .11)[:, None]
    w = mix(np.tile(WHITE, (len(P), 1)), CREAM, .55 * smooth(.45, .8, fbm(P, 14, 6)) + .2 * (z < .1)); w = w * (1 + (streak - .5) * .09)[:, None]
    w = mix(w, SKIN, .42 * belly * smooth(.3, .9, -nz) + .30 * hleg * smooth(.4, .9, med) * (z > .18) + .16 * chestu * (z < .33))
    # ── freckles on the white: small, soft, ginger; longer than wide, along the hair
    grain = fbm(P, 330, 71); wide = smooth(.30, .62, fbm(P, 26, 72)); Q = P - F * (P * F).sum(1, keepdims=True) * 0
    def spots(sz, dens, seed, lo=.16, hi=.36):
        d, r, off = cells(P, sz, seed, dens); al = (off * F).sum(1); e = np.sqrt(np.maximum(d * d - al * al * .62, 0)); R = lo + (hi - lo) * r
        return (1 - smooth(R * .25, R * 1.45, e + (streak - .5) * .30 + (grain - .5) * .22)) * (d < 5)
    where = np.maximum(neck * (1 - .35 * smooth(.45, .55, z)), np.maximum(fleg, chestu * .8)) * (1 - head)
    f1 = np.maximum(spots(.0118, .60, 41, .12, .40), .8 * spots(.0072, .55, 42, .15, .36)) * (.35 + .65 * wide); f2 = spots(.021, .30, 43, .10, .30)
    amt = where * np.maximum(f1 * .78, f2 * .88) + (1 - where) * np.maximum(hleg * smooth(.03, .06, z) * (1 - smooth(.15, .22, z)), 0) * f1 * .45
    low = head * (1 - brown) * (y > -.40) * (z < .60); amt = np.maximum(amt, low * .75 * np.maximum(f1, .7 * spots(.011, .45, 44)))
    w = mix(w, mix(np.tile(FRECK, (len(P), 1)), srgb('#8d6a52'), smooth(.4, .7, fbm(P, 20, 8))), np.clip(amt * 1.25, 0, 1) * (.50 + .45 * smooth(.3, .7, grain)))
    # ticks on the blaze and the muzzle: fine, grey, closer together towards the nose and the lips
    low_l = K['lips'][~K['up']]; dlow = np.min(np.linalg.norm(P[:, None, :] - low_l[None], axis=2), axis=1); lips = K['lips'][K['up']]; dl = np.min(np.linalg.norm(P[:, None, :] - lips[None], axis=2), axis=1) if len(P) < 4e6 else np.ones(len(P))
    mz = head * (1 - brown); near = np.clip(smooth(-.435, -.485, y) * .75 + (1 - smooth(.004, .022, dl)) * .8, 0, 1)
    dnose = np.linalg.norm((P - [0, -.492, .553]) / [1.05, 1.35, 1.0], axis=1); fade = 1 - smooth(.012, .040, dnose + (fbm(P, 60, 53) - .5) * .022); lipg = 1 - smooth(.002, .020, dl + (fbm(P, 70, 54) - .5) * .014)
    pep = smooth(.46, .74, fbm(P, 560, 51) + (fbm(P, 90, 56) - .5) * .5 + .22 * near - .04); pep2 = smooth(.60, .80, fbm(P, 260, 52) + (streak - .5) * .2) * smooth(.35, .6, fbm(P, 30, 55))
    w = mix(w, srgb('#4b4848'), mz * smooth(-.345, -.37, y) * np.clip(np.maximum(pep * (.22 + .55 * near), pep2 * .55) + fade * .72 + lipg * .45, 0, .92))
    c = mix(b, w, white)
    # ── nose, lips, rims of the eyes, inner ear, pads
    rough = .62 + (streak - .5) * .22 - .06 * (1 - white); height = (h1 - .5) * .00042 + (h2 - .5) * .00050
    skin = np.zeros(len(P))
    dn = np.linalg.norm((P - [0, -.494, .5625]) / [.0240, .026, .0185], axis=1); ns = (1 - smooth(.86, 1.02, dn + (fbm(P, 120, 9) - .5) * .16)) * (T == 0)
    leather, _, _ = cells(P, .0017, 61); c = mix(c, NOSE * (1 + (leather - .4) * .5)[:, None], ns); 
    for sx in (1, -1): c = mix(c, srgb('#0a0a0b'), ns * (1 - smooth(.5, 1.1, np.linalg.norm((P[:, [0, 2]] - [sx * .0150, .5585]) / [.0062, .0045], axis=1))))
    rough = np.where(ns > .5, .30 + .1 * leather, rough); height = height * (1 - ns) + ns * smooth(.1, .5, leather) * -.00022
    lp = (1 - smooth(.0018, .0052, dl + (fbm(P, 160, 12) - .5) * .003)) * head; phil = (1 - smooth(.0006, .0022, ax)) * head * (y < -.475) * (z < .575); lp = np.maximum.reduce([lp, phil * .8, (1 - smooth(.0030 + .006 * smooth(.022, .034, ax), .0060 + .009 * smooth(.022, .034, ax), dlow)) * head * np.where((dl < dlow) & (nz > -.55), 0, 1)]); c = mix(c, BLACK, lp * .93); rough = rough * (1 - lp) + .5 * lp
    for k in ('eyeL', 'eyeR'):
        e = K[k]; d = np.linalg.norm((P - e) / [1.18, 1, .92], axis=1); s = np.sign(e[0]); rim = (1 - smooth(.0126, .0180, d)) * (T == 0); tear = (1 - smooth(.0, .0042, np.linalg.norm((P - e - [-.0125 * s, -.002, -.0035]) / [1.6, 1, .8], axis=1))) * (T == 0)
        c = mix(c, BLACK, np.clip(np.maximum(rim, tear), 0, 1) * .95); c = mix(c, DEEP * .6, (1 - smooth(.013, .021, d)) * .45 * brown * (T == 0)); rough = np.where(rim > .5, .35, rough)
        m = T == 1; r = P - e; on = m & (np.sign(x) == s); rr = np.linalg.norm(r[:, [0, 2]] - np.array([.0010 * s, 0]), axis=1)
        iris = mix(np.tile(srgb('#3a2215'), (len(P), 1)), srgb('#120b08'), 1 - smooth(.0036, .0046, rr)); iris = mix(iris, srgb('#160e0b'), smooth(.0078, .0088, rr)); iris = mix(iris, srgb('#b9aca2'), smooth(.0092, .0100, rr)); c[on] = iris[on]; rough[on] = .06; height[on] = 0
    inner = ear * smooth(-.15, .35, -ny * .75 + np.sign(x) * nx * .55 - .12) * (1 - smooth(.700, .715, z)) * smooth(.055, .062, ax) * smooth(-.360, -.355, y); c = mix(c, srgb('#c78f86'), inner * .72 * smooth(.25, .6, fbm(P, 60, 13) + .2)); c = mix(c, DEEP * .55, ear * smooth(.25, .5, fbm(P, 45, 14)) * inner * .35)
    pad = smooth(.45, .75, -nz) * (z < .02) * (T == 0) * smooth(.42, .5, fbm(P, 55, 15) + .12); c = mix(c, srgb('#2a2626'), pad); rough = np.where(pad > .5, .7, rough)
    # ── the other parts
    def fill(t, col, r, h=None):
        k = T == t; c[k] = col[k] if np.ndim(col) == 2 else col; rough[k] = r if np.ndim(r) == 0 else r[k]; height[k] = 0 if h is None else h[k]
    g = np.tile(srgb('#9c5a5c'), (len(P), 1)); g = mix(g, srgb('#3a2224'), smooth(.35, .7, fbm(P, 90, 16)) * .7 + (1 - smooth(.004, .012, dl)) * .5); g = mix(g, srgb('#4a2023'), smooth(-.42, -.385, y)); fill(2, g, .28)
    tg = mix(np.tile(srgb('#c9747a'), (len(P), 1)), srgb('#a85560'), .6 * (1 - smooth(.0, .0035, ax)) + .3 * fbm(P, 200, 17)); fill(3, tg, .34, (noise(P, 700, 18) - .5) * .0003)
    fill(4, mix(np.tile(srgb('#efe6d2'), (len(P), 1)), srgb('#cdb68e'), .4 * fbm(P, 90, 19)), .25); fill(5, mix(np.tile(srgb('#4a3f39'), (len(P), 1)), srgb('#8f7f70'), smooth(.4, .8, fbm(P, 110, 20))), .4)
    fill(6, srgb('#1b1b1f') * (1 + (fbm(P, 160, 23) - .4) * .6)[:, None], .48 + .2 * (fbm(P, 60, 24) - .5), (fbm(P, 420, 25) - .5) * .0006); fill(7, srgb('#cfcdc8'), .28)
    metal = (T == 7) * 1.0
    def sheet(v, k): a = np.zeros((size, size, k)); a[M] = v if v.ndim == 2 else v[:, None]; return a
    H = pt.spread(sheet(height, 1), M, 3)[..., 0]; C = pt.spread(sheet(np.clip(c, 0, 1), 3), M, 12)
    Nm = pt.relief(o, pos, nor, np.where(M, H, 0), size, 1.0); Nm[~M] = [.5, .5, 1]; R = pt.spread(sheet(np.stack([np.ones(len(P)), np.clip(rough, .05, 1), metal], 1), 3), M, 12)
    os.makedirs(folder, exist_ok=True)
    pt.material(o, 'dubel', pt.save(C, f'{folder}/dubel-colour.png', 'dubel-colour'), pt.save(Nm, f'{folder}/dubel-relief.png', 'dubel-relief', False), pt.save(R, f'{folder}/dubel-rough.png', 'dubel-rough', False))
    bpy.ops.wm.save_as_mainfile(filepath=out)


if __name__ == '__main__': main(*sys.argv[-4:])
