"""LIFE · Ussishkin — shared Blender helpers: the plan, the bowl frame, a mesh accumulator per atlas, the materials.

The bowl's frame (plan.json): u along the court (E2 -, E1 +), v across it (S2 -, S1 +), y up, metres.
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

    def quad_to(self, pts, toward, paint):
        """a flat face through bowl points, wound so it looks along `toward` (a bowl direction)"""
        a, b, c = (pts[0], pts[1], pts[2])
        e, f = [b[i] - a[i] for i in range(3)], [c[i] - a[i] for i in range(3)]
        n = (e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0])
        self.poly(pts if sum(n[i] * toward[i] for i in range(3)) >= 0 else pts[::-1], paint)

    def wall(self, a, b, y0, y1, paint, inward, off=0.0):
        """an upright panel from (u,v) a to b between two heights (each a number or a pair for a and b); `inward` is a
        (u,v) point on the side it is seen from; `off` lifts it off the wall toward that side"""
        du, dv = b[0] - a[0], b[1] - a[1]
        L = math.hypot(du, dv)
        nu, nv = -dv / L, du / L
        if (inward[0] - a[0]) * nu + (inward[1] - a[1]) * nv < 0:
            nu, nv = -nu, -nv
        lo = y0 if isinstance(y0, tuple) else (y0, y0)
        hi = y1 if isinstance(y1, tuple) else (y1, y1)
        A, B = (a[0] + nu * off, a[1] + nv * off), (b[0] + nu * off, b[1] + nv * off)
        self.quad_to([(A[0], lo[0], A[1]), (B[0], lo[1], B[1]), (B[0], hi[1], B[1]), (A[0], hi[0], A[1])], (nu, 0, nv), paint)

    def slab(self, a, b, y0, y1, depth, paint, inward, skip_back=True):
        """a box standing on the wall a-b, `depth` proud of it toward `inward`"""
        du, dv = b[0] - a[0], b[1] - a[1]
        L = math.hypot(du, dv)
        nu, nv = -dv / L, du / L
        if (inward[0] - a[0]) * nu + (inward[1] - a[1]) * nv < 0:
            nu, nv = -nu, -nv
        c, d = (a[0] + nu * depth, a[1] + nv * depth), (b[0] + nu * depth, b[1] + nv * depth)
        self.wall(a, b, y0, y1, paint, inward, depth)
        for p, q, s in ((a, c, -1), (b, d, 1)):
            self.quad_to([(p[0], y0, p[1]), (q[0], y0, q[1]), (q[0], y1, q[1]), (p[0], y1, p[1])], (s * du, 0, s * dv), paint)
        for y, s in ((y0, -1), (y1, 1)):
            self.quad_to([(a[0], y, a[1]), (b[0], y, b[1]), (d[0], y, d[1]), (c[0], y, c[1])], (0, s, 0), paint)
        if not skip_back:
            self.wall(a, b, y0, y1, paint, (a[0] - nu, a[1] - nv))

    def cone(self, u, v, y0, y1, r0, r1, paint, n=10, caps=(False, False)):
        """an upright round body: radius r0 at y0, r1 at y1"""
        ring = lambda r, y: [(u + r * math.cos(2 * math.pi * k / n), y, v + r * math.sin(2 * math.pi * k / n)) for k in range(n)]
        a, b = ring(r0, y0), ring(r1, y1)
        for k in range(n):
            j = (k + 1) % n
            m = 2 * math.pi * (k + .5) / n
            pts = [a[k], a[j], b[j], b[k]] if r1 > 1e-4 else [a[k], a[j], b[k]]
            self.quad_to(pts, (math.cos(m), 0.01, math.sin(m)), paint)
        if caps[0]:
            self.quad_to(a, (0, -1, 0), paint)
        if caps[1]:
            self.quad_to(b, (0, 1, 0), paint)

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
    'white-wall': ('#e8e6e1', 'joints'),
    'green-rib': ('#47614a', 'ribs'),
    'green-rib-ext': ('#3e7a4c', 'ribs'),
    'green-roof-ext': ('#3c6e48', 'ribs-h'),
    'roof-under': ('#d6d4cf', 'ribs-h'),
    'purlin': ('#6b2a2c', 'none'),
    'concrete-riser': ('#6d6763', 'grain'),
    'concrete-tread': ('#8f8984', 'grain'),
    'aisle-tread': ('#4b322f', 'grain'),
    'nosing': ('#b2aca3', 'none'),
    'stand-end': ('#a8a29c', 'grain'),
    'corridor': ('#dcd8d0', 'render'),
    'corridor-floor': ('#8e2a2d', 'none'),
    'corridor-skirt': ('#3a3231', 'none'),
    'aisle-light': ('#b3aca4', 'grain'),
    'door-blue': ('#1f74a8', 'joints'),
    'green-dark': ('#34443a', 'ribs'),
    'pane-lit': ('#aeb2a8', 'none'),
    'cloth-green': ('#1f8a4c', 'grain'),
    'tube': ('#f6f8f8', 'none'),
    'pad-white': ('#e8e6e1', 'none'),
    'curtain': ('#dfd8d0', 'grain'),
    'notice': ('#cfdbe4', 'none'),
    'bin-blue': ('#27508f', 'none'),
    'pane-grey': ('#7d8580', 'none'),
    'ad-light': ('#d5d8d8', 'none'),
    'ad-slate': ('#7f93a8', 'none'),
    'ad-ink': ('#3d4a5e', 'none'),
    'pilaster': ('#b5a698', 'render'),
    'roof-pale-ext': ('#a9b8a6', 'ribs-h'),
    'shutter': ('#8b8d8c', 'joints'),
    'steel': ('#ececec', 'none'),          # tinted at run time (Hapoel: the hall's red)
    'fixture-dark': ('#2a2b30', 'none'),
    'fixture-grey': ('#8a8a8c', 'none'),
    'door-white': ('#d9d6cf', 'joints'),
    'bun': ('#a8643a', 'none'), 'patty': ('#4a2a1e', 'none'), 'lettuce': ('#4f8a4a', 'none'), 'steel-dull': ('#a8232d', 'none'),
    'door-red': ('#a8232d', 'joints'),
    'pale-render': ('#c9b8a8', 'render'),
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
