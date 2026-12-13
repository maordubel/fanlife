/**
 * LIFE · the hood — the door from the game's shop to the real one (GOLD bible §21; owner, 13.12.2026: virtual in the game,
 * a link out to the real shop). Pure.
 *
 *   · never in childhood or the teens: no modern shop, device or checkout in a child's scenes; the door shows from 18;
 *   · nothing in the story waits on it: buying for real grants no shirt, no chapter, no money in the game;
 *   · leaving is a choice made twice: the card says the life is saved, and the button opens only after the checkpoint
 *     answered true (a failed save keeps him in the game with the reason, never a false "saved").
 */
export const REAL_SHOP_AGE = 18
const SAFE = /^[a-z0-9-]{2,60}$/

/** the real shop's address for this club, or null where the door must not show */
export function realShopOf(clubId: string, age: number): string | null {
  if (age < REAL_SHOP_AGE || !SAFE.test(clubId)) return null
  return `/shop?club=${encodeURIComponent(clubId)}`
}

/** U24 (the real shop's secure checkout) or U29 (the archive, a website): both leave only after a real save */
export type Leave = {href: string; saved: boolean | null; kind?: 'shop' | 'archive'}
/** the leave card's state after the checkpoint: the button is live only on a real save */
export const leaveReady = (l: Leave | null): boolean => !!l && l.saved === true
