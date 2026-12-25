import {leoforosEra, type Leoforos} from '@/lib/life/hood/leoforos/era'
import {farRows, type LeoforosView} from '@/lib/life/hood/leoforos/slots'
import PLAN from '@/lib/life/hood/leoforos/plan.json'
import BOARDS from '@/lib/life/hood/leoforos/boards.json'
import type {MeasuredView} from '@/lib/life/hood/measured'
import {measuredBowl, type MeasuredCtx, type MeasuredGround} from './measuredBowl'
import type {Hung} from './outdoorPrint'

/**
 * LIFE · inside Leoforos (rule docs/rules/life-leoforos-measured.md): the measured ground round the end he stands in, the
 * way old Bloomfield's is (look/bloomfieldOld.ts). Behind the goal he is in the west curve, Gate 13's, and looks east at the
 * scoreboard; from the family stand he looks over the grass at the avenue. The street and the inside are two sets that are
 * never seen together, so the ground is turned to each end and nothing in the game's own plan moves.
 */
/** the zones a view leaves out: the stand he is in is drawn by its own end instead */
export const LEOFOROS_HIDDEN: Readonly<Record<LeoforosView, readonly string[]>> = {family: ['south', 'own-ultras'], ultras: ['west', 'own-family']}

/** which nodes of the model a view shows in a year */
export function leoforosShows(name: string, view: LeoforosView, era: Leoforos): boolean {
  const node = name.split('.')[0]!, palette = /-(mix|late)$/.exec(node)?.[1], zone = palette ? node.slice(0, -palette.length - 1) : node
  return !LEOFOROS_HIDDEN[view].includes(zone) && (!palette || palette === era.seats)
}
/** the boards one of his ends sees */
export const leoforosBoards = (view: LeoforosView, seats: boolean): Hung[] => (BOARDS[seats ? 'seats' : 'terrace'] as unknown as (Hung & {zone: string})[]).filter(b => !LEOFOROS_HIDDEN[view].includes(b.zone))

const home = (v: MeasuredView): LeoforosView => v === 'visitors' ? 'ultras' : v
const LEOFOROS: MeasuredGround = {
  name: 'leoforos', own: PLAN.own, key: y => leoforosEra(y).seats, part: y => leoforosEra(y).banks === 'seats' ? 'leoforos/inside-seats' : 'leoforos/inside-terrace',
  shows: (n, v, y) => leoforosShows(n, home(v), leoforosEra(y)), boards: (v, y) => leoforosBoards(home(v), leoforosEra(y).banks === 'seats'), rows: (v, y, lite) => farRows(home(v), y, {lite, seed: y}),
}
export const leoforosBowl = (c: MeasuredCtx) => measuredBowl(c, LEOFOROS)
