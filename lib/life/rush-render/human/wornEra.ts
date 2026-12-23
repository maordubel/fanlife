/**
 * LIFE · what a person may wear in a year (owner, 1.12.2026: "as close as possible to THE WORKER's pictures, small details
 * included; nothing out of its decade"). Pure: no three, no DOM.
 *
 * Every piece the renderer can put on a body (`Acc_*`, a look's `Look_*`, the second hairstyle, the school bag) has the
 * years a street may show it, in the same form as the street's own things (`../era.ts → EraItem`). THE WORKER's plates are
 * the reference for what the 1980s and 1990s people carry: a flat cap, round or square glasses, a knitted club scarf, a
 * canvas school bag, bangles, an apron (pogi80/pogi90, rachel/rachel90, amit/amit90, efi/efi96, barry96). Things that would
 * date a person later (wireless earphones, a phone in the hand, a smartwatch, a nylon sports backpack with a logo) are listed
 * with their first year so a later round can add them without a 1985 street ever showing them.
 */
import type {EraItem} from '../era'

/** the worn things, by the first and last year a LIFE street may show them on a person (null: still about) */
export const WORN_ITEMS: Readonly<Record<string, EraItem>> = {
  'cap-flat': {id: 'cap-flat', from: 1900, to: null},
  'beanie': {id: 'beanie', from: 1950, to: null},
  'glasses-round': {id: 'glasses-round', from: 1900, to: null},
  'glasses-square': {id: 'glasses-square', from: 1965, to: null},
  'moustache': {id: 'moustache', from: 1900, to: null},
  'beard': {id: 'beard', from: 1900, to: null},
  'school-bag': {id: 'school-bag', from: 1950, to: null},
  'scarf-knit': {id: 'scarf-knit', from: 1950, to: null},
  'apron': {id: 'apron', from: 1900, to: null},
  'bangles': {id: 'bangles', from: 1900, to: null},
  // a supporter's own flag on a stick
  'hand-flag': {id: 'hand-flag', from: 1900, to: null},
  'hair-second': {id: 'hair-second', from: 1900, to: null},
  // not drawn yet; here so nothing ever brings them early
  'walkman-headphones': {id: 'walkman-headphones', from: 1980, to: 2005},
  'mobile-in-hand': {id: 'mobile-in-hand', from: 2000, to: null},
  'smartphone-in-hand': {id: 'smartphone-in-hand', from: 2010, to: null},
  'wireless-earphones': {id: 'wireless-earphones', from: 2017, to: null},
  'smartwatch': {id: 'smartwatch', from: 2015, to: null},
  'baseball-cap-back': {id: 'baseball-cap-back', from: 1990, to: null},
}

/** the renderer's piece names → the worn thing they are. A piece with no row is never worn (a test holds the map whole). */
export const PIECE_ITEM: Readonly<Record<string, keyof typeof WORN_ITEMS>> = {
  Acc_cap_flat: 'cap-flat', Hair_hat: 'cap-flat', Acc_beanie: 'beanie', Acc_glasses_round: 'glasses-round', Acc_glasses_square: 'glasses-square',
  Acc_moustache: 'moustache', Acc_beard: 'beard', Acc_backpack: 'school-bag', Look_scarf: 'scarf-knit', Look_flag: 'hand-flag', Look_apron: 'apron', Look_bangles: 'bangles',
  Hair2: 'hair-second', pack: 'school-bag',
}

/** may a person in a street of this year wear this piece? (no year: the street is undated, anything of today) */
export function wornIn(piece: string, year: number | null | undefined): boolean {
  const id = PIECE_ITEM[piece]; if (!id) return false
  if (year === null || year === undefined) return true
  const it = WORN_ITEMS[id]!
  return year >= it.from && (it.to === null || year <= it.to)
}
