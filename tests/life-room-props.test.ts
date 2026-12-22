import {describe, expect, it} from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import * as THREE from 'three'
import {PROPS, fitScale, placeProp, setPropLoader} from '@/lib/life/rush-render/look/props'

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
  // (rebuilt to the 3D standard on 22.12.2026: a piece in a room has real relief and edges, so what is counted is what one
  // room makes the phone fetch and draw; the pieces a street repeats by the hundred stay light)
  it('stays inside the phone budget: 500 KB and 6,000 triangles a piece, 4.5 MB and 130,000 triangles a room', () => {
    const by = new Map(manifest.pieces.map(p => [p.id, p]))
    for (const id of PROPS) expect(fs.statSync(path.join(DIR, id + '.glb')).size, id).toBeLessThan(500_000)
    for (const p of manifest.pieces) expect(p.triangles, p.id).toBeLessThanOrEqual(6000)
    const LOOK = path.resolve('lib/life/rush-render')
    for (const f of [path.join(LOOK, 'flat.ts'), ...fs.readdirSync(path.join(LOOK, 'look')).filter(n => n.endsWith('.ts') && n !== 'props.ts').map(n => path.join(LOOK, 'look', n))]) {
      const src = fs.readFileSync(f, 'utf8'); let bytes = 0, tris = 0
      for (const [id, p] of by) { const uses = src.split(`'${id}'`).length - 1; if (uses) { bytes += p.bytes; tris += uses * p.triangles } }
      expect(bytes, f).toBeLessThan(4_500_000); expect(tris, f).toBeLessThan(130_000)
    }
  })
  it('the pieces a street repeats stay light', () => {
    for (const id of ['aircon', 'trash-bag', 'trash-can', 'utility-box', 'manhole', 'planter-2']) {
      const p = manifest.pieces.find(q => q.id === id)!
      expect(p.triangles, id).toBeLessThanOrEqual(1300); expect(p.bytes, id).toBeLessThan(90_000)
    }
  })
  it('fits a footprint without stretching a piece more than 18% on any axis', () => {
    const [sx, sy, sz] = fitScale({x: 1.57, y: 0.8, z: 0.66}, {w: 2.6, d: 0.9, h: 0.86})
    const mean = Math.cbrt(sx * sy * sz)
    for (const v of [sx, sy, sz]) { expect(v / mean).toBeLessThanOrEqual(1.18 * 1.18 + 1e-9); expect(v).toBeGreaterThan(0) }
    expect(fitScale({x: 1, y: 1, z: 1}, {})).toEqual([1, 1, 1])
    expect(fitScale({x: 0.5, y: 1, z: 0.5}, {h: 2})).toEqual([2, 2, 2])
  })
  it('a drawn stand-in stays until the piece is on the camera, so the room never has a hole', async () => {
    const src = new THREE.Group(); src.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial())); src.userData.size = new THREE.Vector3(1, 1, 1)
    setPropLoader(async () => src)
    try {
      const room = new THREE.Scene(), drawn = new THREE.Mesh(); room.add(drawn)
      let ready = false
      const g = placeProp(room, 'armchair', {x: 0, y: 0, z: 0, replaces: [drawn], ready: () => { ready = true }})
      await new Promise(r => setTimeout(r, 0))
      expect(ready).toBe(true); expect(g.children.length).toBe(1); expect(drawn.parent).toBe(room) // arrived, still held off the camera
      const m = g.children[0]!.children[0] as THREE.Mesh, draw = () => (m.onBeforeRender as () => void)()
      draw(); expect(drawn.parent).toBeNull()
      draw() // once only
    } finally { setPropLoader(null) }
  })
})
