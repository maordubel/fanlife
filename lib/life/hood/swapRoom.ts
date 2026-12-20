/**
 * LIFE · the Swap Room, at the back of the FAN LIFE store (owner, 19.12.2026: "a room that talks to the site's market:
 * players bring their real shirts into the game, wear them, swap them, and feel the character is them").
 *
 * Pure. The rails are his own closet on the site (`worker_closet_mine`), read only for the signed-in player and shown
 * only to him. A closet shirt hangs on this club's rail when its kit is one of the club's seasons (`things.kits`, the
 * same kit id the closet stores); he can wear it in the game once the story has reached its season (never a season from
 * his future: the wardrobe's own rule). Everything else hangs on the visitors' rail and is counted, never worn here.
 * Hanging a shirt for swap is the site's, never the game's: from 18 (the real shop's age) the rail links out to the
 * closet after a real save. Nothing in the story waits on this room and nothing here grants money, a chapter or a bond.
 */
import {REAL_SHOP_AGE} from './realShop'
import {yearOf, type HoodThings, type KitThing} from './things'
import {chooseShirt, shirtFlag, wardrobe, type Flags, type WardState} from './wardrobe'

/** the part of a closet item the room reads (lib/collector/types.ts → OwnerItem) */
export type RealShirt = {id: string; kitId: string | null; forTrade: boolean; forSale: boolean; wanters: number; state: string}
export type RailRow = {item: RealShirt; kit: KitThing; /** the story has reached its season */ wearable: boolean; worn: boolean}
export type SwapView = {rail: RailRow[]; /** this club's seasons still ahead of the story */ later: number; /** shirts of other clubs, or with no known kit */ visitors: number}

export function swapRail(things: HoodThings | null | undefined, items: readonly RealShirt[], s: WardState): SwapView {
  const byId = new Map((things?.kits ?? []).filter(k => k.id).map(k => [k.id!, k])), now = yearOf(s.born, s.age), on = wardrobe(things, s).worn
  const rail: RailRow[] = []
  let visitors = 0, later = 0
  const seen = new Set<string>()
  for (const it of items) {
    const kit = it.kitId ? byId.get(it.kitId) : undefined
    if (!kit) { visitors++; continue }
    if (seen.has(it.id)) continue
    seen.add(it.id)
    const wearable = now !== null && kit.year <= now
    if (!wearable) later++
    rail.push({item: it, kit, wearable, worn: wearable && on === kit.year})
  }
  rail.sort((a, b) => a.kit.year - b.kit.year)
  return {rail, later, visitors}
}

/** he puts his real shirt on: it joins the wardrobe as his own ("real") and he wears it. Only a season the story has reached. */
export function wearReal(things: HoodThings | null | undefined, s: WardState, year: number): Flags {
  const now = yearOf(s.born, s.age)
  if (now === null || year > now || !(things?.kits ?? []).some(k => k.year === year)) return s.flags
  const cur = s.flags[shirtFlag(year)]
  const flags: Flags = cur ? s.flags : {...s.flags, [shirtFlag(year)]: 'real'}
  return chooseShirt(things, {...s, flags}, year)
}

/** the site's closet, where a shirt is hung for swap or sale (the game never lists anything itself) */
export const SWAP_LINK_AGE = REAL_SHOP_AGE
export const swapHref = (age: number): string | null => (age >= SWAP_LINK_AGE ? '/kits/closet' : null)
