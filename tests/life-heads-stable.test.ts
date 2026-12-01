/**
 * LIFE · heads stay on necks, bodies turn the short way, and a close-up sees a face (rule 133).
 * A head that kept last frame's turn spun; a body that lerped an angle without wrapping turned 340° to face 20°;
 * a figure that snapped to face the player every frame whipped round; a close-up framed from the room's camera
 * filmed the back of a head or an armchair.
 */
import * as THREE from 'three'
import {describe, expect, it} from 'vitest'
import {lookAt, turnTo} from '@/lib/life/rush-render/figure'

describe('RUSH turning', () => {
  const body = () => new THREE.Object3D()
  it('turns the short way round, never past the target, at a capped speed', () => {
    const o = body(); o.rotation.y = 3.0
    for (let i = 0; i < 120; i++) turnTo(o, -3.0, 1 / 60)
    // 3.0 → -3.0 is 0.28 rad the short way; a plain lerp went 6 rad the long way
    expect(Math.abs(Math.atan2(Math.sin(o.rotation.y + 3.0), Math.cos(o.rotation.y + 3.0)))).toBeLessThan(0.02)
    const p = body(); let last = 0, maxStep = 0
    for (let i = 0; i < 60; i++) { turnTo(p, Math.PI * 0.99, 1 / 60); const d = Math.abs(p.rotation.y - last); maxStep = Math.max(maxStep, d); last = p.rotation.y }
    expect(maxStep).toBeLessThanOrEqual(7 / 60 + 1e-9)
  })
  it('looks with the head first and turns the body only past the neck', () => {
    const o = body()
    const h = lookAt(o, 0.5, 1 / 60)
    expect(o.rotation.y).toBe(0)
    expect(h).toBeCloseTo(0.5)
    let hh = 0
    for (let i = 0; i < 240; i++) hh = lookAt(o, 2.5, 1 / 60)
    expect(Math.abs(hh)).toBeLessThanOrEqual(0.9 + 1e-9)
    expect(o.rotation.y).toBeGreaterThan(1.5)
  })
})
