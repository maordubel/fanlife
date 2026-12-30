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
import {bodyOrder, DOLL_TO, DOLL_WAIT, humanOf, isDrawn, NAMED_AFTER, NAMED_FURTHER} from '@/lib/life/rush-render/human/human'
import {footed} from '@/lib/life/rush-render/look/kitDress'
import {FAR_BODY, FAR_BODY_H, farBodies, farBodyGeometry} from '@/lib/life/rush-render/human/farBody'
import {SKIN_TIER} from '@/lib/life/rush-render/human/skinTier'
import {createTroupe, LOD_BODY} from '@/lib/life/rush-render/human/human'
import {bigReach, farReach, hazeOf, homePortal, keepsFar, rootFar} from '@/lib/life/rush-render/look/phoneCull'
import {cityDetail, fateOf, townCells, wholeSplit} from '@/lib/life/rush-render/look/district'
import {standWide, WIDE_TRIS} from '@/lib/life/rush-render/look/wideCity'
import {decodeWide, type WideRaw} from '@/lib/life/hood/district/wide'
import {centred} from '@/lib/life/hood/district/level'
import type {District} from '@/lib/life/hood/district/build'

const src = (p: string) => readFileSync(p, 'utf8')
const tris = (g: THREE.BufferGeometry) => (g.index ? g.index.count : g.attributes.position!.count) / 3

describe('a far person is the far body: one packed draw', () => {
  it('the far body is a rounded person under two hundred triangles, standing at his height', () => {
    const g = farBodyGeometry()
    expect(tris(g)).toBeLessThanOrEqual(200)
    g.computeBoundingBox(); expect(g.boundingBox!.max.y).toBeCloseTo(FAR_BODY_H, 1)
  })
  it('a far walker steps with the ground he covers and stands still when he stops', () => {
    const pool = farBodies(2), c = new THREE.Color('#fff'), a = pool.mesh.geometry.getAttribute('aStep')
    for (let i = 0; i < 60; i++) { pool.begin(); pool.put('walks', 0, 0, i * 0.04, 0, 1.7, c); pool.put('stands', 4, 0, 0, 0, 1.7, c); pool.end() }
    expect(a.getY(0)).toBeGreaterThan(0.3); expect(a.getY(1)).toBe(0); expect(a.getZ(0)).not.toBe(a.getZ(1))
    for (let i = 0; i < 60; i++) { pool.begin(); pool.put('walks', 0, 0, 3, 0, 1.7, c); pool.end() }
    expect(a.getY(0)).toBeLessThan(0.01); pool.dispose()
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
  it('somebody of the story keeps his own body and clothes to the far end of his street, and costs no more for it', () => {
    expect(SKIN_TIER.lite.enter + NAMED_FURTHER).toBeGreaterThanOrEqual(40)
    const troupe = createTroupe({max: 8, lite: true}), scene = new THREE.Scene(); scene.add(troupe.shadows, troupe.far)
    const box = () => { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.7, 0.3), new THREE.MeshBasicMaterial())); return g }
    const man = (z: number, rank: number, body = true) => { const f = troupe.make('father', {top: '#2a2d36', height: 1.76, rank, seed: z + 99}, box); f.position.set(0, 0, z); scene.add(f)
      const h = humanOf(f)!; if (body) { h.model = new THREE.Group() as never; h.lod = new THREE.Group() as never } return h }
    const hero = man(-3, 0), near = man(-6, 1), mid = man(-16, 1), far = man(-38, 1), behind = man(15, 1), passer = man(-30, 2), late = man(-17, 1, false)
    const crowd = Array.from({length: 12}, (_, k) => man(-18 - k * 0.1, 1))
    const cam = new THREE.PerspectiveCamera(50, 0.5, 0.1, 200); cam.position.set(0, 1.6, 0); cam.updateMatrixWorld(true); scene.updateMatrixWorld(true)
    for (const h of crowd) h.root.visible = false
    troupe.update(cam.position, null, undefined, cam)
    expect(far.skinned).toBe(true); expect(passer.skinned).toBe(false)
    expect([near.model!.visible, near.lod!.visible]).toEqual([true, false])                 // close: himself
    for (const h of [mid, far]) expect([h.model!.visible, h.lod!.visible]).toEqual([false, true]) // further: his light body
    expect([behind.model!.visible, behind.lod!.visible]).toEqual([false, false])            // behind the lens: nothing
    expect(late.farOn).toBe(true); expect(late.classic?.visible ?? false).toBe(false)         // his body is not here yet: never the doll
    // a dozen people of the story never take the player's own body
    for (const h of crowd) h.root.visible = true
    troupe.update(cam.position, null, undefined, cam)
    expect(hero.skinned).toBe(true); expect(near.skinned).toBe(true)
    expect([bodyOrder(-1, false), bodyOrder(5, false), bodyOrder(29, true), bodyOrder(13, false)]).toEqual([-1, 5, NAMED_AFTER + 0.029, 13]) // the order of dressing
    // the nearest eight are behind the boy: Dad ahead still has his own body, and they get theirs when the lens turns
    for (const h of [near, mid, passer, late, ...crowd]) h.root.visible = false
    far.tierAt = undefined // (the half second he keeps what he has is over)
    const back = Array.from({length: 9}, (_, k) => man(7 + k * 0.5, 2)); scene.updateMatrixWorld(true)
    troupe.update(cam.position, null, undefined, cam)
    expect(far.skinned).toBe(true); expect(far.lod!.visible).toBe(true)
    cam.rotation.y = Math.PI; cam.updateMatrixWorld(true); troupe.update(cam.position, null, undefined, cam)
    expect(back.slice(0, 7).every(h => h.skinned)).toBe(true)
    for (const h of [hero, near, mid, far, behind, passer, ...crowd, ...back]) { h.model = null as never; h.lod = null as never }
    troupe.dispose()
  })
  it('in a crowd the bodies go to who is in the picture, and the next few wear a light one', () => {
    const troupe = createTroupe({max: 8, lite: true}), scene = new THREE.Scene(); scene.add(troupe.shadows, troupe.far)
    const man = (x: number, z: number, rank = 3) => { const f = troupe.make('father', {top: '#2a2d36', height: 1.76, rank, seed: 7}, () => new THREE.Group()); f.position.set(x, 0, z); scene.add(f)
      const h = humanOf(f)!; h.model = new THREE.Group() as never; h.lod = new THREE.Group() as never; return h }
    const hero = man(0, -4, 0), back = Array.from({length: 7}, (_, k) => man((k - 3) * 0.6, 2)), front = Array.from({length: 11}, (_, k) => man((k % 3 - 1) * 0.7, -6 - k * 0.4))
    const cam = new THREE.PerspectiveCamera(50, 0.5, 0.1, 200); cam.position.set(0, 1.6, 0); cam.updateMatrixWorld(true); scene.updateMatrixWorld(true)
    troupe.update(cam.position, null, undefined, cam)
    expect(front.map(h => h.model!.visible)).toEqual(front.map((_, k) => k < 7))              // the seven nearest in the picture: whole
    expect(front.map(h => h.lod!.visible)).toEqual(front.map((_, k) => k >= 7))               // the four after them: light, never the doll
    expect(back.every(h => !h.model!.visible && !h.lod!.visible)).toBe(true)
    cam.rotation.y = Math.PI; cam.updateMatrixWorld(true); troupe.update(cam.position, null, undefined, cam)
    expect(back.slice(1, 6).every(h => h.model!.visible)).toBe(true)                          // the lens turns: at once
    for (const h of [hero, ...back, ...front]) { h.model = null as never; h.lod = null as never }
    troupe.dispose()
  })
  it('a far person keeps the trousers, skin and hair he has up close', () => {
    const pool = farBodies(2), c = new THREE.Color('#fff'), a = pool.mesh.geometry.getAttribute('aWear'), look = {pants: '#ff0000', skin: '#00ff00', hair: '#0000ff'}
    pool.begin(); pool.put('a', 0, 0, 30, 0, 1.76, c, look); pool.put('b', 1, 0, 30, 0, 1.76, c); pool.end()
    expect([a.getX(0), a.getY(0), a.getZ(0)]).toEqual([0xff0000, 0x00ff00, 0x0000ff])
    expect(a.getX(1)).toBeGreaterThan(0); expect(a.getY(1)).toBeGreaterThan(0)
    pool.dispose()
  })
  it('a lamp stands on its foot', () => {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0.62, 0, 0, 0.8, 0, 0, 6.1, 0]), 3))
    const y = footed(g).getAttribute('position'); expect([y.getY(0), y.getY(1), y.getY(2)].map(v => +v.toFixed(2))).toEqual([0.62, 0.58, 6.1])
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
    // (their skinned bodies are not here yet: past DOLL_TO metres nobody is a jointed doll)
    // (and whoever stands close waits a few seconds for his own body before a doll is shown there, DOLL_WAIT)
    const far = figs.filter(f => f.position.distanceTo(eye) > Math.max(DOLL_TO, DOLL_WAIT.near)).length; expect(far).toBeGreaterThan(8); expect(DOLL_TO).toBeLessThanOrEqual(3)
    expect(troupe.far.count).toBe(far)
    expect(troupe.count().far).toBe(far)
    // whoever has a body of his own is not drawn a second time by the instanced crowd (a doll stood round every man at the gate)
    expect(figs.filter(f => isDrawn(f)).length).toBe(far); expect(src('lib/life/rush-render/stage.ts')).toMatch(/return isDrawn\(f\)/)
    troupe.dispose()
  })
  it('on a phone a skinned body behind the lens is not drawn (its meshes are never frustum-culled by three)', () => {
    const h = src('lib/life/rush-render/human/human.ts')
    expect(h).toMatch(/const lensCut = x\.lite && !!cam/)
    expect(h).toMatch(/!lensF\.intersectsSphere\(sb\)/)
  })
  it('the stage puts its plain people past FAR_BODY into the far body, and draws nobody behind the lens or past the haze', () => {
    const stage = src('lib/life/rush-render/stage.ts')
    expect(stage).toMatch(/if \(troupe && lite\) scene\.add\(troupe\.far\)/)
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
    expect(stage).toMatch(/const drawn = fleet\(\) \? 0 : carN; cars\.body\.count = cars\.cab\.count = drawn/) // none once the real cars are in
    expect(stage).toMatch(/cars\.bar\.count = barN/)
  })
  it('no drawn box stands for a parked car: the era gives the places, the real fleet parks there', () => {
    const era = src('lib/life/rush-render/era.ts')
    expect(era).toMatch(/if \(!hood\.city\) for \(let z = -20/); expect(era).toMatch(/userData\.kerbCars = kerb/); expect(era).not.toMatch(/era-cars/)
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

describe('the second round (22.12.2026): what still could not be seen, and the near cast lighter at a distance', () => {
  it('the flat is drawn from the street only where its open doorway shows it, and whole from inside', () => {
    const home = new THREE.Group(), box = new THREE.BoxGeometry(1, 1, 1), mat = new THREE.MeshBasicMaterial()
    // the facade is x = 0, the flat at x < 0; the doorway is z -0.6..0.6, 0..2.3 m high
    const hall = new THREE.Mesh(box, mat); hall.position.set(-2, 1, 0)
    const corner = new THREE.Mesh(box, mat); corner.position.set(-3, 1, -6)
    const frame = new THREE.Mesh(box, mat); frame.position.set(0, 1, 1)
    home.add(hall, corner, frame)
    const door = homePortal(home, {wallX: 0, z0: -0.6, z1: 0.6, y0: 0, y1: 2.3})
    door.update(new THREE.Vector3(6, 1.6, 0), false)
    expect([hall.layers.mask, corner.layers.mask, frame.layers.mask]).toEqual([1, 0, 1])
    door.update(new THREE.Vector3(6, 1.6, 0), true)            // in the flat or a film: all of it
    expect([hall.layers.mask, corner.layers.mask, frame.layers.mask]).toEqual([1, 1, 1])
    door.update(new THREE.Vector3(0.02, 1.6, 0), false)        // in the doorway: all of it
    expect(door.culled()).toBe(0)
  })
  it('a loose piece leaves only where it is a speck, a big one past the haze, and comes back', () => {
    const scene = new THREE.Scene(), mat = new THREE.MeshBasicMaterial()
    scene.fog = new THREE.FogExp2('#ffffff', 0.0026)
    const crate = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat); crate.position.set(0, 0, -300)
    const shell = new THREE.Mesh(new THREE.BoxGeometry(14, 6, 14), mat); shell.position.set(0, 0, -1200)
    const sky = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat); sky.position.set(0, 0, -2000); sky.renderOrder = -100
    const crowd = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, 2); crowd.name = 'people-far'; crowd.position.set(0, 0, -900)
    scene.add(crate, shell, sky, crowd); scene.updateMatrixWorld(true)
    const far = rootFar(scene), eye = new THREE.Vector3()
    far.update(eye)
    expect(farReach(0.87)).toBeGreaterThan(200)                       // a crate 95 m off is never cut (review of #898)
    expect(farReach(0.87)).toBeLessThan(300)
    expect([crate.layers.mask, shell.layers.mask, sky.layers.mask, crowd.layers.mask]).toEqual([0, 0, 1, 1])
    expect(bigReach(10.3, hazeOf(scene.fog))).toBe(hazeOf(scene.fog))
    eye.set(0, 0, -400); far.update(eye)
    expect([crate.layers.mask, shell.layers.mask]).toEqual([1, 1])
  })
  it('a town front heavy for its size has a coarse shape past NEAR, in cells fine enough that only the near ones are full', () => {
    const G = new THREE.Group(), fg = new THREE.Group(); G.add(fg)
    const pot = new THREE.InstancedMesh(new THREE.SphereGeometry(0.3, 16, 10), new THREE.MeshStandardMaterial(), 3), m = new THREE.Matrix4()
    ;[0, 40, 80].forEach((x, i) => pot.setMatrixAt(i, m.makeTranslation(x, 1, 5)))
    fg.add(pot)
    townCells(G, fg, <T,>(o: T) => o, true)
    const full = G.children.filter(o => (o as THREE.InstancedMesh).isInstancedMesh && o.userData.lod) as THREE.InstancedMesh[]
    expect(full.length).toBe(3)                                       // 32 m cells
    for (const c of full) { expect(c.userData.lodNear).toBe(true); expect(fateOf(c)).toBe('small'); expect(tris((c.userData.lod as THREE.InstancedMesh).geometry)).toBeLessThan(tris(c.geometry) * 0.6) }
    const cull = cityDetail(G, true), drawn = (o: THREE.Object3D) => o.layers.isEnabled(0)
    cull({x: 0, z: 0})
    expect(full.map(c => [drawn(c), drawn(c.userData.lod as THREE.Object3D)])).toEqual([[true, false], [false, true], [false, false]])
    expect(wholeSplit(G)).toEqual([])
  })
  it('a skinned person past LOD_BODY on a phone is his light body on his own bones; the player and the near keep the full one', () => {
    expect(LOD_BODY).toBeGreaterThanOrEqual(12); expect(LOD_BODY).toBeLessThan(SKIN_TIER.lite.enter)
    const h = src('lib/life/rush-render/human/human.ts')
    expect(h).toMatch(/if \(x\.lite && \(o\.rank \?\? 2\) > 0\) lightBody\(h, a, model\)/)
    expect(h).toMatch(/new THREE\.Skeleton\(bones/)
    expect(h).toMatch(/h\.model\.visible = shown && !\(h\.lod && h\.lodOn\)/)
    expect(src('lib/life/rush-render/human/kit.ts')).toMatch(/export function loadLodBody/)
  })
  it('the stage runs both culls on a phone only, by the camera layer', () => {
    const s = src('lib/life/rush-render/stage.ts')
    expect(s).toMatch(/if \(lite\) \{\n\s+const hmP = level\.hood\?\.home/)
    expect(s).toMatch(/looseFar\.update\(cam\.position\)/)
    expect(src('lib/life/rush-render/look/phoneCull.ts')).not.toMatch(/\.visible = |setScalar\(0\)|scale\.set\(0/)
  })
})

describe('a desk is drawn as it was on main (review of #898): every cut above is a phone\'s', () => {
  const box = () => { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.7, 0.3), new THREE.MeshBasicMaterial())); return g }
  it('no far body on a desk: the troupe draws nobody in its far mesh, however far', () => {
    const troupe = createTroupe({max: 8, lite: false}), scene = new THREE.Scene(); scene.add(troupe.shadows)
    for (let k = 0; k < 12; k++) { const f = troupe.make('father', {top: '#2a2d36', height: 1.76, rank: 2, seed: k}, box); f.position.set(0, 0, 4 + k * 12); scene.add(f) }
    scene.updateMatrixWorld(true); troupe.update(new THREE.Vector3(0, 1.6, 0))
    expect(troupe.far.count).toBe(0)
    const h = src('lib/life/rush-render/human/human.ts'), stage = src('lib/life/rush-render/stage.ts')
    expect(h).toMatch(/farFrom = x\.lite \? FAR_BODY\.lite : Infinity/)
    expect(h).toMatch(/\(x\.lite \? mergeFar\(h\.fallback, c\) : null\) \?\? mergeFigure\(c\)/)
    // the street's plain people wear the far body on a desk too, but only past thirty metres, where nobody used to be drawn (28.12.2026)
    expect(stage).toMatch(/const plainFar = troupe \? farBodies\(N\) : null/)
    expect(stage).toMatch(/if \(plainFar && lite && p\.mode !== 'target'\)/)
    expect(stage).toMatch(/if \(plainFar && level\.hood && d2 < PEOPLE_FAR2 && [^\n]*inPicture/)
    expect(stage).toMatch(/const carSeen = \(x: number, z: number\) => \{ if \(!lite\) return true;/)
    troupe.dispose()
  })
  it('no coarse twin and no finer cells for a town front on a desk', () => {
    const G = new THREE.Group(), fg = new THREE.Group(); G.add(fg)
    const pot = new THREE.InstancedMesh(new THREE.SphereGeometry(0.3, 16, 10), new THREE.MeshStandardMaterial(), 3), m = new THREE.Matrix4()
    ;[0, 40, 80].forEach((x, i) => pot.setMatrixAt(i, m.makeTranslation(x, 1, 5)))
    fg.add(pot)
    expect(townCells(G, fg, <T,>(o: T) => o)).toBe(1)                  // the 192 m cell main had
    const cells = G.children.filter(o => (o as THREE.InstancedMesh).isInstancedMesh)
    expect(cells.length).toBe(1)
    expect(cells[0]!.userData.lod).toBeUndefined(); expect(cells[0]!.userData.lodNear).toBeUndefined()
    const d = src('lib/life/rush-render/look/district.ts'), sc = src('lib/life/rush-render/look/scans.ts')
    expect(d).toMatch(/const coarse = lite \? coarseOf\(im\.geometry\) : null/)
    expect(d).toMatch(/if \(lite\) batch\(G, keep, new THREE\.ConeGeometry/)
    expect(sc).toMatch(/small = !!x\.lite && r\.role === 'dress'/)
  })
  it('the full city on a desk is one mesh and stays in the wet road\'s mirror', () => {
    const club = 'hapoel-tel-aviv'
    const d = centred(JSON.parse(src(`public/life/city/${club}.json`)) as District), w = decodeWide(JSON.parse(src(`public/life/city/${club}.wide.json`)) as WideRaw)
    const r = standWide({group: new THREE.Group(), district: d, lite: false, banned: () => false}, w)
    expect(r.meshes.filter(m => m.name === 'wide-city').length).toBe(1)
    for (const m of r.meshes) expect(m.userData.noMirror).toBeUndefined()
    for (const m of r.meshes) { m.geometry.dispose(); (m.material as THREE.Material).dispose() }
    const stage = src('lib/life/rush-render/stage.ts')
    expect(stage).toMatch(/if \(districtDress && lite\) for \(const c of districtDress\.group\.children\)/)
    expect(stage).toMatch(/for \(const im of lite \? \[plainFar\?\.mesh, troupe\?\.far\] : \[plainFar\?\.mesh\]\)/)
  })
})

describe('a phone never cuts what the player steers by (review of #898)', () => {
  it('a marker (dayFixed), a no-fog light and a keepFar mesh stand at 2 km; a plain one of the same size is cut', () => {
    const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2('#ffffff', 0.0026)
    const at = (m: THREE.Mesh) => { m.position.set(0, 13, -2000); scene.add(m); return m }
    const beaconMat = new THREE.MeshBasicMaterial({transparent: true, depthWrite: false, blending: THREE.AdditiveBlending}); beaconMat.userData.dayFixed = true
    const beacon = at(new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 26, 20, 1, true), beaconMat))
    const light = at(new THREE.Mesh(new THREE.BoxGeometry(12, 6, 1.2), new THREE.MeshBasicMaterial({fog: false})))
    const kept = at(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial())); kept.userData.keepFar = true
    const halo = at(new THREE.Mesh(new THREE.RingGeometry(1.15, 1.45, 40), new THREE.MeshBasicMaterial())); halo.userData.dayFixed = true
    const plain = at(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial()))
    scene.updateMatrixWorld(true)
    const far = rootFar(scene); far.update(new THREE.Vector3())
    expect([beacon, light, kept, halo].map(m => m.layers.mask)).toEqual([1, 1, 1, 1])
    expect(plain.layers.mask).toBe(0)
    expect([beacon, light, kept, halo].every(keepsFar)).toBe(true)
  })
  it('the stage marks its markers and whoever waits to talk keepFar, and passes again at once when the lens jumps', () => {
    const stage = src('lib/life/rush-render/stage.ts')
    expect(stage).toMatch(/const dayFix = \(o: THREE\.Object3D\) => o\.traverse\(c => \{ c\.userData\.keepFar = true;/)
    expect(stage).toMatch(/for \(const f of \[fig, \.\.\.extra\]\) f\.traverse\(c => \{ c\.userData\.keepFar = true \}\)/)
    expect(stage).toMatch(/farAt\.distanceToSquared\(cam\.position\) > 64/)
    expect(stage).toMatch(/homePortal\(homeObj,/)
    expect(stage).not.toMatch(/getObjectByName\('home'\); if \(hp\) flatPortal/)
  })
  it('a person the template draws within 12 m keeps his face on a phone (the small parts are near-only, packed by count)', () => {
    const stage = src('lib/life/rush-render/stage.ts')
    expect(stage).toMatch(/if \(nearOnly\[k\] && pf2 > NEAR_PARTS2\) return/)
    expect(stage).not.toMatch(/!\(troupe && lite && liteSkip\.has/)
  })
})
