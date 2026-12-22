/**
 * The phone's whole in-game frame (22.12.2026): main drew 700 to 1,030 calls and 0.82M to 1.03M triangles on a phone in
 * the real city, against a budget of under 500 and 600k. The streets alone already passed (life-street-weight); the
 * rest was the people, the cars and the full city round the district. These hold the fixes: a far person is the far body
 * (one packed draw), the cars and the scanned chairs are drawn only where the lens can see them, the full city is cut
 * into squares the frustum can drop, and the bench gates the whole frame (streets + full city + people) in CI.
 */
import {describe, expect, it} from 'vitest'
import {readFileSync} from 'node:fs'
import * as THREE from 'three'
import {FAR_BODY, FAR_BODY_H, farBodies, farBodyGeometry} from '@/lib/life/rush-render/human/farBody'
import {SKIN_TIER} from '@/lib/life/rush-render/human/skinTier'
import {createTroupe} from '@/lib/life/rush-render/human/human'
import {standWide, WIDE_TRIS} from '@/lib/life/rush-render/look/wideCity'
import {decodeWide, type WideRaw} from '@/lib/life/hood/district/wide'
import {centred} from '@/lib/life/hood/district/level'
import type {District} from '@/lib/life/hood/district/build'

const src = (p: string) => readFileSync(p, 'utf8')
const tris = (g: THREE.BufferGeometry) => (g.index ? g.index.count : g.attributes.position!.count) / 3

describe('a far person is the far body: one packed draw', () => {
  it('the far body is about a hundred triangles, standing at his height', () => {
    const g = farBodyGeometry()
    expect(tris(g)).toBeLessThanOrEqual(120)
    g.computeBoundingBox(); expect(g.boundingBox!.max.y).toBeCloseTo(FAR_BODY_H, 1)
  })
  it('the pool packs whoever is put (count), never a slot scaled to nothing, and says when it is full', () => {
    const pool = farBodies(3), red = new THREE.Color('#c8102e'), m = new THREE.Matrix4(), s = new THREE.Vector3()
    pool.begin()
    expect(pool.put('a', 0, 0, 30, 0, 1.76, red)).toBe(true)
    expect(pool.put('b', 1, 0, 31, 1, 1.6, red)).toBe(true)
    pool.end()
    expect(pool.mesh.count).toBe(2)
    for (let i = 0; i < pool.mesh.count; i++) { pool.mesh.getMatrixAt(i, m); s.setFromMatrixScale(m); expect(s.x).toBeGreaterThan(0.5) }
    pool.begin(); for (const k of ['a', 'b', 'c']) pool.put(k, 0, 0, 0, 0, 1.7, red)
    expect(pool.put('d', 0, 0, 0, 0, 1.7, red)).toBe(false)
    pool.end(); expect(pool.mesh.count).toBe(3)
    pool.begin(); pool.end(); expect(pool.mesh.count).toBe(0) // nobody far: no draw at all (three skips a count of 0)
    pool.dispose()
  })
  it('a phone hands the skinned body back before the far body takes over, and the far body starts near 25 m', () => {
    expect(FAR_BODY.lite).toBeLessThanOrEqual(25)
    expect(SKIN_TIER.lite.enter).toBeLessThan(FAR_BODY.lite)
    expect(SKIN_TIER.lite.exit).toBeGreaterThan(SKIN_TIER.lite.enter)
  })
  it('the troupe draws its far people in its one far mesh; the near ones keep their own bodies', () => {
    const troupe = createTroupe({max: 8, lite: true})
    const scene = new THREE.Scene(); scene.add(troupe.shadows, troupe.far)
    const box = () => { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.7, 0.3), new THREE.MeshBasicMaterial())); return g }
    const figs = Array.from({length: 12}, (_, k) => { const f = troupe.make('father', {top: '#2a2d36', height: 1.76, rank: 2, seed: k}, box); f.position.set(0, 0, 4 + k * 5); scene.add(f); return f })
    scene.updateMatrixWorld(true)
    const eye = new THREE.Vector3(0, 1.6, 0)
    troupe.update(eye)
    const far = figs.filter(f => f.position.z > FAR_BODY.lite + 1).length
    expect(troupe.far.count).toBe(far)
    expect(troupe.count().far).toBe(far)
    troupe.dispose()
  })
  it('on a phone a skinned body behind the lens is not drawn (its meshes are never frustum-culled by three)', () => {
    const h = src('lib/life/rush-render/human/human.ts')
    expect(h).toMatch(/const lensCut = x\.lite && !!cam/)
    expect(h).toMatch(/!lensF\.intersectsSphere\(sb\)/)
  })
  it('the stage puts its plain people past FAR_BODY into the far body, and draws nobody behind the lens or past the haze', () => {
    const stage = src('lib/life/rush-render/stage.ts')
    expect(stage).toMatch(/scene\.add\(troupe\.shadows, troupe\.far\)/)
    expect(stage).toMatch(/plainFar\.put\(i,/)
    expect(stage).toMatch(/f2 > lensFar2 \|\| !inPicture\(p\.x, 0\.9, p\.z, 2\.4\)\)\) continue/)
    expect(stage).toMatch(/d2 < carFar2 && inPicture\(x, 1, z, 5\)/)
  })
})

describe('the cars are packed: only what the lens can see is drawn', () => {
  const stage = src('lib/life/rush-render/stage.ts')
  it('no car is parked out of the town and no police bar is scaled to nothing', () => {
    expect(stage).not.toMatch(/placeCar\(famIx, 0, 1e5/)
    expect(stage).not.toMatch(/police \? 0\.3 : 0, police \? 0\.16 : 0/)
  })
  it('the instances are counted each frame (body, head, tail, bars) from the cars the lens sees', () => {
    expect(stage).toMatch(/const carSeen = /)
    expect(stage).toMatch(/cars\.body\.count = carN/)
    expect(stage).toMatch(/cars\.bar\.count = barN/)
  })
  it('the era\'s parked boxes are not laid over the real city (it parks its own decade\'s cars)', () => {
    expect(src('lib/life/rush-render/era.ts')).toMatch(/!hood\.city/)
  })
})

describe('the full city is squares the frustum drops, never in the wet road', () => {
  for (const club of ['hapoel-tel-aviv', 'panathinaikos']) it(club, () => {
    const d = centred(JSON.parse(src(`public/life/city/${club}.json`)) as District), w = decodeWide(JSON.parse(src(`public/life/city/${club}.wide.json`)) as WideRaw)
    const r = standWide({group: new THREE.Group(), district: d, lite: true, banned: () => false}, w)
    const walls = r.meshes.filter(m => m.name === 'wide-city')
    expect(walls.length).toBeGreaterThan(3)
    expect(r.triangles).toBeLessThanOrEqual(WIDE_TRIS.lite)
    for (const m of r.meshes) { expect(m.userData.noMirror).toBe(true); expect(m.geometry.boundingSphere).toBeTruthy() }
    for (const m of r.meshes) { m.geometry.dispose(); (m.material as THREE.Material).dispose() }
  })
  it('the stage keeps the full city and the far bodies out of the mirror pass', () => {
    const stage = src('lib/life/rush-render/stage.ts')
    expect(stage).toMatch(/c\.userData\.noMirror && c\.name\.startsWith\('wide-'\)/)
    expect(stage).toMatch(/\[plainFar\?\.mesh, troupe\?\.far\]/)
  })
})

describe('a small scanned prop leaves the lens with the street\'s small things', () => {
  it('its copies are cut into cells that carry the small-thing distance', () => {
    const s = src('lib/life/rush-render/look/scans.ts')
    expect(s).toMatch(/if \(small\) im\.userData\.detail = Math\.max\(0\.4, rad\)/)
    expect(s).toMatch(/SCAN_CELL = 96/)
  })
})

describe('the bench gates the whole frame', () => {
  it('BENCH_FRAME adds the full city and the people, and the budget holds the route and the gates', () => {
    const entry = src('scripts/life/city/bench/entry.ts'), bench = src('scripts/life/city/bench.mjs'), ci = src('.github/workflows/life-city-bench.yml')
    expect(entry).toMatch(/if \(o\.frame\) \{/)
    expect(entry).toMatch(/standWide\(/)
    expect(entry).toMatch(/createTroupe\(/)
    expect(bench).toMatch(/process\.env\.BENCH_FRAME === '1'/)
    expect(bench).toMatch(/frame && v\.startsWith\('gate-'\)/)
    expect(bench).toMatch(/BENCH_MAX_CALLS \|\| 500/)
    expect(bench).toMatch(/BENCH_MAX_TRIANGLES \|\| 600000/)
    // the whole-frame step: lite, the phone's size, the frame, the budget
    const step = ci.slice(ci.indexOf('Phone budget, whole frame'))
    for (const k of [/BENCH_LITE: '1'/, /BENCH_FRAME: '1'/, /BENCH_SIZE: 390x844/, /BENCH_BUDGET: '1'/, /BENCH_VIEWS: route,gate/]) expect(step).toMatch(k)
    for (const p of ['lib/life/rush-render/human/**', 'lib/life/rush-render/look/wideCity.ts', 'lib/life/rush-render/stage.ts']) expect(ci).toContain(`'${p}'`)
  })
})
