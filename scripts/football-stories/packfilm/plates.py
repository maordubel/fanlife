"""THE PAPER THEATRE — FAN LIFE's own picture maker (owner, 22.12.2026: "generate pictures", "aggressive graphic upgrade").
A paper-cut diorama kit for Blender (bpy, headless Cycles): every surface is cut card with a thickness, soft fibres,
an ink outline (Freestyle) and stage light. Plates are generic places and silhouettes — never a crest, a kit design or a
real person's likeness; the club lives in the colours (PLATES_COLOURS, from the job's palette: rule 95).

    PLATES_COLOURS='{"stand":"#e8641e","stand2":"#c8541a","hero":"#1e4fa0","rival":"#f6f1e4","mate":"#14254a"}' \
    python3 plates.py <shot> <out.png> [W H samples]          # needs `pip install bpy` (Python 3.13)
"""
import bpy, bmesh, math, sys, random
from mathutils import Vector

random.seed(7)
C = bpy.context


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = C.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 4
    sc.cycles.diffuse_bounces = 2
    sc.cycles.glossy_bounces = 1
    sc.cycles.transparent_max_bounces = 4
    sc.render.use_freestyle = True
    sc.render.line_thickness_mode = 'ABSOLUTE'; sc.render.line_thickness = 1.4
    fs = sc.view_layers[0].freestyle_settings
    lset = fs.linesets.new('ink') if not len(fs.linesets) else fs.linesets[0]
    if lset.linestyle is None:
        lset.linestyle = bpy.data.linestyles.new('ink')
    lset.linestyle.color = (0.07, 0.06, 0.05); lset.linestyle.thickness = 1.6
    lset.select_silhouette = True; lset.select_border = True; lset.select_crease = False
    sc.view_settings.view_transform = 'AgX'
    sc.view_settings.look = 'AgX - Medium High Contrast'
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (0.02, 0.03, 0.08, 1)
    w.node_tree.nodes['Background'].inputs[1].default_value = 0.4
    return sc


MATS = {}


def paper(name, rgb, rough=0.92, emit=0.0):
    key = (name, rgb, emit)
    if key in MATS:
        return MATS[key]
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*rgb, 1)
    b.inputs['Roughness'].default_value = rough
    if emit:
        b.inputs['Emission Color'].default_value = (*rgb, 1)
        b.inputs['Emission Strength'].default_value = emit
    # paper fibre: fine noise into a bump
    n = nt.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 180; n.inputs['Detail'].default_value = 8
    bp = nt.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = 0.08
    nt.links.new(n.outputs['Fac'], bp.inputs['Height']); nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])
    MATS[key] = m
    return m


def hexc(h):
    h = h.lstrip('#')
    return tuple((int(h[i:i + 2], 16) / 255) ** 2.2 for i in (0, 2, 4))


import json as _json, os as _os
_COL = {'stand': '#e8641e', 'stand2': '#c8541a', 'hero': '#1e4fa0', 'rival': '#f6f1e4', 'mate': '#14254a'}
_COL.update(_json.loads(_os.environ.get('PLATES_COLOURS') or '{}'))
CREAM, INK, NAVY, ORANGE, GREEN, GREEN2, WHITE, BLUE, BLACKB, GREY = (hexc(x) for x in (
    '#efe4cc', '#17150f', '#14254a', _COL['stand'], '#2f7a3a', '#3a8a45', '#f6f1e4', _COL['hero'], '#101820', '#8a8478'))
STAND2, RIVAL, MATE = hexc(_COL['stand2']), hexc(_COL['rival']), hexc(_COL['mate'])


def card(verts2d, depth=0.03, loc=(0, 0, 0), rot=(0, 0, 0), mat=None, bevel=0.006, name='card'):
    """Extrude a 2D outline (x, y) into a card of the given thickness, standing in its local XZ plane."""
    me = bpy.data.meshes.new(name); bm = bmesh.new()
    vs = [bm.verts.new((x, 0, y)) for x, y in verts2d]
    f = bm.faces.new(vs)
    r = bmesh.ops.extrude_face_region(bm, geom=[f])
    for v in [e for e in r['geom'] if isinstance(e, bmesh.types.BMVert)]:
        v.co.y += depth
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); C.collection.objects.link(ob)
    ob.location = loc; ob.rotation_euler = rot
    if mat: ob.data.materials.append(mat)
    if bevel:
        m = ob.modifiers.new('b', 'BEVEL'); m.width = bevel; m.segments = 2
    return ob


def box(size, loc, mat, rot=(0, 0, 0), bevel=0.004, name='box'):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    ob = C.object; ob.name = name; ob.scale = size
    bpy.ops.object.transform_apply(scale=True)
    ob.data.materials.append(mat)
    if bevel:
        m = ob.modifiers.new('b', 'BEVEL'); m.width = bevel; m.segments = 2
    return ob


def circle_pts(r, n=28, cx=0, cy=0, a0=0, a1=2 * math.pi):
    return [(cx + r * math.cos(a0 + (a1 - a0) * i / n), cy + r * math.sin(a0 + (a1 - a0) * i / n)) for i in range(n)]


# ------------------------------------------------------------------ parts

def pitch(L=24, W=15):
    box((L + 6, W + 8, 0.04), (0, 0, -0.02), paper('grass', GREEN), name='pitch')
    for i in range(8):   # mown stripes, each a separate cut strip
        box((L / 8 - 0.02, W, 0.012), (-L / 2 + L / 16 + i * L / 8, 0, 0.006), paper('g2', GREEN2 if i % 2 else GREEN), name='stripe')
    lw = 0.08; mw = paper('line', WHITE)
    for y in (W / 2, -W / 2):
        box((L, lw, 0.016), (0, y, 0.014), mw)
    for x in (L / 2, -L / 2, 0):
        box((lw, W, 0.016), (x, 0, 0.014), mw)
    for sx in (1, -1):   # boxes
        box((lw, 8, 0.016), (sx * (L / 2 - 3.3), 0, 0.014), mw)
        for y in (4, -4):
            box((3.3, lw, 0.016), (sx * (L / 2 - 1.65), y, 0.014), mw)
        bpy.ops.mesh.primitive_cylinder_add(radius=0.12, depth=0.02, location=(sx * (L / 2 - 2.2), 0, 0.016))
        C.object.data.materials.append(mw)
    ring = bpy.data.meshes.new('cc'); bm = bmesh.new()
    bmesh.ops.create_circle(bm, cap_ends=False, radius=1.8, segments=48); bm.to_mesh(ring); bm.free()
    ob = bpy.data.objects.new('cc', ring); C.collection.objects.link(ob); ob.location = (0, 0, 0.016)
    m = ob.modifiers.new('w', 'WIREFRAME'); m.thickness = lw; ob.data.materials.append(mw)


def stand(side, L=24, W=15, tiers=9, color=ORANGE, accent=CREAM, gap=2.2, step=0.55, rise=0.42, seats=True):
    """One side of the bowl: stacked paper tiers with rows of empty seat tabs."""
    rot = {'N': 0, 'S': math.pi, 'E': -math.pi / 2, 'W': math.pi / 2}[side]
    length = L + 4 if side in 'NS' else W + 4
    off = W / 2 + gap if side in 'NS' else L / 2 + gap
    col = bpy.data.collections.new('stand' + side); C.scene.collection.children.link(col)
    for t in range(tiers):
        d = off + t * step
        z = t * rise
        v = Vector((0, d + step / 2, z / 2))
        m = paper('tier%d' % (t % 2), color if t % 2 == 0 else tuple(c * 0.78 for c in color))
        ob = box((length + t * 0.6, step, z + rise), (0, 0, 0), m, name='tier')
        ob.location = v.copy(); ob.location.z = (z + rise) / 2
        _rot(ob, rot)
        col.objects.link(ob); C.collection.objects.unlink(ob)
        if seats:
            tl = length + t * 0.6
            n = int(tl / 0.34)
            s = box((0.22, 0.04, 0.2), (-tl / 2 + 0.17, d + 0.12, z + rise + 0.1), paper('seat%d' % (t % 3), accent if t % 3 else WHITE), bevel=0.0, name='seat')
            a = s.modifiers.new('a', 'ARRAY'); a.count = n; a.relative_offset_displace = (0.34 / 0.22, 0, 0)
            _rot(s, rot)
            col.objects.link(s); C.collection.objects.unlink(s)
    # roof edge strip
    r = box((length + tiers * 0.6, 0.1, 0.25), (0, off + tiers * step + 0.2, tiers * rise + 1.6), paper('roof', INK), name='roof')
    _rot(r, rot)
    return col


def _rot(ob, a):
    p = ob.location.copy()
    ob.location = Vector((p.x * math.cos(a) - p.y * math.sin(a), p.x * math.sin(a) + p.y * math.cos(a), p.z))
    ob.rotation_euler.z += a


def floodlight(x, y, h=9, on=True):
    mast = card([(-0.15, 0), (0.15, 0), (0.08, h), (-0.08, h)], 0.06, (x, y, 0), (0, 0, math.atan2(-y, -x) + math.pi / 2), paper('mast', INK))
    head = box((1.8, 0.12, 1.0), (x, y, h + 0.4), paper('lamp', (1, 0.95, 0.82), emit=14 if on else 0), name='lamp')
    head.rotation_euler = (0.3, 0, math.atan2(-y, -x) + math.pi / 2)
    if on:
        bpy.ops.object.light_add(type='SPOT', location=(x, y, h + 0.3))
        l = C.object; l.data.energy = 3500; l.data.spot_size = 1.1; l.data.spot_blend = 0.6; l.data.color = (1, 0.93, 0.8)
        l.data.shadow_soft_size = 1.2
        d = Vector((0, 0, 0)) - l.location; l.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()


def goal(x, facing=1, net=True):
    wm = paper('post', WHITE, rough=0.6)
    for y in (-1.8, 1.8):
        box((0.1, 0.1, 1.2), (x, y, 0.6), wm)
    box((0.1, 3.7, 0.1), (x, 0, 1.2), wm)
    if net:
        me = bpy.data.meshes.new('net'); bm = bmesh.new()
        bmesh.ops.create_grid(bm, x_segments=18, y_segments=8, size=1)
        bm.to_mesh(me); bm.free()
        ob = bpy.data.objects.new('net', me); C.collection.objects.link(ob)
        ob.scale = (1.85, 0.6, 1); ob.rotation_euler = (math.pi / 2, 0, math.pi / 2)
        ob.location = (x + facing * 0.7, 0, 0.6)
        mo = ob.modifiers.new('w', 'WIREFRAME'); mo.thickness = 0.012
        ob.data.materials.append(paper('netm', CREAM, rough=0.8))
        return ob


def ball(loc, r=0.25):
    me = bpy.data.meshes.new('ball'); bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=0, radius=r)
    bm.edges.ensure_lookup_table(); L = bm.edges[0].calc_length()
    bmesh.ops.bevel(bm, geom=list(bm.verts), offset=L / 3, affect='VERTICES', segments=1)
    for v in bm.verts:
        v.co = v.co.normalized() * (v.co.length * 0.35 + r * 0.65)
    bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new('ball', me); C.collection.objects.link(ob); ob.location = loc
    ob.data.materials.append(paper('bw', WHITE, rough=0.7)); ob.data.materials.append(paper('bb', INK, rough=0.7))
    for p in ob.data.polygons:
        p.material_index = 1 if len(p.vertices) == 5 else 0
        p.use_smooth = False
    m = ob.modifiers.new('b', 'BEVEL'); m.width = r * 0.025
    return ob


def figure(x, y, color, pose='stand', rotz=0, scale=1.0, name='fig'):
    """A cut-paper footballer: one flat card in silhouette, standing on a small paper foot."""
    if pose == 'kick':
        pts = [(0.05, 0), (0.18, 0.02), (0.12, 0.55), (0.2, 0.95), (0.55, 0.62), (0.62, 0.7), (0.24, 1.12), (0.22, 1.42),
               (0.38, 1.25), (0.42, 1.33), (0.2, 1.6), (0.06, 1.62), (-0.2, 1.4), (-0.4, 1.12), (-0.33, 1.06), (-0.14, 1.25),
               (-0.12, 0.92), (-0.25, 0.5), (-0.33, 0.02), (-0.2, 0.0), (-0.06, 0.48)]
    elif pose == 'head':
        pts = [(0.1, 0.25), (0.22, 0.3), (0.12, 0.7), (0.18, 1.05), (0.5, 1.4), (0.42, 1.48), (0.12, 1.25), (0.14, 1.52),
               (-0.08, 1.56), (-0.12, 1.28), (-0.45, 1.5), (-0.5, 1.42), (-0.18, 1.05), (-0.14, 0.7), (-0.28, 0.32), (-0.14, 0.26), (0, 0.6)]
    elif pose == 'keeper':
        pts = [(0.12, 0), (0.25, 0), (0.2, 0.6), (0.28, 0.98), (0.8, 1.35), (0.75, 1.45), (0.22, 1.25), (0.16, 1.5),
               (-0.06, 1.54), (-0.14, 1.26), (-0.72, 1.45), (-0.78, 1.36), (-0.26, 0.98), (-0.2, 0.6), (-0.26, 0), (-0.12, 0), (0, 0.5)]
    else:
        pts = [(0.1, 0), (0.2, 0), (0.18, 0.62), (0.26, 1.0), (0.3, 1.32), (0.18, 1.38), (0.14, 1.5), (-0.08, 1.54),
               (-0.14, 1.38), (-0.3, 1.32), (-0.26, 1.0), (-0.18, 0.62), (-0.2, 0), (-0.1, 0), (0, 0.55)]
    head = circle_pts(0.13, 16, 0.02, 1.72 if pose != 'head' else 1.7)
    body = card([(a * scale, b * scale) for a, b in pts], 0.03, (x, y, 0), (0, 0, rotz), paper(name, color), name=name)
    hd = card([(a * scale, b * scale) for a, b in head], 0.03, (x, y, 0), (0, 0, rotz), paper(name, color), name=name + 'h')
    return body, hd


def skyline(y=12, n=26, lit=True):
    """Città Alta-like hill town: walls, towers, a dome — generic, cut from dark card, windows lit."""
    random.seed(3)
    hill = [(-16, 0), (16, 0), (16, 2.2)] + [(14 - i * 1.2, 2.6 + 1.4 * math.sin(i / 26 * math.pi) + random.uniform(-0.1, 0.1)) for i in range(26)] + [(-16, 2.2)]
    card(hill, 0.08, (0, y, 0), (0, 0, 0), paper('hill', NAVY))
    x = -12
    while x < 12:
        w = random.uniform(0.6, 1.4); h = random.uniform(1.0, 2.4) + 1.6 * math.sin((x + 16) / 32 * math.pi)
        top = h + 2.6
        pts = [(x, 2.4), (x + w, 2.4), (x + w, top), (x, top)]
        if random.random() < 0.25:
            pts = [(x, 2.4), (x + w, 2.4), (x + w, top), (x + w / 2, top + 0.9), (x, top)]
        card(pts, 0.06, (0, y - 0.3, 0), (0, 0, 0), paper('house', hexc('#1b2a44')))
        if lit:
            for k in range(random.randint(1, 4)):
                wx = x + random.uniform(0.1, w - 0.25); wz = random.uniform(2.7, top - 0.3)
                box((0.12, 0.02, 0.16), (wx + 0.06, y - 0.34, wz), paper('win', (1, 0.78, 0.45), emit=9), bevel=0, name='win')
        x += w + random.uniform(0.05, 0.4)
    # campanile and dome
    card([(1.0, 2.4), (1.6, 2.4), (1.6, 8.6), (1.3, 9.6), (1.0, 8.6)], 0.07, (0, y - 0.4, 0), (0, 0, 0), paper('tower', hexc('#22314d')))
    card(circle_pts(1.3, 20, -3, 6.2, 0, math.pi) + [(-1.7, 6.2), (-4.3, 6.2)], 0.07, (0, y - 0.45, 0), (0, 0, 0), paper('dome', hexc('#22314d')))
    box((2.6, 0.07, 3.8), (-3, y - 0.45, 4.3), paper('dome', hexc('#22314d')))


def backdrop(color=NAVY, y=30, moon=True):
    box((90, 0.1, 40), (0, y, 12), paper('sky', color, rough=1.0, emit=0.35), name='sky')
    if moon:
        card(circle_pts(1.4, 32), 0.05, (8, y - 0.3, 18), (0, 0, 0), paper('moon', (1, 0.95, 0.8), emit=3))
    random.seed(11)
    for i in range(70):
        box((0.06, 0.02, 0.06), (random.uniform(-40, 40), y - 0.2, random.uniform(10, 30)), paper('star', (1, 1, 1), emit=6), bevel=0, name='star')


def camera(loc, look, lens=35, dof=None):
    bpy.ops.object.camera_add(location=loc)
    cam = C.object; cam.data.lens = lens
    d = Vector(look) - Vector(loc); cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    if dof:
        cam.data.dof.use_dof = True; cam.data.dof.focus_distance = dof[0]; cam.data.dof.aperture_fstop = dof[1]
    C.scene.camera = cam
    return cam


def area(loc, look, energy, size=6, color=(1, 0.95, 0.88)):
    bpy.ops.object.light_add(type='AREA', location=loc)
    l = C.object; l.data.energy = energy; l.data.size = size; l.data.color = color
    l.rotation_euler = (Vector(look) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    return l


# ------------------------------------------------------------------ shots

def bowl(lights=True, seats=True, south=True):
    pitch()
    stand('N', color=ORANGE, accent=CREAM, seats=seats)
    if south:
        stand('S', color=ORANGE, accent=CREAM, seats=seats)
    stand('E', color=STAND2, accent=CREAM, tiers=7, seats=seats)
    stand('W', color=STAND2, accent=CREAM, tiers=7, seats=seats)
    for x, y in ((15, 11), (-15, 11), (15, -11), (-15, -11)):
        floodlight(x, y, on=lights)
    goal(12, 1); goal(-12, -1)
    backdrop(y=34)


SHOTS = {}


def shot(f):
    SHOTS[f.__name__] = f
    return f


@shot
def empty_wide():
    bowl(south=False)
    area((0, -20, 20), (0, 0, 0), 900, 14, (0.55, 0.65, 1.0))
    camera((0, -19, 8.5), (0, 4, 2.0), 26)


@shot
def empty_dark():
    bowl(lights=False, south=False)
    area((0, -20, 20), (0, 0, 0), 250, 14, (0.4, 0.5, 1.0))
    bpy.ops.object.light_add(type='SPOT', location=(-15, -11, 9.4)); l = C.object; l.data.energy = 1800; l.data.spot_size = 0.9
    l.rotation_euler = (Vector((0, 0, 0)) - l.location).to_track_quat('-Z', 'Y').to_euler()
    camera((0, -19, 8.5), (0, 4, 2.0), 26)


@shot
def seats_close():
    stand('N', color=ORANGE, accent=CREAM, tiers=12, gap=0)
    backdrop(y=40, moon=False)
    area((-8, -4, 8), (0, 4, 3), 900, 5, (1, 0.9, 0.78))
    area((8, -6, 4), (0, 4, 3), 200, 8, (0.5, 0.6, 1.0))
    camera((-11, 8.2, 2.0), (8, 10.5, 3.2), 30, dof=(9.0, 2.8))


@shot
def tunnel():
    # concentric paper arches receding towards a lit pitch
    for i in range(9):
        y = i * 1.2
        sh = 1 - i * 0.04
        outer = [(-4, 0), (4, 0), (4, 6)] + [(3.0 * sh * math.cos(a), 3.2 + 2.6 * sh * math.sin(a)) for a in [k / 16 * math.pi for k in range(17)]][::1] + [(-4, 6)]
        pts = [(-4, 0), (-2.6 * sh, 0)] + [(-2.6 * sh * math.cos(math.pi - k / 16 * math.pi) * -1, 0) for k in []]
        col = paper('arch%d' % (i % 2), hexc('#2a2622') if i % 2 else hexc('#3a342d'))
        # left jamb, right jamb, lintel arc as three cards
        card([(-4.5, 0), (-2.7 * sh, 0), (-2.7 * sh, 3.4), (-4.5, 3.4)], 0.05, (0, y, 0), (0, 0, 0), col)
        card([(2.7 * sh, 0), (4.5, 0), (4.5, 3.4), (2.7 * sh, 3.4)], 0.05, (0, y, 0), (0, 0, 0), col)
        arc = [(-4.5, 3.4)] + [(-2.7 * sh * math.cos(k / 20 * math.pi), 3.4 + 2.2 * sh * math.sin(k / 20 * math.pi)) for k in range(21)] + [(4.5, 3.4), (4.5, 7), (-4.5, 7)]
        card(arc, 0.05, (0, y, 0), (0, 0, 0), col)
    box((7, 12, 0.05), (0, 5, -0.02), paper('floor', hexc('#4a4038')))
    box((40, 20, 0.04), (0, 22, -0.03), paper('grass', GREEN))
    box((60, 0.1, 30), (0, 32, 10), paper('glow', (1, 0.95, 0.85), emit=4))
    area((0, 20, 8), (0, 0, 1.5), 2500, 10, (1, 0.93, 0.8))
    camera((0, -3.5, 1.6), (0, 20, 1.9), 30)


@shot
def penalty():
    pitch()
    goal(12, 1)
    stand('E', color=STAND2, accent=CREAM, tiers=8)
    backdrop(y=34, moon=False)
    ball((9.8, 0, 0.25))
    figure(11.85, 0, INK, 'keeper', rotz=math.pi / 2, scale=1.15, name='gk')
    area((4, -8, 10), (10, 0, 0.5), 1400, 6)
    area((8, 8, 6), (10, 0, 0.5), 300, 8, (0.5, 0.6, 1))
    camera((7.6, -0.9, 0.55), (12, 0.2, 0.9), 30, dof=(2.4, 2.2))


@shot
def net_goal():
    pitch()
    goal(12, 1)
    stand('E', color=STAND2, accent=CREAM, tiers=8)
    backdrop(y=34, moon=False)
    ball((12.45, 0.9, 0.85), r=0.25)
    area((6, -6, 9), (12, 0, 0.6), 1500, 6)
    area((14, 6, 5), (12, 0, 0.6), 400, 6, (0.5, 0.6, 1))
    camera((10.0, 3.4, 0.8), (12.5, 0.6, 0.8), 40, dof=(3.6, 3.0))


@shot
def header():
    pitch()
    stand('N', color=ORANGE, accent=CREAM, tiers=8)
    backdrop(y=34, moon=False)
    figure(0, 2, RIVAL, 'head', rotz=0, scale=1.4, name='val')
    figure(1.1, 2.6, MATE, 'head', rotz=0.2, scale=1.35, name='ata')
    ball((0.1, 2.0, 2.75), r=0.18)
    area((-6, -8, 8), (0, 2, 1.5), 1500, 6)
    area((6, -4, 3), (0, 2, 1.5), 300, 6, (0.5, 0.6, 1))
    camera((0.4, -5.5, 1.3), (0.4, 2.5, 1.7), 40, dof=(7.6, 3.2))


@shot
def kick():
    pitch()
    stand('N', color=ORANGE, accent=CREAM, tiers=8)
    backdrop(y=34, moon=False)
    figure(0, 2, BLUE, 'kick', rotz=0, scale=1.45, name='ilicic')
    ball((1.0, 2.0, 0.95), r=0.18)
    area((-6, -8, 8), (0, 2, 1.5), 1600, 6)
    area((6, -4, 3), (0, 2, 1.5), 400, 6, (0.5, 0.6, 1))
    camera((0.8, -5.0, 1.2), (0.6, 2.5, 1.4), 38, dof=(7.0, 3.2))


@shot
def matchball():
    box((14, 10, 0.08), (0, 0, -0.04), paper('table', CREAM, rough=0.95))
    box((30, 0.1, 16), (0, 5, 7), paper('wall', hexc('#e6d9bd'), rough=1.0))
    ball((0, 0, 0.62), r=0.62)
    card(circle_pts(0.9, 40), 0.01, (0, 0, 0.005), (math.pi / 2, 0, 0), paper('shadowcard', hexc('#d8c9aa')))
    area((-3, -3, 5), (0, 0, 0.5), 300, 3, (1, 0.93, 0.82))
    area((4, -2, 2), (0, 0, 0.5), 60, 4, (0.8, 0.85, 1))
    camera((0, -4.2, 1.4), (0, 0, 0.6), 50, dof=(4.3, 2.0))


@shot
def bergamo():
    skyline()
    backdrop(color=hexc('#0f1c38'), y=24)
    box((40, 14, 0.04), (0, 6, -0.02), paper('field', hexc('#13233f')))
    area((0, -10, 8), (0, 10, 4), 2200, 14, (0.55, 0.65, 1.0))
    area((-10, 4, 12), (0, 12, 4), 900, 6, (1, 0.8, 0.6))
    camera((0, -9, 3.4), (0, 12, 5.0), 32)


def glow(sc):
    try:
        sc.use_nodes = True
        nt = sc.node_tree
        rl = nt.nodes.get('Render Layers') or nt.nodes.new('CompositorNodeRLayers')
        comp = nt.nodes.get('Composite') or nt.nodes.new('CompositorNodeComposite')
        g = nt.nodes.new('CompositorNodeGlare'); g.glare_type = 'FOG_GLOW'; g.quality = 'MEDIUM'
        try: g.threshold = 1.0; g.size = 8
        except Exception: pass
        nt.links.new(rl.outputs['Image'], g.inputs['Image']); nt.links.new(g.outputs['Image'], comp.inputs['Image'])
    except Exception as e:
        print('glow skipped', e)


def main():
    name, out = sys.argv[1], sys.argv[2]
    W, H, S = (int(sys.argv[3]), int(sys.argv[4]), int(sys.argv[5])) if len(sys.argv) > 5 else (1600, 900, 24)
    sc = reset()
    SHOTS[name]()
    sc.render.resolution_x, sc.render.resolution_y = W, H
    sc.cycles.samples = S
    glow(sc)
    sc.render.filepath = out
    bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    main()
