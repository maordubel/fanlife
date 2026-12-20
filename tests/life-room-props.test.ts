import {describe, expect, it} from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import {PROPS, fitScale} from '@/lib/life/rush-render/look/props'

const DIR = path.resolve('public/life/props')
const manifest = JSON.parse(fs.readFileSync(path.join(DIR, 'manifest.json'), 'utf8')) as {pieces: {id: string; source: string; licence: string; authors: string[]; originalSha256: string; triangles: number; bytes: number}[]}

describe('LIFE room props (CC0, Poly Haven)', () => {
  it('every piece the code names ships, and every shipped piece is named', () => {
    const files = fs.readdirSync(DIR).filter(f => f.endsWith('.glb')).map(f => f.slice(0, -4)).sort()
    expect(files).toEqual([...PROPS].sort())
  })
  it('every piece carries its page, a CC0 licence, its authors and the hash of what was downloaded', () => {
    for (const id of PROPS) {
      const m = manifest.pieces.find(p => p.id === id)
      expect(m, id).toBeTruthy()
      expect(m!.source).toMatch(/^https:\/\/polyhaven\.com\/a\//)
      expect(m!.licence).toBe('CC0-1.0')
      expect(m!.authors.length).toBeGreaterThan(0)
      expect(m!.originalSha256).toMatch(/^[0-9a-f]{64}$/)
    }
  })
  // (the library grew to the street's and the rooms' small things on 18.12.2026: a piece is fetched only by a room or a
  // street that stands it, so the phone pays for what it shows, never for the shelf)
  it('stays inside the phone budget: no piece over 200 KB or 3,200 triangles, the library under 6.6 MB', () => {
    let total = 0
    for (const id of PROPS) { const b = fs.statSync(path.join(DIR, id + '.glb')).size; total += b; expect(b, id).toBeLessThan(200_000) }
    for (const p of manifest.pieces) expect(p.triangles, p.id).toBeLessThanOrEqual(3200)
    expect(total).toBeLessThan(6_600_000)
  })
  it('fits a footprint without stretching a piece more than 18% on any axis', () => {
    const [sx, sy, sz] = fitScale({x: 1.57, y: 0.8, z: 0.66}, {w: 2.6, d: 0.9, h: 0.86})
    const mean = Math.cbrt(sx * sy * sz)
    for (const v of [sx, sy, sz]) { expect(v / mean).toBeLessThanOrEqual(1.18 * 1.18 + 1e-9); expect(v).toBeGreaterThan(0) }
    expect(fitScale({x: 1, y: 1, z: 1}, {})).toEqual([1, 1, 1])
    expect(fitScale({x: 0.5, y: 1, z: 0.5}, {h: 2})).toEqual([2, 2, 2])
  })
})
