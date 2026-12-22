"""blender -b --factory-startup --python scripts/life/blender/grounds/build.py -- <out> <ground> [--size 2048] [--samples 96] [--preview] [--nobake]
Writes <out>/<ground>/raw.glb, raw-lite.glb, <zone>-light.png (the baked light, sRGB, divided by the mood's scale), stats.json."""
import sys, os, json, math, time, pathlib, importlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import bpy, numpy as np
from kit import Acc, PLAN, v3, norm
argv = sys.argv[sys.argv.index('--') + 1:]; out, which = pathlib.Path(argv[0]) / argv[1], argv[1]
opt = lambda k, d: int(argv[argv.index(k) + 1]) if k in argv else d
SIZE, SAMPLES = opt('--size', 2048), opt('--samples', 96); out.mkdir(parents=True, exist_ok=True)
mod = importlib.import_module(which); M = mod.MOOD; A = Acc(11); mod.build(A); t0 = time.time()
dens = {z: round(A.pack(z, SIZE), 2) for z in ('near', 'far', 'way')}
stats = {'texels_per_metre': dens, 'tris': A.glb(out / 'raw.glb'), 'tris_lite': A.glb(out / 'raw-lite.glb', detail=False), 'spots': A.spots}
for k in ('tris', 'tris_lite'): stats[k + '_by_zone'] = {z: sum(v for n, v in stats[k].items() if n.startswith(z + '.')) for z in ('near', 'far', 'way')}
(out / 'stats.json').write_text(json.dumps(stats, indent=1)); print('STATS', dens, stats['tris_by_zone'], stats['tris_lite_by_zone'], flush=True)
if '--nobake' in argv: sys.exit(0)

bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.render.threads_mode = 'FIXED'; S.render.threads = min(4, os.cpu_count() or 4)
C = S.cycles; C.samples = SAMPLES; C.max_bounces = 5; C.diffuse_bounces = 4; C.sample_clamp_indirect = 4; C.use_adaptive_sampling = True; C.adaptive_threshold = .03
B = lambda p: (float(p[0]), float(-p[2]), float(p[1]))


def material(name, zone, img):
    """grey stand-ins with the wear of the place: dirt in the corners, streaks down the walls, worn edges; only their light is baked"""
    m = bpy.data.materials.new(f'{zone}.{name}'); m.use_nodes = True; nt = m.node_tree; N, Lk = nt.nodes, nt.links; b = N['Principled BSDF']; b.inputs['Roughness'].default_value = .9
    if name == 'lamp' or name == 'glow' or name == 'band':
        em = N.new('ShaderNodeEmission'); em.inputs['Color'].default_value = (1, .85, .65, 1) if name == 'glow' else (.9, .95, 1, 1); em.inputs['Strength'].default_value = {'lamp': 6, 'glow': .8, 'band': 1.2}[name]; Lk.new(em.outputs[0], N['Material Output'].inputs[0])
    elif name in ('mesh', 'pane', 'ours', 'theirs'):
        tr = N.new('ShaderNodeBsdfTransparent'); Lk.new(tr.outputs[0], N['Material Output'].inputs[0])
    else: b.inputs['Base Color'].default_value = (*[{'grass': (.12, .2, .07), 'asphalt': (.2, .2, .2), 'metal': (.4, .4, .42), 'roof': (.3, .3, .33)}.get(name, (.5, .48, .46))][0], 1)
    t = N.new('ShaderNodeTexImage'); t.image = img; t.name = 'bake'; N.active = t; t.select = True
    return m


def zone_object(zone, img):
    qs = [q for q in A.q if q['zone'] == zone and not q.get('ghost')]; mats = sorted({q['mat'] for q in qs}); V = np.array([B(p) for q in qs for p in q['p']], 'f4')
    me = bpy.data.meshes.new(zone); n = len(qs); me.vertices.add(n * 4); me.loops.add(n * 4); me.polygons.add(n); me.vertices.foreach_set('co', V.ravel()); me.loops.foreach_set('vertex_index', np.arange(n * 4, dtype='i4'))
    me.polygons.foreach_set('loop_start', np.arange(0, n * 4, 4, dtype='i4'))
    for k in mats: me.materials.append(material(k, zone, img))
    me.polygons.foreach_set('material_index', np.array([mats.index(q['mat']) for q in qs], 'i4')); uv = me.uv_layers.new(name='lm'); uv.data.foreach_set('uv', np.array([c for q in qs for u in q['lm'] for c in u], 'f4')); me.update(); me.validate()
    ob = bpy.data.objects.new(zone, me); S.collection.objects.link(ob); return ob


def light(kind, loc, energy, col, size=4, aim=None, spot=None):
    d = bpy.data.lights.new('l', kind); d.energy = energy; d.color = col
    if kind == 'AREA': d.size = size
    elif kind != 'SUN': d.shadow_soft_size = size
    if spot: d.spot_size = math.radians(spot); d.spot_blend = .6
    o = bpy.data.objects.new('l', d); o.location = B(loc); S.collection.objects.link(o)
    if aim is not None:
        from mathutils import Vector
        o.rotation_euler = (Vector(B(aim)) - Vector(B(loc))).to_track_quat('-Z', 'Y').to_euler()
    return o


def sun(e, col, rot): o = light('SUN', (0, 50, 0), e, col); o.data.angle = math.radians(2.5); o.rotation_euler = [math.radians(a) for a in rot]; return o
def world(k, col):
    w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (*col, 1); bg.inputs[1].default_value = k


def lights(way):
    world(*(M.get('way_sky', M['sky']) if way else M['sky'])); s = M.get('way_sun') if way else M.get('sun')
    if s: sun(*s)
    if which == 'bowl' and not way:
        for x, z in ((-66, -8), (66, -8), (-92, -196), (92, -196)):
            light('SPOT', (x * .97, 46, z * .98), 260000, (.93, .96, 1), 3, (0, -7, -107), 95); light('POINT', (x * .95, 44, z), 26000, (.93, .96, 1), 3)
        for z in (11, 14.5, 18): light('POINT', (0, 2.7, z), 70, (1, .93, .84), .3)
        light('AREA', (0, 26, -40), 26000, (.92, .95, 1), 30, (0, 2, 12))
    if which == 'europe' and not way:
        for x, z, tx, tz in ((-10, -26, -10, -110), (-10, -136, -10, -50), (-47, -81, 20, -81), (27, -81, -40, -81)):
            for k in (-1, 0, 1):
                ax = k * 24; p = (x + ax, 16, z) if z != -81 else (x, 16, z + ax * 1.5); light('SPOT', p, 62000, (.95, .98, 1), 1.5, (tx + (ax if z != -81 else 0), -12, tz), 120)
        for x in (-16, 0, 16): light('AREA', (x, 12.5, -6), 1500, (.95, .97, 1), 6, (x, 0, -2))
        for z in (11, 14.5, 18): light('POINT', (0, 2.7, z), 90, (.97, .98, 1), .3)
    if which == 'quarter' and not way:
        for z in (11, 14.5, 18): light('POINT', (0, 2.7, z), 60, (1, .86, .68), .3)
        for x, z in ((-52, -24), (52, -30), (-52, -124), (52, -124)): light('SPOT', (x, 18, z), 24000, (1, .95, .88), 1, (0, -5, -73), 100)
    if way:
        L = PLAN[which]['approach']['length']
        if which == 'quarter': light('POINT', (0, 2.5, .3), 90, (1, .8, .55), .2); light('POINT', (0, 2.4, -4), 60, (1, .85, .65), .3); [light('POINT', (sx * 2.75, 4.7, z), 130, (1, .74, .48), .12) for sx, z in ((-1, 8.5), (1, 24), (-1, 38))]
        if which == 'bowl':
            for sx in (-1, 1):
                for k in range(4): light('POINT', (sx * 12, 8.2, 8 + k * 15), 1500, (1, .78, .54), .3)
            for x in (-15, -5, 5, 15, 25, -25): light('POINT', (x, 6.4, -2.6), 420, (1, .93, .84), .4)
            for x, y, z in ((-7.4, 2.3, 22), (7.4, 2.3, 34), (-13.4, 2.3, 27), (7.2, 2.3, 16)): light('POINT', (x, y, z), 130, (1, .74, .46), .2)
            light('AREA', (0, 2.8, .6), 160, (1, .95, .88), 4, (0, 0, 3)); light('POINT', (0, 2.6, -5), 120, (1, .95, .88), .3); light('AREA', (0, 45, -24), 30000, (.9, .95, 1), 14, (0, 0, 40))
        if which == 'europe':
            for sx in (-1, 1):
                for k in range(5): light('POINT', (sx * 9.7, 7.5, 6 + k * 13), 1200, (1, .82, .6), .25)
            for x, y, z, e in ((-6.6, 2.4, 22, 260), (-8.3, 2.5, 26.5, 90)): light('POINT', (x, y, z), e, (1, .72, .42), .25)  # the stall's own bulbs
            light('AREA', (0, 15, 4), 9000, (.8, .88, 1), 40, (0, 0, 16)); light('AREA', (0, 3.2, -.4), 220, (.95, .97, 1), 5, (0, 0, 2)); light('POINT', (0, 2.8, -5), 260, (.95, .97, 1), .4)
    return


def wear_nodes(ob):
    """the second pass: the wear, as a plain multiplier (emission), never lit"""
    for m in ob.data.materials:
        nt = m.node_tree; N, Lk = nt.nodes, nt.links
        if m.name.split('.')[1] in ('lamp', 'glow', 'band', 'mesh', 'pane', 'ours', 'theirs'): continue
        ao = N.new('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value = .55; ao.samples = 12
        geo = N.new('ShaderNodeNewGeometry'); sep = N.new('ShaderNodeSeparateXYZ'); Lk.new(geo.outputs['Position'], sep.inputs[0]); comb = N.new('ShaderNodeCombineXYZ')
        for i, k in enumerate((1.7, 1.7, .16)):
            mu = N.new('ShaderNodeMath'); mu.operation = 'MULTIPLY'; mu.inputs[1].default_value = k; Lk.new(sep.outputs[i], mu.inputs[0]); Lk.new(mu.outputs[0], comb.inputs[i])
        st = N.new('ShaderNodeTexNoise'); st.inputs['Scale'].default_value = 1.1; st.inputs['Detail'].default_value = 7; Lk.new(comb.outputs[0], st.inputs['Vector'])
        big = N.new('ShaderNodeTexNoise'); big.inputs['Scale'].default_value = .23; big.inputs['Detail'].default_value = 9; big.inputs['Roughness'].default_value = .68; Lk.new(geo.outputs['Position'], big.inputs['Vector'])
        def rng(src, a, b, c, d):
            r = N.new('ShaderNodeMapRange'); r.clamp = True; [r.inputs[i + 1].__setattr__('default_value', v) for i, v in enumerate((a, b, c, d))]; Lk.new(src, r.inputs[0]); return r.outputs[0]
        def mul(x, y): u = N.new('ShaderNodeMath'); u.operation = 'MULTIPLY'; Lk.new(x, u.inputs[0]); Lk.new(y, u.inputs[1]); return u.outputs[0]
        soft = m.name.split('.')[1] == 'plaster'  # a painted wall is dirty, not burnt: its peeling is the game's own mask
        v = mul(mul(rng(ao.outputs['AO'], .35, .95, .62 if soft else .58, 1.0), rng(st.outputs['Fac'], .36, .60, .88 if soft else .78, 1.0)), rng(big.outputs['Fac'], .36, .62, .95 if soft else .88, 1.02 if soft else 1.04))
        em = N.new('ShaderNodeEmission'); Lk.new(v, em.inputs['Color']); Lk.new(em.outputs[0], N['Material Output'].inputs[0])


def bake(ob, img, kind, samples):
    C.samples = samples; bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active = ob
    if kind == 'DIFFUSE': bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, margin=3, use_clear=True)
    else: bpy.ops.object.bake(type='EMIT', margin=3, use_clear=True)
    a = np.empty(SIZE * SIZE * 4, 'f4'); img.pixels.foreach_get(a); return a.reshape(SIZE, SIZE, 4)[:, :, :3].copy()


def smooth(a, k):
    """noise out, edges kept: OpenImageDenoise through the compositor"""
    src = bpy.data.images.new('src', SIZE, SIZE, float_buffer=True, alpha=False); src.colorspace_settings.name = 'Non-Color'; src.pixels.foreach_set(np.dstack([a, np.ones((SIZE, SIZE), 'f4')]).astype('f4').ravel()); src.update()
    sc = bpy.data.scenes.new('dn'); sc.use_nodes = True; nt = sc.node_tree; nt.nodes.clear(); sc.render.resolution_x = sc.render.resolution_y = SIZE; sc.render.resolution_percentage = 100; cd = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cd); sc.camera = cd
    i, d, o = nt.nodes.new('CompositorNodeImage'), nt.nodes.new('CompositorNodeDenoise'), nt.nodes.new('CompositorNodeComposite'); i.image = src; nt.links.new(i.outputs[0], d.inputs[0]); nt.links.new(d.outputs[0], o.inputs[0])
    sc.render.image_settings.file_format = 'OPEN_EXR'; sc.render.image_settings.color_depth = '32'; p = str(out / f'_{k}.exr'); sc.render.filepath = p; sc.view_settings.view_transform = 'Raw'; bpy.ops.render.render(write_still=True, scene=sc.name)
    r = bpy.data.images.load(p); b = np.empty(SIZE * SIZE * 4, 'f4'); r.pixels.foreach_get(b); os.remove(p); b = b.reshape(SIZE, SIZE, 4)[:, :, :3]
    # few samples leave blotches of colour, not of light: a texel's hue is pulled halfway to its zone's own, its brightness is kept
    l = np.maximum(b @ np.array([.2126, .7152, .0722], 'f4'), 1e-5)[:, :, None]; on = l[:, :, 0] > .02; hue = (b[on] / l[on]).mean(axis=0) if on.any() else 1; return (b / l * .45 + hue * .55) * l


zones = argv[argv.index('--zones') + 1].split(',') if '--zones' in argv else ['near', 'far', 'way']
for group in (('near', 'far'), ('way',)):
    if not any(z in zones for z in group): continue
    for o in list(S.collection.objects): bpy.data.objects.remove(o, do_unlink=True)
    imgs = {z: bpy.data.images.new(f'{z}-lm', SIZE, SIZE, float_buffer=True, alpha=False) for z in group}; obs = {z: zone_object(z, imgs[z]) for z in group}; lights(group == ('way',))
    lit = {}
    for z in group:
        if z not in zones: continue
        lit[z] = smooth(bake(obs[z], imgs[z], 'DIFFUSE', SAMPLES), z); print('LIT', which, z, round(time.time() - t0), 's', 'mean', lit[z].mean().round(3), 'p99', np.percentile(lit[z], 99).round(3), flush=True)
    for z in group: wear_nodes(obs[z])
    for z in lit:
        w = bake(obs[z], imgs[z], 'EMIT', 24); v = np.clip(lit[z] * w / M['scale'], 0, 1); s = np.where(v <= .0031308, v * 12.92, 1.055 * np.power(np.maximum(v, 1e-6), 1 / 2.4) - .055)
        s[:12, :, :] = [1.055 * (k / M['scale']) ** (1 / 2.4) - .055 for k in M['flat']]  # the corner every unbaked face reads: the mood's plain light, its shade is its own
        im = bpy.data.images.new('o', SIZE, SIZE, alpha=False); im.colorspace_settings.name = 'Non-Color'; im.pixels.foreach_set(np.dstack([s, np.ones((SIZE, SIZE))]).astype('f4').ravel()); im.filepath_raw = str(out / f'{z}-light.png'); im.file_format = 'PNG'; im.save(); print('WORN', which, z, round(time.time() - t0), 's', flush=True)
