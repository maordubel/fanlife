"""LIFE · the film kit: the two of them on the terrace at Leoforos, and what they had hidden. python end.py e1|e2 <dump> <out> --from --to --step --scale --samples"""
import sys, os, argparse, time, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
from faces import people, groom
A = argparse.ArgumentParser(); A.add_argument('shot'); A.add_argument('dump'); A.add_argument('out')
for k, v in (('from', 0), ('to', 0), ('step', 1), ('scale', 100), ('samples', 48)): A.add_argument('--' + k, dest=k + '_', type=int, default=v)
A.add_argument('--wide', default=''); A.add_argument('--road', default=''); A = A.parse_args(); FPS = 24; R = random.Random(5); D = lambda n: os.path.join(A.dump, n)
ease = lambda u: (lambda x: x * x * (3 - 2 * x))(max(0, min(1, u))); lerp = lambda a, c, u: tuple(x + (y - x) * u for x, y in zip(a, c))
S = reset(1920, 1080, samples=A.samples_, fps=FPS, scale=A.scale_); S.cycles.transparent_max_bounces = 48; os.makedirs(A.out, exist_ok=True)
q = Scene(D(A.shot), tweak=people); HAIR = groom(q.groups['driver']) if A.shot == 'e2' else []; BACK = A.shot == 'e1'
N = q.meta['frames']; con = flat('con', (.30, .28, .26), noise=.35)

class Crowd:
    def __init__(s):
        s.q = Scene(D('pcrowd'), tweak=people); s.src = []
        for g, objs in s.q.groups.items():
            c = bpy.data.collections.new('crowd' + g); s.src.append(c)
            for x in objs: bpy.context.scene.collection.objects.unlink(x); c.objects.link(x)
    def put(s, x, y, z, turn=0, i=None):
        e = bpy.data.objects.new('p', None); e.instance_type = 'COLLECTION'; e.instance_collection = s.src[(R.randrange(16) if i is None else i) % 16]; e.location = b(x, y, z); e.rotation_euler = (0, 0, turn); bpy.context.scene.collection.objects.link(e); return e
    def frame(s, t): k = int(t * 30) % 118; s.q.frame(k if k < 60 else 118 - k)

class Can:
    """a green smoke canister: the tin, its two bands, its cap and the ring that starts it"""
    def __init__(s, who):
        s.w = who; s.o = bpy.data.objects.new('can', None); bpy.context.scene.collection.objects.link(s.o); g = flat('tin', (.015, .24, .075), .38); w = flat('band', (.80, .79, .74), .5); k = flat('cap', (.02, .022, .02), .4); m = flat('ring', (.7, .7, .68), .25); m.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value = 1
        import bmesh
        for r, z0, z1, c in ((.0265, -.085, .07, g), (.0272, .022, .045, w), (.0272, -.06, -.052, w), (.0235, .07, .088, k), (.012, .088, .097, k)):
            me = bpy.data.meshes.new('c'); B = bmesh.new(); bmesh.ops.create_cone(B, cap_ends=True, segments=40, radius1=r, radius2=r, depth=z1 - z0); B.to_mesh(me); [setattr(f, 'use_smooth', len(f.vertices) == 4) for f in me.polygons]; me.materials.append(c); o = bpy.data.objects.new('c', me); o.location = (0, 0, (z0 + z1) / 2); o.parent = s.o; bpy.context.scene.collection.objects.link(o)
        bpy.ops.mesh.primitive_torus_add(major_radius=.013, minor_radius=.0016, major_segments=40); o = bpy.context.object; o.data.materials.append(m); o.location = (.016, 0, .1); o.rotation_euler = (1.2, .3, 0); o.parent = s.o; s.ring = o
    def set(s, at, up): s.o.location = b(*at); s.o.rotation_euler = (b(*up)).to_track_quat('Z', 'Y').to_euler(); bpy.context.view_layer.update()
    def tip(s): return s.o.matrix_world @ Vector((0, 0, .1))

class Plume:
    """green smoke that climbs out of a tin: puffs, each its own moving noise, wider and thinner as it goes"""
    def __init__(s, tip, t0, rate=24, life=3.8, seed=1, dens=.85):
        s.tip, s.t0, s.life, s.dens = tip, t0, life, dens; r = random.Random(seed); s.p = []
        for k in range(int(rate * (N / FPS - t0)) if N / FPS > t0 else 0):
            me = bpy.data.meshes.new('puff'); me.from_pydata([(-1, -1, 0), (1, -1, 0), (1, 1, 0), (-1, 1, 0)], [], [(0, 1, 2, 3)]); me.uv_layers.new().data.foreach_set('uv', [0, 0, 1, 0, 1, 1, 0, 1])
            m = bpy.data.materials.new('puff'); m.use_nodes = True; T, L = m.node_tree.nodes, m.node_tree.links; T.clear(); c = T.new('ShaderNodeTexCoord'); mp = T.new('ShaderNodeMapping'); n = T.new('ShaderNodeTexNoise'); n.noise_dimensions = '4D'; n.inputs['Scale'].default_value = r.uniform(1.6, 2.4); n.inputs['Detail'].default_value = 7; n.inputs['Roughness'].default_value = .62; n.inputs['Distortion'].default_value = .5; mp.inputs[1].default_value = (r.random() * 50, r.random() * 50, 0); L.new(c.outputs['UV'], mp.inputs[0]); L.new(mp.outputs[0], n.inputs['Vector'])
            sp = T.new('ShaderNodeMapping'); sp.inputs[1].default_value = (-1, -1, 0); sp.inputs[3].default_value = (2, 2, 0); gr = T.new('ShaderNodeTexGradient'); gr.gradient_type = 'SPHERICAL'; L.new(c.outputs['UV'], sp.inputs[0]); L.new(sp.outputs[0], gr.inputs[0])
            rg = T.new('ShaderNodeMapRange'); rg.interpolation_type = 'SMOOTHSTEP'; rg.inputs[1].default_value = .40; rg.inputs[2].default_value = .60; L.new(n.outputs[0], rg.inputs[0]); g2 = T.new('ShaderNodeMapRange'); g2.interpolation_type = 'SMOOTHSTEP'; g2.inputs[1].default_value = 0; g2.inputs[2].default_value = .75; L.new(gr.outputs[1], g2.inputs[0]); x = T.new('ShaderNodeMath'); x.operation = 'MULTIPLY'; L.new(rg.outputs[0], x.inputs[0]); L.new(g2.outputs[0], x.inputs[1]); d = T.new('ShaderNodeMath'); d.operation = 'MULTIPLY'; L.new(x.outputs[0], d.inputs[0])
            cr = T.new('ShaderNodeMix'); cr.data_type = 'RGBA'; cr.inputs[6].default_value = (.002, .045, .014, 1); cr.inputs[7].default_value = (.10, .66, .26, 1); sx = T.new('ShaderNodeSeparateXYZ'); L.new(c.outputs['UV'], sx.inputs[0]); mr = T.new('ShaderNodeMapRange'); mr.inputs[1].default_value = .40; mr.inputs[2].default_value = .64; L.new(n.outputs[0], mr.inputs[0]); ad = T.new('ShaderNodeMath'); ad.operation = 'MULTIPLY_ADD'; L.new(mr.outputs[0], ad.inputs[0]); ad.inputs[1].default_value = .75; ly = T.new('ShaderNodeMath'); ly.operation = 'MULTIPLY'; ly.inputs[1].default_value = .3; L.new(sx.outputs[1], ly.inputs[0]); L.new(ly.outputs[0], ad.inputs[2]); L.new(ad.outputs[0], cr.inputs[0]); e = T.new('ShaderNodeEmission'); L.new(cr.outputs[2], e.inputs[0]); e.inputs[1].default_value = r.uniform(.65, 1.0); tr = T.new('ShaderNodeBsdfTransparent'); mx = T.new('ShaderNodeMixShader'); L.new(d.outputs[0], mx.inputs[0]); L.new(tr.outputs[0], mx.inputs[1]); L.new(e.outputs[0], mx.inputs[2]); out = T.new('ShaderNodeOutputMaterial'); L.new(mx.outputs[0], out.inputs[0])
            me.materials.append(m); o = bpy.data.objects.new('puff', me); bpy.context.scene.collection.objects.link(o); o.visible_shadow = o.visible_diffuse = o.visible_glossy = False
            s.p.append((o, d, n, t0 + k / rate, r.uniform(-1, 1), r.uniform(-1, 1), r.uniform(.8, 1.2), r.random() * 6.28))
    def frame(s, t):
        rot = S.camera.matrix_world.to_quaternion()
        for o, d, n, born, dx, dz, k, spin in s.p:
            a = t - born; o.hide_render = a <= 0 or a > s.life
            if o.hide_render: continue
            # it leaves where the tin was at that moment, shoots up, then hangs and drifts
            u = 1 - math.exp(-a * 1.1); c = s.tip(born) + Vector((dx * (.34 * u + .16 * a), (.62 + dz * .22) * u + .10 * a, .03 + (.52 * u + .05 * a) * k * (1 - .45 * abs(dx)))); w = (.055 + .56 * u + .13 * a) * k; o.location = c; o.scale = (w, w, w); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = rot @ Quaternion((0, 0, 1), a * .25 * dx)
            d.inputs[1].default_value = s.dens * min(1, a / .12) * (1 - ease((a - s.life * .45) / (s.life * .55))); n.inputs['W'].default_value = born * 3 + a * .55
from mathutils import Quaternion

H = {w: q.meta['hands'][w] for w in ('driver', 'pass')}; cans = {w: Can(w) for w in H}
def hand(w, t): f = max(0, min(N - 1, t * FPS)); i = int(f); j = min(N - 1, i + 1); return lerp(H[w][i][1], H[w][j][1], f - i)
def hold(w, t):
    """where the tin is, and which way it stands"""
    h = hand(w, t)
    if BACK:
        x = -.38 if w == 'driver' else .38; hid = (x + (.088 if w == 'driver' else .066), .812 if w == 'driver' else .826, .118 if w == 'driver' else .110), (.08, 1, -.50); u = ease((t - TAKE) / .16); up = (.10, 1, .20); at = (h[0], h[1] + .03, h[2] + .01); return lerp(hid[0], at, u), lerp(hid[1], up, u)
    return (h[0], h[1] + .025, h[2] + .005), (.04 if w == 'driver' else -.04, 1, .10)
TAKE = 1.31
crowd = None if os.environ.get('BARE') else Crowd()
if BACK: # over their shoulders: the rows below them, and the ground
    world((.012, .017, .038), 1); S.collection.objects
    pl = bpy.data.materials.new('ground'); pl.use_nodes = True; T, L = pl.node_tree.nodes, pl.node_tree.links; im = T.new('ShaderNodeTexImage'); im.image = bpy.data.images.load(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'leoforos.jpg')); e = T.new('ShaderNodeEmission'); e.inputs[1].default_value = 1.25; L.new(im.outputs[0], e.inputs[0]); L.new(e.outputs[0], T['Material Output'].inputs[0])
    me = bpy.data.meshes.new('g'); W, h0, h1, z = 20, -7.2, 15.3, -30; me.from_pydata([tuple(b(*p)) for p in ((-W, h0, z), (W, h0, z), (W, h1, z), (-W, h1, z))], [], [(0, 1, 2, 3)]); me.uv_layers.new().data.foreach_set('uv', [0, 0, 1, 0, 1, 1, 0, 1]); me.materials.append(pl); S.collection.objects.link(bpy.data.objects.new('g', me))
    for r in range(7): box(-9, 9, -4, -.40 * r, .35 - .8 * (r + 1) if r else -.45, .8 if r == 0 else .35 - .8 * r, con)
    if crowd:
        for r in range(1, 7):
            x = -5.5
            while x < 5.5: crowd.put(x, -.40 * r, .0 - .8 * r, math.pi + R.uniform(-.2, .2)); x += .56 * R.uniform(.92, 1.15)
        for x, i in ((-1.12, 3), (1.14, 9), (-1.75, 5), (1.8, 12)): crowd.put(x, 0, -.05, math.pi + R.uniform(-.15, .15), i)
    area((-1.6, 3.4, 2.8), (0, 1.1, 0), 1.4, 70, (1, .88, .74)); area((3.2, 2.6, -2.4), (0, 1.3, 0), 1.6, 120, (.62, .82, 1)); area((-3.4, 3.2, -2.6), (0, 1.3, 0), 1.6, 110, (.30, 1, .52)); area((0, 6, -4), (0, 0, -4), 5, 420, (.8, .9, 1))
    def cam(t): u = ease(t / 1.35); v = ease((t - 1.40) / 1.2); camera(lerp(lerp((-.08, 1.02, 1.50), (-.03, 1.00, 1.28), u), (0, 1.40, 2.25), v), lerp(lerp((-.02, .95, 0), (0, .945, 0), u), (0, 1.48, -.4), v), 50, 2.4, 1.32 + .1 * (1 - u) + .72 * v)
else:
    world((.012, .017, .038), 1); box(-9, 9, -.3, 0, -.8, 3, con)
    for i in range(14): box(-16, 16, -.6, i * .38, -.75 - i * .78, -.75 - (i + 1) * .78 - .02, con)
    if crowd:
        for r in range(14):
            x = -8 + R.random() * .5
            while x < 8: crowd.put(x, r * .38, -1.05 - r * .78, R.uniform(-.2, .2)); x += .52 * R.uniform(.9, 1.15)
        for x, i in ((-1.05, 4), (1.07, 1), (-1.66, 8), (1.7, 10)): crowd.put(x, 0, -.15, -x * .06, i)
    area((2.1, 3.3, 3.2), (0, 1.4, 0), 1.1, 62, (1, .88, .74)); area((-3.4, 2.4, 1.6), (0, 1.3, 0), 1.6, 26, (.25, 1, .48)); area((0, 4.6, -2.3), (0, 1.5, 0), 1.6, 120, (.74, .92, 1)); up_ = area((0, 7.5, -4), (0, 1, -6), 6, 900, (.8, .92, 1))
    GO = {'driver': 1.36, 'pass': 1.46}
    tips = {w: (lambda t, w=w: b(*lerp(*[hold(w, t)[0]] * 2, 0)) + Vector((0, 0, .1))) for w in H}; plumes = [Plume(tips[w], GO[w], seed=3 + k) for k, w in enumerate(H)]
    class Flood(Plume): # and at the last it comes over the lens
        def frame(s, t):
            rot = S.camera.matrix_world.to_quaternion(); C = S.camera.matrix_world
            for o, d, n, born, dx, dz, k, spin in s.p:
                a = t - born; o.hide_render = a <= 0
                if o.hide_render: continue
                o.location = C @ Vector((dx * .75, -.95 + .55 * a + dz * .15, -1.15 - .35 * abs(dz))); w = (.45 + .35 * a) * k; o.scale = (w, w, w); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = rot; d.inputs[1].default_value = .95 * ease(a / .5); n.inputs['W'].default_value = born * 3 + a * .5
    plumes.append(Flood(None, 3.05, rate=16, seed=11))
    glow = {}
    for w in H: l = bpy.data.lights.new('g', 'POINT'); l.color = (.18, 1, .42); l.shadow_soft_size = .3; o = bpy.data.objects.new('g', l); S.collection.objects.link(o); glow[w] = (l, o)
    def cam(t): u = ease(t / 4.3); camera(lerp((.08, 1.44, 1.80), (0, 1.36, 2.80), u), lerp((0, 1.43, 0), (0, 1.80, 0), u), 41, 2.4, 1.78 + 1.0 * u)
for i in range(A.from_, A.to_ or N, A.step_):
    f = os.path.join(A.out, f'{A.shot}-{i:04d}.png')
    if os.path.exists(f): continue
    t0 = time.time(); t = i / FPS; q.frame(i); [h.frame() for h in HAIR]; crowd and crowd.frame(t); cam(t); bpy.context.view_layer.update()
    for w, c in cans.items():
        at, up = hold(w, t); c.set(at, up)
        if not BACK: c.ring.hide_render = t > GO[w] - .1; l, o = glow[w]; o.location = b(at[0], at[1] + .45, at[2] + .15); l.energy = 26 * ease((t - GO[w]) / .5) * (.9 + .1 * math.sin(t * 17))
    if not BACK: [p.frame(t) for p in plumes]
    S.render.filepath = f; bpy.ops.render.render(write_still=True); print(i, round(time.time() - t0, 1), flush=True)
