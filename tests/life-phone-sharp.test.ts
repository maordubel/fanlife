import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {forgetGpuHurt, gpuHurt, LOW_MEMORY_DPR, noteGpuHurt, PHONE_CITY_DPR, PHONE_OPEN_DPR, phoneCityLadder, sharpGovernor} from '@/lib/life/rush-render/look/sharp'

const drawn = (l: ReturnType<typeof phoneCityLadder>) => l.scales.map(s => Math.round(s * l.max * 100) / 100)
const V = 1000 / 60
/** a phone whose frame costs what `cost` says at the sharpness drawn, shown on the next 60 Hz beat */
function phone(o: {dpr?: number; hurt?: () => boolean} = {}) {
  const l = phoneCityLadder(o.dpr ?? 3), g = sharpGovernor(l, o.hurt ?? (() => false)), d = drawn(l), seen: number[] = [d[g.at]!]
  return {
    seen, now: () => d[g.at]!,
    run(seconds: number, ms: (dpr: number, i: number) => number) {
      for (let t = 0, i = 0; t < seconds * 1000; i++) { const f = ms(d[g.at]!, i); t += f; g.step(f); if (seen.at(-1) !== d[g.at]) seen.push(d[g.at]!) }
      return this
    },
  }
}
const vsync = (ms: number) => Math.max(1, Math.ceil(ms / V - 1e-6)) * V
const fast = () => V
/** Low Power Mode: 30 frames a second whatever is drawn */
const low = (ms: number) => Math.max(2, Math.ceil(ms / V - 1e-6)) * V

describe('LIFE · a phone draws the real streets sharp (owner, 22 and 23.12.2026)', () => {
  it('an iPhone opens at its sharpest; no phone is ever drawn under one pixel per pixel', () => {
    const l = phoneCityLadder(3)
    expect(l.max).toBe(PHONE_CITY_DPR); expect(drawn(l)[l.start]).toBe(PHONE_OPEN_DPR)
    for (const dpr of [1, 1.5, 2, 2.625, 3]) {
      const d = drawn(phoneCityLadder(dpr))
      expect(d.at(-1)).toBe(1)
      for (let i = 1; i < d.length; i++) expect(d[i]!).toBeLessThan(d[i - 1]!)
    }
  })
  it('never draws more pixels than the screen has, and spares a small or a hurt memory', () => {
    expect(phoneCityLadder(1).max).toBe(1)
    expect(phoneCityLadder(3, 2).max).toBe(LOW_MEMORY_DPR)
    expect(phoneCityLadder(3, 8).max).toBe(PHONE_CITY_DPR)
    expect(phoneCityLadder(3, undefined, true).max).toBe(LOW_MEMORY_DPR)
  })
})

describe('LIFE · the phone picks its sharpness by its real speed', () => {
  it('a fast phone stays at the sharpest', () => { expect(phone().run(60, fast).seen).toEqual([1.7]) })
  it('a phone in Low Power Mode (30 frames whatever it draws) is as sharp as any', () => { expect(phone().run(120, () => low(12)).seen).toEqual([1.7]) })
  it('the owner\'s own phone, 23.12.2026: 59 ms at any sharpness is not the pixels, so it stays sharp and rarely asks', () => {
    const p = phone().run(600, () => 59.3)
    expect(p.now()).toBe(1.7); expect(p.seen.length).toBeLessThan(14)
  })
  it('a stall while loading, long frames now and then, cost nothing', () => {
    for (const f of [(_: number, i: number) => i < 3 ? 250 : V, (_: number, i: number) => i % 1200 === 1100 ? 100 : V, (_: number, i: number) => i % 25 ? V : 2 * V, (_: number, i: number) => i === 400 || i === 405 ? 90 : V])
      expect(phone().run(120, f).seen).toEqual([1.7])
  })
  it('a phone that cannot hold the sharpest step settles below it and does not pump', () => {
    const p = phone().run(900, d => vsync(12 + 10 * d * d))
    expect(p.now()).toBe(1.4); expect(p.seen.length).toBeLessThan(16)
  })
  it('a phone whose pixels do cost comes down until it holds 30, and no further', () => {
    const p = phone().run(40, d => vsync(6 + 15 * d * d))
    expect(p.now()).toBeGreaterThanOrEqual(1.2); expect(vsync(6 + 15 * p.now() ** 2)).toBeLessThanOrEqual(40)
    expect(phone().run(60, d => vsync(10 + 60 * d * d)).now()).toBe(1)
  })
  it('a heavy moment gives it back', () => {
    expect(phone().run(6, () => 70).run(200, fast).now()).toBe(1.7)
    expect(phone().run(1, () => 250).run(200, fast).now()).toBe(1.7)
  })
  it('a picture lost once comes back softer at the next frame', () => {
    let hurt = false
    const p = phone({hurt: () => hurt}).run(20, fast)
    hurt = true
    expect(p.run(60, fast).now()).toBeLessThanOrEqual(LOW_MEMORY_DPR)
  })
  it('never steps past either end', () => {
    for (const dpr of [0.25, 0.8, 1, 1.25, 1.5, 3]) {
      const p = phone({dpr}).run(60, () => 200).run(400, () => 8).run(30, () => 0.1 + 70)
      expect(p.seen.every(s => s > 0)).toBe(true)
    }
  })
  it('the title, drawn every second frame, is not taken for a slow phone', () => {
    const stage = readFileSync('lib/life/rush-render/stage.ts', 'utf8'), host = readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8')
    expect(stage).toContain('sharpGov && view.halved ? 500 : 1000')
    expect(host).toContain("halved: isCrane(scr) && scr !== 'cutscene' && scr !== 'intro'")
    expect(stage).toContain('const sharp = lite && realCity ? phoneCityLadder(')
  })
})

describe('smooth edges on a phone', () => {
  it('draws the street into one smoothed, packed target and finishes the grade on the screen', async () => {
    const {canSmooth, onScreen, plainCutouts, SAMPLES} = await import('@/lib/life/rush-render/look/phonePost'), T = await import('three')
    const src = readFileSync('lib/life/rush-render/stage.ts', 'utf8'), grade = src.slice(src.indexOf('fragmentShader: `uniform sampler2D tDiffuse')), body = grade.slice(0, grade.indexOf('`,'))
    expect(onScreen(body)).toMatch(/tonemapping_fragment>\s*#include <colorspace_fragment>/)
    expect(() => onScreen('void main(){}')).toThrow()
    const gl = (ext: boolean, n: number) => ({getExtension: () => ext ? {} : null, getInternalformatParameter: () => new Int32Array(n ? [n, 2] : [])}) as never
    expect([canSmooth(gl(true, SAMPLES)), canSmooth(gl(false, 8)), canSmooth(gl(true, 2)), canSmooth(gl(true, 0))]).toEqual([true, false, false, false])
    const leaf = new T.MeshStandardMaterial({alphaTest: .4}), hair = new T.MeshStandardMaterial({alphaTest: .25}); hair.alphaToCoverage = true
    plainCutouts(new T.Group().add(new T.Mesh(undefined, leaf), new T.Mesh(undefined, hair)), new WeakSet())
    expect([leaf.alphaToCoverage, hair.alphaToCoverage]).toEqual([false, false])
  })
  it('measures its step off the picture it reads, at whatever scale the governor draws', async () => {
    const {phoneEdges} = await import('@/lib/life/rush-render/look/edges')
    const {WebGLRenderTarget} = await import('three')
    const pass = phoneEdges(), steps: number[][] = []
    const renderer = {setRenderTarget() {}, clear() {}, render() { const r = (pass.material as unknown as {uniforms: {resolution: {value: {x: number; y: number}}}}).uniforms.resolution.value; steps.push([1 / r.x, 1 / r.y]) }}
    for (const [w, h] of [[663, 1435], [390, 844]] as const) pass.render(renderer as never, new WebGLRenderTarget(w, h), new WebGLRenderTarget(w, h), 0, false)
    expect(steps.map(s => s.map(Math.round))).toEqual([[663, 1435], [390, 844]])
  })
  it('sees the soft edges of a grey city: the contrast it needs is ours, not three\'s', async () => {
    const {phoneEdges, EDGE} = await import('@/lib/life/rush-render/look/edges')
    const {FXAAShader} = await import('three/examples/jsm/shaders/FXAAShader.js')
    const src = (phoneEdges().material as unknown as {fragmentShader: string}).fragmentShader
    expect(EDGE).toBeLessThanOrEqual(0.1)
    expect(src).toContain(`const float edgeDetectionQuality = ${EDGE};`)
    expect(FXAAShader.fragmentShader).not.toContain(`const float edgeDetectionQuality = ${EDGE};`)
  })
  it('is never shed; the light picture goes straight to what it can shed, and comes straight back', async () => {
    const {shed, restore} = await import('@/lib/life/rush-render/look/edges')
    expect([0, 1, 2, 3].map(n => shed(n, false))).toEqual([1, 2, 3, 3])
    expect([shed(0, true), restore(3, true)]).toEqual([3, 0])
    expect([3, 2, 1, 0].map(n => restore(n, false))).toEqual([2, 1, 0, 0])
  })
  it('is drawn last on the light picture, and a phone\'s grain does not move', async () => {
    const {readFileSync} = await import('node:fs'), src = readFileSync('lib/life/rush-render/stage.ts', 'utf8')
    const at = (s: string) => { const i = src.indexOf(s); expect(i, s).toBeGreaterThan(0); return i }
    expect(at('if (edges) passes?.addPass(edges)')).toBeGreaterThan(at('passes?.addPass(new OutputPass())'))
    expect(src).toContain('const edges = lite && passes ? phoneEdges() : null')
    expect(src).not.toMatch(/edges\.enabled/)
    expect(src).toContain('fract(uTime*7.)*uGrain')
  })
  it('a mini-game drawn on paper keeps its grain in place from frame to frame', async () => {
    const {grain} = await import('@/lib/life/hood/acts/scenes/paint')
    const dots = () => { const at: number[][] = []; grain({fillRect: (x: number, y: number) => at.push([x, y]), fillStyle: ''} as never, 390, 844); return at }
    expect(dots()).toEqual(dots()); expect(new Set(dots().map(String)).size).toBeGreaterThan(200)
  })
})

describe('LIFE: no grain jumps in the interface', () => {
  it('panels, cards and the prologue keep a still texture', () => {
    for (const f of ['hud.module.css', 'hood.module.css', 'card/card.module.css'])
      expect(readFileSync('components/clubs/life/hood/' + f, 'utf8'), f).not.toMatch(/animation:[^;]*grain/i)
  })
})

describe('LIFE: the shadow under the feet is over the ground', () => {
  it('lies above every layer the street is laid in', async () => {
    const {FOOT_SHADOW} = await import('@/lib/life/rush-render/human/human'), src = readFileSync('lib/life/rush-render/look/district.ts', 'utf8')
    const laid = [...src.matchAll(/ribbon\(s\.p, [^,]+(?:\+[^,]+)?, (0\.0\d+),/g)].map(m => +m[1]!)
    expect(laid.length).toBeGreaterThanOrEqual(4); expect(FOOT_SHADOW.street).toBeGreaterThan(Math.max(...laid))
  })
})

describe('LIFE: the phone\'s picture pass', () => {
  it('draws the street into its target, then the grade on the screen, at the size and sharpness it is told', async () => {
    const {createPhonePost} = await import('@/lib/life/rush-render/look/phonePost'), T = await import('three')
    let on: unknown = null; const drawn: [unknown, unknown][] = [], scene = new T.Scene(), cam = new T.PerspectiveCamera()
    const r = {getPixelRatio: () => 1.7, getRenderTarget: () => on, setRenderTarget: (t: unknown) => { on = t }, clear() {}, render: (s: unknown) => { drawn.push([s, on]) }}
    const grade = {uniforms: {tDiffuse: {value: null as unknown}}, material: new T.ShaderMaterial({fragmentShader: 'void main(){ vec3 c=vec3(0.); gl_FragColor=vec4(c,1.); }'})}
    const post = createPhonePost(r as never, scene, cam, grade as never), t = post.readBuffer
    post.setSize(390, 765); expect([t.width, t.height, t.samples]).toEqual([663, 1300, 4])
    post.setPixelRatio(1); expect([t.width, t.height]).toEqual([390, 765])
    post.render(); expect(drawn.length).toBe(2); expect(drawn[0]).toEqual([scene, t]); expect(drawn[1]![1]).toBeNull(); expect(grade.uniforms.tDiffuse.value).toBe(t.texture)
    let gone = false; t.addEventListener('dispose', () => { gone = true }); post.dispose(); expect(gone).toBe(true)
  })
  it('a face gives back part of the light\'s colour, in both of its shaders', async () => {
    const {shadeSkin, SKIN_CALM} = await import('@/lib/life/rush-render/human/skin'), T = await import('three')
    for (const edge of [false, true]) {
      const m = shadeSkin(new T.MeshStandardMaterial(), edge), sh = {uniforms: {}, vertexShader: '', fragmentShader: T.ShaderLib.physical.fragmentShader}
      m.onBeforeCompile(sh as never, null as never); expect(sh.fragmentShader).toContain(`outgoingLight, ${SKIN_CALM.toFixed(2)})`)
    }
  })
  it('effects that fail when they come back wait longer each time', () => {
    expect(readFileSync('lib/life/rush-render/stage.ts', 'utf8')).toContain('frames - fxAt > fxRest')
  })
  it('a page put aside is not a picture that fell, and High chosen by hand is a new try on this very page', () => {
    noteGpuHurt(); expect(gpuHurt()).toBe(true); forgetGpuHurt(); expect(gpuHurt()).toBe(false)
    const host = readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8')
    expect(host).toMatch(/if \(!document\.hidden && performance\.now\(\) - shownAt\.current > 3000\) \{ noteGpuHurt\(\); fell\(/)
    expect(host).toMatch(/next\.quality === 'high'\) forgetGpuHurt\(\)/)
  })
})
