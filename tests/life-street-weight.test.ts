/**
 * The real city's frame on a phone (21.12.2026: the walk was 1,793 draws and 1.03M triangles, the budget is under 500 and
 * 600k). The district's cells leave the lens by kind (look/district.ts cityDetail): small things near, a facade's trim and
 * a parked car farther, a tree never (it changes to its coarse shape). Layers, never `visible`; packed, never scaled away.
 * The bench (`BENCH_LITE=1 BENCH_BUDGET=1 npm run life:city-bench`) measures the real districts against the budget.
 */
import {describe, expect, it} from 'vitest'
import {readFileSync} from 'node:fs'
import * as THREE from 'three'
import {cityDetail, fateOf, shareFate, wholeSplit} from '@/lib/life/rush-render/look/district'

const cell = (x: number, z: number, ud: Record<string, unknown>) => {
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), 2)
  const m = new THREE.Matrix4()
  im.setMatrixAt(0, m.makeTranslation(x - 4, 0.5, z)); im.setMatrixAt(1, m.makeTranslation(x + 4, 0.5, z))
  im.computeBoundingSphere(); Object.assign(im.userData, ud); return im
}
const drawn = (o: THREE.Object3D) => o.layers.test(new THREE.Camera().layers)

describe('the district leaves the lens by kind (cityDetail)', () => {
  it('a small thing leaves past its distance and comes back, by layer only', () => {
    const G = new THREE.Group(), bin = cell(0, 0, {detail: 0.7}); G.add(bin)
    const cull = cityDetail(G, true)
    cull({x: 0, z: 20}); expect(drawn(bin)).toBe(true)
    cull({x: 0, z: 300}); expect(drawn(bin)).toBe(false)
    expect(bin.visible).toBe(true)
    cull({x: 0, z: 30}); expect(drawn(bin)).toBe(true)
  })

  it('a facade’s trim stays much farther than a bin, and a phone cuts both sooner than a desk', () => {
    const G = new THREE.Group(), bin = cell(0, 0, {detail: 0.7}), trim = cell(0, 0, {mid: true}); G.add(bin, trim)
    const phone = cityDetail(G, true)
    phone({x: 0, z: 200}); expect([drawn(bin), drawn(trim)]).toEqual([false, true])
    phone({x: 0, z: 900}); expect(drawn(trim)).toBe(false)
    const H = new THREE.Group(), deskBin = cell(0, 0, {detail: 0.7}); H.add(deskBin)
    const desk = cityDetail(H, false)
    desk({x: 0, z: 120}); expect(drawn(deskBin)).toBe(true)
  })

  it('a tree is never cut: past the near distance its coarse shape is drawn instead', () => {
    const G = new THREE.Group(), lo = cell(0, 0, {}), crown = cell(0, 0, {lod: lo, detail: 1.5})
    lo.layers.mask = 2; G.add(crown, lo)
    const cull = cityDetail(G, true)
    cull({x: 0, z: 10}); expect([drawn(crown), drawn(lo)]).toEqual([true, false])
    for (const z of [200, 1200]) { cull({x: 0, z}); expect([drawn(crown), drawn(lo)]).toEqual([false, true]) }
  })

  it('a piece that arrives later joins the list, even when it replaces a box one for one', () => {
    const G = new THREE.Group(), box = cell(0, 0, {detail: 0.6}); G.add(box)
    const cull = cityDetail(G, true)
    cull({x: 0, z: 0})
    const piece = cell(0, 0, {detail: 0.6}); box.removeFromParent(); G.add(piece)
    cull({x: 0, z: 500}); expect(drawn(piece)).toBe(false)
  })
  it('the stage leaves the cut to the dress (no second, visible-based cull)', () => {
    const stage = readFileSync('lib/life/rush-render/stage.ts', 'utf8')
    expect(stage).not.toMatch(/updateCityDetails|cityDetails/)
  })
})

describe('every part of one thing shares one fate (review of #884: a kiosk roof floated where its body had gone)', () => {
  it('a small part takes the trim’s fate when another part is big', () => {
    const body = cell(0, 0, {detail: 1.7}), window = cell(0, 0, {detail: 0.6}), roof = cell(0, 0, {mid: true})
    expect(shareFate([body, window, roof])).toBe('mid')
    expect([body, window, roof].map(fateOf)).toEqual(['mid', 'mid', 'mid'])
    const G = new THREE.Group(); G.add(body, window, roof); const cull = cityDetail(G, true)
    for (const z of [30, 120, 300, 900]) { cull({x: 0, z}); expect(new Set([body, window, roof].map(drawn)).size).toBe(1) }
  })
  it('a tree’s companions (painted ring, stake, fronds) are never cut while the tree stands', () => {
    const lo = cell(0, 0, {}), trunk = cell(0, 0, {lod: lo, detail: 1.6}), stake = cell(0, 0, {detail: 2})
    expect(shareFate([trunk, stake])).toBe('always')
    expect(fateOf(stake)).toBe('always')
  })
  it('all-small things stay small', () => {
    const a = cell(0, 0, {detail: 0.5}), b = cell(0, 0, {detail: 0.3})
    expect(shareFate([a, b])).toBe('small')
  })
  it('the bench names a thing whose parts were split', () => {
    const G = new THREE.Group(), roof = cell(0, 0, {mid: true, whole: 7}), body = cell(0, 0, {detail: 1, whole: 7})
    roof.name = 'district-kiosk'; G.add(roof, body)
    expect(wholeSplit(G)).toEqual(['district-kiosk: mid + small'])
    shareFate([roof, body]); expect(wholeSplit(G)).toEqual([])
  })
  it('the kiosk, the shelter, the car, the globe lamp and the shop front are each laid as one thing', () => {
    const src = readFileSync('lib/life/rush-render/look/district.ts', 'utf8')
    const inWhole = (needle: string) => { const at = src.indexOf(needle); expect(at, needle).toBeGreaterThan(0); const open = src.lastIndexOf('whole(() => {', at), close = src.indexOf('\n  })', open); expect(open, needle).toBeGreaterThan(0); expect(close, needle).toBeGreaterThan(at) }
    for (const n of ["kBody, !lite, 'district-kiosk'", 'kRoof)', "stools, false, 'district-kiosk-stools'", "roofs, !lite, 'district-bus-shelter'", 'signs)',
      "gPoles, false, 'district-globe-lamp'", 'globes)', "shops, false, 'district-shopfront'", "'district-car-contact'", 'kroof)', 'caps)', "'district-trolley-wires'"]) inWhole(n)
  })
})

describe('the district is laid for the budget (source)', () => {
  const src = readFileSync('lib/life/rush-render/look/district.ts', 'utf8')
  it('the dress hands its cull to the game every frame, from the player', () => {
    expect(src).toMatch(/if \(player\) cull\(player\)/)
  })
  it('the colours of one kind are one batch (awnings, cars, balconies), not one each', () => {
    expect(src).not.toMatch(/awn\.forEach\(\(list, i\) => batch/)
    expect(src).not.toMatch(/bodies\.forEach\(\(list, i\) =>/)
    expect(src).toMatch(/setColorAt/)
  })
  it('no instance is hidden by a zero scale', () => {
    expect(src).not.toMatch(/makeScale\(0, ?0, ?0\)|\.set\(0, ?0, ?0\)\)\s*\)/)
  })
  it('the bench fails past the phone budget, and CI runs it on the walk', () => {
    const bench = readFileSync('scripts/life/city/bench.mjs', 'utf8'), ci = readFileSync('.github/workflows/life-city-bench.yml', 'utf8')
    expect(bench).toMatch(/BENCH_MAX_CALLS \|\| 500/)
    expect(bench).toMatch(/BENCH_MAX_TRIANGLES \|\| 600000/)
    expect(ci).toMatch(/BENCH_BUDGET: '1'/)
    expect(ci).toMatch(/BENCH_LITE: '1'/)
  })
})
