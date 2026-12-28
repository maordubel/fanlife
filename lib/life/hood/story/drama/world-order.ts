/**
 * LIFE · the hood: WHAT HAPPENED IN THE WORLD HAPPENED IN ONE ORDER (28.12.2026). Pure.
 *
 * The grown years' conversations are told by different people, and each of them was offered by its own teller and his own
 * window of years: one friend mourned the return leg before anybody had said there was a home game, somebody handed over
 * the key of a hall nobody had founded, and the talk of a draw came before the cup it was drawn for. He is free to choose
 * WITH WHOM he lives a thing; the things themselves come one after the other.
 *
 * A thread is a list of moments in the order they happened; a moment is every conversation that tells it. A later moment
 * waits until one conversation of the moment before it was had, and once a later one was had the earlier ones are past.
 * The last year a conversation can still happen it no longer waits: a life that never met the teller does not lose the story.
 */
export const WORLD_ORDER: readonly (readonly (readonly string[])[])[] = [
  [['w-e01'], ['w-e04'], ['w-e05']],
  [['w-u01'], ['w-u02'], ['w-u04'], ['w-u05']],
  [['w-d01', 'w-d02', 'w-d03', 'w-d04'], ['w-d05', 'w-d06', 'w-d07', 'w-d08', 'w-d09'], ['w-c01', 'w-c02'], ['w-c03', 'w-c04', 'w-c05', 'w-c06', 'w-c07']],
]
const AT = new Map<string, {thread: readonly (readonly string[])[]; ix: number}>(WORLD_ORDER.flatMap(thread => thread.flatMap((m, ix) => m.map(id => [id, {thread, ix}] as const))))

/** the world is where this conversation speaks of. `had`: whether a conversation was had */
export function inWorldOrder(d: {id: string; to: number}, age: number, had: (id: string) => boolean): boolean {
  const at = AT.get(d.id); if (!at) return true
  if (at.thread.slice(at.ix + 1).some(m => m.some(had))) return false
  return at.ix === 0 || age >= d.to || at.thread[at.ix - 1]!.some(had)
}
