/**
 * LIFE · the town's fronts on the real walls are cut into the district's 192 m cells (look/district.ts `townCells`): each
 * cell leaves the lens with its kind (a small thing at SMALL, the trim at MID), what the town updates every frame stays
 * whole, every cell is kept for disposal, and each kind's cells share one fate the bench can check (`wholeSplit`).
 */
import {describe, expect, it} from 'vitest'
import * as THREE from 'three'
import {fateOf, townCells, wholeSplit} from '@/lib/life/rush-render/look/district'

const inst = (g: THREE.BufferGeometry, xs: number[], scale = 1) => {
  const im = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial(), xs.length), m = new THREE.Matrix4()
  xs.forEach((x, i) => im.setMatrixAt(i, m.compose(new THREE.Vector3(x, 3, 5), new THREE.Quaternion(), new THREE.Vector3(scale, scale, scale))))
  return im
}

describe("the town's fronts leave the lens by cell", () => {
  it('one batch per cell, the small and the trim each to their own fate, the live batch left whole, every cell kept', () => {
    const G = new THREE.Group(), fg = new THREE.Group(); G.add(fg)
    const plants = inst(new THREE.SphereGeometry(0.2, 6, 4), [0, 10, 300])        // two cells
    const parapets = inst(new THREE.BoxGeometry(1, 1, 1), [5, 200, 420, 450], 8)  // three cells
    const tvs = inst(new THREE.PlaneGeometry(1, 1), [0, 500]); tvs.userData.live = true
    const shut = inst(new THREE.PlaneGeometry(1, 1), []); shut.count = 0
    fg.add(plants, parapets, tvs, shut)
    const kept: unknown[] = [], keep = <T extends {dispose(): void}>(o: T) => { kept.push(o); return o }
    const made = townCells(G, fg, keep)
    expect(made).toBe(5)
    const cells = G.children.filter(o => (o as THREE.InstancedMesh).isInstancedMesh) as THREE.InstancedMesh[]
    expect(cells.length).toBe(5)
    expect(kept.length).toBe(5)
    const small = cells.filter(c => c.geometry === plants.geometry), trim = cells.filter(c => c.geometry === parapets.geometry)
    expect(small.map(c => c.count).sort()).toEqual([1, 2])
    expect(trim.map(c => c.count).sort()).toEqual([1, 1, 2])
    for (const c of small) expect(fateOf(c)).toBe('small')
    for (const c of trim) expect(fateOf(c)).toBe('mid')
    for (const c of cells) { expect(typeof c.userData.whole).toBe('number'); expect(c.userData.noMirror).toBe(true) }
    expect(new Set(small.map(c => c.userData.whole)).size).toBe(1)
    expect(new Set(trim.map(c => c.userData.whole)).size).toBe(1)
    expect(wholeSplit(G)).toEqual([])
    // the TVs flicker every frame: whole, where the town left them; an empty batch is left alone
    expect(tvs.parent).toBe(fg)
    expect(plants.parent).toBeNull(); expect(parapets.parent).toBeNull()
    // every instance lands in exactly one cell, in its place
    const m = new THREE.Matrix4(), p = new THREE.Vector3(), xs: number[] = []
    for (const c of trim) for (let i = 0; i < c.count; i++) { c.getMatrixAt(i, m); xs.push(Math.round(p.setFromMatrixPosition(m).x)) }
    expect(xs.sort((a, b) => a - b)).toEqual([5, 200, 420, 450])
  })
})
