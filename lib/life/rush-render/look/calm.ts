/**
 * LIFE · a card that fell is given time, and less than what it fell under (reports 20261230120352, 20261230120725).
 *
 * What was found: on the owner's iPhone the card fell at the end of the loading and again a quarter of a second after the street
 * first showed, on every rung alike. A card that is given back got the same load once more within seconds, so it fell again; and
 * Safari's engine closes the page by itself when its graphics process ends more than twice in half a minute (WebKit r269703). So
 * it was never the first fall that closed the page, it was our own hurry after it.
 *
 * Here: the falls of the last half minute are written down, across pages too (the engine counts them for the browser, not for the
 * page). After the second one nothing is sent until the half minute is over. What the card held when it fell is remembered, and
 * from then on it is never asked to hold more than a part of that.
 * Pure: the store and the clock are passed in; without a store it knows only this page.
 */
type Shelf = Pick<Storage, 'getItem' | 'setItem'>
export const roomKey = 'fanlife.life.card.room.v1'
/** the engine's own half minute, and a second over it */
export const WINDOW_MS = 30_000, QUIET_MS = 31_000
/** after a fall it holds this part of what it fell under, and never less than the floor: under it the street is not itself */
export const PART = 0.7, FLOOR = 64 * 1048576
/** what was learned is tried again after a while: a phone that was full that day is not a small phone for ever */
export const LEARNED_MS = 3 * 86_400_000
/** the pictures of the loading stay under this; the rest of their sharpness comes when the street has stood for `RISE_MS` */
export const LOADING = 96 * 1048576, RISE_MS = 12_000

export type Room = {/** when it fell, ms, those with less than half a minute between them */ falls: number[]; /** bytes of pictures it may hold; null: nothing was learned */ room: number | null; /** when that was learned */ at: number}
const page: {last: Room} = {last: {falls: [], room: null, at: 0}}

export function readRoom(store: Shelf | null, now: number): Room {
  // (only a store that cannot be read at all leaves this page to its own memory)
  let from: Partial<Room> = store ? {} : page.last, text: string | null = null
  try { text = store?.getItem(roomKey) ?? null } catch { from = page.last }
  try { const r = JSON.parse(text ?? 'null') as Partial<Room> | null; if (r && Array.isArray(r.falls)) from = r } catch { /* unreadable: nothing is known */ }
  // (the engine starts its half minute anew at every fall, so three falls twenty seconds apart are three in a row)
  const all = (from.falls ?? []).filter(t => typeof t === 'number' && t <= now), last = all[all.length - 1], falls = last !== undefined && now - last < QUIET_MS ? all : [], at = Number(from.at) || 0
  return {falls, room: typeof from.room === 'number' && from.room > 0 && now - at < LEARNED_MS ? Math.max(FLOOR, from.room) : null, at}
}
/** the card fell now, holding so many bytes of pictures */
export function noteFall(store: Shelf | null, now: number, held: number): Room {
  const was = readRoom(store, now), room = held > FLOOR ? Math.max(FLOOR, Math.min(was.room ?? Infinity, Math.round(held * PART))) : was.room
  const r: Room = {falls: [...was.falls, now].slice(-4), room, at: now}
  page.last = r
  try { store?.setItem(roomKey, JSON.stringify(r)) } catch { /* this page knows it */ }
  return r
}
/** how long (ms) nothing may be sent: a third fall within the half minute closes the page */
export function quietFor(r: Room, now: number): number {
  return r.falls.length < 2 ? 0 : Math.max(0, r.falls[r.falls.length - 1]! + QUIET_MS - now)
}
/** the page's own shelf, or null where it is refused */
export const shelf = (): Shelf | null => { try { return typeof window === 'undefined' ? null : window.localStorage } catch { return null } }
