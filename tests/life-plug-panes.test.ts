/**
 * LIFE · three-windows (lib/life/hood/acts3d/panes.ts): the house with its front off. Proved here: each of the five
 * houses plays itself to an end by the tap way and by its buttons alone; whoever runs between the rooms does better than
 * whoever stands still, and standing still still gets an ending; the walls always add up to one house; a call on the
 * phone sends nobody; and the same seed is the same evening.
 */
import {describe, expect, it} from 'vitest'
import {newAct3d} from '@/lib/life/hood/acts3d'
import {edges, houseW, PANES_ID, PANES_PLUG, widen, type PanesS, type PanesV} from '@/lib/life/hood/acts3d/panes'
import type {ActId} from '@/lib/life/hood/story/script/types'

const D = PANES_PLUG.def, HOUSES: readonly PanesV[] = ['three', 'four', 'night', 'week', 'row'], DT = 1 / 30
const make = (v: PanesV, seed = 5, level = 0) => newAct3d(PANES_ID as ActId, {seed, level, v}) as PanesS
/** play until it is over; `each` is asked twice a second */
function run(s: PanesS, each: (s: PanesS) => void, check?: (s: PanesS) => void): PanesS {
  for (let i = 0; i < 100 / DT && !s.done; i++) { if (i % 15 === 0) each(s); D.step(s, DT); check?.(s) }
  return s
}
/** a person: whoever calls first is gone to, and between the calls whoever has been left longest */
const good = (s: PanesS) => { if (s.phase !== 'play') return
  const ask = [...s.asks].sort((a, b) => a.end - b.end)[0], to = ask ? ask.room : s.need.reduce((a, n, i) => (n < s.need[a]! ? i : a), 0)
  if (to !== s.goal && (ask || s.hereT > 1.4 || s.goal < 0)) widen(s, to) }

describe('three windows', () => {
  it('every house ends by the tap way, by the buttons alone, and by nobody at all', () => {
    for (const v of HOUSES) for (const seed of [1, 7]) {
      expect(run(make(v, seed), s => D.tap(s)).done, `${v} tap`).toBe(true)
      expect(run(make(v, seed), s => { const c = PANES_PLUG.controls ?? []; PANES_PLUG.press?.(s, c[Math.floor(s.t) % 2]!.id, true); PANES_PLUG.press?.(s, c[Math.floor(s.t) % 2]!.id, false) }).done, `${v} buttons`).toBe(true)
      expect(run(make(v, seed), () => {}).done, `${v} nobody`).toBe(true)
    }
  }, 30_000)
  it('being there is worth more than standing still, in every house', () => {
    for (const v of HOUSES) { const stars = (go: (s: PanesS) => void) => [1, 2, 3, 4].reduce((n, seed) => n + (D.stars(run(make(v, seed), go)) ?? 0), 0), here = stars(good), away = stars(() => {}); expect(here).toBeGreaterThanOrEqual(8); expect(here, `${v}: ${here} against ${away}`).toBeGreaterThan(away) }
  }, 30_000)
  it('it stays one house: the rooms fill it, wall to wall, whatever is pulled', () => {
    for (const v of HOUSES) run(make(v), good, s => { const e = edges(s); expect(s.w.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 3); expect(e[e.length - 1]! - e[0]!).toBeCloseTo(houseW(s), 3); expect(Math.min(...s.w)).toBeGreaterThan(0) })
  }, 30_000)
  it('a call on the phone lets go of the wall and sends nobody', () => {
    const s = make('three'); D.step(s, DT); const seam = edges(s)[1]!, sends = s.sends
    D.input(s, {k: 'down', p: {x: 0.3, y: 0.5}, t: 0, aim: {u: seam, y: 1.4, v: 0.5}}); PANES_PLUG.cancel(s)
    expect(s.hold).toBeNull(); expect(s.sent).toBeNull(); expect(s.sends).toBe(sends)
  })
  it('the same seed is the same evening, and it is told by name', () => {
    const a = run(make('row', 9), good), b = run(make('row', 9), good); expect(a.need).toEqual(b.need); expect(a.out).toBe(b.out)
    const flags = Object.keys(D.result(a).flags ?? {}); expect(flags.some(f => f.startsWith('script:three-windows:'))).toBe(true)
  })
})
