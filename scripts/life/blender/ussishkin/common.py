"""LIFE · Ussishkin — shared Blender helpers: the plan, the bowl frame, a mesh accumulator per atlas, the materials.

The bowl's frame (plan.json): u along the court (E2 -, E1 +), v across it (S1 -, S2 +), y up, metres.
Blender is Z-up, so a bowl point (u, y, v) is Blender (u, -v, y); the glTF exporter turns Blender's Z-up into
glTF's Y-up as (x, z, -y), which lands back on (u, y, v): the GLB is in the bowl's frame, as the game builds it.
"""
import json, math, pathlib
import bpy

HERE = pathlib.Path(__file__).resolve().parent
PLAN = json.loads((HERE / 'plan.json').read_text())
SH, ST, FX, HALL = PLAN['shell'], PLAN['stands'], PLAN['fixtures'], PLAN['hall']


def P(u, y, v):
    """bowl (u, y, v) -> Blender (x, y, z)"""
    return (u, -v, y)


class Acc:
    """Faces for one atlas (one object, one exported material). Each face carries a paint name for the bake."""

    def __init__(self, name):
        self.name, self.verts, self.faces, self.paint = name, [], [], []

    def face(self, pts, paint):
        i = len(self.verts)
        self.verts += [tuple(p) for p in pts]
        self.faces.append(tuple(range(i, i + len(pts))))
        self.paint.append(paint)

    def quad(self, a, b, c, d, paint):
        """four bowl points, counter-clockwise seen from the side the face looks to"""
        self.face([P(*a), P(*b), P(*c), P(*d)], paint)

    def poly(self, pts, paint):
        self.face([P(*p) for p in pts], paint)

    def box(self, u0, u1, y0, y1, v0, v1, paint, skip=()):
        """an axis box in the bowl's frame; `skip` drops faces nobody sees ('-u','+u','-y','+y','-v','+v')"""
        x0, x1, Y0, Y1, z0, z1 = u0, u1, -v1, -v0, y0, y1
        c = [(x0, Y0, z0), (x1, Y0, z0), (x1, Y1, z0), (x0, Y1, z0), (x0, Y0, z1), (x1, Y0, z1), (x1, Y1, z1), (x0, Y1, z1)]
        sides = {'-y': (0, 3, 2, 1), '+y': (4, 5, 6, 7), '+v': (0, 1, 5, 4), '-v': (2, 3, 7, 6), '-u': (3, 0, 4, 7), '+u': (1, 2, 6, 5)}
        for k, f in sides.items():
            if k in skip:
                continue
            self.face([c[j] for j in f], paint)

    def beam(self, a, b, w, d, paint, up=(0, 1, 0)):
        """a square-ish member from bowl point a to b, w wide (sideways), d deep (along `up`)"""
        A, Bp = P(*a), P(*b)
        ax = [Bp[i] - A[i] for i in range(3)]
        L = math.sqrt(sum(x * x for x in ax))
        if L < 1e-6:
            return
        ax = [x / L for x in ax]
        U = P(*up)
        side = [ax[1] * U[2] - ax[2] * U[1], ax[2] * U[0] - ax[0] * U[2], ax[0] * U[1] - ax[1] * U[0]]
        sl = math.sqrt(sum(x * x for x in side))
        if sl < 1e-6:
            side = [1, 0, 0] if abs(ax[0]) < .9 else [0, 1, 0]
            sl = 1
        side = [x / sl * w / 2 for x in side]
        upv = [side[1] * ax[2] - side[2] * ax[1], side[2] * ax[0] - side[0] * ax[2], side[0] * ax[1] - side[1] * ax[0]]
        ul = math.sqrt(sum(x * x for x in upv))
        upv = [x / ul * d / 2 for x in upv]
        def pt(base, s, t):
            return tuple(base[i] + s * side[i] + t * upv[i] for i in range(3))
        c = [pt(A, -1, -1), pt(A, 1, -1), pt(A, 1, 1), pt(A, -1, 1), pt(Bp, -1, -1), pt(Bp, 1, -1), pt(Bp, 1, 1), pt(Bp, -1, 1)]
        for f in ((0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)):
            self.face([c[j] for j in f], paint)

    def build(self, collection):
        me = bpy.data.meshes.new(self.name)
        me.from_pydata(self.verts, [], self.faces)
        me.validate()
        ob = bpy.data.objects.new(self.name, me)
        collection.objects.link(ob)
        names = sorted(set(self.paint))
        for n in names:
            me.materials.append(paint_material(n))
        idx = {n: i for i, n in enumerate(names)}
        for poly, p in zip(me.polygons, self.paint):
            poly.material_index = idx[p]
        bpy.context.view_layer.objects.active = ob
        ob.select_set(True)
        bpy.ops.object.mode_set(mode='EDIT')
        bpy.ops.mesh.select_all(action='SELECT')
        bpy.ops.mesh.remove_doubles(threshold=0.0005)
        bpy.ops.object.mode_set(mode='OBJECT')
        ob.select_set(False)
        return ob


# ---- paints: what each surface is (colour, roughness, relief) -- used for the bake and the reference renders ----
# Colours are sRGB hex, chosen against the reference stills, none in the yellow band (rule 8 / lib/isYellow.ts).
PAINT = {
    'floor-slab': ('#5b5552', 'none'),
    'white-wall': ('#e4e1da', 'joints'),
    'green-rib': ('#3f5f45', 'ribs'),
    'green-rib-ext': ('#3e7a4c', 'ribs'),
    'green-roof-ext': ('#3c6e48', 'ribs-h'),
    'roof-under': ('#d6d4cf', 'ribs-h'),
    'purlin': ('#77736f', 'none'),
    'concrete-riser': ('#6d6763', 'grain'),
    'concrete-tread': ('#8f8984', 'grain'),
    'aisle-tread': ('#3d3a3b', 'grain'),
    'nosing': ('#b2aca3', 'none'),
    'stand-end': ('#a8a29c', 'grain'),
    'corridor': ('#cfc9c0', 'joints'),
    'steel': ('#ececec', 'none'),          # tinted at run time (Hapoel: the hall's red)
    'fixture-dark': ('#2a2b30', 'none'),
    'fixture-grey': ('#8a8a8c', 'none'),
    'door-white': ('#d9d6cf', 'joints'),
    'door-red': ('#a8232d', 'joints'),
    'pale-render': ('#cbbfb2', 'render'),
    'gable-white': ('#dcd9d2', 'joints'),
    'sign-blue': ('#2d4f9a', 'none'),
    'glass-dark': ('#2a3236', 'none'),
    'billboard-frame': ('#5d5f61', 'none'),
    'poster-frame': ('#3b3c40', 'none'),
    # not baked: set at run time
    'glass': ('#c7e4ea', 'none'), 'window': ('#f4f6f2', 'none'), 'skin-billboard': ('#9aa3ad', 'none'),
}


def srgb(hexs):
    h = hexs.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c] + [1]


def paint_material(name):
    m = bpy.data.materials.get('paint:' + name)
    if m:
        return m
    col, relief = PAINT[name]
    m = bpy.data.materials.new('paint:' + name)
    m.use_nodes = True
    nt = m.node_tree
    bsdf = nt.nodes['Principled BSDF']
    bsdf.inputs['Roughness'].default_value = 0.4 if name in ('steel', 'glass', 'window') else 0.85
    base = srgb(col)
    tex = nt.nodes.new('ShaderNodeTexCoord')
    if relief == 'none':
        bsdf.inputs['Base Color'].default_value = base
        return m
    # a small value variation so a wall is not a flat card (no image, all procedural)
    noise = nt.nodes.new('ShaderNodeTexNoise'); noise.inputs['Scale'].default_value = 1.7; noise.inputs['Detail'].default_value = 6
    nt.links.new(tex.outputs['Object'], noise.inputs['Vector'])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    dark = [c * 0.86 for c in base[:3]] + [1]; light = [min(1, c * 1.08) for c in base[:3]] + [1]
    ramp.color_ramp.elements[0].color = dark; ramp.color_ramp.elements[1].color = light
    nt.links.new(noise.outputs['Fac'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], bsdf.inputs['Base Color'])
    bump = nt.nodes.new('ShaderNodeBump'); bump.inputs['Distance'].default_value = 0.02
    if relief in ('ribs', 'ribs-h'):
        # trapezoidal sheet ribs, 0.2 m pitch: vertical on walls, along the slope on roofs
        sep = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tex.outputs['Object'], sep.inputs['Vector'])
        wave = nt.nodes.new('ShaderNodeTexWave'); wave.wave_type = 'BANDS'; wave.wave_profile = 'SAW'
        wave.inputs['Scale'].default_value = 0.0
        mul = nt.nodes.new('ShaderNodeMath'); mul.operation = 'MULTIPLY'; mul.inputs[1].default_value = 5.0
        add = nt.nodes.new('ShaderNodeMath'); add.operation = 'ADD'
        nt.links.new(sep.outputs['X'], add.inputs[0]); nt.links.new(sep.outputs['Y'], add.inputs[1])
        if relief == 'ribs-h':
            nt.links.new(sep.outputs['X'], mul.inputs[0])
        else:
            nt.links.new(add.outputs[0], mul.inputs[0])
        frac = nt.nodes.new('ShaderNodeMath'); frac.operation = 'FRACT'; nt.links.new(mul.outputs[0], frac.inputs[0])
        tri = nt.nodes.new('ShaderNodeMath'); tri.operation = 'PINGPONG'; tri.inputs[1].default_value = 0.5
        nt.links.new(frac.outputs[0], tri.inputs[0])
        clamp = nt.nodes.new('ShaderNodeMapRange'); clamp.inputs['From Min'].default_value = 0.12; clamp.inputs['From Max'].default_value = 0.38
        nt.links.new(tri.outputs[0], clamp.inputs['Value'])
        nt.links.new(clamp.outputs['Result'], bump.inputs['Height'])
        bump.inputs['Strength'].default_value = 0.9
    elif relief in ('joints', 'render', 'grain'):
        bump.inputs['Strength'].default_value = 0.25 if relief != 'joints' else 0.35
        if relief == 'joints':
            sep = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(tex.outputs['Object'], sep.inputs['Vector'])
            mul = nt.nodes.new('ShaderNodeMath'); mul.operation = 'MULTIPLY'; mul.inputs[1].default_value = 1 / 1.2
            nt.links.new(sep.outputs['Z'], mul.inputs[0])
            frac = nt.nodes.new('ShaderNodeMath'); frac.operation = 'FRACT'; nt.links.new(mul.outputs[0], frac.inputs[0])
            step = nt.nodes.new('ShaderNodeMath'); step.operation = 'GREATER_THAN'; step.inputs[1].default_value = 0.025
            nt.links.new(frac.outputs[0], step.inputs[0]); nt.links.new(step.outputs[0], bump.inputs['Height'])
        else:
            n2 = nt.nodes.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = 40 if relief == 'grain' else 18
            nt.links.new(tex.outputs['Object'], n2.inputs['Vector']); nt.links.new(n2.outputs['Fac'], bump.inputs['Height'])
    nt.links.new(bump.outputs['Normal'], bsdf.inputs['Normal'])
    return m


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.unit_settings.system = 'METRIC'
    return sc
