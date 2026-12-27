/**
 * LIFE · SHOPPING ON FOOT (owner, 22.12.2026: "the most realistic buying, a true experience of walking in a shop"). Pure.
 *
 * What stands on each display slot, and what his hands are doing. `fillSlots` puts the shop's goods on the plan's slots;
 * `step` is the whole visit: he faces a thing, takes it, turns it, carries it to the mirror, lays it over his arm, hangs
 * it back, puts it on the counter, pays, walks out with the bag. Money moves only in `stores.commit`, which the host calls
 * when `paid` is stepped; real products never reach that till (rule `life-shops-apart`).
 */
import type {ShopId} from './places/shop'
import type {ShopSlot, SlotKind} from './shopSlots'
import type {Item, Store} from './stores'
import type {GoodForm, RealGood} from './realGoods'
import {bagAdd, bagDrop, merchantOf, NO_BAGS, openTo, type BagId, type Bags} from './merchants'

export type FloorForm = GoodForm | 'shirt' | 'scarf'
export type FloorGood = {key: string; form: FloorForm; /** null: drawn by the renderer in the club's colours */ src: string | null; real: RealGood | null; item: Item | null}
export type Placed = {slot: ShopSlot; good: FloorGood}

const TAKES: Record<SlotKind, readonly FloorForm[]> = {
  hang: ['tee', 'hoodie', 'jacket', 'tote', 'shirt'], dress: ['hoodie', 'jacket', 'tee', 'shirt'], fold: ['tee', 'hoodie', 'jacket', 'towel', 'shirt'],
  cap: ['cap'], shelf: ['mug', 'pillow', 'puzzle', 'case', 'book', 'sticker', 'other'], scarf: ['scarf'], frame: ['frame', 'poster'],
}
const PRINT_FORM = {tee: 'tee', sweat: 'hoodie', bucket: 'cap'} as const
export const goodOfItem = (i: Item): FloorGood => ({key: i.key, form: i.type === 'shirt' ? 'shirt' : i.type === 'print' ? PRINT_FORM[i.garment] : i.type === 'wear' ? 'tee' : i.id, src: i.type === 'shirt' ? i.kit.src : i.type === 'acc' ? null : i.src, real: null, item: i})
export const goodOfReal = (r: RealGood): FloorGood => ({key: r.key, form: r.form, src: r.pic, real: r, item: null})
/** a real product takes at most this share of a kind's slots: the store's own shelves never empty of in-game goods */
export const REAL_SHARE = 0.5

/** the goods on the slots: from eighteen the FAN LIFE store's real products take the lead slots, the shop's in-game goods the rest */
export function fillSlots(shop: ShopId, slots: readonly ShopSlot[], store: Store, real: readonly RealGood[], age: number): Placed[] {
  const out = new Map<string, FloorGood>(), kinds = [...new Set(slots.map(s => s.kind))]
  const pool = shop === 'fanlife' && openTo('fanlife-real', age) ? real.map(goodOfReal) : [], used = new Set<string>()
  for (const k of kinds) {
    const of = slots.filter(s => s.kind === k).sort((a, b) => Number(!!b.lead) - Number(!!a.lead))
    // a frame or a shelf has no in-game goods of its own, so real ones may fill it; a hanger, a table, a stand is shared
    const max = k === 'frame' || k === 'shelf' ? of.length : Math.ceil(of.length * REAL_SHARE)
    let n = 0
    for (const s of of) { if (n >= max) break; const g = pool.find(x => !used.has(x.key) && TAKES[k].includes(x.form)); if (!g) break; used.add(g.key); out.set(s.id, g); n++ }
  }
  const win = store.window?.item ?? null, wall = [...(win ? [win as Item] : []), ...store.wall.filter(i => i.key !== win?.key)].filter(i => i.type === 'shirt').map(goodOfItem)
  const acc = (id: 'scarf' | 'cap') => { const a = store.accessories.find(x => x.id === id); return a ? goodOfItem(a) : null }
  // the store's own designs and the seasons' shirts by turns, a design first; hats among the caps
  const own = store.prints.filter(x => x.garment !== 'bucket').map(goodOfItem), rail = own.length ? Array.from({length: Math.max(own.length, wall.length) * 2}, (_, n) => { const l = n % 2 && wall.length ? wall : own; return l[(n >> 1) % l.length]! }) : wall
  const hats = store.prints.filter(x => x.garment === 'bucket').map(goodOfItem), capAcc = acc('cap'), heads = [...hats, ...(capAcc ? [capAcc] : [])]
  let i = 0, h = 0
  for (const s of [...slots].sort((a, b) => Number(!!b.lead) - Number(!!a.lead))) {
    if (out.has(s.id)) continue
    const g = s.kind === 'scarf' ? acc('scarf') : s.kind === 'cap' || s.kind === 'shelf' ? heads[h++ % Math.max(1, heads.length)] ?? null : rail.length ? rail[i++ % rail.length]! : null
    if (g) out.set(s.id, g)
  }
  return slots.flatMap(slot => { const good = out.get(slot.id); return good ? [{slot, good}] : [] })
}

export type View = 'floor' | /** everything in the shop, on one page */ 'list' | 'hand' | 'details' | 'mirror' | 'counter' | 'paid' | 'terminal'
export type Floor = {
  view: View
  /** what is in his hands, and the slot it came off (that slot stands empty while he has it) */ hand: {key: string; slot: string; /** picked from the list: putting it back opens the list again */ list?: boolean} | null
  /** over his arm: each merchant's goods in its own bag */ bags: Bags
  /** the slot each carried thing came off, so it goes back to its own place */ from: Readonly<Record<string, string>>
  /** the paper bag he walks out with, and whose it is */ carrying: ShopId | null
}
export const FLOOR0: Floor = {view: 'floor', hand: null, bags: NO_BAGS, from: {}, carrying: null}
export type FloorEvent =
  | {t: 'take'; key: string; slot: string} | {t: 'list'} | {t: 'back'} | {t: 'arm'; age: number} | {t: 'details'} | {t: 'close'} | {t: 'mirror'} | {t: 'counter'} | {t: 'terminal'}
  | {t: 'drop'; key: string} | {t: 'paid'; shop: ShopId} | {t: 'left'; /** past the door: what is not paid stays */ shop: ShopId}

export const bagOf = (key: string): BagId | null => merchantOf(key)?.bag ?? null
const without = (r: Readonly<Record<string, string>>, key: string) => { const {[key]: _, ...rest} = r; return rest }

export function step(f: Floor, e: FloorEvent): Floor {
  switch (e.t) {
    case 'take': return (f.view === 'floor' || f.view === 'list') && !f.hand ? {...f, view: 'hand', hand: {key: e.key, slot: e.slot, ...(f.view === 'list' ? {list: true} : {})}} : f
    case 'list': return f.hand ? f : {...f, view: 'list'}
    case 'back': return {...f, view: f.hand?.list ? 'list' : 'floor', hand: null}
    case 'arm': { if (!f.hand) return f; const bag = bagOf(f.hand.key), bags = bag ? bagAdd(f.bags, bag, f.hand.key, e.age) : f.bags
      const view = f.hand.list ? 'list' as const : 'floor' as const
      return bags === f.bags ? {...f, view, hand: null} : {...f, view, hand: null, bags, from: f.hand.slot ? {...f.from, [f.hand.key]: f.hand.slot} : f.from} }
    case 'details': return f.hand ? {...f, view: 'details'} : f
    case 'mirror': return f.view === 'counter' ? f : {...f, view: 'mirror'}
    case 'counter': return {...f, view: 'counter'}
    case 'terminal': return {...f, view: 'terminal'}
    case 'close': return {...f, view: f.view === 'details' && f.hand ? 'hand' : f.view === 'mirror' && f.hand ? 'hand' : 'floor'}
    case 'drop': { const bag = bagOf(e.key); return bag ? {...f, bags: bagDrop(f.bags, bag, e.key), from: without(f.from, e.key)} : f }
    case 'paid': return {...f, view: 'paid', carrying: e.shop, bags: {...f.bags, [e.shop]: []}, from: Object.fromEntries(Object.entries(f.from).filter(([k]) => bagOf(k) !== e.shop))}
    // nothing unpaid leaves the shop: the arm and the hands are empty past the door; the real list is only a list and stays
    case 'left': return f.hand || f.bags[e.shop].length || f.view !== 'floor' ? {...f, view: 'floor', hand: null, bags: {...f.bags, [e.shop]: []}, from: Object.fromEntries(Object.entries(f.from).filter(([k]) => bagOf(k) !== e.shop))} : f
  }
}
/** everything this shop sells for the game's money, on one page: what he can pay for first, what is his already last */
export type Shelf = 'shirts' | 'designs' | 'extras'
export function catalogue(store: Store): {shelf: Shelf; good: FloorGood; price: number; owned: boolean; /** what he is missing for it */ need: number}[] {
  const seen = new Set<string>(), all = [...(store.window ? [store.window.item as Item] : []), ...store.wall, ...store.prints, ...store.accessories].filter(i => !seen.has(i.key) && !!seen.add(i.key))
  const rank = (x: {owned: boolean; need: number}) => x.owned ? 2 : x.need ? 1 : 0
  return all.map(i => ({shelf: (i.type === 'shirt' ? 'shirts' : i.type === 'print' ? 'designs' : 'extras') as Shelf, good: goodOfItem(i), price: i.price, owned: !!i.owned, need: i.owned ? 0 : Math.max(0, i.price - store.money)})).sort((a, b) => rank(a) - rank(b))
}
/** the slots standing empty: what is in his hands, and what is over his arm */
export const emptied = (f: Floor): string[] => [...(f.hand?.slot ? [f.hand.slot] : []), ...Object.values(f.from)]

/* ───── the shop floor and the game's screens ───── */
/** the floor is one visit for the whole street session: only the screens before the street drop it (and what he carries) */
export const floorLives = (screen: string, /** where a panel goes back to: settings and help also open over the title */ back: string | null = null): boolean => !['boot', 'title', 'name', 'intro'].includes(screen) && back !== 'title'
/** the screens that are the floor's own: the walk, and its own hold of it. Under any other it is covered, never emptied */
export const floorOwns = (screen: string, /** the shop's own modal is up */ modal: boolean): boolean => screen === 'playing' || (screen === 'store' && !modal)
/** a hand is busy under the 'store' screen: the picture is drawn and its clock runs (the lens goes to the hand, the glass, the till) */
export const floorMoves = (screen: string, busy: boolean): boolean => screen === 'store' && busy
/** what one step back does to the floor (Escape, the phone's Back): what is in his hands goes back, a paid till is left, a panel closes */
export const floorBack = (view: View): 'put-back' | 'leave-till' | 'close' | null => view === 'floor' ? null : view === 'hand' ? 'put-back' : view === 'paid' ? 'leave-till' : 'close'
