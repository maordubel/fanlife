"""
LIFE · the street's vehicles in high detail, for the desk's high tier (owner, 22.12.2026: "why is the graphics level
you make with Blender so low"). The phone keeps build.py's pieces (460 / 200 triangles a car, a 512 atlas); a desk on
high draws the near cars and the bus from this pack and changes to build.py's lod0 down the street.

The pipeline is the realistic-style / texture-workflow / lod-pipeline one (blender-skills, MIT), run headless:

  1. high copy   build.py's bake source (bevelled loft, lamps, grilles, bumpers, plates, door seams, handles, mirrors,
                 rims), with twice the loft's stations and 40-sided wheels: the source of truth, never exported
  2. hd0         the high copy with its bevels and weighted normals applied, decimated to the vehicle budget (cars 12k,
                 buses 18k): real rounded edges, lamps and mirrors in the silhouette
  3. UV          smart project into the vehicle's own cell of a 2048 atlas (the same cells as build.py's 1024 one)
  4. bake        high -> hd0, selected to active: colour, tangent normal (OpenGL), ambient occlusion with a ground plane
                 (contact shadow), and the paint / glass / second-paint masks; composed by build.py's bake_all
  5. hd1         hd0 at 45 % (lod-pipeline's vehicle LOD1), the same UVs and atlas: the shadow caster
  6. export      <kind>_hd0, <kind>_hd1 in vehicles-hd.glb; vehicles-hd-{albedo,orm,normal}.png at 2048

  blender -b --factory-startup --python scripts/life/blender/vehicles/build_hd.py -- --out <dir> [--quick] [--nobake] [--only a,b]

Everything is made from code: no downloaded model or texture, no brand, no badge, no readable plate.
"""
import importlib.util, os, json, math
import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location('life_vehicles_build', os.path.join(HERE, 'build.py'))
b = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(b)

b.RES = 512 if b.QUICK else 2048
OUT = b.OUT
TARGET = {'car': 12000, 'bus': 18000}
LOD1 = 0.45
CELLS = [('compact60', (0.00, 0.50, 0.25, 0.50)), ('saloon80', (0.25, 0.50, 0.25, 0.50)), ('hatch80', (0.50, 0.50, 0.25, 0.50)),
         ('saloon00', (0.75, 0.50, 0.25, 0.50)), ('hatch00', (0.00, 0.25, 0.25, 0.25)), ('van', (0.25, 0.25, 0.25, 0.25)),
         ('bus60', (0.50, 0.25, 0.50, 0.25)), ('bus90', (0.00, 0.00, 0.50, 0.25)), ('trolley', (0.50, 0.00, 0.50, 0.25))]


def finer(spec):
    """twice the loft's stations along the length (the smoothstep profile gives the extra stations their curve)"""
    keys = spec['keys']; out = []
    for (z0, a), (z1, _c) in zip(keys, keys[1:]):
        out.append((z0, a)); zm = (z0 + z1) / 2
        out.append((zm, {k: b.smooth(keys, zm, k) for k in a}))
    out.append(keys[-1])
    s = dict(spec); s['keys'] = out
    return s


def build_hd(kind, mats):
    bus = kind in ('bus60', 'bus90', 'trolley')
    hs = finer(b.bus_spec(kind) if bus else b.car_spec(kind))
    hi = b.Mesh(); b.loft(hi, hs); b.wheels(hi, hs, seg=40)
    if kind == 'trolley': b.trolley_poles(hi, hs)
    hs['doors'] = b.car_doors(kind)
    b.end_details(hi, hs, True); b.end_details(hi, hs, False); b.side_details(hi, hs); b.wheel_details(hi, hs); b.arch_liners(hi, hs)
    ho = hi.obj(kind + '_hi', mats)
    bev = ho.modifiers.new('bevel', 'BEVEL'); bev.width = 0.03 if bus else 0.018; bev.segments = 4
    bev.limit_method = 'ANGLE'; bev.angle_limit = math.radians(26); bev.harden_normals = True
    hd = ho.copy(); hd.data = ho.data.copy(); hd.name = kind + '_hd0'; hd.data.name = kind + '_hd0'
    bpy.context.collection.objects.link(hd)
    bpy.ops.object.select_all(action='DESELECT'); hd.select_set(True); bpy.context.view_layer.objects.active = hd
    for m in list(hd.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)
    raw = b.tri_count(hd); target = TARGET['bus' if bus else 'car']
    if raw > target:
        d = hd.modifiers.new('dec', 'DECIMATE'); d.decimate_type = 'COLLAPSE'; d.ratio = target / raw; d.use_collapse_triangulate = True
        bpy.ops.object.modifier_apply(modifier='dec')
    return hd, ho, raw


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mats = b.make_materials()
    only = b.arg('--only').split(',') if b.arg('--only') else None
    items, stats, raw = [], {}, {}
    for kind, cell in CELLS:
        if only and kind not in only: continue
        hd, ho, n = build_hd(kind, mats)
        raw[kind] = n
        b.unwrap_into(hd, cell, angle=55)
        items.append((hd, [ho], cell))
        print('built', kind, 'high', n, 'hd0', b.tri_count(hd), flush=True)
    if not b.NOBAKE:
        tex = b.bake_all(items, mats)
        for k, a in tex.items(): b.save_png(os.path.join(OUT, f'vehicles-hd-{k}.png'), a)
    objs = []
    for hd, highs, _cell in items:
        hd.location = (0, 0, 0)
        stats[hd.name] = b.tri_count(hd)
        l1 = b.decimate_copy(hd, int(b.tri_count(hd) * LOD1), hd.name[:-4] + '_hd1')
        objs += [hd, l1]; stats[l1.name] = b.tri_count(l1)
        for h in highs: bpy.data.objects.remove(h)
    b.export(os.path.join(OUT, 'vehicles-hd.glb'), objs)
    json.dump({'res': b.RES, 'tris': stats, 'high': raw}, open(os.path.join(OUT, 'stats-hd.json'), 'w'), indent=1)
    print('STATS', json.dumps(stats), flush=True)


main()
