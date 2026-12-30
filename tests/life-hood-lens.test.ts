import {describe, expect, it} from 'vitest'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import * as THREE from 'three'
import {headToLens, inLens, LENS_CLEAR, lensHidden, lensHide, lensReach} from '@/lib/life/rush-render/lens'

describe('LIFE · nobody walks through the lens (QA 01.12.2026, a passer-by\'s head cut open by the near plane)', () => {
  it('the reach is at least 1.1 m and always clears the near plane by a head', () => {
    expect(lensReach(0.05)).toBe(LENS_CLEAR)
    expect(lensReach(1.6)).toBeGreaterThan(1.6 + 0.3)
  })
  it('measures to the head and shoulders, not to the feet', () => {
    const eye = {x: 0, y: 1.6, z: 0}
    expect(headToLens(eye, 0, 0, 0.8, 1.75)).toBeCloseTo(0.8, 5)
    // a lens high over the street: the head is under it
    expect(headToLens({x: 0, y: 3.5, z: 0}, 0, 0, 0, 1.75)).toBeCloseTo(3.5 - 1.75, 5)
  })
  it('a man walking past the shoulder camera is dropped; one beyond reach, or a lens far over his head, is not', () => {
    const chase = lensReach(1.6), talk = lensReach(0.05), eye = {x: 9.3, y: 1.7, z: -60}
    expect(inLens(eye, 9.6, 0.17, -61.5, 1.75, chase)).toBe(true)
    expect(inLens(eye, 9.6, 0.17, -63.5, 1.75, chase)).toBe(false)
    expect(inLens(eye, 9.6, 0.17, -61.5, 1.75, talk)).toBe(false)
    expect(inLens(eye, 9.6, 0.17, -60.6, 1.75, talk)).toBe(true)
    expect(inLens({x: 9.3, y: 4.2, z: -60}, 9.3, 0.17, -60, 1.75, chase)).toBe(false)
    expect(inLens(eye, 9.6, 0.17, -60.6, 1.75, 0)).toBe(false)
  })
  it('hides by the camera\'s layer, never by `visible`, and gives back only what it took', () => {
    const fig = new THREE.Group(), a = new THREE.Mesh(), b = new THREE.Mesh(); b.layers.set(1); fig.add(a, b)
    lensHide(fig, true)
    expect(fig.visible && a.visible).toBe(true)
    expect(a.layers.isEnabled(0)).toBe(false); expect(lensHidden(fig)).toBe(true)
    // a body that arrives late is taken off as well
    const late = new THREE.Mesh(); fig.add(late); lensHide(fig, true); expect(late.layers.isEnabled(0)).toBe(false)
    lensHide(fig, false)
    expect(a.layers.isEnabled(0) && late.layers.isEnabled(0)).toBe(true)
    expect(b.layers.isEnabled(0)).toBe(false); expect(lensHidden(fig)).toBe(false)
  })
  it('at the corner of a stall the lens never stands inside it (the kiosk\'s counter lay across the picture, 30.12.2026)', () => {
    const src = readFileSync(join(process.cwd(), 'lib/life/rush-render/stage.ts'), 'utf8')
    expect(src).toContain('if (pilotCity && hit && !wide && !openGround(level, cam.position.x, cam.position.z)) wide = true')
  })
})
