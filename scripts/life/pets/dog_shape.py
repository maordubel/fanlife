"""DUBEL's body: the measured change from the source dog (Great Dane, facing -y, 0.78 m high) to a pit bull and boxer mix."""
import numpy as np
from common import *


TAIL = [[.372, .428], [.408, .398], [.445, .335], [.470, .260], [.515, .185], [.605, .140]]  # the new tail's own line (y, z)


def shape(P):
    P = P.copy(); x, y, z = P.T.copy()
    # ── legs a fifth shorter, the paws keep their height
    zc = [0, .05, .27, .36, .8]; zn = [0, .055, .205, .277, .717]
    torso = remap(z, zc, zn); P[:, 2] = torso
    # ── long body: a little stretch behind the ribs
    P[:, 1] = y + .035 * smooth(-.05, .18, y)
    x, y, z = P.T.copy(); s = np.sign(x)
    # ── chest and barrel: deeper and wider, tuck kept
    ch = smooth(-.34, -.22, y) * (1 - smooth(.0, .22, y)) * smooth(.24, .34, z)
    top = .50
    P[:, 2] = np.where(z < top, top - (top - z) * (1 + .13 * ch + .16 * smooth(-.10, .02, y) * (1 - smooth(.24, .32, y)) * smooth(.24, .32, z)), z)
    P[:, 0] = x * (1 + .24 * ch + .14 * smooth(.0, .2, y) * smooth(.26, .34, z) * (1 - smooth(.36, .45, y)))
    x, y, z = P.T.copy()
    # ── legs: heavier bone
    for sx in (1, -1):
        for (a, b, k) in (((.093, -.225, .30), (.098, -.225, .06), .22), ((.075, .345, .30), (.085, .405, .06), .16)):
            a = np.array(a) * [sx, 1, 1]; b = np.array(b) * [sx, 1, 1]
            d, t, q = segment(P, a, b); w = (1 - smooth(.055, .095, d)) * (1 - smooth(.22, .32, z)) * (np.sign(x) == sx)
            P += (P - q) * (w * k)[:, None] * [1, 1, 0]
    # thighs: rounder muscle
    for sx in (1, -1):
        c = np.array([.085 * sx, .33, .40]); d = np.linalg.norm((P - c) * [1.2, 1, .8], axis=1); w = 1 - smooth(.05, .19, d)
        P[:, 0] += sx * w * .034 * (np.sign(P[:, 0]) == sx); P[:, 1] += w * .030 * np.clip((P[:, 1] - .33) / .06, -1, 1) * (np.abs(P[:, 0]) > .03)
    # paws: big, knuckled
    x, y, z = P.T.copy(); w = 1 - smooth(.035, .085, z)
    for sx in (1, -1):
        for cy in (-.235, .425):
            m = (np.sign(x) == sx) & (np.abs(y - cy) < .12); c = P[m & (z < .04)].mean(0)
            P[m, 0] += (x[m] - c[0]) * .30 * w[m]; P[m, 1] += (y[m] - c[1]) * .16 * w[m]
    # ── neck: thick, almost straight from the skull into the shoulder
    a, b = np.array([0, -.215, .475]), np.array([0, -.365, .625])
    d, t, q = segment(P, a, b); r = P - q
    w = smooth(0, .3, t) * (1 - smooth(.55, 1, t)) * (1 - smooth(.10, .19, d))
    P += r * (w * .26)[:, None]; P[:, 0] += r[:, 0] * w * .24
    # ── head
    x, y, z = P.T.copy(); hd = smooth(-.02, .06, -(y + .335) + (z - .60) * .45) ; hd = np.where(z > .50, hd, 0)
    c = np.array([0, -.385, .625])
    mz = smooth(-.415, -.455, y) * hd                      # muzzle
    ck = bump(-.385, .06, y) * bump(.60, .08, z) * hd      # cheeks
    k = .28 * hd + .02 * mz + .10 * ck
    P[:, 0] = x * (1 + k)
    P[:, 2] = z + (z - c[2]) * (.12 * hd + .06 * mz)
    P[:, 1] = np.where(y < -.42, -.42 + (y + .42) * (1 - .12 * hd), y)
    # flat broad forehead and a clear stop
    x, y, z = P.T.copy(); P[:, 2] += hd * .010 * bump(-.41, .035, y) * smooth(.655, .68, z) * (np.abs(x) < .06)
    P[:, 2] -= hd * .006 * bump(-.452, .03, y) * smooth(.63, .66, z)
    # the lips do not hang as a Great Dane's: a square, compact muzzle
    x, y, z = P.T.copy(); w = smooth(-.375, -.425, y) * (z > .47) * smooth(.58, .555, z); P[:, 2] = z + (.562 - z) * w * .30
    # nose: bigger, the ears broad at the root and leaning out a little
    x, y, z = P.T.copy(); c = np.array([0, -.488, .563]); w = 1 - smooth(.018, .046, np.linalg.norm(P - c, axis=1)); P += (P - c) * (w * .34)[:, None] * [1.1, 1, 1]; P[:, 1] -= w * .004
    for sx in (1, -1):
        e = np.array([.069 * sx, -.345, .63]); m = (np.sign(x) == sx) * smooth(.632, .66, z) * (y > -.40) * (y < -.29) * smooth(.045, .056, np.abs(x) + (z - .64) * .1)
        P[:, 1] += (y - e[1]) * m * .30 * (1 - smooth(.66, .72, z)); P[:, 0] += sx * m * (z - .632) * .10
        P[:, 2] -= m * (z - .632) * .12
    # the sheath kept small
    x, y, z = P.T.copy(); m = (np.abs(x) < .02) & (y > .14) & (y < .30) & (z < .365); 
    P[m, 2] = z[m] + .55 * np.clip(.352 - z[m], 0, None)
    return P
