/**
 * LIFE · the hood — TWO STORES, ONE ENGINE (GOLD bible §21; owner, 13.12.2026). Pure.
 *
 * He walks into both shops in the street (`places/shop.ts`); this is what is on their shelves and how buying works.
 *   · THE FAN LIFE STORE is there from the first day to the last (owner: "from the first moment to the last"). It sells
 *     REPRODUCTIONS of every season the club has worn up to the year he has reached — the collector's way to fill the
 *     years he never lived — and the FAN LIFE line's own scarf and cap.
 *   · THE CLUB SHOP sells ORIGINALS: this season's shirt, and the old seasons it still has in stock (a collector's
 *     price, dearer the older they are). Never a shirt from after the year he has reached.
 *   · The store's own line (24.12.2026): the site's designs as clothes of the game (`life/store/prints.ts`), the club's first
 *     and then FAN LIFE's; pocket money only, worn from the cupboard (`shopWear.ts`).
 *   · Original, reproduction and virtual are three different things, said on the tag (bible §21).
 *   · Everything is bought with his own pocket money (the fictional ledger): a basket, one confirmation that shows the
 *     balance before and after, all or nothing (no partial purchase, never a debt). The window's shirt can be kept
 *     behind the counter for three days when he is short (GOLD G04: `wardrobe.reserveShirt`).
 *   · The real shop is a separate basket at the counter's terminal, from eighteen only, behind a saved exit
 *     (`realShop.ts`): it changes nothing in the story.
 */
import {SHIRT_PRICE} from './slip'
import {kioskWindow, reservation, wardrobe, type WardState} from './wardrobe'
import {realShopOf} from './realShop'
import {printFile, printsFor, type PrintGarment, type PrintRef} from '../store/prints'
import {printFlag} from './shopWear'
import {closetForSale, hasWear, tileOf, wearFlag} from './closet'
import {yearOf, type HoodThings, type KitThing} from './things'

export type StoreId = 'club' | 'fanlife'
export type ShirtKind = 'original' | 'reproduction'
/** what kind of copy of a season he owns: `shirtkind:<year>` (absent: an original, as every shirt was before the shops) */
export const kindFlag = (year: number) => `shirtkind:${year}`
export const wearKey = (id: string) => `fanlife:wear:${id}`
export const accFlag = (id: string) => `owned:acc:${id}`

export type ShirtItem = {key: string; type: 'shirt'; kind: ShirtKind; kit: KitThing; price: number; owned: boolean}
export type AccItem = {key: string; type: 'acc'; id: 'scarf' | 'cap'; store: StoreId; price: number; owned: boolean}
/** something of the store's own line, by its design and garment */
export type PrintItem = {key: string; type: 'print'; ref: PrintRef; garment: PrintGarment; title: string; src: string; price: number; owned: boolean}
/** clothes for the street: trousers, shoes, a jacket (closet.ts) */
export type WearItem = {key: string; type: 'wear'; id: string; src: string; price: number; owned: boolean}
export type Item = ShirtItem | AccItem | PrintItem | WearItem

/** a reproduction costs the same whatever its year; an original of an old season costs more the older it is (stock is rare) */
export const REPRO_PRICE = 4, ACC_PRICE = {scarf: 2, cap: 2} as const, PRINT_PRICE: Readonly<Record<PrintGarment, number>> = {tee: 3, sweat: 5, bucket: 2}
export function originalPrice(year: number, now: number): number {
  const age = Math.max(0, now - year)
  return age <= 1 ? SHIRT_PRICE : SHIRT_PRICE + Math.min(12, Math.ceil(age / 4))
}

export type Store = {
  id: StoreId
  /** this week's shirt in the window (club shop): `until` when held for him, `hold` when he may ask for it to be held */
  window: {item: ShirtItem; can: boolean; until?: number; hold: boolean} | null
  /** the wall: every season on sale here, newest first */
  wall: ShirtItem[]
  accessories: AccItem[]
  /** the store's own designs: FULL PRINT first (the club shop has none) */
  prints: PrintItem[]
  /** the clothes rail (the club shop has none) */
  clothes: WearItem[]
  /** the heritage case: the club's shirts before he was born, looked at (they are on the wall here too, for a price) */
  heritage: KitThing[]
  /** the real shop's door at the terminal, or null (under eighteen) */
  real: string | null
  money: number
}

export const STORES: readonly StoreId[] = ['club', 'fanlife']
/** both shops are always open to him (owner, 13.12.2026) */
export const storesOpen = (): StoreId[] => [...STORES]

export type StoreCtx = {clubId: string; things: HoodThings | null | undefined; ward: WardState; money: number; week: number; day?: number; born: number | null | undefined; age: number}

export function storeOf(id: StoreId, o: StoreCtx): Store {
  const now = yearOf(o.born, o.age), w = wardrobe(o.things, o.ward), owned = new Set(w.owned.map(x => x.year))
  const kindOf = (y: number): ShirtKind | null => (owned.has(y) ? (o.ward.flags[kindFlag(y)] === 'reproduction' ? 'reproduction' : 'original') : null)
  const sold = (o.things?.kits ?? []).filter(k => now !== null && k.year <= now).sort((a, b) => b.year - a.year)
  const kind: ShirtKind = id === 'club' ? 'original' : 'reproduction'
  // owning a reproduction does not own the original: the club shop still sells it; owning either covers the reproduction
  const wall: ShirtItem[] = sold.map(k => ({key: `${id}:shirt:${k.year}`, type: 'shirt', kind, kit: k, price: kind === 'original' ? originalPrice(k.year, now ?? k.year) : REPRO_PRICE, owned: kind === 'original' ? kindOf(k.year) === 'original' : kindOf(k.year) !== null}))
  const win = id === 'club' ? kioskWindow(o.things, o.ward, o.money, o.week, o.day) : null, wi = win ? wall.find(x => x.kit.year === win.kit.year) : null
  const accessories: AccItem[] = (['scarf', 'cap'] as const).map(a => ({key: `${id}:acc:${a}`, type: 'acc', id: a, store: id, price: ACC_PRICE[a], owned: !!o.ward.flags[accFlag(`${id}:${a}`)]}))
  const prints: PrintItem[] = id === 'fanlife' ? printsFor(o.clubId, o.age).flatMap(d => d.garments.map(g => ({key: `fanlife:print:${d.id}.${g}`, type: 'print' as const, ref: `${d.id}.${g}` as PrintRef, garment: g, title: d.title, src: printFile(d.id, g), price: PRINT_PRICE[g], owned: !!o.ward.flags[printFlag(`${d.id}.${g}`)]}))) : []
  const clothes: WearItem[] = id === 'fanlife' ? closetForSale(now).map(g => ({key: wearKey(g.id), type: 'wear' as const, id: g.id, src: tileOf(g, o.clubId), price: g.get.price, owned: hasWear(g, {flags: o.ward.flags, done: []})})) : []
  const heritage = typeof o.born === 'number' ? sold.filter(k => k.year < (o.born as number)).slice(0, 8) : []
  return {
    id, wall, accessories, prints, clothes, heritage, real: realShopOf(o.clubId, o.age), money: o.money,
    window: win && wi ? {item: {...wi, price: SHIRT_PRICE}, can: win.can, ...(win.until !== undefined ? {until: win.until} : {}), hold: !win.can && !reservation(o.ward, o.week, o.day)} : null,
  }
}

/** every item on this shop's shelves, by key (the window's own price first) */
export function itemOf(s: Store, key: string): Item | null {
  return [...(s.window ? [s.window.item] : []), ...s.wall, ...s.accessories, ...s.prints, ...s.clothes].find(i => i.key === key) ?? null
}

/** the basket: the virtual items only (the real shop's basket lives in the real shop); an owned item is never added twice */
export type Basket = readonly string[]
export function addToBasket(b: Basket, s: Store, key: string): string[] {
  const it = itemOf(s, key); return !it || it.owned || b.includes(key) ? [...b] : [...b, key]
}
export const removeFromBasket = (b: Basket, key: string): string[] => b.filter(k => k !== key)
export function basketItems(b: Basket, s: Store): Item[] { return b.map(k => itemOf(s, k)).filter((x): x is Item => !!x && !x.owned) }

/** U25: the confirmation's numbers — the exact items, the total, the balance before and after; `ok` only when he can pay all of it */
export function checkout(b: Basket, s: Store): {items: Item[]; total: number; before: number; after: number; ok: boolean} {
  const items = basketItems(b, s), total = items.reduce((n, i) => n + i.price, 0)
  return {items, total, before: s.money, after: s.money - total, ok: items.length > 0 && total <= s.money}
}

/** the purchase in one transaction: the years bought, the flags that say what kind each is, the money left; null when it cannot be paid */
export function commit(b: Basket, s: Store, ward: WardState): {bought: number[]; flags: Record<string, string | number | boolean>; money: number} | null {
  const c = checkout(b, s); if (!c.ok) return null
  const bought = new Set(ward.bought), flags: Record<string, string | number | boolean> = {...ward.flags}
  for (const i of c.items) {
    if (i.type === 'shirt') { bought.add(i.kit.year); if (i.kind === 'original' || flags[kindFlag(i.kit.year)] !== 'original') flags[kindFlag(i.kit.year)] = i.kind }
    else if (i.type === 'print') flags[printFlag(i.ref)] = true
    else if (i.type === 'wear') flags[wearFlag(i.id)] = true
    else flags[accFlag(`${i.store}:${i.id}`)] = true
  }
  return {bought: [...bought].sort((x, y) => x - y), flags, money: c.after}
}

/**
 * The older fan at the heritage case says "I remember that shirt" only of a shirt the archive has verified: a row of the
 * kit index (it has an id) drawn from an exact reconstruction (GOLD §19: "only if verified memory binding"). Of anything
 * else he says nothing; no memory is invented for a shirt the archive cannot vouch for.
 */
export const elderKnows = (k: KitThing | null | undefined): boolean => !!k?.id && !!k.src
