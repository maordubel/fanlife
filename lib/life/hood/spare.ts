/**
 * LIFE · a phone that could not hold the picture opens the next time with a lighter one (owner, 22.12.2026: the game does
 * not open, it crashes on every attempt). When a phone runs out of memory the browser closes the page without a word: no
 * error, no lost context, nothing to catch. The next opening built the same heavy picture and died the same way, for ever.
 *
 * So the picture leaves a mark while it is up and seen, with the rung it stands on, and takes the mark away when the page is
 * hidden, left or closed. A mark still there, made by this window or beaten by nobody, at the next opening means the page was killed under that rung: this opening
 * stands one rung lower, and says so. Choosing High in Settings is a new try: it clears what was learned.
 *
 * A phone's High from before this file is not carried over: it was chosen when the city was a fraction of what it is now.
 * Pure: the store is passed in, and a browser without one simply learns nothing.
 */
import type {HoodSettings, Store} from './save'

type Picked = Pick<HoodSettings, 'quality' | 'phoneHigh'>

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

type Mark = {rung: Rung; at: number; tab: string}
const read = (s: Store | null, k: string): Mark | null => {
  try {
    const o = JSON.parse(s?.getItem(k) ?? 'null') as Partial<Mark> | null
    return o && (RUNGS as readonly unknown[]).includes(o.rung) ? {rung: o.rung!, at: Number(o.at) || 0, tab: String(o.tab ?? '')} : null
  } catch { return null }
}
const write = (s: Store | null, k: string, v: Mark | null): void => { try { if (v) s?.setItem(k, JSON.stringify(v)); else s?.removeItem(k) } catch { /* nothing is learned */ } }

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
/** the rung a page was killed under: this window's own mark, or one no living window beats any more */
function diedOn(store: Store | null, tab: string, now: number, coarse: boolean): Rung | null {
  const m = read(store, upKey), stale = coarse ? STALE_PHONE_MS : STALE_MS
  return m && (m.tab === tab || now - m.at > stale || m.at > now + stale) ? m.rung : null
}
function ceilingOf(store: Store | null, now: number): Rung | null {
  const c = read(store, ceilingKey)
  return !c ? null : c.rung === 'spare' && now - c.at > SPARE_MS ? 'lite' : c.rung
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

export type Opening = {settings: HoodSettings; /** the softest picture: the phone's own one was already too much */ spare: boolean; /** this opening is lighter than he asked for: say it once */ lowered: boolean}

/** whether the picture he chose will really be used on this device: only High can be refused */
export function highHolds(store: Store | null, s: Picked, coarse: boolean, tab: string, now = Date.now()): boolean {
  if (s.quality !== 'high') return true
  const ceiling = ceilingOf(store, now), died = diedOn(store, tab, now, coarse)
  return !died && (!ceiling || ceiling === 'high') && (!coarse || !!s.phoneHigh)
}

/** what this opening stands on, read once before anything is built */
export function openOn(store: Store | null, settings: HoodSettings, coarse: boolean, tab: string, now = Date.now()): Opening {
  const died = diedOn(store, tab, now, coarse), ceiling = died ? learn(store, died, now) : ceilingOf(store, now)
  if (died) write(store, upKey, null)
  // (with nothing chosen, a computer would still start on High)
  const tooHigh = !highHolds(store, settings, coarse, tab, now) || (settings.quality === null && !!ceiling && ceiling !== 'high')
  return {settings: tooHigh ? {...settings, quality: 'lite'} : settings, spare: ceiling === 'spare', lowered: tooHigh || !!died}
}

/** a quality chosen by hand is a new try: what was learned is forgotten; High is kept as this phone's own choice */
export function chose<S extends Picked>(store: Store | null, was: Picked, now: S): S {
  if (now.quality === was.quality) return now
  write(store, ceilingKey, null); write(store, upKey, null)
  return now.quality === 'high' ? {...now, phoneHigh: true} : now
}
