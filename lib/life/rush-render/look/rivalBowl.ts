import {RIVALS, modelOf, rivalRows, rivalStands, type GroundModel, type RivalId} from '@/lib/life/hood/rivals/ground'
import GOUMAS from '@/lib/life/hood/goumas/boards.json'
import KARAISKAKIS from '@/lib/life/hood/karaiskakis/boards.json'
import OAKA from '@/lib/life/hood/oaka/boards.json'
import type {MeasuredView} from '@/lib/life/hood/measured'
import {measuredBowl, type MeasuredCtx, type MeasuredGround} from './measuredBowl'
import type {Hung} from './outdoorPrint'

/** LIFE · inside Nikos Goumas, inside Karaiskakis and inside the Olympic Stadium (rule docs/rules/life-rival-grounds.md), the way Leoforos is drawn. */
const BOARDS = {goumas: GOUMAS, karaiskakis: KARAISKAKIS, oaka: OAKA} as unknown as Readonly<Record<GroundModel, Partial<Record<'terrace' | 'seats', (Hung & {zone: string})[]>>>>
/** the zones a view leaves out: the stand he is in is drawn by its own end instead */
export const RIVAL_HIDDEN: Readonly<Record<MeasuredView, readonly string[]>> = {family: ['south', 'own-ultras'], ultras: ['west', 'own-family'], visitors: ['east', 'own-family']}
export const rivalShows = (node: string, view: MeasuredView): boolean => !RIVAL_HIDDEN[view].includes(node.split('.')[0]!.replace(/-mix$/, ''))
const banks = (id: RivalId, year: number) => year >= RIVALS[id].seats ? 'seats' as const : 'terrace' as const
export const rivalBoards = (id: RivalId, view: MeasuredView, year: number): Hung[] => (BOARDS[modelOf(id)][banks(id, year)] ?? []).filter(b => !RIVAL_HIDDEN[view].includes(b.zone))
  .map(b => view === 'visitors' && b.zone === 'own-ultras' ? {...b, p: b.p.map(([x, y, z]) => [-x!, y, -z!]) as unknown as typeof b.p} : b)

const spec = (id: RivalId): MeasuredGround => ({
  name: id, own: RIVALS[id].own, key: y => banks(id, y), part: y => { const m = modelOf(id); return !rivalStands(id, y) ? null : m === 'karaiskakis' ? 'karaiskakis/inside-seats' : `${m}/inside-${banks(id, y)}` },
  shows: rivalShows, boards: (v, y) => rivalBoards(id, v, y), rows: (v, y, lite) => rivalRows(id, v, y, lite),
})
export const rivalBowl = (c: MeasuredCtx, id: RivalId) => measuredBowl(c, spec(id))
