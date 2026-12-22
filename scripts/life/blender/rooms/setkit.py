"""LIFE · the helpers every room set shares (materials, boxes, cylinders, planes, concrete, framed pictures, the light
and the export hook). A set script does `from setkit import *` after `setkit.begin()`; shop_set.py still carries its own
copy of these (it was the first set) and moves onto this module when it is next touched."""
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


J = os.path.join


def F(stem):
    """a source in the assets folder by its name's stem, at the best resolution there (`Bricks059_*_Color.jpg`)"""
    import glob
    hits = sorted(glob.glob(J(AS, '**', stem), recursive=True), key=lambda f: ('4K' in f or '4k' in f, '2K' in f or '2k' in f))
    if not hits:
        raise SystemExit(f'missing source {stem} in {AS}')
    return hits[-1]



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


def framed(name, x, y, z, w, h, path, yaw):
    fr = box(name, -w / 2, w / 2, -0.015, 0.015, -h / 2, h / 2, MATS['frame'], bevel=0.004)
    fr.location, fr.rotation_euler = (x, y, z), (0, 0, yaw)
    m = img_mat('pic.' + os.path.basename(path), path, rough=0.4)
    mount = box(name + '.mount', -w / 2 + 0.03, w / 2 - 0.03, -0.018, -0.015, -h / 2 + 0.03, h / 2 - 0.03, MATS['whitewall'])
    mount.parent = fr
    pic = plane(name + '.pic', w - 0.11, h - 0.11, m, (0, -0.0195, 0), (math.pi / 2, 0, 0))
    pic.parent = fr
    return fr
