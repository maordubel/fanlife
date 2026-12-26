/* A person of the street, posed by one of the game's own clips and written as a plain still mesh for Blender: the same
   body, clothes and movement the player will meet, so a picture made in Blender and the street are one world.
   node scripts/life/blender/walk/pose.mjs <folder with gltf-transform, meshoptimizer, sharp> <jobs.json> <out folder>
   jobs: [{out, body: 'assets/cast/boy.glb', clip, t: 0..1 of the clip, hide: ['Acc_', ...], over: [{clip, t, bones: 'regex'}], turn: {bone: [x, y, z]}, hand: {bone of the right hand: [across the palm, along it, out of it]}, on: 'regex of bones: a second file with only what they move'}] */
import fs from 'node:fs'; import path from 'node:path'; import {createRequire} from 'node:module'; import {pathToFileURL} from 'node:url'
import * as THREE from 'three'
const [tools, jobsAt, out] = process.argv.slice(2), need = createRequire(path.resolve(tools, 'x.js')), im = n => import(pathToFileURL(need.resolve(n)).href)
const {NodeIO} = await im('@gltf-transform/core'), {ALL_EXTENSIONS} = await im('@gltf-transform/extensions'), {dequantize, textureCompress, prune} = await im('@gltf-transform/functions'), {MeshoptDecoder} = await im('meshoptimizer'), sharp = (await im('sharp')).default
await MeshoptDecoder.ready; fs.mkdirSync(out, {recursive: true})
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder': MeshoptDecoder})
const CL = {}
for (const f of ['clips', 'cmu', 'ual']) { const d = await io.read(`public/life/assets/clips/${f}.glb`); await d.transform(dequantize())
  for (const a of d.getRoot().listAnimations()) CL[a.getName()] = a }
const at = (ch, k) => { const s = ch.getSampler(), T = s.getInput().getArray(), V = s.getOutput(), n = V.getElementSize(), t = T[0] + (T[T.length - 1] - T[0]) * k; let i = 0; while (i < T.length - 2 && T[i + 1] < t) i++
  const f = T.length < 2 ? 0 : Math.min(1, Math.max(0, (t - T[i]) / (T[i + 1] - T[i] || 1))), a = V.getElement(i, []), b = V.getElement(Math.min(i + 1, T.length - 1), [])
  return n === 4 ? new THREE.Quaternion(...a).slerp(new THREE.Quaternion(...b), f) : new THREE.Vector3(...a).lerp(new THREE.Vector3(...b), f) }
for (const j of JSON.parse(fs.readFileSync(jobsAt, 'utf8'))) {
  const d = await io.read('public/life/' + j.body); await d.transform(dequantize(), textureCompress({encoder: sharp, targetFormat: 'png', resize: j.tex ? [j.tex, j.tex] : undefined}))
  const R = d.getRoot(), O = new Map(), by = {}
  for (const n of R.listNodes()) { const o = new THREE.Object3D(); o.name = n.getName(); o.position.fromArray(n.getTranslation()); o.quaternion.fromArray(n.getRotation()); o.scale.fromArray(n.getScale()); O.set(n, o); by[o.name] = o }
  for (const n of R.listNodes()) for (const c of n.listChildren()) O.get(n).add(O.get(c))
  const hip0 = by.pelvis.position.clone()
  const lay = (clip, k, re) => { const a = CL[clip]; if (!a) throw new Error('no clip ' + clip)
    for (const ch of a.listChannels()) { const n = ch.getTargetNode()?.getName(), o = by[n]; if (!o || (re && !re.test(n))) continue
      const v = at(ch, k), p = ch.getTargetPath(); if (p === 'rotation') o.quaternion.copy(v); else if (p === 'translation' && n === 'pelvis') { const r = a.hip ??= at(a.listChannels().find(c => c.getTargetNode()?.getName() === 'pelvis' && c.getTargetPath() === 'translation'), 0); o.position.copy(v); o.position.multiplyScalar(j.hip ?? hip0.length() / 0.96) } } }
  if (j.clip) lay(j.clip, j.t ?? 0)
  for (const o of j.over ?? []) lay(o.clip, o.t ?? 0, new RegExp(o.bones))
  for (const [b, [x, y, z]] of Object.entries(j.turn ?? {})) by[b].quaternion.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z)))
  for (const o of O.values()) if (!o.parent) o.updateMatrixWorld(true)
  // his right hand round something: every finger bone turned about the hand's own axes (across the palm, along it, out of it)
  if (j.hand) { const w = b => by[b].getWorldPosition(new THREE.Vector3()), h = w('hand_r'), up = w('middle_01_r').sub(h).normalize(), n = w('index_01_r').sub(h).cross(w('pinky_01_r').sub(h)).normalize(), r = up.clone().cross(n).normalize()
    for (const [b, [x, y, z]] of Object.entries(j.hand)) { const o = by[b], pq = o.parent.getWorldQuaternion(new THREE.Quaternion()), W = o.getWorldQuaternion(new THREE.Quaternion())
      const T = new THREE.Quaternion().setFromAxisAngle(n, z).multiply(new THREE.Quaternion().setFromAxisAngle(up, y)).multiply(new THREE.Quaternion().setFromAxisAngle(r, x)); o.quaternion.copy(pq.invert().multiply(T.multiply(W))); o.updateMatrixWorld(true) } }
  const p = new THREE.Vector3(), v = new THREE.Vector3(), m = new THREE.Matrix4(), q = new THREE.Vector3(), nn = new THREE.Vector3()
  for (const n of R.listNodes()) { const me = n.getMesh(), sk = n.getSkin(); if (!me) continue
    if ((j.hide ?? []).some(h => n.getName().startsWith(h))) { n.setMesh(null); continue }
    if (sk) { const J = sk.listJoints().map((x, i) => new THREE.Matrix4().multiplyMatrices(O.get(x).matrixWorld, new THREE.Matrix4().fromArray(sk.getInverseBindMatrices().getElement(i, []))))
      // a close-up of a hand shows every seam: two points that lie together at rest are moved by the same bones (they tore open, black, at the thumb)
      const knit = new Map(), key = b => b.map(x => Math.round(x * 2500)).join()
      if (j.hand) for (const pr of me.listPrimitives()) { const P = pr.getAttribute('POSITION'), a = [], w = [], b = []; if (P.posed) continue
        for (let i = 0; i < P.getCount(); i++) { const k = key(P.getElement(i, b)), t = knit.get(k) ?? new Map(); pr.getAttribute('JOINTS_0').getElement(i, a); pr.getAttribute('WEIGHTS_0').getElement(i, w); for (let c = 0; c < 4; c++) if (w[c]) t.set(a[c], (t.get(a[c]) ?? 0) + w[c]); knit.set(k, t) } }
      for (const pr of me.listPrimitives()) { const P = pr.getAttribute('POSITION'), N = pr.getAttribute('NORMAL'), JI = pr.getAttribute('JOINTS_0'), W = pr.getAttribute('WEIGHTS_0'); if (P.posed) continue
        const A = [], B = [], a = [], w = [], Pa = new Float32Array(P.getCount() * 3), Na = N && new Float32Array(P.getCount() * 3)
        for (let i = 0; i < P.getCount(); i++) { JI.getElement(i, a); W.getElement(i, w); v.fromArray(P.getElement(i, A)); if (N) nn.fromArray(N.getElement(i, B)); p.set(0, 0, 0); q.set(0, 0, 0); let s = 0
          const t = j.hand && [...knit.get(key(A))]; if (t) { a.length = w.length = 0; for (const [x, y] of t) { a.push(x); w.push(y) } }
          for (let c = 0; c < a.length; c++) { if (!w[c]) continue; s += w[c]; m.copy(J[a[c]]); p.addScaledVector(v.clone().applyMatrix4(m), w[c]); if (N) q.addScaledVector(nn.clone().transformDirection(m), w[c]) }
          if (j.on) { let best = 0; for (let c = 1; c < a.length; c++) if (w[c] > w[best]) best = c; (pr.on ??= [])[i] = new RegExp(j.on).test(sk.listJoints()[a[best]].getName()) }
          p.multiplyScalar(1 / (s || 1)).toArray(Pa, i * 3); if (N) q.normalize().toArray(Na, i * 3) }
        pr.setAttribute('POSITION', d.createAccessor().setType('VEC3').setArray(Pa).setBuffer(R.listBuffers()[0])); if (N) pr.setAttribute('NORMAL', d.createAccessor().setType('VEC3').setArray(Na).setBuffer(R.listBuffers()[0]))
        for (const s of ['JOINTS_0', 'WEIGHTS_0', 'TANGENT']) pr.setAttribute(s, null); for (const t of pr.listTargets()) pr.removeTarget(t) }
      n.setSkin(null) } }
  // the skinned meshes stand at the root: their node's own placing is not counted (glTF: a skinned mesh ignores its node)
  const sc = R.listScenes()[0], mesh = R.listNodes().filter(n => n.getMesh()); for (const n of mesh) { n.getParentNode()?.removeChild(n); sc.addChild(n); n.setTranslation([0, 0, 0]); n.setRotation([0, 0, 0, 1]); n.setScale([1, 1, 1]) }
  for (const s of R.listSkins()) s.dispose(); for (const a of R.listAnimations()) a.dispose(); for (const n of R.listNodes()) if (!n.getMesh()) n.dispose()
  for (const e of R.listExtensionsUsed()) if (/meshopt|quant|webp/i.test(e.extensionName)) e.dispose()
  await d.transform(prune()); await io.write(path.join(out, j.out + '.glb'), d)
  // and once more, only what is moved by the bones of `on` (the fingers that lie over what the hand holds)
  if (j.on) { for (const n of R.listNodes()) { const me = n.getMesh(); let any = false; for (const pr of me?.listPrimitives() ?? []) { const I = pr.getIndices(), A = I ? [...I.getArray()] : [], K = []; if (pr.on) for (let i = 0; i < A.length; i += 3) if (pr.on[A[i]] && pr.on[A[i + 1]] && pr.on[A[i + 2]]) K.push(A[i], A[i + 1], A[i + 2]); if (K.length) { any = true; pr.setIndices(d.createAccessor().setType('SCALAR').setArray(new Uint32Array(K)).setBuffer(R.listBuffers()[0])) } else pr.dispose() } if (!any) n.dispose() } await io.write(path.join(out, j.out + '-on.glb'), d) }
  const J = {}; for (const b of ['pelvis', 'head', 'neck_01', 'hand_l', 'hand_r', 'foot_l', 'foot_r', 'spine_03', 'lowerarm_r', 'index_01_r', 'middle_01_r', 'pinky_01_r', 'thumb_01_r', 'thumb_02_r', 'thumb_03_r', 'index_02_r', 'index_03_r', 'middle_02_r', 'middle_03_r', 'ring_01_r', 'ring_02_r', 'ring_03_r', 'pinky_02_r', 'pinky_03_r']) if (by[b]) J[b] = by[b].getWorldPosition(new THREE.Vector3()).toArray().map(x => +x.toFixed(3))
  fs.writeFileSync(path.join(out, j.out + '.json'), JSON.stringify(J)); console.log(j.out, 'hip0', hip0.toArray().map(x => +x.toFixed(2)).join(), JSON.stringify(J)) }
