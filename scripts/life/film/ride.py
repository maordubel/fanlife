"""LIFE · the film kit: the blue car in Athens. python ride.py <shot> <dump> <out> --from --to --step --scale --samples"""
import sys, os, argparse, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
from faces import *
import car, street
import bmesh
A = argparse.ArgumentParser(); A.add_argument('shot'); A.add_argument('dump'); A.add_argument('out')
for k, v in (('from', 0), ('to', 0), ('step', 1), ('scale', 100), ('samples', 48)): A.add_argument('--' + k, dest=k + '_', type=int, default=v)
A.add_argument('--wide', default=''); A.add_argument('--road', default=''); A = A.parse_args()
FPS = 24; HERE = os.path.dirname(os.path.abspath(__file__)); T0 = time.time()
def drum():
    old = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(HERE, 'drum.glb')); o = [x for x in bpy.data.objects if x not in old and x.type == 'MESH'][0]
    o.data.transform(o.matrix_basis); o.matrix_basis = Matrix.Identity(4)
    g = bmesh.new(); g.from_mesh(o.data); bmesh.ops.delete(g, geom=[v for v in g.verts if v.co.z < .49 or abs(v.co.y) > .235], context='VERTS'); g.to_mesh(o.data); g.free()
    ink = dict(club=((.004, .15, .045), .25), skin=((.80, .75, .64), .6), wood=((.40, .20, .08), .3), steel=((.85, .85, .87), .1))
    for i, m in enumerate(o.data.materials):
        k = m.name.split('.')[0]; c, r = ink[k]; q = flat('drum-' + k, c, r); p = q.node_tree.nodes['Principled BSDF']; p.inputs['Metallic'].default_value = float(k == 'steel'); p.inputs['Coat Weight'].default_value = .7 if k in ('club', 'wood') else 0; o.data.materials[i] = q
    green = flat('drum-ink', (.004, .13, .04), .5)
    root = bpy.data.objects.new('drum', None); bpy.context.scene.collection.objects.link(root); o.parent = root; o.location = b(0, -.92, 0)
    face = max(abs(o.data.vertices[k].co.y) for f in o.data.polygons if o.data.materials[f.material_index].name.startswith('drum-skin') for k in f.vertices); print('skin at', round(face, 3))
    for s in (1, -1):
        c = bpy.data.curves.new('13', 'FONT'); c.body = '13'; c.size = .40; c.extrude = .0006; c.align_x = c.align_y = 'CENTER'; c.offset = .008
        if os.path.exists(street.FONT): c.font = bpy.data.fonts.load(street.FONT, check_existing=True)
        c.materials.append(green); w = bpy.data.objects.new('13', c); w.parent = root; w.location = b(0, 0, s * (face + .003)); w.rotation_euler = (math.pi / 2, 0, 0 if s > 0 else math.pi); bpy.context.scene.collection.objects.link(w)
    root.location = b(0, 1.03, -.76); root.rotation_euler = (math.radians(4), math.radians(5), 0); return root
S = reset(1920, 1080, samples=A.samples_, fps=FPS, scale=A.scale_); S.cycles.max_bounces = 6; S.cycles.glossy_bounces = 3; S.render.use_motion_blur = A.shot == 'r5'; S.render.motion_blur_shutter = .5
q = Scene(os.path.join(A.dump, A.shot), tweak=people); parts = list(car.build(fine=.0075 if A.scale_ > 60 else .012)); walk = A.shot in ('t1', 't4'); parts += [] if walk else q.objs
HAIR = groom(q.groups['driver'])
parts += [] if walk else [h.h for h in HAIR]
if A.shot in ('r4', 'r5', 't4'): D = drum(); parts.append(D)
root = bpy.data.objects.new('ride', None); S.collection.objects.link(root)
for o in set(parts):
    if o.parent is None: o.parent = root
on_foot = bpy.data.objects.new('on foot', None); S.collection.objects.link(on_foot)
if walk: [setattr(o, 'parent', on_foot) for o in q.objs + [h.h for h in HAIR]]
if A.shot == 't4': root.location = b(1.5, 0, -7.5); root.rotation_euler = (0, 0, .25)
if A.shot == 't1': # seen from inside the boot: its coachwork gives way to the edge of its mouth
    for o in S.objects:
        if o.parent == root: o.hide_render = True
    import numpy as _n; t = _n.linspace(0, 2 * math.pi, 96, endpoint=False); sq = lambda c: _n.sign(c) * _n.abs(c) ** .55
    e = [(.43 * sq(math.cos(k)), .755 - .05 * abs(sq(math.sin(k))) * (math.sin(k) < 0), -1.62 + .37 * sq(math.sin(k))) for k in t]; n0 = len(car.PARTS); car.tube(e, .012, car.M['k'], True); car.tube([(x * 1.05, y + .016, (z + 1.62) * 1.05 - 1.62) for x, y, z in e], .010, car.M['p'], True)
    v = [p for k in (1.0, 1.06) for p in [(x * k, y if k == 1 else .10, (z + 1.62) * k - 1.62) for x, y, z in e]]; car.mesh('lining', v, [(i, (i + 1) % 96, 96 + (i + 1) % 96, 96 + i) for i in range(96)], [flat('lining', (.012, .011, .010), .95)])
    for o in car.PARTS[n0:]: o.hide_render = False
    area((0, .55, -1.35), (0, 1.5, -2.5), .5, 7, (1, .80, .58))
if A.shot in ('t2', 't3'): area(((.9 if A.shot == 't3' else -.9), 1.75, 1.7), (0, 1.15, -.1), 1.4, 24, (1, .86, .70))
if A.shot == 't4': area((-1.5, 3.2, 6.5), (2.7, 1.1, 0), 2.6, 260, (1, .84, .66))
street.street(); street.light(); N = q.meta['frames']
def ease(u): u = max(0, min(1, u)); return u * u * (3 - 2 * u)
def mix(a, c, u): return [x + (y - x) * u for x, y in zip(a, c)]
SHOTS = { # camera from, to; look from, to; lens; f-stop; focus on
    'r1': ((2.30, 1.27, 1.42), (1.98, 1.25, 1.24), (.02, 1.10, .0), (.02, 1.11, -.03), 100, 2.8, (.345, 1.2, -.12)),
    'r2': ((.80, 1.24, .78), (.70, 1.235, .68), (-.285, 1.20, -.16), (-.275, 1.205, -.16), 122, 2.0, (-.30, 1.22, -.08)),
    'r3': ((-.82, 1.22, .80), (-.70, 1.225, .70), (.345, 1.215, -.16), (.345, 1.22, -.16), 122, 2.0, (.31, 1.23, -.08)),
    'r4': ((.50, 1.60, 4.70), (.36, 1.66, 4.35), (-.16, .78, -.10), (-.12, .88, -.10), 64, 4.0, (.1, 1.1, -.1)),
    'r6': ((-.655, 1.222, .655), (-.545, 1.222, .54), (.345, 1.215, -.16), (.345, 1.218, -.16), 122, 2.0, (.31, 1.23, -.08)),
    't1': ((.0, .40, -1.22), (.0, .405, -1.24), (.0, 1.30, -2.50), (.0, 1.33, -2.50), 34, 5.6, (0, 1.50, -2.35)),
    't2': ((.00, 1.10, .44), (.03, 1.12, .38), (.335, 1.20, -.16), (.335, 1.205, -.16), 58, 2.4, (.33, 1.22, -.09)),
    't3': ((.02, 1.10, .44), (-.02, 1.12, .38), (-.315, 1.19, -.16), (-.315, 1.195, -.16), 58, 2.4, (-.32, 1.21, -.10)),
    't4': ((2.80, .92, 7.6), (2.75, .98, 7.3), (2.85, 1.08, 0), (2.85, 1.16, 1.5), 100, 2.8, None),
    'r5': ((-1.45, 1.12, -3.15), (-1.75, 1.18, -3.45), (-.02, .88, -.5), (.25, 1.0, 4.0), 62, 4.0, (0, .9, -1.0)),
}
c0, c1, l0, l1, lens, stop, foc = SHOTS[A.shot]
if A.shot in ('r2', 'r3', 'r1', 'r6'): # the bounce a film crew would hold: a big soft white beside the lens
    s = -1 if A.shot in ('r3', 'r6') else 1; area((s * 1.9, 1.9, 1.9), (0, 1.15, -.1), 1.6, 26 if A.shot != 'r1' else 40, (1, .86, .70))
if A.shot == 'r4': area((3.4, 2.8, 4.2), (0, 1.0, 0), 2.2, 110, (1, .86, .70))
if A.shot == 'r5': area((-3.4, 3.0, -4.2), (0, .9, -.5), 2.4, 150, (1, .84, .66))
START = 1.0 # r5: the engine catches, then it goes
def ride(t): u = max(0, t - START); return .5 * 1.9 * u * u if u < 1.6 else .5 * 1.9 * 1.6 ** 2 + 1.9 * 1.6 * (u - 1.6)
def place(t):
    if A.shot != 'r5': return
    root.animation_data_clear() # the last frame's road, or the next frame_set puts the car back on it
    z = ride(t); on = ease((t - .45) / .1) * (1 - ease((t - START) / .4)); shake = on * .0022 * math.sin(t * 2 * math.pi * 11); sq = .010 * ease((t - START) / .35)
    root.location = b(0, shake, z); root.rotation_euler = (sq, shake * .8, 0)
    for objs, c in car.WHEELS:
        for o in objs: M = Matrix.Translation(b(*c)) @ Matrix.Rotation(z / car.WR, 4, 'X') @ Matrix.Translation(-b(*c)); o.matrix_local = M @ o['m0'] if 'm0' in o else M
if os.environ.get('CROP'): # a look at one part of the picture
    r = S.render; r.use_border = r.use_crop_to_border = True; r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = [float(x) for x in os.environ['CROP'].split(',')]
os.makedirs(A.out, exist_ok=True); print('built', round(time.time() - T0, 1), 'frames', N, flush=True)
for i in range(A.from_, A.to_ or N, A.step_):
    f = os.path.join(A.out, f'{A.shot}-{i:04d}.png'); t = i / FPS; u = ease(i / max(1, N - 1)) if A.shot != 'r5' else ease((t - .9) / 2.6); q.frame(i); [h.frame() for h in HAIR]; place(t)
    P, L = mix(c0, c1, u), mix(l0, l1, u); P[0] += .004 * math.sin(t * 1.7); P[1] += .003 * math.sin(t * 2.3 + 1)
    if A.shot == 't4': on_foot.location = b(0, 0, 1.35 * i / 60); foc = (2.5, 1.5, .2 + 1.35 * i / 60)
    F = (Vector(foc) + Vector((0, 0, ride(t) if A.shot == 'r5' else 0)) - Vector(P)).length
    camera(P, L, lens, stop, F); S.render.filepath = os.path.abspath(f)
    if S.render.use_motion_blur: # the car's own road under the open shutter
        S.frame_set(1); root.keyframe_insert('location'); z = root.location.copy(); root.location = b(0, 0, ride(t + 1 / FPS)); root.keyframe_insert('location', frame=2); S.frame_set(1)
    bpy.ops.render.render(write_still=True); print(i, round(time.time() - T0, 1), flush=True)
