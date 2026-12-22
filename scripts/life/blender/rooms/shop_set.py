"""LIFE · the shop as one Blender set (rule life-visual-target §4; target pictures 04 and 05): a narrow, warm, packed shop
whose every good is modelled — shirts on wooden hangers in dense rows, folded stacks with soft edges, caps and beanies on
a two-level timber and black-steel table, tall shelves of folded shirts, a fanzine stand by the window, scarves hanging
with drape, the club's flag, framed pictures edge to edge, the counter with its sticker-covered front, timber top and
till, and the white FAN LIFE STORE wall behind it. Brick on the right and back walls, plaster pillars between two tall
shop windows on the left with the street outside, a dark ceiling with black rails and warm spots, a smooth concrete
floor. Lit in Cycles: a low sun through the windows, the spots' warm pools on the goods, a low base light.

  blender -b --factory-startup --python scripts/life/blender/rooms/shop_set.py -- --out shot.png \
      --assets <dir with bricks, wood, hdri, font> [--samples 96] [--size 1366x768] [--cam x,y,z --look x,y,z --lens 20]

Blender's own frame here: x across the shop (0 at the window wall, W at the brick wall), y in from the front (0 … L), z up.
Club colours are the game's (here Hapoel Tel Aviv's red and white); pictures are FAN LIFE's own (public/brand/magazine,
public/album/stickers) and the club's crest from public/club-kits. No maker's mark anywhere; no yellow.
"""
import math
import os
import random
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector

A = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
O = dict(zip([k.lstrip('-') for k in A[0::2]], A[1::2]))
REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../../..'))
AS = O.get('assets', '/tmp/rooms')
RED, WHITE, INK = (0.78, 0.063, 0.18), (0.93, 0.92, 0.9), (0.06, 0.06, 0.065)
W, L, H = 6.6, 11.0, 3.3
rnd = random.Random(1923)

bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene
S.render.engine = 'CYCLES'
S.cycles.device = 'CPU'
COL = S.collection


def lin(c):
    return tuple(v ** 2.2 for v in c)


# ------------------------------------------------------------------ materials
MATS = {}


def mat(name, color=(0.8, 0.8, 0.8), rough=0.6, metal=0.0, emit=None, emit_k=0.0, alpha=None):
    if name in MATS:
        return MATS[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (*lin(color), 1)
    p.inputs['Roughness'].default_value = rough
    p.inputs['Metallic'].default_value = metal
    if emit:
        p.inputs['Emission Color'].default_value = (*lin(emit), 1)
        p.inputs['Emission Strength'].default_value = emit_k
    if alpha is not None:
        p.inputs['Alpha'].default_value = alpha
        p.inputs['Transmission Weight'].default_value = 1.0
    MATS[name] = m
    return m


def img_mat(name, path, rough=0.5, alpha=False, scale=None, normal=None, rough_map=None, tint=None, box=False):
    """an image on the faces: UV as laid (pictures, stickers), or `box` metres (brick, timber)"""
    if name in MATS:
        return MATS[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    p.inputs['Roughness'].default_value = rough
    t = nt.nodes.new('ShaderNodeTexImage')
    t.image = bpy.data.images.load(path, check_existing=True)
    if box:
        tc = nt.nodes.new('ShaderNodeTexCoord')
        mp = nt.nodes.new('ShaderNodeMapping')
        mp.inputs['Scale'].default_value = (1 / scale, 1 / scale, 1 / scale)
        nt.links.new(tc.outputs['Object'], mp.inputs['Vector'])
        t.projection = 'BOX'
        t.projection_blend = 0.2
        nt.links.new(mp.outputs['Vector'], t.inputs['Vector'])
    col = t.outputs['Color']
    if tint:
        mx = nt.nodes.new('ShaderNodeMix')
        mx.data_type = 'RGBA'
        mx.blend_type = 'MULTIPLY'
        mx.inputs['Factor'].default_value = 1
        mx.inputs['B'].default_value = (*lin(tint), 1)
        nt.links.new(col, mx.inputs['A'])
        col = mx.outputs['Result']
    nt.links.new(col, p.inputs['Base Color'])
    if alpha:
        nt.links.new(t.outputs['Alpha'], p.inputs['Alpha'])
    for path2, kind in ((normal, 'n'), (rough_map, 'r')):
        if not path2:
            continue
        t2 = nt.nodes.new('ShaderNodeTexImage')
        t2.image = bpy.data.images.load(path2, check_existing=True)
        t2.image.colorspace_settings.name = 'Non-Color'
        if box:
            t2.projection = 'BOX'
            t2.projection_blend = 0.2
            nt.links.new(mp.outputs['Vector'], t2.inputs['Vector'])
        if kind == 'n':
            nm = nt.nodes.new('ShaderNodeNormalMap')
            nm.inputs['Strength'].default_value = 1.4
            nt.links.new(t2.outputs['Color'], nm.inputs['Color'])
            nt.links.new(nm.outputs['Normal'], p.inputs['Normal'])
        else:
            nt.links.new(t2.outputs['Color'], p.inputs['Roughness'])
    MATS[name] = m
    return m


def stripes_mat(name, a, b, width, axis='X', rough=0.85):
    """cotton in two colours in bands across the object's own axis (shirts, scarves)"""
    if name in MATS:
        return MATS[name]
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    p = nt.nodes['Principled BSDF']
    p.inputs['Roughness'].default_value = rough
    p.inputs['Sheen Weight'].default_value = 0.4
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Object'], sep.inputs[0])
    mth = nt.nodes.new('ShaderNodeMath')
    mth.operation = 'MULTIPLY'
    mth.inputs[1].default_value = 1 / width
    nt.links.new(sep.outputs[axis], mth.inputs[0])
    fr = nt.nodes.new('ShaderNodeMath')
    fr.operation = 'PINGPONG'
    fr.inputs[1].default_value = 1.0
    nt.links.new(mth.outputs[0], fr.inputs[0])
    gt = nt.nodes.new('ShaderNodeMath')
    gt.operation = 'GREATER_THAN'
    gt.inputs[1].default_value = 0.5
    nt.links.new(fr.outputs[0], gt.inputs[0])
    mx = nt.nodes.new('ShaderNodeMix')
    mx.data_type = 'RGBA'
    mx.inputs['A'].default_value = (*lin(a), 1)
    mx.inputs['B'].default_value = (*lin(b), 1)
    nt.links.new(gt.outputs[0], mx.inputs['Factor'])
    nt.links.new(mx.outputs['Result'], p.inputs['Base Color'])
    MATS[name] = m
    return m


def cotton(name, c):
    m = mat(name, c, 0.88)
    m.node_tree.nodes['Principled BSDF'].inputs['Sheen Weight'].default_value = 0.4
    return m


# ------------------------------------------------------------------ geometry helpers
def mesh_from(bm, name, m, loc=(0, 0, 0), rot=(0, 0, 0), smooth=False, data=None):
    if data is None:
        me = bpy.data.meshes.new(name)
        bm.to_mesh(me)
        bm.free()
        if smooth:
            for pg in me.polygons:
                pg.use_smooth = True
    else:
        me = data
    ob = bpy.data.objects.new(name, me)
    if m is not None and not me.materials:
        me.materials.append(m)
    ob.location = loc
    ob.rotation_euler = rot
    COL.objects.link(ob)
    return ob


def box(name, x0, x1, y0, y1, z0, z1, m, bevel=0.0, seg=2):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    ob = mesh_from(bm, name, m, ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2))
    ob.scale = (abs(x1 - x0), abs(y1 - y0), abs(z1 - z0))
    if bevel:
        bpy.context.view_layer.objects.active = ob
        ob.select_set(True)
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        ob.select_set(False)
        md = ob.modifiers.new('bevel', 'BEVEL')
        md.width, md.segments, md.limit_method, md.harden_normals = bevel, seg, 'ANGLE', True
        for pg in ob.data.polygons:
            pg.use_smooth = True
    return ob


def cyl(name, at, r, h, m, rot=(0, 0, 0), seg=16, r2=None):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=h)
    return mesh_from(bm, name, m, at, rot, smooth=True)


def plane(name, w, h, m, at, rot):
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=0.5)
    for v in bm.verts:
        v.co.x *= w
        v.co.y *= h
    uv = bm.loops.layers.uv.new('UVMap')
    for f in bm.faces:
        for lp in f.loops:
            lp[uv].uv = (lp.vert.co.x / w + 0.5, lp.vert.co.y / h + 0.5)
    return mesh_from(bm, name, m, at, rot)


def inst(src, name, loc, rot=(0, 0, 0), scale=(1, 1, 1), m=None):
    """a linked copy (one mesh, many objects): the dense rows cost the render one mesh each"""
    ob = bpy.data.objects.new(name, src.data)
    ob.location, ob.rotation_euler, ob.scale = loc, rot, scale
    for md in src.modifiers:
        n = ob.modifiers.new(md.name, md.type)
        for k in ('width', 'segments', 'limit_method', 'levels', 'render_levels', 'thickness', 'strength', 'texture',
                  'mid_level', 'offset'):
            if hasattr(md, k):
                setattr(n, k, getattr(md, k))
    if m is not None:
        ob.material_slots[0].link = 'OBJECT'
        ob.material_slots[0].material = m
    COL.objects.link(ob)
    return ob


# ------------------------------------------------------------------ the goods' templates
def shirt_outline():
    """the T-shirt's outline, densified every 8 mm: straight seams, the sleeve ends and the neck rounded"""
    neck = [(0.075 * math.cos(a), 0.36 - 0.05 * math.sin(a)) for a in [math.pi * k / 12 for k in range(13)]]
    sleeveL = [(-0.31 + 0.04 * math.cos(a), 0.14 + 0.06 * math.sin(a)) for a in [math.radians(200 - 20 * k) for k in range(0)]]
    pts = [(0.075, 0.36), (0.19, 0.335), (0.335, 0.215), (0.3, 0.1), (0.205, 0.155), (0.215, -0.355), (-0.215, -0.355),
           (-0.205, 0.155), (-0.3, 0.1), (-0.335, 0.215), (-0.19, 0.335), (-0.075, 0.36)] + neck[1:-1][::-1]
    out = []
    for k in range(len(pts)):
        (x1, z1), (x2, z2) = pts[k], pts[(k + 1) % len(pts)]
        n = max(1, int(math.hypot(x2 - x1, z2 - z1) / 0.008))
        out += [(x1 + (x2 - x1) * t / n, z1 + (z2 - z1) * t / n) for t in range(n)]
    return out


def shirt_mesh():
    """the outline filled (beauty triangles), subdivided so the folds can bend it, shaded smooth; UV across its width"""
    bm = bmesh.new()
    vs = [bm.verts.new((x, 0, z)) for x, z in shirt_outline()]
    edges = [bm.edges.new((vs[k], vs[(k + 1) % len(vs)])) for k in range(len(vs))]
    bmesh.ops.triangle_fill(bm, use_beauty=True, use_dissolve=False, edges=edges)
    for _ in range(2):
        bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if e.calc_length() > 0.03], cuts=1, use_grid_fill=False)
        bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 3])
    bmesh.ops.beautify_fill(bm, faces=bm.faces[:], edges=bm.edges[:])
    for f in bm.faces:
        if f.normal.y > 0:
            f.normal_flip()
    uv = bm.loops.layers.uv.new('UVMap')
    for f in bm.faces:
        for lp in f.loops:
            lp[uv].uv = (lp.vert.co.x / 0.7 + 0.5, lp.vert.co.z / 0.74 + 0.5)
    me = bpy.data.meshes.new('shirt')
    bm.to_mesh(me)
    bm.free()
    for pg in me.polygons:
        pg.use_smooth = True
    return me


def collar_mesh():
    """the ribbed neckband: a flat ring 14 mm wide round the neck, standing 4 mm proud of the front"""
    bm = bmesh.new()
    inner, outer = [], []
    for k in range(25):
        a = math.pi * k / 24
        inner.append(bm.verts.new((0.075 * math.cos(a), -0.02, 0.36 - 0.05 * math.sin(a))))
        outer.append(bm.verts.new((0.091 * math.cos(a), -0.02, 0.36 - 0.064 * math.sin(a))))
    for k in range(24):
        bm.faces.new((inner[k], inner[k + 1], outer[k + 1], outer[k]))
    me = bpy.data.meshes.new('collar')
    bm.to_mesh(me)
    bm.free()
    return me


COLLAR = collar_mesh()


SHIRT = shirt_mesh()
FOLDS = bpy.data.textures.new('folds', 'CLOUDS')
FOLDS.noise_scale = 0.09
FOLDS.noise_depth = 2


def shirt(name, loc, rot, m, crest=None):
    ob = mesh_from(None, name, None, loc, rot, data=SHIRT)
    if not ob.material_slots:
        ob.data.materials.append(m)
    ob.material_slots[0].link = 'OBJECT'
    ob.material_slots[0].material = m
    dp = ob.modifiers.new('folds', 'DISPLACE')
    dp.texture, dp.strength, dp.mid_level, dp.direction = FOLDS, 0.022, 0.5, 'Y'
    dp.texture_coords = 'GLOBAL'
    so = ob.modifiers.new('cloth', 'SOLIDIFY')
    so.thickness, so.offset = 0.03, 0
    trim = MATS['c.white'] if m in (MATS['c.red'], MATS['c.ink'], MATS['c.navy']) else MATS['c.red']
    co = mesh_from(None, name + '.collar', None, (0, 0, 0), data=COLLAR)
    if not co.material_slots:
        co.data.materials.append(trim)
    co.material_slots[0].link = 'OBJECT'
    co.material_slots[0].material = trim
    co.modifiers.new('rib', 'SOLIDIFY').thickness = 0.004
    co.parent = ob
    if crest:
        c = plane(name + '.crest', 0.08, 0.08, crest, (0, 0, 0), (math.pi / 2, 0, 0))
        c.parent = ob
        c.location = (0.095, -0.036, 0.19)
    return ob


def hanger(loc, rot):
    """a wooden hanger: two shoulders sloping 14° from the middle, a chrome hook over it"""
    wood = MATS['hanger']
    yaw = rot[2]
    for sd in (-1, 1):
        dx, dy = math.cos(yaw) * sd * 0.1, math.sin(yaw) * sd * 0.1
        b = cyl('hanger.arm', (loc[0] + dx, loc[1] + dy, loc[2] - 0.024), 0.011, 0.215, wood, seg=10)
        b.rotation_euler = (0, math.pi / 2 - sd * math.radians(14), yaw)
    hk = cyl('hanger.hook', (loc[0], loc[1], loc[2] + 0.03), 0.003, 0.07, MATS['chrome'], seg=6)
    return hk


def stack(name, x, y, z, n, mats, w=0.32, d=0.26, th=0.045, yaw=0.0):
    """folded shirts, one on another, soft edges, each a hair off square"""
    for j in range(n):
        ob = box(f'{name}.{j}', -w / 2, w / 2, -d / 2, d / 2, 0, th * 0.92, mats[j % len(mats)], bevel=0.012, seg=3)
        ob.location = (x + rnd.uniform(-0.008, 0.008), y + rnd.uniform(-0.008, 0.008), z + j * th)
        ob.rotation_euler = (0, 0, yaw + rnd.uniform(-0.04, 0.04))
    return z + n * th


def cap(name, x, y, z, m, yaw=0.0, tilt=0.0):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=20, v_segments=10, radius=0.095)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < -0.001], context='VERTS')
    for v in bm.verts:
        v.co.z *= 0.75
    crown = mesh_from(bm, name, m, (x, y, z), (tilt, 0, yaw), smooth=True)
    sol = crown.modifiers.new('cloth', 'SOLIDIFY')
    sol.thickness = 0.004
    brim = cyl(name + '.brim', (0, 0.085, 0.004), 0.08, 0.008, m, seg=20)
    brim.scale = (1.0, 0.75, 1)
    brim.parent = crown
    btn = cyl(name + '.btn', (0, 0, 0.072), 0.009, 0.006, m, seg=8)
    btn.parent = crown
    return crown


def beanie(name, x, y, z, m, cuff):
    body = cyl(name, (x, y, z + 0.08), 0.085, 0.13, m, seg=18)
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=18, v_segments=8, radius=0.085)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < -0.001], context='VERTS')
    for v in bm.verts:
        v.co.z *= 0.8
    dome = mesh_from(bm, name + '.dome', m, (0, 0, 0.065), smooth=True)
    dome.parent = body
    c = cyl(name + '.cuff', (0, 0, -0.04), 0.089, 0.05, cuff, seg=18)
    c.parent = body
    return body


def scarf(name, x, y, z, yaw, length=1.05, a=RED, b=WHITE, phase=0.0):
    """a scarf over a bar: a strip falling from it with a slow sway and a little twist, bands across it, a fringe"""
    bm = bmesh.new()
    w, n = 0.17, 28
    rows = []
    for i in range(n + 1):
        t = i / n
        zz = -t * length
        sway = 0.035 * math.sin(t * 3.2 + phase) * t
        tw = 0.25 * math.sin(phase + t * 1.6) * t
        row = []
        for s in (-1, 1):
            xx = s * w / 2 * math.cos(tw)
            yy = s * w / 2 * math.sin(tw) + sway
            row.append(bm.verts.new((xx, yy, zz)))
        rows.append(row)
    uv = bm.loops.layers.uv.new('UVMap')
    for i in range(n):
        f = bm.faces.new((rows[i][0], rows[i][1], rows[i + 1][1], rows[i + 1][0]))
        for lp, (u, v) in zip(f.loops, ((0, i / n), (1, i / n), (1, (i + 1) / n), (0, (i + 1) / n))):
            lp[uv].uv = (u, v)
    m = stripes_mat(f'scarf.{a}.{b}', a, b, 0.09, axis='Z')
    ob = mesh_from(bm, name, m, (x, y, z), (0, 0, yaw), smooth=True)
    sol = ob.modifiers.new('cloth', 'SOLIDIFY')
    sol.thickness = 0.006
    fr = MATS.get(f'fringe.{a}') or mat(f'fringe.{a}', a, 0.9)
    for k in range(7):
        f2 = box(f'{name}.fr{k}', -0.004, 0.004, -0.002, 0.002, -0.07, 0, fr)
        f2.parent = ob
        f2.location = (-w / 2 + 0.012 + k * (w - 0.024) / 6, 0.035 * math.sin(3.2 + phase), -length)
    return ob


# ------------------------------------------------------------------ materials of the room
J = os.path.join


def F(stem):
    """a source in the assets folder by its name's stem, at the best resolution there (`Bricks059_*_Color.jpg`)"""
    import glob
    hits = sorted(glob.glob(J(AS, '**', stem), recursive=True), key=lambda f: ('4K' in f or '4k' in f, '2K' in f or '2k' in f))
    if not hits:
        raise SystemExit(f'missing source {stem} in {AS}')
    return hits[-1]


img_mat('brick', F('Bricks059_*_Color.jpg'), scale=0.5, box=True, normal=F('Bricks059_*_NormalGL.jpg'),
        rough_map=F('Bricks059_*_Roughness.jpg'), tint=(1.0, 0.86, 0.78))
img_mat('timber', F('wood_cabinet_worn_long_diff_*.jpg'), scale=1.0, box=True, rough=0.55,
        normal=F('wood_cabinet_worn_long_nor_gl_*.jpg'), tint=(0.95, 0.78, 0.62))
mat('plaster', (0.86, 0.84, 0.79), 0.92)
mat('steel', (0.04, 0.04, 0.045), 0.42, 0.6)
mat('chrome', (0.8, 0.8, 0.82), 0.18, 1.0)
mat('hanger', (0.55, 0.38, 0.22), 0.5)
mat('frame', (0.03, 0.03, 0.03), 0.4)
mat('glass', (0.92, 0.95, 0.96), 0.02, 0.0, alpha=0.08)
mat('counterfront', (0.05, 0.05, 0.055), 0.5)
mat('whitewall', (0.92, 0.91, 0.88), 0.85)
mat('lamp', (1, 0.9, 0.75), 0.3, 0.0, (1.0, 0.8, 0.58), 30.0)
cotton('c.red', RED)
cotton('c.white', WHITE)
cotton('c.ink', (0.07, 0.07, 0.08))
cotton('c.grey', (0.32, 0.32, 0.34))
cotton('c.navy', (0.1, 0.12, 0.2))
stripes_mat('shirt.stripes', RED, WHITE, 0.045, axis='X')
CREST = img_mat('crest', J(REPO, 'public/club-kits/hapoel-tel-aviv/crests/keter-red.png'), alpha=True, rough=0.6)
def marl(name, a, b, scale=900.0):
    """two yarns spun together (grey marl, denim): fine noise between two colours, a twill's diagonal in denim"""
    m = cotton(name, a)
    t = m.node_tree
    nz = t.nodes.new('ShaderNodeTexNoise')
    nz.inputs['Scale'].default_value = scale
    nz.inputs['Detail'].default_value = 1
    rp = t.nodes.new('ShaderNodeValToRGB')
    rp.color_ramp.elements[0].color = (*lin(a), 1)
    rp.color_ramp.elements[1].color = (*lin(b), 1)
    t.links.new(nz.outputs['Fac'], rp.inputs['Fac'])
    t.links.new(rp.outputs['Color'], t.nodes['Principled BSDF'].inputs['Base Color'])
    return m


marl('c.denim', (0.12, 0.2, 0.36), (0.42, 0.5, 0.64), 700)
marl('c.marl', (0.42, 0.42, 0.43), (0.7, 0.7, 0.7), 1200)
SHIRTS = [MATS['c.red'], MATS['shirt.stripes'], MATS['c.white'], MATS['c.red'], MATS['c.ink']]

# floor: sealed concrete, as a shop's floor is after years of feet: cloudy stains, hairline cracks, saw-cut joints every
# 2.4 m, the sheen uneven (a soft reflection where it was polished by walking, duller at the edges). World coordinates
# (Object, the merged group sits at the origin), so the pattern survives the bake.
def concrete(name, base, dark, light, rough, joints=2.4, cracks=True):
    m = mat(name, base, rough)
    t = m.node_tree
    N, L_ = t.nodes, t.links
    bsdf = N['Principled BSDF']
    tc = N.new('ShaderNodeTexCoord')

    def noise(scale, detail=4, rough_=0.55):
        n = N.new('ShaderNodeTexNoise')
        n.inputs['Scale'].default_value, n.inputs['Detail'].default_value, n.inputs['Roughness'].default_value = scale, detail, rough_
        L_.new(tc.outputs['Object'], n.inputs['Vector'])
        return n

    def ramp(fac, a, b, p0=0.0, p1=1.0):
        r = N.new('ShaderNodeValToRGB')
        r.color_ramp.elements[0].position, r.color_ramp.elements[1].position = p0, p1
        r.color_ramp.elements[0].color, r.color_ramp.elements[1].color = (*lin(a), 1), (*lin(b), 1)
        L_.new(fac, r.inputs['Fac'])
        return r

    def mix(a, b, fac, mode='MULTIPLY'):
        x = N.new('ShaderNodeMix')
        x.data_type, x.blend_type = 'RGBA', mode
        L_.new(fac, x.inputs['Factor'])
        L_.new(a, x.inputs[6])
        L_.new(b, x.inputs[7])
        return x.outputs[2]

    cloud = ramp(noise(0.6, 5).outputs['Fac'], dark, light, 0.3, 0.72)
    fine = ramp(noise(40, 3).outputs['Fac'], (0.86, 0.86, 0.86), (1, 1, 1), 0.35, 0.7)
    col = mix(cloud.outputs['Color'], fine.outputs['Color'], N.new('ShaderNodeValue').outputs[0])
    col.node.inputs['Factor'].default_value = 1.0
    stain = ramp(noise(1.7, 6, 0.7).outputs['Fac'], (0.72, 0.68, 0.62), (1, 1, 1), 0.6, 0.68)
    col = mix(col, stain.outputs['Color'], N.new('ShaderNodeValue').outputs[0])
    col.node.inputs['Factor'].default_value = 1.0
    height = []
    if cracks:  # hairlines: the voronoi cells' edges, thin, wandering, only where a second noise allows
        vr = N.new('ShaderNodeTexVoronoi')
        vr.feature, vr.inputs['Scale'].default_value = 'DISTANCE_TO_EDGE', 0.9
        wob = noise(3, 2)
        mv = N.new('ShaderNodeVectorMath')
        mv.operation, mv.inputs[3].default_value = 'SCALE', 0.12
        L_.new(wob.outputs['Color'], mv.inputs[0])
        add = N.new('ShaderNodeVectorMath')
        add.operation = 'ADD'
        L_.new(tc.outputs['Object'], add.inputs[0])
        L_.new(mv.outputs[0], add.inputs[1])
        L_.new(add.outputs[0], vr.inputs['Vector'])
        crack = ramp(vr.outputs['Distance'], (0.45, 0.43, 0.4), (1, 1, 1), 0.0, 0.012)
        gate = ramp(noise(0.8, 2).outputs['Fac'], (1, 1, 1), (0, 0, 0), 0.5, 0.56)
        cm = N.new('ShaderNodeMix')
        cm.data_type, cm.blend_type = 'RGBA', 'LIGHTEN'
        L_.new(gate.outputs['Color'], cm.inputs['Factor'])
        cm.inputs['Factor'].default_value = 1
        L_.new(crack.outputs['Color'], cm.inputs[6])
        cm.inputs[7].default_value = (1, 1, 1, 1)
        L_.new(gate.outputs['Color'], cm.inputs[7])
        col = mix(col, cm.outputs[2], N.new('ShaderNodeValue').outputs[0])
        col.node.inputs['Factor'].default_value = 1.0
        height.append(cm.outputs[2])
    if joints:  # saw cuts: 6 mm grooves on a 2.4 m grid
        sep = N.new('ShaderNodeSeparateXYZ')
        L_.new(tc.outputs['Object'], sep.inputs[0])
        lines = []
        for ax in ('X', 'Y'):
            md = N.new('ShaderNodeMath')
            md.operation = 'PINGPONG'
            md.inputs[1].default_value = joints / 2
            L_.new(sep.outputs[ax], md.inputs[0])
            lt = N.new('ShaderNodeMath')
            lt.operation = 'LESS_THAN'
            lt.inputs[1].default_value = 0.003
            L_.new(md.outputs[0], lt.inputs[0])
            lines.append(lt.outputs[0])
        mx = N.new('ShaderNodeMath')
        mx.operation = 'MAXIMUM'
        L_.new(lines[0], mx.inputs[0])
        L_.new(lines[1], mx.inputs[1])
        jr = ramp(mx.outputs[0], (1, 1, 1), (0.42, 0.4, 0.38))
        col = mix(col, jr.outputs['Color'], N.new('ShaderNodeValue').outputs[0])
        col.node.inputs['Factor'].default_value = 1.0
        height.append(jr.outputs['Color'])
    L_.new(col, bsdf.inputs['Base Color'])
    rr = N.new('ShaderNodeMapRange')
    L_.new(noise(0.45, 3).outputs['Fac'], rr.inputs[0])
    rr.inputs[1].default_value, rr.inputs[2].default_value = 0.3, 0.7
    rr.inputs[3].default_value, rr.inputs[4].default_value = rough - 0.12, rough + 0.14
    L_.new(rr.outputs[0], bsdf.inputs['Roughness'])
    if height:
        bp = N.new('ShaderNodeBump')
        bp.inputs['Strength'].default_value, bp.inputs['Distance'].default_value = 0.35, 0.002
        hv = height[0]
        for h2 in height[1:]:
            hm = N.new('ShaderNodeMix')
            hm.data_type, hm.blend_type = 'RGBA', 'MULTIPLY'
            hm.inputs['Factor'].default_value = 1
            L_.new(hv, hm.inputs[6])
            L_.new(h2, hm.inputs[7])
            hv = hm.outputs[2]
        L_.new(hv, bp.inputs['Height'])
        L_.new(bp.outputs['Normal'], bsdf.inputs['Normal'])
    return m


concrete('floor', (0.5, 0.48, 0.45), (0.36, 0.345, 0.32), (0.56, 0.54, 0.5), 0.3)
concrete('ceiling', (0.36, 0.34, 0.31), (0.26, 0.245, 0.225), (0.42, 0.4, 0.37), 0.85, joints=0, cracks=False)

# ------------------------------------------------------------------ the goods' slots (lib/life/hood/shopSlots.ts)
# The goods he can take stand in named slots the game fills (another module draws them); the set leaves each slot EMPTY
# and writes the list, in its own frame, to <out>-slots.json. Kinds and anchors as shopSlots.ts reads them: `hang` the
# hook, `dress` a torso's shoulders, `fold`/`shelf`/`cap` the surface, `scarf` the rail, `frame` the picture's middle.
# `face` is the yaw the shown side looks along (sin, cos) in the plan's (x, z) = here (x, y).
SLOTS = []


def slot(sid, kind, x, y, z, face, w, h, stand, lead=False, deep=0):
    SLOTS.append({'id': sid, 'kind': kind, 'x': round(x, 3), 'y': round(y, 3), 'z': round(z, 3), 'face': round(face, 4),
                  'w': w, 'h': h, 'stand': {'x': round(stand[0], 3), 'y': round(stand[1], 3)}, **({'lead': True} if lead else {}),
                  **({'deep': deep} if deep else {})})


# ------------------------------------------------------------------ the shell
box('floor', 0, W, -0.2, L, -0.05, 0, MATS['floor'])
box('ceiling', 0, W, -0.2, L, H, H + 0.05, MATS['ceiling'])
box('wall.right', W, W + 0.25, -0.2, L, 0, H, MATS['brick'])
box('wall.back', 0, W, L, L + 0.25, 0, H, MATS['brick'])
# the shopfront on the street: a window either side of the glass door (the plan's door is 1.8 m, in the middle)
DOOR = (W / 2 - 0.9, W / 2 + 0.9)
for (a, b) in ((0.0, 0.25), (DOOR[0] - 0.12, DOOR[0]), (DOOR[1], DOOR[1] + 0.12), (W - 0.25, W)):
    box(f'front.pier.{a}', a, b, -0.2, 0.0, 0, H, MATS['plaster'])
box('front.head', 0, W, -0.2, 0.0, 2.95, H, MATS['plaster'])
for (a, b) in ((0.25, DOOR[0] - 0.12), (DOOR[1] + 0.12, W - 0.25)):
    box(f'front.sill.{a}', a, b, -0.2, 0.0, 0, 0.45, MATS['plaster'])
    for xx in (a, b - 0.06):
        box(f'front.mull.{a}.{xx}', xx, xx + 0.06, -0.08, 0.0, 0.45, 2.95, MATS['frame'])
    for zz in (0.45, 2.89):
        box(f'front.rail.{a}.{zz}', a, b, -0.08, 0.0, zz, zz + 0.06, MATS['frame'])
    g = box(f'win.glass.front.{a}', a, b, -0.05, -0.04, 0.45, 2.95, MATS['glass'])
    g.visible_shadow = False
box('front.door.head', DOOR[0], DOOR[1], -0.08, 0.0, 2.3, 2.36, MATS['frame'])
# the window wall: plaster pillars, two tall windows in dark steel frames, a plinth under them
WINS = [(0.5, 4.3), (4.9, 8.3)]
for (a, b) in ((-0.2, 0.5), (4.3, 4.9), (8.3, L)):
    box(f'pillar.{a}', -0.25, 0.12 if b - a < 1.0 else 0.0, a, b, 0, H, MATS['plaster'])
for (a, b) in WINS:
    box(f'win.sill.{a}', -0.25, 0.05, a, b, 0, 0.45, MATS['plaster'])
    box(f'win.head.{a}', -0.25, 0.0, a, b, 2.95, H, MATS['plaster'])
    for yy in (a, b - 0.06, (a + b) / 2 - 0.03):
        box(f'win.mull.{a}.{yy}', -0.08, 0.0, yy, yy + 0.06, 0.45, 2.95, MATS['frame'])
    for zz in (0.45, 2.89, 2.3):
        box(f'win.rail.{a}.{zz}', -0.08, 0.0, a, b, zz, zz + 0.06, MATS['frame'])
    g = box(f'win.glass.{a}', -0.05, -0.04, a, b, 0.45, 2.95, MATS['glass'])
    g.visible_shadow = False
box('skirt.r', W - 0.015, W, 0, L, 0, 0.12, MATS['frame'])

# the ceiling as in target 04: the slab with downstand beams across it, painted the same warm grey, a spiral duct along
# the brick side over the rails (its belly at 2.98 m, above the game's follow lens at 3.06 m only where it is not), its
# drops and grilles, and the electrician's tubes and boxes running along the rails
for k, yb in enumerate((1.9, 4.3, 6.7, 9.1)):
    box(f'ceil.beam.{k}', 0, W, yb - 0.15, yb + 0.15, H - 0.2, H, MATS['ceiling'], bevel=0.01)
DX, DZ, DR = W - 0.7, H - 0.2, 0.16
duct = cyl('duct', (DX, L / 2, DZ), DR, L - 0.1, MATS['steel'], rot=(math.pi / 2, 0, 0), seg=28)
for k in range(int((L - 0.2) / 0.6)):  # the spiral seam's ridges
    cyl(f'duct.seam.{k}', (DX, 0.2 + k * 0.6, DZ), DR + 0.006, 0.02, MATS['steel'], rot=(math.pi / 2, 0, 0), seg=28)
for k, yd in enumerate((3.1, 5.5, 7.9)):
    box(f'duct.grille.{k}', DX - 0.17, DX + 0.17, yd - 0.12, yd + 0.12, DZ - DR - 0.01, DZ - DR + 0.03, MATS['frame'])
    for g in range(6):
        box(f'duct.vane.{k}.{g}', DX - 0.15, DX + 0.15, yd - 0.1 + g * 0.04, yd - 0.09 + g * 0.04, DZ - DR - 0.016, DZ - DR - 0.008, MATS['steel'])
    cyl(f'duct.strap.{k}', (DX, yd + 0.6, DZ + DR / 2 + 0.06), 0.006, DR, MATS['steel'], seg=6)
for k, (xt, r) in enumerate(((1.35, 0.012), (1.65, 0.016), (4.75, 0.012), (0.4, 0.02))):
    cyl(f'tube.{k}', (xt, L / 2, H - 0.035 - r), r, L - 0.3, MATS['steel'], rot=(math.pi / 2, 0, 0), seg=8)
    for y in (2.2, 5.0, 7.8):
        box(f'tube.box.{k}.{y}', xt - 0.06, xt + 0.06, y - 0.06, y + 0.06, H - 0.09, H - 0.005, MATS['steel'], bevel=0.004)

# the ceiling's rails and the warm spots on them
SPOTS = []
for x, aims in ((1.5, -1), (4.9, 1)):
    box(f'rail.{x}', x - 0.025, x + 0.025, 0.3, L - 0.3, H - 0.05, H, MATS['steel'])
    y = 0.9
    while y < L - 0.5:
        target = (x + aims * 1.3, y + 0.4, 0.9)
        d = (Vector(target) - Vector((x, y, H - 0.2))).normalized()
        rot = d.to_track_quat('-Z', 'Y').to_euler()
        body = cyl(f'spot.{x}.{y}', (x, y, H - 0.22), 0.042, 0.15, MATS['steel'], seg=14)
        body.rotation_euler = rot
        lens = cyl(f'spot.l.{x}.{y}', (0, 0, -0.076), 0.034, 0.004, MATS['lamp'], seg=14)
        lens.parent = body
        box(f'spot.stem.{x}.{y}', x - 0.008, x + 0.008, y - 0.008, y + 0.008, H - 0.15, H - 0.05, MATS['steel'])
        SPOTS.append(((x, y, H - 0.3), rot))
        y += 1.15

# ------------------------------------------------------------------ the brick wall: shirts, caps, scarves, flags
# two rails along the brick: the upper at a man's shoulder (1.75 m), the lower stepped out at 1.02 m near the door; the
# shirts turned to the lane and the door, one behind another
def rail(tag, rx, rz, a, b, step, pal):
    cyl(f'rail.{tag}', (rx, (a + b) / 2, rz), 0.012, b - a, MATS['chrome'], rot=(math.pi / 2, 0, 0), seg=10)
    for yy in (a, b):
        box(f'rail.{tag}.arm.{yy}', rx - 0.01, W, yy - 0.01, yy + 0.01, rz - 0.02, rz + 0.02, MATS['chrome'])
    y, k = a + 0.06, 0
    while y < b - 0.04:
        m = pal[(k * 3 + int(a)) % len(pal)]
        yaw = -math.radians(50) + rnd.uniform(-0.06, 0.06)
        shirt(f'shirt.{tag}.{k}', (rx + rnd.uniform(-0.01, 0.01), y, rz - 0.4), (0, 0, yaw), m, crest=CREST if m != MATS['c.ink'] else None)
        hanger((rx, y, rz - 0.03), (0, 0, yaw))
        y += step + rnd.uniform(-0.01, 0.015)
        k += 1


PAL = [MATS['c.red'], MATS['shirt.stripes'], MATS['c.white'], MATS['c.red'], MATS['c.ink'], MATS['c.navy'], MATS['shirt.stripes']]
rail('hi.a', W - 0.36, 1.78, 1.2, 5.2, 0.13, PAL)
rail('hi.b', W - 0.36, 1.78, 5.6, 9.0, 0.13, PAL)
rail('lo', W - 0.66, 1.06, 1.3, 4.8, 0.15, PAL[::-1])
# the face-on row high on the brick, each on its hook, crest on the chest
y, k = 1.5, 0
while y < 9.0:  # each hook a slot: the game hangs the goods he can take here (one hook and its chrome stay in the set)
    cyl(f'hook.up.{k}', (W - 0.04, y, 2.45), 0.006, 0.09, MATS['chrome'], rot=(0, math.pi / 2, 0), seg=6)
    slot(f'wall-{k + 1}', 'hang', W - 0.09, y, 2.43, -math.pi / 2, 0.64, 0.86, (W - (1.45 if y < 4.9 else 1.0), y), lead=k < 3, deep=2)
    y += 0.78
    k += 1
# the cap shelf over them
box('capshelf', W - 0.3, W, 1.2, 9.2, 2.55, 2.58, MATS['timber'], bevel=0.004)
for k in range(16):
    if k < 4:
        slot(f'cap-wall-{k + 1}', 'cap', W - 0.16, 1.45 + k * 0.48, 2.58, -math.pi / 2, 0.3, 0.3, (W - 1.45, 1.45 + k * 0.48), lead=k < 2)
        continue
    cap(f'cap.wall.{k}', W - 0.16, 1.45 + k * 0.48, 2.58, [MATS['c.red'], MATS['c.white'], MATS['c.ink']][k % 3], yaw=-math.pi / 2 + 0.2, tilt=-0.08)
# scarves from a bar under the ceiling along the brick wall
SX = W - 0.95
cyl('scarfbar', (SX, 5.0, H - 0.44), 0.012, 8.4, MATS['steel'], rot=(math.pi / 2, 0, 0), seg=8)
for k in range(0, 23):
    yy = 1.0 + k * 0.36
    if k < 3:
        slot(f'scarf-{k + 1}', 'scarf', SX, yy, H - 0.44, -math.pi / 2, 0.2, 1.1, (SX - 0.7, yy), lead=k == 0)
        continue
    a, b = ((RED, WHITE), (WHITE, RED), (RED, (0.07, 0.07, 0.08)))[k % 3]
    scarf(f'scarf.{k}', SX, yy, H - 0.45, math.pi / 2 + rnd.uniform(-0.15, 0.15), length=0.95 + rnd.uniform(-0.12, 0.1), a=a, b=b, phase=k * 1.3)
# flags hung from the ceiling over the lane, folds in the cloth
FLAG = img_mat('flag', J(REPO, 'public/club-kits/hapoel-tel-aviv/crests/keter-red.png'), rough=0.85)


def flag(name, x, y, z, w=1.3, h=0.8, yaw=0.0):
    bm = bmesh.new()
    nx, ny = 24, 10
    vs = [[bm.verts.new((-w / 2 + w * i / nx, 0.04 * math.sin(i / nx * 9 + yaw) * (1 - j / ny * 0.3), -h * j / ny))
           for j in range(ny + 1)] for i in range(nx + 1)]
    uv = bm.loops.layers.uv.new('UVMap')
    for i in range(nx):
        for j in range(ny):
            f = bm.faces.new((vs[i][j], vs[i + 1][j], vs[i + 1][j + 1], vs[i][j + 1]))
            for lp, (u, v) in zip(f.loops, ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))):
                lp[uv].uv = (u / nx, 1 - v / ny)
    # red cloth with a white band and the crest in the middle: the image in the middle third, red round it
    m = MATS.get('flagcloth')
    if not m:
        m = bpy.data.materials.new('flagcloth')
        m.use_nodes = True
        t = m.node_tree
        p = t.nodes['Principled BSDF']
        p.inputs['Roughness'].default_value = 0.9
        p.inputs['Sheen Weight'].default_value = 0.5
        tex = t.nodes.new('ShaderNodeTexImage')
        tex.image = bpy.data.images.load(J(REPO, 'public/club-kits/hapoel-tel-aviv/crests/keter-red.png'), check_existing=True)
        tex.extension = 'CLIP'
        uvn = t.nodes.new('ShaderNodeUVMap')
        mp = t.nodes.new('ShaderNodeMapping')
        mp.inputs['Location'].default_value = (-0.32, -0.12, 0)
        mp.inputs['Scale'].default_value = (2.6, 1.6, 1)
        t.links.new(uvn.outputs[0], mp.inputs['Vector'])
        t.links.new(mp.outputs['Vector'], tex.inputs['Vector'])
        sep = t.nodes.new('ShaderNodeSeparateXYZ')
        t.links.new(uvn.outputs[0], sep.inputs[0])
        band = t.nodes.new('ShaderNodeMath')
        band.operation = 'COMPARE'
        band.inputs[1].default_value = 0.5
        band.inputs[2].default_value = 0.2
        t.links.new(sep.outputs['Y'], band.inputs[0])
        base = t.nodes.new('ShaderNodeMix')
        base.data_type = 'RGBA'
        base.inputs['A'].default_value = (*lin(RED), 1)
        base.inputs['B'].default_value = (*lin(WHITE), 1)
        t.links.new(band.outputs[0], base.inputs['Factor'])
        top = t.nodes.new('ShaderNodeMix')
        top.data_type = 'RGBA'
        t.links.new(tex.outputs['Alpha'], top.inputs['Factor'])
        t.links.new(base.outputs['Result'], top.inputs['A'])
        t.links.new(tex.outputs['Color'], top.inputs['B'])
        t.links.new(top.outputs['Result'], p.inputs['Base Color'])
        MATS['flagcloth'] = m
    ob = mesh_from(bm, name, m, (x, y, z), (0, 0, yaw), smooth=True)
    ob.modifiers.new('cloth', 'SOLIDIFY').thickness = 0.004
    cyl(name + '.pole', (x, y, z + 0.01), 0.008, w + 0.1, MATS['steel'], rot=(0, math.pi / 2, yaw), seg=8)
    return ob


flag('flag.back', 1.2, L - 0.05, 3.0, w=1.5, h=0.9)
flag('flag.lane1', 3.3, 6.4, H - 0.1, w=1.2, h=0.7)

# ------------------------------------------------------------------ the far end: the white FAN LIFE STORE wall and the counter
box('whitewall', 1.85, 4.75, L - 0.04, L, 0.95, 3.05, MATS['whitewall'])
FONT = bpy.data.fonts.load(F('oswald700.ttf'))
for text, mname, color, z, size, xo in (('FAN LIFE', None, None, 2.28, 0.82, 0.0), ('STORE', 'ink', INK, 1.5, 0.82, 0.0)):
    cu = bpy.data.curves.new(text, 'FONT')
    cu.body, cu.font, cu.size, cu.extrude = text, FONT, size, 0.012
    cu.align_x = 'CENTER'
    ob = bpy.data.objects.new(text, cu)
    ob.location = (3.3, L - 0.05, z)
    ob.rotation_euler = (math.pi / 2, 0, 0)
    COL.objects.link(ob)
    ob.data.materials.append(mat('ink', INK, 0.5))
# "LIFE" in the club's red: a second line laid over the first's right half
cu = bpy.data.curves.new('LIFE', 'FONT')
cu.body, cu.font, cu.size, cu.extrude, cu.align_x = 'LIFE', FONT, 0.82, 0.014, 'LEFT'
ob = bpy.data.objects.new('LIFE', cu)
COL.objects.link(ob)
ob.data.materials.append(mat('red', RED, 0.5))
ob.rotation_euler = (math.pi / 2, 0, 0)
bpy.context.view_layer.update()
fan = bpy.data.objects['FAN LIFE']
fan.data.body = 'FAN'
fan.data.align_x = 'RIGHT'
fan.location.x = 3.3 - 0.07
ob.location = (3.3 + 0.07, L - 0.052, 2.28)
# the counter: a dark front covered in stickers, a timber top, the till
CX0, CX1, CY0, CY1 = 1.9, 4.9, 9.35, 9.95
box('counter', CX0, CX1, CY0, CY1, 0, 1.0, MATS['counterfront'], bevel=0.01)
box('counter.top', CX0 - 0.05, CX1 + 0.05, CY0 - 0.06, CY1 + 0.02, 1.0, 1.05, MATS['timber'], bevel=0.008)
box('counter.kick', CX0 + 0.03, CX1 - 0.03, CY0 + 0.03, CY0 + 0.06, 0, 0.08, MATS['frame'])
STK = sorted(os.listdir(J(REPO, 'public/album/stickers/hapoel-tel-aviv')))
for k in range(46):  # stuck on over the years: every angle, overlapping, thicker toward the middle
    f = STK[(k * 7) % len(STK)]
    m = img_mat(f'sticker.{f}', J(REPO, 'public/album/stickers/hapoel-tel-aviv', f), rough=0.35)
    sw = rnd.uniform(0.09, 0.17)
    x = CX0 + 0.1 + (CX1 - CX0 - 0.2) * (rnd.random() * 0.8 + rnd.random() * 0.2)
    plane(f'sticker.{k}', sw, sw * 1.35, m, (x, CY0 - 0.002 - k * 0.0002, rnd.uniform(0.14, 0.88)),
          (math.pi / 2, rnd.uniform(-0.75, 0.75), 0))
box('till', 3.9, 4.35, 9.55, 9.85, 1.05, 1.17, MATS['frame'], bevel=0.01)
scr = box('till.screen', 3.93, 4.32, 9.8, 9.83, 1.17, 1.45, MATS['frame'], bevel=0.006)
scr.rotation_euler = (math.radians(-12), 0, 0)
box('card', 2.4, 2.55, 9.6, 9.72, 1.05, 1.1, MATS['frame'], bevel=0.005)
slot('counter-1', 'shelf', 2.75, 9.62, 1.05, math.pi, 0.4, 0.3, (2.75, 8.75), lead=True)
# shelving behind the counter, left of the white wall: folded shirts and boxes
box('backshelf.side', 0.3, 0.33, L - 0.45, L - 0.02, 0, 2.6, MATS['steel'])
box('backshelf.side2', 1.77, 1.8, L - 0.45, L - 0.02, 0, 2.6, MATS['steel'])
for zz in (0.3, 0.85, 1.4, 1.95, 2.5):
    box(f'backshelf.{zz}', 0.3, 1.8, L - 0.45, L - 0.02, zz, zz + 0.03, MATS['timber'], bevel=0.003)
    if zz < 2.4:
        for i in range(4):
            if zz == 1.4 and i in (1, 2):
                slot(f'back-{i}', 'shelf', 0.5 + i * 0.37, L - 0.24, zz + 0.03, math.pi, 0.32, 0.4, (0.5 + i * 0.37, L - 1.0))
                continue
            stack(f'bs.{zz}.{i}', 0.5 + i * 0.37, L - 0.24, zz + 0.03, rnd.randint(3, 6), [rnd.choice(SHIRTS[:3] + [MATS['c.ink']])])
    else:
        for i in range(4):
            cap(f'bscap.{i}', 0.5 + i * 0.37, L - 0.25, zz + 0.03, [MATS['c.red'], MATS['c.white']][i % 2], yaw=math.pi, tilt=-0.1)

# ------------------------------------------------------------------ the window side: the fanzine stand, the table, tall shelves
# the fanzine stand: a black wire rack, magazines on three sloping ledges, covers facing the lane
PHOTOS = [J(REPO, 'public/brand/magazine/photos', f) for f in ('fans-group.webp', 'father-son.webp', 'fan-fist.webp',
          'memorabilia.webp', 'striped-shirt.webp', 'friends-walk.webp', 'dribbler.webp', 'shirt-swap.webp')]
PHOTOS += [J(REPO, 'public/share/v3/art/terrace-crowd.webp'), J(REPO, 'public/share/v3/art/archive-objects.webp')]
FX, FY = 0.62, 2.6
for zz in (0.35, 0.8, 1.25):
    shelf = box(f'fz.ledge.{zz}', FX - 0.12, FX + 0.12, FY - 0.55, FY + 0.55, zz, zz + 0.015, MATS['steel'])
    for i in range(3):
        m = img_mat(f'cover.{zz}.{i}', PHOTOS[int(zz * 10 + i) % len(PHOTOS)], rough=0.35)
        mg = box(f'fz.mag.{zz}.{i}', -0.004, 0.004, -0.15, 0.15, 0, 0.4, m)
        mg.location = (FX + 0.06, FY - 0.36 + i * 0.36, zz + 0.2)
        mg.rotation_euler = (0, math.radians(-16), 0)
        # a cover: the picture on the face toward the lane
        cv = plane(f'fz.cover.{zz}.{i}', 0.29, 0.39, m, (FX + 0.066 + 0.055, FY - 0.36 + i * 0.36, zz + 0.2), (math.pi / 2, 0, math.pi / 2))
        cv.rotation_euler = (math.pi / 2, math.radians(-16), math.pi / 2)
for yy in (FY - 0.55, FY + 0.53):
    box(f'fz.post.{yy}', FX - 0.01, FX + 0.01, yy, yy + 0.02, 0.05, 1.7, MATS['steel'])
box('fz.base', FX - 0.3, FX + 0.3, FY - 0.6, FY + 0.6, 0.02, 0.05, MATS['steel'])
for yy in (FY - 0.6, FY + 0.6):
    cyl(f'fz.wheel.{yy}', (FX, yy, 0.03), 0.03, 0.02, MATS['frame'], rot=(0, math.pi / 2, 0), seg=10)
# the two-level table: timber tops on a black steel frame, caps and beanies above, folded stacks below
TX0, TX1, TY0, TY1 = 1.15, 2.35, 2.0, 5.4
for zz, th in ((0.42, 0.04), (0.86, 0.05)):
    box(f'table.{zz}', TX0, TX1, TY0, TY1, zz, zz + th, MATS['timber'], bevel=0.006)
for (x, y) in ((TX0 + 0.03, TY0 + 0.03), (TX1 - 0.07, TY0 + 0.03), (TX0 + 0.03, TY1 - 0.07), (TX1 - 0.07, TY1 - 0.07)):
    box(f'table.leg.{x}.{y}', x, x + 0.04, y, y + 0.04, 0, 0.91, MATS['steel'])
for k in range(4):
    y = TY0 + 0.4 + k * 0.82
    for j, x in enumerate((TX0 + 0.3, TX1 - 0.3)):
        stack(f'tstack.{k}.{j}', x, y, 0.46, rnd.randint(5, 8), [[MATS['c.red'], MATS['c.denim'], MATS['c.white'], MATS['c.marl'], MATS['c.ink'], MATS['shirt.stripes'], MATS['c.navy']][(k * 2 + j) % 7]], yaw=math.pi / 2)
for k in range(7):
    y = TY0 + 0.28 + k * 0.45
    for j, x in enumerate((TX0 + 0.27, TX0 + 0.6, TX1 - 0.25)):
        if j == 2 and k < 6:
            slot(f'table-{k + 1}', 'fold' if k % 2 == 0 else 'cap', x, y, 0.91, math.pi / 2, 0.42, 0.4, (TX1 + 0.55, y), lead=k < 2, deep=3 if k % 2 == 0 else 0)
            continue
        mm = [MATS['c.red'], MATS['c.white'], MATS['c.ink'], MATS['c.navy'], MATS['c.red']][(k + j * 2) % 5]
        if (k + j) % 3 == 2:
            beanie(f'beanie.{k}.{j}', x, y, 0.91, mm, MATS['c.white'] if mm == MATS['c.red'] else MATS['c.red'])
        else:
            cap(f'cap.t.{k}.{j}', x, y, 0.91, mm, yaw=math.pi / 2 + rnd.uniform(-0.25, 0.25), tilt=rnd.uniform(-0.05, 0.05))
# tall shelving in front of the second window's far end: folded shirts on five boards, caps on top
SX0, SX1, SY0, SY1 = 0.2, 0.62, 5.2, 7.9
for yy in (SY0, SY1 - 0.03, (SY0 + SY1) / 2):
    box(f'tall.post.{yy}', SX0, SX1, yy, yy + 0.03, 0, 2.35, MATS['steel'])
for zz in (0.15, 0.6, 1.05, 1.5, 1.95, 2.35):
    box(f'tall.board.{zz}', SX0, SX1, SY0, SY1, zz, zz + 0.03, MATS['timber'], bevel=0.003)
    if zz < 2.3:
        for i in range(6):
            yy = SY0 + 0.25 + i * 0.43
            if zz in (1.05, 1.5) and i in (1, 3):
                slot(f'shelf-{len([q for q in SLOTS if q["id"].startswith("shelf-")]) + 1}', 'fold', (SX0 + SX1) / 2 + 0.02, yy, zz + 0.03,
                     math.pi / 2, 0.36, 0.4, (SX1 + 0.6, yy), deep=4)
                continue
            stack(f'tall.{zz}.{i}', (SX0 + SX1) / 2 + 0.02, yy, zz + 0.03, rnd.randint(4, 8),
                  [[MATS['c.red'], MATS['c.white'], MATS['c.denim'], MATS['c.marl'], MATS['c.ink'], MATS['shirt.stripes'], MATS['c.navy']][(i + int(zz * 3)) % 7]], yaw=math.pi / 2)
    else:
        for i in range(6):
            cap(f'tall.cap.{i}', (SX0 + SX1) / 2, SY0 + 0.25 + i * 0.43, zz + 0.03, [MATS['c.red'], MATS['c.white']][i % 2], yaw=math.pi / 2 - 0.2)

# ------------------------------------------------------------------ framed pictures, edge to edge
def framed(name, x, y, z, w, h, path, yaw):
    fr = box(name, -w / 2, w / 2, -0.015, 0.015, -h / 2, h / 2, MATS['frame'], bevel=0.004)
    fr.location, fr.rotation_euler = (x, y, z), (0, 0, yaw)
    m = img_mat('pic.' + os.path.basename(path), path, rough=0.4)
    mount = box(name + '.mount', -w / 2 + 0.03, w / 2 - 0.03, -0.018, -0.015, -h / 2 + 0.03, h / 2 - 0.03, MATS['whitewall'])
    mount.parent = fr
    pic = plane(name + '.pic', w - 0.11, h - 0.11, m, (0, -0.0195, 0), (math.pi / 2, 0, 0))
    pic.parent = fr
    return fr


# framed prints near the door, where he comes in: on the brick before the rails, and on the pillar between the windows
for k2, (x, y, z, w, h, yaw) in enumerate([(W - 0.02, 0.62, 1.62, 0.5, 0.64, -math.pi / 2), (W - 0.02, 0.62, 2.35, 0.5, 0.6, -math.pi / 2),
                                           (0.14, 4.6, 1.75, 0.42, 0.56, math.pi / 2)]):
    framed(f'print.door.{k2}', x, y, z, w, h, PHOTOS[(k2 + 5) % len(PHOTOS)], yaw)
# posters edge to edge on the brick over the cap shelf, behind the scarves
k = 0
yy = 1.35
while yy < 9.1:
    framed(f'poster.{k}', W - 0.02, yy + 0.3, 2.98, 0.56, 0.5, PHOTOS[(k + 3) % len(PHOTOS)], -math.pi / 2)
    yy += 0.585
    k += 1
k = 0
for (x, y, z, w, h, yaw) in [(0.13, 8.9, 2.2, 0.55, 0.72, math.pi / 2), (0.13, 9.5, 2.2, 0.55, 0.72, math.pi / 2),
                             (0.13, 10.1, 2.2, 0.55, 0.72, math.pi / 2), (0.13, 8.9, 1.45, 0.55, 0.65, math.pi / 2),
                             (0.13, 9.5, 1.45, 0.55, 0.65, math.pi / 2), (0.13, 10.1, 1.45, 0.55, 0.65, math.pi / 2),
                             (5.27, 10.0, 2.3, 0.5, 0.62, -math.pi / 2), (5.27, 10.6, 2.3, 0.5, 0.62, -math.pi / 2)]:
    if k < 4:  # the heritage wall's pictures are his to look at and take
        slot(f'nail-{k + 1}', 'frame', x + 0.02, y, z, yaw, w, h, (x + 1.0, y), lead=k == 0)
    else:
        framed(f'frame.{k}', x, y, z, w, h, PHOTOS[k % len(PHOTOS)], yaw)
    k += 1

# the tall mirror on the last pillar before the heritage wall: he sees himself in the shirt (a timber frame, the glass)
box('frame.mirror', 0.12, 0.16, 8.0, 8.6, 0.2, 2.0, MATS['timber'], bevel=0.004)
box('mirror', 0.16, 0.17, 8.04, 8.56, 0.24, 1.96, mat('mirror.glass', (0.9, 0.92, 0.93), 0.03, metal=1.0))

# ------------------------------------------------------------------ the swap room's booth at the back, its curtain in the club's red
BX0, BY0 = 5.3, 9.6
box('booth.side', BX0, BX0 + 0.06, BY0, L, 0, 2.4, MATS['timber'], bevel=0.004)
box('booth.head', BX0, W, BY0, BY0 + 0.06, 2.3, 2.4, MATS['timber'], bevel=0.004)
cyl('booth.rail', ((BX0 + W) / 2, BY0 + 0.1, 2.26), 0.01, W - BX0, MATS['chrome'], rot=(0, math.pi / 2, 0), seg=8)
bm = bmesh.new()
nx, nz = 40, 12
cw = W - BX0 - 0.1
vs = [[bm.verts.new((-cw / 2 + cw * i / nx, 0.05 * math.sin(i / nx * 7 * math.pi) * (0.6 + 0.4 * j / nz), 2.24 - 2.12 * j / nz))
       for j in range(nz + 1)] for i in range(nx + 1)]
for i in range(nx):
    for j in range(nz):
        bm.faces.new((vs[i][j], vs[i + 1][j], vs[i + 1][j + 1], vs[i][j + 1]))
cur = mesh_from(bm, 'booth.curtain', cotton('c.curtain', (0.62, 0.05, 0.12)), ((BX0 + W) / 2 + 0.03, BY0 + 0.1, 0), smooth=True)
cur.modifiers.new('cloth', 'SOLIDIFY').thickness = 0.006

# ------------------------------------------------------------------ the window busts, dressed, facing the street
def bust(name, x, y, face, shirt_m, trim):
    """a dress form from rings: waist 0.72 m round, chest 0.92, shoulders rounded into the neck; dressed from the waist to
    the neck in the shirt, short sleeves on the shoulders, the neck and its cap in the form's linen, on a turned pole"""
    linen, steel = mat('form.linen', (0.2, 0.19, 0.18), 0.85), MATS['steel']
    prof = [(0.0, 0.135, 0.095), (0.08, 0.13, 0.092), (0.2, 0.15, 0.1), (0.32, 0.17, 0.115), (0.4, 0.178, 0.12),
            (0.46, 0.18, 0.118), (0.5, 0.17, 0.105), (0.53, 0.13, 0.085), (0.55, 0.075, 0.06)]  # z, half width, half depth
    neck = [(0.55, 0.055, 0.05), (0.66, 0.05, 0.048), (0.69, 0.035, 0.032), (0.7, 0.0, 0.0)]

    def lathe(rings, nm, m, z0):
        bm = bmesh.new()
        seg = 32
        rows = []
        for (z, a, b) in rings:
            if a == 0:
                rows.append([bm.verts.new((0, 0, z))])
                continue
            rows.append([bm.verts.new((a * math.cos(2 * math.pi * k / seg) * (1 + 0.08 * max(0, math.sin(2 * math.pi * k / seg))),
                                       b * math.sin(2 * math.pi * k / seg), z)) for k in range(seg)])
        for r0, r1 in zip(rows, rows[1:]):
            if len(r1) == 1:
                for k in range(seg):
                    bm.faces.new((r0[k], r0[(k + 1) % seg], r1[0]))
            else:
                for k in range(seg):
                    bm.faces.new((r0[k], r0[(k + 1) % seg], r1[(k + 1) % seg], r1[k]))
        bm.faces.new(rows[0][::-1]) if len(rows[0]) > 1 else None
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
        ob = mesh_from(bm, nm, m, (x, y, z0), (0, 0, face + math.pi / 2), smooth=True)
        ob.modifiers.new('sub', 'SUBSURF').levels = 1
        return ob

    lathe(prof, name, shirt_m, 1.05)
    lathe(neck, name + '.neck', linen, 1.05)
    for sd in (-1, 1):  # short sleeves: tapered tubes from the shoulder, hanging a little out
        ax, ay = math.cos(face + math.pi / 2) * sd, math.sin(face + math.pi / 2) * sd
        sl = cyl(name + f'.sleeve.{sd}', (x + ax * 0.2, y + ay * 0.2, 1.05 + 0.43), 0.065, 0.17, shirt_m, seg=20, r2=0.075)
        sl.rotation_euler = (0, sd * math.radians(-62), face + math.pi / 2)
        sl.modifiers.new('sub', 'SUBSURF').levels = 1
        for pg in sl.data.polygons:
            pg.use_smooth = True
    # the front faces the street (-y): the collar's rib round the neck, the crest over the heart
    ring = mesh_from(None, name + '.collar', trim, (x, y - 0.075, 1.05 + 0.555 - 0.36 * 0.55), (0, 0, 0), data=COLLAR.copy())
    ring.data.materials.clear()
    ring.data.materials.append(trim)
    ring.scale = (0.68, 1, 0.55)
    ring.modifiers.new('rib', 'SOLIDIFY').thickness = 0.004
    plane(name + '.crest', 0.075, 0.075, CREST, (x + 0.075, y - 0.127, 1.42), (math.pi / 2, 0, 0))
    cyl(name + '.pole', (x, y, 0.53), 0.014, 1.04, steel, seg=12)
    cyl(name + '.base', (x, y, 0.015), 0.19, 0.03, steel, seg=28, r2=0.17)


# in the shopfront's windows, their backs to the shop, dressed in this season's home and away
bust('bust.0', 1.2, 0.35, 0.0, MATS['c.red'], MATS['c.white'])
bust('bust.1', W - 1.2, 0.35, 0.0, MATS['shirt.stripes'], MATS['c.red'])

# ------------------------------------------------------------------ 4. the middle: a low oak table for the new arrivals
# 1.1 x 0.75, 0.74 high (the counter shows over it from the door); lanes: 2.4 m to the tall shelving, 1.75 m to the rail
OX0, OX1, OY0, OY1 = 3.4, 4.15, 6.0, 7.1
oak = MATS['timber']
box('oak.top', OX0, OX1, OY0, OY1, 0.7, 0.74, oak, bevel=0.006)
for (lx, ly) in ((OX0 + 0.05, OY0 + 0.05), (OX1 - 0.09, OY0 + 0.05), (OX0 + 0.05, OY1 - 0.09), (OX1 - 0.09, OY1 - 0.09)):
    box(f'oak.leg.{lx}.{ly}', lx, lx + 0.04, ly, ly + 0.04, 0, 0.7, oak)
box('oak.shelf', OX0 + 0.06, OX1 - 0.06, OY0 + 0.06, OY1 - 0.06, 0.18, 0.21, oak, bevel=0.003)
stack('oak.stack.0', (OX0 + OX1) / 2 - 0.17, OY0 + 0.3, 0.74, 6, [MATS['c.denim']], yaw=0.2)
stack('oak.stack.1', (OX0 + OX1) / 2 + 0.17, OY1 - 0.3, 0.74, 5, [MATS['c.marl']], yaw=-0.15)
for k in range(3):
    stack(f'oak.low.{k}', OX0 + 0.2 + k * 0.17, (OY0 + OY1) / 2, 0.21, 4, [[MATS['c.navy'], MATS['c.red'], MATS['c.white']][k]], w=0.15, yaw=math.pi / 2)
slot('oak-1', 'fold', (OX0 + OX1) / 2 + 0.17, OY0 + 0.3, 0.74, math.pi, 0.34, 0.3, ((OX0 + OX1) / 2, OY0 - 0.6), lead=True, deep=3)
slot('oak-2', 'cap', (OX0 + OX1) / 2 - 0.17, OY1 - 0.3, 0.74, 0.0, 0.3, 0.25, ((OX0 + OX1) / 2, OY1 + 0.6), lead=True)

# ------------------------------------------------------------------ light
w = bpy.data.worlds.new('street')
S.world = w
w.use_nodes = True
wn = w.node_tree
env = wn.nodes.new('ShaderNodeTexEnvironment')
env.image = bpy.data.images.load(F(O.get('hdri', 'urban_street_04*.hdr')))
mp = wn.nodes.new('ShaderNodeMapping')
tcw = wn.nodes.new('ShaderNodeTexCoord')
mp.inputs['Rotation'].default_value = (0, 0, math.radians(float(O.get('hdri_rot', 90))))
wn.links.new(tcw.outputs['Generated'], mp.inputs['Vector'])
wn.links.new(mp.outputs['Vector'], env.inputs['Vector'])
wn.links.new(env.outputs['Color'], wn.nodes['Background'].inputs['Color'])
wn.nodes['Background'].inputs['Strength'].default_value = float(O.get('sky', 1.0))
sun = bpy.data.lights.new('sun', 'SUN')
sun.energy, sun.angle, sun.color = float(O.get('sunk', 7.0)), math.radians(0.6), (1.0, 0.85, 0.66)
so = bpy.data.objects.new('sun', sun)
so.rotation_euler = (Vector((0.86, 0.3, -0.4)) * -1).to_track_quat('Z', 'Y').to_euler()  # low, from the window side, falling across the floor to the table and the rail
COL.objects.link(so)
for (at, rot) in SPOTS:
    sp = bpy.data.lights.new('spot', 'SPOT')
    sp.energy, sp.color, sp.spot_size, sp.spot_blend, sp.shadow_soft_size = float(O.get('spotk', 170)), (1.0, 0.74, 0.48), math.radians(38), 0.45, 0.03
    lo = bpy.data.objects.new('spot', sp)
    lo.location, lo.rotation_euler = at, rot
    COL.objects.link(lo)
fill = bpy.data.lights.new('fill', 'AREA')
fill.energy, fill.size, fill.size_y, fill.color = float(O.get('fillk', 160)), 4.0, 8.0, (1.0, 0.86, 0.7)
fo = bpy.data.objects.new('fill', fill)
fo.location = (3.3, 5.5, H - 0.08)
COL.objects.link(fo)

# ------------------------------------------------------------------ camera and render
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
COL.objects.link(cam)
S.camera = cam
cam.data.lens = float(O.get('lens', 20))
pc = Vector(tuple(map(float, O.get('cam', '4.45,1.25,1.62').split(','))))
pl = Vector(tuple(map(float, O.get('look', '3.3,11,1.15').split(','))))
cam.location = pc
cam.rotation_euler = (pl - pc).to_track_quat('-Z', 'Y').to_euler()
S.cycles.samples = int(O.get('samples', 96))
S.cycles.use_denoising = True
S.cycles.max_bounces = 6
S.render.resolution_x, S.render.resolution_y = (int(v) for v in O.get('size', '1366x768').split('x'))
S.view_settings.view_transform = 'AgX'
S.view_settings.look = 'AgX - Medium High Contrast'
S.view_settings.exposure = float(O.get('exposure', 1.2))
S.render.filepath = O.get('out', '/tmp/shop.png')
import json  # noqa: E402
json.dump({'frame': 'set: x across from the window wall, y in from the shopfront, z up; metres', 'room': {'W': W, 'L': L, 'H': H, 'door': DOOR},
           'slots': SLOTS}, open(os.path.splitext(S.render.filepath)[0] + '-slots.json', 'w'), indent=1)
print('SLOTS', len(SLOTS))
if O.get('export'):
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import shop_export  # noqa: E402
    shop_export.run(O, SPOTS)
    raise SystemExit(0)
if O.get('blend'):
    bpy.ops.wm.save_as_mainfile(filepath=O['blend'])
bpy.ops.render.render(write_still=True)
print('SHOT', S.render.filepath, len(bpy.data.objects), 'objects')
