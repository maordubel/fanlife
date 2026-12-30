/**
 * LIFE · a phone that could not hold the picture opens the next time with a lighter one (owner, 22.12.2026: the game does
 * not open, it crashes on every attempt). When a phone runs out of memory the browser closes the page without a word: no
 * error, no lost context, nothing to catch. The next opening built the same heavy picture and died the same way, for ever.
 *
 * So the picture leaves a mark while it is up and seen, with the rung it stands on, and takes the mark away when the page is
 * hidden, left or closed. A mark still there, made by this window or beaten by nobody, at the next opening means the page was killed under that rung: this opening
 * stands one rung lower, and says so. Choosing High in Settings is a new try: it clears what was learned.
 *
 * High stays High until a page dies under it: the light picture is never where a phone is sent without a reason.
 * Pure: the store is passed in, and a browser without one simply learns nothing.
 */
import type {HoodSettings, Store} from './save'

type Picked = Pick<HoodSettings, 'quality'>

/** heaviest first: the full picture, the phone's, and the phone's at its softest */
export const RUNGS = ['high', 'lite', 'spare'] as const
export type Rung = typeof RUNGS[number]

export const upKey = 'fanlife.life.hood.up.v1', ceilingKey = 'fanlife.life.hood.ceiling.v1'
/** a mark beaten this long ago is nobody's: the window that made it is gone (a live one beats every `BEAT_MS`) */
export const BEAT_MS = 3_000, STALE_MS = 12_000
/** a phone shows one window: a mark one beat old in another window's name is a page that was killed, not a neighbour */
export const STALE_PHONE_MS = 4_500
/** the softest rung is tried again after a while: one bad day does not leave a phone on it for ever */
export const SPARE_MS = 7 * 86_400_000

/** what the picture weighs on a phone, by date: raise it when a round makes the picture lighter. A death or a ceiling written
 *  under another weight says nothing about this one (22.12.2026: the page the old weight killed left the new one on light) */
export const WEIGHT = '2026-12-30c' // (30.12, c: a program, a person and a thing are read when they are about to be seen, look/programs.ts and look/due.ts: 183 programs before the first picture became about 110. b: the loading holds less and the street rises after it stands, a card that fell is given time and less than it fell under, look/calm.ts. 30.12: only what is in reach is built behind the loading, before the pictures, and the card is waited for only when something new was built. 29.12: the fourteen lamps are one loop in every program instead of fourteen copies, look/lightLoop.ts. 28.12: the shapes and the first draw go to the card in portions behind the loading card, look/layIn.ts: 36 MB in one frame became 1.5 MB. 27.12: a new quality is built on a page opened anew, never beside the old picture. 26.12: each picture as large on the card as it is seen, under one ceiling in megabytes, look/stream.ts: 342 MB became 262 on a street of Tel Aviv, 367 became 272 in Athens. 25.12, b: the map draws only the city it shows, the street rests under it, the opening compiles by the handful. a: the card holds only what is round him, look/cold.ts: about half the pictures at the opening and a third after a walk. The letter counts a day's rounds)

type Mark = {rung: Rung; at: number; tab: string; /** the weight it was written under */ w?: string}
const read = (s: Store | null, k: string): Mark | null => {
  try {
    const o = JSON.parse(s?.getItem(k) ?? 'null') as Partial<Mark> | null
    return o && (RUNGS as readonly unknown[]).includes(o.rung) ? {rung: o.rung!, at: Number(o.at) || 0, tab: String(o.tab ?? ''), ...(typeof o.w === 'string' ? {w: o.w} : {})} : null
  } catch { return null }
}
const write = (s: Store | null, k: string, v: Mark | null): void => { try { if (v) s?.setItem(k, JSON.stringify({...v, w: WEIGHT})); else s?.removeItem(k) } catch { /* nothing is learned */ } }

/** the window's session storage, or null where it is refused */
export const sessionOf = (): Storage | null => { try { return window.sessionStorage } catch { return null } }

/** this window's own name, the same after the browser has killed and reloaded it (session storage survives that) */
let loose = ''
export function tabName(session: Pick<Storage, 'getItem' | 'setItem'> | null): string {
  try { const was = session?.getItem(upKey); if (was) return was } catch { /* a name for this page only */ }
  loose ||= Math.random().toString(36).slice(2)
  try { session?.setItem(upKey, loose) } catch { /* the same */ }
  return loose
}

/** the picture is up on this rung, or (null) it is no longer up or no longer seen; another window's mark is left alone */
export function markUp(store: Store | null, on: Rung | null, tab: string, now = Date.now()): void {
  if (on) return write(store, upKey, {rung: on, at: now, tab})
  if (read(store, upKey)?.tab === tab) write(store, upKey, null)
}
/** this window's own page was closed under him, whatever weight it had: read before the game is fetched (HoodDoor) */
export const killedHere = (store: Store | null, tab: string): boolean => !!tab && read(store, upKey)?.tab === tab
/** the rung a page was killed under: this window's own mark, or one no living window beats any more */
function diedOn(store: Store | null, tab: string, now: number, coarse: boolean, any = false): Rung | null {
  const m = read(store, upKey), stale = coarse ? STALE_PHONE_MS : STALE_MS
  return m && (any || m.w === WEIGHT) && (m.tab === tab || now - m.at > stale || m.at > now + stale) ? m.rung : null
}
function ceilingOf(store: Store | null, now: number): Rung | null {
  const c = read(store, ceilingKey)
  return !c || c.w !== WEIGHT ? null : c.rung === 'spare' && now - c.at > SPARE_MS ? 'lite' : c.rung
}
function learn(store: Store | null, died: Rung, now: number): Rung {
  const known = ceilingOf(store, now), below = RUNGS[Math.min(RUNGS.indexOf(died) + 1, RUNGS.length - 1)]!
  const ceiling = known && RUNGS.indexOf(known) >= RUNGS.indexOf(below) ? known : below
  write(store, ceilingKey, {rung: ceiling, at: now, tab: ''})
  return ceiling
}
/** the picture fell while he was looking at it (its context was lost): the same lesson as a killed page, learned at once */
export function fell(store: Store | null, tab: string, now = Date.now()): void {
  const m = read(store, upKey); if (m?.tab === tab) learn(store, m.rung, now)
}

export type Opening = {settings: HoodSettings; /** the softest picture: the phone's own one was already too much */ spare: boolean; /** this opening is lighter than he asked for: say it once */ lowered: boolean; /** the rung the last page was killed under (any weight's: it is reported) */ died: Rung | null; /** he has High back: keep it */ raised: boolean}

/** a picture lowered for him under another weight is his again: the rung that fell then is tried once more. Whether it was
 *  his own choice is known: choosing by hand forgets the ceiling, so one still there was the game's */
export function renew<S extends Picked>(store: Store | null, s: S): S {
  const c = read(store, ceilingKey)
  if (!c || c.w === WEIGHT) return s
  write(store, ceilingKey, null)
  return c.rung === 'lite' && s.quality === 'lite' ? {...s, quality: 'high'} : s
}

/** whether the picture he chose will really be used on this device: only High can be refused */
export function highHolds(store: Store | null, s: Picked, coarse: boolean, tab: string, now = Date.now()): boolean {
  if (s.quality !== 'high') return true
  const ceiling = ceilingOf(store, now), died = diedOn(store, tab, now, coarse)
  return !died && (!ceiling || ceiling === 'high')
}

/** what this opening stands on, read once before anything is built */
export function openOn(store: Store | null, was: HoodSettings, coarse: boolean, tab: string, now = Date.now()): Opening {
  const settings = renew(store, was), fallen = diedOn(store, tab, now, coarse, true)
  const died = diedOn(store, tab, now, coarse), ceiling = died ? learn(store, died, now) : ceilingOf(store, now)
  if (fallen) write(store, upKey, null)
  // (with nothing chosen, a computer would still start on High)
  const tooHigh = !highHolds(store, settings, coarse, tab, now) || (settings.quality === null && !!ceiling && ceiling !== 'high')
  return {settings: tooHigh ? {...settings, quality: 'lite'} : settings, spare: ceiling === 'spare', lowered: tooHigh || !!died, died: fallen, raised: settings !== was}
}

/** a quality chosen by hand is a new try: what was learned is forgotten */
export function chose<S extends Picked>(store: Store | null, was: Picked, now: S): S {
  if (now.quality === was.quality) return now
  write(store, ceilingKey, null); write(store, upKey, null)
  return now
}
