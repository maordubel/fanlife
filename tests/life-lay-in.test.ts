import {readFileSync} from 'node:fs'
import * as THREE from 'three'
import {describe, expect, it} from 'vitest'
import {breathe, layIn, PORTION, portions, weigh} from '@/lib/life/rush-render/look/layIn'

const gl = (o: {lost?: boolean; after?: number} = {}) => { let asked = 0; return {SYNC_GPU_COMMANDS_COMPLETE: 1, SYNC_STATUS: 2, SIGNALED: 3, fenceSync: () => ({}), flush() {}, deleteSync() {}, isContextLost: () => !!o.lost, getSyncParameter: () => (++asked > (o.after ?? 0) ? 3 : 0)} as unknown as WebGL2RenderingContext }
/** a street of boxes, and a card that writes down what each draw was given */
function street(n: number, points = 9000) {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, 0.1, 500), draws: THREE.Object3D[][] = []
  const all = Array.from({length: n}, (_, i) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(points * 3), 3)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1)
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial()); m.position.set(0, 0, i % 5 === 4 ? 40 : -10); m.updateMatrixWorld(true); scene.add(m); return m })
  const card = gl(), renderer = {getContext: () => card, getRenderTarget: () => null, setRenderTarget() {}, render: () => { const d: THREE.Object3D[] = []; scene.traverseVisible(o => { if ((o as THREE.Mesh).geometry && o.layers.test(cam.layers)) d.push(o) }); draws.push(d) }} as unknown as THREE.WebGLRenderer
  const lay = layIn({renderer, scene, cam, target: () => new THREE.WebGLRenderTarget(4, 4), frame: () => Promise.resolve()})
  return {all, draws, lay, renderer, scene, cam}
}

describe('LIFE · the street is handed to a phone’s card in portions (28.12.2026)', () => {
  it('no portion is heavier than its measure, and nothing is left out or turned round', () => {
    const list = Array.from({length: 97}, (_, i) => (i * 7919) % 900_000), out = portions(list, x => x)
    expect(out.flat()).toEqual(list)
    for (const p of out) { expect(p.length).toBeLessThanOrEqual(PORTION.things); expect(p.length === 1 || p.reduce((a, b) => a + b, 0) <= PORTION.bytes).toBe(true) }
    expect(portions([9e6, 1], x => x)).toEqual([[9e6], [1]])
  })
  it('every thing in his lens is drawn exactly once, and the street is as it was', async () => {
    const {all, draws, lay} = street(60), inLens = all.filter(m => m.position.z < 0)
    expect(lay.owed()).toBe(inLens.length * weigh(all[0]!.geometry))
    await lay.lay(null, () => false)
    expect(draws.flat()).toHaveLength(inLens.length); expect(new Set(draws.flat())).toEqual(new Set(inLens)); expect(draws.length).toBeGreaterThan(2)
    expect(lay.owed()).toBe(0); expect(all.every(m => m.layers.mask === 1 && m.frustumCulled)).toBe(true)
  })
  it('what stands round him goes up too, a shape taken off is owed again, and an empty card owes everything', async () => {
    const {all, draws, lay} = street(10)
    await lay.lay(() => true, () => false); expect(new Set(draws.flat()).size).toBe(10); expect(lay.owed()).toBe(0)
    all[0]!.geometry.dispose(); expect(lay.owed()).toBe(weigh(all[0]!.geometry))
    lay.reset(); expect(lay.owed()).toBe(8 * weigh(all[0]!.geometry))
  })
  it('the pictures of a portion are up before it is drawn, a breath at a time, and a second cloth over the same picture too (30.12.2026: 25 MB in one frame)', async () => {
    const {all, draws, renderer, scene, cam} = street(20), up = new Set<THREE.Texture>(), W = 700_000; let frames = 0, inFrame = 0, most = 0, late = 0
    const shared = new THREE.Texture(), pics = all.map((m, i) => { const t = i % 4 ? new THREE.Texture() : shared.clone(); (m.material as THREE.MeshBasicMaterial).map = t; return t })
    const due = (t: THREE.Texture) => (up.has(t) || t.source === shared.source && [...up].some(x => x.source === t.source) ? 0 : W)
    const was = renderer.render.bind(renderer); renderer.render = ((a: THREE.Scene, b: THREE.Camera) => { was(a, b); for (const o of draws.at(-1)!) if (!up.has(((o as THREE.Mesh).material as THREE.MeshBasicMaterial).map!)) late++ }) as never
    const lay = layIn({renderer, scene, cam, target: () => new THREE.WebGLRenderTarget(4, 4), frame: async () => { frames++; inFrame = 0 }, pictures: {of: m => [(m as THREE.MeshBasicMaterial).map!], due, put: t => { if (up.has(t)) return false; inFrame += due(t); most = Math.max(most, inFrame); up.add(t); return true }}})
    await lay.lay(() => true, () => false)
    expect(late).toBe(0); expect(up.size).toBe(pics.length); expect(most).toBeLessThanOrEqual(PORTION.bytes); expect(frames).toBeGreaterThan(5)
  })
  it('a face is weighed with its moves, and people who come into the picture together are owed; one alone goes up with it (29.12.2026: 15 MB in one frame)', () => {
    const {all, lay} = street(3), one = weigh(all[0]!.geometry), g = all[0]!.geometry; g.morphAttributes.position = Array.from({length: 70}, () => new THREE.BufferAttribute(new Float32Array(9000 * 3), 3))
    expect(weigh(g)).toBe(one * 71)
    expect(lay.bodies(all, one * 60)).toBe(one * 73); expect(lay.bodies(all, one * 60)).toBe(one * 73)
    expect(lay.bodies([all[1]!], one * 60)).toBe(one); expect(lay.bodies([all[1]!], one * 60)).toBe(0); expect(lay.owed()).toBe(one * 72)
    const s = readFileSync('lib/life/rush-render/stage.ts', 'utf8'); expect(s).toMatch(/lay\.bodies\(troupe\.roots\(\), BODIES\)/); expect(s).toMatch(/i < 4 && \(!i \|\| lay\.owed\(\) > BREATH\)/)
  })
  it('the next portion waits for the card, and a lost card or a silent one holds nobody', async () => {
    let f = 0; await breathe(gl({after: 4}), async () => { f++ }); expect(f).toBe(5)
    f = 0; await breathe(gl({lost: true, after: 99}), async () => { f++ }); expect(f).toBe(1)
    let t = 0; f = 0; await breathe(gl({after: 1e9}), async () => { f++; t += 100 }, () => t); expect(f).toBe(9)
    // three silences in a row, and it is not waited for as long any more; one answer, and it is again
    for (let i = 0; i < 2; i++) await breathe(gl({after: 1e9}), async () => { t += 100 }, () => t)
    f = 0; await breathe(gl({after: 1e9}), async () => { f++; t += 100 }, () => t); expect(f).toBe(1)
    await breathe(gl(), async () => { t += 1 }, () => t); f = 0; await breathe(gl({after: 1e9}), async () => { f++; t += 100 }, () => t); expect(f).toBe(9)
  })
  it('the stage lays the street before it is shown, and again by portions when the card comes back', () => {
    const s = readFileSync('lib/life/rush-render/stage.ts', 'utf8')
    expect(s).toMatch(/if \(!away\) await lay\.lay\(/)
    expect(s).toMatch(/if \(emptied && run === restRun\) \{ duskDress\?\.bakeEnv\(\); applyScale\(\); void joinLater\(await spreadCompile\(null, undefined, 5, 0, Infinity, true\), 2, 120\)\.catch\(\(\) => undefined\); await lay\.lay\(/)
  })
  it('a game whose place goes up in portions waits with its film, from the frame that begins it to the last (28.12.2026: the film ran on behind a still of the street)', () => {
    const s = readFileSync('lib/life/rush-render/stage.ts', 'utf8')
    expect(s).toMatch(/if \(resting && view\.arena\?\.hold\) view\.arena\.hold\.on = true\n\s+if \(resting\) return/)
    expect(s).toMatch(/view\.arena\.hold\.on = true; void layNow\(\); return/)
    // (and never for longer than this, whatever the card says)
    expect(readFileSync('components/clubs/life/hood/acts3d/ActWorld.tsx', 'utf8')).toMatch(/hold\.current\.on && held\.current < 5/)
  })
})
