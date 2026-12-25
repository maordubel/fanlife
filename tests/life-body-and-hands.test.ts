/**
 * Rule life-body-and-hands: the game's own people, posed by the game's own troupe on the bodies and clips it ships, measured
 * frame after frame. Nobody's hands are tangled, inside him or bent the wrong way; no arm jumps; feet stand on the ground.
 */
import * as THREE from 'three'
import {beforeAll, describe, expect, it, vi} from 'vitest'
import {readdirSync} from 'node:fs'
import {diskFetch, diskLoader, publicFile} from './helpers/life-bodies'

vi.mock('three/examples/jsm/loaders/GLTFLoader.js', async o => diskLoader(await o()))
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js'
import {pose, type Pose} from '@/lib/life/rush-render/figure'
import {anatomyOf, outOfTrunk, SIDES, signOf, type Side} from '@/lib/life/rush-render/human/anatomy'
import {palmOf} from '@/lib/life/rush-render/human/arms'
import {createTroupe, humanOf, type HumanOptions, type Troupe} from '@/lib/life/rush-render/human/human'
import {CAST, loadChar, loadLod} from '@/lib/life/rush-render/human/kit'
import {readRig, toBind, type Rig} from '@/lib/life/rush-render/human/rig'
import {mouthOf} from '@/lib/life/rush-render/human/mouth'
import {mendSeams} from '@/lib/life/rush-render/human/seams'
import {wholeLegs} from '@/lib/life/rush-render/human/shins'
import {rigFor, settle} from '@/lib/life/rush-render/human/settle'

const IDLES = ['weight', 'hip', 'loose', 'talk', 'crossed', 'pockets', 'behind', 'phone', 'paper', 'count', 'bounce', 'drum', 'camera', 'watch', 'point']
const GESTURES = ['open', 'point', 'shoulder', 'ruffle', 'wave', 'lift', 'thumb', 'cheer', 'nod', 'laugh', 'shrug', 'give', 'scarfOn', 'hug', 'hold', 'held', 'carryKid', 'play']
const POSES = [...IDLES.map(n => [n, {idle: n}]), ...GESTURES.map(n => ['g:' + n, {gesture: n, speak: 0}]), ['sit', {sit: true}], ['talk', {talk: true, speak: 1}], ['walk', {speed: 1.4}], ['again', {idle: 'crossed'}]] as [string, Pose][]
/** a hand he means to touch himself with is on his clothes (or in a pocket), not in the air beside them */
const INSIDE: Record<string, number> = {pockets: 0.1, hip: 0.045, loose: 0.03, behind: 0.03}
const HAND = {l: 'hand_l', r: 'hand_r'} as const, FORE = {l: 'lowerarm_l', r: 'lowerarm_r'} as const, FOOT = {l: 'foot_l', r: 'foot_r'} as const
const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), q = new THREE.Quaternion()
const wrist = (r: Rig, s: Side) => q.copy(r.j[FORE[s]].q).invert().multiply(r.j[HAND[s]].q).angleTo(r.A.rest['hand_' + s]!)
const inside = (r: Rig, s: Side) => { palmOf(r, s, c); toBind(r, c); return outOfTrunk(r.A, c, 0) / r.A.k }
type Seen = {hands: number; inside: number; wrist: number; jump: number; who: string; feet: number; slide: number; high: number}

let figs: THREE.Group[] = [], troupe: Troupe
const seen = new Map<string, Seen>()
beforeAll(async () => {
  vi.stubGlobal('fetch', diskFetch); vi.stubGlobal('window', {})
  vi.spyOn(console, 'warn').mockImplementation(() => undefined)
  await Promise.all(CAST.map(c => loadChar(c)))
  troupe = createTroupe({streetLight: true, expressive: true, max: 64, lite: false, year: () => 1995}); troupe.unseen(true)
  figs = CAST.map((c, i) => troupe.make(c, {top: '#b3262c', pants: '#3d5878', hair: '#2a1d16', height: 1.7, rank: 1, seed: i * 37 + 5} as HumanOptions, () => new THREE.Group()))
  await troupe.dressing()
  const dt = 1 / 30, last = figs.map(() => ({l: new THREE.Vector3(), r: new THREE.Vector3(), fl: new THREE.Vector3(), fr: new THREE.Vector3(), on: false})); let t = 0
  for (const [name, P] of POSES) {
    const m: Seen = {hands: 9, inside: 0, wrist: 0, jump: 0, who: '', feet: 9, slide: 0, high: 0}, from = t; seen.set(name, m)
    for (; t < from + 2.4; t += dt) figs.forEach((f, i) => {
      pose(f, P, t, dt)
      const r = humanOf(f)!.rig!, L = last[i]!, k = r.A.k; readRig(r)
      const settled = t > from + 0.9
      for (const s of SIDES) {
        const w = r.j[HAND[s]].p, F = r.j[FOOT[s]].p, d = L.on ? w.distanceTo(L[s]) / k : 0; if (d > m.jump) { m.jump = d; m.who = `${CAST[i]} ${s} ${(t - from).toFixed(2)}` } L[s].copy(w)
        if (settled) { m.inside = Math.max(m.inside, inside(r, s)); m.wrist = Math.max(m.wrist, wrist(r, s)); m.slide = Math.max(m.slide, F.distanceTo(L[`f${s}`]) / k); m.high = Math.max(m.high, Math.abs(F.y - r.A.p['foot_' + s]!.y) / k) }
        L[`f${s}`].copy(F)
      }
      L.on = true
      if (settled) { m.hands = Math.min(m.hands, palmOf(r, 'l', a).distanceTo(palmOf(r, 'r', b)) / k); m.feet = Math.min(m.feet, r.j.foot_l.p.distanceTo(r.j.foot_r.p) / k) }
    })
  }
}, 120_000)

describe('every body in every pose of the game', () => {
  it('no hand is inside the other', () => { for (const [n, m] of seen) expect(m.hands, n).toBeGreaterThan(0.03) })
  it('no hand is inside the body', () => { for (const [n, m] of seen) expect(m.inside, n).toBeLessThan(INSIDE[n] ?? 0.012) })
  it('no wrist is bent or wrung past a wrist', () => { for (const [n, m] of seen) expect(m.wrist, n).toBeLessThan(1.85) })
  it('no arm jumps, in a pose or between two', () => { for (const [n, m] of seen) expect(m.jump, `${n}: ${m.who}`).toBeLessThan(0.24) })
  it('who sits has his soles on the floor', () => expect(seen.get('sit')!.high).toBeLessThan(0.012))
  it('who stands has his feet apart, on the ground, and still', () => {
    for (const [n, m] of seen) { if (n === 'sit' || n === 'walk' || n === 'again') continue
      expect(m.feet, n).toBeGreaterThan(0.17); expect(m.slide, n).toBeLessThan(0.002); expect(m.high, n).toBeLessThan(0.006) }
  })
})

describe('who walks and who runs', () => {
  it('leaves his foot where it landed: at every pace the ground goes by as fast as he does', async () => {
    const dt = 1 / 60, w = new THREE.Vector3()
    for (const id of CAST) { const child = id === 'boy' || id === 'girl'
      const f = troupe.make(id, {top: '#fff', pants: '#333', hair: '#222', height: child ? 1.3 : 1.72, child, rank: 1, seed: 7} as HumanOptions, () => new THREE.Group()); await troupe.dressing()
      for (const v of [0.9, 1.4, 2.2, 4.5]) {
        const pts: {b: string; y: number; v: number}[] = [], last: Record<string, number> = {}, low: Record<string, number> = {}
        for (let t = 0; t < 3.2; t += dt) { f.position.z += v * dt; pose(f, {speed: v}, t, dt); f.updateMatrixWorld(true); if (t < 1.4) continue
          for (const b of ['ball_l', 'ball_r']) { f.getObjectByName(b)!.getWorldPosition(w); if (last[b] !== undefined) pts.push({b, y: w.y, v: Math.abs(w.z - last[b]!) / dt}); last[b] = w.z; low[b] = Math.min(low[b] ?? 9, w.y) } }
        const down = pts.filter(p => p.y < low[p.b]! + 0.012).map(p => p.v / v).sort((x, y) => x - y)
        expect(down[down.length >> 1], `${id} at ${v} m/s`).toBeLessThan(0.12)
        expect(Math.max(low.ball_l!, low.ball_r!), `${id} at ${v} m/s: on the ground`).toBeLessThan(0.06)
      } }
  })
})

describe('the clips', () => {
  it('come round without a twitch: the first frame belongs to the movement', async () => {
    const g = await new GLTFLoader().loadAsync('/life/assets/clips/clips.glb'); let mended = 0
    const at = (t: THREE.KeyframeTrack, i: number) => new THREE.Quaternion().fromArray(t.values as unknown as number[], i * 4)
    for (const clip of g.animations) mended += mendSeams(clip)
    expect(mended).toBeGreaterThan(100) // the shipped file still has them
    for (const name of ['idle', 'idle_2', 'idle_3', 'walk', 'talk_1', 'talk_2', 'talk_3', 'wave', 'cheer', 'carry', 'walk_child']) {
      const clip = g.animations.find(x => x.name === name)!
      for (const t of clip.tracks) if (/^(upperarm|lowerarm|hand)_[lr]\.quaternion$/.test(t.name)) expect(Math.max(at(t, 0).angleTo(at(t, 1)), at(t, 0).angleTo(at(t, t.times.length - 1))), `${name} ${t.name}`).toBeLessThan(0.45)
    }
    // a clip that was right is left as it is
    const ual = await new GLTFLoader().loadAsync('/life/assets/clips/ual.glb')
    for (const clip of ual.animations.filter(x => /jog|sprint/.test(x.name))) expect(mendSeams(clip), clip.name).toBe(0)
  })
})

describe('the people in the background', () => {
  it('a baked supporter has the same hands and feet, near and far', async () => {
    for (const id of ['father', 'mother', 'teen', 'father_heavy', 'grandfather', 'mother_heavy'] as const) for (const asset of [await loadChar(id), await loadLod(id)])
      for (const [clip, times] of [['idle_2', [0.3]], ['idle_3', [0.15, 0.4]], ['cheer', [0.05, 0.2, 0.25, 0.6]], ['talk_1', [0.45]], ['walk', [0, 0.25, 0.5, 0.75]]] as const) for (const at of times) {
        const model = SkeletonUtils.clone(asset.scene), k = asset.clip(clip, 'full')!, mixer = new THREE.AnimationMixer(model), act = mixer.clipAction(k); act.play(); act.time = k.duration * at; mixer.update(0)
        expect(settle(model, asset.scene, clip)).toBe(true)
        const r = rigFor(model, asset.scene)!, label = `${asset.id} ${clip} ${at}`; readRig(r)
        expect(palmOf(r, 'l', a).distanceTo(palmOf(r, 'r', b)) / r.A.k, label).toBeGreaterThan(0.03)
        for (const s of SIDES) { expect(inside(r, s), label).toBeLessThan(clip === 'idle_2' || clip === 'idle_3' ? 0.045 : 0.012); expect(wrist(r, s), label).toBeLessThan(1.6)
          if (clip === 'cheer') { const w = r.j[HAND[s]].p, H = r.j.head.p; if (w.y > H.y) expect((w.x - H.x) * signOf(s) / r.A.k, label).toBeGreaterThan(0.13) } } // no fist in a face
      }
  })
  it('the bakers and the terraces call it', async () => {
    const {readFileSync} = await import('node:fs'), src = (f: string) => readFileSync('lib/life/rush-render/' + f, 'utf8')
    for (const f of ['look/crowd.ts', 'look/standPeople.ts']) expect(src(f), f).toMatch(/mixer\.update\(0\); settle\(model, a\.scene, clip\)/)
    for (const f of ['look/crowd.ts', 'look/standPeople.ts', 'look/terracePeople.ts', 'cine/crowd.ts']) expect(src(f), f).toContain('clothFloor(sh)')
  })
})

describe('the clothes', () => {
  it('no dressed body has a piece of leg missing between its sock and its hem', async () => {
    for (const f of readdirSync(publicFile('/life/assets/cast')).filter(f => /^look-.*\.glb$/.test(f) && !/-m\.glb$/.test(f))) {
      const {scene} = await new GLTFLoader().loadAsync('/life/assets/cast/' + f); wholeLegs(scene); scene.updateMatrixWorld(true)
      const A = anatomyOf(scene); if (!A) continue
      const on = new Uint8Array(40), w = new THREE.Vector3(), step = A.hipY * 0.85 / 40
      scene.traverse(o => { const m = o as THREE.SkinnedMesh; if (!m.isSkinnedMesh || !m.geometry.index || /^(Acc_|Hair|Look_)/.test(m.name)) return; m.skeleton.update()
        const P = m.geometry.getAttribute('position'), Y = Float32Array.from({length: P.count}, (_, i) => { m.applyBoneTransform(i, w.fromBufferAttribute(P, i)); return w.applyMatrix4(m.matrixWorld).y }), I = m.geometry.index!
        for (let t = 0; t < I.count; t += 3) { const y = [0, 1, 2].map(c => Y[I.getX(t + c)]!); for (let i = Math.max(0, Math.floor(Math.min(...y) / step)); i <= Math.max(...y) / step && i < 40; i++) on[i] = 1 } })
      expect([...on].indexOf(0), f).toBe(-1)
    }
  }, 60_000)
  it('a skirt goes over the knee in front, at a walk and at a run', async () => {
    const dt = 1 / 30, w = new THREE.Vector3(), T = new THREE.Vector3()
    for (const id of ['girl', 'grandmother'] as const) { const f = troupe.make(id, {top: '#fff', pants: '#333', hair: '#222', height: 1.6, rank: 1, seed: 7} as HumanOptions, () => new THREE.Group()); await troupe.dressing()
      const skirts: THREE.SkinnedMesh[] = []; f.traverse(o => { const m = o as THREE.SkinnedMesh; if (m.isSkinnedMesh && m.name !== 'light-body' && m.morphTargetDictionary?.step_l !== undefined) skirts.push(m) }); expect(skirts.length, id).toBeGreaterThan(0)
      for (const v of [1.4, 4]) for (let n = 0; n < 45; n++) { pose(f, {speed: v}, n * dt, dt); if (n < 25 || n % 3) continue
        f.updateMatrixWorld(true); const A = humanOf(f)!.rig!.A
        const at = skirts.flatMap(m => { m.skeleton.update(); const p = m.geometry.getAttribute('position'); return Array.from({length: p.count}, (_, i) => { m.getVertexPosition(i, w); return w.applyMatrix4(m.matrixWorld).clone() }) })
        for (const s of SIDES) { f.getObjectByName('thigh_' + s)!.getWorldPosition(T); T.lerp(f.getObjectByName('calf_' + s)!.getWorldPosition(w), 0.5)
          const near = at.filter(p => Math.abs(p.x - T.x) < 0.05 * A.k && Math.abs(p.y - T.y) < 0.06 * A.k).map(p => p.z - T.z)
          if (near.length) expect(Math.max(...near) / A.k, `${id} ${s} at ${v} m/s, frame ${n}`).toBeGreaterThan(0.04) } } }
  })
  it('hang on the bones with whole weights, and a skirt has a lap', async () => {
    for (const c of CAST) {
      const asset = await loadChar(c); let lap = false
      asset.scene.traverse(o => { const m = o as THREE.SkinnedMesh; if (!m.isSkinnedMesh) return
        if (m.morphTargetDictionary?.lap !== undefined) lap = true
        const W = m.geometry.getAttribute('skinWeight'); let off = 0; for (let i = 0; i < W.count; i++) off = Math.max(off, Math.abs(W.getX(i) + W.getY(i) + W.getZ(i) + W.getW(i) - 1))
        expect(off, `${c} ${m.name}`).toBeLessThan(0.02) })
      if (c === 'girl' || c === 'grandmother') expect(lap, c).toBe(true)
      if (c === 'father' || c === 'teen') expect(lap, c).toBe(false)
      expect(anatomyOf(asset.scene), c).not.toBeNull()
    }
  })
})

describe('an open mouth', () => {
  it('is a dark hollow that faces whoever looks at him, on every body', async () => {
    for (const id of CAST) {
      const a0 = await loadChar(id), A = anatomyOf(a0.scene)!, m = mouthOf(a0.scene, A); if (!m) continue
      const g = m.mesh.geometry, p = g.getAttribute('position'), n = g.getAttribute('color'), I = g.index!, back = A.q.head!, e1 = new THREE.Vector3(), e2 = new THREE.Vector3(); let toward = 0, dark = 0
      for (let f = 0; f < I.count; f += 3) { if (n.getX(I.getX(f)) > 0.1) continue
        a.fromBufferAttribute(p, I.getX(f)).applyQuaternion(back); b.fromBufferAttribute(p, I.getX(f + 1)).applyQuaternion(back); c.fromBufferAttribute(p, I.getX(f + 2)).applyQuaternion(back)
        const w = e1.subVectors(b, a).cross(e2.subVectors(c, a)); if (w.lengthSq() < 1e-16) continue; dark++; if (w.z > -1e-9) toward++ }
      expect(dark, id).toBeGreaterThan(20); expect(toward / dark, id).toBeGreaterThan(0.95)
    }
  })
})
