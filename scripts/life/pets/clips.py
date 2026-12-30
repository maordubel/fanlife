"""Every movement of the two animals, written as numbers: the paws are placed first and the legs are worked out from them, so
nothing slides and nothing floats. The lowest point of each still pose stands on the floor (z = 0), measured on the skin.
blender -b -P clips.py -- <dog|lab|cat> <painted.blend> <out.glb> [out.blend]"""
import bpy, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from mathutils import Matrix, Vector
from common import *
import rig, dog_poses, cat_poses

FPS = 30; TAU = 2 * np.pi


def bend(a, t, l1, l2, pole):
    """two bones from a to t: the direction of each; the joint between them looks to `pole`"""
    d = t - a; L = min(max(np.linalg.norm(d), abs(l1 - l2) + 1e-4), (l1 + l2) * .995); u = d / (np.linalg.norm(d) + 1e-9); q = pole - u * (pole @ u); q /= np.linalg.norm(q) + 1e-9
    c = np.clip((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), -1, 1); k = u * l1 * c + q * l1 * np.sqrt(1 - c * c); return k, u * L - k


class Legs:
    def __init__(s, arm):
        s.p = rig.Pose(arm); s.arm = arm; R = {b.name: (np.array(b.head_local), np.array(b.tail_local)) for b in arm.data.bones}; s.R = R; s.len = {n: np.linalg.norm(b - a) for n, (a, b) in R.items()}; s.dir = {n: (b - a) / np.linalg.norm(b - a) for n, (a, b) in R.items()}

    def pose(s, body, paws, at=(0, 0, 0), turn=None):
        """body: directions of the trunk, neck, tail. paws[leg] = (where the paw's joint is, direction of the bone above it, direction of the paw)"""
        d = dict(body); M = s.p.solve(d, at=at, body=turn); B = np.array(turn) if turn else np.eye(3); say = lambda v: tuple(B.T @ np.asarray(v, float))
        for leg, (spot, up, paw) in paws.items():
            f, sd = leg; names = ('arm', 'fore', 'wrist', 'toes') if f == 'F' else ('thigh', 'shin', 'hock', 'foot'); a, b, c, e = (f'{n}.{sd}' for n in names); up = np.asarray(up, float); up = up / np.linalg.norm(up)
            A = np.array(M[a].translation); T = np.asarray(spot, float) - up * s.len[c]; k1, k2 = bend(A, T, s.len[a], s.len[b], np.array([0, 1., 0]) if f == 'F' else np.array([.25 if sd == 'L' else -.25, -1., .1]))
            d[a], d[b], d[c], d[e] = say(k1), say(k2), say(up), say(paw)
        return s.p.solve(d, at=at, body=turn)


def gait(L, t, stride, duty, phase, lift, bob, sway, D, tail, lope=0):
    """one moment (0..1) of a walk or a trot on the spot: the ground runs back under him at `stride` metres a turn"""
    paws = {}
    for leg, ph in phase.items():
        n = ('toes' if leg[0] == 'F' else 'foot') + '.' + leg[1]; home = L.R[n][0]; q = (t + ph) % 1; half = stride * duty / 2; c = ('wrist' if leg[0] == 'F' else 'hock') + '.' + leg[1]; stand = L.dir[c]
        if q < duty: k = q / duty; y = -half + 2 * half * k; z = 0; r = np.radians(-8 + 34 * max(0, k - .62) / .38 * 1.0); z += .012 * max(0, k - .75) / .25
        else: k = (q - duty) / (1 - duty); e = k * k * (3 - 2 * k); y = half - 2 * half * e; z = lift * np.sin(np.pi * k) ** 1.1 + .012 * (1 - k) ** 2; r = np.radians((26 if leg[0] == 'H' else 26 + 62 * np.sin(np.pi * k)) * (1 - k) ** .7 - 8 * k)
        cr, sr = np.cos(r), np.sin(r); up = np.array([stand[0], stand[1] * cr + stand[2] * sr, -stand[1] * sr + stand[2] * cr]); tr = max(0, r) * .9; f = L.dir[n]; paw = np.array([f[0], f[1] * np.cos(tr) - f[2] * np.sin(tr) * 0, f[2] - np.sin(tr)])
        paws[leg] = (home + [0, y + (.02 if leg[0] == 'F' else D.get('hind', 0)), z], up, paw)
    b = D['trunk']; w = TAU * t; body = {n: (v[0] + D['sway'].get(n, 0) * sway * np.sin(w), v[1], v[2] + D['nod'].get(n, 0) * bob * np.cos(2 * w)) for n, v in b.items()}; body.update(tail(t)); return L.pose(body, paws, at=(0, 0, bob * .25 * np.cos(2 * w + 1) - bob * .5))


def mix(A, B, k, L):
    """between two poses, bone by bone, in each bone's own frame"""
    out = {}
    for n in L.p.order:
        b = L.arm.data.bones[n]
        if b.parent: rel = lambda M: M[b.parent.name].inverted() @ M[n]
        else: rel = lambda M: M[n]
        a, c = rel(A), rel(B); m = Matrix.Translation(a.translation.lerp(c.translation, k)) @ a.to_quaternion().slerp(c.to_quaternion(), k).to_matrix().to_4x4(); out[n] = out[b.parent.name] @ m if b.parent else m
    return out


ease = lambda k: k * k * (3 - 2 * k)


def curves(act):
    """an action's curves, in Blender 4 and in Blender 5 (which keeps them in a layer's bags)"""
    return act.fcurves if hasattr(act, 'fcurves') else [c for l in act.layers for s in l.strips for b in s.channelbags for c in b.fcurves]


class Film:
    def __init__(s, o, arm): s.o, s.arm, s.L = o, arm, Legs(arm); s.keys = o.data.shape_keys.key_blocks if o.data.shape_keys else {}; arm.animation_data_create()

    def low(s, folded=0, seated=0):
        for k in s.keys: k.value = {'folded': folded, 'seated': seated}.get(k.name, 0)
        bpy.context.view_layer.update(); e = s.o.evaluated_get(bpy.context.evaluated_depsgraph_get()); m = e.to_mesh(); a = np.empty(len(m.vertices) * 3); m.vertices.foreach_get('co', a); return float(np.sort(a[2::3])[12])

    def clip(s, name, seconds, at, step=2, floor=None, only=None):
        """at(k), k 0..1 -> pose. floor(k): how much of the lying shape is on; the skin is then set down on z = 0"""
        act = bpy.data.actions.new(name); s.arm.animation_data.action = act; n = int(round(seconds * FPS)); last = {}
        for f in range(0, n + 1, step):
            k = f / n; M = at(k); s.L.p.apply(M)
            if floor:
                dz = s.low(floor(k), name == 'sit'); M = {q: Matrix.Translation((0, 0, -dz)) @ m for q, m in M.items()}; s.L.p.apply(M)
            for q in s.L.p.order:
                if only and not q.startswith(only): continue
                pb = s.arm.pose.bones[q]
                if q in last and last[q].dot(pb.rotation_quaternion) < 0: pb.rotation_quaternion.negate()
                last[q] = pb.rotation_quaternion.copy(); pb.keyframe_insert('rotation_quaternion', frame=f)
                if q == 'root': pb.keyframe_insert('location', frame=f)
        for c in curves(act):
            for p in c.keyframe_points: p.interpolation = 'LINEAR'
        act.use_fake_user = True; s.arm.animation_data.action = None; tr = s.arm.animation_data.nla_tracks.new(); tr.name = name; tr.strips.new(name, 0, act); tr.mute = True; print('clip', name, seconds)
        for pb in s.arm.pose.bones: pb.matrix_basis.identity()


def stand(L, extra=None):
    d = {n: tuple(L.dir[n]) for n in L.dir if n.split('.')[0] in ('hips', 'spine1', 'spine2', 'chest', 'neck1', 'neck2', 'head') or n[:4] == 'tail'}; d.update(extra or {}); return d


def add(d, **k): return {**d, **{n.replace('_', '.'): tuple(np.array(d.get(n.replace('_', '.'), (0, 0, 0))[:3]) + v) + tuple(d.get(n.replace('_', '.'), ())[3:]) for n, v in k.items()}}


def feet(L, y=0, only='FH'):
    return {f + s: (L.R[('toes.' if f == 'F' else 'foot.') + s][0] + [0, y, 0], L.dir[('wrist.' if f == 'F' else 'hock.') + s], L.dir[('toes.' if f == 'F' else 'foot.') + s]) for f in only for s in 'LR'}


def dog(F, lies=True):
    L = F.L; back = L.R['root'][0][1] - .30; S = stand(L); T = {n: v for n, v in S.items() if n[:4] == 'tail'}; s_ = lambda k, n=1, p=0: np.sin(TAU * (n * k + p))
    up = {'neck1': np.array([0, .04, .05]), 'neck2': np.array([0, -.02, .04])}
    calm = add(S, **up)
    def swing(t, a, n, lift=.0):  # the tail, root to tip, each part a little after the one before
        out = {}
        for i in range(1, 6): v = np.array(T[f'tail{i}']); g = a * (.35 + .22 * i); th = g * np.sin(TAU * n * t - i * .55); v = v + [0, lift * .5, lift]; out[f'tail{i}'] = (v[0] + np.sin(th) * np.hypot(v[1], v[2]), v[1] * (.5 + .5 * np.cos(th)), v[2])
        return out
    F.clip('idle', 4, lambda k: L.pose({**add(calm, chest=np.array([0, 0, .012 * s_(k)]), neck1=np.array([0, 0, -.03 * s_(k, 1, .1)]), head=np.array([.02 * s_(k, 1, .3), 0, .02 * s_(k, 2)])), **swing(k, .10, 1)}, feet(L), at=(0, 0, .0015 * s_(k))), step=6)
    def look(k): a = np.interp(k, [0, .10, .20, .42, .54, .80, .92, 1], [0, .55, .8, .8, -.45, -.5, 0, 0]); u = np.interp(k, [0, .2, .45, .6, 1], [0, .10, .02, .14, 0]); return L.pose({**add(calm, neck1=np.array([a * .25, 0, u * .5]), neck2=np.array([a * .45, 0, 0])), 'head': (np.sin(a), -np.cos(a), S['head'][2] + u, 8 * a), **swing(k, .14, 2)}, feet(L))
    F.clip('look', 5, look, step=4)
    D = {'trunk': add(calm, neck1=np.array([0, -.06, -.03])), 'sway': {'hips': .35, 'spine1': -.35, 'chest': .30, 'neck1': -.15}, 'hind': -.045, 'nod': {'spine1': .15, 'chest': -.35, 'neck1': 1.3, 'neck2': .8}}
    F.clip('walk', 1.0, lambda k: gait(L, k, .66, .62, {'HL': 0, 'FL': .75, 'HR': .5, 'FR': .25}, .055, .010, .16, D, lambda t: swing(t, .16, 1, .10)))
    D2 = {'trunk': add(calm, neck1=np.array([0, -.10, -.02]), head=np.array([0, 0, .02])), 'sway': {'hips': .15, 'spine1': -.15, 'chest': .10}, 'hind': -.075, 'nod': {'spine1': .6, 'chest': -.8, 'neck1': 1.6}}
    F.clip('trot', .5, lambda k: gait(L, k, .90, .44, {'HL': 0, 'FR': .02, 'HR': .5, 'FL': .52}, .085, .022, .12, D2, lambda t: swing(t, .22, 1, .45)), step=1)
    # ── sitting: the rump down, the chest up, front paws where they stood
    def sitting(k=0, still=True):
        a = 0 if still else 1; body = {'hips': (0, .80, -.95), 'spine1': (0, -.77, .66), 'spine2': (0, -.71, .77), 'chest': (0, -.88, .60 + a * .012 * s_(k)), 'neck1': (0, -.42, .92), 'neck2': (0, -.45, .88), 'head': (a * .10 * s_(k, 1, .1), -1, .10 + a * .03 * s_(k, 2)),
                                       'tail1': (0, 1, -.45), 'tail2': (0, 1, -.32), 'tail3': (.02, 1, -.05), 'tail4': (.05, 1, .02), 'tail5': (.05, 1, .10)}
        paws = {**feet(L, .035, 'F')}
        for s, g in (('L', 1), ('R', -1)): paws['F' + s] = (paws['F' + s][0] * [.62, 1, 1], paws['F' + s][1], paws['F' + s][2]); body['scapula.' + s] = (g * .10, -.55, -.83); paws['H' + s] = (np.array([g * .140, .060 + back, .042]), (g * .12, -1, -.16), (g * .22, -1, -.05))
        return L.pose(body, paws, at=(0, -.025, -.287))
    F.clip('sit', 4, lambda k: sitting(k, False), step=6, floor=lambda k: 0)
    F.clip('wag', .5, lambda k: L.p.solve({**S, **swing(k, .55, 1)}), step=1, only=('tail',))
    if not lies: return
    # ── lying: his own way of lying, the lying shape on
    lie = L.p.solve({**dog_poses.SPHINX, 'neck1': (0, -.78, .55), 'neck2': (0, -.62, .70), 'head': (0, -1, -.06)}); up_ = L.pose(calm, feet(L)); low = L.pose(add(calm, spine1=np.array([0, 0, -.18]), neck1=np.array([0, -.1, -.15])), {**feet(L, 0, 'H'), **feet(L, -.10, 'F')}, at=(0, .02, -.16))
    F.clip('lie-down', 1.4, lambda k: mix(up_, low, ease(k / .45), L) if k < .45 else mix(low, lie, ease((k - .45) / .55), L), step=2, floor=lambda k: float(smooth(.55, .95, k)))
    def lying(k): b = s_(k, 2); h = .5 - .5 * np.cos(TAU * k); return L.p.solve({**dog_poses.SPHINX, 'chest': (0, -1, .02 + .012 * b), 'neck1': (.10 * h, -.78, .55), 'neck2': (.16 * h, -.62, .70 - .05 * h), 'head': (.38 * h, -1, -.06 - .05 * h), 'ear.L': (.15 + .1 * max(0, s_(k, 5)) ** 8, .1, 1)})
    F.clip('lying', 6, lying, step=6, floor=lambda k: 1)
    yp = {**dog_poses.SPHINX, **{n: v for n, v in dog_poses.YAWN.items() if n in ('neck1', 'neck2')}, 'head': (0, -1, .30), '@jaw': (0, -.52, -1)}; wide = L.p.solve(yp); first = lying(0)
    F.clip('yawn', 2.6, lambda k: mix(first, wide, ease(float(np.interp(k, [0, .30, .62, .85, 1], [0, 1, 1, 0, 0]))), L), step=2, floor=lambda k: 1)


def cat(F):
    L = F.L; S = stand(L); s_ = lambda k, n=1, p=0: np.sin(TAU * (n * k + p)); tails = sorted(n for n in S if n[:4] == 'tail'); high = {n: (0, .35 - .1 * i, .5 + .12 * i) for i, n in enumerate(tails)}
    def tail(t, a=.12, base=None):
        b = base or {n: S[n] for n in tails}; return {n: (b[n][0] + a * (i + 1) / len(tails) * np.sin(TAU * t - i * .7), b[n][1], b[n][2]) for i, n in enumerate(tails)}
    F.clip('idle', 4, lambda k: L.pose({**add(S, chest=np.array([0, 0, .015 * s_(k)]), head=np.array([.10 * s_(k), 0, .03 * s_(k, 2)])), **tail(k, .25)}, feet(L)), step=6)
    D = {'trunk': add(S, neck1=np.array([0, -.1, -.08])), 'sway': {'hips': .4, 'spine1': -.4, 'chest': .3, 'neck1': -.2}, 'nod': {'chest': -.3, 'neck1': .8}}; h = .5 * L.R['foot.L'][0][2]
    F.clip('walk', .9, lambda k: gait(L, k, .34, .62, {'HL': 0, 'FL': .75, 'HR': .5, 'FR': .25}, .032, .006, .16, D, lambda t: tail(t, .2, high)))
    z = L.R['hips'][0][2]
    def sitting(k):
        body = {'hips': (0, .60, -1), 'spine1': (0, -.62, .80), 'spine2': (0, -.55, .85), 'chest': (0, -.60, .80 + .015 * s_(k)), 'neck1': (0, -.35, .95), 'neck2': (0, -.45, .85), 'head': (.12 * s_(k, 1, .1), -1, -.05 + .03 * s_(k, 2))}
        for i, n in enumerate(tails): body[n] = [(.35, .9, -.55), (.9, .35, -.2), (1, -.5, 0), (.45, -1, 0), (-.1, -1, 0), (-.5, -1, .05 + .05 * max(0, s_(k, 3)))][min(i, 5)]
        paws = feet(L, .05, 'F'); w = abs(L.R['foot.L'][0][0]); yh = L.R['toes.L'][0][1] + .05
        for s, g in (('L', 1), ('R', -1)): body['scapula.' + s] = (g * .08, -.45, -.9); paws['F' + s] = (paws['F' + s][0] * [.6, 1, 1], paws['F' + s][1], paws['F' + s][2]); paws['H' + s] = (np.array([g * w * 1.35, yh + .085, .010]), (g * .10, -1, -.12), (g * .15, -1, -.05))
        return L.pose(body, paws, at=(0, -.03, -z * .56))
    F.clip('sit', 5, sitting, step=6, floor=lambda k: 0)
    # ── asleep on her side, curled: said for the animal upright, then laid down (her left side on the sofa)
    turn = Matrix.Rotation(np.radians(90), 3, 'Y')
    def curl(k): b = s_(k, 2); C = cat_poses.RING; return L.p.solve({**C, 'spine2': (-.02 * b, -1, -.36), 'chest': (-.03 * b, -.62, -.78)}, body=turn)
    F.clip('asleep', 6, curl, step=6, floor=lambda k: 0)


def main(kind, src, out, keep=None):
    bpy.ops.wm.open_mainfile(filepath=src); o = next(o for o in bpy.data.objects if o.type == 'MESH'); arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
    for x in list(bpy.data.objects):
        if x not in (o, arm): bpy.data.objects.remove(x)
    bpy.context.scene.render.fps = FPS; {'dog': dog, 'lab': lambda f: dog(f, False), 'cat': cat}[kind](Film(o, arm))
    for k in (o.data.shape_keys.key_blocks if o.data.shape_keys else []): k.value = 0
    o.name = o.data.name = kind; arm.name = kind + '-rig'
    if keep: bpy.ops.wm.save_as_mainfile(filepath=keep)
    for a in [a.name for a in o.data.attributes if a.name in ('was', 'wasn', 'disc', 'cap', 'part')]: o.data.attributes.remove(o.data.attributes[a])
    for m in o.data.materials: m.node_tree.nodes['Principled BSDF'].inputs['Sheen Weight'].default_value = 0  # the game's own shader draws the fur
    bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_yup=True, export_apply=False, export_skins=True, export_morph=True, export_morph_normal=True, export_morph_tangent=False, export_tangents=False, export_animations=True, export_animation_mode='NLA_TRACKS', export_morph_animation=False, export_optimize_animation_size=False, export_force_sampling=True, export_materials='EXPORT', export_image_format='AUTO', export_all_influences=False)


if __name__ == '__main__': main(*sys.argv[sys.argv.index('--') + 1 if '--' in sys.argv else 1:])
