/**
 * LIFE · the way in to the stand (owner, 25.12.2026: "a certain experience of climbing the stairs to the stand, of the stand
 * being revealed, of passing through the gate"). Eleven metres, in the order a supporter meets them: the gate, a low dark
 * concourse at the street's height, the turnstile, fifteen steps up, the landing, and the mouth the whole ground opens in.
 *
 * `d` is metres in from the outer wall. Pure: numbers only. The plan (`places/stand.ts`) takes its floor from here, the picture
 * (`rush-render/look/wayIn.ts`, Blender's `rooms/wayin.py`) is built to the same numbers, and the host walks him through.
 * No source gives the real stairs of any of the grounds: their number and the turnstile's place are the game's own (docs/life/stand-stairs.md).
 */
import {oldBloomfield} from '../bloomfield/era'
import {rivalGround, type RivalId} from '../rivals/ground'
import type {StandPlan} from './stand'

export const WAY = {/** the first step */ foot: 4.2, steps: 15, tread: 0.3, riser: 0.16, /** the turnstile, from and to */ t0: 3, t1: 3.9, /** half of the way left between its cabinets for the middle of a body */ lane: 0.26, /** where a cut from the gate puts him: the turnstile ahead of him */ land: 2} as const
/** how far the stand's walkway is above the street */
export const LIFT = WAY.steps * WAY.riser
/** where the landing begins */
export const TOP = WAY.foot + (WAY.steps - 1) * WAY.tread

/** the floor `d` metres in: the concourse, a step, the landing */
export const wayY = (d: number): number => d < WAY.foot ? 0 : Math.min(WAY.steps, Math.floor((d - WAY.foot) / WAY.tread + 1e-6) + 1) * WAY.riser
/** the same as a slope: what a lens and a hand on the rail follow */
export const waySlope = (d: number): number => Math.max(0, Math.min(1, (d - WAY.foot + 0.1) / (TOP - WAY.foot + 0.1))) * LIFT
/** the underside of what is over his head (the lowest beam, where there are beams) */
export const wayCeiling = (d: number): number => (d < WAY.foot + 0.57 ? 2.62 : 2.9 + Math.max(0, Math.min(1, (d - WAY.foot - 1) / (TOP - WAY.foot - 1.2))) * 2.1)
/** how far up he has come, 0 at the foot of the stairs, 1 on the landing */
export const wayClimb = (d: number): number => waySlope(d) / LIFT

const mix = (a: number, b: number, k: number) => a + (b - a) * Math.max(0, Math.min(1, k))
/** how far from the middle he may walk `d` metres in: the walls close on the turnstile's one open lane, and open again on the stairs */
export const wayHalf = (d: number, wide: number): number => d <= WAY.t0 ? mix(wide, WAY.lane, (d - 0.7) / (WAY.t0 - 0.7)) : d <= WAY.t1 ? WAY.lane : mix(WAY.lane, wide, (d - WAY.t1) / 1.6)
const inside = (p: StandPlan, x: number, z: number) => z < p.wallZ && z > p.tunnel.z0 && x >= p.tunnel.x0 && x <= p.tunnel.x1
/** where he is once the turnstile has had its say: the rails lead him to the middle as he walks, either way, and never stop him */
export function wayX(p: StandPlan, x: number, z: number): number {
  if (!inside(p, x, z)) return x
  const mid = (p.tunnel.x0 + p.tunnel.x1) / 2, h = wayHalf(p.wallZ - z, p.tunnel.x1 - mid)
  return Math.max(mid - h, Math.min(mid + h, x))
}
/** the turnstile's arms, in turns of a whole circle: his hip pushes one on, and the next is where it was. A picture of where he is, so nothing is counted */
export const armTurn = (d: number): number => Math.max(0, Math.min(1, (d - WAY.t0 - 0.05) / (WAY.t1 - WAY.t0 - 0.1))) / 3
/** between two moments he went through the bar */
export const passedBar = (d0: number, d1: number): boolean => { const m = (WAY.t0 + WAY.t1) / 2; return (d0 < m) !== (d1 < m) && Math.abs(d1 - d0) < 1 }

/** how much of the crowd comes down to him: a hum behind concrete at the turnstile, all of it at the mouth */
export const wayOpen = (d: number): number => { const k = Math.max(0, Math.min(1, (d - 2) / 9)); return 0.16 + 0.84 * k * k }
/** how dark it is round him, 0 in the open: his eyes open to it on the way in, and the ground is white for a moment when he comes out */
export const wayDark = (d: number): number => Math.max(0, Math.min(1, d / 2.4)) * (1 - Math.max(0, Math.min(1, (d - 8.6) / 2.4)))
/** what eyes that are used to the dark do to the light, and how fast they change (a second to open, a little less to shut) */
export const EYES = {open: 0.42, in: 1.1, out: 0.75} as const
export const eyesNow = (was: number, dark: number, dt: number): number => was + (dark - was) * (1 - Math.exp(-dt / (dark > was ? EYES.in : EYES.out)))

/** three ways in, by how the ground was built (`rooms/wayin.py --style`) */
export type WayStyle = 'old' | 'leo' | 'new'
/** the year a ground nobody has measured is taken to have been rebuilt: the game's own, no fact */
const BUILT_ANEW = 2000
export function wayStyle(club: string | null | undefined, year: number, away?: RivalId | null): WayStyle {
  const rival = away ?? rivalGround(club)
  if (rival) return rival === 'goumas' || (rival.startsWith('oaka') && year < 2004) ? 'old' : 'new'
  if (club === 'panathinaikos') return 'leo'
  return (club === 'hapoel-tel-aviv' ? !!oldBloomfield(year) : year < BUILT_ANEW) ? 'old' : 'new'
}

/** who is on the way in on a match day, out of its middle: by the turnstile, on the stairs, on the landing. `face` 0 looks back at the street */
export const wayPeople = (p: StandPlan): {x: number; z: number; face: number; steward?: true}[] => ([
  [1.5, 2.5, -0.9, 1], [-2.15, 5.1, 2.7], [2.25, 9.9, 4.1], // (three: each is a whole person close to a phone's lens)
] as const).map(([x, d, face, s]) => ({x, z: p.wallZ - d, face, ...(s ? {steward: true as const} : {})}))

/**
 * is there anything of somebody on the steps to see from there? While the lens is before the mouth or in the way in, the whole
 * terrace is behind concrete but for what shows through the mouth, over the top step. Everywhere else the answer is yes.
 */
export function seesHim(p: StandPlan, eye: {x: number; y: number; z: number}, him: {x: number; y: number; z: number}): boolean {
  const c = p.wallZ - eye.z, len = p.wallZ - p.tunnel.z0, mid = (p.tunnel.x0 + p.tunnel.x1) / 2, half = p.gate.w / 2
  if (c < -40 || c > len - 0.4 || (c > 0 && Math.abs(eye.x - mid) > half + 1.2) || eye.y > LIFT + 2.8 || him.z > p.tunnel.z0) return true
  const at = (z: number) => (eye.z - z) / (eye.z - him.z), high = him.y + 2.3 /* arms up, and a jump */
  if (Math.abs(eye.x + (him.x - eye.x) * at(p.tunnel.z0) - mid) > half + 0.7) return false
  for (const z of [p.wallZ - TOP, p.railZ]) if (z < eye.z && eye.y + (high - eye.y) * at(z) < LIFT - 0.3) return false
  return true
}
