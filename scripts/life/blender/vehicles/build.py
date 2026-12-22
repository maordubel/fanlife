"""
LIFE · the street's vehicles and kerb pieces, built and baked in Blender (owner, 21.12.2026: a realistic graphics
upgrade with Blender, inside the phone's budget).

Everything here is made from code: no downloaded model, no brand, no badge. Each vehicle is a loft of cross-sections
along its length (the silhouette of its decade), with wheel arches cut by the stations; each kerb piece is a few
boxes and prisms. Realism comes from a bake, not from triangles: a detailed "high" copy (bevelled edges, lamps,
grilles, chrome, door seams, glass) is baked onto the low mesh's atlas, which carries

  albedo   RGB  colour with the baked ambient occlusion multiplied in; A  = 1 - second-paint mask (a bus stripe)
  orm      R    1 = paint (the instance's colour), 0.5 = glass lit from inside at night, 0 = everything else
           G    roughness   B  metalness
  normal   tangent space, from the high copy

so one material draws every car of a street in one call, each car in its own paint (instanceColor).

  blender -b --factory-startup --python scripts/life/blender/vehicles/build.py -- --out <dir> [--quick] [--nobake]

Writes <dir>/vehicles.glb, <dir>/props.glb (geometry only: positions, normals, uv) and <dir>/<pack>-{albedo,orm,normal}.png
at 1024 px, plus <dir>/stats.json (triangles per node). `pack.mjs` then compresses them into public/life/vehicles/.
Coordinates are written in the game's frame: x across, y up, z forward (a vehicle's nose and a piece's front at +z).
"""
import bpy, bmesh, math, sys, os, json
from mathutils import Vector
import numpy as np

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
def arg(name, default=None):
    return argv[argv.index(name) + 1] if name in argv else default
OUT = os.path.abspath(arg('--out', '/tmp/life-vehicles'))
QUICK = '--quick' in argv
NOBAKE = '--nobake' in argv
RES = 256 if QUICK else 1024
os.makedirs(OUT, exist_ok=True)

def B(x, y, z):
    """the game's frame (x across, y up, z forward) to Blender's (z up); the glTF exporter's +Y-up turns it back"""
    return Vector((x, -z, y))

# ─────────────────────────── materials of the bake sources ───────────────────────────
# name: (linear base colour, roughness, metalness, orm R (paint=1, glow=.5), second paint)
MATS = {
    'paint':    ((0.80, 0.80, 0.80), 0.30, 0.00, 1.0, 0),
    'paintdim': ((0.62, 0.62, 0.62), 0.45, 0.00, 1.0, 0),   # a panel seam's shadow, still paint
    'stripe':   ((0.80, 0.80, 0.80), 0.34, 0.00, 0.0, 1),
    'glass':    ((0.030, 0.038, 0.046), 0.05, 0.00, 0.0, 0),
    'glow':     ((0.030, 0.038, 0.046), 0.06, 0.00, 0.5, 0),
    'chrome':   ((0.62, 0.63, 0.64), 0.16, 1.00, 0.0, 0),
    'rubber':   ((0.022, 0.022, 0.024), 0.80, 0.00, 0.0, 0),
    'tyre':     ((0.018, 0.018, 0.020), 0.92, 0.00, 0.0, 0),
    'rim':      ((0.40, 0.41, 0.43), 0.38, 0.85, 0.0, 0),
    'trim':     ((0.030, 0.031, 0.034), 0.55, 0.00, 0.0, 0),
    'lamp':     ((0.70, 0.70, 0.68), 0.08, 0.40, 0.0, 0),
    'lens':     ((0.70, 0.70, 0.70), 0.12, 0.00, 0.0, 1),       # a tail lens: the second paint, so the game tints it
                                                                # red only where the club's picture may show red
    'plate':    ((0.72, 0.72, 0.70), 0.40, 0.10, 0.0, 0),       # a plain plate: never Israel's yellow, never a number
    'steel':    ((0.10, 0.105, 0.11), 0.42, 0.75, 0.0, 0),      # painted cast iron, galvanised poles
    'galv':     ((0.30, 0.31, 0.32), 0.48, 0.80, 0.0, 0),
    'concrete': ((0.36, 0.35, 0.33), 0.90, 0.00, 0.0, 0),
    'roofing':  ((0.08, 0.085, 0.09), 0.70, 0.30, 0.0, 0),
    'wood':     ((0.22, 0.13, 0.07), 0.70, 0.00, 0.0, 0),
    'sign':     ((0.74, 0.74, 0.72), 0.45, 0.00, 0.0, 0),
    'signblue': ((0.05, 0.05, 0.055), 0.45, 0.00, 0.0, 0),        # the stop's plate: dark, never a club's blue
}
MAT_NAMES = list(MATS)
MI = {n: i for i, n in enumerate(MAT_NAMES)}

def sky_glass(m, p):
    """glass with the day's reflection baked in (the game has no environment map): blue-grey sky toward the top and on
    glass that leans back, the dark street toward the foot. In the albedo, so it is lit and darkens with the scene's light"""
    nt = m.node_tree; geo = nt.nodes.new('ShaderNodeNewGeometry')
    pos = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(geo.outputs['Position'], pos.inputs[0])
    nrm = nt.nodes.new('ShaderNodeSeparateXYZ'); nt.links.new(geo.outputs['Normal'], nrm.inputs[0])
    h = nt.nodes.new('ShaderNodeMapRange'); h.inputs['From Min'].default_value = 0.7; h.inputs['From Max'].default_value = 2.6
    nt.links.new(pos.outputs['Z'], h.inputs['Value'])
    up = nt.nodes.new('ShaderNodeMath'); up.operation = 'MULTIPLY_ADD'; up.inputs[1].default_value = 0.55; up.inputs[2].default_value = 0.0
    nt.links.new(nrm.outputs['Z'], up.inputs[0])
    f = nt.nodes.new('ShaderNodeMath'); f.operation = 'ADD'; f.use_clamp = True
    nt.links.new(h.outputs['Result'], f.inputs[0]); nt.links.new(up.outputs['Value'], f.inputs[1])
    ramp = nt.nodes.new('ShaderNodeValToRGB'); nt.links.new(f.outputs['Value'], ramp.inputs['Fac'])
    ramp.color_ramp.elements[0].position = 0.0; ramp.color_ramp.elements[0].color = (0.075, 0.085, 0.095, 1)
    ramp.color_ramp.elements[1].position = 1.0; ramp.color_ramp.elements[1].color = (0.34, 0.39, 0.44, 1)
    mid = ramp.color_ramp.elements.new(0.55); mid.color = (0.16, 0.19, 0.22, 1)
    nt.links.new(ramp.outputs['Color'], p.inputs['Base Color'])

def make_materials():
    out = {}
    for n, (col, rough, metal, r, s) in MATS.items():
        m = bpy.data.materials.new('src_' + n); m.use_nodes = True
        p = m.node_tree.nodes['Principled BSDF']
        p.inputs['Base Color'].default_value = (*col, 1)
        p.inputs['Roughness'].default_value = rough
        p.inputs['Metallic'].default_value = metal
        p.inputs['Emission Strength'].default_value = 1.0
        if n in ('glass', 'glow'): sky_glass(m, p)
        out[n] = m
    return out

def emission_mode(mats, mode):
    """the masks are baked as emission: 'orm' (R mask, roughness, metalness) or 'second' (second paint)"""
    for n, m in mats.items():
        col, rough, metal, r, s = MATS[n]
        p = m.node_tree.nodes['Principled BSDF']
        v = (r, rough, metal) if mode == 'orm' else (s, s, s)
        p.inputs['Emission Color'].default_value = (*v, 1)

# ─────────────────────────── mesh building ───────────────────────────
class Mesh:
    """a bmesh in the game's frame, a material per face"""
    def __init__(self): self.bm = bmesh.new()
    def v(self, x, y, z): return self.bm.verts.new(B(x, y, z))
    def face(self, vs, mat):
        try:
            f = self.bm.faces.new(vs); f.material_index = MI[mat]; return f
        except ValueError:
            return None
    def box(self, cx, cy, cz, sx, sy, sz, mat, top=True, bottom=False, ry=0.0):
        c, s = math.cos(ry), math.sin(ry)
        def p(dx, dy, dz):
            return self.v(cx + dx * c + dz * s, cy + dy, cz - dx * s + dz * c)
        hx, hy, hz = sx / 2, sy / 2, sz / 2
        v = [p(-hx, -hy, -hz), p(hx, -hy, -hz), p(hx, -hy, hz), p(-hx, -hy, hz), p(-hx, hy, -hz), p(hx, hy, -hz), p(hx, hy, hz), p(-hx, hy, hz)]
        self.face([v[0], v[1], v[5], v[4]], mat); self.face([v[1], v[2], v[6], v[5]], mat)
        self.face([v[2], v[3], v[7], v[6]], mat); self.face([v[3], v[0], v[4], v[7]], mat)
        if top: self.face([v[4], v[5], v[6], v[7]], mat)
        if bottom: self.face([v[3], v[2], v[1], v[0]], mat)
    def prism(self, cx, cz, y0, y1, r0, r1, n, mat, top=True, phase=0.0, axis='y', ry=0.0):
        """an n-sided tapered prism standing on y0 (axis 'x': lying across, centred on (cx, y0..y1 as its x span))"""
        rings = []
        for (y, r) in ((y0, r0), (y1, r1)):
            ring = []
            for i in range(n):
                a = phase + 2 * math.pi * i / n
                if axis == 'y': ring.append(self.v(cx + math.cos(a) * r, y, cz + math.sin(a) * r))
                else: ring.append(self.v(y, cz + math.sin(a) * r, cx + math.cos(a) * r))   # cx = z centre, cz = y centre
            rings.append(ring)
        a, b = rings
        for i in range(n):
            j = (i + 1) % n
            self.face([a[i], a[j], b[j], b[i]] if axis == 'y' else [a[j], a[i], b[i], b[j]], mat)
        if top: self.face(list(reversed(b)) if axis != 'y' else b, mat)
        return rings
    def obj(self, name, mats):
        me = bpy.data.meshes.new(name)
        bmesh.ops.remove_doubles(self.bm, verts=self.bm.verts, dist=1e-5)
        bmesh.ops.recalc_face_normals(self.bm, faces=self.bm.faces)
        self.bm.to_mesh(me); self.bm.free()
        for n in MAT_NAMES: me.materials.append(mats[n])
        o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
        for p in me.polygons: p.use_smooth = True
        me.set_sharp_from_angle(angle=math.radians(38))
        return o

def smooth(keys, z, k):
    """a value of a profile at z: smoothstep between its keys (a body's curves without extra stations' kinks)"""
    if z <= keys[0][0]: return keys[0][1][k]
    for (z0, a), (z1, b) in zip(keys, keys[1:]):
        if z <= z1:
            t = (z - z0) / ((z1 - z0) or 1); t = t * t * (3 - 2 * t)
            return a[k] + (b[k] - a[k]) * t
    return keys[-1][1][k]

def loft(m, spec):
    """a vehicle's body: rings of 13 points (sill, rocker, lower body, shoulder, belt, roof edge, crown, and back down)
    at stations along z. spec: L, keys [(z, {yB, yR, wB, wR, b})], wheels [(z, r)], glass ranges, pillar stations."""
    keys = spec['keys']
    zs = set(round(z, 4) for z, _ in keys)
    for z0, z1, _ in spec['glass_side'] + spec['glass_top']:
        zs.add(round(z0, 4)); zs.add(round(z1, 4))
    for zc, r in spec['wheels']:
        a = r + 0.07
        # a bus's arch is big in the frame: nine stations round it, not five, so its edge is a curve, not a staircase
        ds = (-a - 0.04, -a * 0.92, -a * 0.72, -a * 0.4, 0.0, a * 0.4, a * 0.72, a * 0.92, a + 0.04) if spec.get('bus') else (-a - 0.04, -a * 0.72, 0.0, a * 0.72, a + 0.04)
        for d in ds: zs.add(round(zc + d, 4))
    for z in spec.get('extra', []): zs.add(round(z, 4))
    for zc, w in spec.get('pillars', []): zs.add(round(zc - w / 2, 4)); zs.add(round(zc + w / 2, 4))
    zs = sorted(z for z in zs if keys[0][0] - 1e-6 <= z <= keys[-1][0] + 1e-6)
    def arch(z):
        b = None
        for zc, r in spec['wheels']:
            a = r + 0.07; d = abs(z - zc)
            if d <= a + 0.045:
                h = spec['wheelY'] + math.sqrt(max(0.0, a * a - min(d, a) ** 2)) * 1.0 if d < a else smooth(keys, z, 'b') + 0.06
                b = max(b or 0, h)
        return b
    rings = []
    for z in zs:
        yB, yR, wB, wR, b0 = (smooth(keys, z, k) for k in ('yB', 'yR', 'wB', 'wR', 'b'))
        b = arch(z) or b0
        ws = wB - spec.get('tuck', 0.05)
        rock = max(b + 0.07, b0 + 0.12)
        low = max(rock + 0.04, yB - spec.get('flank', 0.30))
        sh = max(low + 0.03, yB - 0.06)
        crown = spec.get('crown', 0.035) * (1 if yR - yB > 0.25 else 0.4)
        right = [(ws, b), (wB - 0.01, rock), (wB, low), (wB, sh), (wB - 0.025, yB), (wR, yR)]
        if spec.get('cant'):   # a bus: a cream panel between the windows' head and the roof edge (the cant rail)
            right.insert(5, (wB - 0.03 + (wR - wB + 0.03) * 0.15, yR - spec['cant']))
        pts = right + [(0.0, yR + crown)] + [(-x, y) for (x, y) in reversed(right)]
        rings.append((z, [m.v(x, y, z) for (x, y) in pts]))
    def in_ranges(z0, z1, ranges):
        for a, b, mat in ranges:
            if z0 >= a - 1e-4 and z1 <= b + 1e-4: return mat
        return None
    pillar = lambda z0, z1: any(abs((z0 + z1) / 2 - zc) < w / 2 + 1e-4 for zc, w in spec.get('pillars', []))
    # the faces of one half-section, sill to crown; the other half mirrors them
    half = ['rocker', 'low', 'body', 'shoulder', 'glass'] + (['cant'] if spec.get('cant') else []) + ['roof']
    names = half + list(reversed(half))
    for (z0, r0), (z1, r1) in zip(rings, rings[1:]):
        for q, nm in enumerate(names):
            mat = 'paint'
            if nm == 'rocker': mat = spec.get('rocker', 'trim')
            side_glass = in_ranges(z0, z1, spec['glass_side'])
            top_glass = in_ranges(z0, z1, spec['glass_top'])
            if nm == 'glass' and side_glass and not pillar(z0, z1): mat = side_glass
            if nm in ('glass', 'roof') and top_glass: mat = top_glass
            if nm == 'shoulder':
                if spec.get('stripe') and in_ranges(z0, z1, [(spec['stripe'][0], spec['stripe'][1], 'stripe')]): mat = 'stripe'
            m.face([r0[q], r0[q + 1], r1[q + 1], r1[q]], mat)
    # the ends: the rear ring faces -z, the front +z
    m.face(list(reversed(rings[0][1])), spec.get('rear_mat', 'paint'))
    m.face(rings[-1][1], spec.get('front_mat', 'paint'))
    # the under-tray between the sills (seen from a low lens, and it closes the AO)
    m.face([rings[0][1][0], rings[-1][1][0], rings[-1][1][-1], rings[0][1][-1]], 'trim')
    return rings

def wheels(m, spec, seg=10):
    for zc, r in spec['wheels']:
        for sd in (-1, 1):
            x0 = sd * (spec['track'] / 2 - spec['tyreW'] / 2); x1 = sd * (spec['track'] / 2 + spec['tyreW'] / 2)
            outer, inner = [], []
            for i in range(seg):
                a = 2 * math.pi * (i + 0.5) / seg
                y, z = spec['wheelY'] + math.cos(a) * r, zc + math.sin(a) * r
                inner.append(m.v(x0, y, z)); outer.append(m.v(x1, y, z))
            for i in range(seg):
                j = (i + 1) % seg
                f = [inner[i], inner[j], outer[j], outer[i]] if sd > 0 else [inner[j], inner[i], outer[i], outer[j]]
                m.face(f, 'tyre')
            m.face(outer if sd > 0 else list(reversed(outer)), 'rim')

# ─────────────────────────── the vehicles ───────────────────────────
def K(z, yB, yR, wB, wR, b): return (z, dict(yB=yB, yR=yR, wB=wB, wR=wR, b=b))

def car_spec(kind):
    """the shapes of their decade, all generic: no maker's grille, no badge"""
    if kind == 'compact60':   # a small rounded saloon of the sixties (Athens, Tel Aviv)
        L = 3.90; h = L / 2
        keys = [K(-h, .62, .66, .70, .52, .30), K(-h + .14, .78, .86, .78, .64, .27), K(-1.30, .82, 1.00, .80, .68, .25), K(-.85, .84, 1.36, .80, .62, .24),
                K(.25, .84, 1.40, .80, .63, .24), K(.80, .83, .98, .80, .70, .25), K(h - .16, .78, .84, .78, .66, .27), K(h, .60, .64, .66, .50, .30)]
        return dict(L=L, keys=keys, wheels=[(-1.18, .29), (1.18, .29)], wheelY=.29, track=1.40, tyreW=.17, crown=.05, flank=.26,
                    glass_side=[(-1.05, .55, 'glass')], glass_top=[(.25, .80, 'glass'), (-1.30, -.85, 'glass')], pillars=[(-.22, .08)],
                    extra=[-1.6, 1.55, -.5, .5], rocker='paint', bumper='chrome', old=True)
    if kind == 'saloon80':   # a boxy three-box saloon of the seventies and eighties
        L = 4.05; h = L / 2
        keys = [K(-h, .80, .82, .80, .74, .30), K(-h + .08, .86, .90, .82, .78, .29), K(-1.30, .88, .93, .82, .78, .27), K(-.80, .89, 1.36, .82, .66, .27),
                K(.42, .89, 1.39, .82, .67, .27), K(1.02, .88, .97, .82, .76, .27), K(h - .08, .84, .88, .82, .78, .29), K(h, .78, .80, .80, .74, .30)]
        return dict(L=L, keys=keys, wheels=[(-1.22, .30), (1.23, .30)], wheelY=.30, track=1.44, tyreW=.18, crown=.025, flank=.32,
                    glass_side=[(-.80, .42, 'glass')], glass_top=[(.42, 1.02, 'glass'), (-1.30, -.80, 'glass')], pillars=[(-.16, .08)],
                    extra=[-1.7, 1.7, -.45, .1], rocker='trim', bumper='chrome', old=True)
    if kind == 'hatch80':    # a small two-box hatchback of the eighties
        L = 3.70; h = L / 2
        keys = [K(-h, .84, 1.24, .79, .64, .30), K(-h + .10, .88, 1.32, .81, .66, .28), K(-1.30, .89, 1.38, .81, .66, .27),
                K(.30, .89, 1.40, .81, .66, .27), K(.95, .87, .96, .81, .75, .27), K(h - .08, .82, .86, .80, .74, .29), K(h, .76, .78, .78, .70, .30)]
        return dict(L=L, keys=keys, wheels=[(-1.17, .29), (1.15, .29)], wheelY=.29, track=1.40, tyreW=.17, crown=.02, flank=.31,
                    glass_side=[(-1.45, .30, 'glass')], glass_top=[(.30, .95, 'glass'), (-h + .10, -1.55, 'glass')], pillars=[(-.30, .08), (-1.12, .12)],
                    extra=[-1.55, 1.55, -.6], rocker='trim', bumper='trim', old=True)
    if kind == 'saloon00':   # a rounded saloon of the nineties and two-thousands
        L = 4.35; h = L / 2
        keys = [K(-h, .76, .80, .78, .66, .32), K(-h + .14, .90, .98, .84, .74, .28), K(-1.45, .93, 1.04, .85, .74, .27), K(-.85, .94, 1.40, .85, .62, .27),
                K(.30, .93, 1.43, .85, .63, .27), K(1.10, .91, 1.02, .85, .76, .28), K(h - .18, .84, .90, .83, .72, .30), K(h, .62, .70, .72, .58, .32)]
        return dict(L=L, keys=keys, wheels=[(-1.32, .31), (1.33, .31)], wheelY=.31, track=1.48, tyreW=.20, crown=.05, flank=.30,
                    glass_side=[(-1.05, .55, 'glass')], glass_top=[(.30, 1.10, 'glass'), (-1.45, -.85, 'glass')], pillars=[(-.28, .10)],
                    extra=[-1.85, 1.85, -1.1, .75, -.4], rocker='trim', bumper='paint', old=False)
    if kind == 'hatch00':    # a rounded small hatchback of the nineties and two-thousands
        L = 3.95; h = L / 2
        keys = [K(-h, .86, 1.20, .79, .58, .30), K(-h + .12, .92, 1.36, .83, .64, .28), K(-1.30, .93, 1.45, .84, .64, .27),
                K(.20, .93, 1.47, .84, .64, .27), K(1.00, .90, 1.00, .84, .74, .28), K(h - .16, .82, .88, .82, .70, .30), K(h, .66, .72, .74, .60, .32)]
        return dict(L=L, keys=keys, wheels=[(-1.22, .30), (1.24, .30)], wheelY=.30, track=1.46, tyreW=.19, crown=.05, flank=.30,
                    glass_side=[(-1.50, .55, 'glass')], glass_top=[(.20, 1.00, 'glass'), (-h + .12, -1.55, 'glass')], pillars=[(-.40, .10), (-1.20, .14)],
                    extra=[-1.6, 1.6, -.7, .6], rocker='trim', bumper='paint', old=False)
    if kind == 'van':        # a small panel van (the grocer's, the plumber's)
        L = 4.05; h = L / 2
        keys = [K(-h, 1.00, 1.86, .82, .76, .32), K(-h + .06, 1.00, 1.92, .84, .78, .30), K(.70, 1.00, 1.94, .84, .78, .30),
                K(1.30, .98, 1.62, .84, .76, .30), K(1.72, .92, 1.05, .84, .78, .30), K(h - .06, .86, .94, .83, .76, .31), K(h, .80, .86, .80, .72, .32)]
        return dict(L=L, keys=keys, wheels=[(-1.30, .30), (1.30, .30)], wheelY=.30, track=1.46, tyreW=.18, crown=.03, flank=.50,
                    glass_side=[(.70, 1.30, 'glass')], glass_top=[(1.30, 1.72, 'glass')], pillars=[],
                    extra=[-1.2, -.3, .3, 1.5], rocker='trim', bumper='trim', old=False)
    raise ValueError(kind)

def bus_spec(kind):
    L = 11.4; h = L / 2
    if kind == 'bus60':       # rounded ends, split windscreen (the sixties to the late seventies)
        keys = [K(-h, 1.36, 2.62, 1.12, .95, .38), K(-h + .30, 1.40, 2.86, 1.22, 1.06, .36), K(h - .35, 1.40, 2.88, 1.24, 1.07, .36), K(h, 1.36, 2.66, 1.14, .96, .38)]
        stripe = (-h, h)
    else:                     # 'bus90' and 'trolley': square ends, one big windscreen
        keys = [K(-h, 1.43, 2.90, 1.22, 1.14, .36), K(-h + .08, 1.45, 2.96, 1.25, 1.18, .34), K(h - .08, 1.45, 2.96, 1.25, 1.18, .34), K(h, 1.43, 2.92, 1.22, 1.14, .36)]
        stripe = (-h, h)
    return dict(L=L, keys=keys, wheels=[(-3.75, .50), (3.55, .50)], wheelY=.50, track=2.12, tyreW=.30, crown=.04, flank=.42, tuck=.03,
                glass_side=[(-h + .45, h - .50, 'glow')], glass_top=[], pillars=[(z, .14) for z in np.linspace(-h + 1.3, h - 1.6, 7)],
                extra=list(np.linspace(-h + .45, h - .5, 9)), rocker='trim', stripe=stripe, bus=True, cant=.44 if kind == 'bus60' else .48, split=kind == 'bus60', front_mat='paint', rear_mat='paint')

# ─── the high copies' details (they exist only to be baked) ───
def end_details(m, spec, front):
    """lamps, grille, bumper and plate on an end face (car ends are near-flat caps at ±L/2)"""
    s = 1 if front else -1
    zf = s * spec['L'] / 2 + s * 0.006
    keys = spec['keys']; k = keys[-1][1] if front else keys[0][1]
    yB, wB, b = k['yB'], k['wB'], k['b']
    old = spec.get('old')
    bumper = spec.get('bumper', 'trim')
    # bumper bar across the bottom of the end
    m.box(0, b + 0.10, zf, wB * 1.9, 0.12 if old else 0.18, 0.016 if spec.get('bus') else 0.04, bumper)
    if front:
        if spec.get('bus'):
            yR = k['yR']
            m.box(0, (yB - 0.05 + yR - 0.42) / 2, zf, wB * 1.84, yR - 0.42 - (yB - 0.05), 0.02, 'glass')   # the windscreen
            if spec.get('split'): m.box(0, (yB + yR - 0.47) / 2, zf + 0.01, 0.08, yR - 0.42 - yB, 0.02, 'paint')
            for sd in (-1, 1): m.box(sd * wB * 0.74, b + 0.42, zf, 0.30, 0.16, 0.02, 'lamp')
            m.box(0, b + 0.40, zf, wB * 0.9, 0.22, 0.02, 'trim')
        else:
            gw = wB * (0.9 if old else 0.75)
            m.box(0, b + 0.30, zf, gw, 0.14 if not old else 0.18, 0.02, 'trim')
            for i in range(7 if old else 4):
                m.box(0, b + 0.24 + i * (0.022 if old else 0.035), zf + 0.008, gw * 0.96, 0.006, 0.01, 'chrome' if old else 'rubber')
            for sd in (-1, 1):
                if old and spec.get('compact'):
                    pass
                if old: m.prism(sd * wB * 0.68, zf, 0, 0.012, 0.085, 0.085, 12, 'lamp', axis='x') if False else m.box(sd * wB * 0.70, b + 0.31, zf + 0.004, 0.18, 0.15, 0.02, 'lamp')
                else: m.box(sd * wB * 0.70, b + 0.33, zf + 0.004, 0.30, 0.12, 0.02, 'lamp')
        m.box(0, b + 0.10, zf + s * 0.03, 0.42, 0.10, 0.01, 'plate')
    else:
        if spec.get('bus'):
            m.box(0, k['yR'] - 0.75, zf, wB * 1.4, 0.7, 0.02, 'glass')                     # the rear window
        for sd in (-1, 1):
            m.box(sd * wB * 0.72, b + 0.34, zf, 0.26 if old else 0.34, 0.13, 0.02, 'trim' if spec.get('bus') else 'lens')
        m.box(0, b + 0.28, zf + s * 0.02, 0.42, 0.10, 0.01, 'plate')

def side_details(m, spec):
    """door seams, handles, a mirror, a chrome strip; on a bus the doors and the windows' pillars"""
    keys = spec['keys']
    def at(z, k): return smooth(keys, z, k)
    for sd in (-1, 1):
        if spec.get('bus'):
            h = spec['L'] / 2
            for zc in (h - 1.05, -0.4):  # the doors: front by the driver, one in the middle
                w = at(zc, 'wB') + 0.004
                m.box(sd * w, 1.45, zc, 0.01, 2.2, 1.05, 'trim') if sd > 0 else m.box(sd * w, 1.45, zc, 0.01, 2.2, 1.05, 'paint')
                if sd > 0:
                    m.box(sd * (w + 0.003), 1.75, zc - 0.25, 0.01, 1.2, 0.42, 'glass'); m.box(sd * (w + 0.003), 1.75, zc + 0.25, 0.01, 1.2, 0.42, 'glass')
            # a destination board over the windscreen
            m.box(0, at(h, 'yR') - 0.18, h + 0.01, 1.6, 0.26, 0.02, 'glow')
            continue
        for zc in spec.get('doors', []):
            w = at(zc, 'wB') + 0.003; yB = at(zc, 'yB')
            m.box(sd * w, (yB + 0.28) / 2 + 0.18, zc, 0.008, yB - 0.18, 0.012, 'trim')
            m.box(sd * (w + 0.004), yB - 0.06, zc - 0.18, 0.012, 0.03, 0.13, 'chrome')
        if spec.get('old'):
            z0, z1 = -spec['L'] / 2 + 0.2, spec['L'] / 2 - 0.2
            m.box(sd * (at(0, 'wB') + 0.004), at(0, 'yB') - 0.16, 0, 0.008, 0.025, z1 - z0, 'chrome')
        # a mirror at the windscreen's foot
        zs = spec['glass_top'][0][0] + 0.12 if spec['glass_top'] else 0
        m.box(sd * (at(zs, 'wB') + 0.06), at(zs, 'yB') + 0.10, zs, 0.10, 0.08, 0.05, 'trim')

def arch_liners(m, spec):
    """the dark wheel well behind each arch (bake source only): a ray from the low arch's edge that slips past the bevelled
    body meets the liner, not the rim or the far body, so the arch's edge reads as shadow, not a jagged pale fringe"""
    for zc, r in spec['wheels']:
        a = r + 0.07; wB = smooth(spec['keys'], zc, 'wB')
        for sd in (-1, 1):
            m.box(sd * (wB - 0.10), spec['wheelY'] + a * 0.5, zc, 0.02, a * 1.6, 2 * a + 0.12, 'trim')
            m.box(sd * (wB - 0.06), spec['wheelY'] + a + 0.02, zc, 0.10, 0.02, 2 * a + 0.12, 'trim')
        if spec.get('bus'):
            # the arch's black rubber surround, a ribbon just proud of the body: what the low arch's sloped band is baked from
            # (it read as a pale jagged fringe where the cage's rays met the bevelled paint)
            n = 18; wB = smooth(spec['keys'], zc, 'wB') + 0.006; ra, rb = a - 0.03, a + 0.12
            for sd in (-1, 1):
                inner, outer = [], []
                for i in range(n + 1):
                    t = math.pi * i / n
                    inner.append(m.v(sd * wB, spec['wheelY'] + math.sin(t) * ra, zc - math.cos(t) * ra))
                    outer.append(m.v(sd * wB, spec['wheelY'] + math.sin(t) * rb, zc - math.cos(t) * rb))
                for i in range(n):
                    m.face([inner[i], inner[i + 1], outer[i + 1], outer[i]] if sd > 0 else [inner[i + 1], inner[i], outer[i], outer[i + 1]], 'rubber')

def wheel_details(m, spec):
    for zc, r in spec['wheels']:
        for sd in (-1, 1):
            x = sd * (spec['track'] / 2 + spec['tyreW'] / 2 + 0.004)
            for i in range(5):
                a = 2 * math.pi * i / 5
                m.box(x, spec['wheelY'] + math.cos(a) * r * 0.38, zc + math.sin(a) * r * 0.38, 0.01, r * 0.22, r * 0.12, 'trim')
            m.box(x, spec['wheelY'], zc, 0.012, r * 0.2, r * 0.2, 'chrome')

def car_doors(kind):
    return {'compact60': [0.30, -0.95], 'saloon80': [0.45, -0.16, -0.82], 'hatch80': [0.32, -0.5], 'saloon00': [0.55, -0.28, -1.08],
            'hatch00': [0.45, -0.40], 'van': [0.72, 1.3]}.get(kind, [])

def trolley_poles(m, spec):
    """the trolleybus's two collector poles, laid back along the roof to the wire; and the gear on the roof"""
    yR = smooth(spec['keys'], 0, 'yR')
    m.box(0, yR + 0.12, 0.6, 1.2, 0.22, 2.2, 'roofing')
    for sd in (-0.28, 0.28):
        pole_len = 5.3; a = math.radians(14)
        m.box(sd, yR + 0.24, -0.4, 0.10, 0.10, 0.30, 'steel')
        # the pole as a thin box tilted up toward the back (built as a prism along its length)
        n = 4; r = 0.025
        z0, y0 = -0.4, yR + 0.30; z1, y1 = -0.4 - math.cos(a) * pole_len, yR + 0.30 + math.sin(a) * pole_len
        ring0 = [m.v(sd + math.cos(t) * r, y0 + math.sin(t) * r, z0) for t in [2 * math.pi * i / n for i in range(n)]]
        ring1 = [m.v(sd + math.cos(t) * r, y1 + math.sin(t) * r, z1) for t in [2 * math.pi * i / n for i in range(n)]]
        for i in range(n):
            j = (i + 1) % n; m.face([ring0[i], ring1[i], ring1[j], ring0[j]], 'steel')

def build_vehicle(name, spec, mats, kind):
    low = Mesh(); loft(low, spec); wheels(low, spec, seg=12 if spec.get('bus') else 10)
    if kind == 'trolley': trolley_poles(low, spec)
    lo = low.obj(name, mats)
    hi = Mesh(); loft(hi, spec); wheels(hi, spec, seg=24)
    if kind == 'trolley': trolley_poles(hi, spec)
    spec['doors'] = car_doors(kind)
    end_details(hi, spec, True); end_details(hi, spec, False); side_details(hi, spec); wheel_details(hi, spec); arch_liners(hi, spec)
    ho = hi.obj(name + '_hi', mats)
    bev = ho.modifiers.new('bevel', 'BEVEL'); bev.width = 0.035 if spec.get('bus') else 0.022; bev.segments = 3
    bev.limit_method = 'ANGLE'; bev.angle_limit = math.radians(28); bev.harden_normals = True
    return lo, [ho]

# ─────────────────────────── the kerb pieces ───────────────────────────
def build_lamp(name, mats, old):
    """a street lamp: the glowing head stays the game's own sphere at 6.55 m, so the top is a cage (old) or a hood (new)
    it shows through"""
    lo, hi = Mesh(), Mesh()
    for m, n in ((lo, 6), (hi, 24)):
        if old:
            m.prism(0, 0, 0.0, 0.62, 0.17, 0.15, n, 'steel', top=True, phase=math.pi / 8)     # the cast base
            if m is hi: m.prism(0, 0, 0.62, 0.80, 0.12, 0.10, n, 'steel', top=True, phase=math.pi / 8)
            m.prism(0, 0, 0.80, 6.10, 0.085, 0.055, n, 'steel', top=False, phase=math.pi / 8)  # the shaft
            m.prism(0, 0, 6.10, 6.22, 0.13, 0.16, n, 'steel', top=True, phase=math.pi / 8)     # the lantern's seat
            for i in range(4):
                a = math.pi / 4 + i * math.pi / 2
                m.box(math.cos(a) * 0.24, 6.54, math.sin(a) * 0.24, 0.03, 0.64, 0.03, 'steel', top=False)
            m.prism(0, 0, 6.86, 7.05, 0.32, 0.05, 4, 'steel', top=True, phase=math.pi / 4)    # the roof of the lantern
        else:
            m.prism(0, 0, 0.0, 0.30, 0.13, 0.12, n, 'galv', top=True)
            m.prism(0, 0, 0.30, 6.42, 0.085, 0.05, n, 'galv', top=False)
            m.prism(0, 0, 6.78, 6.86, 0.30, 0.34, n, 'galv', top=False)       # the hood over the head
            m.prism(0, 0, 6.86, 6.96, 0.34, 0.10, n, 'galv', top=True)
            for i in range(3):
                a = i * 2 * math.pi / 3
                m.box(math.cos(a) * 0.08, 6.6, math.sin(a) * 0.08, 0.02, 0.4, 0.02, 'galv', top=False)
    if True:  # details only the bake sees: the base's ribs and the shaft's rings
        for y in ((0.4, 0.9, 1.6, 6.0) if old else (0.32, 2.5)):
            hi.prism(0, 0, y, y + 0.04, 0.10 if old else 0.09, 0.10 if old else 0.09, 24, 'steel' if old else 'galv', top=True)
    o = lo.obj(name, mats); h = hi.obj(name + '_hi', mats)
    bev = h.modifiers.new('bevel', 'BEVEL'); bev.width = 0.008; bev.segments = 2; bev.limit_method = 'ANGLE'; bev.angle_limit = math.radians(30)
    return o, [h]

def build_kiosk(name, mats, ath):
    """the kiosk's body and roof, to the size the district stands it at (ath 1.9 x 2.4 x 1.6, tlv 2.4 x 2.4 x 2.0); its
    window, magazines, fridge and awning stay the district's own pieces"""
    W, H, D = (1.9, 2.4, 1.6) if ath else (2.4, 2.4, 2.0)
    lo, hi = Mesh(), Mesh()
    for m in (lo, hi):
        m.box(0, 0.08, 0, W + 0.04, 0.16, D + 0.04, 'concrete', top=True)          # the plinth
        m.box(0, 0.16 + (2.10 - 0.16) / 2, 0, W, 2.10 - 0.16, D, 'paint', top=False)  # the body
        m.box(0, 2.10 + 0.15, 0, W + 0.06, 0.30, D + 0.06, 'paint', top=True)       # the fascia
        m.box(0, 2.47, 0, W + 0.70, 0.12, D + 0.70, 'roofing', top=True, bottom=True)  # the roof slab
    # panels and seams the bake turns into relief
    for sd in (-1, 1):
        for k in range(3):
            z = -D / 2 + D * (k + 0.5) / 3
            hi.box(sd * (W / 2 + 0.004), 1.1, z, 0.01, 1.6, D / 3 - 0.08, 'paintdim')
            hi.box(sd * (W / 2 + 0.010), 1.1, z, 0.01, 1.5, D / 3 - 0.16, 'paint')
    for sz in (-1, 1):
        hi.box(0, 0.6, sz * (D / 2 + 0.006), W - 0.1, 0.8, 0.01, 'paintdim')
        hi.box(0, 0.6, sz * (D / 2 + 0.012), W - 0.18, 0.7, 0.01, 'paint')
        hi.box(0, 1.02, sz * (D / 2 + 0.02), W + 0.02, 0.05, 0.04, 'steel')          # the counter ledge
    for sd in (-1, 1):
        hi.box(sd * (W / 2 + 0.03), 2.25, 0, 0.01, 0.06, D, 'chrome')
    hi.box(0, 2.41, 0, W + 0.72, 0.02, D + 0.72, 'steel')                             # the roof's drip edge
    o = lo.obj(name, mats); h = hi.obj(name + '_hi', mats)
    bev = h.modifiers.new('bevel', 'BEVEL'); bev.width = 0.015; bev.segments = 2; bev.limit_method = 'ANGLE'; bev.angle_limit = math.radians(30)
    return o, [h]

def build_shelter(name, mats):
    """the bus shelter's frame, in its own frame: the road at -x, the glass back (the district's own, transparent) at
    x = +0.75, the stop's pole at x = -0.9, z = +2.4"""
    lo, hi = Mesh(), Mesh()
    for m, seg in ((lo, 6), (hi, 16)):
        m.box(0.05, 2.55, 0, 1.70, 0.10, 3.70, 'roofing', top=True, bottom=True)   # the roof
        m.box(0.05, 2.62, 0, 1.74, 0.05, 3.74, 'galv', top=True, bottom=False)
        for z in (-1.6, 1.6): m.box(0.75, 1.25, z, 0.08, 2.50, 0.08, 'galv', top=False)
        m.box(0.45, 0.46, 0, 0.42, 0.05, 2.60, 'wood', top=True, bottom=True)        # the bench
        for z in (-1.1, 1.1): m.box(0.55, 0.22, z, 0.06, 0.44, 0.30, 'galv', top=False)
        m.prism(-0.9, 2.4, 0.0, 2.9, 0.035, 0.035, seg, 'galv', top=True)              # the stop's pole
        m.box(-0.9, 2.78, 2.4, 0.05, 0.55, 0.55, 'sign', top=True, bottom=True)
    for z in (-0.9, -0.3, 0.3, 0.9): hi.box(0.45, 0.49, z * 1.3, 0.40, 0.012, 0.02, 'trim')  # slats' gaps
    hi.box(-0.876, 2.78, 2.4, 0.01, 0.40, 0.40, 'signblue'); hi.box(-0.924, 2.78, 2.4, 0.01, 0.40, 0.40, 'signblue')
    o = lo.obj(name, mats); h = hi.obj(name + '_hi', mats)
    bev = h.modifiers.new('bevel', 'BEVEL'); bev.width = 0.01; bev.segments = 2; bev.limit_method = 'ANGLE'; bev.angle_limit = math.radians(30)
    return o, [h]

# ─────────────────────────── uv atlas, bake, compose ───────────────────────────
def unwrap_into(o, cell, angle=62):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(angle), island_margin=0.0, area_weight=0.0, correct_aspect=True, scale_to_bounds=False)
    # the islands packed into the cell's own shape (a long bus cell is 2:1), then moved into it
    u0, v0, w, h = cell
    bpy.ops.uv.select_all(action='SELECT')
    bpy.ops.uv.pack_islands(rotate=True, margin=0.012 * (256 / RES) ** 0 * 1.0)
    bpy.ops.object.mode_set(mode='OBJECT')
    uv = o.data.uv_layers.active.data
    arr = np.empty(len(uv) * 2, np.float32); uv.foreach_get('uv', arr); arr = arr.reshape(-1, 2)
    arr[:, 0] = u0 + arr[:, 0] * w; arr[:, 1] = v0 + arr[:, 1] * h
    uv.foreach_set('uv', arr.ravel())

def new_image(name, alpha=True):
    img = bpy.data.images.new(name, RES, RES, alpha=alpha, float_buffer=True)
    img.colorspace_settings.name = 'Non-Color'
    return img

def bake_all(items, mats):
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.use_denoising = False
    world = bpy.data.worlds.new('w'); world.use_nodes = True; sc.world = world
    world.node_tree.nodes['Background'].inputs['Color'].default_value = (1, 1, 1, 1)
    world.light_settings.distance = 1.2
    target = bpy.data.materials.new('bake_target'); target.use_nodes = True
    tex = target.node_tree.nodes.new('ShaderNodeTexImage'); target.node_tree.nodes.active = tex
    imgs = {k: new_image(k) for k in ('diffuse', 'ao', 'normal', 'orm', 'second')}
    fills = {'diffuse': (0.5, 0.5, 0.5, 1), 'ao': (1, 1, 1, 1), 'normal': (0.5, 0.5, 1, 1), 'orm': (0, 0.8, 0, 1), 'second': (0, 0, 0, 1)}
    for k, img in imgs.items():
        img.pixels.foreach_set(np.tile(np.array(fills[k], np.float32), RES * RES))
    # each piece far from the others, on a ground plane of its own (contact shadow in the AO)
    lows = []
    for i, (lo, highs, cell) in enumerate(items):
        off = Vector(((i % 6) * 40.0, (i // 6) * 40.0, 0))
        lo.location = off
        for h in highs: h.location = off
        bpy.ops.mesh.primitive_plane_add(size=30, location=off); g = bpy.context.active_object; g.name = 'ground_' + lo.name
        g.data.materials.append(mats['concrete'])
        lo.data.materials.clear(); lo.data.materials.append(target)
        for p in lo.data.polygons: p.material_index = 0
        # the low mesh is invisible to rays: only its cage casts, the high copy is what is seen
        for attr in ('visible_camera', 'visible_diffuse', 'visible_glossy', 'visible_transmission', 'visible_volume_scatter', 'visible_shadow'):
            setattr(lo, attr, False)
        lows.append(lo)
    passes = [('diffuse', 'DIFFUSE', 4, None), ('normal', 'NORMAL', 4, None), ('ao', 'AO', 6 if QUICK else 24, None),
              ('orm', 'EMIT', 4, 'orm'), ('second', 'EMIT', 4, 'second')]
    for key, kind, samples, emis in passes:
        if emis: emission_mode(mats, emis)
        tex.image = imgs[key]; sc.cycles.samples = samples
        for lo, highs, cell in items:
            bpy.ops.object.select_all(action='DESELECT')
            for h in highs: h.select_set(True)
            lo.select_set(True); bpy.context.view_layer.objects.active = lo
            kw = dict(type=kind, use_selected_to_active=True, cage_extrusion=0.035 if not lo.name.startswith('bus') and not lo.name.startswith('trolley') else 0.06,
                      max_ray_distance=0.0, margin=8, margin_type='EXTEND', use_clear=False, target='IMAGE_TEXTURES')
            if kind == 'DIFFUSE': kw['pass_filter'] = {'COLOR'}
            if kind == 'NORMAL': kw['normal_space'] = 'TANGENT'
            bpy.ops.object.bake(**kw)
        print('baked', key, flush=True)
    get = lambda k: (lambda a: (imgs[k].pixels.foreach_get(a), a)[1])(np.empty(RES * RES * 4, np.float32)).reshape(RES, RES, 4)
    D, A, N, O, S = (get(k) for k in ('diffuse', 'ao', 'normal', 'orm', 'second'))
    ao = np.clip(A[..., :1], 0, 1) ** 0.9
    lin = np.clip(D[..., :3] * (0.18 + 0.82 * ao), 0, 1)
    srgb = np.where(lin <= 0.0031308, lin * 12.92, 1.055 * np.power(lin, 1 / 2.4) - 0.055)
    albedo = np.concatenate([srgb, 1 - np.clip(S[..., :1], 0, 1)], axis=2)
    orm = np.concatenate([np.clip(O[..., :3], 0, 1), np.ones((RES, RES, 1), np.float32)], axis=2)
    nrm = np.concatenate([np.clip(N[..., :3], 0, 1), np.ones((RES, RES, 1), np.float32)], axis=2)
    for lo in lows: lo.location = (0, 0, 0)
    return {'albedo': albedo, 'orm': orm, 'normal': nrm}

def save_png(path, rgba):
    img = bpy.data.images.new(os.path.basename(path), RES, RES, alpha=True, float_buffer=False)
    img.colorspace_settings.name = 'Non-Color'
    img.pixels.foreach_set(rgba.astype(np.float32).ravel())
    img.filepath_raw = path; img.file_format = 'PNG'; img.save()

def decimate_copy(o, target_tris, name):
    c = o.copy(); c.data = o.data.copy(); c.name = name; c.data.name = name; bpy.context.collection.objects.link(c)
    tris = sum(len(p.vertices) - 2 for p in c.data.polygons)
    if tris > target_tris:
        d = c.modifiers.new('dec', 'DECIMATE'); d.decimate_type = 'COLLAPSE'; d.ratio = target_tris / tris; d.use_collapse_triangulate = True
        bpy.ops.object.select_all(action='DESELECT'); c.select_set(True); bpy.context.view_layer.objects.active = c
        bpy.ops.object.modifier_apply(modifier='dec')
    return c

def tri_count(o):
    return sum(len(p.vertices) - 2 for p in o.data.polygons)

def export(path, objs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.location = (0, 0, 0); o.select_set(True)
        tri = o.modifiers.new('tri', 'TRIANGULATE')
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_materials='NONE', export_yup=True,
                              export_apply=True, export_normals=True, export_texcoords=True, export_extras=False, export_animations=False)

def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mats = make_materials()
    stats = {}
    # ── vehicles: one 1024 atlas; the cars a quarter column each, the buses a half row each
    V = [('compact60', (0.00, 0.50, 0.25, 0.50)), ('saloon80', (0.25, 0.50, 0.25, 0.50)), ('hatch80', (0.50, 0.50, 0.25, 0.50)),
         ('saloon00', (0.75, 0.50, 0.25, 0.50)), ('hatch00', (0.00, 0.25, 0.25, 0.25)), ('van', (0.25, 0.25, 0.25, 0.25)),
         ('bus60', (0.50, 0.25, 0.50, 0.25)), ('bus90', (0.00, 0.00, 0.50, 0.25)), ('trolley', (0.50, 0.00, 0.50, 0.25))]
    vitems = []
    for kind, cell in V:
        spec = bus_spec(kind) if kind in ('bus60', 'bus90', 'trolley') else car_spec(kind)
        lo, highs = build_vehicle(kind, spec, mats, kind)
        unwrap_into(lo, cell)
        vitems.append((lo, highs, cell))
    P = [('lamp-old', (0.00, 0.50, 0.125, 0.50), lambda n: build_lamp(n, mats, True)), ('lamp-new', (0.125, 0.50, 0.125, 0.50), lambda n: build_lamp(n, mats, False)),
         ('kiosk-ath', (0.25, 0.50, 0.375, 0.50), lambda n: build_kiosk(n, mats, True)), ('kiosk-tlv', (0.625, 0.50, 0.375, 0.50), lambda n: build_kiosk(n, mats, False)),
         ('shelter', (0.00, 0.00, 0.50, 0.50), lambda n: build_shelter(n, mats))]
    pitems = []
    for name, cell, fn in P:
        lo, highs = fn(name)
        unwrap_into(lo, cell, angle=50)
        pitems.append((lo, highs, cell))
    for pack, items in (('vehicles', vitems), ('props', pitems)):
        if not NOBAKE:
            tex = bake_all(items, mats)
            for k, a in tex.items(): save_png(os.path.join(OUT, f'{pack}-{k}.png'), a)
        objs = []
        for lo, highs, cell in items:
            lo.location = (0, 0, 0)
            base = lo.name
            lo.name = base + '_lod0'; lo.data.name = base + '_lod0'
            if pack == 'vehicles' and not base.startswith(('bus', 'trolley')):
                # no more triangles than the procedural car it replaces (484 on a desk): the bake carries the detail
                dec = decimate_copy(lo, 460, base + '_tmp'); bpy.data.objects.remove(lo); lo = dec; lo.name = base + '_lod0'; lo.data.name = base + '_lod0'
            elif pack == 'vehicles':
                # a bus with its cant rail is a ring wider: held near a thousand (the drawn bus was one draw of boxes)
                dec = decimate_copy(lo, 1080, base + '_tmp'); bpy.data.objects.remove(lo); lo = dec; lo.name = base + '_lod0'; lo.data.name = base + '_lod0'
            objs.append(lo)
            stats[base + '_lod0'] = tri_count(lo)
            target = 200 if pack == 'vehicles' and not base.startswith(('bus', 'trolley')) else (320 if pack == 'vehicles' else max(24, tri_count(lo) // 2))
            l1 = decimate_copy(lo, target, base + '_lod1'); objs.append(l1); stats[base + '_lod1'] = tri_count(l1)
            for h in highs: bpy.data.objects.remove(h)
        export(os.path.join(OUT, f'{pack}.glb'), objs)
    json.dump({'res': RES, 'tris': stats}, open(os.path.join(OUT, 'stats.json'), 'w'), indent=1)
    print('STATS', json.dumps(stats), flush=True)

if __name__ == "__main__":
    main()
