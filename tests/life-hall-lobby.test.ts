/** LIFE · the hall after the owner's reports of 25.12.2026: the room under the stand, the toilets, the floor behind E2, the boards that turn */
import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {bowlToWorld, e2Inside, HALL, HALL_FIXTURES, HALL_LOBBY as L, hallHeight, hallPlan, inHallWay, inLobby, lobbyEast} from '@/lib/life/hood/places/hall'
import {foldAt, turning, TURN_S} from '@/lib/life/rush-render/look/outdoorPrint'
import {boardAds} from '@/lib/life/outdoorAds'
import {doorSign} from '@/lib/life/hood/places/venueSigns'

const plan = hallPlan(-60, 5, 40)
const W = (u: number, v: number) => bowlToWorld(plan, u, v)
const on = (u: number, v: number) => { const p = W(u, v); return plan.floor.some(r => p.x >= r.x0 && p.x <= r.x1 && p.z >= r.z0 && p.z <= r.z1) }
const free = (u: number, v: number, r = 0.3) => { const p = W(u, v); return on(u, v) && !plan.things.some(t => p.x > t.x0 - r && p.x < t.x1 + r && p.z > t.z0 - r && p.z < t.z1 + r) }

describe('LIFE hall: the lobby under the stand', () => {
  it('nobody in the corridor or the lobby is stood on a row over his head (the report: he jumped into the wall)', () => {
    for (let v = 16.5; v > L.corridor + 0.4; v -= 0.25) for (const du of [0.35, 0.8, 1.3]) { const p = W(e2Inside(v) - du, v); expect(hallHeight(plan, p.x, p.z), `corridor ${v.toFixed(2)} ${du}`).toBeNull() }
    for (let v = -11; v > L.counter[0]; v -= 0.25) { const p = W((e2Inside(Math.min(v, L.stub)) + lobbyEast(v)) / 2, v); expect(hallHeight(plan, p.x, p.z), `lobby ${v}`).toBeNull() }
  })
  it('is walked through: court, doorway, room, the way behind the stand, and up to the counter', () => {
    const way: [number, number][] = [[-14.85, -9.4], [-14.85, -10.5], [-14.85, -12], [-15.2, -13.9], [-16.4, -14.15], [e2Inside(-14.15), -14.15], [e2Inside(-14.15) - 0.8, -14.15], [e2Inside(-11) - 0.8, -11], [e2Inside(-6) - 0.8, -6]]
    for (let i = 1; i < way.length; i++) { const [a, b] = [way[i - 1]!, way[i]!]; for (let k = 0; k <= 10; k++) { const u = a[0] + (b[0] - a[0]) * k / 10, v = a[1] + (b[1] - a[1]) * k / 10; expect(free(u, v, 0.2), `${u.toFixed(2)}, ${v.toFixed(2)}`).toBe(true) } }
    expect(free(-13.4, L.counter[0] + 0.55, 0.25)).toBe(true)
  })
  it('keeps the lens low under its ceiling, and only there', () => {
    const p = W(-14.4, -14), q = W(-8, -4); expect(inLobby(plan, p.x, p.z)).toBe(true); expect(inHallWay(plan, p.x, p.z)).toBe(true); expect(inLobby(plan, q.x, q.z)).toBe(false)
    expect(L.door.h).toBeLessThan(L.top); expect(L.door.u1 - L.door.u0).toBeGreaterThan(1.5)
  })
  it('has the counter across its end and the toilets in the corridor wall, nothing standing in the corridor', () => {
    const {kiosk, toilets} = plan.bowl
    expect(kiosk.v1).toBeCloseTo(L.counter[0]); expect(kiosk.u1 - kiosk.u0).toBeGreaterThan(2.4)
    expect(toilets.u1 - toilets.u0).toBeLessThan(0.3); for (let v = 11; v < 16.6; v += 0.3) expect(free(-22.4, v, 0.3), `v ${v}`).toBe(true)
    expect(HALL.y).toBeGreaterThan(0)
  })
})
describe('LIFE hall: S1\'s boards turn', () => {
  it('fold shut and open on the next, one after another, never two neighbours alike', () => {
    for (const year of [1982, 2004]) { const list = boardAds(year)
      for (let n = 0; n < list.length; n++) { const row = Array.from({length: 6}, (_, i) => turning(list, i, n)); expect(new Set(row).size).toBe(6) }
      for (let i = 0; i < 6; i++) expect(new Set(list.map((_, n) => turning(list, i, n))).size).toBe(list.length) }
    for (let i = 0; i < 6; i++) expect(foldAt(0, i)).toEqual({n: 0, open: 1}) // open at once: nobody comes in to shut boards
    const half = TURN_S / 2; expect(foldAt(half + 0.001, 0)).toMatchObject({n: 1}); expect(foldAt(half + 0.001, 0).open).toBeLessThan(0.05); expect(foldAt(half - 0.001, 0).open).toBeLessThan(0.05); expect(foldAt(half + 0.1, 3).n).toBe(0)
    expect(HALL_FIXTURES.boardsS1.h).toBeGreaterThan(0.8)
  })
})
describe('LIFE: the school\'s sign', () => {
  it('says what it is in the town\'s language, painted by the sign painter', () => {
    expect(doorSign('hapoel-tel-aviv', 'school', 'x')).toMatch(/[\u05d0-\u05ea]/); expect(doorSign('panathinaikos', 'school', 'x')).toMatch(/[\u0370-\u03ff]/)
    const src = readFileSync('lib/life/rush-render/hood.ts', 'utf8'); expect(src).toMatch(/hangSign\(\{id: 'school'/); expect(src).not.toMatch(/PlaneGeometry\(4, 0\.8\)/)
  })
})
