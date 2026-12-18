/**
 * LIFE · the GOLD open world (bible §17 atlas, §18 rooms and props): every place of the atlas stands in the street, is
 * walked into through a door on the pavement, carries every prop the bible lists for it as a spot he can use, and no
 * place stands across another's ground.
 */
import {describe, expect, it} from 'vitest'
import {hoodLevel} from '@/lib/life/hood/level'
import {ALL_ROOMS, ROOMS, VENUES, inVenue, shapeOf, venueUse} from '@/lib/life/hood/places/venue'
import {SHOP_PROP_IDS} from '@/lib/life/hood/places/shop'
import {VENUE_WORDS} from '@/lib/life/hood/venue-words'
import {hoodWord} from '@/lib/life/hood/words'
import DATA from '@/lib/life/hood/gold/interiors.json'

const lv = (seed: number) => hoodLevel({id: 'testclub', skin: {} as never, cast: {}, given: {}, nights: {}, things: null, born: 1980} as never, seed)
type R = {x0: number; x1: number; z0: number; z1: number}
const hit = (a: R, b: R) => a.x0 < b.x1 - 0.05 && a.x1 > b.x0 + 0.05 && a.z0 < b.z1 - 0.05 && a.z1 > b.z0 + 0.05

describe('the bible’s rooms and props are the data the world is built from', () => {
  it('35 rooms, 210 props, all with a footprint', () => {
    const rooms = (DATA as {rooms: unknown[]}).rooms
    expect(rooms).toHaveLength(35); expect(ROOMS.reduce((n, r) => n + r.props.length, 0)).toBe(210)
    for (const r of ROOMS) { expect(r.w, r.room).toBeGreaterThan(0); expect(r.d, r.room).toBeGreaterThan(0) }
  })
  it('every prop has its name and what it is for, in words', () => {
    for (const r of ROOMS) for (const p of r.props) { expect(VENUE_WORDS[`hood.venue.${p.id}`]).toBeTruthy(); expect(hoodWord(`hood.venue.${p.id}.do`)).not.toBe(`hood.venue.${p.id}.do`) }
  })
})

describe('the open world', () => {
  for (const seed of [1, 7, 42, 99, 1234]) it(`seed ${seed}: every place of the atlas stands, clear of every other, inside the walkable streets`, () => {
    const h = lv(seed).hood!, v = h.venues!
    expect(Object.keys(v).sort()).toEqual([...VENUES].sort())
    const lots: [string, R][] = [['yard', h.yard!.lot], ['court', h.court!.lot], ['club', h.shops!.club.lot], ['fanlife', h.shops!.fanlife.lot], ...Object.values(v).map(p => [p!.id, p!.lot] as [string, R])]
    for (let i = 0; i < lots.length; i++) for (let j = i + 1; j < lots.length; j++) expect(hit(lots[i]![1], lots[j]![1]), `${lots[i]![0]} × ${lots[j]![0]}`).toBe(false)
    for (const p of Object.values(v)) { expect(Math.abs(p!.door.x), p!.id).toBeLessThan(62); expect(Math.max(Math.abs(p!.lot.x0), Math.abs(p!.lot.x1)), p!.id).toBeLessThanOrEqual(62) }
  })
  it('every venue is walked into, and every one of its props is a spot within reach', () => {
    const h = lv(7).hood!
    for (const p of Object.values(h.venues!)) {
      const inDoor = {x: p!.door.x, z: p!.frontZ + p!.dir * 1.2}
      expect(inVenue(p!, inDoor.x, inDoor.z), p!.id).toBe(true)
      const ids = ALL_ROOMS.filter(r => r.place === p!.id).flatMap(r => r.props.map(x => x.id))
      expect(p!.spots.map(s => s.id).sort(), p!.id).toEqual(ids.sort())
      for (const s of p!.spots) if (s.shape !== 'door') expect(venueUse(p!, s.x, s.z)?.id, s.id).toBe(s.id)
      for (const s of p!.spots) expect(p!.floor.some(f => s.x >= f.x0 && s.x <= f.x1 && s.z >= f.z0 && s.z <= f.z1), `${s.id} on the floor`).toBe(true)
    }
  })
  it('the two shops carry all 56 of their props; the atlas has every place listed', () => {
    const h = lv(7).hood!
    expect([...h.shops!.club.spots, ...h.shops!.fanlife.spots].map(s => s.id).sort()).toEqual([...SHOP_PROP_IDS('club'), ...SHOP_PROP_IDS('fanlife')].sort())
    const ids = h.places.map(p => p.id)
    for (const id of ['home', 'kiosk', 'corner', 'school', 'pitch', 'ground', 'club-store', 'fanlife-store', ...VENUES]) expect(ids, id).toContain(id)
  })
  it('a prop’s shape follows what it is', () => {
    expect(shapeOf('Dad chair')).toBe('seat'); expect(shapeOf('stock rack')).toBe('tall'); expect(shapeOf('price board')).toBe('wall'); expect(shapeOf('small goals')).toBe('goal'); expect(shapeOf('door')).toBe('door')
  })
})

import {fixtures as _f} from '@/lib/life/hood/places/fixtures'
describe('the bible’s props in the places that were already there', () => {
  it('every prop of home, kiosk, corner, school, pitch, bus stop, ground, concourse and terrace is a spot (the hall’s on Hapoel’s street)', () => {
    const h = lv(7).hood!, ids = new Set((h.fixtures ?? []).map(s => s.id))
    for (const r of ROOMS) if (['home', 'kiosk', 'corner', 'school', 'pitch', 'bus', 'ground', 'concourse', 'terrace'].includes(r.place)) for (const p of r.props) expect(ids.has(p.id), p.id).toBe(true)
    void _f
  })
  it('all 210 props of the bible are somewhere in the world (the hall’s seven on its own club’s street)', () => {
    const h = lv(7).hood!, have = new Set([...(h.fixtures ?? []), ...Object.values(h.venues!).flatMap(v => v!.spots), ...h.shops!.club.spots, ...h.shops!.fanlife.spots].map(s => s.id))
    const missing = ROOMS.flatMap(r => r.props.map(p => p.id)).filter(id => !have.has(id))
    expect(missing.every(id => id.startsWith('hall.'))).toBe(true)
  })
  it('a fixture stands where he can walk', () => {
    const l = lv(7), on = (x: number, z: number) => l.areas.some(a => x >= a.x0 && x <= a.x1 && z >= a.z0 && z <= a.z1)
    for (const s of l.hood!.fixtures!) expect(on(s.x, s.z), s.id).toBe(true)
  })
})

describe('the shop clerk folds stock at the entrance table (GOLD §21)', async () => {
  const {shopPlan} = await import('@/lib/life/hood/places/shop')
  it('stands on the far side of the table, hands on it, out of the way in', () => {
    const p = shopPlan('fanlife', 0, 10, 1)
    const table = p.things.find(t => t.id === 'table')!, door = p.spots.find(s => s.use === 'door')!
    expect(p.clerk.work.x).toBeGreaterThanOrEqual(table.x0); expect(p.clerk.work.x).toBeLessThanOrEqual(table.x1)
    expect(p.clerk.work.z).toBeGreaterThanOrEqual(table.z0); expect(p.clerk.work.z).toBeLessThanOrEqual(table.z1)
    expect(Math.hypot(p.clerk.x - door.x, p.clerk.z - door.z)).toBeGreaterThan(3)
    const inside = (t: {x0: number; x1: number; z0: number; z1: number}) => p.clerk.x > t.x0 && p.clerk.x < t.x1 && p.clerk.z > t.z0 && p.clerk.z < t.z1
    for (const t of p.things) expect(inside(t), t.id).toBe(false)
  })
})
