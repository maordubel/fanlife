import {existsSync} from 'node:fs'
import {expect, it} from 'vitest'
import {ALL_ROOMS, VENUES, solidThings, venuePlan} from '@/lib/life/hood/places/venue'
import {shifted} from '@/lib/life/hood/district/level'
import {VENUE_DRESS} from '@/lib/life/hood/places/venueDress'
import {PROPS} from '@/lib/life/rush-render/look/props'
const indoor = ALL_ROOMS.filter(r => (VENUES as readonly string[]).includes(r.place) && r.place !== 'park' && r.room !== 'Training pitch')
it('LIFE · every indoor room of the neighbourhood is lived in, with pieces that exist', () => {
  for (const r of indoor) {
    // (a flat furnished as a home stands its own pieces, by the plan: places/venue.ts FITTED)
    const own = venuePlan(r.place as (typeof VENUES)[number], 0, 0, 1), fitted = own.balcony && own.rooms[0]!.name === r.room ? own.fitted.length : 0
    const list = VENUE_DRESS[`${r.place}/${r.room}`]; expect((list?.length ?? 0) + fitted, `${r.place}/${r.room}`).toBeGreaterThan(4)
    for (const q of list!) { expect(PROPS as readonly string[], q.prop).toContain(q.prop); expect(existsSync(`public/life/props/${q.prop}.glb`)).toBe(true)
      expect(q.u >= 0 && q.u <= r.w && q.v >= 0 && q.v <= r.d, `${r.place}/${r.room} ${q.prop} ${q.u},${q.v}`).toBe(true) }
  }
})
it('LIFE · the dressing never takes a way in or a spot from the story, on either side of a street', () => {
  const lost: string[] = []
  for (const id of VENUES) for (const dir of [1, -1] as const) {
    const p = venuePlan(id, 0, 0, dir), solid = solidThings(p), B = 0.22, S = 0.1
    const hit = (x: number, z: number) => solid.some(q => x > q.x0 - B && x < q.x1 + B && z > q.z0 - B && z < q.z1 + B)
    const walk = (x: number, z: number) => p.floor.some(q => x >= q.x0 && x <= q.x1 && z >= q.z0 && z <= q.z1) && !hit(x, z)
    const seen = new Set<string>(), key = (i: number, j: number) => i + ',' + j, q: [number, number][] = [[Math.round(p.door.x / S), Math.round(-dir * 0.3 / S)]]
    seen.add(key(...q[0]!))
    while (q.length) { const [i, j] = q.pop()!; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { const k = key(i + a, j + b); if (!seen.has(k) && walk((i + a) * S, (j + b) * S)) { seen.add(k); q.push([i + a, j + b]) } } }
    for (const s of p.spots) { let ok = false; for (const k of seen) { const [i, j] = k.split(',').map(Number) as [number, number]; if (Math.hypot(i * S - s.x, j * S - s.z) < Math.min(s.r, 0.9)) { ok = true; break } }
      if (!ok) lost.push(`${id}${dir} ${s.object}`) }
    const want = p.rooms.reduce((n, r) => n + (VENUE_DRESS[`${id}/${r.name}`]?.length ?? 0), 0)
    expect(p.dress.length, id).toBeGreaterThanOrEqual(Math.floor(want * 0.95))
  }
  expect(lost).toEqual([])
}, 60_000)
it('LIFE · the room\'s people stand by its walls and things: none in the way in, on a spot he uses, in the furniture or in a heap', () => {
  for (const id of VENUES) for (const dir of [1, -1] as const) {
    const p = venuePlan(id, 0, 0, dir), solid = solidThings(p)
    // (the tattoo artist is one of the street's own people, level.ts)
    if (!/^flat_|^tattoo$/.test(id)) expect(p.people.length, id).toBeGreaterThan(0)
    p.people.forEach((q, i) => {
      expect(solid.some(r => q.x > r.x0 - 0.2 && q.x < r.x1 + 0.2 && q.z > r.z0 - 0.2 && q.z < r.z1 + 0.2), `${id}${dir} in a thing`).toBe(false)
      expect(p.spots.some(s => Math.hypot(s.x - q.x, s.z - q.z) < 0.55), `${id}${dir} on a spot`).toBe(false)
      for (const o of p.people.slice(i + 1)) expect(Math.hypot(o.x - q.x, o.z - q.z), `${id}${dir} heap`).toBeGreaterThan(0.9)
    })
  }
})
it('LIFE · the two furnished flats have a balcony he can step out on and cannot fall from, on either side of a street', () => {
  for (const id of ['flat_luxury', 'flat_average'] as const) for (const dir of [1, -1] as const) {
    const p = venuePlan(id, 0, 0, dir), b = p.balcony!, r = p.rooms[0]!, solid = solidThings(p), z = (b.open.z0 + b.open.z1) / 2, in_ = (x: number, zz: number, R = 0.22) => solid.some(q => x > q.x0 - R && x < q.x1 + R && zz > q.z0 - R && zz < q.z1 + R)
    for (let x = b.x0 - 0.6; x <= b.x0 + 0.4; x += 0.05) expect(in_(x, z), `${id} ${dir}: the way out at ${x.toFixed(2)}`).toBe(false)
    for (let q = r.z0; q <= r.z1; q += 0.1) expect(solid.some(w => b.x1 + 0.05 > w.x0 - 0.22 && b.x1 + 0.05 < w.x1 + 0.22 && q >= w.z0 - 0.22 && q <= w.z1 + 0.22), `${id} ${dir}: the rail at ${q.toFixed(1)}`).toBe(true)
  }
})

it('LIFE · a flat moved onto its real street takes its balcony along (30.12.2026: the glass wall stayed behind, and stood before the lens)', () => {
  for (const id of ['flat_luxury', 'flat_average'] as const) {
    const p = venuePlan(id, 40, 12, 1), q = shifted(p, -170, 85), r = q.rooms[0]!, b = q.balcony!
    expect(b.x0 - r.x0).toBeCloseTo(p.balcony!.x0 - p.rooms[0]!.x0, 6); expect(r.x1 - b.x1).toBeCloseTo(p.rooms[0]!.x1 - p.balcony!.x1, 6)
    expect(b.x0 > r.x0 && b.x1 < r.x1 && b.open.z0 > r.z0 && b.open.z1 < r.z1).toBe(true)
  }
})
