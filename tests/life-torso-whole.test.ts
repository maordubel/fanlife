/**
 * LIFE · a person is never shown in pieces (frames 22.12.2026: the hero and Dad stood with no torso on bloomfield-old's
 * gate and in he-way-01). The cause: the stage's warm-up held every mesh with a new material off the camera while its
 * program built (up to 6 s). A look, a new age or a shirt gives a person's shirt a new material while his head and legs
 * keep theirs, so only the shirt went away. A person's part is now compiled where it stands.
 */
import {describe, expect, it} from 'vitest'
import {readFileSync} from 'node:fs'
import * as THREE from 'three'
import {inPerson} from '@/lib/life/rush-render/lens'

describe('the torso stays', () => {
  it('a mesh anywhere under a person (troupe figure or stand-in) is a part of a person', () => {
    const root = new THREE.Group(); root.userData = {human: {}}
    const rig = new THREE.Group(), shirt = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial())
    root.add(rig); rig.add(shirt)
    expect(inPerson(shirt)).toBe(true)
    const stand = new THREE.Group(); stand.userData.standIn = true; const leg = new THREE.Mesh(); stand.add(leg)
    expect(inPerson(leg)).toBe(true)
  })
  it('a building, a board or a prop is not', () => {
    const city = new THREE.Group(), wall = new THREE.Mesh(); city.add(wall)
    expect(inPerson(wall)).toBe(false)
    expect(inPerson(new THREE.Mesh())).toBe(false)
  })
  it('the warm-up never holds a person\'s part off the camera', () => {
    const stage = readFileSync('lib/life/rush-render/stage.ts', 'utf8')
    const warm = stage.slice(stage.indexOf('const warmNew = () =>'), stage.indexOf('const compileSafe ='))
    expect(warm).toContain('const shown = fresh.filter(o => o.layers.isEnabled(0) && !inPerson(o))')
    expect(warm).toContain('shown.forEach(o => o.layers.disable(0))')
    expect(warm).not.toMatch(/fresh\.forEach\(o => o\.layers\.disable/)
  })
})
