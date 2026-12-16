/** LIFE · the light keeper: a hidden light is a dark light, never a change in the light count (a recompile mid-walk). */
import {describe, expect, it} from 'vitest'
import * as THREE from 'three'
import {createLightKeeper} from '@/lib/life/rush-render/lightKeeper'

const count = (scene: THREE.Scene) => { let n = 0; scene.traverseVisible(o => { if ((o as THREE.Light).isLight) n++ }); return n }

describe('LIFE · the light keeper', () => {
  it('a light switched off, or in a hidden room, stays counted and goes dark', () => {
    const scene = new THREE.Scene(), room = new THREE.Group(), lamp = new THREE.PointLight('#ffffff', 5), flare = new THREE.PointLight('#ff0000', 3)
    room.position.set(4, 0, 2); lamp.position.set(1, 2, 0); room.add(lamp); scene.add(room); scene.add(flare)
    const k = createLightKeeper(scene); expect(k.adopt()).toBe(2)
    expect(lamp.parent).toBe(scene); expect(lamp.position.x).toBeCloseTo(5); expect(lamp.position.z).toBeCloseTo(2)
    const n = count(scene)
    flare.visible = false; expect(count(scene)).toBe(n); expect(flare.intensity).toBe(0)
    flare.visible = true; expect(flare.intensity).toBe(3)
    flare.intensity = 7; expect(flare.intensity).toBe(7)
    room.visible = false; expect(count(scene)).toBe(n); expect(lamp.intensity).toBe(0)
    room.visible = true; expect(lamp.intensity).toBe(5)
    scene.remove(room); expect(lamp.intensity).toBe(0)
    expect(k.adopt()).toBe(0)
  })
})
