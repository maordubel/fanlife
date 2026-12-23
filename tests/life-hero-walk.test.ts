import {describe, expect, it} from 'vitest'
import {readFileSync} from 'node:fs'
import * as THREE from 'three'
import {BRISK_REACH, CLIP_PHASE, FREE_EASE, forgetCarriage, GAIT_BONES, gaitBand, heroCarriage, heroGait, newBand, newGait, newSwing, REDUCED, standInStrut, SWAGGER, swingArms, type CarriageIn, type Carrier} from '@/lib/life/rush-render/human/heroGait'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import {HERO_STRIDE, heroMotion, motionFor} from '@/lib/life/rush-render/human/motion'
import {heroBody} from '@/lib/life/rush-render/human/age'
import {OWN_PACE, STRUT, strollShare, strutStart, strutStep} from '@/lib/life/hood/strut'
import {hoodLevel} from '@/lib/life/hood/level'
import {STEP, startSim, stepSim, walkPace} from '@/lib/life/rush/sim'

const src = (f: string) => readFileSync(f, 'utf8')
const ual = JSON.parse(src('public/life/assets/clips/ual.json')) as {clips: {name: string; seconds: number; speed: number}[]}
const manifest = JSON.parse(src('public/life/assets/manifest.json')) as {assets: {id: string; hipHeight?: number; height?: number}[]}
const clip = (n: string) => ual.clips.find(c => c.name === n)!
const asset = (id: string) => manifest.assets.find(a => a.id === id)!
const CLIP_HIP = asset('clips').hipHeight!

/** the body the troupe makes for the player at an age, and its walk and jog strides (human.ts / kit.ts, from the files) */
function body(age: number) {
  const b = heroBody(age), a = asset(b.cast), k = a.hipHeight! / CLIP_HIP
  const sc = Math.min(b.child ? 1.12 : 1.1, Math.max(b.child ? 0.62 : 0.9, b.height / a.height!))
  const w = clip('ual_walk'), r = clip('ual_jog')
  return {b, sc, wLen: w.speed * w.seconds * k * HERO_STRIDE, wDur: w.seconds, rLen: r.speed * r.seconds * k * HERO_STRIDE, rDur: r.seconds}
}

describe('LIFE · the player\'s walk (owner, 21.12.2026: more human, slower, sure of himself, a little swagger)', () => {
  const l = hoodLevel({id: 'x', skin: {strings: {}}, cast: {}, born: 1978} as never, 7)
  const WALK = walkPace(l)

  it('the carriage is small and believable: no number past a glance, upright, chest out, chin a touch up', () => {
    for (const [k, v] of Object.entries(SWAGGER)) if (!/Every$|headLevel/.test(k)) expect(Math.abs(v), k).toBeLessThanOrEqual(k === 'glance' || k === 'armSwing' ? 0.35 : 0.12)
    const m = heroMotion('father'), base = motionFor({body: 'father'})
    expect(m.walk).toBe('ual_walk')
    expect(m.lean).toBeLessThanOrEqual(base.lean) // no hurry in him: he does not lean into his walk
    expect(m.chest).toBeGreaterThan(base.chest); expect(m.chin).toBeGreaterThan(base.chin); expect(m.swagger).toBeGreaterThan(base.swagger)
    expect(HERO_STRIDE).toBeGreaterThan(1); expect(HERO_STRIDE).toBeLessThanOrEqual(1.05)
  })

  it('only the playable hero struts: the films\' rank-0 Dad, the named and the crowd do not', () => {
    const bones = () => Object.fromEntries(['spine_01', 'spine_02', 'spine_03', 'neck_01', 'head', 'clavicle_l', 'clavicle_r', 'upperarm_l', 'upperarm_r'].map(n => [n, new THREE.Object3D()]))
    const inp: CarriageIn = {ph: 0.1, walk: 1, still: 0, t: 3, seed: 0.2, dt: 1 / 30, live: true, busy: false, on: true}
    const turned = (o: Carrier['o']) => { const h: Carrier = {o, b: bones()}; let n = 0; for (let i = 0; i < 30; i++) heroCarriage(h, inp, (_b, x, y, z) => { if (x || y || z) n++ }); return n }
    // the films (cine.ts) make the hero AND Dad rank 0: rank is not the gate, the stage's `hero` flag is
    expect(turned({rank: 0} as Carrier['o'])).toBe(0)
    expect(turned({rank: 1} as Carrier['o'])).toBe(0)
    expect(turned({rank: 2} as Carrier['o'])).toBe(0)
    expect(turned({hero: false})).toBe(0)
    expect(turned({hero: true})).toBeGreaterThan(30)
    // and not when he is off his feet (seated, kneeling, riding, carrying, cheering)
    const h: Carrier = {o: {hero: true}, b: bones()}; let n = 0
    heroCarriage(h, {...inp, on: false}, () => { n++ }); expect(n).toBe(0)
    // the films' people and the street never carry the flag; the stage's player and his stand-in do
    expect(src('lib/life/rush-render/cine/cine.ts')).not.toMatch(/hero: true/)
    expect(src('lib/life/rush-render/stage.ts').match(/hero: true/g)?.length).toBe(2)
  })

  it('the hips roll and turn WITH the casual walk\'s own pelvis (read from the clip), and the settle is on its heel strikes', async () => {
    const buf = readFileSync('public/life/assets/clips/ual.glb'), loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder)
    const g = await new Promise<{scene: THREE.Group; animations: THREE.AnimationClip[]}>((ok, no) => loader.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), '', ok as never, no))
    const clipW = g.animations.find(a => a.name === 'ual_walk')!, mixer = new THREE.AnimationMixer(g.scene), act = mixer.clipAction(clipW); act.play()
    const pelvis = g.scene.getObjectByName('pelvis')!, footL = g.scene.getObjectByName('foot_l')!, N = 60, qs: THREE.Quaternion[] = [], fy: number[] = []
    for (let i = 0; i < N; i++) { act.time = clipW.duration * i / N; mixer.update(0); g.scene.updateMatrixWorld(true); qs.push(pelvis.getWorldQuaternion(new THREE.Quaternion())); fy.push(footL.getWorldPosition(new THREE.Vector3()).y) }
    const mean = new THREE.Quaternion(0, 0, 0, 0); for (const q of qs) { mean.x += q.x; mean.y += q.y; mean.z += q.z; mean.w += q.w } mean.normalize()
    const clipRoll: number[] = [], clipYaw: number[] = [], ours: [number[], number[]] = [[], []], buf3 = newGait(), s1 = GAIT_BONES.indexOf('spine_01') * 3
    qs.forEach((q, i) => { const d = q.clone().multiply(mean.clone().invert()); clipRoll.push(d.z * Math.sign(d.w)); clipYaw.push(d.y * Math.sign(d.w)); heroGait(buf3, i / N, 1, 0, 0, 0, 0, false); ours[0].push(buf3[s1 + 2]!); ours[1].push(buf3[s1 + 1]!) })
    const corr = (a: number[], b: number[]) => { const ma = a.reduce((x, y) => x + y) / a.length, mb = b.reduce((x, y) => x + y) / b.length; let n = 0, da = 0, db = 0; a.forEach((v, i) => { n += (v - ma) * (b[i]! - mb); da += (v - ma) ** 2; db += (b[i]! - mb) ** 2 }); return n / Math.sqrt(da * db) }
    expect(corr(clipRoll, ours[0]), 'roll with the clip').toBeGreaterThan(0.95)
    expect(corr(clipYaw, ours[1]), 'turn with the clip').toBeGreaterThan(0.95)
    expect(CLIP_PHASE.roll).toBeCloseTo(-Math.PI / 2, 2)
    // the left foot comes down just before the stride's start: the settle's dip (φ = 0 and ½) is on the heel strikes
    const lowest = fy.indexOf(Math.min(...fy)) / N; expect(lowest).toBeGreaterThan(0.05); expect(lowest).toBeLessThan(0.4) // flat on the ground through the left stance
  })

  it('his walk is brisk and still a walk (owner, 23.12.2026: "ההליכה איטית מידי"), the planted foot sliding by under 6 % at every age', () => {
    for (const age of [6, 7, 9, 12, 13, 15, 18, 19, 30]) {
      const B = body(age), sp = strollShare(B.b, WALK) * WALK
      const band = gaitBand(newBand(), sp, B.wLen, B.wDur, B.rLen, B.rDur, B.sc)
      expect(band.run, `age ${age}: still a walk`).toBeLessThanOrEqual(BRISK_REACH + 1e-6)
      expect(band.skate, `age ${age}: stride ÷ ground`).toBeLessThan(0.06)
      expect(sp, `age ${age}: a brisk human walk`).toBeGreaterThanOrEqual(1.69); expect(sp).toBeLessThan(2.3)
      expect(sp / band.cycle * 120, `age ${age}: steps a minute`).toBeLessThan(200)
      // and the governor's own pace for the body matches what the files say
      expect(OWN_PACE[B.b.cast] * B.b.height).toBeCloseTo(B.wLen * B.sc / B.wDur, 1)
    }
    // the old pace (the whole street at 5.6 m/s) was a jog for every body
    const man = body(30), old = gaitBand(newBand(), WALK, man.wLen, man.wDur, man.rLen, man.rDur, man.sc)
    expect(old.run).toBeGreaterThan(0.95)
  })

  it('held all the way he stays at his walk (owner, 22.12.2026: "להישאר בהליכה רגילה"); a step off is a walk at once; sprint is untouched', () => {
    const go = (metres: number, strut: boolean, age = 30) => {
      let s = startSim(l); const z0 = s.z, g = strutStart(), share = strollShare(heroBody(age), WALK); let t = 0
      while (Math.abs(s.z - z0) < metres && t < 600) { const inp = {x: 0, z: -1, sprint: false, act: false}; s = stepSim(l, s, strut ? strutStep(g, inp, STEP, share) : inp); t += STEP }
      return {t, s}
    }
    // the walk is not shortened to save time: a crossing takes what a human walk takes (rule life-walk-stays-a-walk), the
    // street's old jog pace over his body's own brisk walk (about 2.7 for a man, 3.3 for a boy of seven); only sprint is quicker
    for (const age of [7, 15, 30]) for (const m of [40, 150]) {
      const before = go(m, false, age).t, after = go(m, true, age).t, share = strollShare(heroBody(age), WALK)
      expect(after / before, `age ${age}, ${m} m: a walk all the way`).toBeGreaterThan(0.9 / share)
      expect(after / before).toBeLessThan(1.15 / share)
    }
    // a step off is a walk at once (the sim's grip is unchanged), and letting go is standing still
    let s = startSim(l); const g = strutStart(), share = strollShare(heroBody(30), WALK)
    for (let i = 0; i < 0.2 / STEP; i++) s = stepSim(l, s, strutStep(g, {x: 0, z: -1, sprint: false, act: false}, STEP, share))
    expect(s.speed).toBeGreaterThan(share * WALK * 0.85); expect(s.speed).toBeLessThan(2.3)
    // a half push is a walk however long it is held
    const half = strutStep(strutStart(), {x: 0, z: -0.6, sprint: false}, 30, share); expect(Math.abs(half.z)).toBeCloseTo(share, 5)
    // sprint passes whole
    const sp = strutStep(strutStart(), {x: 0, z: -1, sprint: true}, STEP, share); expect(sp.z).toBe(-1)
  })

  it('the stick held all the way for 3 s is still walking speed at every age, and so is a minute of it (no hold-to-jog)', () => {
    for (const age of [7, 15, 30]) {
      const share = strollShare(heroBody(age), WALK), pace = share * WALK, g = strutStart()
      let s = startSim(l), top = 0
      for (let i = 0; i < 3 / STEP; i++) { s = stepSim(l, s, strutStep(g, {x: 0, z: -1, sprint: false, act: false}, STEP, share)); if (i * STEP > 0.3) top = Math.max(top, s.speed) }
      expect(top, `age ${age}: held 3 s`).toBeLessThan(pace * 1.05); expect(s.speed).toBeGreaterThan(pace * 0.95)
      // the walk's own band: never the jog clip
      const B = body(age), band = gaitBand(newBand(), s.speed, B.wLen, B.wDur, B.rLen, B.rDur, B.sc)
      expect(band.run, `age ${age}: the walk clip`).toBeLessThanOrEqual(BRISK_REACH + 1e-6)
      for (let i = 0; i < 60 / STEP; i++) s = stepSim(l, s, strutStep(g, {x: 0, z: -1, sprint: false, act: false}, STEP, share))
      expect(s.speed, `age ${age}: held a minute`).toBeLessThan(pace * 1.05)
    }
    // the governor itself: the full push is cut to the walk on every step, never to anything faster
    const share = strollShare(heroBody(30), WALK), g = strutStart()
    for (let i = 0; i < 3 / STEP; i++) { const o = strutStep(g, {x: 0.6, z: -0.8, sprint: false}, STEP, share); expect(Math.hypot(o.x, o.z)).toBeCloseTo(share, 5) }
    expect(Object.keys(STRUT).sort()).toEqual(['cruise', 'least', 'stroll']) // no hold, build or push left to roll him up
  })

  it('sprint with the legs gone is the jog, not the old pace; letting go of sprint is the walk again at once', () => {
    const share = strollShare(heroBody(30), WALK)
    // sprint held until the legs go: on the steps the legs cannot sprint he is held to the jog, not the old full pace
    const spent = (strut: boolean) => { let r = startSim(l); const g3 = strutStart(); let sum = 0, n = 0
      for (let i = 0; i < 40 / STEP; i++) { const inp = {x: 0, z: -1, sprint: true, act: false}, can = r.stamina > 0.05
        r = stepSim(l, r, strut ? strutStep(g3, inp, STEP, share, can) : inp); if (i * STEP > 30) { sum += r.speed; n++ } }
      return {mean: sum / n} }
    expect(spent(true).mean).toBeLessThan(spent(false).mean)
    expect(strutStep(strutStart(), {x: 0, z: -1, sprint: true}, STEP, share, false).z).toBeCloseTo(-STRUT.cruise, 5)
    // sprint for ten seconds, then the stick still held all the way: within half a second he walks
    let s = startSim(l); const g = strutStart()
    for (let i = 0; i < 10 / STEP; i++) s = stepSim(l, s, strutStep(g, {x: 0, z: -1, sprint: true, act: false}, STEP, share, s.stamina > 0.05))
    expect(s.speed).toBeGreaterThan(share * WALK * 2)
    for (let i = 0; i < 0.5 / STEP; i++) s = stepSim(l, s, strutStep(g, {x: 0, z: -1, sprint: false, act: false}, STEP, share))
    expect(s.speed).toBeLessThan(share * WALK * 1.1)
  })

  it('busy and free ease into each other (no snap of the glance or the arm swing), and a new body starts afresh', () => {
    const b = () => Object.fromEntries(['spine_01', 'spine_02', 'spine_03', 'neck_01', 'head', 'clavicle_l', 'clavicle_r', 'upperarm_l', 'upperarm_r'].map(n => [n, new THREE.Object3D()]))
    const h: Carrier = {o: {hero: true}, b: b()}, hy: number[] = []
    // standing at a moment of a full glance (t where the look is held), then a line starts
    let tLook = -1; const g = newGait(), hd = GAIT_BONES.indexOf('head') * 3
    for (let t = 0; t < 30; t += 0.05) { heroGait(g, 0, 0, 1, t, 0.4, 1, false); if (Math.abs(g[hd + 1]!) > 0.15) { tLook = t; break } }
    expect(tLook).toBeGreaterThanOrEqual(0)
    const inp: CarriageIn = {ph: 0, walk: 0, still: 1, t: tLook, seed: 0.4, dt: 1 / 60, live: true, busy: false, on: true}
    for (let i = 0; i < 10; i++) heroCarriage(h, inp, () => undefined)
    for (let i = 0; i < 30; i++) heroCarriage(h, {...inp, busy: true}, (bone, _x, y) => { if (bone === 'head') hy.push(y) })
    for (let i = 1; i < hy.length; i++) expect(Math.abs(hy[i]! - hy[i - 1]!), 'per frame at 60 fps').toBeLessThan(0.3 * (1 / 60) / FREE_EASE * 1.5)
    expect(Math.abs(hy[hy.length - 1]!)).toBeLessThan(Math.abs(hy[0]!) * 0.2)
    // a look swapped in (strip/build): the swing memory goes, so the arms start from the new body, not from a stale mean
    const human = src('lib/life/rush-render/human/human.ts')
    expect(human).toMatch(/function strip\(h: Human\): void \{\n\s+forgetCarriage\(h\)/); expect(human).toMatch(/function build\(h: Human, a: CharAsset\): void \{\n\s+forgetCarriage\(h\)/)
    forgetCarriage(h)
    h.b.upperarm_l!.quaternion.setFromAxisAngle(new THREE.Vector3(1, 0, 0), 0.5); const before = h.b.upperarm_l!.quaternion.clone()
    heroCarriage(h, {...inp, walk: 1, still: 0}, () => undefined)
    expect(h.b.upperarm_l!.quaternion.angleTo(before)).toBeLessThan(1e-6) // the first frame of a new body only learns its mean
  })

  it('reduced motion keeps the posture and lowers every sway', () => {
    const full = newGait(), red = newGait(), peak = (b: Float32Array) => b.map(Math.abs)
    let swayF = 0, swayR = 0
    for (let i = 0; i < 400; i++) {
      const ph = (i / 40) % 1, t = i * 0.05
      heroGait(full, ph, 1, 0, t, 0.3, 1, false); heroGait(red, ph, 1, 0, t, 0.3, 1, true)
      const s1 = GAIT_BONES.indexOf('spine_01') * 3
      swayF = Math.max(swayF, Math.abs(full[s1 + 2]!), Math.abs(full[s1 + 1]!)); swayR = Math.max(swayR, Math.abs(red[s1 + 2]!), Math.abs(red[s1 + 1]!))
      // the chest and chin are the same either way
      const s2 = GAIT_BONES.indexOf('spine_02') * 3, hd = GAIT_BONES.indexOf('head') * 3
      expect(red[s2]).toBeCloseTo(full[s2]!, 6); expect(red[hd]).toBeCloseTo(full[hd]!, 6)
      void peak
    }
    expect(swayR).toBeLessThan(swayF * (REDUCED + 0.01)); expect(swayR).toBeGreaterThan(0)
    const a = standInStrut({swing: 0, roll: 0, chest: 0, chin: 0, counter: 0, armOut: 0, cock: 0}, 0.25, 1, 0, 0, 0, false), b = standInStrut({swing: 0, roll: 0, chest: 0, chin: 0, counter: 0, armOut: 0, cock: 0}, 0.25, 1, 0, 0, 0, true)
    expect(b.swing - 1).toBeLessThan(a.swing - 1); expect(Math.abs(b.counter)).toBeLessThan(Math.abs(a.counter)); expect(b.chest).toBe(a.chest)
  })

  it('the head stays level over the hips\' roll, and standing he cocks a hip, shrugs and looks round now and then', () => {
    const g = newGait(), i1 = GAIT_BONES.indexOf('spine_01') * 3, i2 = GAIT_BONES.indexOf('spine_02') * 3, i3 = GAIT_BONES.indexOf('spine_03') * 3, n = GAIT_BONES.indexOf('neck_01') * 3, h = GAIT_BONES.indexOf('head') * 3
    heroGait(g, 0, 1, 0, 0.01, 0, 0, false)
    const trunk = g[i1 + 2]! + g[i2 + 2]! + g[i3 + 2]!, total = trunk + g[n + 2]! + g[h + 2]!
    expect(Math.abs(g[i1 + 2]!)).toBeGreaterThan(0.03); expect(Math.abs(total)).toBeLessThan(Math.abs(g[i1 + 2]!) * 0.25)
    let cock = 0, shrug = 0, look = 0
    const cl = GAIT_BONES.indexOf('clavicle_l') * 3
    for (let t = 0; t < 60; t += 0.1) { heroGait(g, 0, 0, 1, t, 0.4, 1, false); cock = Math.max(cock, Math.abs(g[i1 + 2]!)); shrug = Math.max(shrug, g[cl + 2]!); look = Math.max(look, Math.abs(g[h + 1]!)) }
    expect(cock).toBeGreaterThan(0.03); expect(shrug).toBeGreaterThan(0.05); expect(look).toBeGreaterThan(0.1)
    // a gesture or a line takes the tics and the glance (only the posture is left)
    let busy = 0; for (let t = 0; t < 60; t += 0.1) { heroGait(g, 0, 0, 1, t, 0.4, 0, false); busy = Math.max(busy, g[cl + 2]!, Math.abs(g[h + 1]!)) }
    expect(busy).toBeLessThan(0.001)
  })

  it('the arms swing wider than the clip\'s own, whichever way it swings', () => {
    const L = new THREE.Object3D(), R = new THREE.Object3D(), mem = newSwing(), ax = new THREE.Vector3(1, 0, 0)
    let clipPeak = 0, outPeak = 0
    for (let i = 0; i < 400; i++) {
      const a = Math.sin(i / 40 * Math.PI * 2) * 0.4
      L.quaternion.setFromAxisAngle(ax, a); R.quaternion.setFromAxisAngle(ax, -a)
      swingArms(L, R, mem, SWAGGER.armSwing, 1 / 40)
      if (i > 200) { clipPeak = Math.max(clipPeak, Math.abs(a)); outPeak = Math.max(outPeak, 2 * Math.acos(Math.min(1, Math.abs(L.quaternion.w)))) }
    }
    expect(outPeak / clipPeak).toBeGreaterThan(1.15); expect(outPeak / clipPeak).toBeLessThan(1 + SWAGGER.armSwing + 0.05)
  })

  it('nothing is made per frame: the carriage writes into its own buffers', () => {
    const g = newGait(), band = newBand(), o = {swing: 0, roll: 0, chest: 0, chin: 0, counter: 0, armOut: 0, cock: 0}
    expect(heroGait(g, 0.3, 1, 0, 1, 0, 1, false)).toBe(g)
    expect(gaitBand(band, 1, 1.4, 1.3, 5, 0.9, 1)).toBe(band)
    expect(standInStrut(o, 0.3, 1, 0, 1, 0, false)).toBe(o)
    const file = src('lib/life/rush-render/human/heroGait.ts')
    for (const fn of ['heroGait', 'swingArms', 'standInStrut', 'gaitBand', 'heroCarriage']) {
      const start = file.indexOf(`export function ${fn}(`), body = file.slice(start, file.indexOf('\n}\n', start))
      expect(body, fn).not.toMatch(/new [A-Z]|\[\]|\{[a-z]+:/)
    }
    const human = src('lib/life/rush-render/human/human.ts'), at = human.indexOf('if (carriesHeroGait(h.o))'), block = human.slice(at, human.indexOf('turning = null }', at))
    expect(at).toBeGreaterThan(0); expect(block).not.toMatch(/new [A-Z]|\[\]|\{[a-z]+:|Object\.assign/)
    const host = src('components/clubs/life/hood/HoodHost.tsx'), call = host.slice(host.indexOf('strutStep(strutRef.current'), host.indexOf('strutStep(strutRef.current') + 200)
    expect(call).not.toMatch(/\{\.\.\.input\}|heroBody\(/) // the fixed step reuses one input and the age's share
  })
})
