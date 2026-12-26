/**
 * LIFE · the people who stand near the lens (public/life/games/near-<period>.glb): the same four bodies as crowd-* and
 * walk-*, standing, with the arms up and in the four moments of a step, at three times the faces and twice the picture.
 * The far files are for a hundred and fifty of them; at three metres those had torn faces and white where the hair's
 * picture is empty (24.12.2026). The faces are taken away by meshopt, which keeps a seam a seam.
 *   node near.mjs <folder with @gltf-transform/*, meshoptimizer, sharp> <folder pose.mjs wrote>
 */
import fs from 'node:fs'; import path from 'node:path'; import {createRequire} from 'node:module'; import {pathToFileURL} from 'node:url'
const [tools, CAST] = process.argv.slice(2), need = createRequire(path.resolve(tools, 'x.js')), im = n => import(pathToFileURL(need.resolve(n)).href)
const {NodeIO, Document} = await im('@gltf-transform/core'), {ALL_EXTENSIONS, EXTMeshoptCompression, EXTTextureWebP} = await im('@gltf-transform/extensions'), {quantize, reorder} = await im('@gltf-transform/functions'), {MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier} = await im('meshoptimizer'), sharp = (await im('sharp')).default
await MeshoptDecoder.ready; await MeshoptEncoder.ready; await MeshoptSimplifier.ready
const FACES = 1900, PERIODS = Object.fromEntries(['80s', '00s', '20s'].map(e => [e, [...['man', 'teen', 'older'].map(b => `look-fan-${b}-${e}`), 'look-mother']]).concat([['class', ['boy', 'girl']]])), OUT = 'public/life/games'
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder})
/** one posed body as plain numbers, its feet on the floor */
async function read(body, pose) {
  const d = await io.read(path.join(CAST, `${body}-${pose}.glb`)), n = d.getRoot().listNodes().find(n => n.getMesh()), p = n.getMesh().listPrimitives()[0], M = n.getWorldMatrix(), f = (k, w) => { const a = p.getAttribute(k), o = new Float32Array(a.getCount() * w); for (let i = 0; i < a.getCount(); i++) { const e = a.getElement(i, []); for (let j = 0; j < w; j++) o[i * w + j] = e[j] ?? 0 } return o }
  const P = f('POSITION', 3), N = f('NORMAL', 3); let low = Infinity
  for (let i = 0; i < P.length; i += 3) { const [x, y, z] = [P[i], P[i + 1], P[i + 2]], [a, b, c] = [N[i], N[i + 1], N[i + 2]]; for (let r = 0; r < 3; r++) { P[i + r] = M[r] * x + M[4 + r] * y + M[8 + r] * z + M[12 + r]; N[i + r] = M[r] * a + M[4 + r] * b + M[8 + r] * c } low = Math.min(low, P[i + 1]) }
  for (let i = 1; i < P.length; i += 3) P[i] -= low
  return {P, N, T: f('TEXCOORD_0', 2), C: f('COLOR_0', 4), I: Uint32Array.from(p.getIndices().getArray()), im: p.getMaterial().getBaseColorTexture().getImage()}
}
/** what lies just under his hair or his shirt (the scalp, a waistband, an elbow) goes a centimetre and a half in: with this
 *  few faces the two would cross, and the skin would show through the back of his head */
async function under(X) {
  const {data, info} = await sharp(Buffer.from(X.im)).removeAlpha().raw().toBuffer({resolveWithObject: true}), n = X.P.length / 3, kind = new Uint8Array(n), cell = new Map(), R = 0.026, key = (x, y, z) => `${Math.floor(x / R)},${Math.floor(y / R)},${Math.floor(z / R)}`
  const head = i => X.P[i * 3 + 1] > 1.2
  for (let i = 0; i < n; i++) {
    const u = Math.min(info.width - 1, Math.max(0, Math.floor(X.T[i * 2] * info.width))), v = Math.min(info.height - 1, Math.max(0, Math.floor(X.T[i * 2 + 1] * info.height))), q = (v * info.width + u) * 3, cloth = X.C[i * 4] > 0.3 || X.C[i * 4 + 1] > 0.3
    kind[i] = cloth ? 2 : head(i) && X.C[i * 4 + 2] < 0.3 && data[q] - data[q + 2] < 38 && data[q] < 140 ? 1 : 0
    if (kind[i]) { const k = key(X.P[i * 3], X.P[i * 3 + 1], X.P[i * 3 + 2]); (cell.get(k) ?? cell.set(k, []).get(k)).push(i) }
  }
  const hid = []
  for (let i = 0; i < n; i++) { if (kind[i] || X.C[i * 4 + 2] > 0.3) continue
    const [x, y, z] = X.P.subarray(i * 3, i * 3 + 3), [a, b, c] = X.N.subarray(i * 3, i * 3 + 3); let over = 0
    for (let dx = -1; dx < 2; dx++) for (let dy = -1; dy < 2; dy++) for (let dz = -1; dz < 2; dz++) for (const j of cell.get(key(x + dx * R, y + dy * R, z + dz * R)) ?? []) { const p = X.P[j * 3] - x, q = X.P[j * 3 + 1] - y, r = X.P[j * 3 + 2] - z; if (p * p + q * q + r * r < R * R && p * a + q * b + r * c > -0.004 && a * X.N[j * 3] + b * X.N[j * 3 + 1] + c * X.N[j * 3 + 2] > (kind[j] === 1 ? 0.2 : 0.5)) over++ }
    if (over >= 3) hid.push(i) }
  return hid
}
/** the mother's body has no leg where her skirt hangs: with her arms up, or in a step, the skirt lifts and she stood on two
 *  loose boots (25.12.2026). The open tops of the legs (found in `of`) go on up under it, towards the hip */
function shins(X, of = X, up = 0.34) {
  const at = new Map(), who = i => { const k = [0, 1, 2].map(r => Math.round(of.P[i * 3 + r] * 2500)).join(); return at.get(k) ?? at.set(k, i).get(k) }, edge = new Map()
  for (let t = 0; t < of.I.length; t += 3) for (let k = 0; k < 3; k++) { const a = of.I[t + k], b = of.I[t + (k + 1) % 3], y = (of.P[of.I[t] * 3 + 1] + of.P[of.I[t + 1] * 3 + 1] + of.P[of.I[t + 2] * 3 + 1]) / 3, A = who(a), B = who(b), id = A < B ? `${A}_${B}` : `${B}_${A}`; const e = edge.get(id) ?? edge.set(id, {n: 0, a, b, y}).get(id); e.n++ }
  const rim = [...edge.values()].filter(e => e.n === 1 && [e.a, e.b].every(i => of.P[i * 3 + 1] > 0.2 && of.P[i * 3 + 1] < 0.46) && e.y < (of.P[e.a * 3 + 1] + of.P[e.b * 3 + 1]) / 2), n = X.P.length / 3, add = new Map()
  for (const e of rim) for (const i of [e.a, e.b]) if (!add.has(i)) add.set(i, n + add.size)
  const more = (a, w, f) => { const r = new Float32Array(a.length + add.size * w); r.set(a); for (const [i, j] of add) for (let k = 0; k < w; k++) r[j * w + k] = f(a[i * w + k], k); return r }
  return {...X, P: more(X.P, 3, (v, k) => k === 1 ? v + up : k === 2 ? v * 0.55 : v), N: more(X.N, 3, v => v), T: more(X.T, 2, v => v), C: more(X.C, 4, v => v), I: Uint32Array.from([...X.I, ...rim.flatMap(e => [e.b, e.a, add.get(e.a), e.b, add.get(e.a), add.get(e.b)])])}
}
const tuck = (X, hid) => { for (const i of hid) for (let r = 0; r < 3; r++) X.P[i * 3 + r] -= 0.015 * X.N[i * 3 + r]; return X }
for (const [era, bodies] of Object.entries(PERIODS)) {
  const doc = new Document(), buf = doc.createBuffer(), scene = doc.createScene('near')
  for (const [bi, body] of bodies.entries()) {
    const W = await Promise.all(['w0', 'w1', 'w2', 'w3', 'wait'].map(k => read(body, k))).then(W => body === 'look-mother' ? W.map(w => shins(w, W[0])) : W), tex = doc.createTexture(body).setMimeType('image/webp').setImage(await sharp(Buffer.from(W[0].im)).resize(512, 512).webp({quality: 84}).toBuffer()), mat = doc.createMaterial(body).setBaseColorTexture(tex).setAlphaMode('MASK').setDoubleSided(true)
    const step = await under(W[0]), still = await Promise.all(['stand', 'up'].map(async k => { const X = body === 'look-mother' ? shins(await read(body, k)) : await read(body, k); return tuck(X, await under(X)) })); for (const w of W) tuck(w, step)
    for (const [pose, X] of [['w0', W[0]], ['stand', still[0]], ['up', still[1]]]) {
      // the picture's seams, the way a face turns and what is cloth all weigh against a face being taken away
      const n = X.P.length / 3, at = new Float32Array(n * 6); for (let i = 0; i < n; i++) at.set([X.N[i * 3], X.N[i * 3 + 1], X.N[i * 3 + 2], X.C[i * 4], X.C[i * 4 + 2], X.T[i * 2]], i * 6)
      const [keep, err] = MeshoptSimplifier.simplifyWithAttributes(X.I, X.P, 3, at, 6, [0.35, 0.35, 0.35, 0.6, 0.6, 0.2], null, FACES * 3, 0.05, ['Prune']), map = new Map(), ix = new Uint16Array(keep.length); keep.forEach((v, i) => { if (!map.has(v)) map.set(v, map.size); ix[i] = map.get(v) })
      const src = [...map.keys()], cut = (a, w, o = w) => { const r = new Float32Array(src.length * o); src.forEach((v, i) => { for (let j = 0; j < o; j++) r[i * o + j] = a[v * w + j] }); return r }, acc = (a, t) => doc.createAccessor().setType(t).setArray(a).setBuffer(buf)
      const pr = doc.createPrimitive().setMaterial(mat).setIndices(acc(ix, 'SCALAR')).setAttribute('POSITION', acc(cut(X.P, 3), 'VEC3')).setAttribute('NORMAL', acc(cut(X.N, 3), 'VEC3')).setAttribute('TEXCOORD_0', acc(cut(X.T, 2), 'VEC2')).setAttribute('COLOR_0', acc(cut(X.C, 4), 'VEC4'))
      if (pose === 'w0') for (const k of [1, 2, 3, 4]) pr.addTarget(doc.createPrimitiveTarget().setAttribute('POSITION', acc(cut(W[k].P, 3).map((v, i) => v - X.P[src[Math.floor(i / 3)] * 3 + i % 3]), 'VEC3')))
      scene.addChild(doc.createNode(`${bi}-${pose}`).setMesh(doc.createMesh(`${bi}-${pose}`).addPrimitive(pr))); console.log(era, `${bi}-${pose}`, X.I.length / 3, '->', ix.length / 3, 'error', err.toFixed(4))
    }
  }
  await doc.transform(reorder({encoder: MeshoptEncoder}), quantize({quantizePosition: 12, quantizeNormal: 8, quantizeTexcoord: 12, quantizeColor: 8}))
  doc.createExtension(EXTTextureWebP).setRequired(true)
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method: EXTMeshoptCompression.EncoderMethod.QUANTIZE})
  const f = path.join(OUT, `near-${era}.glb`); await io.write(f, doc); console.log(f, Math.round(fs.statSync(f).size / 1024) + ' KB')
}
