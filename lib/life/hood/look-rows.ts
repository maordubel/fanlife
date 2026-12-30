/**
 * LIFE · the hood — WHAT HE IS LOOKING AT, SEEN WHILE IT IS TOLD (rule life-the-turn-is-seen). THE WORKER's own words for a
 * thing of the house ("A black and white photograph: Dad, young, no moustache…") were read over his back and an empty wall
 * (played 29.12.2026). The thing is in his hands now and the lens is on it, for as long as it is told. One row a thing,
 * filmed by family-kit.ts; `LOOK_AT` says which of the conversations is about which. Only what the words do not put
 * somewhere else ("on the fridge, under a magnet", "it stays in its drawer"): that is looked at where it is. Dad's paper
 * lies open on the table, so the lens goes to the table.
 */
import type {Row} from './family-kit'
import type {FilmThing} from './triumph'

const held = (thing: FilmThing['id'], his: Row['his'], hero: Row['hero'] = 'hold'): Row => ({who: null, at: 'none', does: 'look', lens: 'on', his, hero, thing: [thing, 'h'], replies: {}})
export const LOOK_ROWS: Readonly<Record<string, Row>> = {
  photo: held('photo', ['surprised', 'warm']),
  radio: held('radio', ['worried', 'worried']),
  phone: held('phone', ['neutral', 'warm'], 'phone'),
  note: held('note', ['neutral', 'worried']),
  paper: {who: null, at: 'none', does: 'look', lens: 'lies', his: ['neutral', 'smile'], hero: 'look', replies: {}},
}
export const LOOK_AT: Readonly<Record<string, keyof typeof LOOK_ROWS>> = {
  'family-photo': 'photo', 'kitchen-table': 'paper', 'radio-a6': 'radio', 'radio-a6-dead': 'radio', 'h24-ticket': 'phone', 'h24-card-1': 'note',
}
