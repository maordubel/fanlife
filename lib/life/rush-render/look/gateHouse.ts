/**
 * LIFE · THE WAY IN, as a gate (owner, 24.12.2026: "the entrance to the stand, the gate and the doors are a little strange"):
 * the mouth of the tunnel was a bare hole. Now it is a gate: a concrete frame, a barred transom under its lintel with the
 * gate's plate, and two iron leaves thrown open against the tunnel's walls, with their frame, brace, straps and bolt.
 * Everything stands on the walls or over his head, so the way he walks is as wide as it was. One batch for the iron, one
 * for the concrete, one small sheet for the plate and the leaves' numbers.
 */
import {still} from './painted'
import * as THREE from 'three'
import {headFont} from '../../type'

export type Box = {x: number; y: number; z: number; sx: number; sy: number; sz: number; rx?: number}
/** a leaf's length (along the wall when it is open) and height, metres */
export const LEAF = {w: 2.7, h: 2.72} as const

/** Pure: the pieces of the gate in the tunnel's own metres (x across, z along with the street at +z, the mouth at `wallZ`) */
export function gateBoxes(wallZ: number, halfW: number): {iron: Box[]; leaves: Box[]; frame: Box[]} {
  const iron: Box[] = [], leaves: Box[] = [], frame: Box[] = [], top = 2.95, zf = wallZ + 0.14
  for (const s of [-1, 1]) {
    frame.push({x: s * (halfW + 0.26), y: 1.72, z: zf, sx: 0.52, sy: 3.44, sz: 0.34})
    // the open leaf, a hand off the wall
    const x = s * (halfW - 0.1), z = wallZ - 0.12 - LEAF.w / 2, y0 = 0.06, inn = x - s * 0.045
    leaves.push({x, y: y0 + LEAF.h / 2, z, sx: 0.035, sy: LEAF.h, sz: LEAF.w})
    for (const e of [-1, 1]) iron.push({x: inn, y: y0 + LEAF.h / 2, z: z + e * (LEAF.w / 2 - 0.04), sx: 0.06, sy: LEAF.h, sz: 0.08})
    for (const y of [y0 + 0.05, y0 + 1.25, y0 + LEAF.h - 0.05]) iron.push({x: inn, y, z, sx: 0.05, sy: 0.08, sz: LEAF.w - 0.16})
    const run = LEAF.w - 0.2, rise = 1.1; iron.push({x: inn + s * 0.006, y: y0 + 0.65, z, sx: 0.035, sy: 0.05, sz: Math.hypot(run, rise), rx: Math.atan2(rise, run)})
    // the posts it hangs from, the straps, the bolt that drops into the road
    iron.push({x: s * (halfW - 0.05), y: 1.5, z: wallZ - 0.06, sx: 0.1, sy: 2.9, sz: 0.1})
    for (const y of [0.5, 2.3]) iron.push({x: inn - s * 0.03, y, z: wallZ - 0.38, sx: 0.02, sy: 0.07, sz: 0.5})
    iron.push({x: inn - s * 0.035, y: 0.62, z: z - LEAF.w / 2 + 0.16, sx: 0.03, sy: 1.0, sz: 0.03})
  }
  frame.push({x: 0, y: 3.62, z: zf, sx: halfW * 2 + 1.36, sy: 0.5, sz: 0.44}, {x: 0, y: 3.93, z: zf + 0.06, sx: halfW * 2 + 1.6, sy: 0.12, sz: 0.62})
  // the barred light over the leaves
  iron.push({x: 0, y: top, z: wallZ - 0.02, sx: halfW * 2, sy: 0.07, sz: 0.07}, {x: 0, y: 3.35, z: wallZ - 0.02, sx: halfW * 2, sy: 0.05, sz: 0.05})
  for (let i = 1; i < 24; i++) iron.push({x: -halfW + i * halfW / 12, y: (top + 3.35) / 2, z: wallZ - 0.02, sx: 0.025, sy: 0.4, sz: 0.025})
  // two bulkhead lamps either side of the plate
  for (const s of [-1, 1]) iron.push({x: s * 1.75, y: 3.62, z: zf + 0.27, sx: 0.34, sy: 0.2, sz: 0.1})
  return {iron, leaves, frame}
}

export function dressGate(o: {scene: THREE.Scene; wallZ: number; halfW: number; /** the plate's words, in the town's own language */ plate: string; /** the leaves' paint, by the year */ paint: string; /** a concrete piece, painted as the ground round it */ concrete: (b: Box) => THREE.Object3D; std: (c: string, o?: THREE.MeshStandardMaterialParameters) => THREE.MeshStandardMaterial; keep: <T extends {dispose(): void}>(v: T) => T; lite: boolean}): THREE.Object3D[] {
  if (typeof document === 'undefined') return []
  const {iron, leaves, frame} = gateBoxes(o.wallZ, o.halfW), out: THREE.Object3D[] = [], unit = o.keep(new THREE.BoxGeometry(1, 1, 1))
  const lay = (list: Box[], mat: THREE.Material, name: string) => {
    const m = new THREE.InstancedMesh(unit, mat, list.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler()
    list.forEach((b, i) => m.setMatrixAt(i, M.compose(new THREE.Vector3(b.x, b.y, b.z), q.setFromEuler(e.set(b.rx ?? 0, 0, 0)), new THREE.Vector3(b.sx, b.sy, b.sz))))
    m.name = name; m.castShadow = !o.lite; m.receiveShadow = true; m.computeBoundingSphere(); o.scene.add(m); out.push(m)
  }
  // the leaves' sheet iron: the year's paint, rain streaks from the top, chips to the rust at the foot
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d')!; let sd = 41; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647
  g.fillStyle = o.paint; g.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 70; i++) { const x = r() * 256, h = 40 + r() * 200, w = 1 + r() * 5, a = g.createLinearGradient(0, 0, 0, h); a.addColorStop(0, `rgba(30,10,8,${0.1 + r() * 0.16})`); a.addColorStop(1, 'rgba(30,10,8,0)'); g.fillStyle = a; g.fillRect(x, 0, w, h) }
  for (let i = 0; i < 60; i++) { const y = 256 - r() * r() * 120; g.fillStyle = r() < 0.5 ? 'rgba(96,52,34,.8)' : 'rgba(150,140,130,.45)'; g.beginPath(); g.ellipse(r() * 256, y, 1 + r() * 6, 1 + r() * 4, r() * 3, 0, 7); g.fill() }
  const skin = still(o.keep(new THREE.CanvasTexture(cv))); skin.colorSpace = THREE.SRGBColorSpace; skin.anisotropy = 4
  for (const b of frame) out.push(o.concrete(b)); lay(leaves, o.keep(o.std('#ffffff', {map: skin, roughness: 0.6, metalness: 0.15})), 'gate-leaves')
  lay(iron, o.keep(o.std('#2b2a2c', {roughness: 0.55, metalness: 0.45})), 'gate-iron')
  // the enamel plate on the lintel
  const pc = document.createElement('canvas'); pc.width = 512; pc.height = 128; const p = pc.getContext('2d')!
  p.fillStyle = '#efece4'; p.fillRect(0, 0, 512, 128); p.strokeStyle = o.paint; p.lineWidth = 9; p.strokeRect(9, 9, 494, 110)
  p.fillStyle = o.paint; p.font = headFont(88); p.textAlign = 'center'; p.textBaseline = 'middle'; p.fillText(o.plate, 256, 69, 460)
  for (const [x, y] of [[24, 24], [488, 24], [24, 104], [488, 104]] as const) { p.fillStyle = '#7d5a48'; p.beginPath(); p.arc(x, y, 4, 0, 7); p.fill() }
  const map = still(o.keep(new THREE.CanvasTexture(pc))); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8
  const m = new THREE.Mesh(o.keep(new THREE.PlaneGeometry(1.9, 0.475)), o.keep(o.std('#ffffff', {map, roughness: 0.45}))); m.position.set(0, 3.62, o.wallZ + 0.14 + 0.235); m.name = 'gate-plate'; o.scene.add(m); out.push(m)
  return out
}
