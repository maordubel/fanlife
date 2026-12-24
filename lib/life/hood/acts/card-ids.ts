/**
 * LIFE · the hood — the ids of THE CARDS' ACTS (the 24 playable mission cards, `story/script/cards.ts`), and the
 * variants each one plays in. A variant is the same verb on another table: the coins at the kiosk and the wages on the
 * stockroom table are both "sort by what you see". Data only, no imports (the act registry and the script read it).
 * banner-crew and penalty-wall are the chapters' acts (`chapters2.ts`); ticket-desk, who-was-there, four-journeys,
 * one-exposure, print-room, four-sightlines and late-shift are the paths' (`paths.ts`). The cards open those by id, never a second copy.
 */
export const CARD_ACTS = ['kit-detective', 'sticker-triangle', 'tile-flick', 'lost-scarf', 'programme-hunt', 'phone-call'] as const
export type CardActId = typeof CARD_ACTS[number]

/** each act's variants, the first is the default (the QA stand opens an act with no mission: it plays its first) */
export const CARD_VARIANTS: Readonly<Record<CardActId, readonly [string, ...string[]]>> = {
  'kit-detective': ['coins', 'wages', 'shirts', 'tasks', 'match'],
  'sticker-triangle': ['swap'],
  'tile-flick': ['tiles'],
  'lost-scarf': ['knot'],
  'programme-hunt': ['loupe', 'page'],
  'phone-call': ['dial'],
}
export const isCardAct = (id: string): id is CardActId => (CARD_ACTS as readonly string[]).includes(id)
