"""LIFE · the film kit: Athens round the street of the blue car: the same houses block after block, their roofs, a kerb with no room left on it, the lit rock at the end."""
from kit import *
import os, random, bmesh, air, pao
R = random.Random(13)
CARS = ['fiat-500', 'hatch-87', 'hatch-12', 'punto-95', 'renault-4', 'saloon-10', 'saloon-98', 'sedan-86', 'suv-15']
INK = [(.80, .79, .76), (.62, .63, .64), (.05, .055, .065), (.26, .27, .29), (.36, .035, .03), (.10, .17, .13), (.52, .43, .27), (.13, .20, .32), (.74, .70, .60), (.40, .42, .43)]
def lacquer(m):
    """the drawn body is white: where the drawing is light and grey it is paint, and the car's own colour lies on it under a clear coat"""
    N, L = m.node_tree.nodes, m.node_tree.links; p = N.get('Principled BSDF')
    if not p or not p.inputs['Base Color'].is_linked: return
    c = p.inputs['Base Color'].links[0].from_socket; h = N.new('ShaderNodeSeparateColor'); h.mode = 'HSV'; L.new(c, h.inputs[0]); a = N.new('ShaderNodeMapRange'); a.inputs[1].default_value = .28; a.inputs[2].default_value = .5; L.new(h.outputs[2], a.inputs[0]); e = N.new('ShaderNodeMapRange'); e.inputs[1].default_value = .34; e.inputs[2].default_value = .2; L.new(h.outputs[1], e.inputs[0])
    k = N.new('ShaderNodeMath'); k.operation = 'MULTIPLY'; L.new(a.outputs[0], k.inputs[0]); L.new(e.outputs[0], k.inputs[1]); i = N.new('ShaderNodeObjectInfo'); x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; L.new(k.outputs[0], x.inputs[0]); L.new(c, x.inputs[6]); L.new(i.outputs['Color'], x.inputs[7]); L.new(x.outputs[2], p.inputs['Base Color'])
    L.new(k.outputs[0], p.inputs['Coat Weight']); p.inputs['Coat Roughness'].default_value = .06
def link(o): bpy.context.scene.collection.objects.link(o); return o
def fleet(GAME):
    """each of the game's cars as one mesh standing on the road, nose to +z, its length measured"""
    out = []
    for n in CARS:
        old = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(GAME, n + '.glb')); new = [o for o in bpy.data.objects if o not in old]; ms = [o for o in new if o.type == 'MESH' and not (o.parent and o.parent.name.startswith(('lod1', 'lod2')))]; bpy.context.view_layer.update()
        V, F, I, M = [], [], [], []
        for o in ms:
            k = len(V); V += [tuple(o.matrix_world @ v.co) for v in o.data.vertices]
            for f in o.data.polygons:
                m = o.data.materials[f.material_index] if o.data.materials else None
                if m not in M: M.append(m)
                F.append(tuple(k + i for i in f.vertices)); I.append(M.index(m))
        P = np.array(V); lo, hi = P.min(0), P.max(0)
        if hi[0] - lo[0] > hi[1] - lo[1]: P = np.stack([-P[:, 1], P[:, 0], P[:, 2]], 1); lo, hi = P.min(0), P.max(0)
        P -= [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, lo[2]]; me = bpy.data.meshes.new('parked-' + n); me.from_pydata(P.tolist(), [], F); [me.materials.append(m) for m in M]; me.polygons.foreach_set('material_index', I); me.update()
        uv = me.uv_layers.new(); src = [tuple(o.data.uv_layers.active.data[i].uv) if o.data.uv_layers.active else (0, 0) for o in ms for f in o.data.polygons for i in f.loop_indices]; uv.data.foreach_set('uv', [x for t in src for x in t])
        g = bmesh.new(); g.from_mesh(me); bmesh.ops.remove_doubles(g, verts=g.verts, dist=.002); g.to_mesh(me); g.free(); me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(38)) # a body panel is one bent sheet, not facets
        [lacquer(m) for m in M if m]; [bpy.data.objects.remove(o) for o in new]; out.append((me, float(hi[1] - lo[1]), [m.name for m in M if m])); print(n, [round(float(x), 2) for x in hi - lo], out[-1][2])
    return out
def parked(GAME, xs, z0, z1, skip=lambda x, z: False):
    """bumper to bumper, both sides"""
    F = fleet(GAME)
    for x in xs:
        z = z0 + R.uniform(0, 2)
        while z < z1:
            me, L, _ = R.choice(F); L = max(3, L)
            if not skip(x, z + L / 2): o = link(bpy.data.objects.new('parked', me)); o.color = (*R.choice(INK), 1); o.location = b(x + R.uniform(-.06, .06), 0, z + L / 2); o.rotation_euler = (0, 0, R.gauss(0, .012) + (math.pi if x > 3 else 0))
            z += L + R.uniform(.28, .62)
def roofs(H):
    """what stands on a roof in Athens: the stair's hut, the boilers with their panels, tanks, a line of washing"""
    import street; B = street.Batch(); hut = street.mat('hut', (.66, .62, .54), .9, .5, .3); steel = flat('tank', (.62, .63, .64), .35); blue = flat('panel', (.012, .022, .06), .12); red = street.mat('tar', (.42, .40, .37), .95, .3, .35)
    for o in H:
        q = [Vector(c) for c in o.bound_box]; x0, x1, y0, y1 = min(c.x for c in q), max(c.x for c in q), min(-c.y for c in q), max(-c.y for c in q); near = x0 < -8; x0, x1 = (x1 - 12, x1 - 2.6) if near else (x0 + 2.6, x0 + 12); top = o['top']
        B.box(x0 - .6, x1 + .6, top, top + .02, y0 + .3, y1 - .3, red); hx, hz = R.uniform(x0 + 2, x1 - 3), R.uniform(y0 + 2, y1 - 4); B.box(hx - 1.4, hx + 1.4, top, top + 2.5, hz - 1.5, hz + 1.7, hut); B.box(hx - 1.6, hx + 1.6, top + 2.5, top + 2.62, hz - 1.7, hz + 1.9, hut)
        for _ in range(R.randint(3, 7)):
            x, z = R.uniform(x0, x1), R.uniform(y0 + 1, y1 - 2)
            if abs(x - hx) < 2.2 and abs(z - hz) < 2.5: continue
            B.box(x - .5, x + .5, top + .9, top + 1.35, z - .22, z + .22, steel); B.quad([(x - .48, top + .1, z + 1.7), (x + .48, top + .1, z + 1.7), (x + .48, top + .95, z + .3), (x - .48, top + .95, z + .3)], blue)
        for _ in range(R.randint(1, 3)): x, z = R.uniform(x0, x1), R.uniform(y0 + 1, y1 - 1); B.box(x - .55, x + .55, top, top + 1.2, z - .55, z + .55, R.choice([hut, steel]))
    return B.done('roofs')
def city():
    """our own street with everything along it, 35.7 across, again and again: straight along the road we come down, turned to other lines beyond it, to the foot of the rock"""
    S = bpy.context.scene; H = [o for o in S.objects if o.name.startswith('house')]
    for o in H: # the height of its flat roof: the largest level face
        a = {}
        for f in o.data.polygons:
            if f.normal.z > .9 and f.center.z > 12: k = round(f.center.z, 2); a[k] = a.get(k, 0) + f.area
        o['top'] = max(a, key=a.get) if a else max(c[2] for c in o.bound_box)
    [bpy.data.objects.remove(o) for o in list(S.objects) if o.name.startswith(('hill', 'across'))]
    M = []; W, D, C = 35.7, 206, 2.55; flat_ = [(o, roofs([o])) for o in H]
    for o, r in flat_: q = [Vector(c) for c in o.bound_box]; M.append((o.data, r.data, o.matrix_world.copy(), sum(q, Vector()) / 8))
    T = [(o.data, None, o.matrix_world.copy(), o.matrix_world.translation.copy()) for o in S.objects if o.name.startswith('tree') and abs(o.location.y) < 95]
    n = 0
    def lay(turn, about, keep, ks, ms):
        nonlocal n
        A = Matrix.Translation(b(*about)) @ Matrix.Rotation(turn, 4, 'Z') @ Matrix.Translation(-b(*about))
        for k in ks:
            for m in ms:
                X = A @ Matrix.Translation(b(C + k * W, 0, m * D + (k % 3) * 9 * (turn != 0))) @ Matrix.Rotation(math.pi if (k + m) % 2 else 0, 4, 'Z') @ Matrix.Translation(-b(C, 0, 0))
                for d, r, w, c in M + T:
                    p = X @ c
                    if not keep(p.x, -p.y) or math.hypot((p.x - ROCK[0]) / 215, (-p.y - ROCK[1]) / 215) < 1: continue
                    for y in (d, r):
                        if y: o = link(bpy.data.objects.new('city', y)); o.matrix_world = X @ w; n += 1
    old = set(S.objects); near = lambda x: abs(x - C) < 38
    lay(0, (0, 0, 0), lambda x, z: near(x) and (z > 103 or z < -103 or abs(x - C) > 16.5), (-1, 0, 1), (-1, 0, 1, 2)); lay(math.radians(19), (-60, 0, 120), lambda x, z: x < C - 44 and z < 640, range(-14, 5), range(-3, 6)); lay(math.radians(-26), (70, 0, 120), lambda x, z: x > C + 44 and z < 700, range(-5, 15), range(-3, 6)); lay(math.radians(62), (0, 0, 900), lambda x, z: (z > 700 if x > 0 else z > 640) and z < 1700, range(-10, 32), range(-5, 5)); print('houses and trees', n)
    street_ground(); old = set(S.objects); pao.ROCK = ROCK; pao.acropolis(.0); X = Matrix.Translation(b(ROCK[0], 0, ROCK[1])) @ Matrix.Rotation(math.radians(-58), 4, 'Z') @ Matrix.Scale(1.25, 4) @ Matrix.Translation(-b(ROCK[0], 0, ROCK[1])); bpy.context.view_layer.update()
    for o in [o for o in S.objects if o not in old]: o.matrix_world = X @ o.matrix_world
    for m in list(bpy.data.materials):
        if m.use_nodes and not m.name.startswith(('lamp', 'warm')): air.haze(m, (.62, .43, .33), .00028 if m.name.startswith('marble') else .00050)
ROCK = (34, 470)
def street_ground():
    m = flat('ground-far', (.13, .125, .115), .95); me = bpy.data.meshes.new('far'); me.from_pydata([tuple(b(x, -.32, z)) for x, z in ((-9000, -900), (9000, -900), (9000, 9000), (-9000, 9000))], [], [(0, 1, 2, 3)]); me.materials.append(m); link(bpy.data.objects.new('far', me)); r = flat('range2', (.09, .085, .09), 1); g = np.linspace(-1, 1, 160)
    V = [(x * 5200, -(3300 + 500 * (j - 1) + 260 * math.sin(x * 9)), max(-5, (.0, 1, .0)[j] * (330 + 150 * math.sin(x * 6 + 1) + 70 * math.sin(x * 17) + 26 * math.sin(x * 47)))) for j in range(3) for x in g]; me = bpy.data.meshes.new('range'); me.from_pydata(V, [], [(j * 160 + i, j * 160 + i + 1, (j + 1) * 160 + i + 1, (j + 1) * 160 + i) for j in range(2) for i in range(159)]); me.materials.append(r); link(bpy.data.objects.new('range', me)); return me
