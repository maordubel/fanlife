/**
 * LIFE · the way in to the stand, drawn (numbers: `lib/life/hood/places/wayIn.ts`; models: `scripts/life/blender/rooms/wayin.py`).
 * Three ways, by how the ground was built: old Bloomfield's raking concrete, Leoforos's whitewash, a ground of this century.
 * On a night away it is the other ground's way, in its people's colours. A plain flight stands in code until the model
 * arrives, and stays if it never does. The turnstile's arms turn as his hip pushes them; the ground's light stands in the mouth.
 */
import * as THREE from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {armTurn, LIFT, TOP, WAY, wayStyle} from '@/lib/life/hood/places/wayIn'
import type {StandPlan} from '@/lib/life/hood/places/stand'
import {RIVALS, type RivalId} from '@/lib/life/hood/rivals/ground'
import {loadRoomKit, type RoomKit} from './roomKit'

export type WayDress = {update(o: {year: number; heroZ: number | null; eyeZ: number | null; lit: number; ultras: boolean}): void; /** no model yet: the flight in code */ drawn(): boolean}
/** how a tripod's arms lean from its axis: the one across the way is level */
const LEAN = 0.88, ARM = 0.47

/** the three arms about their axis, the hub at the origin, one of them level along +x */
export function tripod(): {geo: THREE.BufferGeometry; axis: THREE.Vector3} {
  const c = Math.cos(LEAN), s = Math.sin(LEAN), A = new THREE.Vector3(c, -s, 0), U = new THREE.Vector3(s, c, 0), V = new THREE.Vector3(0, 0, 1), up = new THREE.Vector3(0, 1, 0), parts: THREE.BufferGeometry[] = []
  for (let k = 0; k < 3; k++) { const f = k * Math.PI * 2 / 3, d = A.clone().multiplyScalar(c).addScaledVector(U, s * Math.cos(f)).addScaledVector(V, s * Math.sin(f)).normalize()
    parts.push(new THREE.CylinderGeometry(0.019, 0.019, ARM, 8).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, d)).translate(d.x * ARM / 2, d.y * ARM / 2, d.z * ARM / 2)) }
  parts.push(new THREE.CylinderGeometry(0.07, 0.085, 0.1, 12).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, A)))
  const geo = mergeGeometries(parts)!; for (const p of parts) p.dispose()
  return {geo, axis: A}
}

export function dressWay(o: {scene: THREE.Scene; plan: StandPlan; lite: boolean; model: boolean; club: string | undefined; awayAt?: () => RivalId | null; colours: readonly [string, string]
  std: (c: THREE.ColorRepresentation, m?: THREE.MeshStandardMaterialParameters) => THREE.MeshStandardMaterial; keep: <T extends {dispose(): void}>(x: T) => T}): WayDress {
  const {scene, plan: p, keep, std, lite} = o, len = p.wallZ - p.tunnel.z0, w = p.gate.w
  /* the flight in code */
  const plain: THREE.Object3D[] = [], box = keep(new THREE.BoxGeometry(1, 1, 1)), grey = keep(std('#77736b', {roughness: 0.92}))
  const put = (sx: number, sy: number, sz: number, y: number, d: number, m: THREE.Material = grey) => { const q = new THREE.Mesh(box, m); q.scale.set(sx, sy, sz); q.position.set(0, y, p.wallZ - d); q.receiveShadow = true; scene.add(q); plain.push(q) }
  put(w, 0.1, WAY.foot + 0.6, -0.05, WAY.foot / 2 - 0.3); put(w, LIFT, len - TOP, LIFT / 2, (TOP + len) / 2)
  { const n = WAY.steps - 1, im = new THREE.InstancedMesh(box, grey, n), m = new THREE.Matrix4(); for (let i = 0; i < n; i++) { const h = (i + 1) * WAY.riser; im.setMatrixAt(i, m.makeScale(w, h, WAY.tread).setPosition(0, h / 2, p.wallZ - WAY.foot - (i + 0.5) * WAY.tread)) }
    im.receiveShadow = true; im.computeBoundingSphere(); im.name = 'way-steps'; scene.add(im); plain.push(im) }
  const dark = keep(std('#3a3d45', {roughness: 0.9})); put(w, 0.4, WAY.foot + 1, 3.25, (WAY.foot + 1) / 2, dark); put(w, 0.4, len - WAY.foot - 1, 5.6, (len + WAY.foot + 1) / 2, dark)
  /* the turnstile's arms */
  const tri = tripod(), arms = new THREE.Mesh(keep(tri.geo), keep(std('#c9ccce', {metalness: 0.7, roughness: 0.32}))); arms.position.set(-0.5, 0.88, p.wallZ - (WAY.t0 + WAY.t1) / 2); arms.name = 'way-arms'; arms.visible = false; arms.userData.role = 'turnstile'; scene.add(arms)
  /* the light in the mouth: three thin sheets of it, the nearest the faintest, gone as the lens comes to them */
  const sheets: {m: THREE.Mesh; d: number; a: number}[] = [], glow = {geo: keep(new THREE.PlaneGeometry(5.5, 3.1)), map: null as THREE.Texture | null}
  if (typeof document !== 'undefined') { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d')
    if (g) { const r = g.createRadialGradient(32, 26, 2, 32, 30, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.55, 'rgba(255,255,255,.5)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64)
      glow.map = keep(new THREE.CanvasTexture(cv))
      for (const [d, a] of (lite ? [[10.4, 0.2], [8.2, 0.12]] : [[10.6, 0.17], [9, 0.11], [7.2, 0.08]]) as [number, number][]) { const m = new THREE.Mesh(glow.geo, keep(new THREE.MeshBasicMaterial({map: glow.map, color: '#eaf1fb', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false})))
        m.position.set(0, LIFT + 1.5 - (10.6 - d) * 0.34, p.wallZ - d); m.name = 'way-light'; m.visible = false; m.renderOrder = 4; m.userData.noMirror = true; m.userData.role = 'light'; scene.add(m); sheets.push({m, d, a}) } } }
  /* the model of the year, or of the ground he is a guest of */
  let kit: RoomKit | null = null, key = '', gone = false, fresh = false; keep({dispose: () => { gone = true; kit?.dispose(); kit = null }})
  const lay = (year: number) => { if (!o.model || typeof window === 'undefined') return
    const away = o.awayAt?.() ?? null, style = wayStyle(o.club, year, away), k = `${style}:${away ?? ''}`; if (k === key) return; key = k
    const [clubP, clubS] = away ? RIVALS[away].colours : o.colours
    void loadRoomKit(`way-${style}`, lite, {clubP, clubS}).then(next => { if (!next || gone || k !== key) { next?.dispose(); return }
      kit?.dispose(); kit = next; next.group.position.set(0, 0, p.wallZ); scene.add(next.group); next.group.updateMatrixWorld(true)
      // its pieces stand loose in the scene, so a phone's far cut (look/phoneCull.ts rootFar) reaches them
      for (const m of [...next.group.children]) scene.attach(m)
      fresh = true }) }
  // the flight in code stands until the model is ready to be drawn (stage.ts `settled`): from the street the gate never looks in on a bare wall
  const handOver = () => { if (!fresh || !kit) return; const ready = scene.userData.settled as ((m: THREE.Material) => boolean) | undefined
    if (ready && !Object.values(kit.parts).flat().every(m => ([] as THREE.Material[]).concat(m.material).every(ready))) return
    fresh = false; for (const m of plain) m.removeFromParent(); arms.visible = true }
  const turn = new THREE.Quaternion()
  return {drawn: () => !kit, update({year, heroZ, eyeZ, lit, ultras}) {
    lay(year); handOver(); for (const m of kit?.parts.ultras ?? []) m.visible = ultras
    if (arms.visible) arms.quaternion.copy(turn.setFromAxisAngle(tri.axis, -(heroZ === null ? 0 : armTurn(p.wallZ - heroZ)) * Math.PI * 2))
    const eye = eyeZ === null ? -99 : p.wallZ - eyeZ
    for (const s of sheets) { const near = Math.max(0, Math.min(1, (s.d - eye - 0.6) / 3)), on = eye > -30 && near > 0; s.m.visible = on; if (on) (s.m.material as THREE.MeshBasicMaterial).opacity = s.a * near * (1 - 0.45 * lit) }
  }}
}
