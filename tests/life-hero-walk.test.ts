import {describe, expect, it} from 'vitest'
import {readFileSync} from 'node:fs'
import * as THREE from 'three'
import {GAIT_BONES, gaitBand, heroGait, newBand, newGait, newSwing, REDUCED, standInStrut, SWAGGER, swingArms} from '@/lib/life/rush-render/human/heroGait'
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

  it('the carriage is the player\'s only (rank 0), on the skinned body and on the stand-in', () => {
    const human = src('lib/life/rush-render/human/human.ts'), figure = src('lib/life/rush-render/figure.ts'), stage = src('lib/life/rush-render/stage.ts')
    const call = human.indexOf('heroGait(GAIT'), guard = human.lastIndexOf('if (h.o.rank === 0', call)
    expect(call).toBeGreaterThan(0); expect(guard).toBeGreaterThan(0); expect(call - guard).toBeLessThan(600)
    expect(human.match(/heroGait\(/g)?.length).toBe(1); expect(human.match(/swingArms\(/g)?.length).toBe(1)
    expect(figure).toMatch(/\.hero \? standInStrut\(/)
    expect(stage.match(/hero: true/g)?.length).toBe(1) // only the player's own stand-in is marked
  })

  it('a stroll is a walk, not a jog: his body\'s own casual walk, the planted foot sliding by under 5 % at every age', () => {
    for (const age of [6, 7, 9, 12, 13, 15, 18, 19, 30]) {
      const B = body(age), sp = strollShare(B.b, WALK) * WALK
      const band = gaitBand(newBand(), sp, B.wLen, B.wDur, B.rLen, B.rDur, B.sc)
      expect(band.run, `age ${age}: still a walk`).toBeLessThan(0.05)
      expect(band.skate, `age ${age}: stride ÷ ground`).toBeLessThan(0.05)
      expect(sp, `age ${age}: a human walk`).toBeGreaterThan(0.6); expect(sp).toBeLessThan(1.3)
      // and the governor's own pace for the body matches what the files say
      expect(OWN_PACE[B.b.cast] * B.b.height).toBeCloseTo(B.wLen * B.sc / B.wDur, 1)
    }
    // the old pace (the whole street at 5.6 m/s) was a jog for every body
    const man = body(30), old = gaitBand(newBand(), WALK, man.wLen, man.wDur, man.rLen, man.rDur, man.sc)
    expect(old.run).toBeGreaterThan(0.95)
  })

  it('pushed far and held, he rolls up into an easy jog; a long way costs at most a quarter more; sprint is untouched', () => {
    const go = (metres: number, strut: boolean, age = 30) => {
      let s = startSim(l); const z0 = s.z, g = strutStart(), share = strollShare(heroBody(age), WALK); let t = 0
      while (Math.abs(s.z - z0) < metres && t < 120) { const inp = {x: 0, z: -1, sprint: false, act: false}; s = stepSim(l, s, strut ? strutStep(g, inp, STEP, share) : inp); t += STEP }
      return {t, s}
    }
    for (const age of [7, 15, 30]) for (const m of [40, 150]) {
      const before = go(m, false, age).t, after = go(m, true, age).t
      expect(after / before, `age ${age}, ${m} m`).toBeLessThanOrEqual(1.25)
      expect(after / before).toBeGreaterThan(1.05) // and he is slower
    }
    const held = go(150, true).s; expect(held.speed).toBeGreaterThan(STRUT.cruise * WALK * 0.97); expect(held.speed).toBeLessThan(WALK * 0.9)
    // a step off is a walk at once (the sim's grip is unchanged), and letting go is standing still
    let s = startSim(l); const g = strutStart(), share = strollShare(heroBody(30), WALK)
    for (let i = 0; i < 0.2 / STEP; i++) s = stepSim(l, s, strutStep(g, {x: 0, z: -1, sprint: false, act: false}, STEP, share))
    expect(s.speed).toBeGreaterThan(share * WALK * 0.85); expect(s.speed).toBeLessThan(1.3)
    // a half push is a walk however long it is held
    const half = strutStep(strutStart(), {x: 0, z: -0.6, sprint: false}, 30, share); expect(Math.abs(half.z)).toBeCloseTo(share, 5)
    // sprint passes whole
    const sp = strutStep(strutStart(), {x: 0, z: -1, sprint: true}, STEP, share); expect(sp.z).toBe(-1)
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
    heroGait(g, 0.25, 1, 0, 0.01, 0, 0, false)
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
    for (const fn of ['heroGait', 'swingArms', 'standInStrut', 'gaitBand']) {
      const start = file.indexOf(`export function ${fn}(`), body = file.slice(start, file.indexOf('\n}\n', start))
      expect(body, fn).not.toMatch(/new [A-Z]|\[\]|\{[a-z]+:/)
    }
    const human = src('lib/life/rush-render/human/human.ts'), at = human.indexOf('if (h.o.rank === 0 && !sit'), block = human.slice(at, human.indexOf('\n  }\n', at))
    expect(block).not.toMatch(/new [A-Z]|\[\]/) // the swing memory is made once per player (newSwing) and kept
    expect(block.match(/newSwing\(\)/g)?.length).toBe(1); expect(block).toMatch(/if \(!sw\)/)
  })
})
