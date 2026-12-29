/**
 * LIFE · Har-Tov, precision machining, HaTehiya 14 (rule life-hartov-front): the works opposite Bloomfield, its entrance as it
 * is. The front (the board, the open leaf, the bars, the painted concrete) and the room behind the door are built in Blender
 * off the works' own photograph (scripts/life/blender/hartov) and stand in two bays of the long works' own wall, which the
 * city kit leaves open for them (cityFronts.ts → OPEN). They come when he comes near; until then the bays are dim glass.
 */
import * as THREE from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {WORKS} from '@/lib/life/hood/district/hatehiya'
import {baysOf, OPEN, storeysOf, type Composed, type FrontWall} from './cityFronts'

type V = {x: number; z: number}
type Keep = <T extends {dispose(): void}>(v: T) => T
/** the works' building in the city's plan (13138: the long bar on HaTehiya), and what of its street wall is Har-Tov's */
export const HARTOV = {club: WORKS.club, building: WORKS.building, bays: 2, w: 6.654, h: 3.5, paint: '#516879'} as const
const DIR = '/life/city/hartov/'
/** from how far it is asked for: before the kit takes the far wall down (cityKit.ts → REACH.mid) */
export const HARTOV_REACH = {lite: 74, desk: 118} as const

/** is this the wall Har-Tov's door is in: the works' long side on the street */
export const isHartov = (club: string, building: number, w: {L: number; nz: number}): boolean => club === HARTOV.club && building === HARTOV.building && w.L > 60 && w.nz > 0.8
/** the works' front with Har-Tov's bays left open, in the building's blue-grey */
export function hartovFront(own: Composed): Composed {
  return {...own, ground: own.ground?.map((g, b) => b < HARTOV.bays ? OPEN : g), paint: HARTOV.paint, wall: '#c9ccca'}
}
/** where the front stands: its left end as the street sees it, its turn, how much the wall stretches it */
export function hartovPlace(w: FrontWall): {x: number; z: number; ry: number; sx: number; sy: number; door: V} {
  const ry = Math.atan2(w.nx, w.nz), tx = Math.cos(ry), tz = -Math.sin(ry), from = (w.e.x - w.a.x) * tx + (w.e.z - w.a.z) * tz >= 0 ? w.a : w.e
  const sx = w.L / baysOf(w.L) * HARTOV.bays / HARTOV.w, sy = w.h / storeysOf(w.h) / HARTOV.h, d = WORKS.door
  return {x: from.x, z: from.z, ry, sx, sy, door: {x: from.x + tx * d + w.nx * 1.2, z: from.z + tz * d + w.nz * 1.2}}
}

export type Hartov = {update(eye: V): void; setEvening(lit: number): void}
export function createHartov(x: {parent: THREE.Group; wall: FrontWall; lite: boolean; keep: Keep; send?: (t: THREE.Texture[]) => Promise<void>}): Hartov {
  const p = hartovPlace(x.wall), G = new THREE.Group(), reach = x.lite ? HARTOV_REACH.lite : HARTOV_REACH.desk
  G.name = 'district-hartov'; G.position.set(p.x, 0, p.z); G.rotation.y = p.ry; G.scale.set(p.sx, p.sy, 1); x.parent.add(G)
  // what is seen in the open bays before the front has come (and on a line that never brings it)
  const dim = new THREE.Mesh(x.keep(new THREE.PlaneGeometry(HARTOV.w, HARTOV.h)), x.keep(new THREE.MeshStandardMaterial({color: '#4c5c68', roughness: 0.9}))); dim.position.set(HARTOV.w / 2, HARTOV.h / 2, -0.02); dim.name = 'hartov-dim'; G.add(dim)
  let asked = false, gone = false, lit = 0, room: THREE.MeshBasicMaterial | null = null
  x.keep({dispose() { gone = true }})
  // the tubes are on all day: by day the room is dimmer than the street, in the evening it is the light on the pavement
  const glow = () => room?.color.setScalar(0.72 + 0.28 * lit)
  const picture = async (n: string) => { const t = await new THREE.TextureLoader().loadAsync(`${DIR}${n}${x.lite && n !== 'glass' ? '-m' : ''}.webp`); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = x.lite ? 4 : 8; return t }
  async function load() {
    const [g, front, inside, sign, glass] = await Promise.all([new GLTFLoader().loadAsync(DIR + 'front.glb'), picture('front'), picture('inside'), picture('sign'), picture('glass')])
    const all = [front, inside, sign, glass], meshes: THREE.Mesh[] = []; g.scene.traverse(o => { if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh) })
    for (const m of meshes) { (m.material as THREE.Material).dispose(); if (gone) m.geometry.dispose(); else x.keep(m.geometry) }
    for (const t of all) if (gone) t.dispose(); else x.keep(t)
    if (gone) return
    await x.send?.(all); if (gone) return
    room = x.keep(new THREE.MeshBasicMaterial({map: inside})); glow()
    const by: Record<string, THREE.Material> = {
      front: x.keep(new THREE.MeshStandardMaterial({map: front, roughness: 0.82, metalness: 0})), inside: room,
      sign: x.keep(new THREE.MeshStandardMaterial({map: sign, roughness: 0.55, metalness: 0})),
      glass: x.keep(new THREE.MeshStandardMaterial({map: glass, roughness: 0.25, metalness: 0, transparent: true, depthWrite: false})),
    }
    for (const m of meshes) { const k = Object.keys(by).find(k => m.name.startsWith(k)); if (!k) continue; m.material = by[k]!; m.name = `hartov-${k}`; m.receiveShadow = k === 'front' || k === 'sign'; m.position.set(0, 0, 0); G.add(m) }
    G.remove(dim)
  }
  return {
    update(eye) { if (!asked && Math.hypot(eye.x - p.door.x, eye.z - p.door.z) < reach) { asked = true; void load().catch(() => { /* the bays stay dim */ }) } },
    setEvening(l) { lit = Math.max(0, Math.min(1, l)); glow() },
  }
}
