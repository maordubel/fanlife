import * as THREE from 'three'
import {describe, expect, it} from 'vitest'
import {COLD, MAN, coldKeeper, mayWait, putDown} from '@/lib/life/rush-render/look/cold'

/** a street of walls, one every 100 m, each with its own picture */
function street(n: number) {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 0.5, 0.1, 5000), me = {x: 0, z: 0}, card = new Set<THREE.Texture>(), log = {sent: 0, down: 0}
  const walls = Array.from({length: n}, (_, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(4, 4, 4), new THREE.MeshStandardMaterial({map: new THREE.Texture()})); m.position.set(0, 0, i * 100); m.updateMatrixWorld(); scene.add(m); return m })
  const map = (i: number) => (walls[i]!.material as THREE.MeshStandardMaterial).map!
  walls.forEach((_, i) => { card.add(map(i)); map(i).addEventListener('dispose', () => { card.delete(map(i)); log.down++ }) })
  const keeper = coldKeeper({scene, cam, me: () => me, pictures: (m, out) => { const t = (m as THREE.MeshStandardMaterial).map; if (t) out.push(t) }, onCard: t => card.has(t), send: t => { card.add(t); log.sent++ }, forget: () => undefined})
  /** he stands at the wall `i` for a while, looking down the street away from the rest */
  const stand = (i: number, from: number, sec: number, ahead = -1) => { me.z = i * 100; cam.position.set(0, 2, me.z - 5); cam.lookAt(0, 2, me.z + 50 * ahead); for (let t = 0; t < sec; t += 0.25) keeper.frame(from + t); return from + sec }
  return {walls, map, card, log, keeper, stand, cam, me}
}

describe('what the card puts down (rule life-phone-card)', () => {
  it('the longest unseen goes first, and never all at once', () => {
    const seen = new Map([['a', 0], ['b', 5], ['c', 40]])
    expect(putDown(seen, 41, 18, 24)).toEqual(['a', 'b'])
    expect(putDown(seen, 41, 18, 1)).toEqual(['a'])
  })
  it('a long walk holds what is round him, not the whole way he came', () => {
    const s = street(40); let t = 0
    for (let i = 0; i < 40; i++) t = s.stand(i, t, 6, 1)
    t = s.stand(39, t, COLD.rest + 6, 1)
    expect(s.card.has(s.map(39))).toBe(true)
    expect(s.card.size).toBeLessThan(8)
  })
  it('what he comes back to is on the card before the frame that shows it', () => {
    const s = street(6); const t = s.stand(0, 0, COLD.rest * 3)
    expect(s.card.has(s.map(5))).toBe(false)
    // a jump across town, between two looks
    s.me.z = 500; s.cam.position.set(0, 2, 480); s.cam.lookAt(0, 2, 520); s.keeper.frame(t + 0.1)
    expect(s.card.has(s.map(5))).toBe(true)
  })
  it('a far thing he is looking at stays', () => {
    const s = street(6); s.me.z = 0; s.cam.position.set(0, 2, -5); s.cam.lookAt(0, 2, 50)
    for (let t = 0; t < COLD.rest * 3; t += 0.5) s.keeper.frame(t)
    expect(s.log.down).toBe(0)
  })
  it('a far thing the lens leaves out holds no picture, and has it again the moment it is drawn', () => {
    const s = street(6); s.me.z = 0; s.cam.position.set(0, 2, -5); s.cam.lookAt(0, 2, 50); s.walls[4]!.layers.mask = 0; let t = 0
    for (; t < COLD.rest * 3; t += 0.5) s.keeper.frame(t)
    expect(s.card.has(s.map(4))).toBe(false); expect(s.card.has(s.map(5))).toBe(true)
    s.walls[4]!.layers.mask = 1; s.keeper.frame(t + 0.1); expect(s.card.has(s.map(4))).toBe(true)
  })
  it('a picture two things share stays while one of them is near', () => {
    const s = street(6); (s.walls[5]!.material as THREE.MeshStandardMaterial).map = s.map(0)
    s.stand(0, 0, COLD.rest * 3)
    expect(s.card.has(s.map(0))).toBe(true)
  })
  it('when a cut brings more than one picture may take, walls wait for the next one, and never a face without its coat', () => {
    for (const manFirst of [true, false]) for (const bytes of [1.5e6, 6e6]) {
      const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 0.5, 0.1, 5000), card = new Set<THREE.Texture>(), mat = () => new THREE.MeshStandardMaterial({map: new THREE.Texture()}); cam.position.set(0, 1, 0); cam.lookAt(0, 1, 50)
      const man = new THREE.Group(); man.position.set(0, 0, 12); for (const n of ['hair', 'coat', 'face', 'body']) { const m = new THREE.SkinnedMesh(new THREE.BoxGeometry(1, 2, 1), mat()); m.name = n; m.frustumCulled = false; man.add(m) }
      const walls = [0, 1].map(i => { const m = new THREE.Mesh(new THREE.BoxGeometry(4, 4, 4), mat()); m.name = `wall ${i}`; m.position.set(i * 3 - 1.5, 0, 16); return m }), all = manFirst ? [man, ...walls] : [...walls, man]; scene.add(...all); scene.updateMatrixWorld(true)
      scene.traverse(o => { const t = ((o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined)?.map; if (t) { card.add(t); t.addEventListener('dispose', () => card.delete(t)) } })
      const k = coldKeeper({scene, cam, me: () => ({x: 0, z: 900}), pictures: (m, out) => { out.push((m as THREE.MeshStandardMaterial).map!) }, onCard: t => card.has(t), send: t => { card.add(t) }, forget: () => undefined})
      // another street for a while: nothing of this one is drawn, and all of it is put down
      for (const o of all) o.visible = false; cam.position.z = 900; cam.lookAt(0, 1, 950); for (let t = 0; t < COLD.rest * 3; t += 0.25) k.frame(t); expect(card.size).toBe(0)
      for (const o of all) o.visible = true; cam.position.z = 0; cam.lookAt(0, 1, 50); const wait = k.frame(COLD.rest * 3 + 0.1, {bytes, of: () => (0.62e6 * 3)}), out = mayWait(wait, [man])
      expect(wait.length, `${manFirst} ${bytes}`).toBeGreaterThan(0); expect(out.every(o => o.name.startsWith('wall')), `${manFirst} ${bytes}`).toBe(true); expect(out).toHaveLength(wait.filter(o => o.name.startsWith('wall')).length)
    }
    const alone = new THREE.Mesh(); expect(mayWait([alone], [])).toEqual([alone])
  })
  it('a person is asked for by where he stands, many of one thing by the nearest of them and its own width', () => {
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 0.5, 0.1, 5000), got = new Map<THREE.Texture, {w: number; far: number; span: number}>(); cam.position.set(0, 0, 0); cam.lookAt(0, 0, 50)
    const mat = () => new THREE.MeshStandardMaterial({map: new THREE.Texture()})
    const benches = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 8), mat(), 3), at = new THREE.Matrix4(); [30, 60, 2000].forEach((z, i) => benches.setMatrixAt(i, at.makeTranslation(0, 0, z))); benches.frustumCulled = false; scene.add(benches)
    const man = new THREE.SkinnedMesh(new THREE.BoxGeometry(1, 2, 1), mat()); man.frustumCulled = false; man.position.set(0, 0, 41.5); scene.add(man); scene.updateMatrixWorld(true)
    const k = coldKeeper({scene, cam, me: () => ({x: 0, z: 0}), pictures: (m, out) => { out.push((m as THREE.MeshStandardMaterial).map!) }, onCard: () => false, send: () => undefined, forget: () => undefined, ask: (t, w, far, span) => got.set(t, {w, far, span})})
    k.look(0)
    const b = got.get((benches.material as THREE.MeshStandardMaterial).map!)!, p = got.get((man.material as THREE.MeshStandardMaterial).map!)!
    // (a cut of the lens asks for one thing by itself, and at the same size: its picture is never sent whole first, 29.12.2026)
    const all = got.get((man.material as THREE.MeshStandardMaterial).map!)!; got.clear(); k.want(man); expect(got.get((man.material as THREE.MeshStandardMaterial).map!)).toEqual(all); expect(got.size).toBe(1); k.look(1)
    expect(b.w).toBeCloseTo(2, 1); expect(b.far).toBeCloseTo(29, 1); expect(p.far).toBeCloseTo(40, 1); expect(p.w).toBe(MAN)
  })
  it('out of a film into his own street: the other place is put down at once, and nothing of the new one goes up in that breath', () => {
    const s = street(6), t = s.stand(0, 0, COLD.rest * 3); expect(s.card.has(s.map(0))).toBe(true); expect(s.card.has(s.map(5))).toBe(false)
    s.me.z = 500; s.cam.position.set(0, 2, 480); s.cam.lookAt(0, 2, 520); const sent = s.log.sent
    s.keeper.tidy(t + 0.1, 0, true)
    expect(s.card.has(s.map(0))).toBe(false); expect(s.log.sent).toBe(sent); expect(s.keeper.due()).toContain(s.map(5))
    // and it has what it shows the moment the street goes on
    s.keeper.frame(t + 0.2); expect(s.card.has(s.map(5))).toBe(true)
  })
  it('a body nobody sees any more puts down the sheet of its bones, and one that is seen keeps it', () => {
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 0.5, 0.1, 5000), body = () => { const m = new THREE.SkinnedMesh(new THREE.BoxGeometry(1, 2, 1), new THREE.MeshStandardMaterial()), b = new THREE.Bone(); m.add(b); m.bind(new THREE.Skeleton([b])); m.frustumCulled = false; m.skeleton.computeBoneTexture(); scene.add(m); return m }
    const near = body(), gone = body(), hidden = body(); scene.updateMatrixWorld(true); hidden.visible = false
    const k = coldKeeper({scene, cam, me: () => ({x: 0, z: 0}), pictures: () => undefined, onCard: () => false, send: () => undefined, forget: () => undefined}); k.look(0); scene.remove(gone)
    for (let t = 1; t < COLD.rest + 4; t++) k.look(t)
    expect(near.skeleton.boneTexture).not.toBeNull(); expect(gone.skeleton.boneTexture).toBeNull(); expect(hidden.skeleton.boneTexture).toBeNull()
  })
})
