/**
 * LIFE · the player's own steps, captured from real people (owner, 23.12.2026: the walk, the run and the bicycle do not look
 * natural; a body others admire). One clean loop of each capture, retargeted onto LIFE's own skeleton.
 *
 *   node scripts/life/assets/cmu-retarget.mjs <folder of .bvh files> <tools-dir>
 *
 * Source: CMU Graphics Lab Motion Capture Database (mocap.cs.cmu.edu, free for every use), BVH conversion by B. Hahne (cgspeed),
 * files as mirrored at github.com/una-dinosauria/cmu-mocap. Bones are matched by DIRECTION at the two rests, as in
 * ual-retarget.mjs. A loop runs from one left heel strike to the next; its two ends are closed over the whole loop, so nothing
 * jumps. Travel is removed (the game moves the body); the pelvis keeps its height, its sway and its push and pull.
 */
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import {createRequire} from 'node:module'
import * as THREE from 'three'

const [, , SRC, TOOLS] = process.argv
if (!SRC || !TOOLS) { console.error('usage: cmu-retarget.mjs <folder of .bvh> <tools-dir>'); process.exit(1) }
const req = createRequire(path.join(TOOLS, 'package.json'))
const {NodeIO, Document} = req('@gltf-transform/core'), {ALL_EXTENSIONS} = req('@gltf-transform/extensions'), {meshopt} = req('@gltf-transform/functions'), {MeshoptDecoder, MeshoptEncoder} = req('meshoptimizer')
await MeshoptDecoder.ready; await MeshoptEncoder.ready
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder})

/** what LIFE calls it: the captures it is made of (each with its share of the body and of the arms, and how long one turn of
 *  its stride may be, seconds). His walk is an everyday walk (07_01) and a long confident stride (08_05) half and half, with
 *  the everyday walk's quieter arms; his run is a basketball player's own (78_12) */
export const TAKE = (process.env.TAKE ? JSON.parse(process.env.TAKE) : {
  cmu_stride: [['07_01', 0.5, 0.75, 0.9, 1.35], ['08_05', 0.5, 0.25, 0.9, 1.35]], cmu_run: [['78_12', 1, 1, 0.5, 0.75]],
})
const FPS = 30, TARGET = path.resolve('public/life/assets/cast/father.glb'), OUT = path.resolve(process.env.OUT ?? 'public/life/assets/clips/cmu.glb')
/** LIFE's bone ← the capture's joint, and the joint it points at */
const MAP = {pelvis: ['Hips', 'LowerBack'], spine_01: ['LowerBack', 'Spine'], spine_02: ['Spine', 'Spine1'], spine_03: ['Spine1', 'Neck'], neck_01: ['Neck1', 'Head'], head: ['Head', null],
  clavicle_l: ['LeftShoulder', 'LeftArm'], upperarm_l: ['LeftArm', 'LeftForeArm'], lowerarm_l: ['LeftForeArm', 'LeftHand'], hand_l: ['LeftHand', 'LeftFingerBase'],
  clavicle_r: ['RightShoulder', 'RightArm'], upperarm_r: ['RightArm', 'RightForeArm'], lowerarm_r: ['RightForeArm', 'RightHand'], hand_r: ['RightHand', 'RightFingerBase'],
  thigh_l: ['LeftUpLeg', 'LeftLeg'], calf_l: ['LeftLeg', 'LeftFoot'], foot_l: ['LeftFoot', 'LeftToeBase'], ball_l: ['LeftToeBase', null],
  thigh_r: ['RightUpLeg', 'RightLeg'], calf_r: ['RightLeg', 'RightFoot'], foot_r: ['RightFoot', 'RightToeBase'], ball_r: ['RightToeBase', null]}
/** where LIFE's own bone points (its next bone) */
const NEXT = {pelvis: 'spine_01', spine_01: 'spine_02', spine_02: 'spine_03', spine_03: 'neck_01', neck_01: 'head', clavicle_l: 'upperarm_l', upperarm_l: 'lowerarm_l', lowerarm_l: 'hand_l', hand_l: 'middle_01_l',
  clavicle_r: 'upperarm_r', upperarm_r: 'lowerarm_r', lowerarm_r: 'hand_r', hand_r: 'middle_01_r', thigh_l: 'calf_l', calf_l: 'foot_l', foot_l: 'ball_l', thigh_r: 'calf_r', calf_r: 'foot_r', foot_r: 'ball_r'}

const V = a => new THREE.Vector3(a[0], a[1], a[2]), Q = a => new THREE.Quaternion(a[0], a[1], a[2], a[3])
const AX = {X: new THREE.Vector3(1, 0, 0), Y: new THREE.Vector3(0, 1, 0), Z: new THREE.Vector3(0, 0, 1)}
function bvh(file) {
  const L = fs.readFileSync(file, 'utf8').split(/\r?\n/), J = [], st = []; let i = 0
  for (; !L[i].startsWith('MOTION'); i++) { const w = L[i].trim().split(/\s+/)
    if (w[0] === 'ROOT' || w[0] === 'JOINT' || w[0] === 'End') { J.push({name: w[0] === 'End' ? J[st.at(-1)].name + '_end' : w[1], p: st.at(-1) ?? -1, off: null, ch: []}); st.push(J.length - 1) }
    else if (w[0] === 'OFFSET') J[st.at(-1)].off = V(w.slice(1).map(Number)); else if (w[0] === 'CHANNELS') J[st.at(-1)].ch = w.slice(2); else if (w[0] === '}') st.pop() }
  const dt = Number(L[i + 2].split(':')[1]), M = L.slice(i + 3).filter(l => l.trim()).map(l => l.trim().split(/\s+/).map(Number)), ix = new Map(J.map((j, k) => [j.name, k]))
  const pose = row => { let k = 0; const rot = [], pos = []
    J.forEach((j, n) => { const q = new THREE.Quaternion(), t = j.off.clone()
      for (const c of j.ch) { const x = row ? row[k] : 0; k++; if (c.endsWith('position')) { if (row) t['xyz'['XYZ'.indexOf(c[0])]] = x } else q.multiply(new THREE.Quaternion().setFromAxisAngle(AX[c[0]], x * Math.PI / 180)) }
      if (j.p < 0) { rot[n] = q; pos[n] = t } else { rot[n] = rot[j.p].clone().multiply(q); pos[n] = pos[j.p].clone().add(t.applyQuaternion(rot[j.p])) } })
    return {rot, pos} }
  return {dt, n: M.length, ix, rest: pose(null), at: i => pose(M[i])}
}
const tgt = await io.read(TARGET), nodes = tgt.getRoot().listNodes(), T = new Map(nodes.map(n => [n.getName(), n])), P = new Map()
for (const n of nodes) for (const c of n.listChildren()) P.set(c.getName(), n.getName())
const rest = new Map(); const world = b => { if (rest.has(b)) return rest.get(b); const n = T.get(b), p = P.get(b), up = p ? world(p) : null, r = Q(n.getRotation()), t = V(n.getTranslation())
  const w = up ? {rot: up.rot.clone().multiply(r), pos: up.pos.clone().add(t.applyQuaternion(up.rot))} : {rot: r, pos: t}; rest.set(b, w); return w }
const bones = Object.keys(MAP).filter(b => T.has(b)); const order = []
{ const walk = b => { if (order.includes(b)) return; const p = P.get(b); if (p && T.has(p)) walk(p); order.push(b) }; for (const n of nodes) if (n.getName() && (bones.includes(n.getName()) || n.getName() === 'Root')) walk(n.getName()) }
for (const b of T.keys()) if (b) world(b)

const out = new Document(), buf = out.createBuffer(), made = new Map(order.map(b => [b, out.createNode(b).setRotation(T.get(b).getRotation()).setTranslation(T.get(b).getTranslation())]))
for (const b of order) { const p = P.get(b); if (p && made.has(p)) made.get(p).addChild(made.get(b)) }
out.createScene('life_skeleton').addChild(made.get(order[0]))
const report = []
/** one clean turn of a capture's stride: the body at any part of it, and the ground it covers */
function turnOf(as, file, lo, hi) {
  const S = bvh(path.join(SRC, file + '.bvh')), id = n => { if (!S.ix.has(n)) throw new Error(n); return S.ix.get(n) }, F = Array.from({length: S.n}, (_, i) => S.at(i)).slice(1)
  // the way he goes (the capture's own compass is turned to +z), and his size
  const hips = F.map(f => f.pos[0]), dir = hips.at(-1).clone().sub(hips[0]).setY(0).normalize(), face = new THREE.Quaternion().setFromUnitVectors(dir, AX.Z)
  const lf = id('LeftFoot'), rf = id('RightFoot'), reach = F.map(f => f.pos[lf].clone().sub(f.pos[rf]).dot(dir))
  // from one left heel strike to the next: where the left foot is furthest ahead; the pair whose two ends are most alike
  const peaks = reach.map((v, i) => i > 3 && i < reach.length - 4 && v > 0 && [1, 2, 3, 4].every(k => v >= reach[i - k] && v >= reach[i + k]) ? i : -1).filter(i => i >= 0)
  const unlike = (a, b) => { let s = 0; for (const [j] of Object.values(MAP)) s += F[a].rot[id(j)].angleTo(F[b].rot[id(j)]) ** 2; return Math.sqrt(s) }
  let best = null
  // (a short capture holds one turn and no second strike: any two frames a stride apart that are alike will do)
  const turns = peaks.flatMap(a => peaks.map(b => [a, b])).filter(([a, b]) => (b - a) * S.dt > lo && (b - a) * S.dt < hi)
  if (!turns.length) for (let a = 0; a < F.length; a += 2) for (let b = a + Math.ceil(lo / S.dt); b < Math.min(F.length, a + hi / S.dt); b++) turns.push([a, b])
  for (const [a, b] of turns) { const u = unlike(a, b); if (!best || u < best.u) best = {a, b, u} }
  if (!best) throw new Error(as + ': no whole stride in ' + file)
  const {a, b: end} = best, dur = (end - a) * S.dt
  const K = new Map(bones.map(b => { const [j, to] = MAP[b], nx = NEXT[b], al = to && nx && T.has(nx)
      ? new THREE.Quaternion().setFromUnitVectors(rest.get(nx).pos.clone().sub(rest.get(b).pos).normalize(), S.rest.pos[id(to)].clone().sub(S.rest.pos[id(j)]).normalize()) : new THREE.Quaternion()
    // the trunk and the feet stand at their own rest: LIFE's spine has its own curve and its shoes their own sole
    return [b, (/^(pelvis|spine|neck|head|clavicle|foot|ball)/.test(b) ? new THREE.Quaternion() : al).multiply(rest.get(b).rot)] }))
  // the feet on the floor and the size of him: the capture's leg against LIFE's
  const leg = S.rest.pos[id('LeftUpLeg')].distanceTo(S.rest.pos[id('LeftLeg')]) + S.rest.pos[id('LeftLeg')].distanceTo(S.rest.pos[lf])
  const legT = rest.get('thigh_l').pos.distanceTo(rest.get('calf_l').pos) + rest.get('calf_l').pos.distanceTo(rest.get('foot_l').pos), k = legT / leg
  // the frame at a part of the loop; the loop's phase 0 is the left foot furthest ahead
  const sample = u => { const x = a + (end - a) * u, i = Math.min(F.length - 2, Math.floor(x)), f = x - i; return {rot: j => F[i].rot[j].clone().slerp(F[i + 1].rot[j], f), hip: F[i].pos[0].clone().lerp(F[i + 1].pos[0], f), reach: reach[i] + (reach[i + 1] - reach[i]) * f} }
  let u0 = 0; if (!peaks.includes(a)) { let m = -Infinity; for (let i = 0; i < 200; i++) { const r = sample(i / 200).reach; if (r > m) { m = r; u0 = i / 200 } } }
  const S0 = sample(0), S1 = sample(1), go = S1.hip.clone().sub(S0.hip)
  const at = u => { const s = sample(u), W = new Map(), c = u - 0.5
    for (const b of bones) { const j = id(MAP[b][0]), r = s.rot(j), shut = S1.rot(j).multiply(S0.rot(j).invert()); if (shut.w < 0) shut.set(-shut.x, -shut.y, -shut.z, -shut.w)
      // the two ends are closed over the whole loop: what the second end is out by is given back a little at every frame
      r.premultiply(new THREE.Quaternion().slerp(shut, Math.abs(c)).normalize()[c > 0 ? 'invert' : 'normalize']())
      W.set(b, face.clone().multiply(r).multiply(K.get(b))) }
    return {W, hip: s.hip.sub(S0.hip).sub(go.clone().multiplyScalar(u)).applyQuaternion(face).multiplyScalar(k), up: s.hip.y} }
  return {file, at: u => at((u0 + u) % 1), dur, stride: go.clone().setY(0).length() * k, ends: best.u}
}
const ARM = /^(clavicle|upperarm|lowerarm|hand)/
for (const [as, from] of Object.entries(TAKE)) {
  const parts = from.map(([file, body, arms, lo, hi]) => ({...turnOf(as, file, lo, hi), body, arms})), sum = f => parts.reduce((s, p) => s + p.body * f(p), 0), dur = sum(p => p.dur), stride = sum(p => p.stride), n = Math.round(dur * FPS) + 1
  const rot = new Map(bones.map(b => [b, new Float32Array(n * 4)])), hip = new Float32Array(n * 3), pr = rest.get('pelvis'), up = rest.get(P.get('pelvis')).rot.clone().invert(), frames = Array.from({length: n}, (_, i) => {
      const f = parts.map(p => p.at(i / (n - 1) % 1)), W = new Map(), hip = new THREE.Vector3()
      f.forEach((x, k) => hip.addScaledVector(x.hip, parts[k].body))
      for (const b of bones) { let w = 0; const r = new THREE.Quaternion(); f.forEach((x, k) => { const share = ARM.test(b) ? parts[k].arms : parts[k].body; w += share; if (share) r.slerp(x.W.get(b), share / w) }); W.set(b, r) }
      // the captures have no true wrist (two markers on the back of the hand): read as a joint it folds the hand 65 degrees
      // inwards the whole way. The hand goes on along the forearm, as it stands at LIFE's own rest
      for (const s of ['l', 'r']) W.set('hand_' + s, W.get('lowerarm_' + s).clone().multiply(Q(T.get('hand_' + s).getRotation())))
      return {W, hip} })
  const mx = frames.reduce((s, f) => s + f.hip.x, 0) / n, mz = frames.reduce((s, f) => s + f.hip.z, 0) / n
  // local turns first, then the lowest sole of the loop is put on the floor
  const soles = []
  frames.forEach((f, i) => { const wr = new Map(), w = b => { if (wr.has(b)) return wr.get(b); const p = P.get(b); const r = f.W.get(b) ?? (p ? w(p).clone().multiply(Q(T.get(b).getRotation())) : rest.get(b).rot.clone()); wr.set(b, r); return r }
    for (const b of bones) { const l = w(P.get(b)).clone().invert().multiply(w(b)).normalize(); if (i && l.dot(Q(rot.get(b).slice(i * 4 - 4, i * 4))) < 0) l.set(-l.x, -l.y, -l.z, -l.w); l.toArray(rot.get(b), i * 4) }
    let low = Infinity; for (const s of ['l', 'r']) { let y = 0; for (const [b, c] of [['pelvis', 'thigh_' + s], ['thigh_' + s, 'calf_' + s], ['calf_' + s, 'foot_' + s], ['foot_' + s, 'ball_' + s]]) { y += V(T.get(c).getTranslation()).applyQuaternion(w(b)).y; if (c.startsWith('foot') || c.startsWith('ball')) low = Math.min(low, y - rest.get(c).pos.y) } }
    soles.push(low) })
  // walking, one sole is always down: the hips are as high as the leg he stands on makes them. Running, he leaves the floor
  // as he did (the capture's own rise), and its lowest moment is the floor
  const walkB = !/run/.test(as), rise = frames.map(f => f.hip.y); let base = Infinity; frames.forEach((_, i) => { base = Math.min(base, rise[i] + soles[i]) })
  const ys = frames.map((_, i) => walkB ? -soles[i] : rise[i] - base)
  frames.forEach((f, i) => { const y = ys[i], d = new THREE.Vector3(f.hip.x - mx, y - pr.pos.y, f.hip.z - mz); V(T.get('pelvis').getTranslation()).add(d.applyQuaternion(up)).toArray(hip, i * 3) })
  const A = out.createAnimation(as), tin = out.createAccessor().setArray(Float32Array.from({length: n}, (_, i) => i / (n - 1) * dur)).setType('SCALAR').setBuffer(buf)
  const put = (b, arr, type, what) => { const s = out.createAnimationSampler().setInput(tin).setOutput(out.createAccessor().setArray(arr).setType(type).setBuffer(buf)).setInterpolation('LINEAR'); A.addSampler(s).addChannel(out.createAnimationChannel().setTargetNode(made.get(b)).setTargetPath(what).setSampler(s)) }
  for (const b of bones) put(b, rot.get(b), 'VEC4', 'rotation')
  put('pelvis', hip, 'VEC3', 'translation')
  report.push({name: as, source: parts.map(p => p.file).join(' + '), sha256: parts.map(p => crypto.createHash('sha256').update(fs.readFileSync(path.join(SRC, p.file + '.bvh'))).digest('hex')), seconds: +dur.toFixed(3), frames: n, loop: true, stride: +stride.toFixed(3), speed: +(stride / dur).toFixed(3), wrist: Math.round(Math.max(...frames.flatMap(f => ['l', 'r'].map(s => { const on = b => V(T.get(NEXT[b]).getTranslation()).applyQuaternion(f.W.get(b)); return on('lowerarm_' + s).angleTo(on('hand_' + s)) * 180 / Math.PI }))))})
}
fs.mkdirSync(path.dirname(OUT), {recursive: true}); await out.transform(meshopt({encoder: MeshoptEncoder, level: 'medium'})); await io.write(OUT, out)
fs.writeFileSync(OUT.replace(/\.glb$/, '.json'), JSON.stringify({source: 'http://mocap.cs.cmu.edu', pack: 'CMU Graphics Lab Motion Capture Database, BVH conversion by B. Hahne (cgspeed)', licence: 'free for all uses', fps: FPS, bytes: fs.statSync(OUT).size, clips: report}, null, 1) + '\n')
console.log(report.map(r => JSON.stringify(r)).join('\n'), fs.statSync(OUT).size)
