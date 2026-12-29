/** Each sole on the ground under it, eyes that meet eyes, and a walk that closes its loop, on the shipped bodies (rule life-feet-and-gaze). */
import * as THREE from 'three'
import {beforeAll, describe, expect, it, vi} from 'vitest'
import {diskFetch, diskLoader} from './helpers/life-bodies'

vi.mock('three/examples/jsm/loaders/GLTFLoader.js', async o => diskLoader(await o()))
import {pose} from '@/lib/life/rush-render/figure'
import {standY} from '@/lib/life/rush-render/human/footing'
import {newLook, lookOn, pickFace, type Face} from '@/lib/life/rush-render/human/gaze'
import {keptFloor, soleGoal, SOLE} from '@/lib/life/rush-render/human/ground'
import {createTroupe, humanOf, type Human, type HumanOptions} from '@/lib/life/rush-render/human/human'
import {CAST, loadChar, type CastId} from '@/lib/life/rush-render/human/kit'

const KERB = 0.17, DT = 1 / 60, kerb = (_x: number, z: number) => (z >= 0 && z < 3 ? KERB : 0)
beforeAll(async () => {
  vi.stubGlobal('fetch', diskFetch); vi.stubGlobal('window', {}); vi.spyOn(console, 'warn').mockImplementation(() => undefined)
  await Promise.all(CAST.map(c => loadChar(c)))
}, 60_000)
async function people(ground: ((x: number, z: number) => number) | undefined, ...who: [CastId, number][]) {
  const troupe = createTroupe({streetLight: true, expressive: true, max: 64, lite: false, year: () => 1995, ...(ground ? {ground} : {})}); troupe.unseen(true)
  const f = who.map(([id, height]) => troupe.make(id, {top: '#fff', pants: '#333', hair: '#222', height, child: height < 1.4, rank: 1, seed: 7} as HumanOptions, () => new THREE.Group())); await troupe.dressing(); return f
}
const at = (f: THREE.Object3D, n: string) => f.getObjectByName(n)!.getWorldPosition(new THREE.Vector3())
/** a sole over the ground it is on: the lower of heel and ball, over the higher of the two grounds */
const overs = (f: THREE.Object3D) => { f.updateMatrixWorld(true); const h = humanOf(f)!, k = h.scale; return (['l', 'r'] as const).map(s => { const b = at(f, 'ball_' + s), a = at(f, 'foot_' + s), A = h.rig!.A.p; return Math.min(b.y - A[`ball_${s}`]!.y * k, a.y - A[`foot_${s}`]!.y * k) - Math.max(kerb(b.x, b.z), kerb(a.x, a.z)) }) }

describe('each sole on its own ground', () => {
  it('stands across a kerb with both feet down', async () => {
    for (const [id, tall] of [['boy', 1.3], ['father', 1.78], ['mother', 1.66], ['grandfather', 1.7]] as const) {
      const [f] = await people(kerb, [id, tall]); f!.position.set(0, KERB, 0.02); f!.rotation.y = Math.PI / 2
      for (let t = 0; t < 2; t += DT) pose(f!, {speed: 0}, t, DT)
      for (const o of overs(f!)) expect(Math.abs(o), `${id} ${o}`).toBeLessThan(0.035)
    }
  })
  it('does not squat with his feet on the slab and his middle past its edge', async () => {
    const hip = async (z: number, y: number) => { const [f] = await people(kerb, ['father', 1.78]); f!.position.set(0, y, z); f!.rotation.y = Math.PI
      for (let t = 0; t < 2; t += DT) pose(f!, {speed: 0}, t, DT); f!.updateMatrixWorld(true); return at(f!, 'pelvis').y - Math.min(at(f!, 'foot_l').y, at(f!, 'foot_r').y) }
    const level = await hip(1.5, KERB); for (const z of [-0.03, 2.97, 3.03]) expect(Math.abs(await hip(z, kerb(0, z)) - level), `${z}`).toBeLessThan(0.07)
  })
  it('walks up it and off it: nothing goes into the stone and the hips do not drop in a frame', async () => {
    for (const [id, tall] of [['boy', 1.3], ['father', 1.78], ['mother', 1.66]] as const) for (const ph of [0, 0.3, 0.6, 0.9]) {
      const [f] = await people(kerb, [id, tall]), h = humanOf(f!)!; f!.position.set(0, 0, -2.5); let last = NaN, t = 0, deep = 0, drop = 0; h.s.ph = ph
      for (; f!.position.z < 4.2; t += DT) { f!.position.z += 1.4 * DT; f!.position.y = standY(f!.position.y, kerb(0, f!.position.z), DT); pose(f!, {speed: 1.4}, t, DT)
        const o = Math.min(...overs(f!)), hip = at(f!, 'pelvis').y; if (f!.position.z > -1.2) { deep = Math.min(deep, o); drop = Math.max(drop, Math.abs(hip - last)) } last = hip }
      expect(deep, `${id} ${ph}`).toBeGreaterThan(-0.06); expect(drop, `${id} ${ph}`).toBeLessThan(0.045)
    }
  })
  it('writes nothing on level ground, and leaves an act its own floor', async () => {
    const [a] = await people(() => 0, ['father', 1.78]), [b] = await people(undefined, ['father', 1.78]); humanOf(b!)!.s.ph = humanOf(a!)!.s.ph = 0.2
    for (let t = 0; t < 1.5; t += DT) for (const f of [a!, b!]) { f.position.z += 1.3 * DT; pose(f, {speed: 1.3}, t, DT); f.updateMatrixWorld(true) }
    for (const n of ['pelvis', 'foot_l', 'foot_r']) expect(at(a!, n).distanceTo(at(b!, n)), n).toBeLessThan(1e-5)
    const [c] = await people(() => 0.17, ['father', 1.78]); for (let t = 0; t < 1; t += DT) pose(c!, {speed: 0, palm: true}, t, DT)
    expect(humanOf(c!)!.ground!.w).toBe(0)
  })
  it('keeps to his own level at an edge, and reads the ground once a second', () => {
    expect(soleGoal(1, 0.83, 1, null, SOLE.stand)).toBe(1); expect(soleGoal(1, 0.83, 0.83, null, SOLE.stand)).toBeCloseTo(0.83); expect(soleGoal(1, 0, 0, null, SOLE.stand)).toBe(1); expect(soleGoal(0, 0, 0, 0.17, SOLE.walk)).toBe(0.17)
    let n = 0, t = 0; const f = keptFloor(() => (n++, 0.1), () => t); f(1, 1); f(1.005, 1); expect(n).toBe(1); t = 1500; f(1, 1); expect(n).toBe(2)
  })
})

it('every stride closes on itself: no foot jumps when the walk comes round', async () => {
  for (const id of CAST) { const a = await loadChar(id)
    for (const name of ['walk', 'run', 'carry']) { const c = a.clip(name, 'full'); if (!c) continue
      const s = a.scene.clone(true), mx = new THREE.AnimationMixer(s), act = mx.clipAction(c); act.play()
      const feet = (u: number) => { act.time = u * c.duration; act.timeScale = 0; mx.update(0); s.updateMatrixWorld(true); return ['foot_l', 'foot_r'].map(n => at(s, n)) }
      const p = feet(0), q = feet(0.99999); p.forEach((v, i) => expect(v.distanceTo(q[i]!), `${id} ${name}`).toBeLessThan(0.02)) } }
})

describe('eyes that meet eyes', () => {
  const mid = (h: Human) => h.b.eye_l!.getWorldPosition(new THREE.Vector3()).lerp(h.b.eye_r!.getWorldPosition(new THREE.Vector3()), 0.5)
  it('looks down to a child and up to a father, both eyes on the face', async () => {
    for (const [A, ha, B, hb, d, yaw] of [['father', 1.78, 'boy', 1.25, 1.2, 0], ['boy', 1.25, 'father', 1.78, 1.2, 0], ['mother', 1.66, 'boy', 1.25, 0.9, 0.6], ['father', 1.78, 'mother', 1.66, 3.5, 0.9]] as const) {
      const [a, b] = await people(undefined, [A, ha], [B, hb]), x = humanOf(a!)!, y = humanOf(b!)!; b!.position.set(Math.sin(yaw) * d, 0, Math.cos(yaw) * d); b!.rotation.y = yaw + Math.PI; const off: number[] = []
      let looked = 0, n = 0
      for (let t = 0; t < 12; t += DT) { pose(a!, {speed: 0, gaze: true, lookY: yaw}, t, DT); pose(b!, {speed: 0, gaze: true, talk: true, speak: 0.5}, t, DT); a!.updateMatrixWorld(true); b!.updateMatrixWorld(true); if (t < 1) continue
        n++; if (!x.look!.on) continue; looked++
        for (const e of ['eye_l', 'eye_r'] as const) { const o = x.b[e]!, w = new THREE.Vector3(0, 0, 1).applyQuaternion(x.qi[e]!).applyQuaternion(o.getWorldQuaternion(new THREE.Quaternion())); off.push(w.angleTo(mid(y).sub(o.getWorldPosition(new THREE.Vector3()))) * 57.3) } }
      off.sort((p, q) => p - q); expect(off[off.length >> 1]!, `${A} to ${B}`).toBeLessThan(4); expect(looked / n).toBeGreaterThan(0.6); expect(looked / n).toBeLessThan(0.99)
    }
  })
  it('lifts his head from what he reads', async () => {
    const [a, b] = await people(undefined, ['father', 1.78], ['teen', 1.72]), x = humanOf(a!)!; b!.position.set(0, 0, 1.3); b!.rotation.y = Math.PI
    let up = 0, n = 0; for (let t = 0; t < 8; t += DT) { pose(a!, {speed: 0, gaze: true, idle: 'paper'}, t, DT); pose(b!, {speed: 0}, t, DT); a!.updateMatrixWorld(true); b!.updateMatrixWorld(true); if (t < 1.5 || !x.look!.on) continue
      const w = new THREE.Vector3(0, 0, 1).applyQuaternion(x.qi.head!).applyQuaternion(x.b.head!.getWorldQuaternion(new THREE.Quaternion())), to = mid(humanOf(b!)!).sub(mid(x)); n++; if (Math.abs(Math.asin(w.y) - Math.asin(to.y / to.length())) < 0.17) up++ }
    expect(n).toBeGreaterThan(100); expect(up / n).toBeGreaterThan(0.7)
  })
  const face = (x: number, z: number, says = false): Face => { const root = new THREE.Object3D(); root.position.set(x, 0, z); root.updateMatrixWorld(true); return {root, says, shown: true, eyes: o => o.set(x, 1.6, z)} }
  it('goes where the scene points him when nobody is there, or when it means the roof over their heads', async () => {
    const [a, b] = await people(undefined, ['boy', 1.36], ['father', 1.4]), x = humanOf(a!)!; b!.position.set(0, 0, 4)
    for (const [d, down, meets] of [[4, 0, true], [4, -0.4, false], [40, 0, false], [40, -0.25, false]] as const) { b!.position.z = d; b!.rotation.y = Math.PI; let on = 0, n = 0, out = 0, up = 0
      for (let t = 0; t < 14; t += DT) { pose(a!, {speed: 0, gaze: true, lookDown: down}, t, DT); pose(b!, {speed: 0}, t, DT); a!.updateMatrixWorld(true); b!.updateMatrixWorld(true); if (t < 2) continue; n++; if (x.look!.on && x.look!.who) on++; out = Math.max(out, Math.abs(x.s.hy)); up = Math.max(up, Math.abs(x.s.hx - down)) }
      if (meets) expect(on / n, `${d} ${down}`).toBeGreaterThan(0.5); else { expect(up, `${d} ${down} up`).toBeLessThan(0.03); expect(out, `${d} ${down} aside`).toBeLessThan(0.03) } }
  })
  it('keeps his feet and his eyes while a thing passes from hand to hand in a talk', async () => {
    const [f] = await people(kerb, ['father', 1.78]); f!.position.set(0, KERB, 0.02); f!.rotation.y = Math.PI / 2; const reach = {x: 0.45, y: 1.1 + KERB, z: 0.02}
    for (let t = 0; t < 2; t += DT) pose(f!, {speed: 0, palm: true, pass: true, reach}, t, DT)
    for (const o of overs(f!)) expect(Math.abs(o), `${o}`).toBeLessThan(0.035)
  })
  it('a stranger is looked at and let go; a last picture never looks away; whoever speaks is noticed first', () => {
    const me = new THREE.Object3D(), other = face(0, 3), L = newLook(3); let on = 0
    for (let t = 0; t < 60; t += DT) if (lookOn(L, [other], me, t, {yaw: 0, how: 'passes', fixed: false, free: false})) on++
    expect(on / 3600).toBeGreaterThan(0.12); expect(on / 3600).toBeLessThan(0.55)
    const F = newLook(3); let kept = true; for (let t = 0; t < 20; t += DT) kept = lookOn(F, [other], me, t, {yaw: 0, how: 'hears', fixed: true, free: false}) && kept; expect(kept).toBe(true)
    const talker = face(2, 4, true); expect(pickFace([other, talker], me, null, 0.5)).toBe(talker); expect(pickFace([face(0, -2)], me, null, 0.5)).toBeNull(); expect(pickFace([other, talker], me, 0, 0)).toBe(other)
  })
})
