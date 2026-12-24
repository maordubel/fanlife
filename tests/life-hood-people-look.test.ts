/**
 * LIFE · the people as they are drawn (people round, 1.12.2026: "the graphics are still creepy and strange"; the people
 * must be THE WORKER's people). What is held here: skin is lit and never lights itself; eyes, teeth and clothes keep a
 * fixed small lift the hour cannot scale; a hand at rest is curled and moves a little; everybody stands on a soft shadow
 * drawn once for the whole street; the neighbour is Ilan then Batya by the year; and each body's measured face sits inside its contract
 * (`docs/life/characters/<body>-contract.md`, numbers in `measured.json`).
 */
import {readFileSync} from 'node:fs'
import * as THREE from 'three'
import {describe, expect, it} from 'vitest'
import {CLOTH_LIFT, EYE_LIFT, SKIN_EMISSIVE_MAX, SKIN_WRAP, TEETH_LIFT, lift, shadeSkin} from '@/lib/life/rush-render/human/skin'
import {SHAPES} from '@/lib/life/rush-render/human/fingers'
import {HEAD_FRAC, NEVER_WORN, childHeadFrac, headScale, neighbourBody} from '@/lib/life/rush-render/human/human'

const read = (p: string) => readFileSync(p, 'utf8')

describe('skin is lit, never lighting', () => {
  it('a shaded skin has no emissive and is left alone by the day', () => {
    const m = new THREE.MeshStandardMaterial({emissive: '#ff9a70', emissiveIntensity: 0.2})
    shadeSkin(m)
    expect(m.emissiveIntensity).toBeLessThanOrEqual(SKIN_EMISSIVE_MAX)
    expect(m.userData.dayFixed).toBe(true)
  })
  it('a clone (the troupe tints a skin by cloning) is shaded again, not skipped', () => {
    const a = shadeSkin(new THREE.MeshStandardMaterial()), b = a.clone() as THREE.MeshStandardMaterial
    expect(b.userData.skin).toBe(true)
    shadeSkin(b)
    const sh = {fragmentShader: '#include <lights_physical_pars_fragment>\nvoid main(){}', vertexShader: '', uniforms: {} as Record<string, THREE.IUniform>}
    b.onBeforeCompile(sh as unknown as THREE.WebGLProgramParametersWithUniforms, null as unknown as THREE.WebGLRenderer)
    expect(sh.fragmentShader).toContain('skinIrr')
  })
  it('the wrap reaches three\'s own Lambert line (the chunk strings still match this three)', () => {
    const m = shadeSkin(new THREE.MeshStandardMaterial())
    const sh = {fragmentShader: '#include <lights_physical_pars_fragment>', vertexShader: '', uniforms: {} as Record<string, THREE.IUniform>}
    m.onBeforeCompile(sh as unknown as THREE.WebGLProgramParametersWithUniforms, null as unknown as THREE.WebGLRenderer)
    expect(sh.fragmentShader).toContain('wrapNL')
    expect(sh.fragmentShader).toContain('reflectedLight.directDiffuse += skinIrr * BRDF_Lambert( material.diffuseColor );')
    expect(sh.fragmentShader).not.toContain('reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );')
    expect(sh.uniforms.uSkinScatter).toBeTruthy()
    expect(SKIN_WRAP).toBeGreaterThan(0.2); expect(SKIN_WRAP).toBeLessThan(0.6)
  })
  it('no warm self-glow is left on any skin, and no hour-scaled glow on eyes, teeth or shirts', () => {
    const kit = read('lib/life/rush-render/human/kit.ts'), human = read('lib/life/rush-render/human/human.ts')
    for (const src of [kit, human]) expect(src).not.toContain("'#ff9a70'")
    expect(kit).toMatch(/n === 'skin'\) \{[^}]*shadeSkin\(mat\)/)
    expect(human).toMatch(/nm === 'skin' && tone\) m\.material = mat\(.*c\.color\.copy\(tone\); shadeSkin\(c\) \}/)
    expect(human).not.toMatch(/emissiveIntensity = 0\.(3|38|4)\b/)
    expect(EYE_LIFT).toBeLessThanOrEqual(0.08); expect(TEETH_LIFT).toBeLessThanOrEqual(0.06); expect(CLOTH_LIFT).toBeLessThanOrEqual(0.15)
    const m = lift(new THREE.MeshStandardMaterial(), EYE_LIFT, '#ffffff'); expect(m.userData.dayFixed).toBe(true)
  })
  it('the day skips what is fixed (daylight.ts reads dayFixed before it scales an emissive)', () => {
    expect(read('lib/life/rush-render/look/daylight.ts')).toMatch(/m\.userData\.dayFixed/)
    expect(read('lib/life/rush-render/human/human.ts')).toMatch(/glintMat\.userData\.dayFixed = true/)
  })
})

describe('hands and shadows', () => {
  it('a hand at rest is a relaxed hand, folded more toward the little finger, and never still', () => {
    // the fingers are laid whole over the clip's own (fingers.ts); how they sit on every body is life-body-and-hands.test.ts
    const {index, middle, ring, pinky, fan} = SHAPES.rest
    expect(index).toBeGreaterThan(0.05); expect(middle).toBeGreaterThan(index); expect(ring).toBeGreaterThan(middle); expect(pinky).toBeGreaterThan(ring)
    expect(pinky).toBeLessThan(0.5); expect(fan).toBeLessThan(0.3) // neither a fist nor a splayed hand
    const alive = read('lib/life/rush-render/human/human.ts').match(/fingers\(rig, h\.arms!, [^\n]+/)?.[0] ?? ''
    expect(alive).toMatch(/Math\.sin\(/)
  })
  it('the shadows under the people are one instanced draw, and a stand-in drops its own', () => {
    const human = read('lib/life/rush-render/human/human.ts'), stage = read('lib/life/rush-render/stage.ts')
    expect(human).toMatch(/new THREE\.InstancedMesh\(geo\.blob, blob\(\), SHADOW_CAP\)/)
    expect(human).not.toMatch(/h\.root\.add\(bl\)/)
    expect(human).toMatch(/role === 'blob'\) n\.visible = false/)
    expect(stage).toMatch(/if \(troupe\) scene\.add\(troupe\.shadows\)/)
  })
})

describe('the bodies are the canon\'s', () => {
  it('a child\'s head is a child\'s: the boy body (7.5 heads) gets a head of 5.9 at six and 6.8 at twelve', () => {
    expect(childHeadFrac(1.16)).toBeCloseTo(0.17, 3); expect(childHeadFrac(1.5)).toBeCloseTo(0.147, 3)
    const s6 = headScale({child: true, height: 1.16}, {frac: 0.133, id: 'boy'}), s12 = headScale({child: true, height: 1.5}, {frac: 0.133, id: 'boy'})
    expect(s6).toBeGreaterThan(1.25); expect(s6).toBeLessThanOrEqual(1.32); expect(s12).toBeLessThan(s6)
    // a grown body near its contract is left nearly as it is; an unmeasured one is left alone
    expect(Math.abs(headScale({height: 1.8}, {frac: 0.13, id: 'look-father'}) - 1)).toBeLessThan(0.05)
    expect(headScale({height: 1.8}, null)).toBe(1)
    expect(headScale({height: 1.6}, {frac: 0.125, id: 'grandmother'})).toBeCloseTo(HEAD_FRAC.woman / 0.125 * 1.01, 5)
  })
  it('a named person wears no glasses the street hands out at random (Amit, Ofir, Batya: none in the canon)', () => {
    // a cast-book person's own glasses (castWear.ts) are his; the random ones are the street's only
    expect(read('lib/life/rush-render/stage.ts')).toMatch(/glasses: o\.glasses \?\? \(\(o\.rank \?\? 2\) >= 2 && h % 6 === 0\)/)
  })
  it('the neighbour is Ilan (an older man) until 1999 and Batya (a woman, 1.60 m) from 2000; the body follows the year', () => {
    expect(neighbourBody(1986)).toEqual({cast: 'grandfather', female: false, height: 1.72})
    expect(neighbourBody(1999).female).toBe(false)
    expect(neighbourBody(2000)).toEqual({cast: 'grandmother', female: true, height: 1.6})
    expect(neighbourBody(null).female).toBe(true)
    const stage = read('lib/life/rush-render/stage.ts')
    expect(stage).toMatch(/id === 'neighbour' \? nb\.cast/)
    expect(stage).toMatch(/troupe\.recast\(nf, nb\.cast, \{height: nb\.height\}\)/)
    expect(stage).not.toMatch(/id === 'neighbour' \? 'grandfather'/)
  })
  it('what the canon never puts on a named person is never worn (Rafi: no cap; Ofir: no glasses)', () => {
    expect(NEVER_WORN.kiosk).toContain('Acc_cap_flat'); expect(NEVER_WORN.kiosk).toContain('Hair_hat')
    expect(NEVER_WORN.mate).toContain('Acc_glasses_round')
    expect(read('lib/life/rush-render/human/human.ts')).toMatch(/!wornIn\(w, y\) \|\| h\.o\.drop\?\.includes\(w\)/)
    expect(read('lib/life/rush-render/stage.ts')).toMatch(/drop: id \? NEVER_WORN\[id\] : undefined/)
  })
  it('every body has a contract, and its measured face sits inside it', () => {
    type Row = {body: string; headFrac: number; eyeFrac: number}
    const measured = JSON.parse(read('docs/life/characters/measured.json')) as {rows: Row[]}
    const target: Record<string, {head: [number, number]; eye: [number, number]}> = {}
    for (const body of ['child', 'teen', 'man', 'woman', 'elder']) {
      const c = read(`docs/life/characters/${body}-contract.md`)
      const head = c.match(/\| (?:head height )?h \/ H[^|]*\| ([\d.]+)[^|]*\| ±([\d.]+)/), eye = c.match(/\| eyeball diameter \/ h \| ([\d.]+) \| ±([\d.]+)/)
      if (!head?.[1] || !head[2] || !eye?.[1] || !eye[2]) {
        throw new Error(`Missing head or eye measurements in ${body} contract`)
      }
      target[body] = {head: [+head[1], +head[2]], eye: [+eye[1], +eye[2]]}
    }
    expect(measured.rows.length).toBeGreaterThanOrEqual(5)
    for (const r of measured.rows) {
      const t = target[r.body]!; expect(t, r.body).toBeTruthy()
      expect(Math.abs(r.headFrac - t.head[0]), `${r.body} head`).toBeLessThanOrEqual(t.head[1] + 1e-9)
      expect(Math.abs(r.eyeFrac - t.eye[0]), `${r.body} eye`).toBeLessThanOrEqual(t.eye[1] + 1e-9)
    }
  })
})
