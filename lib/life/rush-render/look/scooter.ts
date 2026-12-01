/**
 * LIFE · the parked kick scooter (QA 01.12.2026, Mostar and Cairo at 19:00: "a long black capsule floating over the
 * pavement", and a toy cart in close-up).
 *
 * It was built as one grey-metal block: a deck 20 cm wide and 10 cm thick a third of a metre off the ground, wheels of
 * 34 cm, and it stood across the pavement, so at dusk it was a single dark bar on two big discs at the lens's height.
 * Now it has a scooter's measures (a thin deck just off the ground, small wheels, a raked stem and a bar at a metre),
 * two tones (dark deck, wheels and grips; bright metal stem), and it stands along the wall.
 */
import * as THREE from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'

export const SCOOTER = {deckY: 0.11, deckT: 0.035, deckW: 0.13, deckL: 0.78, wheelR: 0.09, axle: 0.36, bar: 1.0, barW: 0.44} as const

/** one scooter, its long axis on z, its wheels on the ground (y = 0); vertex colours carry its two tones */
export function scooterGeometry(dark = '#1d1f24', metal = '#9aa0a8'): THREE.BufferGeometry {
  const S = SCOOTER, D = new THREE.Color(dark), M = new THREE.Color(metal)
  const tone = (g: THREE.BufferGeometry, c: THREE.Color) => { const n = g.attributes.position!.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g }
  const box = (w: number, h: number, d: number, x: number, y: number, z: number) => new THREE.BoxGeometry(w, h, d).translate(x, y, z)
  const wheel = (z: number) => new THREE.CylinderGeometry(S.wheelR, S.wheelR, 0.035, 12).rotateZ(Math.PI / 2).translate(0, S.wheelR, z)
  const stemH = S.bar - S.deckY
  const stem = new THREE.BoxGeometry(0.035, stemH, 0.035).translate(0, stemH / 2, 0).rotateX(-0.12).translate(0, S.deckY, S.axle)
  const top = S.axle + Math.sin(0.12) * stemH
  const parts: THREE.BufferGeometry[] = [
    tone(box(S.deckW, S.deckT, S.deckL, 0, S.deckY, 0), D),
    tone(wheel(S.axle), D), tone(wheel(-S.axle), D),
    tone(stem, M),
    tone(box(S.barW, 0.03, 0.03, 0, S.bar, top), M),
    tone(box(0.1, 0.036, 0.036, -S.barW / 2 + 0.05, S.bar, top), D), tone(box(0.1, 0.036, 0.036, S.barW / 2 - 0.05, S.bar, top), D),
  ]
  const g = mergeGeometries(parts)!
  parts.forEach(p => p.dispose())
  g.computeBoundingSphere()
  return g
}

/** a bicycle parked along the wall (the street before e-scooters: `lib/life/hood/era.ts`), the same axes and tones as the scooter */
export function bicycleGeometry(dark = '#1d1f24', metal = '#7a7f86'): THREE.BufferGeometry {
  const D = new THREE.Color(dark), M = new THREE.Color(metal)
  const tone = (g: THREE.BufferGeometry, c: THREE.Color) => { const n = g.attributes.position!.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g }
  const wheel = (z: number) => new THREE.TorusGeometry(0.33, 0.025, 5, 16).rotateY(Math.PI / 2).translate(0, 0.33, z)
  const bar = (len: number, ax: number, y: number, z: number) => new THREE.BoxGeometry(0.03, len, 0.03).rotateX(ax).translate(0, y, z)
  const parts = [tone(wheel(0.52), D), tone(wheel(-0.52), D), tone(bar(0.72, 1.2, 0.58, 0.05), M), tone(bar(0.6, -0.35, 0.6, -0.25), M), tone(bar(0.62, 0.3, 0.62, 0.42), M),
    tone(new THREE.BoxGeometry(0.06, 0.03, 0.24).translate(0, 0.9, -0.34), D), tone(new THREE.BoxGeometry(0.48, 0.03, 0.03).translate(0, 0.98, 0.5), M)]
  const g = mergeGeometries(parts)!; parts.forEach(p => p.dispose()); g.computeBoundingSphere(); return g
}
