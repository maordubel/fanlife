import {readFileSync} from 'node:fs'
import * as THREE from 'three'
import {describe, expect, it} from 'vitest'
import {lightStreet} from '@/lib/life/rush-render/look/diet'
import {MERGED_FROM, mergeFigure} from '@/lib/life/rush-render/human/human'

/** look round weight: a stand-in's far tier is one draw; the phone's sunny road has no mirror pass; the flat is zoned */
describe('LIFE · what the phone draws', () => {
  it('merges a code-built figure into one mesh with its parts\' colours in the vertices', () => {
    const fig = new THREE.Group(), mk = (g: THREE.BufferGeometry, c: string, y: number) => { const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({color: c})); m.position.y = y; fig.add(m); return m }
    mk(new THREE.CapsuleGeometry(0.2, 0.6, 4, 8), '#3b4250', 0.6); mk(new THREE.SphereGeometry(0.15, 8, 6), '#e0b090', 1.4)
    const arm = new THREE.Group(); arm.position.set(0.3, 1.1, 0); fig.add(arm); const a = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.5, 0.1), new THREE.MeshStandardMaterial({color: '#c8102e'})); arm.add(a)
    const hidden = mk(new THREE.BoxGeometry(1, 1, 1), '#000000', 3); hidden.visible = false
    const m = mergeFigure(fig)!
    expect(m).toBeTruthy(); expect(m.geometry.getAttribute('color')).toBeTruthy()
    m.geometry.computeBoundingBox(); expect(m.geometry.boundingBox!.max.y).toBeLessThan(2)   // the hidden part is left out
    expect(m.geometry.boundingBox!.max.x).toBeGreaterThan(0.3)                               // the nested arm is placed
    expect(MERGED_FROM).toBeGreaterThan(8)
  })
  it('holds the mirror when the road is dry on a phone, and zones the flat', () => {
    const stage = readFileSync('lib/life/rush-render/stage.ts', 'utf8'), day = readFileSync('lib/life/rush-render/look/daylight.ts', 'utf8')
    expect(stage).toMatch(/mirrorHold\(indoors \|\| !!day\?\.dry\)/); expect(stage).toMatch(/dryBelow: lite \? 0\.3 : undefined/)
    expect(day).toMatch(/uBase\.value = dry \? 0/)
    expect(stage).toMatch(/homeShow\?\.\(indoors/)
  })
  it('draws a phone its own street on High as well: the desk\'s street is for a desk', () => {
    expect(lightStreet('high', true)).toBe(true); expect(lightStreet('lite', true)).toBe(true)
    expect(lightStreet('high', false)).toBe(false); expect(lightStreet('lite', false)).toBe(true)
    const stage = readFileSync('lib/life/rush-render/stage.ts', 'utf8'), host = readFileSync('components/clubs/life/hood/HoodHost.tsx', 'utf8')
    expect(stage).toMatch(/lite = lightStreet\(quality, phone \|\| onSmallDesk\(\)\)/); expect(host).toMatch(/preloadHumans\(lightStreet\(qualityEff\)/)
  })
})
