/**
 * LIFE · the works on HaTehiya, number 14, and Har-Tov at the end of their court (rule life-hartov-front): the block walls on
 * their blue frame, the open ground floor he walks in under, the galleries round the court, the door. Built in Blender after
 * the owner's photographs (scripts/life/blender/hartov). The city kit lays nothing on the walls this draws (hatehiya.ts →
 * courtDraws). It comes when he comes near; until then plain walls in its colours stand there.
 */
import * as THREE from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {createCourtCats} from './courtCats'
import {beforeWorks, inCourt, WORKS, type WorksCourt} from '@/lib/life/hood/district/hatehiya'

type V = {x: number; z: number}
type Keep = <T extends {dispose(): void}>(v: T) => T
/** the size it was built at: the court, the building's height, two bays of the street wall */
export const HARTOV = {w: 14, d: 15, h: 10.5, bays: 9.8} as const
const DIR = '/life/city/hartov/'
/** from how far it is asked for */
export const HARTOV_REACH = {lite: 90, desk: 150} as const

/** where the street wall's lengths stand, each two bays wide: metres from the wall's east end, and how much it is stretched */
export function streetBays(c: WorksCourt): {t: number; sx: number}[] {
  return [[0, c.from], [c.from + c.wide, c.wall.L]].flatMap(([a, b]) => { const n = Math.max(1, Math.round((b! - a!) / HARTOV.bays)), w = (b! - a!) / n; return Array.from({length: n}, (_, i) => ({t: a! + i * w, sx: w / HARTOV.bays})) })
}
/** which board hangs over the door, and whether the court has its plants and its deck: both came with the new one */
export const boardOf = (year: number): 'sign-old' | 'sign-new' => year >= WORKS.board ? 'sign-new' : 'sign-old'

export type Hartov = {update(eye: V): void; setEvening(lit: number): void}
export function createHartov(x: {parent: THREE.Group; court: WorksCourt; h: number; /** the story's year now: he grows up in the one street */ year: () => number; lite: boolean; keep: Keep; send?: (t: THREE.Texture[]) => Promise<void>}): Hartov {
  const c = x.court, G = new THREE.Group(), reach = x.lite ? HARTOV_REACH.lite : HARTOV_REACH.desk, sy = x.h / HARTOV.h, ry = Math.atan2(c.wall.nx, c.wall.nz), at = inCourt(c, 0, 0), eyeAt = inCourt(c, c.wide / 2, 0)
  G.name = 'district-hartov'; x.parent.add(G)
  // what stands there before it has come: the blue band, the block over it, the dark under it (and a line that never brings it keeps them)
  const plain: THREE.Mesh[] = []
  for (const [t0, t1, ground] of [[0, c.from, true], [c.from, c.from + c.wide, false], [c.from + c.wide, c.wall.L, true]] as const) for (const [y0, y1, colour] of [[0, 2.95, '#4a4f53'], [2.95, 3.5, '#1d56c4'], [3.5, HARTOV.h, '#9b9183']] as const) {
    if (!y0 && !ground) continue
    const m = new THREE.Mesh(x.keep(new THREE.PlaneGeometry(t1 - t0, (y1 - y0) * sy)), x.keep(new THREE.MeshStandardMaterial({color: colour, roughness: 0.9}))), q = beforeWorks(c.wall, (t0 + t1) / 2, 0)
    m.position.set(q.x, (y0 + y1) / 2 * sy, q.z); m.rotation.y = ry; m.name = 'hartov-plain'; plain.push(m); G.add(m)
  }
  let asked = false, gone = false, lit = 0, at0 = NaN, hung = '', face: THREE.MeshStandardMaterial | null = null; const late: THREE.Object3D[] = [], boards = new Map<string, Promise<THREE.Texture>>(); let work: THREE.MeshBasicMaterial | null = null; const own: THREE.MeshStandardMaterial[] = []
  x.keep({dispose() { gone = true }})
  const cats = createCourtCats({parent: G, court: c, year: x.year, lite: x.lite, keep: x.keep})
  // in the evening the court's lamps are on: its own colours, a little of them, without the day. The office (a man in the shade at
  // his screen, behind the window left of the door) has its own lamp all day
  const glow = () => { for (const m of own) m.emissiveIntensity = 0.18 * lit; work?.color.setScalar(0.7 + 0.3 * lit) }
  const picture = async (n: string) => { const t = await new THREE.TextureLoader().loadAsync(`${DIR}${n}${x.lite ? '-m' : ''}.webp`); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = x.lite ? 4 : 8; if (gone) t.dispose(); else x.keep(t); return t }
  // the board of the year, and what came to the court with the new one. The other board is asked for when its year comes
  const boardPicture = (n: string) => { let p = boards.get(n); if (!p) { p = picture(n); boards.set(n, p) } return p }
  const follow = () => { const y = x.year(); if (!face || y === at0) return; at0 = y; for (const o of late) o.visible = y >= WORKS.board
    const n = boardOf(y); if (n !== hung) { hung = n; void boardPicture(n).then(async t => { await x.send?.([t]); if (gone || hung !== n || !face) return; face.map = face.emissiveMap = t; face.needsUpdate = true }).catch(() => { boards.delete(n); hung = '' }) } }
  async function load() {
    const [g, court, street, sign, cutout, office] = await Promise.all([new GLTFLoader().loadAsync(DIR + 'court.glb'), picture('court'), picture('street'), boardPicture(boardOf(x.year())), picture('cutout'), picture('office')])
    const all = [court, street, sign, cutout, office], meshes: THREE.Mesh[] = []; g.scene.traverse(o => { if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh) })
    for (const m of meshes) { (m.material as THREE.Material).dispose(); if (gone) m.geometry.dispose(); else x.keep(m.geometry) }
    if (gone) return
    await x.send?.(all); if (gone) return
    const std = (map: THREE.Texture, o: THREE.MeshStandardMaterialParameters = {}) => x.keep(new THREE.MeshStandardMaterial({map, roughness: 0.85, metalness: 0, ...o})), leaf = std(cutout, {alphaTest: 0.45, side: THREE.DoubleSide}), room = std(court, {emissive: '#fff1dd', emissiveMap: court, emissiveIntensity: 0})
    work = x.keep(new THREE.MeshBasicMaterial({map: office}))
    const by: Record<string, THREE.Material> = {court: room, now: room, street: std(street), sign: std(sign, {roughness: 0.55, emissive: '#fff1dd', emissiveMap: sign, emissiveIntensity: 0}), rail: leaf, green: leaf, office: work!}
    face = by.sign as THREE.MeshStandardMaterial; hung = [...boards.keys()][0]!; own.push(room, face); glow()
    for (const m of meshes) {
      const k = Object.keys(by).find(k => m.name.startsWith(k)); if (!k) continue; if (k === 'now' || k === 'green') late.push(m)
      if (k === 'street') {
        const list = streetBays(c), im = x.keep(new THREE.InstancedMesh(m.geometry, by.street!, list.length)), o = new THREE.Object3D()
        list.forEach((b, i) => { const q = beforeWorks(c.wall, b.t, 0); o.position.set(q.x, 0, q.z); o.rotation.y = ry; o.scale.set(b.sx, sy, 1); o.updateMatrix(); im.setMatrixAt(i, o.matrix) })
        im.name = 'hartov-street'; im.castShadow = !x.lite; im.receiveShadow = true; im.computeBoundingSphere(); G.add(im); continue
      }
      m.material = by[k]!; m.name = `hartov-${k}`; m.receiveShadow = true; m.castShadow = !x.lite && k !== 'sign' && k !== 'rail' && k !== 'office'
      m.position.set(at.x, 0, at.z); m.rotation.set(0, ry, 0); m.scale.set(c.wide / HARTOV.w, sy, c.deep / HARTOV.d); G.add(m)
    }
    for (const m of plain) G.remove(m)
    follow()
  }
  return {
    update(eye) { cats.update(eye); follow(); if (!asked && Math.hypot(eye.x - eyeAt.x, eye.z - eyeAt.z) < reach) { asked = true; void load().catch(() => { /* the plain walls stay */ }) } },
    setEvening(l) { lit = Math.max(0, Math.min(1, l)); glow() },
  }
}
