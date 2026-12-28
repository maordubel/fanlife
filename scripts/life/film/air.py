"""LIFE · the film kit: the town of the running game from the air, at the last light (old ground, new ground, the same flight)."""
from kit import *
import random, os
Z = -1616; DEBUG = os.environ.get('DEBUG'); q_ = lambda o: o['path'][-50:]
def new(N, t, **k):
    n = N.new(t)
    for a, v in k.items(): setattr(n, a, v)
    return n
def math_(N, L, op, a, b=None, clamp=False):
    n = new(N, 'ShaderNodeMath', operation=op, use_clamp=clamp)
    for i, v in enumerate((a, b)):
        if v is None: continue
        if isinstance(v, (int, float)): n.inputs[i].default_value = v
        else: L.new(v, n.inputs[i])
    return n.outputs[0]
def mixc(N, L, f, a, b):
    n = new(N, 'ShaderNodeMix', data_type='RGBA')
    for i, v in ((0, f), (6, a), (7, b)):
        if isinstance(v, (int, float)): n.inputs[i].default_value = v
        elif isinstance(v, tuple): n.inputs[i].default_value = (*v, 1)
        else: L.new(v, n.inputs[i])
    return n.outputs[2]
def facade(lit=.2, glow=1.6):
    """Tel Aviv from its own measures: a storey of 3.1 m, a window every 3.3 m, plaster and dust, a few rooms with the light on"""
    m = bpy.data.materials.new('facade'); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; p = N['Principled BSDF']; g = new(N, 'ShaderNodeNewGeometry'); up = new(N, 'ShaderNodeVectorMath', operation='CROSS_PRODUCT'); L.new(g.outputs['True Normal'], up.inputs[0]); up.inputs[1].default_value = (0, 0, 1)
    dot = new(N, 'ShaderNodeVectorMath', operation='DOT_PRODUCT'); L.new(g.outputs['Position'], dot.inputs[0]); L.new(up.outputs[0], dot.inputs[1]); sp = new(N, 'ShaderNodeSeparateXYZ'); L.new(g.outputs['Position'], sp.inputs[0]); nz = new(N, 'ShaderNodeSeparateXYZ'); L.new(g.outputs['True Normal'], nz.inputs[0])
    u, v = math_(N, L, 'DIVIDE', dot.outputs['Value'], 3.3), math_(N, L, 'DIVIDE', sp.outputs[2], 3.1); fu, fv = math_(N, L, 'FRACT', u), math_(N, L, 'FRACT', v)
    band = lambda x, a, b: math_(N, L, 'MULTIPLY', math_(N, L, 'GREATER_THAN', x, a), math_(N, L, 'LESS_THAN', x, b))
    roof = math_(N, L, 'GREATER_THAN', nz.outputs[2], .6); wall = math_(N, L, 'SUBTRACT', 1.0, roof); win = math_(N, L, 'MULTIPLY', math_(N, L, 'MULTIPLY', band(fu, .28, .70), band(fv, .32, .74)), wall); slab = math_(N, L, 'MULTIPLY', band(fv, .0, .07), wall)
    cell = new(N, 'ShaderNodeCombineXYZ'); L.new(math_(N, L, 'FLOOR', u), cell.inputs[0]); L.new(math_(N, L, 'FLOOR', v), cell.inputs[1]); L.new(math_(N, L, 'FLOOR', math_(N, L, 'DIVIDE', math_(N, L, 'ADD', sp.outputs[0], sp.outputs[1]), 7.0)), cell.inputs[2]); wn = new(N, 'ShaderNodeTexWhiteNoise', noise_dimensions='3D'); L.new(cell.outputs[0], wn.inputs[0])
    big = new(N, 'ShaderNodeTexVoronoi', feature='F1'); big.inputs['Scale'].default_value = .042; fl = new(N, 'ShaderNodeVectorMath', operation='MULTIPLY'); L.new(g.outputs['Position'], fl.inputs[0]); fl.inputs[1].default_value = (1, 1, 0); L.new(fl.outputs[0], big.inputs['Vector']); cs = new(N, 'ShaderNodeSeparateColor'); L.new(big.outputs['Color'], cs.inputs[0])
    n = new(N, 'ShaderNodeTexNoise'); n.inputs['Scale'].default_value = .35; n.inputs['Detail'].default_value = 8; L.new(g.outputs['Position'], n.inputs[0]); base = mixc(N, L, cs.outputs[0], (.60, .54, .45), (.40, .37, .33)); base = mixc(N, L, math_(N, L, 'GREATER_THAN', cs.outputs[1], .8), base, (.44, .29, .20)); base = mixc(N, L, math_(N, L, 'MULTIPLY', n.outputs[0], .55), base, (.20, .18, .16))
    tar = mixc(N, L, n.outputs[0], (.46, .44, .41), (.17, .16, .15)); base = mixc(N, L, slab, base, (.62, .59, .54)); base = mixc(N, L, roof, base, tar); pane = mixc(N, L, math_(N, L, 'GREATER_THAN', wn.outputs[0], .62), (.028, .034, .045), (.34, .31, .27)); base = mixc(N, L, win, base, pane); L.new(base, p.inputs['Base Color']); L.new(math_(N, L, 'SUBTRACT', .9, math_(N, L, 'MULTIPLY', win, .72)), p.inputs['Roughness'])
    on = math_(N, L, 'MULTIPLY', win, math_(N, L, 'LESS_THAN', wn.outputs[0], lit)); L.new(math_(N, L, 'MULTIPLY', on, glow), p.inputs['Emission Strength']); L.new(mixc(N, L, wn.outputs[1], (1, .56, .22), (1, .78, .52)), p.inputs['Emission Color']); return m
def haze(m, color, k):
    """the air between: every surface gives way to the light of the sky with distance"""
    N, L = m.node_tree.nodes, m.node_tree.links; o = next((x for x in N if x.type == 'OUTPUT_MATERIAL'), None)
    if not o or not o.inputs[0].links: return
    s = o.inputs[0].links[0].from_socket; c = new(N, 'ShaderNodeCameraData'); lp = new(N, 'ShaderNodeLightPath'); f = math_(N, L, 'SUBTRACT', 1.0, math_(N, L, 'POWER', 2.718, math_(N, L, 'MULTIPLY', c.outputs['View Distance'], -k))); f = math_(N, L, 'MULTIPLY', f, lp.outputs['Is Camera Ray']); e = new(N, 'ShaderNodeEmission'); e.inputs[0].default_value = (*color, 1); x = new(N, 'ShaderNodeMixShader'); L.new(f, x.inputs[0]); L.new(s, x.inputs[1]); L.new(e.outputs[0], x.inputs[2]); L.new(x.outputs[0], o.inputs[0])
def islands(o):
    """a junction is two roads laid over each other: each piece gets a height of its own, or they shade one another black"""
    me = o.data; P = list(range(len(me.vertices)))
    def f(i):
        while P[i] != i: P[i] = P[P[i]]; i = P[i]
        return i
    at = {}
    for v in me.vertices:
        k = (round(v.co.x, 2), round(v.co.y, 2), round(v.co.z, 2))
        if k in at and len(me.vertices) < 200: pass
        at.setdefault(k, v.index)
    for q in me.polygons:
        a = f(q.vertices[0])
        for i in q.vertices[1:]: P[f(i)] = a
    ids = {}
    for v in me.vertices: v.co.z += (ids.setdefault(f(v.index), len(ids)) * 7 % 23) * .0022
CX, CY = -2.0, 1658.5
def bowl(V, P, era, R, night):
    """the stands inside the walls the game draws from the street: measured to its own walls, row over row; returns where people stand"""
    from mathutils.bvhtree import BVHTree
    s = bpy.context.scene; T = BVHTree.FromPolygons(V, P); N_ = 96; out = []
    for i in range(N_):
        a = 2 * math.pi * i / N_; d = Vector((math.cos(a), math.sin(a), 0)); ds = [h[3] for z in (9.5, 11, 12.5, 14) for h in [T.ray_cast(Vector((CX, CY, z)), d)] if h[0] and h[3] > 26]; out.append(min(ds) if ds else None)
    good = sorted(x for x in out if x); mid = good[len(good) // 2] if good else 38; out = [x or mid for x in out]; out = [min(out[(i + j) % N_] for j in (-1, 0, 1)) - .5 for i in range(N_)]; out = [sum(out[(i + j) % N_] for j in range(-2, 3)) / 5 for i in range(N_)]
    print('walls', [round(x) for x in out[::6]], flush=True)
    rows, foot, top = (24, 1.0, 14.6) if era == 'old' else (30, 1.3, 19.5); hx, hy = (20.5, 28) if era == 'old' else (21.5, 28.5); vs, fs, mi, pts = [], [], [], []
    def inner(a): c, q = abs(math.cos(a)), abs(math.sin(a)); return 1 / ((c / hx) ** 4 + (q / hy) ** 4) ** .25
    mats = [flat('step', (.30, .285, .26) if era == 'old' else (.42, .41, .40), .9, noise=.2), flat('seat', (.33, .30, .27) if era == 'old' else (.42, .018, .022), .55)]
    ring = []
    for r in range(rows):
        k0, k1 = r / rows, (r + 1) / rows; gap = 1.6 if era != 'old' and r >= rows * .55 else 0; z = foot + (top - foot - 1.6 * (era != 'old')) * k0 ** 1.12 + gap
        for w in (k0, k1): ring.append([(CX + math.cos(2 * math.pi * i / N_) * (lambda a, o: a + (o - a) * w)(min(inner(2 * math.pi * i / N_), out[i] - 7), out[i]), CY + math.sin(2 * math.pi * i / N_) * (lambda a, o: a + (o - a) * w)(min(inner(2 * math.pi * i / N_), out[i] - 7), out[i]), z) for i in range(N_)])
        a_, b_ = ring[-2], ring[-1]
        for i in range(N_):
            p0, p1 = Vector(a_[i]).lerp(Vector(b_[i]), .55), Vector(a_[(i + 1) % N_]).lerp(Vector(b_[(i + 1) % N_]), .55); m = max(1, round((p1 - p0).length / .82))
            for j in range(m):
                if R.random() < .955 and (i % 12 or j): pts.append(p0.lerp(p1, (j + R.random() * .3) / m))
    for r in ring: vs += r
    b0 = len(vs); vs += [(x, y, 0) for x, y, _ in ring[0]]
    for r in range(len(ring) - 1):
        for i in range(N_): fs.append((r * N_ + i, r * N_ + (i + 1) % N_, (r + 1) * N_ + (i + 1) % N_, (r + 1) * N_ + i)); mi.append(0 if r % 2 == 0 else 1)
    for i in range(N_): fs.append((b0 + i, b0 + (i + 1) % N_, (i + 1) % N_, i)); mi.append(1)
    me = bpy.data.meshes.new('bowl'); me.from_pydata(vs, [], fs); [me.materials.append(m) for m in mats]
    for q, i in zip(me.polygons, mi): q.material_index = i
    s.collection.objects.link(bpy.data.objects.new('bowl', me))
    # the grass: mown in stripes, its lines
    g = bpy.data.materials.new('mown'); g.use_nodes = True; N, L = g.node_tree.nodes, g.node_tree.links; q = N['Principled BSDF']; q.inputs['Roughness'].default_value = .9; w = new(N, 'ShaderNodeTexCoord'); sp = new(N, 'ShaderNodeSeparateXYZ'); L.new(w.outputs['Object'], sp.inputs[0]); st = math_(N, L, 'GREATER_THAN', math_(N, L, 'FRACT', math_(N, L, 'DIVIDE', sp.outputs[1], 6.0)), .5); L.new(mixc(N, L, st, (.045, .15, .03), (.07, .205, .04)), q.inputs['Base Color'])
    line = flat('line', (.8, .8, .78), .8); px, py = hx - 4.2, hy - 4.6; v, f, m_ = [], [], []
    def rect(x0, x1, y0, y1, z, m): n = len(v); v.extend([(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)]); f.append((n, n + 1, n + 2, n + 3)); m_.append(m)
    rect(-hx - .5, hx + .5, -hy - .5, hy + .5, .22, 0); t = .11
    for x0, x1, y0, y1 in ((-px, px, -py, py), (-px * .56, px * .56, -py, -py + 6.4), (-px * .56, px * .56, py - 6.4, py), (-px * .26, px * .26, -py, -py + 2.4), (-px * .26, px * .26, py - 2.4, py)):
        rect(x0 - t, x1 + t, y0 - t, y0 + t, .24, 1); rect(x0 - t, x1 + t, y1 - t, y1 + t, .24, 1); rect(x0 - t, x0 + t, y0, y1, .245, 1); rect(x1 - t, x1 + t, y0, y1, .245, 1)
    rect(-px, px, -t, t, .245, 1)
    for i in range(40):
        a, b = 2 * math.pi * i / 40, 2 * math.pi * (i + 1) / 40; n = len(v); v.extend([(math.cos(a) * 5, math.sin(a) * 5, .245), (math.cos(b) * 5, math.sin(b) * 5, .245), (math.cos(b) * 5.22, math.sin(b) * 5.22, .245), (math.cos(a) * 5.22, math.sin(a) * 5.22, .245)]); f.append((n, n + 1, n + 2, n + 3)); m_.append(1)
    me = bpy.data.meshes.new('pitch'); me.from_pydata(v, [], f); me.materials.append(g); me.materials.append(line)
    for a, b in zip(me.polygons, m_): a.material_index = b
    o = bpy.data.objects.new('pitch', me); o.location = (CX, CY, 0); s.collection.objects.link(o)
    if night > .2:
        for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1)): area((CX + x * 34, 58, -(CY + y * 36)), (CX - x * 4, 0, -(CY - y * 6)), 6, 21000 * night, (.92, .96, 1))
    return pts

def dress(Q, M, night, R, F_):
    """what a town has and a map does not: the trees along its streets, the tanks and heaters on its roofs, the cars, the lamps"""
    from mathutils.bvhtree import BVHTree
    s = bpy.context.scene; bpy.context.view_layer.update()
    def tree(word):
        V, P = [], []
        for o in Q.objs:
            if any(w in o['path'] for w in word) and len(o.data.polygons):
                mw = o.matrix_world; b = len(V); V.extend(mw @ v.co for v in o.data.vertices); P.extend([b + i for i in f.vertices] for f in o.data.polygons)
        return BVHTree.FromPolygons(V, P) if P else None
    roofs, walk, road, ground = tree(('district-buildings', 'wide-city')), tree(('pavement', 'district-park')), tree(('district-road',)), tree(('stadium-exterior', 'district-pitch'))
    def lump(name, parts):
        me = bpy.data.meshes.new(name); V, F, mi, mats = [], [], [], []
        for kind, (x, y, z), (a, b, c), m in parts:
            if m not in mats: mats.append(m)
            n = len(V)
            if kind == 'box': V += [(x + i * a, y + j * b, z + k * c) for i in (-.5, .5) for j in (-.5, .5) for k in (-.5, .5)]; q = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
            else:
                U, W = 9, 6; q = []
                for i in range(W + 1):
                    for j in range(U): th, ph = math.pi * i / W, 2 * math.pi * j / U; w = 1 + .22 * math.sin(j * 2.4 + i * 1.7) * math.sin(th); V.append((x + a * w * math.sin(th) * math.cos(ph), y + b * w * math.sin(th) * math.sin(ph), z + c * w * math.cos(th)))
                q = [(i * U + j, (i + 1) * U + j, (i + 1) * U + (j + 1) % U, i * U + (j + 1) % U) for i in range(W) for j in range(U)]
            F += [tuple(n + i for i in f) for f in q]; mi += [mats.index(m)] * len(q)
        me.from_pydata(V, [], F)
        for m in mats: me.materials.append(m)
        for f, i in zip(me.polygons, mi): f.material_index = i
        return me
    white, steel, red, glass = flat('tank', (.62, .6, .56), .5), flat('panel', (.03, .045, .08), .18), flat('carred', (.28, .03, .03), .3), flat('glass', (.02, .024, .03), .1)
    def crown(i):
        # a street ficus: a trunk that forks, and a few hundred leaves gathered in clumps
        me = lump('tree%d' % i, [('box', (0, 0, 1.4), (.32, .32, 2.8), M['bark'])]); V, F, C = [tuple(v.co) for v in me.vertices], [tuple(f.vertices) for f in me.polygons], [0] * len(me.polygons)
        for _ in range(11):
            cx, cy, cz, q = R.uniform(-1.7, 1.7), R.uniform(-1.7, 1.7), 3.6 + R.random() * 2.4, R.uniform(.9, 1.55)
            for _ in range(105):
                th, ph = math.acos(R.uniform(-.75, 1)), R.random() * 6.283; w = q * (.72 + .34 * R.random()); c = Vector((cx + w * math.sin(th) * math.cos(ph), cy + w * math.sin(th) * math.sin(ph), cz + .72 * w * math.cos(th))); u = Vector((R.gauss(0, 1), R.gauss(0, 1), R.gauss(0, .6))).normalized(); v = u.cross(Vector((R.gauss(0, 1), R.gauss(0, 1), R.gauss(0, 1)))).normalized(); k = R.uniform(.16, .30); n = len(V); V += [tuple(c + u * k), tuple(c + v * k * .7), tuple(c - u * k), tuple(c - v * k * .7)]; F.append((n, n + 1, n + 2, n + 3)); C.append(1)
        o = bpy.data.meshes.new('ficus%d' % i); o.from_pydata(V, [], F); o.materials.append(M['bark']); o.materials.append(M['leaf'])
        for f, c in zip(o.polygons, C): f.material_index = c
        return o
    trees = [crown(i) for i in range(5)]
    heat = lump('heater', [('box', (0, 0, .75), (1.9, 1.0, .1), steel), ('box', (0, .75, 1.15), (1.6, .55, .55), white), ('box', (0, .75, .45), (1.4, .3, .9), white)]); room = lump('stairhead', [('box', (0, 0, 1.3), (3.2, 4, 2.6), M['dull'])])
    cars = [lump('car%d' % i, [('box', (0, 0, .55), (1.75, 4.2, .75), m), ('box', (0, .1, 1.15), (1.5, 2.2, .55), glass), ('box', (0, .1, 1.45), (1.4, 1.9, .06), m)]) for i, m in enumerate((white, flat('cargrey', (.12, .125, .13), .3), red, flat('carblue', (.05, .07, .13), .3)))]
    def put(me, x, y, z, turn=0.0, k=1.0): o = bpy.data.objects.new(me.name, me); o.location = (x, y, z); o.rotation_euler = (0, 0, turn); o.scale = (k, k, k); s.collection.objects.link(o)
    down = Vector((0, 0, -1)); n = [0, 0, 0, 0]; taken = set(); block = [lump('block%d' % i, [('box', (0, 0, h / 2), (R.uniform(13, 18), R.uniform(12, 19), h), F_), ('box', (2, 1, h + 1.1), (3, 3.6, 2.2), M['dull'])]) for i, h in enumerate((6.4, 9.5, 9.5, 12.6, 12.6, 15.7))]
    for i in range(52000):
        far = R.random() ** .6 * 1150; an = R.random() * 6.283; x, y = math.cos(an) * far, -Z + math.sin(an) * far * 1.25; h = Vector((x, y, 160))
        if ground and ground.ray_cast(h, down)[0]: continue
        r = roofs.ray_cast(h, down) if roofs else (None,)
        if r[0]:
            if abs(r[1].z) > .9 and i % 2 == 0 and r[0].z > 4: put(heat if i % 5 else room, x, y, r[0].z, .35 + round(R.random() * 4) * 1.571 * (i % 5 == 0)); n[0] += 1
            continue
        if road and road.ray_cast(h, down)[0]:
            if i % 4 == 0: put(cars[i // 4 % 4], x, y, .08, round(R.random() * 4) * 1.571 + .1); n[1] += 1
            continue
        near = bool(walk and walk.ray_cast(h, down)[0]); gap = roofs.find_nearest(Vector((x, y, 5)), 17)[0] is None if roofs else True
        if gap and not near and far > 170 and i % 2 and not (road and road.find_nearest(Vector((x, y, 0)), 13)[0]) and not (ground and ground.find_nearest(Vector((x, y, 3)), 60)[0]):
            q = (int((x + 5000) // 25), int((y + 5000) // 25))
            if q in taken: continue
            taken.add(q); o = bpy.data.objects.new('house', block[i % 6]); o.location = (q[0] * 25 - 4988, q[1] * 25 - 4988, 0); o.rotation_euler = (0, 0, .1); s.collection.objects.link(o); n[3] += 1; continue
        if (near or i % 7 == 0) and math.hypot(x - CX, y - CY) > 56: put(trees[i % 5], x, y, 0, R.random() * 6, R.uniform(.7, 1.35)); n[2] += 1
    print('heaters, cars, trees', n, flush=True)
    if night > .2:
        lamp = bpy.data.materials.new('lampglow'); lamp.use_nodes = True; p = lamp.node_tree.nodes['Principled BSDF']; p.inputs['Emission Color'].default_value = (1, .6, .26, 1); p.inputs['Emission Strength'].default_value = 60 * night; g = lump('lamp', [('ball', (0, 0, 0), (.26, .26, .2), lamp)])
        for o in Q.objs:
            if 'district-lamp' in o['path'] and o.dimensions.z > 2: put(g, *(o.matrix_world @ Vector((0, 0, 0))).xy, 6.4)

def town(folder, crowd, era, night=0.0):
    """night 0: the sun is on the sea; 1: it has gone and the lamps have the ground"""
    s = bpy.context.scene; F = facade(.05 + .24 * night, 1.6 + 1.4 * night); R = random.Random(5)
    skip = lambda m: m['mat']['type'] == 'ShaderMaterial' or any(w in m['path'] for w in ('horizon', 'relief', 'sea-light', 'prop:', '/home/', '/stand-', '/base.', 'tunnel', 'district-seat', 'shop-', 'cloud', 'sky')) or m['path'].strip('/') == '' or (m['mat']['type'] == 'MeshBasicMaterial' and (m['mat']['clear'] or m['path'].endswith('/district//')))
    flat_ = {'asphalt': flat('asphalt', (.062, .062, .066), .82, noise=.3), 'stone': flat('stone', (.27, .25, .225), .9, noise=.3), 'earth': flat('earth', (.15, .14, .12), .95, noise=.35), 'leaf': flat('leaf', (.05, .085, .028), .7), 'bark': flat('bark', (.09, .065, .045), .9), 'grass': flat('grass', (.035, .10, .022), .9, noise=.25), 'dull': flat('dull', (.3, .285, .26), .85)}
    def tweak(m, p, a, g): p.inputs['Emission Strength'].default_value = min(1, a['glow'] or 0) if a['emap'] else 0
    Q = Scene(folder, skip=skip, tweak=tweak); ground = []
    for o in Q.objs:
        q, k = o['path'], None
        if 'stadium-exterior' in q: ground.append(o)
        if 'district-buildings' in q or 'wide-city' in q or 'homeHouse' in q or 'shed-roofs' in q: k = F
        elif 'district-road' in q: k = flat_['asphalt']
        elif 'pavement' in q: k = flat_['stone']
        elif 'leaf' in q: k = flat_['leaf']
        elif 'city-tree' in q or 'trunk' in q: k = flat_['bark']
        elif 'district-pitch' in q or 'district-park' in q: k = flat_['grass']
        elif q.endswith('/district//') and o.dimensions.x > 400: k = flat_['earth']
        elif 'wide-ground' in q: k = flat_['earth']
        elif any(max(0, *(m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value[:3])) > 1 for m in o.data.materials if m and not m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].is_linked): k = flat_['dull']
        lift = next((h for w, h in (('lanes', .10), ('district-road', .06), ('pavement', .03), ('forecourt', .05), ('pitch', .05), ('park', .02), ('wide-ground', -.4)) if w in q), 0)
        if lift and o.dimensions.z < 1: o.location.z += lift
        if lift and o.dimensions.z < 1 and len(o.data.vertices) < 60000: islands(o)
        if k:
            o.data.materials.clear(); o.data.materials.append(k)
    n = s.world.node_tree; bg = n.nodes['Background']; sky = n.nodes.new('ShaderNodeTexSky'); el = 4.2 - 5.6 * night; sky.sun_elevation = math.radians(el); sky.sun_rotation = math.radians(-112); sky.sun_disc = False; n.links.new(sky.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = .24 + .2 * night
    L = bpy.data.lights.new('sun', 'SUN'); L.energy = 7.5 * (1 - night); L.angle = math.radians(1.2); L.color = (1, .60, .32); o = bpy.data.objects.new('sun', L); s.collection.objects.link(o); a = math.radians(-112); d = Vector((math.sin(a) * math.cos(math.radians(8.5)), math.cos(a) * math.cos(math.radians(8.5)), math.sin(math.radians(8.5)))); o.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler()
    sea = flat('sea', (.012, .03, .045), .16); me = bpy.data.meshes.new('sea'); me.from_pydata([(-60000, -60000, -1.2), (60000, -60000, -1.2), (60000, 60000, -1.2), (-60000, 60000, -1.2)], [], [(0, 1, 2, 3)]); me.materials.append(sea); s.collection.objects.link(bpy.data.objects.new('sea', me))
    dress(Q, flat_, night, R, F)
    # the ground's own steps, found from above, and somebody on each
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); C = crowd() if crowd else None; pts = []
    from mathutils.bvhtree import BVHTree
    V, P = [], []
    for o in ground:
        mw = o.matrix_world; b0 = len(V); V.extend(mw @ v.co for v in o.data.vertices); print('g', q_(o), round(max((mw @ v.co).z for v in o.data.vertices), 1), round(min((mw @ v.co).z for v in o.data.vertices), 1), len(o.data.polygons)) if DEBUG else None; P.extend([b0 + i for i in f.vertices] for f in o.data.polygons)
    if V: xs = [v.x for v in V]; ys = [v.y for v in V]; print('ground', min(xs), max(xs), min(ys), max(ys), max(v.z for v in V), len(P), flush=True)
    if V:
        cx, cy = CX, CY; pts = bowl(V, P, era, R, night)
    if DEBUG:
        bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
        import collections; seen = collections.Counter()
        for i in range(-24, 25, 3):
            for j in range(-28, 29, 3):
                h = s.ray_cast(dg, Vector((CX + i, CY + j, 150)), Vector((0, 0, -1)))
                if h[0]: seen[(q_(h[4]) if 'path' in h[4] else h[4].name.split('.')[0], round(h[1].z))] += 1
        print('at', seen.most_common(30), flush=True)
    if C and V:
        for q in pts: C.put(q.x, q.z, -q.y, math.atan2(cx - q.x, -(cy - q.y)) + R.uniform(-.3, .3))
        print('people', len(pts), flush=True)
    mixed = lambda a, b, w: tuple(p + (q - p) * w for p, q in zip(a, b)); hz = mixed((.62, .36, .25), (.44, .27, .27), night / .45) if night < .45 else mixed((.44, .27, .27), (.09, .10, .17), (night - .45) / .4)
    for m in bpy.data.materials:
        if m.use_nodes and m.name not in ('smoke',): haze(m, hz, .00042 - .0004 * night if night < .5 else .00036)
    return Q

def ease(u): u = max(0, min(1, u)); return u * u * u * (u * (6 * u - 15) + 10)
def fly(f, n, path, sense=1.0):
    """a camera that rises: through its marks on one smooth curve, eased in and out (sense 0: as a straight steady drift)"""
    u = f / max(1, n - 1); u = u + (ease(u) - u) * sense; k = u * (len(path) - 1); i = min(int(k), len(path) - 2); w = k - i; g = lambda j: Vector(path[max(0, min(len(path) - 1, j))]); a, b, c, d = g(i - 1), g(i), g(i + 1), g(i + 2)
    q = .5 * (2 * b + (c - a) * w + (2 * a - 5 * b + 4 * c - d) * w * w + (3 * b - a - 3 * c + d) * w ** 3); v = q[6] * (1 + 0 * w); return camera(q[:3], q[3:6], 18 / math.tan(math.radians(v / 2)))
z = -CY
# metres of the game: where from, where to, how wide
FLY = {'airold': (90, 'strold', 'crowd90', 0.0, 1.0, [(-150, 26, z + 100, 0, 12, z, 48), (-120, 60, z + 104, -2, 5, z + 1, 48), (-72, 104, z + 82, 0, 0, z - 2, 46)]),
       'airnew': (90, 'strnew', 'crowd20', .7, 1.0, [(-158, 30, z + 104, 0, 12, z, 48), (-126, 72, z + 100, -2, 5, z + 1, 48), (-62, 122, z + 76, 0, 0, z - 2, 46)]),
       'airtlv': (60, 'strnew', '0', .45, .0, [(-60, 190, 330, -30, 20, -700, 50), (-52, 176, 250, -24, 14, -800, 50)]),
       'airend': (135, 'strnew', 'crowd20', .85, .0, [(-54, 134, z + 66, 2, 0, z + 10, 50), (-20, 146, z + 84, 2, 0, z + 12, 50), (22, 150, z + 84, 0, 0, z + 12, 50)])}
