/**
 * LIFE · the open world — HIS ROOM, AS IT GROWS (plan: `lib/life/hood/room.ts → roomDress`). Built inside the flat's own
 * group (`look/home.ts`), so it is drawn only when the flat is, and rebuilt only when the dress changes.
 *
 * Seen from the one high lens of the flat, so the things that matter lie where a lens over the street can read them:
 * his name on the rug by the bed and on the door's lintel, the family photograph on the desk and over it, the pennant
 * over the bed's head, the scarf over the bed's foot, the shirt on the cupboard, the stubs on the wall by the bed. The
 * club's two colours come through the colour policy; the only letters are his own name. No face, no fact.
 */
import {headFont} from '../../type'
import * as THREE from 'three'
import type {HomePlan} from '@/lib/life/hood/places/home'
import type {RoomDress} from '@/lib/life/hood/room'
import {roomKey} from '@/lib/life/hood/room'
import {POSTERS} from '@/lib/life/paperwork'
import {pin, pinUp, type HousePaper} from './housePrint'

export type RoomCtx = {parent: THREE.Object3D; plan: HomePlan; club: string; second: string; /** the street's paper (housePrint.ts) */ paper?: HousePaper}

const canvas = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void): THREE.CanvasTexture | null => {
  if (typeof document === 'undefined') return null
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'); if (!g) return null
  draw(g); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t
}

/** his name, in a child's capitals: cream on the club's colour, a stripe of the second colour under it */
const nameTex = (name: string, club: string, second: string, w = 512, h = 160) => canvas(w, h, g => {
  g.fillStyle = club; g.fillRect(0, 0, w, h); g.fillStyle = second; g.fillRect(0, h * 0.8, w, h * 0.1)
  const n = name.toUpperCase().slice(0, 14) || '·'
  g.fillStyle = '#fff6e6'; g.textAlign = 'center'; g.textBaseline = 'middle'
  let px = Math.floor(h * 0.62); g.font = headFont(px)
  while (g.measureText(n).width > w * 0.86 && px > 20) { px -= 4; g.font = headFont(px) }
  // a little crooked: a child stitched it
  g.save(); g.translate(w / 2, h * 0.42); g.rotate(-0.025); g.fillText(n, 0, 0); g.restore()
})

/** the family photograph: drawn figures in a frame (Dad tall, Mum, him small between them; in the teens a second one of him and his mate) */
const photoTex = (club: string, two: boolean) => canvas(256, 200, g => {
  g.fillStyle = '#6b4a2e'; g.fillRect(0, 0, 256, 200); g.fillStyle = '#efe2c4'; g.fillRect(12, 12, 232, 176)
  const sky = g.createLinearGradient(0, 12, 0, 188); sky.addColorStop(0, '#9fb6c8'); sky.addColorStop(1, '#e9d9b4'); g.fillStyle = sky; g.fillRect(20, 20, 216, 160)
  const fig = (x: number, hgt: number, top: string) => { const base = 176; g.fillStyle = '#3c3530'; g.fillRect(x - 7, base - hgt * 0.42, 14, hgt * 0.42); g.fillStyle = top; g.fillRect(x - 11, base - hgt * 0.8, 22, hgt * 0.4); g.fillStyle = '#d9b08c'; g.beginPath(); g.arc(x, base - hgt * 0.88, hgt * 0.1, 0, Math.PI * 2); g.fill() }
  if (two) { fig(100, 120, club); fig(156, 116, '#4b5a6b') } else { fig(78, 140, '#4b5a6b'); fig(178, 126, '#a1604f'); fig(128, 84, club) }
})

const pennantTex = (club: string, second: string) => canvas(256, 128, g => {
  g.fillStyle = club; g.beginPath(); g.moveTo(0, 0); g.lineTo(256, 64); g.lineTo(0, 128); g.closePath(); g.fill()
  g.fillStyle = second; g.fillRect(0, 0, 26, 128); g.beginPath(); g.arc(70, 64, 22, 0, Math.PI * 2); g.fill()
})

const shirtTex = (club: string, second: string) => canvas(200, 200, g => {
  g.fillStyle = club; g.beginPath(); g.moveTo(60, 20); g.lineTo(140, 20); g.lineTo(190, 60); g.lineTo(165, 85); g.lineTo(150, 75); g.lineTo(150, 185); g.lineTo(50, 185); g.lineTo(50, 75); g.lineTo(35, 85); g.lineTo(10, 60); g.closePath(); g.fill()
  g.fillStyle = second; g.fillRect(50, 95, 100, 14); g.beginPath(); g.arc(100, 22, 16, 0, Math.PI); g.fill()
})

export function dressRoom(c: RoomCtx): {set(d: RoomDress): void; dispose(): void} {
  const p = c.plan, B = p.rooms.room, y = p.y, things = new Map(p.things.map(t => [t.id, t]))
  const bed = things.get('bed')!, desk = things.get('desk')!, cup = things.get('cupboard')!, wallA = things.get('wall-a')!
  let group: THREE.Group | null = null, hung: THREE.Object3D | null = null, key = ''
  const owned: {dispose(): void}[] = []
  const own = <T extends {dispose(): void}>(x: T) => { owned.push(x); return x }
  const box = own(new THREE.BoxGeometry(1, 1, 1)), plane = own(new THREE.PlaneGeometry(1, 1))
  const mat = (o: THREE.MeshStandardMaterialParameters) => own(new THREE.MeshStandardMaterial({roughness: 0.85, ...o}))
  const clear = () => { hung?.removeFromParent(); hung = null; if (group) { group.parent?.remove(group); group = null } while (owned.length > 2) owned.pop()!.dispose() }

  const set = (d: RoomDress) => {
    const k = roomKey(d); if (k === key) return; key = k; clear()
    const g = new THREE.Group(); g.name = 'his-room'; group = g; c.parent.add(g)
    const flat = (tex: THREE.Texture | null, w: number, h: number, at: THREE.Vector3, rot: THREE.Euler, fallback: string) => {
      const m = new THREE.Mesh(plane, mat(tex ? {map: own(tex)} : {color: fallback})); m.scale.set(w, h, 1); m.position.copy(at); m.rotation.copy(rot); m.receiveShadow = true; g.add(m); return m }
    const slab = (hex: string, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => { const m = new THREE.Mesh(box, mat({color: hex})); m.scale.set(x1 - x0, y1 - y0, z1 - z0); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); m.castShadow = true; g.add(m); return m }

    // his name: the rug in front of the bed (the lens reads it from above), and the sign on the room's side of the doorway wall
    const rugX = (bed.x0 + bed.x1) / 2 + 0.2, rugZ = bed.z1 + 0.62
    flat(nameTex(d.name, c.club, c.second), 1.5, 0.48, new THREE.Vector3(rugX, y + 0.012, rugZ), new THREE.Euler(-Math.PI / 2, 0, 0), c.club)
    flat(nameTex(d.name, c.club, c.second, 384, 128), 0.66, 0.22, new THREE.Vector3(wallA.x1 - 0.5, y + 1.7, wallA.z0 - 0.015), new THREE.Euler(0, Math.PI, 0), c.club)
    // the family photograph: one stands on the desk, a bigger one hangs over it (the teens add one of him and his mate)
    flat(photoTex(c.club, false), 0.3, 0.24, new THREE.Vector3(desk.x0 + 0.42, y + desk.h + 0.13, desk.z1 - 0.18), new THREE.Euler(-0.35, Math.PI / 2, 0, 'YXZ'), '#efe2c4')
    flat(photoTex(c.club, false), 0.62, 0.48, new THREE.Vector3(B.x0 + 0.012, y + 1.55, (desk.z0 + desk.z1) / 2), new THREE.Euler(0, Math.PI / 2, 0), '#efe2c4')
    if (d.photos === 2) flat(photoTex(c.club, true), 0.46, 0.36, new THREE.Vector3(B.x0 + 0.012, y + 1.5, desk.z0 - 0.45), new THREE.Euler(0, Math.PI / 2, 0), '#efe2c4')
    // the pennant over the bed's head, on the back wall
    if (d.pennant) flat(pennantTex(c.club, c.second), 0.9, 0.45, new THREE.Vector3(B.x0 + 0.014, y + 1.25, (bed.z0 + bed.z1) / 2), new THREE.Euler(0, Math.PI / 2, 0), c.club)
    // the scarf over the bed's foot: the club's wool and its bands, hanging both sides
    if (d.scarf) { const fx = bed.x1 - 0.12; slab(c.club, fx - 0.08, fx + 0.08, y + bed.h, y + bed.h + 0.03, bed.z0 - 0.02, bed.z1 + 0.02)
      for (const z of [bed.z0 - 0.03, bed.z1 + 0.03]) { slab(c.club, fx - 0.08, fx + 0.08, y + 0.08, y + bed.h, z - 0.015, z + 0.015); for (const b of [0.18, 0.34]) slab(c.second, fx - 0.081, fx + 0.081, y + b, y + b + 0.05, z - 0.017, z + 0.017) } }
    // the shirt on its hanger, on the cupboard's front
    if (d.shirt) flat(shirtTex(c.club, c.second), 0.5, 0.5, new THREE.Vector3((cup.x0 + cup.x1) / 2, y + 1.3, cup.z1 + 0.012), new THREE.Euler(0, 0, 0), c.club)
    // the stubs he kept, pinned in rows on the far wall beside the bed
    for (let i = 0; i < d.stubs; i++) { const col = i % 4, row = Math.floor(i / 4), x = bed.x1 + 0.25 + col * 0.2, yy = y + 1.55 - row * 0.17
      const s = slab('#f1e6cc', x - 0.075, x + 0.075, yy - 0.06, yy + 0.06, B.z0 + 0.005, B.z0 + 0.012); s.rotation.z = ((i * 37) % 9 - 4) * 0.02
      slab(c.club, x - 0.075, x + 0.075, yy + 0.03, yy + 0.05, B.z0 + 0.012, B.z0 + 0.016) }
    // the posters he adds as he grows, ours (lib/life/paperwork.ts): two on the far wall past the bed, the rest along the wall
    // of the doorway. They hang in the baked flat as in the drawn one (home.ts keeps `his-posters`), so they are not the group's
    if (d.posters && c.paper) { const x0 = wallA.x0 + 0.85, list = POSTERS.slice(0, d.posters).map((id, i) => { const r = ((i * 37) % 7 - 3) * 0.008, h = id === 'p-sea' ? 0.52 : 0.8
        return i < 2 ? pin(id, 'z+', bed.x1 + 1.3 + i * 0.6, y + 1.55, B.z0 + 0.024, h, r) : pin(id, 'z-', x0 + (i - 2) * 0.68, y + 1.6, wallA.z0 - 0.012, h, r) })
      hung = pinUp(list, c.paper, 'his-posters', own); c.parent.add(hung) }
    // the toys: a ball and a car at six, the ball alone from ten
    if (d.toys === 2) { slab('#b8322e', rugX - 0.5, rugX - 0.32, y, y + 0.08, rugZ + 0.35, rugZ + 0.45); slab('#2e5fb8', rugX - 0.48, rugX - 0.34, y + 0.08, y + 0.13, rugZ + 0.36, rugZ + 0.44) }
  }
  return {set, dispose: () => { clear(); for (const o of owned) o.dispose() }}
}
