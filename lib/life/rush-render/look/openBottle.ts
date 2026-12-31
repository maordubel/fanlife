import * as THREE from 'three'

/** where a SUNNY's cap begins, over its foot (public/life/products/sunny-bottle.glb) */
export const CAP_FROM = 0.2145

/**
 * LIFE · A BOTTLE ON A TABLE IS OPEN (owner, 31.12.2026: "the bottles on a table are open; the closed ones are on display").
 * The cap is off and lies on the table beside the bottle, and the neck is a dark hole. All of it stays one mesh and one draw.
 */
export function openBottle(root: THREE.Object3D, keep: <T extends {dispose(): void}>(x: T) => T, from = CAP_FROM): void {
  root.traverse(o => { const m = o as THREE.Mesh; if (!m.isMesh) return
    const g = m.geometry.clone(), P = g.getAttribute('position'), N = g.getAttribute('normal'), U = g.getAttribute('uv'), I = g.index
    const pos: number[] = [], nor: number[] = [], uv: number[] = []; let neck = -1
    const count = I ? I.count : P.count, at = (i: number) => (I ? I.getX(i) : i)
    for (let i = 0; i < count; i += 3) { const v = [at(i), at(i + 1), at(i + 2)], y = (P.getY(v[0]!) + P.getY(v[1]!) + P.getY(v[2]!)) / 3, cap = y > from
      for (const k of v) { if (!cap && (neck < 0 || P.getY(k) > P.getY(neck))) neck = k
        // (the cap a finger's breadth from the foot, on its back)
        if (cap) { pos.push(P.getX(k) + 0.062, 0.021 - (P.getY(k) - from), -P.getZ(k) + 0.03); nor.push(N.getX(k), -N.getY(k), -N.getZ(k)) } else { pos.push(P.getX(k), P.getY(k), P.getZ(k)); nor.push(N.getX(k), N.getY(k), N.getZ(k)) }
        uv.push(U ? U.getX(k) : 0, U ? U.getY(k) : 0) } }
    if (neck < 0) return
    // the hole: the glass's own brown, turned from the light, a hair under the lip
    const r = Math.max(0.006, Math.hypot(P.getX(neck), P.getZ(neck))), y = P.getY(neck) - 0.002, u = U ? U.getX(neck) : 0, w = U ? U.getY(neck) : 0
    for (let k = 0; k < 12; k++) for (const [q, a] of [[0, 0], [r, (k + 1) / 12], [r, k / 12]] as const) { pos.push(Math.sin(a * Math.PI * 2) * q, y, Math.cos(a * Math.PI * 2) * q); nor.push(0, -1, 0); uv.push(u, w) }
    const n = new THREE.BufferGeometry(); n.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); n.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); n.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    g.dispose(); m.geometry = keep(n) })
}
