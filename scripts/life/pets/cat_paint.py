"""TUL's coat: silver grey with broken dark stripes, white belly, bib and paws, ringed tail with a black tip.
blender -b -P cat_paint.py -- <in.blend> <out.blend> <size> <folder>"""
import bpy, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import *
import paint as pt
from cat import TAIL

GREY, LIGHT, DARK, BLACK = srgb('#878a8d'), srgb('#c3c3c1'), srgb('#3b3f43'), srgb('#222427')
BEIGE, WHITE, PINK = srgb('#a89c8c'), srgb('#efece6'), srgb('#cf9a92')


def main(src, out, size, folder):
    size = int(size); bpy.ops.wm.open_mainfile(filepath=src); o = next(o for o in bpy.data.objects if o.type == 'MESH'); K = np.load(src + '.npz')
    pos, nor, part = pt.canvas(o, size); M = part >= 0; P, N, T = pos[M], nor[M], part[M]; x, y, z = P.T; nx, ny, nz = N.T; ax = np.abs(x); right = x < 0
    mix = lambda a, b, w: a + (b - a) * np.asarray(w)[:, None]
    def hair(a, l, seed):
        s = noise(P, [l, l, a], seed); d = noise(P, [a, l, l], seed + 5); g = noise(P, [a, a, l], seed + 7); leg = 1 - smooth(.10, .14, z)
        w1, w2, w3 = np.abs(nx) ** 3 * (1 - leg), np.abs(nz) ** 3 * (1 - leg) + .02, leg; return (s * w1 + d * w2 + g * w3) / (w1 + w2 + w3)
    h1, h2 = hair(1600, 480, 1), hair(900, 300, 2); st = .55 * h1 + .45 * h2; rag = (hair(500, 110, 3) - .5) * .010 + (fbm(P, 60, 4) - .5) * .012
    hd = smooth(.0, .02, -(y + .228) + (z - .262) * .3) * (z > .215)
    ty = np.array(TAIL); tail = np.zeros(len(P)); s = np.zeros(len(P)); A = np.c_[np.zeros(len(ty)), ty]; best = np.full(len(P), 9.0)
    for i in range(len(A) - 1):
        d, t, q = segment(P, A[i], A[i + 1]); k = d < best; best[k] = d[k]; s[k] = (i + t[k]) / (len(A) - 1)
    tail = ((y > .122) & (best < .032) & (z > .07)) * smooth(.118, .135, y)
    # ── ground: silver, warmer low on the flank, paler to the belly
    low = smooth(.232, .165, z + rag) * (1 - hd); c = mix(np.tile(GREY, (len(P), 1)), LIGHT, .85 * low * smooth(.095, .125, z)); c = mix(c, BEIGE, .38 * smooth(.35, .7, fbm(P, 16, 6)) * (1 - low * .5))
    c = mix(c, DARK, .34 * smooth(-.165, -.20, y) * smooth(.215, .235, z) * (1 - hd)); c = mix(c, DARK, .16 * tail)
    c = mix(c, DARK, .34 * smooth(.205, .258, z + rag) * (1 - hd) * (1 - tail))
    # ── stripes round the ribs, broken into spots, thicker towards the back; one dark line along the spine
    wob = (fbm(P, 15, 8) - .5) * .075 + (fbm(P, 48, 28) - .5) * .022 + .10 * (z - .2) * np.where(y > .02, -.9, .35); ph = (y + wob) / .0245
    tri = np.abs(ph - np.round(ph)) * 2; row = np.round(ph); brk = fbm(np.c_[row * .37 + right * .13, z, 0 * z] , 62, 9) * .6 + fbm(P, 70, 19) * .4; width = .20 + .42 * noise(np.c_[row * .71 + right * .4, z * 14, 0 * z], 1, 29) - .16 * low + .14 * smooth(.235, .26, z)
    body = (1 - hd) * (1 - tail) * (z > .10); str_ = (1 - smooth(width - .42, width + .46, tri + (brk - .5) * 2.4 + (st - .5) * .45)) * smooth(.128, .185, z - .045 * smooth(.02, .08, y) * -1) * body
    spine = (1 - smooth(.006, .016, ax + rag * .6)) * smooth(.2, .7, nz) * body * (z > .22); str_ = np.maximum(str_, spine * .85)
    # legs: bands
    leg = (1 - smooth(.115, .14, z)) * (1 - tail); band = 1 - smooth(.30, .62, np.abs((z + rag * .5) / .024 - np.round((z + rag * .5) / .024)) * 2 + (brk - .5) * .6); str_ = np.maximum(str_, leg * band * smooth(.02, .05, z - .02) * np.where(y < -.05, np.where(right, .35, .85), .30))
    # tail: rings, closer to the tip, black end
    rg = s * 8.2 + rag * 4; ring = 1 - smooth(.35, .70, np.abs(rg - np.round(rg)) * 2 + (st - .5) * .3 - .10 * smooth(.0, .5, nz)); str_ = np.where(tail > .5, np.maximum(ring, .45 * smooth(.3, .8, nz)), str_)
    # head: the face is not taken from a reference. It is the plain face of a grey tabby, in the coat's own colours: a darker
    # crown, the M every tabby has, two cheek lines; no mark of its own
    crown = hd * smooth(.258, .306, z + rag * .9 + (st - .5) * .010) * smooth(-.312, -.270, y + rag * .6); str_ = np.maximum(str_, .62 * crown)
    m1 = (1 - smooth(.10, .55, np.abs(ax / .0078 - np.round(ax / .0078)) * 2 + (st - .5) * .35)) * smooth(.281, .288, z) * (y > -.302) * hd * (ax < .030)
    ck = 0
    for k, (y0, z0, sl) in enumerate(((-.286, .268, -.28), (-.284, .252, -.12))): ck = np.maximum(ck, (1 - smooth(.0014, .0036, np.abs(z - z0 - sl * (y - y0) + rag * .15))) * smooth(-.287, -.278, y) * (1 - smooth(-.242, -.232, y)) * (ax > .026))
    str_ = np.maximum.reduce([str_, m1 * .9, ck * hd * .85]); nape = (1 - smooth(.15, .6, np.abs(ax / .0115 - np.round(ax / .0115)) * 2)) * smooth(-.262, -.245, y) * (1 - smooth(-.19, -.17, y)) * smooth(.262, .275, z - (y + .24) * -.3); str_ = np.maximum(str_, nape * .75)
    c = mix(c, DARK, np.clip(str_, 0, 1) * (.74 - .40 * low)); c = mix(c, BLACK, tail * smooth(.885, .915, s + rag * 1.2))
    # ── white: belly, bib, chin and muzzle, paws; soft borders
    bot = np.interp(y, [-.24, -.2, -.14, -.05, .02, .06], [.150, .136, .108, .106, .096, .092]); belly = smooth(.040, .012, z - bot + rag * 1.2) * smooth(-.16, -.12, y) * (1 - smooth(.07, .10, y)) * (1 - smooth(.03, .05, ax) * .35)
    bib = smooth(-.165, -.185, y + rag) * smooth(.035, .015, ax + rag * .8 + np.clip(z - .20, 0, 1) * .5) * (z > .09) * smooth(.245, .228, z) * smooth(.0, -.35, ny + .15)
    muz = hd * smooth(.0215, .0145, np.sqrt(x ** 2 + ((z - .240) * .95) ** 2) + rag * .3) * (y < -.27); blz = hd * smooth(.0050, .0022, ax + rag * .2) * smooth(.252, .258, z) * smooth(.278, .268, z) * (y < -.29) * .22; chin = hd * smooth(.234, .229, z + rag * .3)
    fp = np.where(right, .040, .034); hp = np.where(right, .070, .062); paw = np.where(y < -.05, smooth(.008, -.004, z - fp + rag), smooth(.010, -.006, z - hp + rag - .02 * smooth(.2, .8, -ny))) * (z < .10)
    inner = smooth(.35, .8, -np.sign(x) * nx) * (z < .15) * (1 - tail) * .75
    w = np.clip(np.maximum.reduce([belly, bib, muz, blz, chin, paw, inner]), 0, 1) * (1 - tail); c = mix(c, WHITE, w); c = mix(c, PINK, .10 * belly)
    c = c * (1 + (st - .5) * np.where(w > .5, .10, .30))[:, None]
    rough = .68 + (st - .5) * .2; h = (h1 - .5) * .00040 + (h2 - .5) * .0005
    # ── nose, lips, eyes, ears, pads
    nh = np.clip((z - .2522) / .0062, 0, 1); ns = hd * (y < -.300) * smooth(.0005, -.0005, ax - (.0012 + .0050 * nh ** .8)) * smooth(-.0004, .0006, z - .2522) * smooth(.0004, -.0006, z - .2592); c = mix(c, srgb('#b5807a') * (.86 + .3 * nh)[:, None], ns * .95); c = mix(c, srgb('#4a2f2d'), .8 * (1 - smooth(.0006, .0015, np.hypot(ax - .0030, z - .2545))) * (y < -.300) * hd); c = mix(c, srgb('#5d4643'), .55 * hd * (y < -.295) * smooth(.0011, .0002, np.abs(ax - (.0014 + .0050 * nh ** .8))) * (z > .2515) * (z < .2590)); rough = np.where(ns > .5, .38, rough); h = h * (1 - ns)
    zm = np.interp(ax, [0, .005, .012, .020, .024], [.2392, .2372, .2352, .2362, .2378]); lip = hd * (y < -.268) * np.maximum((1 - smooth(.0002, .0009, np.abs(z - zm))) * smooth(-.0004, .0, z - zm - .0004 * smooth(.004, .016, ax)) * smooth(.75, .45, -nz) * (1 - smooth(.017, .023, ax)), .7 * (1 - smooth(.0001, .0007, ax)) * (z < .2525) * (z > .2388)); c = mix(c, srgb('#54403d'), lip * .85 * (y < np.interp(ax, [0, .012, .024], [-.292, -.284, -.262])))
    wp = cells(P * [1, 1, 1], .0042, 31, .8)[0]; c = mix(c, DARK, .45 * (1 - smooth(.10, .24, wp)) * hd * (y < -.288) * (z > .240) * (z < .251) * (ax > .006) * (ax < .018))
    er = hd * smooth(.284, .304, z + rag * .5) * smooth(.017, .027, ax + rag * .3); inn = er * smooth(.05, .45, -ny) * smooth(.290, .314, z + rag * .6 + (st - .5) * .006); c = mix(c, srgb('#c9a096'), inn * .62); tuft = inn * smooth(.040, .028, ax) * smooth(.322, .300, z); c = mix(c, WHITE, tuft * (.45 + .3 * h2)); c = mix(c, DARK, er * (1 - inn) * .45); c = mix(c, LIGHT, .45 * (z < .298) * hd * bump(.036, .011, ax) * bump(-.243, .012, y) * smooth(.27, .285, z) * (1 - inn))
    for k in ('eyeL', 'eyeR'):
        e = K[k]; sg = np.sign(e[0]); r = P - e - np.array([.0012 * sg, 0, 0]); q = np.linalg.norm(r[:, [0, 2]] * [1, 1.10], axis=1); rim = (T == 0) * (1 - smooth(.0088, .0104, q)) * (y < -.285); c = mix(c, srgb('#1c1a19'), rim * .92); c = mix(c, WHITE, (T == 0) * smooth(.0100, .0116, q) * (1 - smooth(.0118, .0200, q + rag * .3)) * hd * smooth(-.270, -.284, y) * .26)
        on = (T == 1) & (np.sign(x) == sg); f = np.linalg.norm(r[:, [0, 2]], axis=1); pup = np.linalg.norm(r[:, [0, 2]] / [.0036, .0058], axis=1)
        i = mix(np.tile(srgb('#74774f'), (len(P), 1)), srgb('#a79a66'), 1 - smooth(.003, .006, f)); i = i * (1 + (noise(np.c_[np.arctan2(r[:, 2], r[:, 0]) * 9, f * 200, 0 * f], 1, 14) - .5) * .35)[:, None]; i = mix(i, srgb('#0d0d0c'), 1 - smooth(.92, 1.06, pup)); i = mix(i, srgb('#1a1a16'), smooth(.0076, .0088, f)); c[on] = i[on]; rough[on] = .06; h[on] = 0
    pad = smooth(.5, .8, -nz) * (z < .010) * smooth(.46, .56, fbm(P, 120, 15) + .05); c = mix(c, srgb('#a56f6a'), pad * .8 * (T == 0)); wk = T == 4; c[wk] = srgb('#f4f2ee'); rough[wk] = .4; h[wk] = 0
    def sheet(v, k): a = np.zeros((size, size, k)); a[M] = v if v.ndim == 2 else v[:, None]; return a
    H = pt.spread(sheet(h, 1), M, 3)[..., 0]; C = pt.spread(sheet(np.clip(c, 0, 1), 3), M, 12); Nm = pt.relief(o, pos, nor, np.where(M, H, 0), size, 1.0); Nm[~M] = [.5, .5, 1]; R = pt.spread(sheet(np.stack([np.ones(len(P)), np.clip(rough, .05, 1), 0 * rough], 1), 3), M, 12)
    os.makedirs(folder, exist_ok=True); pt.material(o, 'tul', pt.save(C, f'{folder}/tul-colour.png', 'tul-colour'), pt.save(Nm, f'{folder}/tul-relief.png', 'tul-relief', False), pt.save(R, f'{folder}/tul-rough.png', 'tul-rough', False)); bpy.ops.wm.save_as_mainfile(filepath=out)


if __name__ == '__main__': main(*sys.argv[-4:])
