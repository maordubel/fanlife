/**
 * LIFE · the acts in the street — the pictures of the acts written as one file each (`acts3d/plug.ts`). Each gets the
 * same kit (the bench every set is made on, the terrace, the ball, the club's colours) and gives back one group.
 */
import type * as THREE from 'three'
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

export type PictureKit = {
  keep: <T extends {dispose(): void}>(x: T) => T
  lite: boolean
  bench: ReturnType<typeof createUltras>['bench']
  end: ReturnType<typeof createEnd>
  ball: THREE.Mesh
  cA: string; cB: string; accent: string; chalk: string; dark: string; warn: string
  paint: THREE.Material; stone: THREE.Material
  basic: (p: THREE.MeshBasicMaterialParameters) => THREE.MeshBasicMaterial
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
const MAKE: Record<PlugKind, (o: PictureKit) => ActPicture> = {throng: drawThrong, hush: drawHush, level: drawLevel, turn: drawTurn, panes: drawPanes, face: drawFace, flight: drawFlight}
export const isPlug = (k: string): k is PlugKind => k in MAKE
export function createPlugs(o: PictureKit) {
  const of = Object.fromEntries(Object.entries(MAKE).map(([k, make]) => [k, make(o)])) as Record<PlugKind, ActPicture>
  const groups = Object.fromEntries(Object.entries(of).map(([k, p]) => [k, p.group])) as Record<PlugKind, THREE.Group>
  return {of, groups, need: (k: PlugKind) => of[k].need?.(), come: async (k: PlugKind) => { of[k].need?.(); await of[k].come?.() }, draw: (f: ArenaFrame) => { if (isPlug(f.scene.k)) of[f.scene.k].draw(f) }}
}
