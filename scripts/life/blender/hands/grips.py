"""LIFE · the hands that HOLD something, for the close-up games: a fist round a handle and a flat thing between thumb and
fingers, a grown man's and a boy's. Every hand comes twice from one lens: whole, and only what stands in front of the thing
it holds (`-on`), so a scene draws the hand, the thing, and the fingers over it.

  node scripts/life/blender/walk/pose.mjs <tools> scripts/life/blender/hands/grips.json <posed>
  python with the `bpy` wheel -> grips.py <posed> <out> [samples] [keep]     (public/life/games/grips.webp, grips-atlas.json)
"""
import json, os, sys
SRC, OUT, SPP = sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 36
KEEP = 'keep' in sys.argv; sys.argv = ['hands.py', SRC, OUT, 'none']
HERE = os.path.dirname(os.path.abspath(__file__)); exec(compile(open(os.path.join(HERE, 'hands.py'), encoding='utf8').read(), 'hands.py', 'exec'))
from PIL import Image


def thumb():
    """his own thumb from above, its nail to the lens, the other fingers folded beside it, his forearm coming from below"""
    from mathutils import Matrix
    J = person('thumb', 0); a, b, w, i, p = (J[k] for k in ('thumb_02_r', 'thumb_03_r', 'hand_r', 'index_01_r', 'pinky_01_r')); up = (b - a).normalized(); k = (J['middle_01_r'] - w).length
    n = (i - w).cross(p - w).normalized(); n = (n - up * n.dot(up)).normalized(); t = 3 * math.tau / 8; z = n * math.cos(t) + up.cross(n) * math.sin(t); tip = b + up * k * .29
    c = S.camera; x = up.cross(z).normalized(); c.data.ortho_scale = k * 3.6; c.location = tip - x * k * .75 - up * k * 1.5 + z * 1.2; c.rotation_euler = Matrix((x, up, z)).transposed().to_euler(); c.data.clip_start = 1.2 - k * 1.5; c.data.clip_end = 1.2 + k * 1.1
    L = bpy.data.lights.new('thumb', 'AREA'); L.energy = 9; L.size = .6; L.color = (1, .88, .76); o = bpy.data.objects.new('thumb', L); o.location = tip + z * .8 + up * .5; o.rotation_euler = (tip - o.location).to_track_quat('-Z', 'Y').to_euler(); S.collection.objects.link(o)


TIP = {'thumb': (.5 + .75 / 3.6, .5 - 1.5 / 3.6)}
rows = []
for j in json.load(open(os.path.join(HERE, 'grips.json'))):
    n = j['out']
    for tag in ('', '-on') if 'on' in j else ('',):
        if os.path.exists(os.path.join(OUT, n + tag + '.png')) and KEEP: continue
        if tag: json.dump(json.load(open(os.path.join(SRC, n + '.json'))), open(os.path.join(SRC, n + '-on.json'), 'w'))
        stage(); thumb() if n == 'thumb' else palm(n + tag)
        S.render.resolution_x = S.render.resolution_y = 1000 if n == 'thumb' else 900; S.cycles.samples = SPP; S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'; S.view_settings.exposure = .55
        S.render.filepath = os.path.join(OUT, n + tag + '.png'); bpy.ops.render.render(write_still=True)
    a = Image.open(os.path.join(OUT, n + '.png')).convert('RGBA'); b = Image.open(os.path.join(OUT, n + '-on.png')).convert('RGBA') if 'on' in j else None; box = a.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox(); rows.append((n, a.crop(box), b and b.crop(box), (box, a.width)))
step = lambda v: (v + 5) // 4 * 4
top = [r for r in rows if r[2]]; W = sum(step(r[1].width) * 2 for r in top); low = step(max(r[1].height for r in top)); H = low + max(r[1].height for r in rows if not r[2]); sheet = Image.new('RGBA', (W, H)); at = {}; x = under = 0
for n, a, b, (box, full) in rows:
    # the middle of the picture is the middle of the palm (of the thumb: its tip): where it falls in the cut-out, across and down
    tx, ty = TIP.get(n, (.5, .5)); mid = [round((full * tx - box[0]) / a.width, 3), round((full * ty - box[1]) / a.height, 3)]
    if not b: sheet.paste(a, (under, low)); at[n] = [under, low, a.width, a.height, *mid]; under += step(a.width); continue
    for t, im in (('', a), ('-on', b)): sheet.paste(im, (x, 0)); at[n + t] = [x, 0, im.width, im.height, *mid]; x += step(im.width)
if SPP >= 32:
    sheet.save('public/life/games/grips.webp', quality=84, method=6, alpha_quality=92); json.dump(at, open('lib/life/hood/acts/scenes/grips-atlas.json', 'w'), separators=(',', ':')); open('lib/life/hood/acts/scenes/grips-atlas.json', 'a').write('\n')
sheet.save(os.path.join(OUT, 'sheet.png')); print(W, H, at)
