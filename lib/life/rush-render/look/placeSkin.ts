/**
 * LIFE · A PLACE'S SKIN, HUNG: the front a street sees and the walls a room has, one picture of each (`placeFront.ts`,
 * `placeWalls.ts`), each on one mesh in front of the plain walls that carry them. Until its picture is painted a wall is its
 * own plain tone, and nobody waits: a front is painted when he comes within `NEAR` metres, a room as he comes to its door,
 * one picture at a time in a quiet moment, and a picture nobody is near is let go (a phone's memory: rule life-crash-box).
 */
import {still} from './painted'
import * as THREE from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {FLOOR, paintFloor, paintWall, ROOM, STRIP} from './placeWalls'
import {frontPlan, paintFront, toneOf, type FrontPlan, type Ink} from './placeFront'

/** how near a front is painted and how far it is let go; the same for a room, from its door */
export const NEAR = {front: [70, 110], room: [16, 34]} as const
type Keep = <T extends {dispose(): void}>(x: T) => T
type Std = (c: THREE.ColorRepresentation, o?: THREE.MeshStandardMaterialParameters) => THREE.MeshStandardMaterial

/** one picture at a time, when the frame has nothing better to do */
const queue: (() => void)[] = []; let busy = false
export const later = (f: () => void) => { queue.push(f); if (busy) return; busy = true
  const w = window as unknown as {requestIdleCallback?: (f: () => void, o: {timeout: number}) => void}
  const next = () => { const job = queue.shift(); try { job?.() } catch (e) { console.warn('LIFE: a wall kept its plain tone', e) } if (queue.length) ask(); else busy = false }, ask = () => (w.requestIdleCallback ? w.requestIdleCallback(next, {timeout: 400}) : setTimeout(next, 30)); ask() }

export type Picture = {mat: THREE.MeshStandardMaterial; near(d: number): void}
/** a material whose picture is there only while somebody is near enough to see it */
export function nearPicture(o: {tone: string; mat: THREE.MeshStandardMaterial; px: [number, number]; m: [number, number]; range: readonly [number, number]; repeat?: boolean; cut?: boolean; paint: (g: CanvasRenderingContext2D) => void; keep: Keep}): Picture {
  const blank = o.keep(new THREE.DataTexture(new Uint8Array([255, 255, 255, o.cut ? 0 : 255]), 1, 1)); blank.colorSpace = THREE.SRGBColorSpace; blank.needsUpdate = true
  // (the blank keeps the material's program the same before and after: a picture arriving compiles nothing)
  o.mat.map = blank; o.mat.color.set(o.tone); let pic: THREE.CanvasTexture | null = null, asked = false, gone = false
  const drop = () => { if (!pic) return; pic.dispose(); pic = null; o.mat.map = blank; o.mat.color.set(o.tone) }
  o.keep({dispose: () => { gone = true; pic?.dispose(); pic = null }})
  return {mat: o.mat, near(d) {
    if (d > o.range[1]) { asked = false; drop(); return }
    if (d > o.range[0] || asked || typeof document === 'undefined') return
    asked = true
    later(() => { if (gone || !asked || pic) return
      const c = document.createElement('canvas'); [c.width, c.height] = o.px; const g = c.getContext('2d'); if (!g) return
      // metres, and up is up
      g.setTransform(c.width / o.m[0], 0, 0, -c.height / o.m[1], 0, c.height); o.paint(g)
      pic = still(new THREE.CanvasTexture(c)); pic.colorSpace = THREE.SRGBColorSpace; pic.anisotropy = 8; if (o.repeat) pic.wrapS = pic.wrapT = THREE.RepeatWrapping
      o.mat.map = pic; o.mat.color.set('#ffffff') })
  }}
}

const facing = (d: 1 | -1) => (d > 0 ? Math.PI : 0)
/** the front's own metres, as the street sees them: `u` from the viewer's left */
export function planOf(id: string, o: {x0: number; x1: number; h: number; dir: 1 | -1; door: {x: number; w: number}}): FrontPlan & {x(u: number): number} {
  const w = o.x1 - o.x0, mid = o.dir > 0 ? o.x1 - o.door.x : o.door.x - o.x0
  return {...frontPlan(id, w, o.h, [mid - o.door.w / 2, mid + o.door.w / 2]), x: u => (o.dir > 0 ? o.x1 - u : o.x0 + u)}
}
/** the front: one sheet a centimetre off the wall, its glass and its door cut through */
export function hangFront(o: {id: string; plan: FrontPlan; x0: number; x1: number; y: number; z: number; dir: 1 | -1; ink: Ink; lite: boolean; std: Std; keep: Keep}): {mesh: THREE.Mesh; pic: Picture} {
  const {w, h} = o.plan, s = Math.min(1024 / w, o.lite ? 78 : 120), tone = toneOf(o.id, o.ink)
  const mat = o.keep(o.std(tone, {roughness: 0.86, alphaTest: 0.5, side: THREE.FrontSide}))
  // (before its picture the sheet is clear, and the plain wall with its glass shows through)
  const mesh = new THREE.Mesh(o.keep(new THREE.PlaneGeometry(w, h)), mat); mesh.position.set((o.x0 + o.x1) / 2, o.y + h / 2, o.z - o.dir * 0.012); mesh.rotation.y = facing(o.dir); mesh.receiveShadow = true; mesh.name = `front:${o.id}`
  const pic = nearPicture({tone, mat, px: [Math.round(w * s), Math.round(h * s)], m: [w, h], range: NEAR.front, cut: true, keep: o.keep, paint: g => paintFront(g, o.id, o.plan, o.ink)})
  return {mesh, pic}
}

export type Wall = {mesh: THREE.Mesh; axis: 'x' | 'z'; at: number}
type Rect = {x0: number; x1: number; z0: number; z1: number}
/** the walls of a place's rooms, seen from inside: both sides, and the far one round the doorway in it */
export function hangWalls(o: {id: string; rooms: readonly (Rect & {/** another room, or the pitch, is through its far wall */ on: boolean; /** its right side is glass and a balcony (ownFlat.ts): no paper there */ glass?: boolean})[]; /** the wall the street is behind: where it stands, the door, the glass's sill and head */ front: {z: number; a: number; b: number; sill: number; head: number}; y: number; high: number; /** how far the wall itself goes on over the ceiling: the lens looks in from above, and saw the street's colour there */ top?: number; dir: 1 | -1; through: number; ink: Ink; lite: boolean; std: Std; keep: Keep}): {walls: Wall[]; pic: Picture} | null {
  const room = ROOM[o.id as keyof typeof ROOM]; if (!room || !o.rooms.length) return null
  const mat = o.keep(o.std(room.wall, {roughness: 0.84})), px = o.lite ? 384 : 768, walls: Wall[] = [], off = 0.006, T = 0.16, stand = new Map<string, {axis: 'x' | 'z'; at: number; list: THREE.BufferGeometry[]}>()
  const sheet = (len: number, v0: number, v1: number, u0: number) => { const g = new THREE.PlaneGeometry(len, v1 - v0), uv = g.getAttribute('uv') as THREE.BufferAttribute
    for (let k = 0; k < uv.count; k++) uv.setXY(k, (u0 + uv.getX(k) * len) / STRIP.w, (v0 + uv.getY(k) * (v1 - v0)) / STRIP.h); return g }
  const put = (len: number, x: number, z: number, yaw: number, axis: 'x' | 'z', at: number, v0 = 0, v1 = o.high, u0 = 0) => { if (len < 0.05) return
    // (the pieces of one wall are one mesh: a wall comes down for the lens whole)
    const k = `${axis}${at.toFixed(2)}${yaw.toFixed(1)}`, w = stand.get(k) ?? {axis, at, list: []}; w.list.push(sheet(len, v0, v1, u0).rotateY(yaw).translate(x, o.y + (v0 + v1) / 2, z)); stand.set(k, w)
    if (o.top && v1 === o.high && o.top > v1 + 0.02) { const g = sheet(len, v1, o.top, u0), uv = g.getAttribute('uv') as THREE.BufferAttribute; for (let q = 0; q < uv.count; q++) uv.setY(q, Math.min(0.996, o.high / STRIP.h - 0.004)); w.list.push(g.rotateY(yaw).translate(x, o.y + (v1 + o.top) / 2, z)) } }
  o.rooms.forEach((r, i) => { const L = r.z1 - r.z0, W = r.x1 - r.x0, cz = (r.z0 + r.z1) / 2, far = o.dir > 0 ? r.z1 : r.z0, zf = far - o.dir * off, yaw = facing(o.dir)
    put(L, r.x0 + off, cz, Math.PI / 2, 'x', r.x0); if (!r.glass) put(L, r.x1 - off, cz, -Math.PI / 2, 'x', r.x1)
    // the back of the partition he came through
    if (i > 0) { const p = o.rooms[i - 1]!, n = o.dir > 0 ? Math.max(r.z0, p.z1 + T) : Math.min(r.z1, p.z0 - T), z = n + o.dir * off, a = o.through - 0.83, b = o.through + 0.83, was = o.dir > 0 ? p.z1 : p.z0
      put(a - r.x0, (r.x0 + a) / 2, z, yaw + Math.PI, 'z', was); put(r.x1 - b, (b + r.x1) / 2, z, yaw + Math.PI, 'z', was); put(b - a, o.through, z, yaw + Math.PI, 'z', was, 2.18, o.high) }
    if (!r.on) { put(W, (r.x0 + r.x1) / 2, zf, yaw, 'z', far); return }
    const a = o.through - 0.83, b = o.through + 0.83; put(a - r.x0, (r.x0 + a) / 2, zf, yaw, 'z', far); put(r.x1 - b, (b + r.x1) / 2, zf, yaw, 'z', far); put(b - a, o.through, zf, yaw, 'z', far, 2.18, o.high) })
  { const r = o.rooms[0]!, f = o.front, z = f.z + o.dir * off, yaw = facing(o.dir) + Math.PI, bit = (x0: number, x1: number, v0: number, v1: number) => put(x1 - x0, (x0 + x1) / 2, z, yaw, 'z', f.z, v0, v1)
    for (const [x0, x1] of [[r.x0, f.a], [f.b, r.x1]] as const) { bit(x0, x1, 0, f.sill); bit(x0, x1, f.head, o.high) } bit(f.a, f.b, 2.35, o.high) }
  for (const s of stand.values()) { const m = new THREE.Mesh(o.keep(mergeGeometries(s.list)!), mat); for (const g of s.list) g.dispose(); m.receiveShadow = true; m.name = `wall:${o.id}`; walls.push({mesh: m, axis: s.axis, at: s.at}) }
  const pic = nearPicture({tone: room.wall, mat, px: [px, Math.round(px * STRIP.h / STRIP.w)], m: [STRIP.w, STRIP.h], range: NEAR.room, repeat: true, keep: o.keep, paint: g => paintWall(g, o.id, o.ink)})
  return {walls, pic}
}
/** a floor with a pattern of its own, or null where the photographed floor stays */
export function patternFloor(o: {id: string; ink: Ink; lite: boolean; std: Std; keep: Keep}): {pic: Picture; m: number} | null {
  const f = (FLOOR as Record<string, {m: number}>)[o.id]; if (!f) return null
  const px = o.lite ? 256 : 512; return {m: f.m, pic: nearPicture({tone: '#a79a88', mat: o.keep(o.std('#a79a88', {roughness: o.id === 'flat_luxury' ? 0.3 : 0.42})), px: [px, px], m: [f.m, f.m], range: NEAR.room, repeat: true, keep: o.keep, paint: g => paintFloor(g, o.id, o.ink)})}
}
