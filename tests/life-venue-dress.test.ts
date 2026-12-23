import {existsSync} from 'node:fs'
import {expect, it} from 'vitest'
import {ALL_ROOMS, VENUES, solidThings, venuePlan} from '@/lib/life/hood/places/venue'
import {VENUE_DRESS} from '@/lib/life/hood/places/venueDress'
import {PROPS} from '@/lib/life/rush-render/look/props'
const indoor = ALL_ROOMS.filter(r => (VENUES as readonly string[]).includes(r.place) && r.place !== 'park' && r.room !== 'Training pitch')
it('LIFE · every indoor room of the neighbourhood is lived in, with pieces that exist', () => {
  for (const r of indoor) {
    const list = VENUE_DRESS[`${r.place}/${r.room}`]; expect(list?.length, `${r.place}/${r.room}`).toBeGreaterThan(4)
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
