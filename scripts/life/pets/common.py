"""LIFE · the family's animals: shared helpers (numpy fields, noise, mesh access). Used by dog.py and cat.py inside Blender."""
import bpy, math
import numpy as np


def smooth(a, b, x):
    t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def bump(c, r, x):
    """1 at c, 0 outside c±r"""
    return 1 - smooth(0, 1, np.abs(np.asarray(x, float) - c) / r)


def segment(P, a, b):
    """distance of the points to the segment ab, the parameter along it (0..1 clipped) and the nearest point"""
    a, b = np.asarray(a, float), np.asarray(b, float); d = b - a
    t = np.clip((P - a) @ d / (d @ d), 0, 1); q = a + t[:, None] * d
    return np.linalg.norm(P - q, axis=1), t, q


def _hash(i, j, k, s):
    h = (i * 374761393 + j * 668265263 + k * 2147483647 + s * 1274126177) & 0xffffffff
    h = ((h ^ (h >> 13)) * 1274126177) & 0xffffffff
    return ((h ^ (h >> 16)) & 0xffff) / 65535.0


def noise(P, f, seed=0):
    """value noise 0..1 in space; f = cells a metre (one number or one for each axis)"""
    Q = np.asarray(P, float) * f + 1000; I = np.floor(Q).astype(np.int64); F = Q - I; F = F * F * (3 - 2 * F); out = 0
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                w = (F[:, 0] if dx else 1 - F[:, 0]) * (F[:, 1] if dy else 1 - F[:, 1]) * (F[:, 2] if dz else 1 - F[:, 2])
                out = out + w * _hash(I[:, 0] + dx, I[:, 1] + dy, I[:, 2] + dz, seed)
    return out


def fbm(P, f, seed=0, n=3):
    return sum(noise(P, np.asarray(f, float) * 2 ** i, seed + i * 17) * .5 ** i for i in range(n)) / sum(.5 ** i for i in range(n))


def cells(P, size, seed, density=1.0, jitter=.9):
    """scattered spots: for every point the distance to the nearest seed (in cells), that seed's own random number, and the offset"""
    Q = np.asarray(P, float) / size + 500; I = np.floor(Q).astype(np.int64); best = np.full(len(Q), 9.0); rnd = np.zeros(len(Q)); off = np.zeros_like(Q)
    for dx in (-1, 0, 1):
        for dy in (-1, 0, 1):
            for dz in (-1, 0, 1):
                J = I + [dx, dy, dz]
                r = [_hash(J[:, 0], J[:, 1], J[:, 2], seed + s) for s in range(4)]
                o = Q - (J + .5 + (np.stack(r[:3], 1) - .5) * jitter); d = np.linalg.norm(o, axis=1); d[r[3] > density] = 9
                m = d < best; best[m] = d[m]; rnd[m] = (r[3] / density)[m]; off[m] = o[m]
    return best, rnd, off


def coords(o):
    a = np.empty(len(o.data.vertices) * 3); o.data.vertices.foreach_get('co', a); return a.reshape(-1, 3)


def put(o, P):
    o.data.vertices.foreach_set('co', P.ravel()); o.data.update()


def srgb(h):
    c = np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255
    return c


def remap(x, xs, ys):
    """smooth monotone map through the points (xs, ys)"""
    from scipy.interpolate import PchipInterpolator
    f = PchipInterpolator(xs, ys, extrapolate=True); return f(x)
