import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {FRONT_ONLY, SHIRT_H, SHIRT_W, SLEEVE_V, SVG_SHIRT, TORSO_V, frontAt, mendWrap, paintShirtSvg, shirtSvg, shirtUv, viewBoxOf, type ShirtCtx} from '@/lib/life/hood/shirtMap'

/** look round §3: the whole kit drawing on his body — the front with crest and sponsor, the back without, the sleeves */
const svg = (club: string, f: string) => readFileSync(`public/club-kits/${club}/svg/${f}.svg`, 'utf8')

/** a shirt in its bind pose: a torso (an elliptic tube from hem to neck) and two short sleeves out to the sides */
function body() {
  const p: number[] = []
  for (let j = 0; j <= 10; j++) for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2, y = 0.2 + j * 0.08; p.push(Math.sin(a) * 0.23, y, Math.cos(a) * 0.17) }
  for (const s of [-1, 1]) for (let j = 0; j <= 4; j++) for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; p.push(s * (0.26 + j * 0.025), 0.85 + Math.sin(a) * 0.05, Math.cos(a) * 0.05) }
  return new Float32Array(p)
}

describe('LIFE · the whole shirt on his body', () => {
  it('lays the front of the torso planar across the front panel, the back across the back, the sleeves in their band', () => {
    const pos = body(), n = pos.length / 3, {uv, part} = shirtUv(pos, n)
    const at = (x: number, y: number, z: number) => { let best = 0, d = Infinity; for (let i = 0; i < n; i++) { const e = Math.hypot(pos[i * 3]! - x, pos[i * 3 + 1]! - y, pos[i * 3 + 2]! - z); if (e < d) { d = e; best = i } } return {u: uv[best * 2]!, v: uv[best * 2 + 1]!, part: part[best]!} }
    const chest = at(0, 0.6, 0.17), back = at(0, 0.6, -0.17), hem = at(0, 0.2, 0.17), neck = at(0, 1.0, 0.17)
    expect(chest.u).toBeCloseTo(0.5, 2); expect(chest.part).toBe(0)
    expect(back.u).toBeCloseTo(1, 2)
    expect(hem.v).toBeCloseTo(0, 2); expect(neck.v).toBeCloseTo(TORSO_V, 2)
    // his left (the body's -x) is the viewer's left from the front: the drawing's left edge
    expect(at(-0.2, 0.5, 0.08).u).toBeLessThan(0.5); expect(at(0.2, 0.5, 0.08).u).toBeGreaterThan(0.5)
    for (let i = 0; i < n; i++) { if (part[i]) { expect(uv[i * 2 + 1]!).toBeGreaterThanOrEqual(SLEEVE_V) } else expect(uv[i * 2 + 1]!).toBeLessThanOrEqual(TORSO_V + 1e-6) }
    // the left sleeve on the left of the band, shoulder to cuff
    const sl = at(-0.36, 0.85, 0.05), sr = at(0.36, 0.85, 0.05)
    expect(sl.part).toBe(1); expect(sl.u).toBeGreaterThan(0.35); expect(sl.u).toBeLessThanOrEqual(0.5)
    expect(sr.part).toBe(2); expect(sr.u).toBeGreaterThan(0.85)
  })
  it('mends a triangle across the back\'s middle so it draws the back and not the whole map', () => {
    const uv = new Float32Array([0.98, 0.4, 0.02 + 1, 0.4, 0.99, 0.5, 0.97, 0.4, 0.03, 0.4, 0.99, 0.5]), part = new Uint8Array(6)
    mendWrap(uv, part, 6)
    expect(uv[8]).toBeCloseTo(1.03, 5)
  })
  it('draws the drawing large, and the back without the crest, the maker and the sponsor', () => {
    const s = svg('olympiacos', 'oly-fka-304844'), vb = viewBoxOf(s)
    const f = shirtSvg(s, 'front', 3), b = shirtSvg(s, 'back', 3)
    expect(f).toMatch(new RegExp(`<svg[^>]* width="${vb.w * 3}" height="${vb.h * 3}"`))
    for (const l of FRONT_ONLY) { expect(f).toContain(`data-layer="${l}"`); expect(f).not.toContain(`data-layer="${l}" display="none"`); expect(b).toContain(`data-layer="${l}" display="none"`) }
    expect(f).toContain('data-layer="club-crest"')
  })
  it('puts the crest and the sponsor of the drawing on the chest of the front panel', () => {
    // the crest sits high on the wearer's left (the drawing's right), the sponsor across the middle of the chest
    for (const [x, y] of [[212, 80], [170, 130]] as const) { const q = frontAt(x, y)
      expect(q.x).toBeGreaterThan(SHIRT_W * 0.25); expect(q.x).toBeLessThan(SHIRT_W * 0.75)
      expect(q.y).toBeGreaterThan(SHIRT_H * (1 - TORSO_V)); expect(q.y).toBeLessThan(SHIRT_H * (1 - TORSO_V * 0.5)) }
    expect(frontAt(212, 80).x).toBeGreaterThan(SHIRT_W / 2)
    // the torso box holds the drawing's torso (kitWear.ts reads the same box)
    expect(SVG_SHIRT.torso.x1 - SVG_SHIRT.torso.x0).toBe(152)
  })
  it('lays the front, the back twice (it wraps) and both sleeves', () => {
    const calls: unknown[][] = []
    const g = {fillStyle: '', fillRect: () => {}, save: () => {}, restore: () => {}, beginPath: () => {}, rect: () => {}, clip: () => {}, setTransform: () => {}, drawImage: (...a: unknown[]) => { calls.push(a) }} as unknown as ShirtCtx
    paintShirtSvg(g, 'F' as unknown as CanvasImageSource, 'B' as unknown as CanvasImageSource, {x: 0, y: 20, w: 340, h: 300}, 3, '#c8102e', '#ffffff')
    expect(calls.filter(c => c[0] === 'F' && c.length === 9).map(c => c[5])).toEqual([SHIRT_W * 0.25])
    expect(calls.filter(c => c[0] === 'B').map(c => c[5])).toEqual([SHIRT_W * 0.75, -SHIRT_W * 0.25])
    expect(calls.filter(c => c[0] === 'F' && c.length === 3).length).toBe(2)
  })
  it('wears it on the body: the stage lays the drawing (paintShirtSvg) on the body\'s shirt map (kitGeometry)', () => {
    const stage = readFileSync('lib/life/rush-render/stage.ts', 'utf8'), human = readFileSync('lib/life/rush-render/human/human.ts', 'utf8')
    expect(stage).toMatch(/paintShirtSvg\(g, f, b, vb, S, w\.main, w\.sleeve\)/)
    expect(human).toMatch(/m\.geometry = kitGeometry\(m\.geometry\)/)
  })
})
