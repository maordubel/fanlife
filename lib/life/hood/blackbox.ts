/**
 * LIFE · the black box (owner, 22.12.2026: "it still crashes"). A phone that runs out of memory closes the page with no
 * error, so nobody could say at which step it fell. The game writes down each step of its opening, and what it was holding,
 * as it goes; when the next opening finds the page was killed, the owner's session sends that list to the LIFE desk
 * (rule life-admin-desk). Nobody else's is ever sent, and it holds no name and no words of a player.
 * Pure: the store is passed in, and a browser without one simply writes nothing.
 */
import type {Store} from './save'

export const boxKey = 'fanlife.life.hood.box.v1'
export const KEEP_STEPS = 40
/** what it held, every so often: a card that fills shows here as a climb (28.12.2026: only the last beat was kept, and it could not say when it filled) */
export const KEEP_TRAIL = 24, TRAIL_MS = 15_000
export type BoxStep = {/** ms since this opening began */ t: number; s: string; n?: Record<string, unknown>}
export type Box = {at: number; steps: BoxStep[]; /** what it held at the last beat */ last?: BoxStep; /** [seconds, pictures, MB of pictures, shapes, draws, film] */ trail?: [number, ...unknown[]][]}

export function readBox(store: Store | null): Box | null {
  try { const b = JSON.parse(store?.getItem(boxKey) ?? 'null') as Partial<Box> | null; return b && Array.isArray(b.steps) && typeof b.at === 'number' ? b as Box : null } catch { return null }
}
/** a new opening's box: `step` is kept in order, `beat` only as the last thing known */
export function openBox(store: Store | null, now: () => number = Date.now): {step(s: string, n?: Record<string, unknown>): void; beat(s: string, n?: Record<string, unknown>): void} {
  const box: Box = {at: now(), steps: []}
  const save = () => { try { store?.setItem(boxKey, JSON.stringify(box)) } catch { /* nothing is written down */ } }
  const make = (s: string, n?: Record<string, unknown>): BoxStep => ({t: now() - box.at, s: s.slice(0, 200), ...(n ? {n} : {})})
  return {
    step(s, n) { box.steps.push(make(s, n)); if (box.steps.length > KEEP_STEPS) box.steps.splice(1, 1); save() },
    beat(s, n) { box.last = make(s, n); const tr = box.trail ??= []; if (n && (!tr.length || box.last.t - tr[tr.length - 1]![0] * 1000 >= TRAIL_MS)) { tr.push([Math.round(box.last.t / 1000), n.textures, n.mb, n.geometries, n.calls, n.film ?? '']); if (tr.length > KEEP_TRAIL) tr.shift() } save() },
  }
}
/** the report the owner's session sends about the page that died */
export const boxReport = (club: string, why: string, box: Box | null, device: {ua: string; dpr: number; viewport: [number, number]}) => ({
  club, screen: 'crash', note: `[black box] ${why}; last step: ${box?.steps.at(-1)?.s ?? 'none'}`, stats: box ? {last: box.last ?? null, trail: box.trail ?? []} : null, state: box ? {at: box.at, steps: box.steps} : null, ...device,
})
/** how the street ran on the owner's own phone, once for each version after a minute of play: the pictures judged at the desk are
 *  drawn as that phone draws, never sharper (owner, 23.12.2026) */
export const ranKey = 'fanlife.life.hood.ran.v1', RAN_BEATS = 20
export const ranReport = (club: string, build: string, stats: unknown, device: {ua: string; dpr: number; viewport: [number, number]}) => ({club, screen: 'ran', note: `[how it ran] ${build}`, stats, state: null, ...device})
export function sendBox(body: ReturnType<typeof boxReport> | ReturnType<typeof ranReport>): void {
  try { void fetch('/api/master/life/reports', {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify(body), credentials: 'same-origin', keepalive: true}).catch(() => undefined) } catch { /* offline: the next one */ }
}
