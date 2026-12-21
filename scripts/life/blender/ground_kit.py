"""LIFE · the Blender kit: the street's facades and the grounds (owner, 21.12.2026: "a realistic graphics upgrade with Blender").

Builds, in Blender, the surfaces of the two pilot grounds as real geometry with real CC0 materials, and bakes them down
(Cycles, CPU) onto the flat walls the game already draws, so the picture gets the relief, the shadow in every hole and
seam, and the grain of real concrete, at no extra triangle on a wall and no extra draw (the split units, one instanced
draw for the street, are the one addition):

  tlv-wall(-old)   the Tel Aviv International Style block, four different 4 m bays by two storeys (weathered before 2000)
  ath-wall(-old)   the Athens polykatoikia, the same
  ac-unit          the split unit the game hangs beside its own windows
  bloom-skin       Bloomfield from 2020: the punched white cladding on its rails, the stand's dark frame behind the holes
  bloom-frame      Bloomfield 2019: the rebuilt frame, bare, in formed concrete with its tie holes and panel joints
  terrace-soffit   both grounds: the underside of a concrete terrace seen from the pavement, the steps and the rakers
  bloom-skin-coarse the phone's Bloomfield skin, a coarser punch (less shimmer at a distance)
  leoforos-wall    Leoforos Alexandras: the 1960s back of the stand on the avenue, board-marked concrete and pilasters (12 m)

and one model, the floodlight head (a bank of lamps in its frame), LOD0 for the desk and LOD1 for the phone, as GLB.

What is baked: the albedo with the ambient occlusion (sky occlusion only, no sun) multiplied in, and a tangent-space
normal map (OpenGL, as three.js reads it). No direction of light is baked, so the game's own day, gold hour and dusk
keyframes (lib/life/hood/daylight.ts) light the result as they light everything else.

Every tile is seamless: the detail repeats with the tile, the CC0 textures are mapped in whole repeats of it, and the
tile is baked with its eight neighbours round it so the occlusion at an edge is the occlusion at the opposite edge.

Run (headless; textures from ambientCG, see README.md for the fetch):
  blender -b --factory-startup --python scripts/life/blender/ground_kit.py -- --acg <ambientcg folder> --out <folder>
          [--only bloom-skin,heads] [--px 1024] [--samples 48]
Then: python3 scripts/life/blender/pack.py <folder>   (WebP 1024 + 512, the GLBs, public/life/blender/manifest.json)
"""
import math
import os
import sys

import bpy
import bmesh

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []


def arg(name, default=None):
    return argv[argv.index(name) + 1] if name in argv else default


ACG = arg('--acg')
OUT = arg('--out', '/tmp/life-blender')
ONLY = [s for s in (arg('--only', '') or '').split(',') if s]
PX = int(arg('--px', '1024'))
SAMPLES = int(arg('--samples', '48'))
os.makedirs(OUT, exist_ok=True)

# the CC0 sets each tile uses (ambientCG ids; pack.py writes the source and licence of each into the manifest)
SETS = {
    'bloom-skin': ['Metal049A', 'Concrete034'],
    'bloom-frame': ['Concrete034'],
    'terrace-soffit': ['Concrete044B'],
    'leoforos-wall': ['Concrete044B'],
    'heads': [],
    'bloom-skin-coarse': ['Metal049A', 'Concrete034'],
    'ac-unit': ['PaintedPlaster017'],
    'tlv-wall': ['PaintedPlaster017', 'Plaster003'], 'tlv-wall-old': ['PaintedPlaster017', 'Plaster003'],
    'ath-wall': ['Plaster003', 'Concrete034'], 'ath-wall-old': ['Plaster003', 'Concrete034'],
}


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.device = 'CPU'
    s.cycles.samples = SAMPLES
    s.cycles.use_denoising = False
    w = bpy.data.worlds.new('sky')
    s.world = w
    w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (1, 1, 1, 1)
    w.light_settings.distance = 1.2  # AO reach in metres: a seam, a hole, the angle under a step
    return s


def tex_path(aid, kind):
    p = os.path.join(ACG, aid, f'{aid}_1K-JPG_{kind}.jpg')
    return p if os.path.exists(p) else None


def pbr(name, aid, tint=(1, 1, 1), repeat=1.0, size=6.0, rough=None, metal=0.0, grime=None, grime_tint=(0.55, 0.52, 0.48)):
    """a Principled material from an ambientCG set, box-mapped in object space so `repeat` whole copies span `size` metres
    on every axis (the tile's period, so the texture is seamless with the tile); `grime` is a tileable mask image"""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    N, L = nt.nodes, nt.links
    bsdf = N['Principled BSDF']
    bsdf.inputs['Metallic'].default_value = metal
    tc = N.new('ShaderNodeTexCoord')
    mp = N.new('ShaderNodeMapping')
    W, H = size if isinstance(size, tuple) else (size, size)
    ru, rv = repeat if isinstance(repeat, tuple) else (repeat, repeat)
    mp.inputs['Scale'].default_value = (ru / W, ru / W, rv / H)
    L.new(tc.outputs['Object'], mp.inputs['Vector'])

    def img(kind, colour):
        p = tex_path(aid, kind) if aid else None
        if not p:
            return None
        t = N.new('ShaderNodeTexImage')
        t.image = bpy.data.images.load(p)
        t.image.colorspace_settings.name = 'sRGB' if colour else 'Non-Color'
        t.projection = 'BOX'
        t.projection_blend = 0.2
        L.new(mp.outputs['Vector'], t.inputs['Vector'])
        return t

    col = img('Color', True)
    mix = N.new('ShaderNodeMix')
    mix.data_type = 'RGBA'
    mix.blend_type = 'MULTIPLY'
    mix.inputs['Factor'].default_value = 1.0
    mix.inputs['B'].default_value = (*tint, 1)
    if col:
        L.new(col.outputs['Color'], mix.inputs['A'])
    else:
        mix.inputs['A'].default_value = (1, 1, 1, 1)
    out = mix.outputs['Result']
    if grime:
        g = N.new('ShaderNodeTexImage')
        g.image = bpy.data.images.load(grime)
        g.image.colorspace_settings.name = 'Non-Color'
        uv = N.new('ShaderNodeMapping')
        uv.inputs['Scale'].default_value = (1 / W, 1 / W, 1 / H)
        sep = N.new('ShaderNodeSeparateXYZ')
        comb = N.new('ShaderNodeCombineXYZ')
        L.new(tc.outputs['Object'], uv.inputs['Vector'])
        L.new(uv.outputs['Vector'], sep.inputs['Vector'])
        L.new(sep.outputs['X'], comb.inputs['X'])
        L.new(sep.outputs['Z'], comb.inputs['Y'])
        L.new(comb.outputs['Vector'], g.inputs['Vector'])
        mg = N.new('ShaderNodeMix')
        mg.data_type = 'RGBA'
        mg.blend_type = 'MULTIPLY'
        mg.inputs['B'].default_value = (*grime_tint, 1)
        L.new(g.outputs['Color'], mg.inputs['Factor'])
        L.new(out, mg.inputs['A'])
        out = mg.outputs['Result']
    L.new(out, bsdf.inputs['Base Color'])
    r = img('Roughness', False)
    if r and rough is None:
        L.new(r.outputs['Color'], bsdf.inputs['Roughness'])
    else:
        bsdf.inputs['Roughness'].default_value = rough if rough is not None else 0.8
    n = img('NormalGL', False)
    if n:
        nm = N.new('ShaderNodeNormalMap')
        nm.inputs['Strength'].default_value = 0.8
        L.new(n.outputs['Color'], nm.inputs['Color'])
        L.new(nm.outputs['Normal'], bsdf.inputs['Normal'])
    return m


def flat(name, rgb, rough=0.8, metal=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*rgb, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    return m


class Mesh:
    """boxes and quads into one bmesh, a material slot per call"""

    def __init__(self, name):
        self.name = name
        self.bm = bmesh.new()
        self.mats = []
        self.closed = []  # the boxes' faces: closed shells, their normals put outward by bmesh; a quad keeps its winding

    def slot(self, mat):
        if mat not in self.mats:
            self.mats.append(mat)
        return self.mats.index(mat)

    def box(self, x0, x1, y0, y1, z0, z1, mat):
        s = self.slot(mat)
        v = [self.bm.verts.new((x, y, z)) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)]
        for f in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)):
            face = self.bm.faces.new([v[i] for i in f])
            face.material_index = s
            self.closed.append(face)

    def quad(self, pts, mat):
        self.bm.faces.new([self.bm.verts.new(p) for p in pts]).material_index = self.slot(mat)

    def done(self, selected=True):
        me = bpy.data.meshes.new(self.name)
        bmesh.ops.recalc_face_normals(self.bm, faces=self.closed)
        self.bm.to_mesh(me)
        self.bm.free()
        for m in self.mats:
            me.materials.append(m)
        ob = bpy.data.objects.new(self.name, me)
        bpy.context.scene.collection.objects.link(ob)
        ob.select_set(selected)
        return ob


def grime_png(name, size, seed, streaks=True, w=None, h=None, heavy=False, storeys=0, stains=()):
    """a tileable weathering mask (whole-number frequencies only, so it repeats with the tile): 1 = clean, lower = stained.
    `storeys`: rain runs down the face from each of that many bands in the tile, darkest just under the next band up;
    `stains`: (u0, u1, v_top) drips under a unit, fading downward"""
    import random
    rnd = random.Random(seed)
    W = 256
    k = 1.6 if heavy else 1.0
    img = bpy.data.images.new(name, W, W, alpha=False)
    waves = [(rnd.randint(1, 6), rnd.randint(1, 4), rnd.random() * 6.283, rnd.random() * 0.5 + 0.2) for _ in range(10)]
    cols = [(rnd.randint(1, 16), rnd.random() * 6.283) for _ in range(10)]
    fine = [(rnd.randint(18, 40), rnd.random() * 6.283) for _ in range(6)]
    px = []
    for j in range(W):
        v = j / W
        for i in range(W):
            u = i / W
            a = sum(amp * math.sin(2 * math.pi * (fu * u + fv * v) + ph) for fu, fv, ph, amp in waves) / 4
            if streaks:
                run = sum(math.sin(2 * math.pi * f * u + ph) for f, ph in cols) / 10 + sum(math.sin(2 * math.pi * f * u + ph) for f, ph in fine) / 12
                if storeys:
                    sv = (v * storeys) % 1
                    a += min(0.0, run - 0.1) * (0.25 + 1.2 * sv ** 2)
                else:
                    a += run / 0.8 * (0.4 + 0.6 * v)
            for u0, u1, vt in stains:
                if u0 <= u <= u1 and v <= vt:
                    edge = min(u - u0, u1 - u) / max(1e-3, (u1 - u0) / 2)
                    a -= 1.6 * min(1.0, edge * 1.5) * (1 - (vt - v) / max(1e-3, vt)) ** 1.5
            c = max(0.0, min(1.0, 0.88 + 0.3 * a * k))
            px += [c, c, c, 1.0]
    img.pixels = px
    p = os.path.join(OUT, f'_{name}.png')
    img.filepath_raw = p
    img.file_format = 'PNG'
    img.save()
    return p


def target(W, H, name):
    """the low-poly wall the game draws: one quad, x 0..W, z 0..H, facing -y, uv 0..1, an image per bake pass"""
    bpy.ops.mesh.primitive_plane_add(size=1)
    ob = bpy.context.active_object
    ob.name = name
    ob.rotation_euler = (math.pi / 2, 0, 0)  # normal +z → -y
    ob.scale = (W, H, 1)
    ob.location = (W / 2, 0, H / 2)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    me = ob.data
    uv = me.uv_layers.active.data
    for poly in me.polygons:
        for li in poly.loop_indices:
            co = me.vertices[me.loops[li].vertex_index].co
            uv[li].uv = (co.x / W, co.z / H)
    m = bpy.data.materials.new(name + '-bake')
    m.use_nodes = True
    me.materials.append(m)
    return ob, m


# ---------------------------------------------------------------------------------------------------------------------
# The tiles. x across, z up, -y toward the viewer; the wall face the game draws is y = 0.

def hole(me, x0, x1, z0, z1, r, seg, mat):
    """a cell of sheet (x0..x1, z0..z1, at y = -0.06) with a round hole of radius r at its centre: a ring of quads from the
    circle out to the cell's edge, the cell's corners among the ring's angles so the sheet closes exactly"""
    cx, cz, hx, hz = (x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2
    if r < 0.012:
        me.quad([(x0, -0.06, z0), (x1, -0.06, z0), (x1, -0.06, z1), (x0, -0.06, z1)], mat)
        return
    corners = [math.atan2(hz, hx), math.atan2(hz, -hx), math.atan2(-hz, -hx) + 2 * math.pi, math.atan2(-hz, hx) + 2 * math.pi]
    angs = sorted(set([2 * math.pi * k / seg for k in range(seg)] + corners))

    def edge(a):
        c, s_ = math.cos(a), math.sin(a)
        t = min(hx / abs(c) if abs(c) > 1e-9 else 1e9, hz / abs(s_) if abs(s_) > 1e-9 else 1e9)
        return (cx + c * t, -0.06, cz + s_ * t)

    for n in range(len(angs)):
        a, b = angs[n], angs[(n + 1) % len(angs)] + (2 * math.pi if n + 1 == len(angs) else 0)
        me.quad([(cx + r * math.cos(a), -0.06, cz + r * math.sin(a)), edge(a), edge(b), (cx + r * math.cos(b), -0.06, cz + r * math.sin(b))], mat)


def bloom_skin(ox, oz, pitch=0.18, name='bloom-skin'):
    """6 m: the punched white cladding (aluminium on rails, panels 2 m across and 3 m high) and behind it, 0.9 m back, the
    stand's concrete frame with a slab edge, so every hole shows the stand in shade"""
    S = 6.0
    me = Mesh(f'{name}-hi@{int(ox // S)},{int(oz // S)}')
    white = MAT['clad']
    back = MAT['frame-dark']
    # the punched sheet: round holes on a regular staggered grid (each row half a pitch along from the last), the panel's
    # pattern a halftone made by the holes' size alone: wide at the foot of each 3 m panel, closing towards its top. A solid
    # margin by every seam; each panel a touch more or less open than its neighbours, so six metres do not read as a tile
    PW, PH, MX, MZ = 2.0, 3.0, 0.1, 0.16
    row, rmax, seg = pitch * 0.866, pitch * 0.42, 14
    for pi in range(3):
        for pj in range(2):
            px0, pz0 = pi * PW, pj * PH
            x0, x1, z0, z1 = px0 + MX, px0 + PW - MX, pz0 + MZ, pz0 + PH - MZ
            # the seam margins: solid sheet
            for a, b, c, d in ((px0, px0 + PW, pz0, z0), (px0, px0 + PW, z1, pz0 + PH), (px0, x0, z0, z1), (x1, px0 + PW, z0, z1)):
                me.quad([(ox + a, -0.06, oz + c), (ox + b, -0.06, oz + c), (ox + b, -0.06, oz + d), (ox + a, -0.06, oz + d)], white)
            open_ = 0.86 + 0.14 * ((pi * 5 + pj * 3) % 4) / 3
            nr = int((z1 - z0) / row)
            zr0 = z0 + ((z1 - z0) - nr * row) / 2
            if zr0 > z0:
                me.quad([(ox + x0, -0.06, oz + z0), (ox + x1, -0.06, oz + z0), (ox + x1, -0.06, oz + zr0), (ox + x0, -0.06, oz + zr0)], white)
                me.quad([(ox + x0, -0.06, oz + zr0 + nr * row), (ox + x1, -0.06, oz + zr0 + nr * row), (ox + x1, -0.06, oz + z1), (ox + x0, -0.06, oz + z1)], white)
            for r_ in range(nr):
                cz0 = zr0 + r_ * row
                cz1 = cz0 + row
                cz = (cz0 + cz1) / 2
                up = (cz - pz0) / PH
                rad = rmax * open_ * (1.0 - 0.72 * up)
                start = x0 + (pitch / 2 if r_ % 2 else 0.0)
                k = int((x1 - start) / pitch)
                # what is left at the row's ends: solid
                for a, b in ((x0, start), (start + k * pitch, x1)):
                    if b - a > 1e-4:
                        me.quad([(ox + a, -0.06, oz + cz0), (ox + b, -0.06, oz + cz0), (ox + b, -0.06, oz + cz1), (ox + a, -0.06, oz + cz1)], white)
                for c in range(k):
                    cx0 = start + c * pitch
                    hole(me, ox + cx0, ox + cx0 + pitch, oz + cz0, oz + cz1, rad, seg, white)
    # panel returns at each seam (a fold of the sheet back to the rail) and the rails behind
    for k in range(3):
        x = ox + k * 2.0
        me.box(x - 0.012, x + 0.012, -0.06, 0.12, oz, oz + S, white)
        me.box(x + 0.95, x + 1.05, 0.12, 0.3, oz, oz + S, back)
    for k in range(2):
        z = oz + k * 3.0
        me.box(ox, ox + S, -0.07, 0.1, z - 0.02, z + 0.02, white)
    # the stand behind: its back wall and a slab edge at mid-height, a column at the panel line
    me.box(ox, ox + S, 0.9, 1.1, oz, oz + S, back)
    me.box(ox, ox + S, 0.45, 0.9, oz + 2.6, oz + 3.0, back)
    me.box(ox + 2.8, ox + 3.2, 0.5, 0.9, oz, oz + S, back)
    return me.done()


def bloom_frame(ox, oz):
    """6 m: the rebuilt frame before its skin, formed concrete: panels 1.5 x 3 m with V joints, tie holes on a 0.6 x 0.5 m
    grid, a beam band at the foot of the tile standing 15 cm proud"""
    S = 6.0
    me = Mesh(f'bloom-frame-hi@{int(ox // S)},{int(oz // S)}')
    c = MAT['concrete']
    me.box(ox, ox + S, 0.0, 0.3, oz, oz + S, c)
    for k in range(5):  # vertical V joints, 1.5 m
        x = ox + k * 1.5
        me.box(x - 0.012, x + 0.012, -0.001, 0.02, oz, oz + S, MAT['joint'])
    for k in range(3):
        z = oz + k * 3.0
        me.box(ox, ox + S, -0.001, 0.02, z - 0.012, z + 0.012, MAT['joint'])
    for i in range(10):
        for j in range(12):
            x, z = ox + 0.3 + i * 0.6, oz + 0.25 + j * 0.5
            if abs(z - oz - 0.25) < 0.01:
                continue
            me.box(x - 0.018, x + 0.018, -0.001, 0.04, z - 0.018, z + 0.018, MAT['joint'])
    me.box(ox, ox + S, -0.15, 0.0, oz, oz + 0.55, c)  # the beam band
    return me.done()


def terrace_soffit(ox, oz):
    """6 m: a terrace seen from under it: the steps' undersides as a sawtooth (eight 0.75 m treads to the tile), one raking
    beam down the middle, 0.45 m deep, and the drip groove under each step's nose"""
    S = 6.0
    me = Mesh(f'terrace-soffit-hi@{int(ox // S)},{int(oz // S)}')
    c = MAT['soffit']
    for k in range(8):
        z0 = oz + k * 0.75
        z1 = z0 + 0.75
        # each step: a slope down from the riser line and a vertical drop (the riser's back)
        me.quad([(ox, 0.0, z0), (ox + S, 0.0, z0), (ox + S, 0.22, z1 - 0.02), (ox, 0.22, z1 - 0.02)], c)
        me.quad([(ox, 0.22, z1 - 0.02), (ox + S, 0.22, z1 - 0.02), (ox + S, 0.0, z1), (ox, 0.0, z1)], c)
        me.box(ox, ox + S, -0.02, 0.0, z0 + 0.04, z0 + 0.07, MAT['joint'])
    me.box(ox + 2.78, ox + 3.22, -0.45, 0.0, oz, oz + S, c)
    return me.done()


def leoforos_wall(ox, oz):
    """12 m: the back of a 1960s Athens stand: board-marked concrete (boards 0.1875 m), pilasters 0.5 m wide standing
    0.22 m proud every 4 m (each a little different, as cast), a band course, rain stains run down from it. 12 m, not 4,
    so the concrete's spalls repeat only every 12 m along the avenue"""
    S = 12.0
    me = Mesh(f'leoforos-wall-hi@{int(ox // S)},{int(oz // S)}')
    c = MAT['wall']
    me.box(ox, ox + S, 0.0, 0.3, oz, oz + S, c)
    for k in range(0, 64, 2):                       # every other board 6 mm proud; 64 boards close the tile
        z = oz + k * 0.1875
        me.box(ox, ox + S, -0.006, 0.0, z + 0.004, z + 0.1835, c)
    for x0, w, d in ((1.75, 0.5, 0.22), (5.72, 0.54, 0.2), (9.78, 0.48, 0.23)):
        me.box(ox + x0, ox + x0 + w, -d, 0.0, oz, oz + S, c)
    me.box(ox, ox + S, -0.12, 0.0, oz + 7.7, oz + 8.0, c)
    return me.done()


# ---------------------------------------------------------------------------------------------------------------------
# The facade kit: the street's walls (look/district.ts `district-buildings`, one material for every block, each block
# tinted by its own plaster colour in vertex colour). A tile is four bays of 4 m by two storeys of 3.1 m (the game's storey,
# the rhythm its windows keep), so a wall repeats only every 16 m and every second floor. No window is baked: the game
# draws its own panes over the wall. What is baked is what lives between them.

FW, FH, ST = 16.0, 6.2, 3.1
# The plain patch every facade tile keeps (no pipe, patch, column or vent): the roofs read this one texel
# (look/groundKit.ts ROOF_UV), so a roof is the block's plaster and never a slice of the wall's features
ROOF_X, ROOF_Z = 15.2, 4.52


def facade_tlv(ox, oz, tile):
    """Tel Aviv, the International Style block (1930s-60s): smooth lime plaster, the floor slab read as a thin projecting
    band at every storey (the horizontal line the style is known for), a sill course under the window band. Four bays of
    4 m that differ (the game starts each building at its own bay, by a hash of its id): a rainwater pipe, render patched
    where a unit was taken off, a second pipe with its clamps, a repaired plinth and a vent. No air-conditioner is baked:
    the game hangs its units beside its own windows (groundKit.ts facadeUnits)."""
    me = Mesh(f'{tile}-hi@{int(round(ox / FW))},{int(round(oz / FH))}')
    P, B, PATCH, DARK = MAT['plaster'], MAT['band'], MAT['patch'], MAT['dark']
    me.box(ox, ox + FW, 0.0, 0.3, oz, oz + FH, P)
    for f in range(2):
        z = oz + f * ST
        me.box(ox, ox + FW, -0.14, 0.0, z - 0.12, z + 0.12, B)             # the slab band, deep enough to cast its line
        me.box(ox, ox + 9.6, -0.025, 0.0, z + 0.86, z + 0.92, B)           # the sill course (stops where a later
        me.box(ox + 10.4, ox + FW, -0.025, 0.0, z + 0.86, z + 0.92, B)     # owner cut it back)
    for x0 in (3.62, 11.3):                                                 # two rainwater pipes and their clamps
        me.box(ox + x0, ox + x0 + 0.1, -0.12, -0.02, oz, oz + FH, DARK)
        for f in range(2):
            me.box(ox + x0 - 0.04, ox + x0 + 0.14, -0.14, 0.0, oz + f * ST + 1.6, oz + f * ST + 1.66, DARK)
    me.box(ox + 4.6, ox + 5.5, -0.004, 0.0, oz + ST + 2.15, oz + ST + 2.8, PATCH)   # where an old unit hung
    me.box(ox + 12.3, ox + 15.2, -0.006, 0.0, oz + 0.12, oz + 1.05, PATCH)          # the plinth, repaired
    me.box(ox + 13.4, ox + 13.62, -0.03, 0.0, oz + ST + 2.5, oz + ST + 2.72, DARK)  # a kitchen vent
    return me.done()


def facade_ath(ox, oz, tile):
    """Athens, the polykatoikia (1960s-80s): the slab edge a deep band at every storey, the infill in rough off-white
    render, a drip groove under each slab, the soil pipe and the flats' gas line, a conduit run along a slab. No column is
    baked (a 4 m column would run into the game's windows, which keep their own 2.7 m rhythm; the game stands the frame's
    columns at the block's corners), no box or lamp that would repeat on every tile, no air-conditioner."""
    me = Mesh(f'{tile}-hi@{int(round(ox / FW))},{int(round(oz / FH))}')
    P, C, DARK = MAT['plaster'], MAT['concrete'], MAT['dark']
    me.box(ox, ox + FW, 0.0, 0.3, oz, oz + FH, P)
    for f in range(2):
        z = oz + f * ST
        me.box(ox, ox + FW, -0.06, 0.0, z - 0.16, z + 0.16, C)             # the slab edge
        me.box(ox, ox + FW, -0.07, -0.06, z - 0.16, z - 0.13, DARK)        # its drip groove
    me.box(ox + 5.1, ox + 5.16, -0.08, -0.02, oz, oz + FH, DARK)           # a soil pipe
    me.box(ox + 5.3, ox + 5.34, -0.06, -0.02, oz, oz + FH, DARK)           # and the flats' gas line
    me.box(ox + 10.3, ox + FW, -0.1, -0.06, oz + ST + 0.22, oz + ST + 0.26, DARK)  # a conduit along the slab
    return me.done()


def ac_unit_tile(ox, oz):
    """the split unit the game hangs beside a window (0.8 x 0.55 m front): casing, the fan's round grille over a dark
    recess, the louvre panel, the brand-free badge plate; baked alone onto the front of the game's box"""
    me = Mesh(f'ac-unit-hi@{int(round(ox / 0.8))},{int(round(oz / 0.55))}')
    A, D = MAT['ac'], MAT['dark']
    cx, cz, r = ox + 0.29, oz + 0.275, 0.2
    me.box(ox, ox + 0.8, 0.07, 0.25, oz, oz + 0.55, A)                      # the casing behind its front sheet
    me.box(ox + 0.07, ox + 0.51, 0.06, 0.07, oz + 0.055, oz + 0.495, D)     # the recess behind the grille
    # the casing's front with the fan's hole: rows of thin strips leave a round opening
    n = 22
    for k in range(n):
        z0 = oz + k * 0.55 / n
        z1 = z0 + 0.55 / n
        zm = (z0 + z1) / 2 - cz
        half = math.sqrt(max(0.0, r * r - zm * zm))
        if half <= 0:
            me.box(ox, ox + 0.8, -0.005, 0.0, z0, z1, A)
        else:
            me.box(ox, cx - half, -0.005, 0.0, z0, z1, A)
            me.box(cx + half, ox + 0.8, -0.005, 0.0, z0, z1, A)
    for k in range(9):                                                      # the grille's bars over the hole
        z = cz - r + (k + 0.5) * 2 * r / 9
        me.box(cx - r, cx + r, -0.018, -0.008, z - 0.004, z + 0.004, A)
    me.box(cx - 0.05, cx + 0.05, -0.02, 0.0, cz - 0.05, cz + 0.05, A)       # the hub
    for k in range(10):                                                     # the louvres at the side
        z = oz + 0.06 + k * 0.045
        me.box(ox + 0.58, ox + 0.76, -0.012, 0.0, z, z + 0.02, A)
    me.box(ox + 0.6, ox + 0.74, -0.008, 0.0, oz + 0.03, oz + 0.055, D)      # the plate (no brand)
    return me.done()


TILES = {
    'bloom-skin': (6.0, 6.0, bloom_skin),
    'bloom-frame': (6.0, 6.0, bloom_frame),
    'terrace-soffit': (6.0, 6.0, terrace_soffit),
    'bloom-skin-coarse': (6.0, 6.0, lambda ox, oz: bloom_skin(ox, oz, 0.3, 'bloom-skin-coarse')),
    'leoforos-wall': (12.0, 12.0, leoforos_wall),
    'ac-unit': (0.8, 0.55, ac_unit_tile),
    'tlv-wall': (FW, FH, lambda ox, oz: facade_tlv(ox, oz, 'tlv-wall')),
    'tlv-wall-old': (FW, FH, lambda ox, oz: facade_tlv(ox, oz, 'tlv-wall-old')),
    'ath-wall': (FW, FH, lambda ox, oz: facade_ath(ox, oz, 'ath-wall')),
    'ath-wall-old': (FW, FH, lambda ox, oz: facade_ath(ox, oz, 'ath-wall-old')),
}
MAT = {}


def materials(tile):
    MAT.clear()
    if tile.startswith('bloom-skin'):
        # the real cladding reads light, and the stand behind its holes in shade, a mid grey, not black: the holes read as
        # light and shadow on the sheet from the gate
        MAT['clad'] = pbr('clad', 'Metal049A', tint=(0.97, 0.97, 0.96), repeat=6, size=6, rough=0.45, metal=0.0)
        MAT['frame-dark'] = pbr('frame-dark', 'Concrete034', tint=(0.56, 0.56, 0.58), repeat=3, size=6)
    elif tile == 'ac-unit':
        MAT['ac'] = pbr('ac', 'PaintedPlaster017', tint=(0.86, 0.86, 0.84), repeat=1, size=(0.8, 0.55), rough=0.5)
        MAT['dark'] = flat('dark', (0.12, 0.12, 0.13), rough=0.7)
    elif tile == 'bloom-frame':
        g = grime_png('frame-grime', 6, 19, streaks=True)
        MAT['concrete'] = pbr('concrete', 'Concrete034', tint=(0.9, 0.89, 0.86), repeat=3, size=6, grime=g, grime_tint=(0.72, 0.7, 0.67))
        MAT['joint'] = flat('joint', (0.25, 0.25, 0.25))
    elif tile == 'terrace-soffit':
        g = grime_png('soffit-grime', 6, 7, streaks=False)
        MAT['soffit'] = pbr('soffit', 'Concrete044B', tint=(0.82, 0.8, 0.76), repeat=3, size=6, grime=g)
        MAT['joint'] = flat('joint', (0.3, 0.3, 0.3))
    elif tile == 'leoforos-wall':
        g = grime_png('leo-grime', 12, 1963, streaks=True)
        MAT['wall'] = pbr('wall', 'Concrete044B', tint=(1.0, 0.98, 0.94), repeat=1, size=12, grime=g, grime_tint=(0.6, 0.58, 0.54))
    elif tile.startswith('tlv-wall') or tile.startswith('ath-wall'):
        old = tile.endswith('-old')
        tlv = tile.startswith('tlv')
        # drips under the vent (Tel Aviv); never over the roof's plain patch
        stains = [(0.8375, 0.851, 0.9)] if tlv else []
        g = grime_png(tile + '-grime', 8, 31 if tlv else 47, streaks=True, heavy=old, storeys=2, stains=stains)
        dirt = ((0.56, 0.54, 0.5) if old else (0.7, 0.68, 0.63)) if tlv else ((0.62, 0.6, 0.56) if old else (0.8, 0.78, 0.74))
        sz, rep2 = (FW, FH), (4, 3)
        MAT['dark'] = flat('dark', (0.2, 0.2, 0.21), rough=0.6)
        if tile.startswith('tlv'):
            MAT['plaster'] = pbr('plaster', 'PaintedPlaster017', tint=(0.97, 0.96, 0.93), repeat=rep2, size=sz, grime=g, grime_tint=dirt)
            MAT['band'] = pbr('band', 'PaintedPlaster017', tint=(0.93, 0.92, 0.9), repeat=rep2, size=sz, grime=g, grime_tint=dirt)
            MAT['patch'] = pbr('patch', 'Plaster003', tint=(0.8, 0.79, 0.76), grime=g, grime_tint=dirt, repeat=rep2, size=sz)
        else:
            MAT['plaster'] = pbr('plaster', 'Plaster003', tint=(0.95, 0.93, 0.89), repeat=rep2, size=sz, grime=g, grime_tint=dirt)
            MAT['concrete'] = pbr('concrete', 'Concrete034', tint=(0.78, 0.77, 0.75), repeat=rep2, size=sz, grime=g, grime_tint=dirt)


# ---------------------------------------------------------------------------------------------------------------------
# The floodlight head: a unit box (-0.5..0.5 on each axis; the game scales each instance to its own head), lamps on the
# +z face (the game turns +z to the pitch), the frame dark. One material, the lamp/frame split in vertex colour, so the
# game's glow material (MeshBasic, colour x vertex colour) keeps it at one draw.

def heads(lod):
    reset()
    bm = bmesh.new()
    col = bm.loops.layers.color.new('Col')
    DARK, LAMP, RIM = (0.16, 0.16, 0.17, 1), (1, 1, 1, 1), (0.5, 0.5, 0.52, 1)

    def box(x0, x1, y0, y1, z0, z1, c, front=None):
        v = [bm.verts.new((x, y, z)) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)]
        for f in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)):
            face = bm.faces.new([v[i] for i in f])
            k = front if (front and f == (1, 5, 7, 3)) else c
            for lp in face.loops:
                lp[col] = k

    if lod == 1:
        # the phone's head costs what the box it replaces cost (12 triangles): the lit face to the pitch, the rest dark
        box(-0.5, 0.5, -0.5, 0.5, -0.5, 0.5, DARK, front=LAMP)
    else:
        heads_detail(bm, col, box, DARK, LAMP, RIM)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    finish_head(bm, lod)


def heads_detail(bm, col, box, DARK, LAMP, RIM):
    lod = 0
    # the back plate and the frame (a rim round the face, a bar between the rows)
    box(-0.5, 0.5, -0.5, 0.5, -0.5, -0.1, DARK)
    rows, cols = (3, 5) if lod == 0 else (3, 4)
    for r in range(rows + 1):
        y = -0.5 + r / rows
        box(-0.5, 0.5, y - 0.03, y + 0.03, -0.1, 0.15, DARK)
    for c in range(2):
        x = -0.5 + c
        box(x - 0.02, x + 0.02, -0.5, 0.5, -0.1, 0.15, DARK)
    # the lamps: on LOD0 an eight-sided reflector rim round a lit disc, on LOD1 a lit square
    for r in range(rows):
        for c in range(cols):
            cx, cy = -0.5 + (c + 0.5) / cols, -0.5 + (r + 0.5) / rows
            rad = min(0.5 / cols, 0.5 / rows) * 0.82
            if lod == 0:
                ring_o, ring_i, n = [], [], 8
                for k in range(n):
                    a = 2 * math.pi * k / n
                    ring_o.append(bm.verts.new((cx + rad * math.cos(a), cy + rad * math.sin(a), 0.5)))
                    ring_i.append(bm.verts.new((cx + rad * 0.78 * math.cos(a), cy + rad * 0.78 * math.sin(a), 0.42)))
                back = [bm.verts.new((cx + rad * math.cos(2 * math.pi * k / n), cy + rad * math.sin(2 * math.pi * k / n), -0.1)) for k in range(n)]
                for k in range(n):
                    k1 = (k + 1) % n
                    for quad, kk in (((back[k], back[k1], ring_o[k1], ring_o[k]), DARK), ((ring_o[k], ring_o[k1], ring_i[k1], ring_i[k]), RIM)):
                        f = bm.faces.new(quad)
                        for lp in f.loops:
                            lp[col] = kk
                f = bm.faces.new(ring_i)
                for lp in f.loops:
                    lp[col] = LAMP
            else:
                v = [bm.verts.new((cx + sx * rad, cy + sy * rad, 0.16)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
                f = bm.faces.new(v)
                for lp in f.loops:
                    lp[col] = LAMP


def finish_head(bm, lod):
    me = bpy.data.meshes.new(f'floodlight-head-lod{lod}')
    bm.to_mesh(me)
    bm.free()
    me.color_attributes.active_color = me.color_attributes[0]
    m = bpy.data.materials.new('head')
    me.materials.append(m)
    ob = bpy.data.objects.new(me.name, me)
    bpy.context.scene.collection.objects.link(ob)
    bpy.ops.object.select_all(action='DESELECT')
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    p = os.path.join(OUT, f'floodlight-head-lod{lod}.glb')
    # Blender is z-up; glTF is y-up and the exporter turns it, so the lamps (Blender +z) face glTF -y... keep the export
    # unturned (export_yup=False) so the file's axes are the ones written here, the game's axes: +z to the pitch, y up
    bpy.ops.export_scene.gltf(filepath=p, export_format='GLB', use_selection=True, export_yup=False, export_normals=True,
                              export_vertex_color='ACTIVE', export_materials='NONE', export_texcoords=False)
    print('model', p, len(me.polygons), 'faces')


def main():
    for t in ONLY or list(SETS):
        if t == 'heads':
            heads(0)
            heads(1)
        else:
            W, H, build = TILES[t]
            bake_tile(t, W, H, build)


def bake_tile(t, W, H, build):
    s = reset()
    MAT.clear()
    materials(t)
    # a wall tile is baked among its eight neighbours (seamless); a piece that stands alone (the unit) by itself
    alone = t == 'ac-unit'
    for i in ((0,) if alone else (-1, 0, 1)):
        for j in ((0,) if alone else (-1, 0, 1)):
            build(i * W, j * H)
    low, m = target(W, H, t)
    bpy.ops.object.select_all(action='DESELECT')
    # all nine copies are baked from: a ray from the centre quad stops at whichever copy it meets first, so a column or a
    # slab edge that a neighbour owns across the seam is seen, never the wall hidden inside it
    for o in s.objects:
        if '-hi@' in o.name:
            o.select_set(True)
    low.select_set(True)
    bpy.context.view_layer.objects.active = low
    b = s.render.bake
    b.use_selected_to_active = True
    b.cage_extrusion = 0.5
    b.max_ray_distance = 1.7
    b.margin = 2
    b.margin_type = 'EXTEND'
    for kind, typ, colour in (('albedo', 'DIFFUSE', True), ('ao', 'AO', False), ('normal', 'NORMAL', False)):
        im = bpy.data.images.new(f'{t}-{kind}', PX, PX, alpha=False)
        im.colorspace_settings.name = 'sRGB' if colour else 'Non-Color'
        n = m.node_tree.nodes.new('ShaderNodeTexImage')
        n.image = im
        for nn in m.node_tree.nodes:
            nn.select = False
        n.select = True
        m.node_tree.nodes.active = n
        kw = {'type': typ}
        if typ == 'DIFFUSE':
            kw['pass_filter'] = {'COLOR'}
        if typ == 'NORMAL':
            kw['normal_space'] = 'TANGENT'
        bpy.ops.object.bake(**kw)
        p = os.path.join(OUT, f'{t}-{kind}.png')
        im.filepath_raw = p
        im.file_format = 'PNG'
        im.save()
        print('baked', p)


if __name__ == '__main__':
    main()
