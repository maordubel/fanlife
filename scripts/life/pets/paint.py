"""The painter's canvas: for every pixel of the sheet, where on the resting animal it lies. A coat painted in space has no seams."""
import bpy, numpy as np
from common import *


def canvas(o, size):
    """rest position, smooth normal and part number of every covered pixel"""
    m = o.data; m.calc_loop_triangles(); n = len(m.loop_triangles)
    T = np.empty(n * 3, int); m.loop_triangles.foreach_get('vertices', T); T = T.reshape(-1, 3)
    LL = np.empty(n * 3, int); m.loop_triangles.foreach_get('loops', LL); LL = LL.reshape(-1, 3)
    pi = np.empty(n, int); m.loop_triangles.foreach_get('polygon_index', pi)
    tag = np.empty(len(m.polygons), int); m.attributes['part'].data.foreach_get('value', tag); tag = tag[pi]
    uv = np.empty(len(m.loops) * 2); m.uv_layers.active.data.foreach_get('uv', uv); uv = uv.reshape(-1, 2) * size - .5
    P = coords(o) if 'was' not in m.attributes else was(m); N = np.empty(len(P) * 3); m.vertices.foreach_get('normal', N); N = N.reshape(-1, 3)
    pos = np.zeros((size, size, 3)); nor = np.zeros((size, size, 3)); part = np.full((size, size), -1); hit = np.zeros((size, size))
    for k in range(n):
        a, b, c = uv[LL[k]]; x0, y0 = np.floor(np.minimum(np.minimum(a, b), c)).astype(int) - 1; x1, y1 = np.ceil(np.maximum(np.maximum(a, b), c)).astype(int) + 1
        x0, y0 = max(x0, 0), max(y0, 0); x1, y1 = min(x1, size - 1), min(y1, size - 1); d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
        if abs(d) < 1e-9 or x1 < x0 or y1 < y0: continue
        X, Y = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1)); w1 = ((X - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (Y - a[1])) / d; w2 = ((b[0] - a[0]) * (Y - a[1]) - (X - a[0]) * (b[1] - a[1])) / d; w0 = 1 - w1 - w2
        inn = np.minimum(np.minimum(w0, w1), w2); ex = -1.0 / max(np.sqrt(abs(d)), 1) * 1.5; s = np.where(inn >= 0, 2, 1); ok = (inn > ex) & (s > hit[y0:y1 + 1, x0:x1 + 1])
        if not ok.any(): continue
        w = np.stack([w0, w1, w2], -1)[ok]; sub = (slice(y0, y1 + 1), slice(x0, x1 + 1))
        pos[sub][ok] = w @ P[T[k]]; nor[sub][ok] = w @ N[T[k]]; part[sub][ok] = tag[k]; hit[sub][ok] = s[ok]
    nor /= np.maximum(np.linalg.norm(nor, axis=-1, keepdims=True), 1e-9)
    return pos, nor, part


def was(m):
    a = np.empty(len(m.vertices) * 3); m.attributes['was'].data.foreach_get('vector', a); return a.reshape(-1, 3)


def spread(img, mask, n=8):
    """bleed the painted pixels over the gaps, so that mip maps never pull in the background"""
    img = img.copy(); mask = mask.copy()
    for _ in range(n):
        s = np.zeros_like(img); c = np.zeros(mask.shape)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
            r = np.roll(mask, (dy, dx), (0, 1)); s += np.roll(img, (dy, dx), (0, 1)) * r[..., None]; c += r
        new = (~mask) & (c > 0); img[new] = s[new] / c[new][:, None]; mask |= new
    img[~mask] = img[mask].mean(0)
    return img


def relief(o, pos, nor, height, size, strength):
    """tangent-space normal map of a height given in metres, from the sheet itself (gradients along u and v)"""
    from PIL import Image
    hu = np.gradient(height, axis=1); hv = np.gradient(height, axis=0)
    du = np.gradient(pos, axis=1); dv = np.gradient(pos, axis=0); lu = np.linalg.norm(du, axis=-1); lv = np.linalg.norm(dv, axis=-1); md = np.median(lu[lu > 0]) if (lu > 0).any() else 1
    ok = (lu < .006) & (lv < .006) & (lu > 1e-7) & (lv > 1e-7)
    x = np.where(ok, -hu / np.maximum(lu, 1e-5), 0) * strength; y = np.where(ok, -hv / np.maximum(lv, 1e-5), 0) * strength
    k = np.stack([np.clip(x, -1.2, 1.2), np.clip(y, -1.2, 1.2), np.ones_like(x)], -1); return k / np.linalg.norm(k, axis=-1, keepdims=True) * .5 + .5


def save(img, path, name, colour=True):
    """numpy sheet (row 0 = v 0) -> png and a Blender image"""
    from PIL import Image
    a = np.clip(img, 0, 1); a = (a[::-1] * 255 + .5).astype(np.uint8); Image.fromarray(a).save(path); im = bpy.data.images.load(path, check_existing=False); im.name = name
    if not colour: im.colorspace_settings.name = 'Non-Color'
    im.pack(); return im


def material(o, name, col, nrm, rgh):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; b = t.nodes['Principled BSDF']
    def tex(i): n = t.nodes.new('ShaderNodeTexImage'); n.image = i; return n
    t.links.new(tex(col).outputs[0], b.inputs['Base Color']); n = t.nodes.new('ShaderNodeNormalMap'); t.links.new(tex(nrm).outputs[0], n.inputs[1]); t.links.new(n.outputs[0], b.inputs['Normal'])
    s = t.nodes.new('ShaderNodeSeparateColor'); t.links.new(tex(rgh).outputs[0], s.inputs[0]); t.links.new(s.outputs[1], b.inputs['Roughness']); t.links.new(s.outputs[2], b.inputs['Metallic'])
    # short fur: a warm sheen at the edge of the body and a fringe of hairs instead of a cut line (the game's shader does the same)
    b.inputs['Sheen Weight'].default_value = .22; b.inputs['Sheen Roughness'].default_value = .45; b.inputs['Sheen Tint'].default_value = (1, .92, .82, 1)
    N = t.nodes.new; L = t.links.new; lw = N('ShaderNodeLayerWeight'); lw.inputs[0].default_value = .5; tc = N('ShaderNodeTexCoord'); ns = N('ShaderNodeTexNoise'); ns.inputs['Scale'].default_value = 520; ns.inputs['Detail'].default_value = 1; L(tc.outputs['Object'], ns.inputs[0])
    ad = N('ShaderNodeMath'); ad.operation = 'MULTIPLY_ADD'; L(ns.outputs[0], ad.inputs[0]); ad.inputs[1].default_value = .34; L(lw.outputs['Facing'], ad.inputs[2])
    mr = N('ShaderNodeMapRange'); L(ad.outputs[0], mr.inputs[0]); mr.inputs[1].default_value = .985; mr.inputs[2].default_value = 1.16; mr.inputs[3].default_value = 1; mr.inputs[4].default_value = 0
    at = N('ShaderNodeAttribute'); at.attribute_name = 'part'; cp = N('ShaderNodeMath'); cp.operation = 'GREATER_THAN'; cp.inputs[1].default_value = .5; L(at.outputs['Fac'], cp.inputs[0]); mx = N('ShaderNodeMath'); mx.operation = 'MAXIMUM'; L(mr.outputs[0], mx.inputs[0]); L(cp.outputs[0], mx.inputs[1])
    L(mx.outputs[0], b.inputs['Alpha'])
    o.data.materials.clear(); o.data.materials.append(m); o.data.polygons.foreach_set('material_index', [0] * len(o.data.polygons)); return m
