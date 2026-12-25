/**
 * LIFE · THE CHANGING ROOM: what stands in front of him in one slot (screens: `components/clubs/life/hood/Dressing.tsx`).
 * Every top he can wear hangs on one rail, wherever it came from: the club's shirts (`wardrobe.ts`), the shop's own
 * designs (`shopWear.ts`) and his street clothes (`closet.ts`). In the store the same rail holds only what is for sale. Pure.
 */
import {CLOSET, closetForSale, inYears, shelfOf, SLOTS, tileOf, type ClosetState, type Garment, type Slot} from './closet'
import type {ShopThing} from './shopWear'
import type {WardrobeView} from './wardrobe'

export type Tile = {key: string; kind: 'shirt' | 'print' | 'wear'; ref: string; src: string; on: boolean; has: boolean
  /** a season, a design's name, or null: the thing's own word (`hood.wear.<ref>`) */ season?: string; title?: string; garment?: ShopThing['garment']
  /** what it costs at the FAN LIFE store */ price?: number; /** the chapter that leaves it to him */ won?: string}

const tile = (g: Garment & {has: boolean; on: boolean}, club: string): Tile => ({key: `w:${g.id}`, kind: 'wear', ref: g.id, src: tileOf(g, club), on: g.on, has: g.has, ...('price' in g.get ? {price: g.get.price} : 'won' in g.get ? {won: g.get.won} : {})})
/** the rail of one slot: what he has, then what he can still get */
export function railOf(slot: Slot, s: ClosetState, club: string, ward: WardrobeView | null, prints: readonly ShopThing[]): Tile[] {
  const own = shelfOf(slot, s).map(g => tile(g, club)), shop = prints.filter(p => slot === 'head' ? p.garment === 'bucket' : slot === 'top' && p.garment !== 'bucket').map((p): Tile => ({key: `p:${p.ref}`, kind: 'print', ref: p.ref, src: p.src, on: p.worn, has: true, title: p.title, garment: p.garment}))
  const shirts = slot === 'top' ? (ward?.owned ?? []).filter(o => !o.retired).map((o): Tile => ({key: `s:${o.year}`, kind: 'shirt', ref: String(o.year), src: o.src, on: o.worn, has: true, season: o.season})).reverse() : []
  return [...shirts, ...shop, ...own]
}
/** the store's rail: what has a price this year, his own among it */
export function saleOf(slot: Slot, s: ClosetState, club: string): Tile[] { const sale = new Set(closetForSale(s.year).map(g => g.id)); return shelfOf(slot, s).filter(g => sale.has(g.id)).map(g => tile(g, club)).sort((a, b) => Number(a.has) - Number(b.has)) }
/** something new from his own cupboard in every slot: what "surprise me" puts on (`n` a number that is another each time) */
export function mixOf(s: ClosetState, club: string, ward: WardrobeView | null, prints: readonly ShopThing[], n: number): Tile[] {
  return SLOTS.flatMap((slot, i) => { const r = railOf(slot, s, club, ward, prints).filter(t => t.has && !t.on); if (!r.length || i > 2 && (n + i) % 3 === 0) return []; return [r[Math.abs(Math.imul(n + 1, 2654435761 + i * 40503) >>> 8) % r.length]!] })
}
/** what a chapter has just left him, once it is over */
export const wonBy = (mission: string, year: number | null): Garment[] => CLOSET.filter(g => 'won' in g.get && g.get.won === mission && inYears(g, year))
