import {readFileSync} from 'node:fs'
import * as THREE from 'three'
import {describe, expect, it} from 'vitest'
import {aoAt, dressFlanks, windowGrid, type Wall} from '@/lib/life/rush-render/look/flank'

/** look round §5: the flanks and gables have depth (windows set in, sills, shutters, balconies) in a few instanced draws */
const wall = (over: Partial<Wall> = {}): Wall => ({x: 10, z: 0, ux: 0, uz: 1, W: 10, H: 11, nx: -1, nz: 0, tint: '#d9cfbd', ...over})
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)

describe('LIFE · depth on the bare walls', () => {
  it('lays windows bay by bay and storey by storey, inside the wall', () => {
    const g = windowGrid(10, 11)
    expect(g.length).toBeGreaterThanOrEqual(6)
    for (const p of g) { expect(p.u).toBeGreaterThan(0.5); expect(p.u).toBeLessThan(9.5); expect(p.v + 1.5).toBeLessThan(11) }
    expect(windowGrid(10, 2.5).length).toBe(0)
  })
  it('darkens the foot of a wall and its eave (ambient occlusion in the vertices)', () => {
    expect(aoAt(0, 10)).toBeLessThan(0.7); expect(aoAt(5, 10)).toBe(1); expect(aoAt(9.8, 10)).toBeLessThan(1)
  })
  it('draws a whole street of walls in at most eight draws, the pieces instanced and kept out of the mirror', () => {
    const keep = <T,>(x: T) => x
    const out = dressFlanks({walls: [wall(), wall({z: 30}), wall({x: -10, nx: 1, z: 60}), wall({x: 0, z: 90, ux: 1, uz: 0, nx: 0, nz: 1})], rnd, banned: () => false, keep})
    expect(out.length).toBeLessThanOrEqual(8)
    const ims = out.filter(o => (o as THREE.InstancedMesh).isInstancedMesh) as THREE.InstancedMesh[]
    expect(ims.find(m => m.name === 'flank-recess')!.count).toBeGreaterThanOrEqual(24)
    for (const m of ims) expect(m.userData.noMirror).toBe(true)
    expect(((out[0] as THREE.Mesh).geometry as THREE.BufferGeometry).getAttribute('color')).toBeTruthy()
  })
  it('never paints a shutter in a colour the club bans (Hapoel Tel Aviv: no yellow)', () => {
    const keep = <T,>(x: T) => x, yellow = (h: string) => h === '#c9a227'
    const out = dressFlanks({walls: [wall(), wall({z: 40}), wall({z: 80})], rnd, banned: yellow, keep})
    const sh = out.find(o => o.name === 'flank-shutter') as THREE.InstancedMesh, c = new THREE.Color()
    for (let i = 0; i < sh.count; i++) { sh.getColorAt(i, c); expect('#' + c.getHexString()).not.toBe('#c9a227') }
  })
  it('wears the street\'s own PBR sets: plaster under the walls, asphalt and slabs on the ground, with provenance', () => {
    expect(readFileSync('lib/life/rush-render/look/flank.ts', 'utf8')).toContain('/life/town/tex/scn/plaster')
    expect(readFileSync('lib/life/rush-render/surfaces.ts', 'utf8')).toMatch(/set: 'sidewalk', tile: 0\.8, gain: 0\.72/)
    expect(readFileSync('public/life/town/REALISM-ASSETS.md', 'utf8')).toContain('Scenario PATINA Material')
    for (const m of ['plaster', 'asphalt', 'sidewalk']) for (const k of ['basecolor', 'normal', 'roughness']) for (const s of [512, 1024])
      expect(readFileSync(`public/life/town/tex/scn/${m}/${k}-${s}.webp`).length).toBeLessThan(s === 512 ? 160_000 : 600_000)
  })
})
