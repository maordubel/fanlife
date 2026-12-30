"""LIFE · the film kit: a face seen from a hand away: its skin, its eyes, its hairs one by one"""
import os, json
from kit import *
HERE = os.path.dirname(os.path.abspath(__file__))
def pores(m, p): # skin seen from a hand away: pores, and a face that is not one sheen
    N, L = m.node_tree.nodes, m.node_tree.links; g = N.new('ShaderNodeTexCoord'); v = N.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value = 620; L.new(g.outputs['Object'], v.inputs['Vector']); w = N.new('ShaderNodeTexNoise'); w.inputs['Scale'].default_value = 60; w.inputs['Detail'].default_value = 5; L.new(g.outputs['Object'], w.inputs['Vector'])
    u = N.new('ShaderNodeBump'); u.inputs[0].default_value = .35; u.inputs[1].default_value = .0008; L.new(v.outputs[0], u.inputs['Height'])
    if p.inputs['Normal'].is_linked: L.new(p.inputs['Normal'].links[0].from_socket, u.inputs['Normal'])
    L.new(u.outputs[0], p.inputs['Normal']); r = N.new('ShaderNodeMapRange'); r.inputs[3].default_value = .36; r.inputs[4].default_value = .60; L.new(w.outputs[0], r.inputs[0]); L.new(r.outputs[0], p.inputs['Roughness'])
    if p.inputs['Base Color'].is_linked: # blood under it, unevenly
        c = p.inputs['Base Color'].links[0].from_socket; k = N.new('ShaderNodeTexNoise'); k.inputs['Scale'].default_value = 22; k.inputs['Detail'].default_value = 6; L.new(g.outputs['Object'], k.inputs['Vector']); f = N.new('ShaderNodeMapRange'); f.inputs[1].default_value = .35; f.inputs[2].default_value = .75; f.inputs[3].default_value = 0; f.inputs[4].default_value = .30; L.new(k.outputs[0], f.inputs[0]); x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; L.new(f.outputs[0], x.inputs[0]); L.new(c, x.inputs[6]); x.inputs[7].default_value = (.92, .60, .50, 1); L.new(x.outputs[2], p.inputs['Base Color'])
def brown(m, p): # warm brown eyes: the pale grey ones stare
    if not p.inputs['Base Color'].is_linked: return
    N, L = m.node_tree.nodes, m.node_tree.links; c = p.inputs['Base Color'].links[0].from_socket; g = N.new('ShaderNodeRGBToBW'); L.new(c, g.inputs[0]); r = N.new('ShaderNodeMapRange'); r.inputs[1].default_value = .30; r.inputs[2].default_value = .48; r.inputs[3].default_value = 1; r.inputs[4].default_value = 0; L.new(g.outputs[0], r.inputs[0])
    x = N.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.blend_type = 'MULTIPLY'; L.new(r.outputs[0], x.inputs[0]); L.new(c, x.inputs[6]); x.inputs[7].default_value = (.62, .33, .17, 1); L.new(x.outputs[2], p.inputs['Base Color'])
def people(m, p, a, group):
    n = (a['name'] or '').lower()
    if any(k in n for k in ('skin', 'body', 'head')): p.inputs['Subsurface Weight'].default_value = .12; p.inputs['Subsurface Scale'].default_value = .012; p.inputs['Subsurface Radius'].default_value = (1, .35, .2); p.inputs['Roughness'].default_value = .46; pores(m, p)
    elif 'eye' in n and 'brow' not in n and 'lash' not in n: p.inputs['Roughness'].default_value = .10; p.inputs['Specular IOR Level'].default_value = .30; brown(m, p)
    elif 'hair' in n: p.inputs['Roughness'].default_value = .5
    else: p.inputs['Roughness'].default_value = max(.7, p.inputs['Roughness'].default_value); p.inputs['Sheen Weight'].default_value = .25
class Hairs:
    """real hairs over a drawn card (a moustache, the brows) or over the skin of a jaw: they grow from its own triangles, so they move with the face"""
    def __init__(self, o, n, length, width, down=1.0, out=.35, side=.6, color=(.016, .010, .008), tris=None, alpha=None, seed=5, hide=True, jit=.3):
        r = np.random.default_rng(seed); me = o.data; self.o = o; T = np.empty(len(me.polygons) * 3, np.int32); me.loops.foreach_get('vertex_index', T); T = T.reshape(-1, 3); uv = np.empty(len(T) * 6, np.float32); me.uv_layers[0].data.foreach_get('uv', uv); uv = uv.reshape(-1, 3, 2)
        ids = np.arange(len(T)) if tris is None else np.asarray(tris); P = self.pos(); a = np.linalg.norm(np.cross(P[T[ids, 1]] - P[T[ids, 0]], P[T[ids, 2]] - P[T[ids, 0]]), axis=1); k = ids[r.choice(len(ids), n * 6, p=a / a.sum())]; w = r.dirichlet((1, 1, 1), len(k)); q = (uv[k] * w[..., None]).sum(1)
        if alpha is not None: W, H = alpha.size; A = np.array(alpha.pixels[:], np.float32).reshape(H, W, -1)[..., 3]; ok = A[np.clip((q[:, 1] % 1 * H).astype(int), 0, H - 1), np.clip((q[:, 0] % 1 * W).astype(int), 0, W - 1)] > .35; k, w, q = k[ok], w[ok], q[ok]
        k, w = k[:n], w[:n]; self.T, self.w = T[k], w; n = len(k); self.L = length * r.uniform(.6, 1.1, n); self.W = width; self.j = r.normal(0, jit, (n, 3)); self.par = (down, out, side); d1, d2 = uv[k, 1] - uv[k, 0], uv[k, 2] - uv[k, 0]; self.duv = d1, d2, d1[:, 0] * d2[:, 1] - d1[:, 1] * d2[:, 0] + 1e-12
        self.me = bpy.data.meshes.new('hairs'); f = [(i * 7 + a, i * 7 + a + 1, i * 7 + a + 3, i * 7 + a + 2) for i in range(n) for a in (0, 2)] + [(i * 7 + 4, i * 7 + 5, i * 7 + 6) for i in range(n)]; self.me.from_pydata([(0, 0, 0)] * (n * 7), [], f)
        m = flat('hair', color, .42); self.me.materials.append(m); self.h = bpy.data.objects.new('hairs', self.me); bpy.context.scene.collection.objects.link(self.h); self.mid = P[T[ids].ravel()].mean(0)
        if hide: o.scale = (0, 0, 0)
    def pos(self): v = np.empty(len(self.o.data.vertices) * 3, np.float32); self.o.data.vertices.foreach_get('co', v); return v.reshape(-1, 3)
    def frame(self):
        P = self.pos(); a, c, d = (P[self.T[:, i]] for i in range(3)); R = (np.stack([a, c, d], 1) * self.w[..., None]).sum(1); e1, e2 = c - a, d - a; n = np.cross(e1, e2); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-12; (p1, p2, det) = self.duv
        down = np.array([0, 0, -1.]); down = down - n * (n @ down)[:, None]; down /= np.linalg.norm(down, axis=1, keepdims=True) + 1e-9; sd = np.cross(n, down); C = R.mean(0); ax = sd.mean(0); ax /= np.linalg.norm(ax) + 1e-9; lat = np.sign((R - C) @ ax)[:, None] * np.minimum(1, np.abs((R - C) @ ax) / .012)[:, None]
        D = down * self.par[0] + n * self.par[1] + ax * lat * self.par[2] + self.j * [1, 1, 1]; D /= np.linalg.norm(D, axis=1, keepdims=True); s = np.cross(D, n); s /= np.linalg.norm(s, axis=1, keepdims=True) + 1e-9; L = self.L[:, None]; V = []
        for t, w in ((0, 1), (.4, .85), (.75, .55)): c0 = R + D * L * t - n * L * .25 * t * t; V += [c0 - s * self.W * w, c0 + s * self.W * w]
        V.append(R + D * L - n * L * .25); self.me.vertices.foreach_set('co', np.stack(V, 1).astype(np.float32).ravel()); self.me.update()
def groom(objs):
    """the moustache, the brows and the beard of one man, as hairs"""
    H = []
    for o in objs:
        n = o.data.materials[0].name
        im = next((x.image for x in o.data.materials[0].node_tree.nodes if x.type == 'TEX_IMAGE' and x.image.colorspace_settings.name == 'sRGB'), None)
        if 'moustache' in n: H.append(Hairs(o, 2600, .0095, .00022, 1, .30, .75, alpha=im))
        elif 'brows' in n: H.append(Hairs(o, 1500, .0075, .00016, -.15, .22, 1.0, alpha=im, seed=8))
        elif o.name.startswith('Head'): H.append(Hairs(o, 5200, .0017, .00013, 1, .55, .2, tris=json.load(open(os.path.join(HERE, 'jaw.json'))), seed=11, hide=False, jit=.45))
    return H
