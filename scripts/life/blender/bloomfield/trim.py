"""blender -b --factory-startup -t 3 -P trim.py -- <cc0 dir> <out> [--px 2048] [--samples 24]
The trim sheet: every surface of the old ground on one 8 x 8 m sheet, its bands in plan.json. For each band a dense source
mesh (five millimetres a step: chipped edges, form boards, tie holes, ribs, seat shells with their brackets) is built and
coloured, then baked down onto a flat sheet: colour, normal (OpenGL), ambient occlusion, roughness.
Colour grain: ambientCG Concrete034, Concrete044B, PaintedPlaster017, Metal049A (CC0 1.0). Shapes and dirt: own work."""
import sys, pathlib, json, time
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import bpy, numpy as np
argv = sys.argv[sys.argv.index('--') + 1:]; src, out = pathlib.Path(argv[0]), pathlib.Path(argv[1]); out.mkdir(parents=True, exist_ok=True)
opt = lambda k, d: int(argv[argv.index(k) + 1]) if k in argv else d
PX, SAMPLES = opt('--px', 2048), opt('--samples', 24); T = json.loads((pathlib.Path(__file__).resolve().parents[4] / 'lib/life/hood/bloomfield/plan.json').read_text())['trim']; W = T['size']; DU, DV = .005, .004; t0 = time.time()
rng = np.random.default_rng(62)


def noise(nu, nv, lu, lv, p=1.6):
    """tileable noise, features about lu by lv metres, -1..1"""
    f = np.fft.fft2(rng.standard_normal((nv, nu))); ku, kv = np.fft.fftfreq(nu, DU) * lu, np.fft.fftfreq(nv, DV) * lv; g = np.real(np.fft.ifft2(f / (1 + ku[None] ** 2 + kv[:, None] ** 2) ** p)); return np.clip(g / (g.std() * 2.2), -1, 1)
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))


def band(name, h):
    """height (m), colour (linear, three), roughness, metal, which grain"""
    nu, nv = int(W / DU), max(8, int(h / DV)); u, v = np.meshgrid((np.arange(nu + 1)) * W / nu, np.arange(nv + 1) * h / nv); per = lambda a: np.pad(a, ((0, 1), (0, 1)), 'wrap'); N = lambda lu, lv, p=1.6: per(noise(nu, nv, lu, lv, p))
    z = np.zeros_like(u); c = np.ones(u.shape + (3,)); ro = np.full(u.shape, .9); me = 0.; grain = 'Concrete034'
    joint = lambda step, w, x=u: np.exp(-((((x + step / 2) % step) - step / 2) / w) ** 2)
    if name == 'step':
        wear = np.clip(N(.35, .1) + .15, 0, 1); z -= sm(.045, 0, v) ** 2 * (.012 + .03 * wear * (N(.06, .05, 1.2) > .1)); z += N(.03, .03, 1.1) * .0007 + N(.5, .5) * .002; z -= joint(2.0, .006) * .012
        base = .56 + .10 * N(.9, .5) + .05 * N(.05, .05, 1.1); base *= 1 - .34 * sm(h - .12, h, v) * (1 + .4 * N(.3, .1)); base *= 1 + .16 * sm(.07, .0, v); base *= 1 - .3 * np.clip(N(.18, .16, 1.9) - .45, 0, 1) * 2; c *= base[..., None] * np.array([1.0, .975, .93]); c *= (1 - .45 * joint(2.0, .012))[..., None]; ro -= .1 * np.clip(N(.4, .4), 0, 1)
    elif name == 'riser':
        z += .0016 * np.sign(np.sin(v * 2 * np.pi / .1)) * 0 + joint(.1, .003, v) * .002 + N(.4, .02) * .0012 + N(.03, .03, 1.1) * .0006; z -= joint(2.0, .006) * .01
        drip = np.clip(N(.05, .9, 1.4), 0, 1); base = .47 + .07 * N(.7, .3); base *= 1 - .4 * drip * sm(0, h, v); base *= 1 - .35 * sm(.09, 0, v); c *= base[..., None] * np.array([1, .97, .92])
    elif name == 'wall':
        z += joint(.2, .003, v) * .0022 + N(.6, .02) * .0012 + N(.03, .03, 1.1) * .0006 + N(1.2, .8) * .004; z -= joint(2.0, .009) * .016
        for a in (.5, 1.5):
            for b in (.4, 1.2): d = np.hypot(((u - a + 1) % 2) - 1, v - b); z -= .02 * sm(.022, .014, d)
        z -= .02 * np.clip(N(.25, .2, 1.7) - .72, 0, 1) * 4 * .4; drip = np.clip(N(.06, 2.4, 1.3) + .1, 0, 1); base = .60 + .08 * N(1.2, .8); base *= 1 - .42 * drip * sm(.1, h, v); base *= 1 - .3 * sm(.22, 0, v) * (.7 + .5 * N(.4, .1)); c *= base[..., None] * np.array([1, .975, .935]); c *= (1 - .4 * joint(2.0, .014))[..., None]
    elif name == 'soffit':
        z += .05 * (1 - np.abs(((v % .4) / .4) * 2 - 1)); z -= .08 * joint(2.0, .10); z += N(.04, .04, 1.1) * .0012; damp = np.clip(N(.5, .4, 1.8), 0, 1); base = .44 + .06 * N(.8, .5); base *= 1 - .4 * damp; c *= base[..., None] * np.array([1, .96, .9]); grain = 'Concrete044B'
    elif name == 'roof':
        q = (u % .25) / .25; z += .035 * (sm(.12, .24, q) - sm(.62, .74, q)); z -= .003 * joint(1.0, .008, v + .5); base = .80 + .02 * N(1.5, .6); base *= 1 - .22 * np.clip(N(.05, 1.5, 1.4), 0, 1) - .12 * (sm(.12, .2, q) * sm(.26, .2, q)); c *= base[..., None] * np.array([1, 1, .99]); ro[:] = .42; me = 0.; grain = 'Metal049A'
        d = np.hypot(q * .25 - .11, ((v + .25) % .5) - .25); z += .004 * sm(.011, .005, d)
    elif name in ('seat', 'seatback'):
        q = ((u + .25) % .5) - .25; hw = .222; a = np.abs(q); grain = 'PaintedPlaster017'; ro[:] = .46
        def shell(v0, v1, r, dish, depth):
            y = (v - v0) / (v1 - v0) * 2 - 1; hh = (v1 - v0) / 2; dx, dy = np.maximum(a - (hw - r), 0), np.maximum(np.abs(y) * hh - (hh - r), 0); d = r - np.hypot(dx, dy); inside = (d > 0) & (np.abs(y) <= 1) & (a <= hw); lip = np.exp(-(d / .012) ** 2) * .008; return inside, depth + lip - dish * np.clip(1 - (a / hw) ** 2, 0, 1) * np.clip(1 - y * y, 0, 1), d
        z[:] = -.05; col = np.full(u.shape, .20) + .03 * N(.2, .2); c *= col[..., None]; ro[:] = .9
        parts = [(.015, .40, .05, .022, .02), (.43, .885, .07, .016, .03)] if name == 'seat' else [(.02, .48, .07, -.016, .02)]
        for v0, v1, r, dish, dep in parts:
            i, zz, d = shell(v0, v1, r, dish, dep); z = np.where(i, zz, z); k = .86 + .05 * N(.9, .2) - .06 * np.clip(N(.12, .1), 0, 1); k = k - .22 * np.exp(-(d / .006) ** 2); c = np.where(i[..., None], k[..., None] * np.ones(3), c); ro = np.where(i, .44 + .1 * np.clip(N(.1, .1), 0, 1), ro)
        if name == 'seat': hole = np.hypot(q, v - .81) ; z -= .02 * ((np.abs(q) < .055) & (np.abs(v - .80) < .012)); c *= (1 - .55 * ((np.abs(q) < .055) & (np.abs(v - .80) < .012)))[..., None]; z -= .01 * (np.hypot(q, v - .12) < .008)
        else: z += .012 * (np.abs(a - .12) < .008) * (v < .44) * (v > .05); z = np.where((a < .035) & (v < .22), .05, z); c = np.where(((a < .035) & (v < .22))[..., None], .42, c)
    elif name == 'panel':
        z += N(.5, .3, 1.8) * .012; z += .02 * joint(1.6, .02); z += .014 * (sm(.03, .015, v) + sm(h - .03, h - .015, v)); base = .84 + .05 * N(.8, .4); base *= 1 - .25 * np.clip(N(.05, .9, 1.3), 0, 1); d = np.hypot(((u + .2) % .4) - .2, np.minimum(v, h - v) - .05); base *= 1 - .5 * sm(.014, .008, d); c *= base[..., None]; ro[:] = .62; grain = 'PaintedPlaster017'
    elif name == 'steel':
        z += N(.03, .03, 1.1) * .0004; base = .72 + .06 * N(.12, .1, 1.3) - .2 * np.clip(N(.3, .15, 1.9) - .5, 0, 1); c *= base[..., None] * np.array([.99, 1, 1.01]); ro[:] = .46; me = .35; grain = 'Metal049A'
    else:
        z += N(.03, .03, 1.1) * .0004; base = .86 + .03 * N(.6, .1) - .3 * np.clip(N(.12, .1, 1.7) - .5, 0, 1); c *= base[..., None]; ro[:] = .7; grain = 'PaintedPlaster017'
    return u, v, z, np.clip(c, 0, 1), np.clip(ro, .1, 1), me, grain


bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.render.threads_mode = 'FIXED'; S.render.threads = 3; C = S.cycles; C.use_denoising = False
IM = {k: bpy.data.images.new(k, PX, PX, float_buffer=True, alpha=False) for k in ('color', 'normal', 'ao', 'rough')}
for i in IM.values(): i.colorspace_settings.name = 'Non-Color'
me = bpy.data.meshes.new('sheet'); me.from_pydata([(0, 0, 0), (W, 0, 0), (W, W, 0), (0, W, 0)], [], [(0, 1, 2, 3)]); uv = me.uv_layers.new(name='UV'); uv.data.foreach_set('uv', [0, 0, 1, 0, 1, 1, 0, 1]); low = bpy.data.objects.new('sheet', me); S.collection.objects.link(low)
lm = bpy.data.materials.new('low'); lm.use_nodes = True; me.materials.append(lm); tn = {}
for k, i in IM.items(): tn[k] = lm.node_tree.nodes.new('ShaderNodeTexImage'); tn[k].image = i
w = bpy.data.worlds.new('w'); S.world = w; w.light_settings.distance = .25
SW = {'Concrete034': (2.0, .9), 'Concrete044B': (2.0, .9), 'PaintedPlaster017': (2.0, .35), 'Metal049A': (1.0, .25)}
metal = np.zeros((PX, 1), 'f4'); full = {k: np.zeros((PX, PX, 3), 'f4') for k in IM}
for name, (foot, h) in T['bands'].items():
    u, v, z, c, ro, mt, grain = band(name, h); nv, nu = u.shape; e = .012                               # the source runs a little past its band, so no edge bleeds
    m = bpy.data.meshes.new(name); m.vertices.add(nu * nv); m.vertices.foreach_set('co', np.stack([u, v + foot, z], -1).astype('f4').ravel()); a = np.arange(nu * nv).reshape(nv, nu); F = np.stack([a[:-1, :-1], a[:-1, 1:], a[1:, 1:], a[1:, :-1]], -1).reshape(-1, 4); m.loops.add(F.size); m.loops.foreach_set('vertex_index', F.ravel().astype('i4')); m.polygons.add(len(F)); m.polygons.foreach_set('loop_start', np.arange(0, F.size, 4, dtype='i4')); m.polygons.foreach_set('use_smooth', np.ones(len(F), bool)); m.update()
    at = m.color_attributes.new('c', 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', np.concatenate([c, ro[..., None]], -1).astype('f4').ravel()); o = bpy.data.objects.new(name, m); S.collection.objects.link(o)
    mat = bpy.data.materials.new(name); mat.use_nodes = True; m.materials.append(mat); nt = mat.node_tree; NN, L = nt.nodes, nt.links; b = NN['Principled BSDF']; vc = NN.new('ShaderNodeVertexColor'); vc.layer_name = 'c'
    gt = NN.new('ShaderNodeTexImage'); gt.image = bpy.data.images.load(str(src / grain / f'{grain}_1K-JPG_Color.jpg')); px = np.empty(gt.image.size[0] * gt.image.size[1] * 4, 'f4'); gt.image.pixels.foreach_get(px); px = px.reshape(-1, 4)[:, :3]; mean = float((px ** 2.2).mean()); size, amt = SW[grain]
    geo = NN.new('ShaderNodeNewGeometry'); mp = NN.new('ShaderNodeVectorMath'); mp.operation = 'SCALE'; mp.inputs[3].default_value = 1 / size; L.new(geo.outputs['Position'], mp.inputs[0]); L.new(mp.outputs[0], gt.inputs[0]); bw = NN.new('ShaderNodeRGBToBW'); L.new(gt.outputs[0], bw.inputs[0])
    mr = NN.new('ShaderNodeMapRange'); mr.clamp = False; mr.inputs[1].default_value = 0; mr.inputs[2].default_value = mean; mr.inputs[3].default_value = 1 - amt; mr.inputs[4].default_value = 1; L.new(bw.outputs[0], mr.inputs[0]); mx = NN.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; mx.clamp_result = True; L.new(vc.outputs[0], mx.inputs[6]); L.new(mr.outputs[0], mx.inputs[7]); L.new(mx.outputs[2], b.inputs['Base Color']); L.new(vc.outputs[1], b.inputs['Roughness'])
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); low.select_set(True); bpy.context.view_layer.objects.active = low; bk = dict(use_selected_to_active=True, cage_extrusion=.15, max_ray_distance=.5, margin=0, use_clear=True)
    r0, r1 = max(0, int((foot - .03) / W * PX)), min(PX, int((foot + h + .03) / W * PX) + 1); rows = slice(int(np.ceil(foot / W * PX)), int((foot + h) / W * PX))
    for k in IM:
        lm.node_tree.nodes.active = tn[k]; C.samples = {'ao': SAMPLES, 'color': 4, 'normal': 4, 'rough': 4}[k]
        if k == 'color': bpy.ops.object.bake(type='DIFFUSE', pass_filter={'COLOR'}, **bk)
        elif k == 'normal': bpy.ops.object.bake(type='NORMAL', normal_space='TANGENT', **bk)
        else: bpy.ops.object.bake(type={'ao': 'AO', 'rough': 'ROUGHNESS'}[k], **bk)
        p = np.empty(PX * PX * 4, 'f4'); IM[k].pixels.foreach_get(p); p = p.reshape(PX, PX, 4)[..., :3]; full[k][rows] = p[rows]
        full[k][r0:rows.start] = p[rows.start + 1]; full[k][rows.stop:r1] = p[rows.stop - 2]                                # gutters
    metal[r0:r1] = mt; bpy.data.objects.remove(o, do_unlink=True); bpy.data.meshes.remove(m); print('BAND', name, round(time.time() - t0), 's', flush=True)
sr = lambda x: np.where(x <= .0031308, x * 12.92, 1.055 * np.power(np.maximum(x, 1e-6), 1 / 2.4) - .055)
ao = full['ao'][..., :1]; col = sr(np.clip(full['color'] * (.35 + .65 * ao), 0, 1)); orm = np.concatenate([ao, full['rough'][..., :1], np.repeat(metal[:, :, None], PX, 1)], -1)
for n, a in (('color', col), ('normal', full['normal']), ('orm', orm)):
    i = bpy.data.images.new(n + 'o', PX, PX, alpha=False); i.colorspace_settings.name = 'Non-Color'; i.pixels.foreach_set(np.dstack([a, np.ones((PX, PX), 'f4')]).astype('f4').ravel()); i.filepath_raw = str(out / f'trim-{n}.png'); i.file_format = 'PNG'; i.save()
print('TRIM', round(time.time() - t0), 's', flush=True)
