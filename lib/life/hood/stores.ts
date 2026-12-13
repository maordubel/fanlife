/**
 * LIFE · the hood — TWO STORES, ONE ENGINE (GOLD bible §21; owner, 13.12.2026: virtual in the game, a link out to the
 * real shop). Pure.
 *
 * The club shop is the club's own, in its era: entrance window → shirt wall → heritage case → counter. The FAN LIFE store
 * is contemporary and opens only when his life has reached the present (`FANLIFE_FROM`): no modern brand in a child's
 * 1980s street. Both read the same kits (`things.ts`) and the same wardrobe (`wardrobe.ts`):
 *   · the WINDOW is this week's shirt (`kioskWindow`): the one he can buy, with his own money, never on credit; short of
 *     money, he can ask the counter to hold it for three days (GOLD G04), one hold at a time;
 *   · the WALL is every season he has lived: owned ones he can put on, the others he can hold up and try on (a preview,
 *     nothing changes hands); the hanger he picks is empty while it is in his hands;
 *   · the HERITAGE CASE is the club's shirts from before he was born: looked at, never sold;
 *   · the COUNTER carries the door to the real shop, from eighteen only (`realShop.ts`).
 * Nothing in the story waits on a purchase, and leaving needs no quota: he can walk out from any shelf.
 */
import {kioskWindow, reservation, wardrobe, type WardState} from './wardrobe'
import {SHIRT_PRICE} from './slip'
import {realShopOf} from './realShop'
import {yearOf, type HoodThings, type KitThing} from './things'

export type StoreId = 'club' | 'fanlife'
/** the first year the FAN LIFE store exists in a life (it is a store of today) */
export const FANLIFE_FROM = 2020

export type WallShirt = KitThing & {state: 'owned' | 'window' | 'lived'}
export type Store = {
  id: StoreId
  /** this week's shirt; `until` when it is held for him; `hold` when he may ask the counter to keep it (short of money, no hold yet) */
  window: {kit: KitThing; price: number; can: boolean; until?: number; hold: boolean} | null
  wall: WallShirt[]
  heritage: KitThing[]
  /** the real shop's door at the counter, or null (under eighteen) */
  real: string | null
  money: number
}

/** the stores open to him now: the club shop always (once he has a shirt to his name), FAN LIFE's only in the present */
export function storesOpen(born: number | null | undefined, age: number): StoreId[] {
  const y = yearOf(born, age)
  return y !== null && y >= FANLIFE_FROM ? ['club', 'fanlife'] : ['club']
}

export function storeOf(id: StoreId, o: {clubId: string; things: HoodThings | null | undefined; ward: WardState; money: number; week: number; day?: number; born: number | null | undefined; age: number}): Store {
  const w = wardrobe(o.things, o.ward), win = kioskWindow(o.things, o.ward, o.money, o.week, o.day)
  const owned = new Set(w.owned.map(x => x.year)), y = yearOf(o.born, o.age), birth = typeof o.born === 'number' ? o.born : null
  const lived = [...w.owned, ...w.missing].sort((a, b) => a.year - b.year)
  const wall: WallShirt[] = lived.map(k => ({...k, state: owned.has(k.year) ? 'owned' : win && win.kit.year === k.year ? 'window' : 'lived'}))
  const heritage = birth === null ? [] : (o.things?.kits ?? []).filter(k => k.year < birth && (y === null || k.year <= y)).sort((a, b) => b.year - a.year).slice(0, 8)
  return {id, window: id === 'club' && win ? {kit: win.kit, price: SHIRT_PRICE, can: win.can, ...(win.until !== undefined ? {until: win.until} : {}), hold: !win.can && !reservation(o.ward, o.week, o.day)} : null, wall: id === 'club' ? wall : [], heritage, real: realShopOf(o.clubId, o.age), money: o.money}
}

/** trying a shirt on is a preview: it changes nothing he owns, and only a shirt on the wall can be held up */
export function tryOn(s: Store, year: number): WallShirt | null {
  return s.wall.find(k => k.year === year) ?? null
}
