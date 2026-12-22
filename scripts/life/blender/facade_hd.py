"""
LIFE · the facades' depth for the desk's high tier (owner, 22.12.2026: a realistic upgrade of every building).

The district's walls are the real outlines, flat, with a baked facade tile (ground_kit.py) and flat window panes. On a
desk at high quality the near windows and balconies get modelled depth, from these pieces; a phone keeps the flat wall
(rule life-day-and-weight: its frame stays under 500 draws and 600k triangles).

  window-tlv   Tel Aviv's window of the fifties to the nineties: a rendered surround standing proud of the wall, a sill
               with its drip, the roller-shutter box (trissim) over it, the plastic slats half let down in their side
               guides. The game's own pane stays behind it (lit at night, its glass by day): no glass here.
  window-ath   Athens' polykatoikia window: a stone sill and lintel, two louvred wooden shutters (persides) folded open
               against the wall on either side.
  balcony-tlv  the International Style balcony of the White City streets: a slab with rounded front corners and its drip
               groove, a solid rendered parapet with a coping, and the tubular rail along its top. Built one metre wide
               (x scales to the bay), 1.1 m deep from the wall, origin at the slab's centre (the district's slab box).

Each is built twice, as everywhere in scripts/life/blender: a high copy (bevelled, every slat and rail) baked onto the
game mesh's atlas (colour x occlusion, tangent normal, orm: paint / roughness / metalness), the game mesh decimated
from the high copy (lod-pipeline), and an lod1 at half. One 2048 atlas for the pack (1024 for review with --quick).
Paint (orm R = 1) takes the instance colour: the block's own plaster, through the club's bans.

  blender -b --factory-startup --python scripts/life/blender/facade_hd.py -- --out <dir> [--quick] [--nobake]

Writes <dir>/facade-hd.glb, <dir>/facade-hd-{albedo,orm,normal}.png, <dir>/stats-facade.json. Made from code: no
downloaded model or texture, no sign, no lettering.
"""
import importlib.util, os, json, math
import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
_spec = importlib.util.spec_from_file_location('life_vehicles_build', os.path.join(HERE, 'vehicles', 'build.py'))
b = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(b)
b.RES = 1024 if b.QUICK else 2048
OUT = b.OUT

# (game mesh triangles, lod1 share)
BUDGET = {'window-tlv': 800, 'window-ath': 1400, 'balcony-tlv': 900}


def bevel(o, w, seg=2, angle=30):
    m = o.modifiers.new('bevel', 'BEVEL'); m.width = w; m.segments = seg; m.limit_method = 'ANGLE'; m.angle_limit = math.radians(angle); m.harden_normals = True


# ─────────────────────────── Tel Aviv's window with its trissim ───────────────────────────
def window_tlv(m, hi):
    W, H = 1.15, 1.55                  # the game's pane (district.ts): the surround stands round it
    t, d = 0.11, 0.05                  # the surround's face width and how far it stands out
    # the rendered surround: two jambs and a head, proud of the wall
    m.box(-W / 2 - t / 2, 0, d / 2, t, H + 2 * t, d, 'paint'); m.box(W / 2 + t / 2, 0, d / 2, t, H + 2 * t, d, 'paint')
    # the sill: a slab out from the wall with its drip under the front edge
    m.box(0, -H / 2 - 0.045, 0.09, W + 2 * t + 0.12, 0.06, 0.18, 'concrete', bottom=True)
    if hi: m.box(0, -H / 2 - 0.085, 0.165, W + 2 * t + 0.1, 0.02, 0.012, 'concrete')
    # the roller-shutter box over the window: a rendered box over its full width
    bh = 0.24
    m.box(0, H / 2 + bh / 2 - 0.02, 0.11, W + 2 * t + 0.04, bh, 0.22, 'paint', bottom=True)
    if hi: m.box(0, H / 2 - 0.02, 0.2, W + 2 * t, 0.012, 0.02, 'paintdim')
    # side guides the slats run in
    for s in (-1, 1): m.box(s * (W / 2 - 0.02), 0, 0.075, 0.035, H, 0.03, 'galv')
    # the slats: let down a third of the way, each a shallow S in section (a box tipped a little in the high copy)
    n = 9 if hi else 3
    drop = H * 0.36
    for i in range(n):
        y = H / 2 - 0.02 - (i + 0.5) * drop / n
        sh = drop / n * (0.92 if hi else 1.0)
        m.box(0, y, 0.075 + (0.006 if hi and i % 2 else 0), W - 0.02, sh, 0.018, 'sign')
    # the bottom rail of the shutter, its pull strap's slot
    m.box(0, H / 2 - 0.02 - drop - 0.02, 0.078, W - 0.02, 0.04, 0.03, 'galv')
    if hi:
        # the strap's box beside the window (a small white box on the jamb), and the sash's mullion behind the slats
        m.box(W / 2 + t + 0.06, -0.05, 0.03, 0.07, 0.2, 0.05, 'sign')


# ─────────────────────────── Athens' window with its persides ───────────────────────────
def window_ath(m, hi):
    W, H = 1.15, 1.55
    m.box(0, -H / 2 - 0.04, 0.07, W + 0.2, 0.07, 0.14, 'concrete', bottom=True)     # marble sill
    m.box(0, H / 2 + 0.05, 0.03, W + 0.16, 0.1, 0.06, 'concrete', bottom=True)       # lintel
    for s in (-1, 1): m.box(s * (W / 2 + 0.035), 0, 0.025, 0.07, H, 0.05, 'paint')   # jambs (plaster)
    # two leaves folded open flat against the wall, a louvred panel each: stiles, rails and the louvres between
    lw = W / 2
    for s in (-1, 1):
        cx = s * (W / 2 + 0.07 + lw / 2)
        m.box(cx - lw / 2 + 0.025, 0, 0.03, 0.05, H, 0.03, 'wood'); m.box(cx + lw / 2 - 0.025, 0, 0.03, 0.05, H, 0.03, 'wood')
        for y in (-H / 2 + 0.03, 0.0, H / 2 - 0.03): m.box(cx, y, 0.03, lw, 0.06, 0.03, 'wood')
        n = 9 if hi else 2
        for half in (-1, 1):
            y0, y1 = (-H / 2 + 0.06, -0.03) if half < 0 else (0.03, H / 2 - 0.06)
            for i in range(n):
                y = y0 + (i + 0.5) * (y1 - y0) / n
                m.box(cx, y, 0.03, lw - 0.1, (y1 - y0) / n * (0.7 if hi else 1.0), 0.012 if hi else 0.02, 'wood')
        if hi:
            m.box(cx - s * (lw / 2 - 0.01), H / 2 - 0.2, 0.05, 0.02, 0.06, 0.03, 'steel')  # hinges
            m.box(cx - s * (lw / 2 - 0.01), -H / 2 + 0.2, 0.05, 0.02, 0.06, 0.03, 'steel')


# ─────────────────────────── the White City balcony ───────────────────────────
def outline(depth, r, n):
    """the plan of a balcony one metre wide from the wall (z = -0.55) out to the front, its two front corners rounded
    (radius r metres in depth, r / 3.5 across: round on the usual 3.5 m bay, a little long on a wider one)"""
    zw, zf, rx = -0.55, -0.55 + depth, r / 3.5
    pts = [(-0.5, zw)]
    for i in range(n + 1):
        a = math.pi / 2 * i / n
        pts.append((-0.5 + rx - rx * math.cos(a), zf - r + r * math.sin(a)))
    for i in range(n + 1):
        a = math.pi / 2 * (n - i) / n
        pts.append((0.5 - rx + rx * math.cos(a), zf - r + r * math.sin(a)))
    pts.append((0.5, zw))
    return pts


def slab(m, y0, y1, pts, mat):
    bot = [m.v(x, y0, z) for x, z in pts]; top = [m.v(x, y1, z) for x, z in pts]
    k = len(pts)
    for i in range(k - 1):
        m.face([bot[i], bot[i + 1], top[i + 1], top[i]], mat)
    m.face(list(reversed(top)), mat); m.face(bot, mat)


def band(m, y0, y1, outer, inner, mat, inmat):
    """a wall of the plan's outline from y0 to y1: its outer face, its inner face and its top (open at the wall)"""
    ob = [m.v(x, y0, z) for x, z in outer]; ot = [m.v(x, y1, z) for x, z in outer]
    ib = [m.v(x, y0, z) for x, z in inner]; it = [m.v(x, y1, z) for x, z in inner]
    for i in range(len(outer) - 1):
        m.face([ob[i], ob[i + 1], ot[i + 1], ot[i]], mat)
        m.face([ib[i + 1], ib[i], it[i], it[i + 1]], inmat)
        m.face([ot[i], ot[i + 1], it[i + 1], it[i]], mat)


def balcony_tlv(m, hi):
    depth, r = 1.1, 0.42
    n = 8 if hi else 4
    edge = outline(depth, r, n)
    slab(m, -0.075, 0.075, edge, 'paint')
    if hi: slab(m, -0.09, -0.075, outline(depth - 0.05, r - 0.04, n), 'paintdim')   # the drip groove under the edge
    inner = [(x * 0.9, z) for x, z in outline(depth - 0.1, r - 0.1, n)]
    band(m, 0.075, 0.9, edge, inner, 'paint', 'paintdim')                              # the solid parapet
    cop_o, cop_i = outline(depth + 0.015, r + 0.015, n), [(x * 0.89, z) for x, z in outline(depth - 0.115, r - 0.115, n)]
    band(m, 0.9, 0.95, [(x * 1.01, z) for x, z in cop_o], cop_i, 'concrete', 'concrete')  # its coping
    # the tubular rail standing on the coping: posts and one top tube
    posts = 6 if hi else 2
    for i in range(posts):
        x = -0.42 + 0.84 * i / (posts - 1)
        m.box(x, 1.1, -0.55 + depth - 0.05, 0.03 if hi else 0.04, 0.3, 0.03 if hi else 0.04, 'steel')
    m.box(0, 1.26, -0.55 + depth - 0.05, 0.95, 0.035, 0.035, 'steel')
    if hi: m.box(0, 1.12, -0.55 + depth - 0.05, 0.95, 0.02, 0.02, 'steel')


class FromWall:
    """the pieces are drawn from the wall's plane (z = 0 at the wall); the game stands them at its pane, 5 cm out from the
    wall (district.ts), so every box is moved back by that much: the slats and their guides are drawn 2.5 cm in front of
    the pane, the surround, sill and box stand on the wall"""
    def __init__(self, m): self.m = m
    def box(self, cx, cy, cz, *a, **k): return self.m.box(cx, cy, cz - 0.05, *a, **k)


PIECES = [('window-tlv', (0.0, 0.5, 0.5, 0.5), window_tlv, 0.012), ('window-ath', (0.5, 0.5, 0.5, 0.5), window_ath, 0.01),
          ('balcony-tlv', (0.0, 0.0, 1.0, 0.5), balcony_tlv, 0.02)]


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mats = b.make_materials()
    items, stats = [], {}
    for name, cell, fn, bw in PIECES:
        hi = b.Mesh(); fn(FromWall(hi) if name.startswith('window') else hi, True)
        ho = hi.obj(name + '_hi', mats); bevel(ho, bw, 3)
        # the game mesh is the high copy with its bevels applied, decimated to the piece's budget (lod-pipeline): every
        # slat and rail stays in the silhouette; what the decimation flattens comes back from the bake
        hd = ho.copy(); hd.data = ho.data.copy(); hd.name = name; hd.data.name = name; bpy.context.collection.objects.link(hd)
        bpy.ops.object.select_all(action='DESELECT'); hd.select_set(True); bpy.context.view_layer.objects.active = hd
        for md in list(hd.modifiers): bpy.ops.object.modifier_apply(modifier=md.name)
        stats[name + '_high'] = b.tri_count(hd)
        if b.tri_count(hd) > BUDGET[name]:
            d = hd.modifiers.new('dec', 'DECIMATE'); d.decimate_type = 'COLLAPSE'; d.ratio = BUDGET[name] / b.tri_count(hd); d.use_collapse_triangulate = True
            bpy.ops.object.modifier_apply(modifier='dec')
        b.unwrap_into(hd, cell, angle=50)
        items.append((hd, [ho], cell))
    if not b.NOBAKE:
        tex = b.bake_all(items, mats)
        for k, a in tex.items(): b.save_png(os.path.join(OUT, f'facade-hd-{k}.png'), a)
    objs = []
    for lo, highs, _cell in items:
        base = lo.name; lo.location = (0, 0, 0)
        lo.name = base + '_hd0'; lo.data.name = base + '_hd0'
        l1 = b.decimate_copy(lo, max(24, b.tri_count(lo) // 2), base + '_hd1')
        objs += [lo, l1]; stats[lo.name] = b.tri_count(lo); stats[l1.name] = b.tri_count(l1)
        for h in highs: bpy.data.objects.remove(h)
    b.export(os.path.join(OUT, 'facade-hd.glb'), objs)
    json.dump({'res': b.RES, 'tris': stats}, open(os.path.join(OUT, 'stats-facade.json'), 'w'), indent=1)
    print('STATS', json.dumps(stats), flush=True)


main()
