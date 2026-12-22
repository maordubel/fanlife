"""The lying shape: skin that bones alone cannot make. The thigh closes over the shin into one full muscle and the belly
rests flat on the ground. Kept as one shape key, 'folded', played together with every lying pose."""
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from common import *
from scipy.spatial import cKDTree
import rig, dog_poses

# the thigh's outline over the folded leg, seen from the side: (forward of the rump, above the ground), in body lengths
EGG = [(.012, .005), (.0, .10), (.02, .185), (.07, .25), (.14, .300), (.235, .312), (.33, .306), (.372, .285), (.385, .245), (.36, .175), (.29, .115), (.19, .05), (.09, .008)]


def inside(M, rest, W, names, V):
    """from the posed place back to the rest place"""
    A = np.array([np.array(M[n] @ rest[n].inverted()) for n in names]); T = np.einsum('vb,bij->vij', W, A); return np.linalg.solve(T[:, :3, :3], (V - T[:, :3, 3])[..., None])[..., 0]


def normals(o, V):
    F = np.array([p.vertices[:3] for p in o.data.polygons]); n = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); N = np.zeros_like(V)
    for i in range(3): np.add.at(N, F[:, i], n)
    return N / (np.linalg.norm(N, axis=1, keepdims=True) + 1e-12)


def shut(o, eyes, pt, jaw=None, sink=.45):
    """'shut': both lids meet in one line, the ball sinks a little. 'yawn': the open jaw is long and narrow"""
    P = coords(o); N = P.copy()
    for e, R in eyes:
        d = P - e; r = np.linalg.norm(d * [1, .8, 1], axis=1); b = (pt == 1) & (r < R * 2.2); N[b] = e + (P[b] - e) * [.9, .8, .75] + [0, R * sink, 0]; k = (pt == 0) * (1 - smooth(R * 1.25, R * 2.3, r)); line = -R * .28 - .10 * R * np.cos(np.clip(d[:, 0] / R, -1.5, 1.5))
        N[:, 2] += (line + (d[:, 2] - line) * .10 - d[:, 2]) * k; N[:, 1] += -(R * .30) * k * np.sqrt(np.clip(1 - (d[:, 0] / (R * 1.4)) ** 2, 0, 1))
    q = o.shape_key_add(name='shut'); q.data.foreach_set('co', N.ravel()); q.value = 0
    if jaw is None: return
    N = P.copy(); N[:, 0] *= 1 - .20 * jaw; q = o.shape_key_add(name='yawn'); q.data.foreach_set('co', N.ravel()); q.value = 0


def fold(o, arm):
    names = [g.name for g in o.vertex_groups]; W = rig.weights(o, names); W /= W.sum(1, keepdims=True); p = rig.Pose(arm); M = p.solve(dog_poses.SPHINX); P = coords(o)
    A = np.array([np.array(M[n] @ p.rest[n].inverted()) for n in names]); T = np.einsum('vb,bij->vij', W, A); V = np.einsum('vij,vj->vi', T[:, :3, :3], P) + T[:, :3, 3]; V0 = V.copy()
    g = lambda *n: sum(W[:, names.index(k)] for k in n); fp = np.array([v.co for v in o.data.vertices]); trunk = g('hips', 'spine1', 'spine2', 'chest'); tail = g(*[f'tail{i}' for i in range(1, 6)])
    cap = np.zeros(len(P) * 3); o.data.attributes['cap'].data.foreach_get('vector', cap); cap = cap.reshape(-1, 3); x, y, z = V.T.copy(); leg = g('thigh.L', 'thigh.R', 'shin.L', 'shin.R', 'hock.L', 'hock.R', 'foot.L', 'foot.R'); fore = g('arm.L', 'arm.R', 'fore.L', 'fore.R', 'wrist.L', 'wrist.R', 'toes.L', 'toes.R', 'scapula.L', 'scapula.R')
    z0 = np.percentile(z, .5); rump = y[(trunk + g('thigh.L', 'thigh.R') > .8) & (tail < .05)].max(); front = np.percentile(y[(np.abs(x) < .05) & (z > z0 + .10) & (z < z0 + .20) & (tail < .1)], .3); L = rump - front
    # ── belly: down to the ground, flat
    ys = np.linspace(front, rump, 40); core = (trunk > .55) & (np.abs(x) < .06) & (fore < .3); bot = np.array([z[core & (np.abs(y - q) < .02)].min() if (core & (np.abs(y - q) < .02)).any() else np.nan for q in ys]); ok = ~np.isnan(bot); bot = np.convolve(np.pad(np.interp(ys, ys[ok], bot[ok]), 2, 'edge'), np.ones(5) / 5, 'valid')
    zb = np.interp(y, ys, bot); zt = z0 + .16; k = np.clip((zt - z) / np.maximum(zt - zb, .02), 0, 1); w = np.clip(trunk * 1.4, 0, 1) * (1 - fore) * smooth(front + .02, front + .12, y) * (1 - smooth(rump - .16, rump - .05, y)); V[:, 2] += w * (np.where(k > 0, zt - (zt - z0 - .001) * k ** .62, z) - z); V[:, 0] *= 1 + .12 * w * k
    # ── thigh: one egg
    E = np.array(EGG) * L; E = np.c_[rump - E[:, 0], z0 + E[:, 1]]; c = E.mean(0); an = np.arctan2(E[:, 1] - c[1], E[:, 0] - c[0]); q = np.argsort(an); an, rad = an[q], np.linalg.norm(E - c, axis=1)[q]
    er = lambda t: np.interp(t, np.r_[an - 2 * np.pi, an, an + 2 * np.pi], np.r_[rad, rad, rad])
    for s in (1, -1):  # the knee well forward, over the flank: one soft push, so nothing tears
        kn = np.array([rump - .315 * L, z0 + .235 * L]); f = np.exp(-(np.linalg.norm(V[:, 1:] - kn, axis=1) / .085) ** 2) * smooth(.045, .085, s * V[:, 0]) * (1 - fore); V[:, 1] -= .034 * f; V[:, 2] += .012 * f
    XS = {}; n0 = normals(o, P)
    patch = np.zeros_like(V); was = np.empty(len(P) * 3); o.data.attributes['was'].data.foreach_get('vector', was); was = was.reshape(-1, 3); wasn = n0.copy()
    for s, sd in ((1, '.L'), (-1, '.R')):  # every outer skin inside the outline rises to one dome; thigh on top, flank and shin just under it
        th, sh, hk = g('thigh' + sd), g('shin' + sd), g('hock' + sd, 'foot' + sd); d = V[:, 1:] - c; r = np.linalg.norm(d, axis=1) / er(np.arctan2(d[:, 1], d[:, 0])); X = XS[s] = np.percentile(s * V[th > .6][:, 0], 94)
        k = smooth(.4, .8, th + sh) * smooth(.02, .05, s * V[:, 0]) * smooth(.88, .96, r) * (cap[:, 0] == 0); V[:, 1:] += (c + d * (.90 / np.maximum(r, .5))[:, None] - V[:, 1:]) * k[:, None]; r = np.where(k > .5, .9, r)  # nothing of the leg looks out past the patch
        dome = X * (.50 + .47 * np.sqrt(np.clip(1 - np.clip(r, 0, 1) ** 2.6, 0, 1))) - .0012 * sh - .002 * np.clip(trunk, 0, 1); F = [tuple(p.vertices) for p in o.data.polygons]
        for turn in range(4):  # whatever an eye at the side can see, creases too
            tree = BVHTree.FromPolygons([tuple(v) for v in V], F); see = np.zeros(len(V))
            for i in np.nonzero((r < 1.34) & (s * V[:, 0] > -.03) & (tail < .05) & (hk < .6))[0]: see[i] = tree.ray_cast(Vector(V[i]) + Vector((s * .0015, 0, 0)), Vector((s, 0, 0)))[0] is None
            k = np.clip(rig.relax(o, see[:, None], np.ones(len(V)), 2)[:, 0] * 1.6, 0, 1) * (1 - smooth(.92, 1.30, r)) * (1 - smooth(.2, .6, hk)); V[:, 0] += s * (dome - s * V[:, 0]) * k * np.where(dome > s * V[:, 0], 1, .85)
        k = smooth(.3, .8, hk); V[:, 0] -= s * .022 * k; V[:, 2] -= k * max(0, z[hk > .7].min() - z0)
    V[:, 2] = np.maximum(V[:, 2], np.minimum(V0[:, 2], z0))
    D = V - V0; D = rig.relax(o, D, np.clip((np.abs(D).max(1) > 1e-5) * 1.0 + (leg + trunk > .2) * .6, 0, 1), 2); V = V0 + D
    for s, sd in ((1, '.L'), (-1, '.R')):  # the patch, last, over the skin as it finally lies
        sh, hk, X = g('shin' + sd), g('hock' + sd, 'foot' + sd), XS[s]; F = [tuple(p.vertices) for p in o.data.polygons]
        on = cap[:, 0] == s; q = cap[on]; rr, t = q[:, 1], q[:, 2]; t = np.arctan2(np.sin(t), np.cos(t)); R = er(t) * np.minimum(rr * 1.12, 1.09); Y = c[0] + R * np.cos(t); Z = np.maximum(c[1] + R * np.sin(t), z0 + .002); X0 = X * (.54 + .53 * np.sqrt(np.clip(1 - rr ** 2.6, 0, 1))) + .008
        main = [f for f in F if cap[f[0], 0] == 0 and (sh + hk)[list(f)].max() < .5]; tree = BVHTree.FromPolygons([tuple(v) for v in V], main)
        for a, i in enumerate(np.nonzero(on)[0]):  # the rim runs out into the skin it lies on and takes its colour
            h = tree.ray_cast(Vector((s * .5, Y[a], Z[a])), Vector((-s, 0, 0)), .5 - .03); p0 = Vector((s * X0[a], Y[a], Z[a]))
            if h[0] is None: h = tree.find_nearest(p0)
            e = np.array(h[0]); f = list(main[h[2]]); A = V[f]; bc = 1 / (np.linalg.norm(A - e, axis=1) + 1e-4) ** 2; bc /= bc.sum(); v0, v1 = A[1] - A[0], A[2] - A[0]
            was[i] = bc @ was[f]; wasn[i] = bc @ n0[f]; nn = np.cross(v0, v1); nn /= np.linalg.norm(nn) + 1e-12; e = e - nn * .0009 * smooth(.9, 1, rr[a]); w = max(smooth(.62, .97, rr[a]), smooth(.35, .6, rr[a]) * smooth(.075, .045, s * e[0])); patch[i] = np.array(p0) * (1 - w) + e * w
    on = cap[:, 0] != 0; V[on] = patch[on]; D = V - V0
    q = on * smooth(.95, .8, cap[:, 1]); was = rig.relax(o, was, q, 14); wasn = rig.relax(o, wasn, q, 14); o.data.attributes['was'].data.foreach_set('vector', was.ravel()); o.data.attributes.new('wasn', 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', wasn.ravel())
    o.data.attributes.new('disc', 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', np.c_[np.abs(cap[:, 0]), cap[:, 1] * np.cos(cap[:, 2]), cap[:, 1] * np.sin(cap[:, 2])].ravel())
    o.shape_key_add(name='Basis'); key = o.shape_key_add(name='folded'); N = inside(M, p.rest, W, names, V); N[np.linalg.norm(D, axis=1) < 1e-5] = P[np.linalg.norm(D, axis=1) < 1e-5]; key.data.foreach_set('co', N.ravel()); key.value = 0
    print('folded: moved', int((np.linalg.norm(D, axis=1) > .002).sum()), 'most', round(float(np.linalg.norm(D, axis=1).max()), 3))
