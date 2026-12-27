/**
 * LIFE · WHO SELLS WHAT (owner, 22.12.2026: "remember to separate the shops, and connect correctly to everything relevant
 * to each shop"; rule `life-shops-apart`). Pure.
 *
 * One table names every place in LIFE where something is sold or swapped. Each has its own goods, its own till, its own
 * bag and its own key prefix, and no good, bag, currency or tag crosses from one to another: `bagTakes` is the only way
 * into a bag, and it asks the key's own merchant. The FAN LIFE store is two merchants under one roof: the in-game shelves
 * (pocket money, every age) and the real products (real money, from eighteen, a separate bag, checkout on the site).
 */
import {REAL_SHOP_AGE} from './realShop'

export type MerchantId = 'club-shop' | 'fanlife-store' | 'fanlife-real' | 'swap-room' | 'kiosk' | 'ticket-office' | 'travel-hub' | 'school-swap'
/** `pocket`: the life's own money · `real`: the visitor's money, only ever paid on the site · `swap`: nothing is paid */
export type Currency = 'pocket' | 'real' | 'swap'
export type Merchant = {
  id: MerchantId
  /** where it stands (a place, or the corner of one) */ at: string
  /** every key of its goods begins with this, and no other merchant's does */ prefix: string
  sells: readonly string[]
  /** the one module that says what is on sale and for how much */ source: string
  currency: Currency
  /** the bag its goods go in; null: it sells one thing over the counter and keeps no bag */ bag: 'club' | 'fanlife' | 'real' | null
  ages: {from: number; to: number}
  /** `club`: this life's club only · `club+house`: the club's, then FAN LIFE's own line · `any`: not a club's goods */ scope: 'club' | 'club+house' | 'any'
  /** the renderer's dress for its display and its tags */ look: 'club' | 'fanlife' | 'real' | 'closet' | 'kiosk' | 'office' | 'hub' | 'yard'
  /** who serves, and the words module's key stem for what they say */ clerk: string; voice: string
}

const ALWAYS = {from: 6, to: 120}
export const MERCHANTS: Readonly<Record<MerchantId, Merchant>> = {
  'club-shop': {id: 'club-shop', at: 'shop:club', prefix: 'club:', sells: ['original shirts up to the year he has reached', 'club scarf', 'club cap'], source: 'lib/life/hood/stores.ts storeOf("club")', currency: 'pocket', bag: 'club', ages: ALWAYS, scope: 'club', look: 'club', clerk: 'club-clerk', voice: 'hood.floor.club'},
  'fanlife-store': {id: 'fanlife-store', at: 'shop:fanlife', prefix: 'fanlife:', sells: ['reproductions of every season worn up to his year', 'the store’s scarf', 'the store’s cap', 'the store’s own designs: tees, sweatshirts, bucket hats'], source: 'lib/life/hood/stores.ts storeOf("fanlife")', currency: 'pocket', bag: 'fanlife', ages: ALWAYS, scope: 'club+house', look: 'fanlife', clerk: 'fanlife-clerk', voice: 'hood.floor.fanlife'},
  'fanlife-real': {id: 'fanlife-real', at: 'shop:fanlife', prefix: 'real:', sells: ['the live products of the FAN LIFE shop'], source: 'lib/shop/store.ts publicShop() through lib/clubs/life/goods.ts', currency: 'real', bag: 'real', ages: {from: REAL_SHOP_AGE, to: 120}, scope: 'club+house', look: 'real', clerk: 'fanlife-clerk', voice: 'hood.floor.real'},
  'swap-room': {id: 'swap-room', at: 'shop:fanlife/curtain', prefix: 'closet:', sells: ['his own real shirts, worn in the game'], source: 'lib/life/hood/swapRoom.ts over his closet on the site', currency: 'swap', bag: null, ages: ALWAYS, scope: 'any', look: 'closet', clerk: 'fanlife-clerk', voice: 'hood.swap'},
  kiosk: {id: 'kiosk', at: 'kiosk', prefix: 'kiosk:', sells: ['the season’s shirt in the window', 'bread', 'the paper', 'the slip', 'an envelope of stickers'], source: 'lib/life/hood/wardrobe.ts, bread.ts, slip.ts, packets.ts', currency: 'pocket', bag: null, ages: ALWAYS, scope: 'club', look: 'kiosk', clerk: 'kiosk', voice: 'hood.kiosk'},
  'ticket-office': {id: 'ticket-office', at: 'venue:ticket', prefix: 'ticket:', sells: ['one ticket a week'], source: 'lib/life/hood/places/ticketOffice.ts', currency: 'pocket', bag: null, ages: ALWAYS, scope: 'club', look: 'office', clerk: 'ticket-clerk', voice: 'hood.ticket'},
  'travel-hub': {id: 'travel-hub', at: 'venue:travel', prefix: 'fare:', sells: ['the fare to an away match'], source: 'lib/life/hood/trip.ts', currency: 'pocket', bag: null, ages: ALWAYS, scope: 'club', look: 'hub', clerk: 'driver', voice: 'hood.trip'},
  'school-swap': {id: 'school-swap', at: 'school:yard', prefix: 'sticker:', sells: ['stickers, one for another'], source: 'lib/life/hood/school.ts', currency: 'swap', bag: null, ages: {from: 6, to: 17}, scope: 'club', look: 'yard', clerk: 'classmate', voice: 'hood.school'},
}
export const MERCHANT_IDS = Object.keys(MERCHANTS) as MerchantId[]

/** whose good a key is: exactly one merchant's, or nobody's */
export const merchantOf = (key: string): Merchant | null => MERCHANT_IDS.map(id => MERCHANTS[id]).find(m => key.startsWith(m.prefix)) ?? null
export const openTo = (id: MerchantId, age: number): boolean => age >= MERCHANTS[id].ages.from && age <= MERCHANTS[id].ages.to

export type BagId = NonNullable<Merchant['bag']>
export type Bags = Readonly<Record<BagId, readonly string[]>>
export const NO_BAGS: Bags = {club: [], fanlife: [], real: []}
/** may this good go in that bag, at his age? Only its own merchant's bag ever takes it. */
export const bagTakes = (bag: BagId, key: string, age: number): boolean => { const m = merchantOf(key); return !!m && m.bag === bag && openTo(m.id, age) }
export const bagAdd = (b: Bags, bag: BagId, key: string, age: number): Bags => (!bagTakes(bag, key, age) || b[bag].includes(key) ? b : {...b, [bag]: [...b[bag], key]})
export const bagDrop = (b: Bags, bag: BagId, key: string): Bags => (b[bag].includes(key) ? {...b, [bag]: b[bag].filter(k => k !== key)} : b)

/** the merchants whose goods stand in one of the two walk-in shops, at his age */
export const merchantsIn = (shop: 'club' | 'fanlife', age: number): MerchantId[] => (shop === 'club' ? (['club-shop'] as const) : (['fanlife-real', 'fanlife-store'] as const)).filter(id => openTo(id, age))
