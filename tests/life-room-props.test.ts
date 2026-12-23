import {describe, expect, it} from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import * as THREE from 'three'
import {PROPS, WAKE, fitScale, keepProps, onceDrawn, placeProp, propsIn, setPropLoader} from '@/lib/life/rush-render/look/props'
import {dressHome} from '@/lib/life/rush-render/look/home'
import {dressShop} from '@/lib/life/rush-render/look/shop'
import {dressVenue} from '@/lib/life/rush-render/look/venue'
import {dressSchool} from '@/lib/life/rush-render/look/school'
import {placesLook} from '@/lib/life/hood/places/worker'
import {hoodLevel} from '@/lib/life/hood/level'

const DIR = path.resolve('public/life/props')
const manifest = JSON.parse(fs.readFileSync(path.join(DIR, 'manifest.json'), 'utf8')) as {pieces: {id: string; source: string; licence: string; authors: string[]; originalSha256: string; triangles: number; bytes: number}[]}

/** a piece's pictures: what each is for, its longer side, and what it costs on the graphics card (four bytes a texel, with its smaller copies) */
function pictures(id: string): [string, number, number][] {
  const b = fs.readFileSync(path.join(DIR, id + '.glb')), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n).toString()), bin = 20 + n + 8
  const role = new Map<number, string>(), say = (t: {index: number} | undefined, r: string) => { if (!t) return; const x = j.textures[t.index], i = x.extensions?.EXT_texture_webp?.source ?? x.source; if (role.get(i) !== 'colour') role.set(i, r) }
  for (const m of j.materials ?? []) { say(m.pbrMetallicRoughness?.metallicRoughnessTexture, 'roughness'); say(m.occlusionTexture, 'roughness'); say(m.normalTexture, 'relief'); say(m.emissiveTexture, 'colour'); say(m.pbrMetallicRoughness?.baseColorTexture, 'colour') }
  return (j.images ?? []).map((im: {bufferView: number}, i: number) => {
    const o = bin + (j.bufferViews[im.bufferView].byteOffset ?? 0), t = b.toString('latin1', o + 12, o + 16)
    const [w, h] = t === 'VP8X' ? [1 + b.readUIntLE(o + 24, 3), 1 + b.readUIntLE(o + 27, 3)] : t === 'VP8L' ? [(b.readUInt32LE(o + 21) & 0x3fff) + 1, ((b.readUInt32LE(o + 21) >> 14) & 0x3fff) + 1] : [b.readUInt16LE(o + 26) & 0x3fff, b.readUInt16LE(o + 28) & 0x3fff]
    return [role.get(i) ?? 'colour', Math.max(w, h), w * h * 4 * 4 / 3] as [string, number, number] })
}

describe('LIFE room props (CC0, Poly Haven)', () => {
  it('every piece the code names ships, and every shipped piece is named', () => {
    const files = fs.readdirSync(DIR).filter(f => f.endsWith('.glb')).map(f => f.slice(0, -4)).sort()
    expect(files).toEqual(PROPS.flatMap(id => [id, id + '-m']).sort()) // and each has a phone's packed copy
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
  it('a piece is at most 500 KB and 6,000 triangles, its relief and roughness never over 512', () => {
    for (const id of PROPS) expect(fs.statSync(path.join(DIR, id + '.glb')).size, id).toBe(manifest.pieces.find(p => p.id === id)!.bytes)
    for (const p of manifest.pieces) { expect(p.bytes, p.id).toBeLessThan(500_000); expect(p.triangles, p.id).toBeLessThanOrEqual(6000) }
    for (const id of PROPS) for (const [role, px] of pictures(id)) if (role !== 'colour') expect(px, `${id} ${role}`).toBeLessThanOrEqual(512)
  })
  // the rooms are really built here, and what stands in each is counted (names in a source file say nothing: a loop is one name)
  it('a room makes the phone fetch at most 4 MB and draw at most 90,000 triangles, and everything near one door 6.5 MB and 170 MB of pictures', () => {
    const doc = (globalThis as {document?: unknown}).document
    const stub: unknown = new Proxy(function () {}, {get: (_t, k) => (k === Symbol.toPrimitive ? () => 0 : stub), apply: () => stub, set: () => true})
    ;(globalThis as {document?: unknown}).document = {createElement: () => ({width: 1, height: 1, getContext: () => stub})}
    try {
      const h = hoodLevel({id: 'hapoel-tel-aviv', skin: {}, cast: {}, given: {}, nights: {}, things: null, born: 1980} as never, 7).hood!, skin = {p: '#c8102e', s: '#ffffff', name: 'x'}
      const cost = (ids: string[]) => { const set = [...new Set(ids)].map(i => manifest.pieces.find(p => p.id === i)!)
        return {bytes: set.reduce((a, p) => a + p.bytes, 0), tris: ids.reduce((a, i) => a + manifest.pieces.find(p => p.id === i)!.triangles, 0), mb: set.reduce((a, p) => a + pictures(p.id).reduce((b, [, , cost]) => b + cost, 0), 0) / 1e6} }
      const base = {skin, lite: true, night: false, keep: <T,>(x: T) => x, std: (c: THREE.ColorRepresentation, o?: object) => new THREE.MeshStandardMaterial({color: c, ...o}), floor: (_k: unknown, m: unknown) => m, banned: () => false, sign: 'x', rnd: () => 0.5}
      let worst = 0
      for (const [year, age] of [[1975, 9], [1983, 9], [1990, 15], [1998, 30], [2004, 30], [2012, 30]] as const) {
        const rooms: [string, THREE.Scene][] = [], put = (name: string, fn: (scene: THREE.Scene) => unknown) => { const sc = new THREE.Scene(); fn(sc); sc.updateMatrixWorld(true); rooms.push([name, sc]) }
        put('home', scene => dressHome({...base, scene, plan: h.home!, year, age, look: placesLook('hapoel-tel-aviv' as never, year)} as never))
        put('school', scene => dressSchool({...base, scene, plan: h.yard!} as never))
        for (const id of ['club', 'fanlife'] as const) put('shop ' + id, scene => dressShop({...base, scene, plan: h.shops![id]} as never))
        for (const [id, plan] of Object.entries(h.venues ?? {})) put(id, scene => dressVenue({...base, scene, plan} as never))
        const all: {id: string; at: THREE.Vector3}[] = []
        for (const [name, sc] of rooms) { const c = cost(propsIn(sc)); expect(c.bytes, `${name} ${year}`).toBeLessThan(4_000_000); expect(c.tris, `${name} ${year}`).toBeLessThan(90_000)
          sc.traverse(o => { if (o.name.startsWith('prop:')) all.push({id: o.name.slice(5), at: o.getWorldPosition(new THREE.Vector3())}) }) }
        expect(all.length).toBeGreaterThan(60)
        for (const from of all) { const c = cost(all.filter(o => Math.hypot(o.at.x - from.at.x, o.at.z - from.at.z) <= WAKE).map(o => o.id)); worst = Math.max(worst, c.bytes)
          expect(c.bytes, `near ${from.id} ${year}`).toBeLessThan(6_500_000); expect(c.mb, `near ${from.id} ${year}`).toBeLessThan(170) }
      }
      expect(worst).toBeGreaterThan(1_000_000)
    } finally { (globalThis as {document?: unknown}).document = doc }
  }, 120_000)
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
      const m = g.children[0]!.children[0] as THREE.Mesh, draw = () => (m.onBeforeRender as unknown as (r: null, s: THREE.Scene) => void)(null, room)
      // the stage has not compiled it yet: it is drawn for a frame or two, then held; the stand-in must still be there
      let settled = false; room.userData.settled = () => settled
      draw(); expect(drawn.parent).toBe(room)
      settled = true
      draw(); expect(drawn.parent).toBeNull()
      draw() // once only
    } finally { setPropLoader(null) }
  })
  it('a piece of several materials waits for all of them', () => {
    const a = new THREE.MeshStandardMaterial(), b = new THREE.MeshStandardMaterial(), ma = new THREE.Mesh(new THREE.BoxGeometry(), a), mb = new THREE.Mesh(new THREE.BoxGeometry(), b)
    const scene = new THREE.Scene(), ok = new Set<THREE.Material>([a]); let n = 0
    scene.userData.settled = (m: THREE.Material) => ok.has(m)
    onceDrawn([ma, mb], () => n++)
    const draw = () => (ma.onBeforeRender as unknown as (r: null, s: THREE.Scene) => void)(null, scene)
    draw(); expect(n).toBe(0); ok.add(b); draw(); draw(); expect(n).toBe(1)
  })
  it('a street he only passes fetches nothing: a place asks for its things when he comes near, and once', () => {
    const asked: string[] = []
    setPropLoader(async id => { asked.push(id); return null })
    const scene = new THREE.Scene(), k = keepProps(scene)
    try {
      placeProp(scene, 'sofa', {x: 0, y: 0, z: 0}); placeProp(scene, 'stove', {x: WAKE * 3, y: 0, z: 0})
      expect(asked).toEqual([])
      k.near(5, 0); expect(asked).toEqual(['sofa'])
      k.near(5, 0); expect(asked).toEqual(['sofa'])
      k.near(WAKE * 3 - 4, 0); expect(asked).toEqual(['sofa', 'stove'])
      k.end(); placeProp(scene, 'bed', {x: 900, y: 0, z: 0}); expect(asked).toContain('bed')
    } finally { k.end(); setPropLoader(null) }
  })
  it('the stage says what has settled, looks for what is near, and lets go when it ends', () => {
    const stage = fs.readFileSync('lib/life/rush-render/stage.ts', 'utf8')
    expect(stage).toContain('scene.userData.settled = '); expect(stage).toContain('propKeep.near(sim.x, sim.z)'); expect(stage).toContain('propKeep.end()')
    // a person stays in the picture while his new clothes are compiled
    expect(stage).toMatch(/const shown = fresh\.filter\(o => o\.layers\.isEnabled\(0\) && !inPerson\(o\)\)/)
    // no pack takes its drawn things away on arrival
    for (const f of ['venue', 'district']) expect(fs.readFileSync(`lib/life/rush-render/look/${f}.ts`, 'utf8')).not.toMatch(/ready: \(\) => \{ for \(const b of/)
  })
})
