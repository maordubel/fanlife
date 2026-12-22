"""
LIFE · the street the city kit is judged on, drawn by Blender's light with the game's own pieces, atlases and layout.

  npx tsx scripts/life/blender/city/street.ts /tmp/street.json
  blender -b --factory-startup -P street.py -- <street.json> <atlases> <tiles> <out> [view,...] [width] [samples]

The materials here are the game's shader (look/cityKit.ts) said in Blender's nodes: same maps, same mixing, no extra paint.
"""
import bpy, sys, os, math, json, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import geo
from mathutils import Matrix, Vector

A = sys.argv[sys.argv.index('--') + 1:]
DATA, AT, TI, OUT = json.load(open(A[0])), A[1], A[2], A[3]; VIEWS = A[4].split(',') if len(A) > 4 else ['yard', 'row', 'along']; WID = int(A[5]) if len(A) > 5 else 1264; SPP = int(A[6]) if len(A) > 6 else 96
ROT = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))   # the game's y up to Blender's z up

# (where in the list, camera x y z, looks at x y z, vertical field, aspect, sun azimuth and height in degrees)
VIEW = {
    'yard': ('yard', (-1.7, 1.5, 1.7), (2.3, 2.35, -9.0), 42, 1264 / 848, (-38, 33)),
    'row': ('row', (-1.2, 1.7, 11.6), (-1.2, 2.75, 0), 41, 16 / 9, (-42, 38)),
    'along': ('row', (-15, 1.65, 4.0), (6.0, 3.2, -.4), 50, 16 / 9, (-42, 38)),
    'phone': ('yard', (-1.0, 1.55, 1.6), (.6, 2.6, -9.0), 62, 390 / 844, (-38, 33)),
}


def lin(h): return tuple((lambda v: v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4)(int(h[i:i + 2], 16) / 255) for i in (1, 3, 5)) + (1,)


class Net:
    def __init__(s, name):
        s.m = bpy.data.materials.new(name); s.m.use_nodes = True; s.N = s.m.node_tree.nodes; s.N.clear(); s.L = s.m.node_tree.links.new
    def put(s, n, i, v):
        if isinstance(v, (int, float, tuple)): n.inputs[i].default_value = v
        else: s.L(v, n.inputs[i])
    def op(s, o, a, b=0.0, c=None):
        n = s.N.new('ShaderNodeMath'); n.operation = o; s.put(n, 0, a); s.put(n, 1, b); c is not None and s.put(n, 2, c); return n.outputs[0]
    def mix(s, f, a, b, mode='MIX'):
        n = s.N.new('ShaderNodeMix'); n.data_type = 'RGBA'; n.blend_type = mode; s.put(n, 0, f); s.put(n, 6, a); s.put(n, 7, b); return n.outputs[2]
    def attr(s, name, kind='GEOMETRY', out='Fac'):
        n = s.N.new('ShaderNodeAttribute'); n.attribute_name = name; n.attribute_type = kind; return n.outputs[out]
    def smooth(s, a, b, v):
        n = s.N.new('ShaderNodeMapRange'); n.interpolation_type = 'SMOOTHSTEP'; s.put(n, 0, v); s.put(n, 1, a); s.put(n, 2, b); return n.outputs[0]
    def tex(s, path, vec, data=False, ext='REPEAT'):
        n = s.N.new('ShaderNodeTexImage'); n.image = bpy.data.images.load(path, check_existing=True); n.image.colorspace_settings.name = 'Non-Color' if data else 'sRGB'; n.image.alpha_mode = 'CHANNEL_PACKED'; n.extension = ext; s.L(vec, n.inputs[0]); return n
    def sep(s, c): n = s.N.new('ShaderNodeSeparateColor'); s.L(c, n.inputs[0]); return n.outputs
    def vec(s, x, y, z=0.0): n = s.N.new('ShaderNodeCombineXYZ'); s.put(n, 0, x); s.put(n, 1, y); s.put(n, 2, z); return n.outputs[0]
    def mul(s, v, k, off=(0, 0, 0)):
        n = s.N.new('ShaderNodeMapping'); n.inputs['Scale'].default_value = (k, k, k); n.inputs['Location'].default_value = off; s.L(v, n.inputs[0]); return n.outputs[0]
    def relief(s, nr, k=1.0):
        q = s.sep(nr); n = s.N.new('ShaderNodeNormalMap'); n.uv_map = 'uv'; n.inputs['Strength'].default_value = k; c = s.N.new('ShaderNodeCombineColor'); s.L(q[0], c.inputs[0]); s.L(q[1], c.inputs[1]); c.inputs[2].default_value = 1.0; s.L(c.outputs[0], n.inputs['Color']); return n.outputs[0]


def kit_mat():
    s = Net('kit'); uv = s.N.new('ShaderNodeUVMap'); uv.uv_map = 'uv'; uv = uv.outputs[0]; kind, paint = s.attr('kind'), s.attr('paint')
    wear, u, v, lit = (s.attr(k, 'OBJECT') for k in ('wear', 'ou', 'ov', 'lit')); wall, pcol = s.attr('wall', 'OBJECT', 'Color'), s.attr('pcol', 'OBJECT', 'Color')
    add = s.N.new('ShaderNodeVectorMath'); s.L(uv, add.inputs[0]); s.L(s.vec(u, v), add.inputs[1]); w = add.outputs[0]
    a, an = s.tex(f'{TI}/wall-a-col.png', s.mul(w, 1 / 4)).outputs[0], s.tex(f'{TI}/wall-a-nr.png', s.mul(w, 1 / 4), True).outputs[0]
    b, bn = s.tex(f'{TI}/wall-b-col.png', s.mul(w, 1 / 4)).outputs[0], s.tex(f'{TI}/wall-b-nr.png', s.mul(w, 1 / 4), True).outputs[0]
    macro = s.sep(s.tex(f'{TI}/wall-b-nr.png', s.mul(w, 1 / 23, (.37, .61, 0)), True).outputs[0])[2]
    h = s.op('ADD', s.op('MULTIPLY', s.sep(bn)[2], .45), s.op('MULTIPLY', macro, .9))    # how readily the plaster goes here
    th = s.op('SUBTRACT', 1.13, s.op('MULTIPLY', wear, .46)); low = s.op('MULTIPLY', s.smooth(1.1, 0.0, s.up()), .12); th = s.op('SUBTRACT', th, low)
    m = s.smooth(s.op('SUBTRACT', th, .012), s.op('ADD', th, .012), h); edge = s.smooth(s.op('SUBTRACT', th, .05), th, h)
    ca = s.mix(1.0, s.mix(1.0, a, wall, 'MULTIPLY'), (1.42, 1.42, 1.42, 1), 'MULTIPLY'); ca = s.mix(s.op('MULTIPLY', edge, .28), ca, (.30, .25, .19, 1)); cb = s.mix(1.0, b, s.mix(.45, (1, 1, 1, 1), wall), 'MULTIPLY')
    st = s.smooth(.52, .78, s.sep(s.tex(f'{TI}/wall-b-nr.png', s.stretch(w), True).outputs[0])[2]); ca = s.mix(s.op('MULTIPLY', st, .20), ca, (.24, .21, .17, 1)); cw = s.mix(m, ca, cb); foot = s.op('MULTIPLY', s.smooth(.9, .0, s.up()), .42); cw = s.mix(foot, cw, (.17, .145, .12, 1)); nw = s.relief(an, .8); nb = s.relief(bn, 1.25); nm = s.N.new('ShaderNodeMix'); nm.data_type = 'VECTOR'; s.L(m, nm.inputs[0]); s.L(nw, nm.inputs[4]); s.L(nb, nm.inputs[5]); rw = s.mix(m, s.sep(an)[2], (.92, .92, .92, 1))
    # the trims
    t, tn, tp = s.tex(f'{AT}/trim-col.png', uv).outputs[0], s.tex(f'{AT}/trim-nr.png', uv, True).outputs[0], s.tex(f'{AT}/trim-paint.png', uv, True).outputs[0]
    ct = s.mix(s.op('MULTIPLY', s.sep(tp)[0], paint), t, s.mix(1.0, t, s.mix(1.0, pcol, (1.55, 1.55, 1.55, 1), 'MULTIPLY'), 'MULTIPLY')); nt = s.relief(tn, 1.0)
    iw = s.smooth(.4, .6, kind); c = s.mix(iw, cw, ct); nn = s.N.new('ShaderNodeMix'); nn.data_type = 'VECTOR'; s.L(iw, nn.inputs[0]); s.L(nm.outputs[1], nn.inputs[4]); s.L(nt, nn.inputs[5])
    glass = s.op('MULTIPLY', s.smooth(1.4, 1.6, kind), s.smooth(.45, .25, s.sep(tn)[2]))
    bs = s.N.new('ShaderNodeBsdfPrincipled'); s.L(c, bs.inputs['Base Color']); s.L(nn.outputs[1], bs.inputs['Normal']); s.L(s.mix(iw, rw, s.sep(tn)[2]), bs.inputs['Roughness'])
    s.L(t, bs.inputs['Emission Color']); s.L(s.op('MULTIPLY', s.smooth(1.4, 1.6, kind), s.op('ADD', .42, s.op('MULTIPLY', s.op('GREATER_THAN', lit, 1.5), 1.1))), bs.inputs['Emission Strength'])
    o = s.N.new('ShaderNodeOutputMaterial'); s.L(bs.outputs[0], o.inputs[0]); return s.m


def stretch(s, w):
    n = s.N.new('ShaderNodeMapping'); n.inputs['Scale'].default_value = (1 / 3.1, 1 / 47, 1); s.L(w, n.inputs[0]); return n.outputs[0]
Net.stretch = stretch


def up(s):
    g = s.N.new('ShaderNodeNewGeometry'); q = s.N.new('ShaderNodeSeparateXYZ'); s.L(g.outputs['Position'], q.inputs[0]); return q.outputs[2]
Net.up = up


def leaf_mat():
    s = Net('leaf'); uv = s.N.new('ShaderNodeUVMap'); uv.uv_map = 'uv'; uv = uv.outputs[0]; c = s.tex(f'{AT}/leaf-col.png', uv); n = s.tex(f'{AT}/leaf-nr.png', uv, True).outputs[0]
    sh = s.attr('paint'); col = s.mix(1.0, c.outputs[0], s.mix(sh, (.3, .34, .3, 1), (1, 1, 1, 1)), 'MULTIPLY'); d = s.N.new('ShaderNodeBsdfPrincipled'); s.L(col, d.inputs['Base Color']); s.L(s.sep(n)[2], d.inputs['Roughness']); s.L(s.relief(n, .7), d.inputs['Normal']); d.inputs['Specular IOR Level'].default_value = .3
    t = s.N.new('ShaderNodeBsdfTranslucent'); s.L(s.mix(1.0, col, (1.3, 1.5, .6, 1), 'MULTIPLY'), t.inputs[0]); m = s.N.new('ShaderNodeMixShader'); m.inputs[0].default_value = .28; s.L(d.outputs[0], m.inputs[1]); s.L(t.outputs[0], m.inputs[2])
    h = s.N.new('ShaderNodeBsdfTransparent'); x = s.N.new('ShaderNodeMixShader'); s.L(s.op('GREATER_THAN', c.outputs[1], .45), x.inputs[0]); s.L(h.outputs[0], x.inputs[1]); s.L(m.outputs[0], x.inputs[2])
    o = s.N.new('ShaderNodeOutputMaterial'); s.L(x.outputs[0], o.inputs[0]); return s.m


def ground_mat(name, metres, tint=1.0, bump=1.0):
    s = Net(name); uv = s.N.new('ShaderNodeUVMap'); uv.uv_map = 'uv'; uv = uv.outputs[0]; c = s.tex(f'{TI}/{name}-col.png', s.mul(uv, 1 / metres)).outputs[0]; n = s.tex(f'{TI}/{name}-nr.png', s.mul(uv, 1 / metres), True).outputs[0]
    big = s.sep(s.tex(f'{TI}/wall-b-nr.png', s.mul(uv, 1 / 17), True).outputs[0])[2]; c = s.mix(1.0, c, s.mix(s.smooth(.25, .75, big), (.74 * tint, .72 * tint, .69 * tint, 1), (1.22 * tint, 1.2 * tint, 1.16 * tint, 1)), 'MULTIPLY')
    b = s.N.new('ShaderNodeBsdfPrincipled'); s.L(c, b.inputs['Base Color']); s.L(s.sep(n)[2], b.inputs['Roughness']); s.L(s.relief(n, bump), b.inputs['Normal']); o = s.N.new('ShaderNodeOutputMaterial'); s.L(b.outputs[0], o.inputs[0]); return s.m


def chip(m):
    """the kerb's old red paint, half of it gone"""
    s = Net.__new__(Net); s.m = m; s.N = m.node_tree.nodes; s.L = m.node_tree.links.new; b = next(n for n in s.N if n.type == 'BSDF_PRINCIPLED'); c = b.inputs['Base Color'].links[0].from_socket
    uv = s.N.new('ShaderNodeUVMap'); uv.uv_map = 'uv'; h = s.sep(s.tex(f'{TI}/wall-b-nr.png', s.mul(uv.outputs[0], 1 / 1.7), True).outputs[0])[2]; s.L(s.mix(s.op('MULTIPLY', s.smooth(.54, .47, h), .7), c, (.24, .04, .034, 1)), b.inputs['Base Color'])


MESH = {}
def mesh(name, lod=0):
    if (name, lod) in MESH: return MESH[name, lod]
    p = geo.make(name, lod); v, f, mi = [], [], []
    for k, m in enumerate(('kit', 'leaf')): o = len(v); v += p.v[m]; f += [tuple(i + o for i in t) for t in p.f[m]]; mi += [k] * len(p.f[m])
    me = bpy.data.meshes.new(name); me.from_pydata([q[0] for q in v], [], f); uv = me.uv_layers.new(name='uv')
    for l in me.loops: uv.data[l.index].uv = v[l.vertex_index][2]
    for n, i in (('kind', 3), ('paint', 4)): a = me.attributes.new(n, 'FLOAT', 'POINT'); a.data.foreach_set('value', [float(q[i]) for q in v])
    me.materials.append(KIT); me.materials.append(LEAFM); me.polygons.foreach_set('material_index', mi); me.polygons.foreach_set('use_smooth', [True] * len(f)); me.normals_split_custom_set_from_vertices([q[1] for q in v]); me.update(); MESH[name, lod] = me; return me


def quad(p, m, uvs=None, name='q'):
    me = bpy.data.meshes.new(name); me.from_pydata([(x, -z, y) for x, y, z in p], [], [tuple(range(len(p)))]); u = me.uv_layers.new(name='uv')
    for i, q in enumerate(p): u.data[i].uv = uvs[i] if uvs else (q[0], -q[2])
    me.materials.append(m); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); return o


def kerb(x0, x1, z, m, seed=1, red=None):
    """the kerb's stones: a metre each, their top edge worn, none quite in line"""
    r = random.Random(seed); x = x0; import bmesh
    while x < x1:
        L = r.uniform(.8, 1.05); me = bpy.data.meshes.new('k'); bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=(L - .012, .17, .3), verts=bm.verts)
        bmesh.ops.bevel(bm, geom=[e for e in bm.edges], offset=.018, segments=2, affect='EDGES'); bm.to_mesh(me); bm.free(); u = me.uv_layers.new(name='uv')
        for l in me.loops: c = me.vertices[l.vertex_index].co; u.data[l.index].uv = (c.x + x * 1.3, c.y + c.z + x)
        n_ = int((x - x0) / 1.9); me.materials.append(red if red and n_ % 2 else m); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); o = bpy.data.objects.new('k', me); bpy.context.collection.objects.link(o); o.location = (x + L / 2, -(z + r.uniform(-.008, .008)), .1 - .15 + r.uniform(-.006, .008)); o.rotation_euler = (r.uniform(-.02, .02), r.uniform(-.006, .006), r.uniform(-.008, .008)); x += L


def scene(which):
    bpy.ops.wm.read_factory_settings(use_empty=True); MESH.clear(); global KIT, LEAFM
    KIT, LEAFM = kit_mat(), leaf_mat(); PAVE, ROAD, CONC = ground_mat('pave', 4, 1.12 if which == 'yard' else 1.3), ground_mat('road', 8, 1.25), ground_mat('wall-a', 1.6, .52, .8)
    PAINT = ground_mat('wall-a', 1.6, .55, .8); chip(PAINT)
    for q in DATA['puts'][which]:
        o = bpy.data.objects.new(q['m'], mesh(q['m'])); bpy.context.collection.objects.link(o)
        o.matrix_world = ROT @ Matrix.Translation((q['x'], q['y'], q['z'])) @ Matrix.Rotation(q['ry'], 4, 'Y') @ Matrix.Diagonal((q['sx'] * (-1 if q.get('flip') else 1), q['sy'], q['sx'] if q['m'][0] in 'dty' and q['m'][1] != '_' or q['m'].startswith('tree') else 1, 1))
        for k, v in (('wear', q['wear']), ('ou', q['u']), ('ov', q['v']), ('lit', q['lit'])): o[k] = float(v)
        o['wall'] = lin(q['wall'])[:3]; o['pcol'] = lin(q['paint'])[:3]
    for x0, z0, x1, z1, h in DATA['solids'][which]:
        h -= .03; e = .25; quad([(x0, h, z1), (x1, h, z1), (x1, h, z0), (x0, h, z0)], CONC); quad([(x1 - e, 0, z0 + e), (x0 + e, 0, z0 + e), (x0 + e, h, z0 + e), (x1 - e, h, z0 + e)], CONC)
        for x, s in ((x0 + e, 1), (x1 - e, -1)): quad([(x, 0, z0 + e), (x, 0, z1 - 2.8), (x, h, z1 - 2.8), (x, h, z0 + e)][::s], CONC)
    if which == 'yard': quad([(-40, .1, -1.2), (40, .1, -1.2), (40, .1, -70), (-40, .1, -70)], PAVE); quad([(-40, 0, 14), (40, 0, 14), (40, 0, -1.2), (-40, 0, -1.2)], ROAD); kerb(-12, 14, -1.12, CONC)
    else: quad([(-60, .1, 4.4), (90, .1, 4.4), (90, .1, -60), (-60, .1, -60)], PAVE); quad([(-60, 0, 13), (90, 0, 13), (90, 0, 4.4), (-60, 0, 4.4)], ROAD); quad([(-60, .1, 60), (90, .1, 60), (90, .1, 13), (-60, .1, 13)], PAVE); kerb(-34, 60, 12.92, CONC, 5, PAINT); kerb(-34, 60, 4.48, CONC, red=PAINT)


def light(az, el):
    sc = bpy.context.scene; w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; N, L = w.node_tree.nodes, w.node_tree.links.new; N.clear()
    # a clear afternoon: blue above, pale warm at the horizon
    g = N.new('ShaderNodeTexCoord'); s = N.new('ShaderNodeSeparateXYZ'); L(g.outputs['Generated'], s.inputs[0]); r = N.new('ShaderNodeValToRGB'); L(s.outputs[2], r.inputs[0]); e = r.color_ramp.elements
    e[0].position = .0; e[0].color = (.72, .68, .60, 1); e[1].position = .75; e[1].color = (.10, .22, .50, 1); q = e.new(.16); q.color = (.42, .56, .74, 1)
    b = N.new('ShaderNodeBackground'); L(r.outputs[0], b.inputs[0]); b.inputs[1].default_value = .95; o = N.new('ShaderNodeOutputWorld'); L(b.outputs[0], o.inputs[0])
    l = bpy.data.lights.new('sun', 'SUN'); l.energy = 5.6; l.angle = .012; l.color = (1.0, .84, .62); u = bpy.data.objects.new('sun', l); sc.collection.objects.link(u); a, k = math.radians(az), math.radians(el)
    d = Vector((math.sin(a) * math.cos(k), -math.cos(a) * math.cos(k), math.sin(k))); u.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()   # az 0: from behind the camera; minus: from the left


def shoot(name, cam, to, fov, asp, haze=190):
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = SPP; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 5; sc.cycles.transparent_max_bounces = 12; sc.cycles.use_adaptive_sampling = True
    c = bpy.data.cameras.new('c'); c.sensor_fit = 'VERTICAL'; c.angle_y = math.radians(fov); o = bpy.data.objects.new('c', c); sc.collection.objects.link(o); P = lambda p: Vector((p[0], -p[2], p[1])); o.location = P(cam); o.rotation_euler = (P(to) - P(cam)).to_track_quat('-Z', 'Y').to_euler(); sc.camera = o
    sc.render.resolution_x = WID; sc.render.resolution_y = round(WID / asp)
    if asp < 1: sc.render.resolution_y = WID; sc.render.resolution_x = round(WID * asp)
    sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = .35
    vl = sc.view_layers[0]; vl.use_pass_mist = True; sc.world.mist_settings.start = 18; sc.world.mist_settings.depth = haze; sc.world.mist_settings.falloff = 'LINEAR'
    sc.use_nodes = True; nt = sc.node_tree; nt.nodes.clear(); r = nt.nodes.new('CompositorNodeRLayers'); m = nt.nodes.new('CompositorNodeMixRGB'); k = nt.nodes.new('CompositorNodeMath'); k.operation = 'MULTIPLY'; k.inputs[1].default_value = .4; q = nt.nodes.new('CompositorNodeComposite')
    lt = nt.nodes.new('CompositorNodeMath'); lt.operation = 'LESS_THAN'; lt.inputs[1].default_value = .999; k2 = nt.nodes.new('CompositorNodeMath'); k2.operation = 'MULTIPLY'
    nt.links.new(r.outputs['Mist'], k.inputs[0]); nt.links.new(r.outputs['Mist'], lt.inputs[0]); nt.links.new(k.outputs[0], k2.inputs[0]); nt.links.new(lt.outputs[0], k2.inputs[1]); nt.links.new(k2.outputs[0], m.inputs[0]); nt.links.new(r.outputs[0], m.inputs[1]); m.inputs[2].default_value = (.60, .62, .62, 1); nt.links.new(m.outputs[0], q.inputs[0])
    sc.render.filepath = f'{OUT}/{name}.png'; bpy.ops.render.render(write_still=True); print('shot', name, flush=True)


for v in VIEWS:
    which, cam, to, fov, asp, sun = VIEW[v]; scene(which); light(*sun); print(v, sum(len(o.data.polygons) for o in bpy.data.objects if o.type == 'MESH'), 'triangles', flush=True); shoot(v, cam, to, fov, asp)
