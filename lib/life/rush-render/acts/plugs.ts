/**
 * LIFE · the acts in the street — the pictures of the acts written as one file each (`acts3d/plug.ts`). Each gets the
 * same kit (the bench every set is made on, the terrace, the ball, the club's colours) and gives back one group.
 */
import * as THREE from 'three'
import type {ArenaFrame, PlugKind} from '@/lib/life/hood/acts3d/types'
import type {createUltras, Grip} from './ultras'
import type {createEnd} from './set'
import {drawThrong} from './throng'
import {drawHush} from './hush'
import {drawLevel} from './level'
import {drawTurn} from './turn'
import {drawPanes} from './panes'
import {drawFace} from './face'
import {drawFlight} from './flight'
import {drawSquare} from './square'
import {drawAerial} from './aerial'
import {drawWind} from './wind'
import {drawLift} from './lift'
import {drawPapers} from './papers'
import {drawFogged} from './fogged'
import {drawColours} from './colours'
import {drawEar} from './ear'
import {drawPatch} from './patch'
import {drawStack} from './stack'
import {drawWash} from './wash'
import {drawTin} from './tin'
import {drawDrawer} from './drawer'
import {drawPacket} from './packet'
import {drawPost} from './post'
import {drawRing} from './ring'
import {drawLines} from './lines'
import {drawFree} from './free'

export type PictureKit = {
  keep: <T extends {dispose(): void}>(x: T) => T
  lite: boolean
  bench: ReturnType<typeof createUltras>['bench']
  end: ReturnType<typeof createEnd>
  ball: THREE.Mesh
  cA: string; cB: string; accent: string; /** the one of the club's colours that is most of a colour */ strong: string; chalk: string; dark: string; warn: string
  paint: THREE.Material; stone: THREE.Material
  basic: (p: THREE.MeshBasicMaterialParameters) => THREE.MeshBasicMaterial
  /** the town's paper (look/housePrint.ts): the one sheet the whole street shares */ paper: () => THREE.Material
  /** a colour this club never wears */ banned: (hex: string) => boolean
  blob: THREE.CanvasTexture; ring: THREE.CanvasTexture; arrow: THREE.CanvasTexture; soft: THREE.CanvasTexture
}
export type ActPicture = {
  group: THREE.Group
  /** ask for its set and its people once (called every frame, answers at once); `come`: they are in, or could not be had */
  need?(): void
  come?(): Promise<unknown>
  draw(f: ArenaFrame): void
  /** after the bodies are posed: what lies in a hand is put there */
  hold?(f: ArenaFrame, grip: Grip): void
  /** the end's own terrace stands behind it at this distance (null or absent: it does not) */
  terrace?(f: ArenaFrame): number | null
  /** the end is far off or he stands on its steps: he is as high as the act says */
  steps?: boolean
}
const MAKE: Record<PlugKind, (o: PictureKit) => ActPicture> = {throng: drawThrong, hush: drawHush, level: drawLevel, turn: drawTurn, panes: drawPanes, face: drawFace, flight: drawFlight, square: drawSquare, aerial: drawAerial, wind: drawWind, lift: drawLift, papers: drawPapers, fogged: drawFogged, colours: drawColours, ear: drawEar, patch: drawPatch, drawer: drawDrawer, packet: drawPacket, post: drawPost, ring: drawRing, lines: drawLines, free: drawFree, stack: drawStack, wash: drawWash, tin: drawTin}
export const isPlug = (k: string): k is PlugKind => k in MAKE
/**
 * A picture is built the first time its act is asked for, never at the street's opening: together they hold more
 * geometry than every other act (12.6 of 14.8 MB on a phone), and most lives open one or none of them on a given evening.
 * Until then its place in the scene is an empty group.
 */
export function createPlugs(o: PictureKit) {
  const groups = Object.fromEntries(Object.keys(MAKE).map(k => [k, new THREE.Group()])) as Record<PlugKind, THREE.Group>, made: Partial<Record<PlugKind, ActPicture>> = {}
  const of = (k: PlugKind): ActPicture => { let p = made[k]; if (!p) { p = MAKE[k](o); made[k] = p; p.group.visible = true; groups[k].add(p.group) } return p }
  return {of, groups, made: (k: PlugKind) => !!made[k], need: (k: PlugKind) => of(k).need?.(), come: async (k: PlugKind) => { of(k).need?.(); await of(k).come?.() }, draw: (f: ArenaFrame) => { if (isPlug(f.scene.k)) of(f.scene.k).draw(f) }}
}
