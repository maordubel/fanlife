/**
 * LIFE · the look — ONE LINE FOR EVERY GUIDE (court ruling 1, 24.12.2026): whatever the game draws on the ground to say
 * "here" is the same thing everywhere, a thin line of chalk drawn by a hand. It is not a light: it is painted over the
 * ground, so it reads at noon as it does at night (a line of light goes black by day), and it never has a rival's
 * colour. A dark edge under the chalk keeps it readable on pale paving.
 */
import * as THREE from 'three'

const CHALK = '#f3efe6', EDGE = '#1c1a18'

/** a ring lying on the ground, `r` metres to its middle, `w` wide; the hand that drew it shook a little */
export function chalkRing(r: number, w = Math.max(0.03, r * 0.06), n = 56): THREE.BufferGeometry {
  const pos: number[] = [], col: number[] = [], ix: number[] = [], chalk = new THREE.Color(CHALK), edge = new THREE.Color(EDGE)
  const shake = (a: number) => 1 + 0.011 * Math.sin(3 * a + 0.6) + 0.007 * Math.sin(7 * a + 2.1), thick = (a: number) => 1 + 0.28 * Math.sin(5 * a + 1) * Math.sin(2 * a)
  for (const [c, k, y] of [[edge, 1.9, 0], [chalk, 1, 0.003]] as const) {
    const at = pos.length / 3
    for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, m = r * shake(a), h = (w * k * thick(a)) / 2; for (const q of [m - h, m + h]) { pos.push(Math.cos(a) * q, y, Math.sin(a) * q); col.push(c.r, c.g, c.b) } }
    for (let i = 0; i < n; i++) { const a = at + i * 2; ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3) }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ix); g.computeVertexNormals(); return g
}

/** the chalk itself: painted, never glowing, and the hour does not touch it */
export function chalkMaterial(opacity = 0.9): THREE.MeshBasicMaterial {
  const m = new THREE.MeshBasicMaterial({vertexColors: true, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, toneMapped: false}); m.userData.dayFixed = true; return m
}
