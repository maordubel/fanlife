"""LIFE · the film kit: Leoforos (Panathinaikos), the measured ground of the game lit like a film. Inside it stands alone in its own
frame (metres, x along the pitch); from the air it stands in its streets, by the matrix the game laid it with."""
import json, math, os, random
from kit import *
import air
HERE = os.path.dirname(os.path.abspath(__file__)); LEO = os.path.join(HERE, '../../../lib/life/hood/leoforos')
R = random.Random(13)
def grass(place):
    """mown across, with its lines, laid by `place` (own frame to the game's)"""
    g = bpy.data.materials.new('mown'); g.use_nodes = True; N, L = g.node_tree.nodes, g.node_tree.links; q = N['Principled BSDF']; q.inputs['Roughness'].default_value = .85; at = N.new('ShaderNodeAttribute'); at.attribute_name = 'at'; sp = N.new('ShaderNodeSeparateXYZ'); L.new(at.outputs['Vector'], sp.inputs[0])
    st = air.math_(N, L, 'GREATER_THAN', air.math_(N, L, 'FRACT', air.math_(N, L, 'DIVIDE', sp.outputs[0], 11.0)), .5); n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 1.6; n.inputs['Detail'].default_value = 9; L.new(at.outputs['Vector'], n.inputs[0])
    c = air.mixc(N, L, st, (.034, .125, .022), (.058, .185, .032)); c = air.mixc(N, L, air.math_(N, L, 'MULTIPLY', n.outputs[0], .45), c, (.02, .06, .014)); L.new(c, q.inputs['Base Color'])
    line, V, F, mi = flat('line', (.85, .85, .82), .8), [], [], []
    def quad(x0, x1, z0, z1, y, m): n = len(V); V.extend([(x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1)]); F.append((n, n + 1, n + 2, n + 3)); mi.append(m)
    def frame(x0, x1, z0, z1): t = .06; quad(x0, x1, z0 - t, z0 + t, .05, 1); quad(x0, x1, z1 - t, z1 + t, .05, 1); quad(x0 - t, x0 + t, z0, z1, .052, 1); quad(x1 - t, x1 + t, z0, z1, .052, 1)
    quad(-57, 57, -37.5, 37.5, .035, 0); frame(-52.5, 52.5, -34, 34); quad(-.06, .06, -34, 34, .052, 1)
    for s in (-1, 1): frame(*sorted((s * 52.5, s * 36)), -20.15, 20.15); frame(*sorted((s * 52.5, s * 47)), -9.16, 9.16)
    for k in range(64):
        a, c = 2 * math.pi * k / 64, 2 * math.pi * (k + 1) / 64; n = len(V); V.extend([(math.cos(a) * 9.09, .05, math.sin(a) * 9.09), (math.cos(c) * 9.09, .05, math.sin(c) * 9.09), (math.cos(c) * 9.21, .05, math.sin(c) * 9.21), (math.cos(a) * 9.21, .05, math.sin(a) * 9.21)]); F.append((n, n + 1, n + 2, n + 3)); mi.append(1)
    me = bpy.data.meshes.new('grass'); me.from_pydata([tuple(b(*place(*v))) for v in V], [], F); me.materials.append(g); me.materials.append(line); me.polygons.foreach_set('material_index', mi)
    a = me.attributes.new('at', 'FLOAT_VECTOR', 'POINT'); a.data.foreach_set('vector', [w for x, y, z in V for w in (x, z, 0)]); bpy.context.scene.collection.objects.link(bpy.data.objects.new('grass', me))
    white = flat('post', (.9, .9, .88), .4); net = flat('net', (.7, .7, .7), .9); net.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = .22
    def bar(p, q, w, m):
        p, q = b(*place(*p)), b(*place(*q)); d = q - p; me = bpy.data.meshes.new('bar'); e = [(x * w, y * w, z * d.length) for z in (0, 1) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]; me.from_pydata(e, [], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]); me.materials.append(m); o = bpy.data.objects.new('bar', me); o.location = p; o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); bpy.context.scene.collection.objects.link(o)
    for s in (-1, 1):
        x = s * 52.5; bar((x, 0, -3.66), (x, 2.44, -3.66), .06, white); bar((x, 0, 3.66), (x, 2.44, 3.66), .06, white); bar((x, 2.44, -3.72), (x, 2.44, 3.72), .06, white)
        for k in range(25): z = -3.66 + 7.32 * k / 24; bar((x, 2.44, z), (x + s * 2, 0, z), .008, net)
        for k in range(9): bar((x + s * 2 * k / 8, 2.44 * (1 - k / 8), -3.66), (x + s * 2 * k / 8, 2.44 * (1 - k / 8), 3.66), .008, net)
def places(full=.93):
    """where somebody stands: every row the plan has, but the ways up; Gate 13's curve is fuller than full"""
    out = []
    for s in json.load(open(os.path.join(LEO, 'rows.json')))['stretches']:
        a, c = s['a'], s['b']; n = s['n']; w = math.hypot(a[0] - c[0], a[1] - c[1]); gate = s['stand'] in ('west', 'sw', 'nw')
        for r in range(n):
            y = s['y'] + s['rise'] * r; k = max(1, int(w / (.5 if gate else .56)))
            for j in range(k):
                u = (j + .5 + R.uniform(-.2, .2)) / k; p = [a[i] + (c[i] - a[i]) * u for i in range(5)]; x, z = p[0] + p[2] * p[4] * (r + .5), p[1] + p[3] * p[4] * (r + .5)
                if s['mouth'] and s['mouth'][-2] <= r <= s['mouth'][-1] and s['mouth'][0] - .8 < u * w < s['mouth'][1] + .8: continue
                if R.random() < (.985 if gate else full): out.append((x, y, z, math.atan2(-p[2], -p[3]), gate))
    return out
def model(D, name, night=True, skip=('own-',)): # (his own end is drawn twice in the game: the curve's own stand is the one here)
    def tweak(m, p, a, group):
        p.inputs['Roughness'].default_value = max(.45, p.inputs['Roughness'].default_value); p.inputs['Specular IOR Level'].default_value = .3
        if 'lamp' in (a['name'] or ''): p.inputs['Emission Color'].default_value = (.93, .97, 1, 1); p.inputs['Emission Strength'].default_value = 40 if night else .4
        else: p.inputs['Emission Strength'].default_value = 0
    return Scene(D(name), tweak=tweak, skip=lambda m: any(m['path'].startswith(s) for s in skip))
MASTS = ((-66, -50), (66, -50), (66, 50), (-66, 50))
def flood(place, k=1.0):
    for x, z in MASTS: area(place(x, 33, z), place(-x * .1, 0, -z * .1), 7, 26000 * k, (.9, .95, 1), 150)
def inside(o, D, Crowd, Flares, Smoke, Flag, live):
    """over the grass, low, to the curve of Gate 13, and up into it"""
    old = o.shot == 'pold'; same = lambda x, y, z: (x, y, z); live.append(model(D, 'leoold' if old else 'leo')); grass(same); flood(same, .55 if old else 1.0); world((.012, .017, .035), 1)
    C = Crowd('pcrowd80' if old else 'pcrowd'); live.append(C); P = places(.9)
    for x, y, z, t, g in P:
        if math.hypot(x + 70, z) > 2.2 or not g: C.put(x, y, z, t + R.uniform(-.2, .2))
    print('people', len(P), flush=True)
    F, K = Flares(), Smoke(); live.extend([F, K]); gate = [p for p in P if p[4] and abs(p[2]) < 24]
    for q in R.sample(gate, 5 if old else 11): F.put(q[0] + .3, q[1] + 2.15, q[2], 420)
    for q in R.sample(gate, 16): live.append(Flag(q[0], q[1] + 2.6, q[2], R.uniform(2.4, 3.6), R.uniform(1.6, 2.2), bands=((.012, .19, .07), (.84, .84, .8)), seed=R.random() * 6, kind=R.choice('vh')))
def round_athens(Q, night):
    """what stands round the ground in life, at its true bearing and distance (home frame: south is -x, west is -z): Lycabettus, the Acropolis, Hymettus, Penteli, Parnitha, Aigaleo"""
    from mathutils import noise
    s = bpy.context.scene
    for q in Q.objs: # the game pulls the rock nearer; here it goes back to where it is
        if 'skyline-acropolis' in q['path']: q.matrix_world = Matrix.Scale(1 / .43, 4) @ q.matrix_world
        elif 'skyline' in q['path'] or 'wide-ground' in q['path'] and False: q.hide_render = True
    hill = flat('pine', (.028, .042, .02), .95, noise=.5); far = flat('range', (.075, .07, .075), 1)
    def grid(nu, nv, at, h, m):
        V = [b(*at(u / nu, v / nv)[:1], h(u / nu, v / nv), at(u / nu, v / nv)[1]) for v in range(nv + 1) for u in range(nu + 1)]; me = bpy.data.meshes.new('hill'); me.from_pydata([tuple(x) for x in V], [], [(j * (nu + 1) + i, j * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i + 1, (j + 1) * (nu + 1) + i) for j in range(nv) for i in range(nu)]); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.materials.append(m); s.collection.objects.link(bpy.data.objects.new('hill', me))
    # Lycabettus: a steep cone of pine and rock, the chapel on its point
    cx, cz, H = -574, -1562, 178
    def cone(u, v):
        x, z = (u - .5) * 2, (v - .5) * 2; r = math.hypot(x, z * .8); k = max(0, 1 - r * 1.02); n = noise.fractal(Vector((x * 3.1, z * 3.1, 2)), 1, 2, 6); return -14 + (H + 14) * min(1, k ** 1.5 * (1 + .22 * n * min(1, r * 5)) + .1 * k)
    grid(150, 150, lambda u, v: (cx + (u - .5) * 900, cz + (v - .5) * 900), cone, hill)
    top = cone(.5, .5); w = flat('chapel', (.85, .83, .78), .8, glow=.9 * night); box(cx - 5, cx + 5, top - 4, top + 7, cz - 8, cz + 8, w); box(cx + 6, cx + 9, top - 4, top + 13, cz - 2, cz + 2, w)
    # the ranges, from bearing to bearing (degrees from north, east about), how far, how high
    for a0, a1, dist, peak, seed in ((92, 172, 6200, 860, 1), (28, 72, 12500, 950, 4), (318, 372, 17500, 1250, 7), (262, 306, 10500, 420, 11)):
        def at(u, v, a0=a0, a1=a1, dist=dist): a = math.radians(a0 + (a1 - a0) * u); d = dist * (1 + (v - .5) * .5); return (math.cos(a) * d, math.sin(a) * d)
        def rise(u, v, peak=peak, seed=seed): e = math.sin(math.pi * u) ** .6 * math.sin(math.pi * v) ** .8; return -20 + peak * e * (.66 + .34 * noise.fractal(Vector((u * 7 + seed, v * 3, seed)), 1, 2, 7))
        grid(170, 40, at, rise, far)
    hz = tuple(p + (q - p) * min(1, night / .85) for p, q in zip((.62, .36, .25), (.09, .10, .17)))
    for m in (hill, far, w): air.haze(m, hz if m is not far else tuple(c * 1.15 for c in hz), .00022)
    if night > .2: # the rock is lit at night
        x, z = -1700, -3122
        for dx, dz in ((190, 120), (190, -120), (-60, 220)): area((x + dx, 60, z + dz), (x, 105, z), 40, 2600000 * night, (1, .66, .33), 120)
def aerial(o, D, Crowd, live, town_, night):
    """the ground in its streets"""
    meta = json.load(open(os.path.join(D(town_), 'geo.json'))); M = np.array(next(m for m in meta['meshes'] if m['path'].endswith('shell.trim/'))['matrix']).reshape(4, 4).T
    place = lambda x, y, z: tuple(float(v) for v in (M @ np.array((x, y, z, 1)))[:3]); turn = math.atan2(M[0, 2], M[2, 2])
    c = place(0, 0, 0); air.Z = c[2]; air.CX, air.CY = c[0], -c[2]; air.bowl = lambda *a: []; Q = air.town(D(town_), None, 'new', night); round_athens(Q, night)
    for q in Q.objs:
        if 'leoforos-outside/deck' in q['path'] or 'leoforos-outside/roof' in q['path'] or 'leoforos-outside/masts' in q['path']: q.hide_render = True
    L = model(D, 'leoold' if town_ == 'paoold' else 'leo', night > .2, skip=('far', 'own-')); W = UP @ Matrix(M.tolist()) @ UP.inverted()
    for q in L.objs: q.matrix_world = W @ q.matrix_world
    grass(place); C = Crowd('pcrowd80' if town_ == 'paoold' else 'pcrowd'); live.append(C); P = places(.93)
    for x, y, z, t, g in P: C.put(*place(x, y, z), t + turn + R.uniform(-.2, .2))
    print('people', len(P), flush=True)
    if night > .2: flood(place, night)
    return place
PRODUCTS = os.path.join(HERE, '../../../public/life/products')
def product(which):
    """the game's own pack and bottle, a hand's width from the lens: a wet marble table, the lamps of the night behind"""
    k = 10.0; s = bpy.context.scene; world((.004, .008, .012), 1); green = which != 'sunny'
    bpy.ops.import_scene.gltf(filepath=os.path.join(PRODUCTS, {'mavro': 'mavro-pack', 'sunny': 'sunny-bottle'}[which] + '.glb')); it = bpy.context.selected_objects[0]; it.scale = (k,) * 3; it.rotation_mode = 'XYZ'
    for m in it.data.materials:
        q = m.node_tree.nodes['Principled BSDF']; q.inputs['Roughness'].default_value = .3 if green else .12
        for l in list(q.inputs['Roughness'].links) + list(q.inputs['Metallic'].links): m.node_tree.links.remove(l)
        q.inputs['Metallic'].default_value = 0; q.inputs['Coat Weight'].default_value = .6; q.inputs['Coat Roughness'].default_value = .06
        for t in m.node_tree.nodes:
            if t.type == 'TEX_IMAGE': t.interpolation = 'Cubic'
    m = bpy.data.materials.new('marble'); m.use_nodes = True; N, L = m.node_tree.nodes, m.node_tree.links; q = N['Principled BSDF']; c = N.new('ShaderNodeTexCoord'); n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 1.4; n.inputs['Detail'].default_value = 10; n.inputs['Distortion'].default_value = 2.4; L.new(c.outputs['Object'], n.inputs[0])
    r = N.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .46; r.color_ramp.elements[0].color = (.012, .02, .016, 1); r.color_ramp.elements[1].position = .52; r.color_ramp.elements[1].color = (.05, .075, .062, 1); L.new(n.outputs[0], r.inputs[0]); L.new(r.outputs[0], q.inputs['Base Color']); w = N.new('ShaderNodeTexNoise'); w.inputs['Scale'].default_value = 5; L.new(c.outputs['Object'], w.inputs[0]); wr = N.new('ShaderNodeMapRange'); wr.inputs[1].default_value = .42; wr.inputs[2].default_value = .6; wr.inputs[3].default_value = .05; wr.inputs[4].default_value = .32; L.new(w.outputs[0], wr.inputs[0]); L.new(wr.outputs[0], q.inputs['Roughness'])
    box(-9, 9, -.2, 0, -9, 5, m)
    for i in range(70): # the street behind, out of focus
        col = R.choice([(.1, 1, .4), (.1, 1, .4), (1, .55, .2), (.9, .95, 1)]) if green else R.choice([(1, .5, .15), (1, .72, .3), (.1, 1, .4)]); x, y, z = R.uniform(-14, 14), R.uniform(.4, 9), R.uniform(-22, -12); d = .1; box(x - d, x + d, y - d, y + d, z - d, z + d, flat('bokeh%d' % i, col, glow=R.uniform(8, 34)))
    key = (1, .86, .7); area((2.6, 3.2, 2.6), (0, .6, 0), 1.6, 150, key); area((-2.8, 2.0, -2.2), (0, .6, 0), 1.2, 260, (.12, 1, .42) if green else (1, .6, .2)); area((2.4, 1.4, -2.6), (0, .8, 0), .8, 170, (.8, .9, 1)); area((0, 4.5, .5), (0, 0, 0), 2, 60, (1, 1, 1))
    for f in it.data.polygons: f.use_smooth = not green
    def cam(i, n):
        u = i / 47; e = 1 - (1 - u) ** 3
        if green: it.rotation_euler = (0, 0, math.radians(-46 + 62 * e)); return camera((.55 - .5 * u, .62 + .1 * u, 2.5 - .75 * e), (0, .42, 0), 62, 1.6 / 3, 2.3 - .75 * e)
        it.rotation_euler = (0, 0, math.radians(70 - 84 * e)); return camera((-.7 + .7 * u, .5 + .6 * e, 3.6 - .35 * e), (0, .7 + .42 * e, 0), 50, 1.8 / 3, 3.4 - .35 * e)
    return cam
# own frame: from, looking at, how wide
ROADS = {'pin': (150, [(38, 1.1, 5, -40, 6.5, 0, 58), (8, 1.5, 3, -60, 8, 0, 54), (-26, 3.4, 0, -72, 9, -2, 50), (-46, 6.6, -2, -76, 9.5, -4, 50)], .35), 'pold': (90, [(-20, 2.0, 8, -72, 6.5, -4, 46), (-34, 3.0, 5, -74, 7.5, -6, 46)], .5),
         'pover': (120, [(-84, 17, -30, 0, 2, 0, 62), (-70, 15, -6, 10, 1, 4, 62), (-62, 12.5, 14, 20, 0, 0, 62)], .4),
         'pdive': (180, [(150, 62, -250, 20, 10, -60, 52), (96, 44, -150, 6, 8, -20, 54), (52, 33, -72, -20, 3, 4, 58), (18, 13, -20, -60, 7, 4, 62), (-14, 4.5, -2, -76, 9, 0, 60)], .3),
         'pring': (150, [(-170, 40, 96, 0, 6, 0, 46), (-186, 46, 10, 0, 6, 0, 46), (-160, 52, -84, 0, 6, 0, 46)], .3), 'pring80': (120, [(-150, 34, -96, 0, 6, 0, 46), (-104, 38, -146, 0, 6, 0, 46)], .3),
         'pend': (150, [(-60, 26, 0, 10, 0, 0, 62), (-74, 60, 0, 0, 0, 0, 58), (-96, 120, 0, 0, 0, 0, 54)], .6)}
def shoot(o, D, Crowd, Flares, Smoke, Flag, live):
    if o.shot in ('pmavro', 'psunny'): return product(o.shot[1:])
    n, path, sense = ROADS[o.shot]; place = lambda x, y, z: (x, y, z)
    if o.shot in ('pin', 'pold', 'pover'): inside(o, D, Crowd, Flares, Smoke, Flag, live)
    else: place = aerial(o, D, Crowd, live, 'paoold' if o.shot == 'pring80' else 'paonew', {'pring80': 0.0, 'pring': .3}.get(o.shot, .8))
    pts = [(*place(*q[:3]), *place(*q[3:6]), q[6]) for q in path]
    return lambda i, _: air.fly(i, n, pts, sense)
