/**
 * LIFE · the acts written as one file each are built when they are asked for, never at the street's opening (a phone pays
 * for a street in memory: docs/rules/life-phone-is-the-judge.md). Until then each holds an empty place in the scene.
 */
import * as THREE from 'three'
import {describe, expect, it} from 'vitest'
import {paperCanvas} from './fixtures/life-bench'
import {def3d} from '@/lib/life/hood/acts3d'
import {PLUGS} from '@/lib/life/hood/acts3d/plugs'
import type {ActId} from '@/lib/life/hood/story/script/types'
import {createArena} from '@/lib/life/rush-render/acts/arena'
import type {ArenaFrame} from '@/lib/life/hood/acts3d/types'
import {createPlugs, isPlug, type PictureKit} from '@/lib/life/rush-render/acts/plugs'
import type {PlugKind} from '@/lib/life/hood/acts3d/types'

describe('the pictures of the plugged acts', () => {
  it('cost the opening nothing: no picture is made, and every place is empty', () => {
    // a kit nobody may touch: building a picture here would throw
    const kit = new Proxy({}, {get: (_, k) => { throw new Error(`built at the opening: asked for ${String(k)}`) }}) as PictureKit
    const plugs = createPlugs(kit), kinds = Object.keys(plugs.groups) as PlugKind[]
    expect(kinds.length).toBeGreaterThanOrEqual(7)
    for (const k of kinds) { expect(isPlug(k)).toBe(true); expect(plugs.made(k), k).toBe(false); expect(plugs.groups[k].children, k).toHaveLength(0) }
    // and the first asking does build it
    expect(() => plugs.need(kinds[0]!)).toThrow(/built at the opening/)
  })
  it('are in the scene, and seen, once their act is on (a picture made later is no use outside it)', () => {
    // a canvas made of paper: it takes every stroke and draws nothing
    const paper = paperCanvas(), blank = () => { const c = paper.createElement() as unknown as {getContext: () => object}, g = c.getContext; c.getContext = () => new Proxy(g(), {get: (o, k) => k === 'createImageData' ? (w: number, h: number) => ({data: new Uint8ClampedArray(w * h * 4)}) : (o as Record<PropertyKey, unknown>)[k], set: () => true}); return c }
    const was = (globalThis as {document?: unknown}).document; (globalThis as {document?: unknown}).document = {createElement: blank}
    try {
      const scene = new THREE.Scene(), arena = createArena({scene, keep: (x: unknown) => x, skin: {p: '#c8102e', s: '#ffffff', t: '#ffffff'}, banned: () => false, paper: () => new THREE.MeshStandardMaterial(), ground: () => 0, lite: true, year: () => 1990} as unknown as Parameters<typeof createArena>[0])
      const seen = () => { let n = 0; scene.traverseVisible(x => { if ((x as THREE.Mesh).isMesh) n++ }); return n }
      expect(PLUGS.length).toBeGreaterThanOrEqual(7)
      for (const p of PLUGS) {
        const d = def3d(p.id as ActId), s = d.start({act: p.id as ActId, seed: 3, level: 0} as Parameters<typeof d.start>[0])
        let all = 0; scene.traverse(x => { if ((x as THREE.Mesh).isMesh) all++ })
        arena.update({act: p.id, scene: d.scene(s), anchor: {x: 10, z: 10, yaw: 0}, hero: d.hero(s), cast: d.cast(s), cam: d.cam(s, .46), t: 0, phase: 'play', fx: []} as unknown as ArenaFrame, 1 / 60, true)
        let now = 0; scene.traverse(x => { if ((x as THREE.Mesh).isMesh) now++ })
        expect(now, `${p.id} adds its picture to the scene`).toBeGreaterThan(all); expect(seen(), `${p.id} is seen`).toBeGreaterThan(10)
      }
    } finally { (globalThis as {document?: unknown}).document = was }
  }, 60_000)
  it('what lies on the road of a run stands on the road, whatever kerb he set out from', () => {
    const paper = paperCanvas(), blank = () => { const c = paper.createElement() as unknown as {getContext: () => object}, g = c.getContext; c.getContext = () => new Proxy(g(), {get: (o, k) => k === 'createImageData' ? (w: number, h: number) => ({data: new Uint8ClampedArray(w * h * 4)}) : (o as Record<string | symbol, unknown>)[k] ?? (() => ({addColorStop: () => {}})), set: () => true}); return c }
    const was = (globalThis as {document?: unknown}).document; (globalThis as {document?: unknown}).document = {createElement: blank}
    try {
      // a kerb of sixteen centimetres where he stands, the road from two metres on
      const scene = new THREE.Scene(), arena = createArena({scene, keep: (x: unknown) => x, skin: {p: '#c8102e', s: '#ffffff', t: '#ffffff'}, banned: () => false, paper: () => new THREE.MeshStandardMaterial(), ground: (_x: number, z: number) => z < 12 ? 0.16 : 0, lite: true, year: () => 1990} as unknown as Parameters<typeof createArena>[0])
      const d = def3d('four-journeys' as ActId), s = d.start({act: 'four-journeys', seed: 3, level: 0} as Parameters<typeof d.start>[0])
      arena.update({act: 'four-journeys', scene: d.scene(s), anchor: {x: 10, z: 10, yaw: 0}, hero: d.hero(s), cast: d.cast(s), cam: d.cam(s, .46), t: 0, phase: 'play', fx: []} as unknown as ArenaFrame, 1 / 60, true)
      scene.updateMatrixWorld(true); const m = new THREE.Matrix4(), at = new THREE.Vector3(), low: number[] = []
      scene.traverseVisible(x => { const im = x as THREE.InstancedMesh; if (im.isInstancedMesh && /bin|bench|pram/.test(im.name)) for (let i = 0; i < im.count; i++) { im.getMatrixAt(i, m); at.setFromMatrixPosition(m).applyMatrix4(im.matrixWorld); if (at.z > 12) low.push(at.y) } })
      expect(low.length).toBeGreaterThan(3); for (const y of low) expect(Math.abs(y)).toBeLessThan(0.02)
    } finally { (globalThis as {document?: unknown}).document = was }
  }, 60_000)
})
