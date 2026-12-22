import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {LOW_MEMORY_DPR, PHONE_CITY_DPR, phoneCityLadder, sharpGovernor} from '@/lib/life/rush-render/look/sharp'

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
/** a queue of frames: what one frame leaves over is paid by the next, so a 20 ms frame shows as 17, 17, 17, 17, 33 */
const queue = (cost: (dpr: number) => number) => { let owed = 0; return (d: number) => { const c = cost(d); if (c <= V) { owed = 0; return V } owed += c - V; let n = 1; while (owed >= V) { owed -= V; n++ } return n * V } }

describe('LIFE · a phone draws the real streets sharp (owner, 22.12.2026)', () => {
  it('an iPhone opens sharper than one pixel per pixel and may climb', () => {
    const l = phoneCityLadder(3)
    expect(l.max).toBe(PHONE_CITY_DPR)
    expect(drawn(l)[l.start]).toBe(1.4)
  })
  it('a slow phone can still come down as far as it could before', () => {
    for (const dpr of [1, 1.5, 2, 2.625, 3]) {
      const d = drawn(phoneCityLadder(dpr))
      expect(d.at(-1)).toBe(0.5)
      expect(d).toContain(1)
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
  it('a fast phone climbs once and stays', () => {
    expect(phone().run(60, fast).seen).toEqual([1.4, 1.7])
  })
  it('a stall while loading, or a long frame now and then, costs nothing', () => {
    expect(phone().run(60, (_, i) => i === 1 ? 250 : V).seen).toEqual([1.4, 1.7])
    expect(phone().run(120, (_, i) => i % 1200 === 1100 ? 100 : V).seen).toEqual([1.4, 1.7])
    expect(phone().run(60, (_, i) => i % 25 ? V : 2 * V).seen).toEqual([1.4, 1.7])
  })
  it('two long frames together cost nothing', () => {
    expect(phone().run(60, (_, i) => i === 400 || i === 405 ? 90 : V).seen).toEqual([1.4, 1.7])
  })
  it('a bad start is not for ever', () => {
    const p = phone().run(1, () => 250)
    expect(p.now()).toBeLessThan(1.4)
    expect(p.run(400, fast).now()).toBe(1.7)
  })
  it('a phone that cannot hold the sharpest step settles below it and does not pump', () => {
    const p = phone().run(600, d => vsync(6 + 4.5 * d * d))
    expect(p.now()).toBe(1.4)
    expect(p.seen.length).toBeLessThan(12)
  })
  it('a phone that drops every few frames does not call itself fast', () => {
    expect(phone().run(300, queue(d => 9 + 5 * d * d)).now()).toBeLessThanOrEqual(1.15)
    // (16.8 ms at 1.4: it holds that one, and not 1.7)
    expect(phone().run(300, queue(d => 6 + 5.5 * d * d)).now()).toBe(1.4)
    expect(phone().run(300, queue(d => 10 + 7 * d * d)).now()).toBeLessThanOrEqual(1)
  })
  it('a heavy moment does not leave it softer than one pixel per pixel for long', () => {
    for (const heavy of [0.35, 0.84, 6]) expect(phone().run(heavy, () => 70).run(16, fast).now()).toBeGreaterThanOrEqual(1)
  })
  it('held at one pixel per pixel, it still steps down when the scene gets heavier, and never holds a sharper step', () => {
    const p = phone().run(20, () => 2 * V)
    expect(p.now()).toBe(1)
    expect(p.run(20, d => vsync(48 * d * d)).now()).toBeLessThan(0.8)
    const q = phone().run(30, () => 2 * V).run(120, d => d > 1.2 ? 2 * V : V)
    expect(q.now()).toBeLessThanOrEqual(1.15)
  })
  it('walking into a heavy scene gives its sharpness up at once', () => {
    const p = phone().run(60, fast)
    expect(p.now()).toBe(1.7)
    expect(p.run(1.2, queue(d => 8 + 16 * d * d)).now()).toBeLessThanOrEqual(1)
  })
  it('a slow phone steps down until it holds', () => {
    expect(phone().run(30, d => vsync(4 + 20 * d * d)).now()).toBeLessThanOrEqual(0.72)
  })
  it('an overloaded phone is helped within half a second', () => {
    const p = phone().run(0.5, () => 90)
    expect(p.now()).toBeLessThan(1)
  })
  it('a phone held to 30 frames whatever it draws is not left blurred', () => {
    const p = phone().run(30, () => 2 * V)
    expect(p.now()).toBe(1)
    expect(p.run(120, () => 2 * V).now()).toBe(1)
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
    expect(at('if (edges) composer.addPass(edges)')).toBeGreaterThan(at('composer.addPass(new OutputPass())'))
    expect(src).toContain('const edges = lite ? phoneEdges() : null')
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
