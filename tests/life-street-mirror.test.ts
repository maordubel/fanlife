import {describe, expect, it} from 'vitest'
import * as THREE from 'three'
import {noMirrorList} from '@/lib/life/rush-render/look/detail'

describe('LIFE · the wet road\'s mirror leaves out what a dresser marks, never a light (weight round, 01.12.2026)', () => {
  it('takes the unlit meshes under a `noMirror` mark and keeps lit fronts, glows and anything unmarked', () => {
    const scene = new THREE.Scene(), fronts = new THREE.Group(); fronts.userData.noMirror = true; scene.add(fronts)
    const g = new THREE.BoxGeometry(1, 1, 1)
    const frame = new THREE.Mesh(g, new THREE.MeshStandardMaterial()), shop = new THREE.Mesh(g, new THREE.MeshBasicMaterial())
    const glow = new THREE.Mesh(g, new THREE.MeshStandardMaterial({blending: THREE.AdditiveBlending}))
    const tv = new THREE.Mesh(g, new THREE.MeshStandardMaterial({emissiveMap: new THREE.Texture()}))
    const deep = new THREE.Group(), rail = new THREE.Mesh(g, new THREE.MeshStandardMaterial()); deep.add(rail)
    fronts.add(frame, shop, glow, tv, deep)
    const own = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial(), 4); own.userData.noMirror = true; scene.add(own)
    const kerb = new THREE.Mesh(g, new THREE.MeshStandardMaterial()); scene.add(kerb)
    const out = noMirrorList(scene)
    expect(out).toContain(frame); expect(out).toContain(rail); expect(out).toContain(own)
    for (const k of [shop, glow, tv, kerb]) expect(out).not.toContain(k)
    expect(new Set(out).size).toBe(out.length)
  })
})
