import * as THREE from 'three'

/**
 * THE LIGHT OVER THE ROOFS (film.ts → dial-to-floodlight): the round dial of his radio becomes the round head of a
 * floodlight. The film says "the lights are on over the roofs", so a light stands there while the film looks up: one mast
 * behind the houses, its head coming on, its glow on the evening. It belongs to the film alone: it is gone out of the
 * picture before the lens is his again, and it says nothing of where the ground lies.
 */
export const MAST = {far: 46, /** how high over the horizon its head may hang and still be in the shot (radians) */ from: 0.36, to: 0.62, step: 0.05} as const

export type FloodMast = {root: THREE.Group; /** where its head is, seen from the lens, this high over the horizon */ head: (from: {x: number; y: number; z: number}, dir: {x: number; z: number}, up: number) => {x: number; y: number; z: number}; stand: (at: {x: number; y: number; z: number}, dir: {x: number; z: number}, ground: number) => void; light: (k: number) => void; dispose: () => void}

/** a glow with no edge: it falls away as light does in a haze, to nothing well inside its own square */
function haze(): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = c.height = 128
  const g = c.getContext('2d')!, r = g.createRadialGradient(64, 64, 0, 64, 64, 62)
  for (let i = 0; i <= 12; i++) { const k = i / 12; r.addColorStop(k, `rgba(255,255,255,${((1 - k) ** 3 * 0.9).toFixed(3)})`) }
  g.fillStyle = r; g.fillRect(0, 0, 128, 128)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t
}

export function floodMast(): FloodMast {
  const glow = haze()
  const root = new THREE.Group(); root.name = 'flood-mast'; root.visible = false
  const steel = new THREE.MeshStandardMaterial({color: '#23262b', roughness: 0.8, metalness: 0.2}), lamp = new THREE.MeshBasicMaterial({color: '#fff6e2', toneMapped: false, fog: false})
  const halo = new THREE.SpriteMaterial({map: glow, color: '#ffefd2', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false})
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.5, 1, 8), steel), frame = new THREE.Mesh(new THREE.BoxGeometry(4.6, 3.4, 0.25), steel)
  const bulb = new THREE.CircleGeometry(0.42, 14), bulbs = new THREE.InstancedMesh(bulb, lamp, 12), m = new THREE.Matrix4()
  for (let i = 0; i < 12; i++) bulbs.setMatrixAt(i, m.makeTranslation((i % 4 - 1.5) * 1.08, (Math.floor(i / 4) - 1) * 1.05, 0.16))
  const top = new THREE.Group(), shine = new THREE.Sprite(halo); shine.scale.setScalar(20); shine.position.z = 0.6; top.add(frame, bulbs, shine)
  for (const o of [pole, frame, bulbs]) { o.castShadow = false; o.receiveShadow = false; o.userData.role = 'mast' /* (never a wall to a ray: the lens looks AT it) */ }
  bulbs.frustumCulled = false; root.add(pole, top)
  return {root,
    head: (from, dir, up) => ({x: from.x + dir.x * MAST.far, y: from.y + Math.tan(up) * MAST.far, z: from.z + dir.z * MAST.far}),
    stand: (at, dir, ground) => { const h = Math.max(4, at.y - ground); pole.scale.y = h; pole.position.set(at.x, ground + h / 2, at.z); top.position.set(at.x, at.y, at.z); top.rotation.y = Math.atan2(-dir.x, -dir.z) },
    light: k => { root.visible = true; lamp.color.set('#fff6e2').multiplyScalar(0.08 + 1.7 * k); halo.opacity = 0.7 * k },
    dispose: () => { root.removeFromParent(); for (const o of [pole, frame]) o.geometry.dispose(); bulb.dispose(); bulbs.dispose(); steel.dispose(); lamp.dispose(); halo.dispose(); glow.dispose() }}
}
