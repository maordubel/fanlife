/**
 * LIFE · the hood — FIRST TIME HERE (audit 14.12.2026, HUD/help: "contextual instructions, what a choice costs, what
 * failing and saving mean, above all the first time you meet them").
 *
 * One line the first time he meets each kind of moment, never again on this device, never a card over the game: the
 * pause screen's help stays the full reference. The line names the rule, not the answer (an open world: nobody tells
 * him what to pick). Tips off in the settings silences these too. Pure; storage is handed in and every touch guarded.
 */
export const FIRST_USE = ['scene', 'shop', 'miss', 'map', 'cupboard', 'notebook'] as const
export type FirstUse = (typeof FIRST_USE)[number]
export const firstUseKey = 'fanlife.life.hood.first.v1'
export const FIRST_USE_MS = 7000

type Store = Pick<Storage, 'getItem' | 'setItem'>

/** the moments already explained on this device */
export function seenOf(store: Store | null): Set<FirstUse> {
  try {
    const v = JSON.parse(store?.getItem(firstUseKey) ?? '[]') as unknown
    return new Set(Array.isArray(v) ? v.filter((x): x is FirstUse => (FIRST_USE as readonly string[]).includes(x as string)) : [])
  } catch { return new Set() }
}

/**
 * The line to show for this moment, or null: already seen, tips off, or not a moment we explain. Showing it marks it
 * seen (a refused write only means it may show once more: never an error).
 */
export function firstUse(store: Store | null, k: FirstUse, tips: boolean): string | null {
  if (!tips) return null
  const seen = seenOf(store)
  if (seen.has(k)) return null
  seen.add(k)
  try { store?.setItem(firstUseKey, JSON.stringify([...seen])) } catch { /* the line may show again next time */ }
  return `hood.first.${k}`
}

export const FIRST_USE_WORDS: Record<string, string> = {
  'hood.first.label': 'First time',
  'hood.first.close': 'Got it',
  'hood.first.scene': 'What you choose here stays. People remember it, and it changes how they treat you.',
  'hood.first.shop': 'Look as long as you like. Nothing here is needed for the story; what you buy goes to your wardrobe.',
  'hood.first.miss': 'Missed it. Try again puts your life back to just before; carry on and the life keeps what happened.',
  'hood.first.map': 'Tap a place to put your way on the street. The glass shows the way while you walk.',
  'hood.first.cupboard': 'Tap a shirt to wear it. What you put in the Box is kept, never lost.',
  'hood.first.notebook': 'Everything you have heard about is here. Look for puts the person on the map.',
}

/** Replay tips (GOLD 27): every first-time line shows again; the life is untouched */
export function replayTips(store: Pick<Storage, 'removeItem'> | null): void {
  try { store?.removeItem(firstUseKey) } catch { /* nothing to forget */ }
}
