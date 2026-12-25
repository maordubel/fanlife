/**
 * LIFE · Leoforos measured (rule life-leoforos-measured): the ground set into its real streets by the mapped pitch, its
 * fourteen gates on their real sides, what is written on it, and which parts stand in which year.
 */
import {existsSync, readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import SHELL from '@/lib/life/hood/leoforos/shell.json'
import {leoforosEra} from '@/lib/life/hood/leoforos/era'
import {farRows, toLeoforos, VISITORS} from '@/lib/life/hood/leoforos/slots'
import {inStreet, leoforosGate, leoforosPlace, leoforosWall} from '@/lib/life/hood/leoforos/street'
import type {District} from '@/lib/life/hood/district/build'
import {groundWall, settleGround} from '@/lib/life/hood/district/groundPlot'
import {bearingIn, districtGates, GROUND_SIDES} from '@/lib/life/hood/district/standGates'
import {leoforosBoards, leoforosShows} from '@/lib/life/rush-render/look/leoforosBowl'
import {leoforosAdsAt, leoforosOutsideShows, leoforosSignsAt, SHEET, signGeometry, wallBays} from '@/lib/life/rush-render/look/leoforosOutside'

type V = {x: number; z: number}
const d = JSON.parse(readFileSync('public/life/city/panathinaikos.json', 'utf8')) as District
const place = leoforosPlace(d.groundShape!.slice(0, -1))!, wall = leoforosWall(place)
const inside = (r: readonly V[], q: V) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i]!, b = r[j]!; if ((a.z > q.z) !== (b.z > q.z) && q.x < (b.x - a.x) * (q.z - a.z) / (b.z - a.z) + a.x) c = !c } return c }

describe('Leoforos in its streets', () => {
  it('is laid by the mapped pitch at the real size, and no street runs through its wall', () => {
    expect(place.k).toBeGreaterThan(0.93); expect(place.k).toBeLessThan(1.04)
    expect(groundWall(d)).toEqual(wall)
    for (const s of d.streets) for (const p of s.p) expect(inside(wall, p), `${s.name ?? s.kind} at ${p.x},${p.z}`).toBe(false)
  })
  it('stands clear of every block of flats, and settling it twice changes nothing', () => {
    for (const b of d.buildings.filter(b => b.src === 'fill')) for (const p of b.p) expect(inside(wall, p)).toBe(false)
    expect(settleGround(d).buildings.length).toBe(d.buildings.length)
  })
  it('has its fourteen gates in the order of its own plan, and the lads walk in by the real Gate 13', () => {
    expect(SHELL.gates.map(g => g.n)).toEqual(Array.from({length: 14}, (_, i) => i + 1))
    const g = districtGates(d)!, ultras = leoforosGate(place, 13), family = leoforosGate(place, 10)
    expect(g.ultras).toMatchObject(ultras); expect(g.family).toMatchObject(family)
    const side = (p: V, b: number) => { const o = bearingIn(d.turn, b), x = p.x - place.x, z = p.z - place.z; return (x * o.x + z * o.z) / Math.hypot(x, z) }
    expect(GROUND_SIDES.panathinaikos).toMatchObject({ultras: 270, family: 180})
    expect(side(ultras, 270)).toBeGreaterThan(0.9); expect(side(family, 180)).toBeGreaterThan(0.9)
    // he walks in, not out
    for (const q of [ultras, family]) { expect(inside(wall, {x: q.x + Math.sin(q.ry) * 4, z: q.z + Math.cos(q.ry) * 4})).toBe(true); expect(inside(wall, {x: q.x - Math.sin(q.ry) * 4, z: q.z - Math.cos(q.ry) * 4})).toBe(false) }
  })
  it('his own door is Gate 6, and the model stands there', () => {
    const door = d.rooms.find(r => r.id === 'ground')!.door, six = SHELL.gates.find(g => g.n === 6)!, at = inStreet(place, six.x, six.z)
    expect(Math.hypot(at.x - door.x, at.z - door.z)).toBeLessThan(10); expect(Math.abs(at.x - door.x)).toBeLessThan(1.5)
  })
})

describe('what is written on it', () => {
  const signs = leoforosSignsAt()
  it('every gate has its number twice, Gate 13 its wreath, and nothing hangs over a gate or a steel sheet', () => {
    for (let n = 1; n <= 14; n++) expect(signs.filter(s => s.cell === `gate${n}`).length).toBeGreaterThanOrEqual(2)
    expect(signs.filter(s => s.cell === 'wreath')).toHaveLength(1)
    for (const b of wallBays()) for (const g of SHELL.gates) expect(Math.hypot(b.x - g.x, b.z - g.z)).toBeGreaterThan(g.w + 3)
  })
  it('reads from the street, left to right', () => {
    const at = {x: 0, z: 0, ry: 0, out: {x: 1, z: 0}}, g = signGeometry([{at, u: 0, y: 2, w: 2, h: 1, off: 0.1, cell: 'gate1'}]), pos = g.getAttribute('position'), uv = g.getAttribute('uv')
    expect(pos.getZ(1)).toBeLessThan(pos.getZ(0)); expect(uv.getX(1)).toBeGreaterThan(uv.getX(0)); expect(uv.getY(2)).toBeGreaterThan(uv.getY(1))
  })
  it('the sheet’s pictures do not overlap and lie inside it', () => {
    const c = Object.values(SHEET)
    for (const [x, y, w, h] of c) { expect(x + w).toBeLessThanOrEqual(1024); expect(y + h).toBeLessThanOrEqual(1024) }
    for (let i = 0; i < c.length; i++) for (let j = i + 1; j < c.length; j++) { const [a, b, w, h] = c[i]!, [p, q, r, s] = c[j]!; expect(a < p + r && p < a + w && b < q + s && q < b + h).toBe(false) }
  })
  it('no advertising place is empty, outside or in, in any year', () => {
    for (const y of [1988, 2004, 2024]) { const a = leoforosAdsAt(y); expect(a.cloth).toHaveLength(SHELL.cloth.length * 3); expect(a.wall.length).toBeGreaterThan(3) }
    for (const seats of [true, false]) for (const v of ['family', 'ultras'] as const) expect(leoforosBoards(v, seats).length).toBeGreaterThan(40)
  })
})

describe('its years', () => {
  it('open concrete and no long roofs before the renovation, seats and roofs after it', () => {
    expect(leoforosEra(1988)).toMatchObject({banks: 'terrace', roofs: false}); expect(leoforosEra(2004)).toMatchObject({banks: 'seats', roofs: true})
    for (const [y, deck] of [[1988, 'deck-terrace'], [2004, 'deck-mix'], [2024, 'deck-late']] as const) {
      const e = leoforosEra(y); expect(['deck-terrace', 'deck-mix', 'deck-late'].filter(n => leoforosOutsideShows(`${n}.trim`, e))).toEqual([deck])
      expect(leoforosOutsideShows('roof.trim', e)).toBe(y > 2000); expect(leoforosOutsideShows('shell.trim', e)).toBe(true)
    }
    expect(leoforosShows('bowl.trim', 'ultras', leoforosEra(2004))).toBe(true)
  })
  it('he stands on the west curve with the lads, looking east down the pitch', () => {
    expect(toLeoforos('ultras', 0, 0, 0).z).toBeLessThan(-50)
    expect(farRows('ultras', 2004).length).toBeGreaterThan(5); expect(VISITORS).toBe('ne')
  })
  it('its three models are served and light', () => {
    for (const [f, kb] of [['outside', 300], ['inside-terrace', 1000], ['inside-seats', 2600]] as const) { const p = `public/life/leoforos/${f}.glb`; expect(existsSync(p)).toBe(true); expect(readFileSync(p).length).toBeLessThan(kb * 1024) }
  })
})
