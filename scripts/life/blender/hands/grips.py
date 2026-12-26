"""LIFE · the hands that HOLD something, for the close-up games: a fist round a handle and a flat thing between thumb and
fingers, a grown man's and a boy's. Every hand comes twice from one lens: whole, and only what stands in front of the thing
it holds (`-on`), so a scene draws the hand, the thing, and the fingers over it. A pen and a drum stick are photographed IN
the hand (`write`, `stick`): laid over a pointing thumb they were held by nobody (26.12.2026).

  node scripts/life/blender/walk/pose.mjs <tools> scripts/life/blender/hands/grips.json <posed>
  python with the `bpy` wheel -> grips.py <posed> <out> [samples] [keep]     (public/life/games/grips.webp, grips-atlas.json)
"""
import json, os, sys
SRC, OUT, SPP = sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 36
KEEP = 'keep' in sys.argv; sys.argv = ['hands.py', SRC, OUT, 'none']
HERE = os.path.dirname(os.path.abspath(__file__)); exec(compile(open(os.path.join(HERE, 'hands.py'), encoding='utf8').read(), 'hands.py', 'exec'))
from PIL import Image, ImageChops


def thumb():
    """his own thumb from above, its nail to the lens, the other fingers folded beside it, his forearm coming from below"""
    from mathutils import Matrix
    J = person('thumb', 0); a, b, w, i, p = (J[k] for k in ('thumb_02_r', 'thumb_03_r', 'hand_r', 'index_01_r', 'pinky_01_r')); up = (b - a).normalized(); k = (J['middle_01_r'] - w).length
    n = (i - w).cross(p - w).normalized(); n = (n - up * n.dot(up)).normalized(); t = 3 * math.tau / 8; z = n * math.cos(t) + up.cross(n) * math.sin(t); tip = b + up * k * .29
    c = S.camera; x = up.cross(z).normalized(); c.data.ortho_scale = k * 3.6; c.location = tip - x * k * .75 - up * k * 1.5 + z * 1.2; c.rotation_euler = Matrix((x, up, z)).transposed().to_euler(); c.data.clip_start = 1.2 - k * 1.5; c.data.clip_end = 1.2 + k * 1.1
    L = bpy.data.lights.new('thumb', 'AREA'); L.energy = 9; L.size = .6; L.color = (1, .88, .76); o = bpy.data.objects.new('thumb', L); o.location = tip + z * .8 + up * .5; o.rotation_euler = (tip - o.location).to_track_quat('-Z', 'Y').to_euler(); S.collection.objects.link(o)


def knit(only=None):
    """one smooth skin instead of the game's own few faces; `only`: keep what lies where that file's faces lie (the fingers over the thing)"""
    from mathutils.kdtree import KDTree
    tree = None
    if only:
        had = set(S.objects); bpy.ops.import_scene.gltf(filepath=only); new = [o for o in S.objects if o not in had]; pts = [o.matrix_world @ f.center for o in new if o.type == 'MESH' for f in o.data.polygons]; tree = KDTree(len(pts)); [tree.insert(q, i) for i, q in enumerate(pts)]; tree.balance(); [bpy.data.objects.remove(o) for o in new]
    for o in [o for o in S.objects if o.type == 'MESH' and len(o.data.vertices) > 50]:
        me = o.data; bm = bmesh.new(); bm.from_mesh(me); on = bm.faces.layers.int.new('on')
        for f in bm.faces: f.smooth = True; f[on] = int(not tree or tree.find(o.matrix_world @ f.calc_center_median())[2] < 1e-5)
        if tree and not any(f[on] for f in bm.faces): bm.free(); bpy.data.objects.remove(o); continue
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bm.to_mesh(me); bm.free(); m = o.modifiers.new('s', 'SUBSURF'); m.levels = m.render_levels = 2
        if tree:
            fine = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); o.modifiers.clear(); o.data = fine; bm = bmesh.new(); bm.from_mesh(fine); on = bm.faces.layers.int['on']
            bmesh.ops.delete(bm, geom=[f for f in bm.faces if not f[on]], context='FACES'); bm.to_mesh(fine); bm.free()


def held(n):
    """the hand that writes, from its thumb's side, and the fist round a drum stick, from its back: the thing stands in it. Gives where its point is in the picture"""
    from mathutils import Matrix
    from bpy_extras.object_utils import world_to_camera_view
    J = person(n, 0); knit(); w, i, m, p = (J[k] for k in ('hand_r', 'index_01_r', 'middle_01_r', 'pinky_01_r')); up = (m - w).normalized(); out = (i - w).cross(p - w).normalized(); k = (m - w).length; side = (i - p).normalized()
    tip = lambda f: J[f + '_03_r'] + (J[f + '_03_r'] - J[f + '_02_r']).normalized() * .022
    if n == 'write':
        a = (tip('index') + tip('thumb')) / 2; ax = (i * .75 + J['thumb_02_r'] * .25 + side * .02 - a).normalized(); point = a - ax * .034; z = side - out * .3; at = m - up * k * .35
        T = [turned('dark', [(0, 0), (.0012, .001), (.0045, .02), (.005, .03), (.005, .14), (0, .142)]), turned('steel', [(.0051, .1), (.0056, .102), (.0056, .108), (.0051, .11)])]
    else:
        c = lambda f: (J[f + '_01_r'] + J[f + '_02_r'] + J[f + '_03_r'] + tip(f)) / 4; ax = (c('index') - c('pinky')).normalized(); point = c('pinky') + ax * .27; a = c('pinky') - ax * .05; z = side * .6 - out * .8; at = m - up * k * .35 + side * .05
        T = [turned('wood', [(0, 0), (.0085, 0), (.008, .24), (.0055, .32)])]
    for o in T: o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(ax); o.location = point if n == 'write' else a
    z.normalize(); y = (up - z * up.dot(z)).normalized(); x = y.cross(z); c = S.camera; c.data.ortho_scale = k * 4.4; c.location = at + z * 1.2; c.rotation_euler = Matrix((x, y, z)).transposed().to_euler(); c.data.clip_start = 1.2 - k * 1.8; c.data.clip_end = 1.2 + k * 1.8
    L = bpy.data.lights.new('held', 'AREA'); L.energy = 10; L.size = .6; L.color = (1, .88, .76); o = bpy.data.objects.new('held', L); o.location = at + z * .8 + y * .5 - x * .4; o.rotation_euler = (at - o.location).to_track_quat('-Z', 'Y').to_euler(); S.collection.objects.link(o)
    bpy.context.view_layer.update(); q = world_to_camera_view(S, c, point); return q.x, 1 - q.y


TIP = {'thumb': (.5 + .75 / 3.6, .5 - 1.5 / 3.6)}
rows = []
for j in json.load(open(os.path.join(HERE, 'grips.json'))):
    n = j['out']
    for tag in ('', '-on') if 'on' in j else ('',):
        if os.path.exists(os.path.join(OUT, n + tag + '.png')) and KEEP: continue
        stage()
        if n in ('write', 'stick'): TIP[n] = held(n); json.dump(TIP[n], open(os.path.join(OUT, n + '.tip'), 'w'))
        elif n == 'thumb': thumb(); knit()
        else: palm(n); knit(os.path.join(SRC, n + '-on.glb') if tag else None)
        S.render.resolution_x = S.render.resolution_y = 1000 if n == 'thumb' else 1100 if n in ('write', 'stick') else 900; S.cycles.samples = SPP; S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'; S.view_settings.exposure = .55
        S.render.filepath = os.path.join(OUT, n + tag + '.png'); bpy.ops.render.render(write_still=True)
    a = Image.open(os.path.join(OUT, n + '.png')).convert('RGBA'); b = Image.open(os.path.join(OUT, n + '-on.png')).convert('RGBA') if 'on' in j else None; box = a.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox(); rows.append((n, a.crop(box), b and b.crop(box), (box, a.width)))
for n in ('write', 'stick'): TIP[n] = json.load(open(os.path.join(OUT, n + '.tip')))
step = lambda v: (v + 5) // 4 * 4
top = [r for r in rows if r[2]]; W = max(sum(step(r[1].width) * 2 for r in top), sum(step(r[1].width) for r in rows if not r[2])); low = step(max(r[1].height for r in top)); H = low + max(r[1].height for r in rows if not r[2]); sheet = Image.new('RGBA', (W, H)); at = {}; x = under = 0
for n, a, b, (box, full) in rows:
    # the middle of the picture is the middle of the palm (of the thumb: its tip): where it falls in the cut-out, across and down
    tx, ty = TIP.get(n, (.5, .5)); mid = [round((full * tx - box[0]) / a.width, 3), round((full * ty - box[1]) / a.height, 3)]
    if not b: sheet.paste(a, (under, low)); at[n] = [under, low, a.width, a.height, *mid]; under += step(a.width); continue
    # the fingers over the thing are the same fingers: lit alone they came out paler than their own hand (26.12.2026)
    deep = a.getchannel('A').point(lambda v: 255 if v > 150 else 0); lit = b.getchannel('A'); b.paste(a.convert('RGB'), (0, 0), deep); b.putalpha(ImageChops.darker(lit, ImageChops.lighter(deep, a.getchannel('A'))))
    for t, im in (('', a), ('-on', b)): sheet.paste(im, (x, 0)); at[n + t] = [x, 0, im.width, im.height, *mid]; x += step(im.width)
if SPP >= 32:
    sheet.save('public/life/games/grips.webp', quality=84, method=6, alpha_quality=92); json.dump(at, open('lib/life/hood/acts/scenes/grips-atlas.json', 'w'), separators=(',', ':')); open('lib/life/hood/acts/scenes/grips-atlas.json', 'a').write('\n')
sheet.save(os.path.join(OUT, 'sheet.png')); print(W, H, at)
