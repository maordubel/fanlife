/**
 * The owner's in-game reports of 19.12.2026 (Hapoel Tel Aviv 1986, Panathinaikos 1969), held as pure rules of the city:
 * a room's plan never stands across a street, no wall stands on a carriageway, no car drives through a room or the
 * ground's bowl, every room's door is reached from its pavement, open land is walked on, and a body handed back by a film
 * or a ride is set down off the asphalt.
 */
import {describe, expect, it} from 'vitest'
import {readFileSync} from 'node:fs'
import type {District} from '@/lib/life/hood/district/build'
import {bandToRect, clearOfStreets, cutStreets, intoStreet, outward, settleRoom, streetBands} from '@/lib/life/hood/district/settle'

const CLUBS = ['hapoel-tel-aviv', 'panathinaikos'] as const
const load = (id: string) => JSON.parse(readFileSync(`public/life/city/${id}.json`, 'utf8')) as District

describe('settle.ts: a plan set down beside its street', () => {
  const street = [{road: 7, walk: 2, p: [{x: -50, z: 0}, {x: 50, z: 0}]}]
  const bands = streetBands(street)
  it('a lot that crosses the street is moved clear of it, its door joined to the pavement', () => {
    const lot = {x0: -5, x1: 5, z0: 0, z1: 12}, from = {x: 0, z: 0}
    expect(clearOfStreets({x0: -5, x1: 5, z0: -6, z1: 6}, bands)).toBe(false)
    const s = settleRoom({lot, from, door: {x: 0, z: -6}, bands, others: []})!
    expect(s).not.toBeNull()
    expect(clearOfStreets(s.lot, bands)).toBe(true)
    // the door faces the street and the walk ends on the pavement
    expect(s.face).toEqual(outward(lot, from))
    const end = s.walk ? s.walk[s.walk.length - 1]! : s.door
    expect(intoStreet(bands, end.x, end.z)).toBeGreaterThan(0)
    expect(Math.hypot(s.door.x, s.door.z)).toBeLessThan(20)
  })
  it('a lot already clear stays where it is', () => {
    expect(settleRoom({lot: {x0: -5, x1: 5, z0: 6, z1: 16}, from: {x: 0, z: 6}, door: {x: 0, z: 6}, bands, others: []})).toBeNull()
  })
  it('cutStreets takes out what runs through a rectangle and keeps both ends', () => {
    const cut = cutStreets(street, {x0: -10, x1: 10, z0: -20, z1: 20})
    expect(cut).toHaveLength(2)
    for (const s of cut) for (const b of streetBands([s])) expect(bandToRect(b, {x0: -10, x1: 10, z0: -20, z1: 20})).toBeGreaterThan(0)
  })
})

describe('the city on the owner\'s reports (19.12.2026)', async () => {
  const {hoodLevel} = await import('@/lib/life/hood/level')
  const {cityLevel} = await import('@/lib/life/hood/district/level')
  const {openGround, standSpot} = await import('@/lib/life/rush/sim')
  const {onRoad, treeAt} = await import('@/lib/life/hood/district/footprints')
  const {carAt, laneAt} = await import('@/lib/life/rush/level')
  const build = (id: string) => cityLevel(hoodLevel({id, skin: {} as never, cast: {}, given: {}, nights: {}, things: null, born: id === 'panathinaikos' ? 1963 : 1976} as never, 1), load(id), 1)

  for (const id of CLUBS) describe(id, () => {
    const l = build(id), h = l.hood!, d = h.city!.district
    const st = h.stand!, built = {x0: Math.min(st.pitch.x0, st.far.x0), x1: Math.max(st.pitch.x1, st.far.x1), z0: st.far.z0 - st.far.rows * st.far.depth, z1: st.wallZ}
    const rooms = h.city!.lots.filter(r => !(r.x1 - r.x0 > 100 && r.z1 - r.z0 > 100))

    it('no room stands across a street: every lot clear of kerb, carriageway and pavement (reports 1, 6, 8, 10)', () => {
      const bands = streetBands(d.streets)
      for (const r of rooms) expect(clearOfStreets(r, bands, 0), JSON.stringify(r)).toBe(true)
    })
    it('no wall stands on a carriageway (reports 1, 2, 10)', () => {
      for (const b of d.buildings) for (let i = 0; i < b.p.length; i++) {
        const a = b.p[i]!, c = b.p[(i + 1) % b.p.length]!, n = Math.ceil(Math.hypot(c.x - a.x, c.z - a.z))
        for (let k = 0; k <= n; k++) expect(onRoad(d, a.x + (c.x - a.x) * k / Math.max(1, n), a.z + (c.z - a.z) * k / Math.max(1, n), -0.2), `building ${b.id}`).toBeNull()
      }
    })
    it('no car drives through a room, the pitch or the ground\'s bowl (reports 2, 6, 7, 8)', () => {
      const inside = (x: number, z: number, r: {x0: number; x1: number; z0: number; z1: number}) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1
      for (const c of l.cars) {
        const total = c.path!.cum[c.path!.cum.length - 1]!
        for (let s = 0; s <= total; s += 1.5) { const p = laneAt(c.path!, s); for (const r of [...rooms, built]) expect(inside(p.x, p.z, r), `car at ${p.x.toFixed(1)},${p.z.toFixed(1)}`).toBe(false) }
      }
      for (const w of l.walkers) for (const [x, z] of w.path!.pts) expect(inside(x, z, built)).toBe(false)
    })
    it('a city car faces the way its lane runs (report 2: "cars running to the different directions")', () => {
      for (const c of l.cars.slice(0, 20)) { const p = carAt(c, 3), q = carAt(c, 3.2); expect(p.head).toBeTypeOf('number')
        if (Math.hypot(q.x - p.x, q.z - p.z) > 0.05) { const want = Math.atan2(-(q.x - p.x), -(q.z - p.z)); expect(Math.abs(Math.atan2(Math.sin(want - p.head!), Math.cos(want - p.head!)))).toBeLessThan(0.6) } }
    })
    it('every room\'s door is reached on foot from its pavement, with no trunk in the doorway (report 5)', () => {
      const bands = streetBands(d.streets)
      for (const room of d.rooms) {
        if (room.id === 'ground' || room.id === 'bus' || room.id === 'corner' || room.id === 'kiosk') continue
        const q = room.door
        expect(openGround(l, q.x, q.z), `${room.id} door`).toBe(true)
        for (let a = 0; a < 12; a++) expect(treeAt(d, q.x + Math.cos(a) * 1.2, q.z + Math.sin(a) * 1.2), `${room.id} tree at the door`).toBe(false)
        // a walk on open ground, half a metre a step, from the door to the pavement within 30 m
        const seen = new Set<string>(), queue: [number, number][] = [[0, 0]]; let ok = false
        while (queue.length && !ok) { const [i, j] = queue.shift()!; const x = q.x + i * 0.5, z = q.z + j * 0.5
          if (intoStreet(bands, x, z) > 0.4) { ok = true; break }
          for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { const k = `${i + di},${j + dj}`; if (seen.has(k) || Math.abs(i + di) > 60 || Math.abs(j + dj) > 60) continue; seen.add(k); if (openGround(l, q.x + (i + di) * 0.5, q.z + (j + dj) * 0.5)) queue.push([i + di, j + dj]) } }
        expect(ok, `${room.id}: door to pavement`).toBe(true)
      }
    })
    it('he starts at his own front door, off the road (report 3)', () => {
      expect(onRoad(d, l.start.x, l.start.z, 0)).toBeNull()
      expect(openGround(l, l.start.x, l.start.z)).toBe(true)
      // a body handed back on the asphalt is set down on the kerb
      const mids = l.cars.map(c => laneAt(c.path!, c.path!.cum[c.path!.cum.length - 1]! / 2)).filter(m => Math.hypot(m.x - l.goal.x, m.z - l.goal.z) > 200)
      const mid = mids[0]!, q = standSpot(l, mid.x, mid.z)
      expect(onRoad(d, q.x, q.z, 0)).toBeNull()
      expect(openGround(l, q.x, q.z)).toBe(true)
    })
    it('open land is walked on: gardens, grass, an unbuilt lot; never a building, a room\'s wall or the sea (report 12)', () => {
      if (id === 'panathinaikos') for (const [x, z] of [[90.5, -333.85], [71.6, -359.55]] as const) expect(openGround(l, x, z), `${x},${z}`).toBe(true)
      // inside a building's footprint: closed
      const b = d.buildings.find(b => b.p.length >= 4 && Math.abs(b.p[0]!.x) < 300)!, n = b.p.length, c = b.p.reduce((a, q) => ({x: a.x + q.x / n, z: a.z + q.z / n}), {x: 0, z: 0})
      if (!onRoad(d, c.x, c.z, 0)) expect(openGround(l, c.x, c.z)).toBe(false)
      // past the district: closed
      expect(openGround(l, d.bounds.x1 + 50, (d.bounds.z0 + d.bounds.z1) / 2)).toBe(false)
    })
  })
})
