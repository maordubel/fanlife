/**
 * LIFE · LEOFOROS, WHERE ITS PEOPLE STAND AND SIT: the same format as old Bloomfield's (hood/bloomfield/slots.ts), from this
 * ground's measures (plan.json, and rows.json beside it, both read by the Blender build, so feet are on real steps). Pure.
 *
 * The real frame: x along the pitch, y up from the grass, z across it, the avenue at −z. His end is Gate 13's, the west
 * curve under Lycabettus: he looks east, the avenue's stand on his left. The family stand is the long one by Tsocha street:
 * it looks across at the avenue. He always looks along −z in the game, so the ground is turned to him.
 */
import type {GroundLight, Stretch} from '../away/slots'
import {measuredRows, toMeasured, turnMeasured, type MeasuredRow, type MeasuredView} from '../measured'
import {LEOFOROS_SEATS} from './era'
import PLAN from './plan.json'
import ROWS from './rows.json'

export type LeoforosView = Exclude<MeasuredView, 'visitors'>
/** a real place in the stand's frame, and a real direction turned the same way */
export const toLeoforos = (view: LeoforosView, x: number, y: number, z: number) => toMeasured(PLAN.own, view, x, y, z)
export const turnLeoforos = turnMeasured

/** a guess, marked as one: the visitors have the corner by the avenue on the scoreboard's side */
export const VISITORS = 'ne'

/** the stands he looks at, by row */
export const farRows = (view: LeoforosView, year: number, o: {lite: boolean; seed?: number; width?: number; fill?: number} = {lite: false}): Stretch[] =>
  measuredRows(PLAN.own, ROWS.stretches as unknown as MeasuredRow[], view, {...o, seated: year >= LEOFOROS_SEATS, visitors: VISITORS})

/** the light on this ground: by day the sun over Tsocha street, from the south-west; by night the wash of the masts */
export function leoforosLight(view: LeoforosView, night: boolean): GroundLight {
  if (night) return {key: [0, 0.8, -0.6], tint: '#e6edff'}
  const q = turnLeoforos(view, -0.5, 0.56)
  return {key: [q.x, 0.663, q.z], tint: '#fff0de'}
}
