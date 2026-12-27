/**
 * LIFE · stands the cast's far bodies in a moment of the game's own captured clips and writes them as plain, still models
 * for build.py (Blender reads neither meshopt nor a clip file without a skin).
 *   node pose.mjs <folder with @gltf-transform/core, extensions, meshoptimizer> <out folder> [figures]
 */
import fs from 'node:fs'; import path from 'node:path'; import {createRequire} from 'node:module'; import {pathToFileURL} from 'node:url'
const [tools, OUT, WHAT] = process.argv.slice(2), need = createRequire(path.resolve(tools, 'x.js')), im = n => import(pathToFileURL(need.resolve(n)).href)
const {NodeIO} = await im('@gltf-transform/core'), {ALL_EXTENSIONS} = await im('@gltf-transform/extensions'), {MeshoptDecoder} = await im('meshoptimizer')
await MeshoptDecoder.ready; fs.mkdirSync(OUT, {recursive: true})
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder': MeshoptDecoder}), A = 'public/life/assets'
/** pose → the clip and the moment (0..1) of it */
export const POSES = {stand: ['idle_2', .35], up: ['cheer', .55], /* (the walk's first key is not a step: the export left the arms crossed over the lap there, and everybody who waits stood so, 26.12.2026; the clip comes round on its last key) */ w0: ['walk', 1], w1: ['walk', .25], w2: ['walk', .5], w3: ['walk', .75], /* he waits: both feet down, the arms at his sides */ wait: ['idle', .35], /* on a saddle: the legs of one clip, the back and the arms of another (hands on the grips) */ ride: ['sit', .5, 'lean_on_rail', .5]}
const BODIES = ['80s', '00s', '20s'].flatMap(e => ['man', 'teen', 'older'].map(b => `look-fan-${b}-${e}`)).concat('look-mother', /* a class of children (near-class) */ 'boy', 'girl')
const mul = (a, b) => { const o = Array(16).fill(0); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k]; return o }
const clips = await io.read(`${A}/clips/clips.glb`)
function sample(name, at) {
  const an = clips.getRoot().listAnimations().find(a => a.getName() === name), out = new Map(), dur = Math.max(...an.listSamplers().map(s => s.getInput().getMaxNormalized([])[0]))
  for (const c of an.listChannels()) { const s = c.getSampler(), t = s.getInput(), v = s.getOutput(); let i = 0; while (i < t.getCount() - 1 && t.getScalar(i + 1) <= dur * at) i++
    const n = c.getTargetNode().getName(); (out.get(n) ?? out.set(n, {}).get(n))[c.getTargetPath()] = v.getElement(i, []) }
  return out
}
/** the studio's figures (figures.py): the near bodies, each in one moment · name → [body, clip, moment, the arms' clip, its moment] */
const FIGURES = JSON.parse(fs.readFileSync(new URL('./figures.json', import.meta.url), 'utf8'))
const JOBS = WHAT === 'figures' ? Object.entries(FIGURES).flatMap(([name, all]) => all.map((x, i) => [x[0], `${name}-${i}`, x.slice(1, 5), '', name])) : BODIES.flatMap(b => Object.entries(POSES).map(([p, x]) => [b, p, x, '-lod1', b]))
for (const [body, pose, [clip, at, top, topAt], lod, out] of JOBS) {
  const doc = await io.read(`${A}/cast/${body}${lod}.glb`), root = doc.getRoot(), S = sample(clip, at)
  if (top) for (const [n, v] of sample(top, topAt)) if (/arm|clavicle|hand|index|middle|ring|pinky|thumb/.test(n)) S.set(n, v)
  const hip = root.listNodes().find(n => n.getName() === 'pelvis'), h0 = hip.getTranslation(), clipHip = clips.getRoot().listNodes().find(n => n.getName() === 'pelvis')?.getTranslation()
  for (const n of root.listNodes()) { const p = S.get(n.getName()); if (!p) continue; if (p.rotation) n.setRotation(p.rotation) }
  const p = S.get('pelvis')?.translation; if (p && clipHip) { const k = Math.hypot(...h0) / Math.hypot(...clipHip); hip.setTranslation(p.map(v => v * k)) }
  for (const n of root.listNodes()) { const sk = n.getSkin(), me = n.getMesh(); if (!sk || !me) continue
    const ib = sk.getInverseBindMatrices(), J = sk.listJoints().map((j, i) => mul(j.getWorldMatrix(), ib.getElement(i, [])))
    for (const pr of me.listPrimitives()) { const P = pr.getAttribute('POSITION'), N = pr.getAttribute('NORMAL'), jo = pr.getAttribute('JOINTS_0'), we = pr.getAttribute('WEIGHTS_0'), c = P.getCount(), po = new Float32Array(c * 3), no = new Float32Array(c * 3)
      for (let i = 0; i < c; i++) { const v = P.getElement(i, []), m = N.getElement(i, []), j = jo.getElement(i, []), w = we.getElement(i, []), M = Array(16).fill(0), tw = w.reduce((a, b) => a + b, 0) || 1
        for (let k = 0; k < 4; k++) if (w[k]) for (let e = 0; e < 16; e++) M[e] += J[j[k]][e] * w[k] / tw
        const q = [0, 1, 2].map(r => M[r] * m[0] + M[4 + r] * m[1] + M[8 + r] * m[2]), l = Math.hypot(...q) || 1
        for (let r = 0; r < 3; r++) { po[i * 3 + r] = M[r] * v[0] + M[4 + r] * v[1] + M[8 + r] * v[2] + M[12 + r]; no[i * 3 + r] = q[r] / l } }
      const buf = root.listBuffers()[0], acc = a => doc.createAccessor().setType('VEC3').setArray(a).setBuffer(buf)
      pr.setAttribute('POSITION', acc(po)).setAttribute('NORMAL', acc(no)).setAttribute('JOINTS_0', null).setAttribute('WEIGHTS_0', null).setAttribute('TANGENT', null) }
    n.setSkin(null); root.listScenes()[0].addChild(n); n.setTranslation([0, 0, 0]).setRotation([0, 0, 0, 1]).setScale([1, 1, 1]) }
  for (const s of root.listSkins()) s.dispose()
  for (const e of root.listExtensionsUsed()) if (/meshopt|quantization/i.test(e.extensionName)) e.dispose()
  for (const m of root.listMeshes()) for (const pr of m.listPrimitives()) for (const k of pr.listSemantics()) { const a = pr.getAttribute(k); if (a.getNormalized()) { const f = new Float32Array(a.getCount() * a.getElementSize()); for (let i = 0; i < a.getCount(); i++) a.getElement(i, []).forEach((v, j) => { f[i * a.getElementSize() + j] = v }); a.setNormalized(false).setArray(f) } }
  await io.write(path.join(OUT, WHAT === 'figures' ? `${pose}.glb` : `${out}-${pose}.glb`), doc)
}
console.log('posed', JOBS.length)
