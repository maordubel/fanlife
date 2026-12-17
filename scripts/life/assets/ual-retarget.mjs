/**
 * LIFE · the people's motion from Quaternius' Universal Animation Library (CC0), retargeted onto LIFE's own skeleton.
 *
 *   node scripts/life/assets/ual-retarget.mjs <UAL1_Standard.glb> <UAL1_Standard_RM.glb> <tools-dir>
 *
 * Source: https://quaternius.itch.io/universal-animation-library — Standard pack, CC0 1.0 (License.txt in the zip).
 * Both skeletons use the Unreal mannequin's bone names, so the map is the names themselves (`Head` → `head`); the
 * rest poses differ (an A-pose against a MakeHuman rest), so every bone is matched by DIRECTION, not by angle:
 *
 *   K_b = S_rest_world⁻¹ · align(T bone direction → S bone direction) · T_rest_world
 *   T_world(t) = S_world(t) · K_b          (a bone with no child to aim at keeps its parent's alignment)
 *
 * At the source's rest every LIFE bone points the way the source's does; from there it follows the source's motion,
 * twist included. The pelvis carries the source's bob and sway, scaled by hip height; travel is removed (the game moves
 * the body, the clip never does). Speeds come from the root-motion export. Output: rotations at 20 fps, meshopt.
 */
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import {createRequire} from 'node:module'; import {execFileSync} from 'node:child_process'
import * as THREE from 'three'

const [, , SRC, SRC_RM, TOOLS] = process.argv
if (!SRC || !SRC_RM || !TOOLS) { console.error('usage: ual-retarget.mjs <UAL1_Standard.glb> <UAL1_Standard_RM.glb> <tools-dir>'); process.exit(1) }
const req = createRequire(path.join(TOOLS, 'package.json'))
const {NodeIO, Document} = req('@gltf-transform/core'), {ALL_EXTENSIONS} = req('@gltf-transform/extensions'), {MeshoptDecoder, MeshoptEncoder} = req('meshoptimizer')
await MeshoptDecoder.ready; await MeshoptEncoder.ready
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder})

/** the clips LIFE takes, and what each is for (the name LIFE calls it by) */
export const TAKE = {
  Idle_Loop: 'ual_idle', Idle_Talking_Loop: 'ual_idle_talk', Walk_Loop: 'ual_walk', Walk_Formal_Loop: 'ual_walk_formal', Jog_Fwd_Loop: 'ual_jog',
  Sprint_Loop: 'ual_sprint', Sitting_Idle_Loop: 'ual_sit_idle', Sitting_Talking_Loop: 'ual_sit_talk', PickUp_Table: 'ual_pickup', Interact: 'ual_interact',
  Dance_Loop: 'ual_dance', Crouch_Idle_Loop: 'ual_crouch', Push_Loop: 'ual_push', Fixing_Kneeling: 'ual_fix_kneel',
}
const FPS = 20
const TARGET = path.resolve('public/life/assets/cast/father.glb'), OUT = path.resolve('public/life/assets/clips/ual.glb')

const name = n => (n === 'Head' ? 'head' : n === 'root' ? 'Root' : n)
const q = a => new THREE.Quaternion(a[0], a[1], a[2], a[3]), v = a => new THREE.Vector3(a[0], a[1], a[2])

function skeleton(doc) {
  const nodes = doc.getRoot().listNodes(), by = new Map(nodes.map(n => [name(n.getName()), n]))
  const parent = new Map(); for (const n of nodes) for (const c of n.listChildren()) parent.set(name(c.getName()), name(n.getName()))
  return {by, parent, nodes}
}
/** world rotation and position of every bone, from local rotations (others at rest) */
function fk(sk, local, pelvisPos) {
  const W = new Map()
  const get = b => { if (W.has(b)) return W.get(b); const n = sk.by.get(b), p = sk.parent.get(b)
    const lq = local?.get(b) ?? q(n.getRotation()), lt = b === 'pelvis' && pelvisPos ? pelvisPos : v(n.getTranslation()), ls = v(n.getScale())
    const m = new THREE.Matrix4().compose(lt, lq, ls), w = p && sk.by.has(p) ? get(p).m.clone().multiply(m) : m
    const pos = new THREE.Vector3(), rot = new THREE.Quaternion(), sc = new THREE.Vector3(); w.decompose(pos, rot, sc)
    const r = {m: w, pos, rot}; W.set(b, r); return r }
  for (const b of sk.by.keys()) get(b)
  return W
}
function sampler(chan, t) {
  const s = chan.getSampler(), ti = s.getInput().getArray(), out = s.getOutput().getArray(), k = out.length / ti.length
  let i = 0; while (i < ti.length - 1 && ti[i + 1] <= t) i++
  const j = Math.min(i + 1, ti.length - 1), f = j === i ? 0 : Math.min(1, Math.max(0, (t - ti[i]) / (ti[j] - ti[i])))
  const a = Array.from(out.slice(i * k, i * k + k)), b = Array.from(out.slice(j * k, j * k + k))
  if (k === 4) return q(a).slerp(q(b), f)
  return v(a).lerp(v(b), f)
}

const src = await io.read(SRC), srm = await io.read(SRC_RM), tgt = await io.read(TARGET)
const S = skeleton(src), T = skeleton(tgt)
const bones = [...T.by.keys()].filter(b => S.by.has(b) && b !== 'Root')
// the bone each one aims at: its first child that both skeletons have (the hand at the middle finger, the foot at the ball)
const aim = b => { const prefer = {hand_l: 'middle_01_l', hand_r: 'middle_01_r', spine_03: 'neck_01', pelvis: 'spine_01'}[b]
  if (prefer && T.by.has(prefer)) return prefer
  return [...T.by.keys()].find(c => T.parent.get(c) === b && S.by.has(c)) }
// the source's rest is its T-pose clip (A_TPose): standing straight, head level; the file's node rest is a working pose
const tpose = src.getRoot().listAnimations().find(x => x.getName() === 'A_TPose'), tposeLocal = new Map()
if (tpose) for (const c of tpose.listChannels()) if (c.getTargetPath() === 'rotation') tposeLocal.set(name(c.getTargetNode().getName()), sampler(c, 0))
const Srest = fk(S, tposeLocal.size ? tposeLocal : undefined), Trest = fk(T), K = new Map(), align = new Map()
const order = [...T.by.keys()]  // parents first (a node list is written parent-first here; resolved recursively below anyway)
const alignOf = b => { if (align.has(b)) return align.get(b); const c = aim(b); let a
  if (c) { const dS = Srest.get(c).pos.clone().sub(Srest.get(b).pos).normalize(), dT = Trest.get(c).pos.clone().sub(Trest.get(b).pos).normalize(); a = new THREE.Quaternion().setFromUnitVectors(dT, dS) }
  // the head has nothing both skeletons aim it at; both rests hold it level, so it takes the source's turn away from rest
  else if (b === 'head') a = new THREE.Quaternion()  // both rest heads stand upright facing forward: the head follows the source's turn from rest
  else { const p = T.parent.get(b); a = p && bones.includes(p) ? alignOf(p).clone() : new THREE.Quaternion() }
  align.set(b, a); return a }
for (const b of bones) K.set(b, Srest.get(b).rot.clone().invert().multiply(alignOf(b)).multiply(Trest.get(b).rot))
const hipS = Srest.get('pelvis').pos.y, hipT = Trest.get('pelvis').pos.y, hipK = hipT / hipS

const out = new Document(); const buf = out.createBuffer()
const outNodes = new Map(); for (const b of order) outNodes.set(b, out.createNode(b).setRotation(T.by.get(b).getRotation()).setTranslation(T.by.get(b).getTranslation()))
for (const b of order) { const p = T.parent.get(b); if (p && outNodes.has(p)) outNodes.get(p).addChild(outNodes.get(b)) }
const scene = out.createScene('life_skeleton'); scene.addChild(outNodes.get('Root'))
const report = []
for (const anim of src.getRoot().listAnimations()) {
  const as = TAKE[anim.getName()]; if (!as) continue
  const chans = new Map(); for (const c of anim.listChannels()) chans.set(name(c.getTargetNode().getName()) + '|' + c.getTargetPath(), c)
  const end = Math.max(...anim.listSamplers().map(s => { const a = s.getInput().getArray(); return a[a.length - 1] }))
  const n = Math.max(2, Math.round(end * FPS) + 1), times = Float32Array.from({length: n}, (_, i) => (i / (n - 1)) * end)
  const rot = new Map(bones.map(b => [b, new Float32Array(n * 4)])), hip = new Float32Array(n * 3)
  // measured from the source's standing rest, so a seated clip sits down and a walk keeps its bob
  const pelvis0 = v(S.by.get('pelvis').getTranslation())
  for (let i = 0; i < n; i++) {
    const t = times[i], local = new Map()
    for (const b of S.by.keys()) { const c = chans.get(b + '|rotation'); if (c) local.set(b, sampler(c, t)) }
    const pp = chans.get('pelvis|translation') ? sampler(chans.get('pelvis|translation'), t) : null
    const W = fk(S, local, pp), TW = new Map()
    const tw = b => { if (TW.has(b)) return TW.get(b); const p = T.parent.get(b)
      const w = bones.includes(b) ? W.get(b).rot.clone().multiply(K.get(b)) : (p ? tw(p).clone().multiply(q(T.by.get(b).getRotation())) : Trest.get(b).rot.clone())
      TW.set(b, w); return w }
    for (const b of bones) { const p = T.parent.get(b), l = (p ? tw(p).clone().invert() : new THREE.Quaternion()).multiply(tw(b)).normalize(); l.toArray(rot.get(b), i * 4) }
    // the pelvis: the source's height, bob and sway around its standing rest, scaled to LIFE's hips, no travel along the ground
    const d = (pp ?? pelvis0).clone().sub(pelvis0).multiplyScalar(hipK), base = v(T.by.get('pelvis').getTranslation())
    const parentRot = Trest.get(T.parent.get('pelvis')).rot.clone().invert(), dw = new THREE.Vector3(d.x, d.y, 0).applyQuaternion(parentRot)
    base.add(dw).toArray(hip, i * 3)
  }
  const A = out.createAnimation(as), tin = out.createAccessor().setArray(times).setType('SCALAR').setBuffer(buf)
  for (const b of bones) { const s = out.createAnimationSampler().setInput(tin).setOutput(out.createAccessor().setArray(rot.get(b)).setType('VEC4').setBuffer(buf)).setInterpolation('LINEAR')
    A.addSampler(s).addChannel(out.createAnimationChannel().setTargetNode(outNodes.get(b)).setTargetPath('rotation').setSampler(s)) }
  { const s = out.createAnimationSampler().setInput(tin).setOutput(out.createAccessor().setArray(hip).setType('VEC3').setBuffer(buf)).setInterpolation('LINEAR')
    A.addSampler(s).addChannel(out.createAnimationChannel().setTargetNode(outNodes.get('pelvis')).setTargetPath('translation').setSampler(s)) }
  // ground speed from the root-motion export: how far the root travels over one loop, in LIFE's metres
  const rm = srm.getRoot().listAnimations().find(a => a.getName() === anim.getName()), rc = rm?.listChannels().find(c => /^root$/i.test(c.getTargetNode().getName()) && c.getTargetPath() === 'translation')
  let speed = 0; if (rc) { const a = sampler(rc, 0), b = sampler(rc, end); speed = Math.hypot(b.x - a.x, b.z - a.z) / end * hipK }
  report.push({name: as, source: anim.getName(), seconds: +end.toFixed(3), frames: n, loop: /Loop/.test(anim.getName()), speed: +speed.toFixed(3)})
}
fs.mkdirSync(path.dirname(OUT), {recursive: true})
const tmp = '/tmp/ual-raw.glb'; await io.write(tmp, out)
execFileSync(path.join(TOOLS, 'node_modules/.bin/gltf-transform'), ['meshopt', tmp, OUT, '--level', 'medium'], {stdio: 'ignore'})
const meta = {source: 'https://quaternius.itch.io/universal-animation-library', pack: 'Universal Animation Library [Standard] v3.0 (16.6.2026)', licence: 'CC0-1.0',
  file: path.basename(SRC), sha256: crypto.createHash('sha256').update(fs.readFileSync(SRC)).digest('hex'), fps: FPS, bytes: fs.statSync(OUT).size, clips: report}
fs.writeFileSync(OUT.replace(/\.glb$/, '.json'), JSON.stringify(meta, null, 1) + '\n')
console.log(JSON.stringify({bytes: meta.bytes, clips: report.map(r => `${r.name} ${r.seconds}s v=${r.speed}`)}, null, 1))
