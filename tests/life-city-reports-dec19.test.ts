/**
 * The owner's in-game reports of 19.12.2026 (Hapoel Tel Aviv 1986, Panathinaikos 1969), held as pure rules of the city:
 * a room's plan never stands across a street, no wall stands on a carriageway, no car drives through a room or the
 * ground's bowl, every room's door is reached from its pavement, open land is walked on, and a body handed back by a film
 * or a ride is set down off the asphalt.
 */
import {isGroundLot} from '@/lib/life/hood/district/groundPlot'
import {describe, expect, it} from 'vitest'
import {readFileSync} from 'node:fs'
import {cityLevel} from '@/lib/life/hood/district/level'
import {hoodLevel} from '@/lib/life/hood/level'
import {behindFront} from '@/lib/life/hood/district/footprints'
import {startHood, stepHood} from '@/lib/life/hood/run'
import {openGround} from '@/lib/life/rush/sim'
import {inArea} from '@/lib/life/rush/level'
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
    // the ground is what stands in the street: its own outline, slice by slice (district/groundPlot.ts), a part of `rooms`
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
        for (let s = 0; s <= total; s += 1.5) { const p = laneAt(c.path!, s); for (const r of rooms) expect(inside(p.x, p.z, r), `car at ${p.x.toFixed(1)},${p.z.toFixed(1)}`).toBe(false) }
      }
      for (const w of l.walkers) for (const [x, z] of w.path!.pts) for (const r of h.city!.lots.filter(isGroundLot)) expect(inside(x, z, r)).toBe(false)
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
      if (id === 'panathinaikos') for (const [x, z] of [[71.6, -359.55]] as const) /* (its other point, 90.5 -333.85, lay in the school's yard; the school is by his home since 25.12.2026 and the real house stands there again) */ expect(openGround(l, x, z), `${x},${z}`).toBe(true)
      // inside a building's footprint: closed
      const b = d.buildings.find(b => b.p.length >= 4 && Math.abs(b.p[0]!.x) < 300)!, n = b.p.length, c = b.p.reduce((a, q) => ({x: a.x + q.x / n, z: a.z + q.z / n}), {x: 0, z: 0})
      if (!onRoad(d, c.x, c.z, 0)) expect(openGround(l, c.x, c.z)).toBe(false)
      // past the district: closed
      expect(openGround(l, d.bounds.x1 + 50, (d.bounds.z0 + d.bounds.z1) / 2)).toBe(false)
    })
    it('the void inside the bounds is not land: dropped in the far corner, he is brought back to a street (QA playtest)', async () => {
      const {startHood, stepHood} = await import('@/lib/life/hood/run')
      const {IDLE} = await import('@/lib/life/rush/sim')
      const b = l.bounds, run = startHood(l)
      expect(openGround(l, b.x1 - 2, b.z1 - 2)).toBe(false)
      run.sim.x = b.x1 - 2; run.sim.z = b.z1 - 2
      for (let i = 0; i < 6 * 60; i++) stepHood(run, IDLE)
      // where the playtest measures: on a walkable path (its capsule), not left standing in the void
      const off = Math.min(...l.paths!.map(c => { const dx = c.bx - c.ax, dz = c.bz - c.az, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((run.sim.x - c.ax) * dx + (run.sim.z - c.az) * dz) / L2)); return Math.hypot(c.ax + dx * t - run.sim.x, c.az + dz * t - run.sim.z) - c.r }))
      expect(off).toBeLessThan(1.5)
    })
  })
})

/**
 * The GIS audit of 20.12.2026 (#869: scripts/life/city/gis-audit.py), measured with the game's own functions on the
 * city as built: every list it found is now empty. Shelters are read where the game puts them (shelterOf), and every
 * interaction point (level doors and place points) is off the asphalt.
 */
describe('the GIS audit (20.12.2026): doors, interaction points, walled-off streets and bus shelters, all cleared', async () => {
  const {hoodLevel} = await import('@/lib/life/hood/level')
  const {cityLevel} = await import('@/lib/life/hood/district/level')
  const {onRoad} = await import('@/lib/life/hood/district/footprints')
  const {openGround} = await import('@/lib/life/rush/sim')
  const {cumOf, shelterOf, wayAt} = await import('@/lib/life/hood/district/bus')
  const KNOWN: Record<string, {doorOnRoad: string[]; walledStreets: number[]; shelterWrongSide: number[]; shelterOnRoad: number[]; shelterNotWalkable: number[]}> = {
    'hapoel-tel-aviv': {doorOnRoad: [], walledStreets: [], shelterWrongSide: [], shelterOnRoad: [], shelterNotWalkable: []},
    'panathinaikos': {doorOnRoad: [], walledStreets: [], shelterWrongSide: [], shelterOnRoad: [], shelterNotWalkable: []},
  }
  for (const id of CLUBS) it(`${id}: no fault beyond the audit's list`, () => {
    const d = JSON.parse(readFileSync(`public/life/city/${id}.json`, 'utf8')) as District
    const L = cityLevel(hoodLevel({id, skin: {} as never, cast: {}, given: {}, nights: {}, things: null, born: 1980} as never, 1), d, 1)
    const D = L.hood!.city!.district, k = KNOWN[id]!
    // 1. a room's door inside a carriageway, kerb to kerb
    const onRoadDoors = D.rooms.filter(r => onRoad(D, r.door.x, r.door.z, 0)).map(r => r.id).sort()
    for (const r of onRoadDoors) expect(k.doorOnRoad, `new door on the road: ${r}`).toContain(r)
    // 1b. the interaction points he is walked to: each level door and each place's point
    const LH = L.hood!, pts: [string, {x: number; z: number} | undefined | null][] = [['home', LH.home?.door], ['club-store', LH.shops?.club.door], ['fanlife-store', LH.shops?.fanlife.door], ['hall', LH.hall?.door]]
    for (const [k2, v] of Object.entries(LH.venues ?? {})) pts.push([k2, v?.door])
    for (const p of LH.places) pts.push(['place ' + p.id, p])
    for (const [n, p] of pts) if (p) expect(onRoad(D, p.x, p.z, 0), `interaction point ${n} on the road`).toBeNull()
    // 2. a mapped street whose ground cannot be reached from the start (flood fill over the game's own mask, half a metre a cell)
    const C = 0.5, b = D.bounds, W = Math.ceil((b.x1 - b.x0) / C), H = Math.ceil((b.z1 - b.z0) / C)
    const open = new Uint8Array(W * H)
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) open[j * W + i] = openGround(L, b.x0 + (i + 0.5) * C, b.z0 + (j + 0.5) * C) ? 1 : 0
    const cellOf = (x: number, z: number) => { const i = Math.floor((x - b.x0) / C), j = Math.floor((z - b.z0) / C); return i < 0 || j < 0 || i >= W || j >= H ? -1 : j * W + i }
    const seen = new Uint8Array(W * H), q = [cellOf(L.start.x, L.start.z)]; seen[q[0]!] = 1
    while (q.length) { const c = q.pop()!, i = c % W; for (const n of [c - 1, c + 1, c - W, c + W]) if (n >= 0 && n < W * H && Math.abs((n % W) - i) <= 1 && open[n] && !seen[n]) { seen[n] = 1; q.push(n) } }
    const walled = D.streets.filter(s => { let any = false, out = false
      for (let i = 0; i + 1 < s.p.length; i++) { const a = s.p[i]!, c = s.p[i + 1]!, n = Math.ceil(Math.hypot(c.x - a.x, c.z - a.z)); for (let t = 0; t <= n; t++) { const cell = cellOf(a.x + (c.x - a.x) * t / n, a.z + (c.z - a.z) * t / n); if (cell >= 0 && open[cell]) { any = true; if (seen[cell]) return false; out = true } } }
      return any && out }).map(s => s.id)
    for (const s of walled) expect(k.walledStreets, `new street walled off from the network: OSM ${s}`).toContain(s)
    // 3. the shelters: on the real pole's side, off the asphalt, and somewhere he can stand
    const bus = D.bus!, cum = cumOf(bus.line)
    bus.stops.forEach((st, i) => {
      const sh = shelterOf(bus, cum, i), p = wayAt(bus, cum, i), q2 = {x: p.x + Math.sin(p.ry), z: p.z + Math.cos(p.ry)}
      const side = (x: number, z: number) => (q2.x - p.x) * (z - p.z) - (q2.z - p.z) * (x - p.x)
      const off = Math.abs(side(st.at.x, st.at.z)) / (Math.hypot(q2.x - p.x, q2.z - p.z) || 1)
      if (st.osm && off >= 1.5 && Math.sign(side(sh.x, sh.z)) !== Math.sign(side(st.at.x, st.at.z))) expect(k.shelterWrongSide, `shelter of ${st.name} on the wrong side`).toContain(st.osm)
      if (onRoad(D, sh.x, sh.z, 0)) expect(k.shelterOnRoad, `shelter ${i} (${st.name}) on the road`).toContain(i)
      if (!openGround(L, sh.x, sh.z)) expect(k.shelterNotWalkable, `shelter ${i} (${st.name}) not walkable`).toContain(i)
    })
  })
})

describe('continuity: a save from the old layout restores into the same room (review 20.12.2026)', async () => {
  const {hoodLevel} = await import('@/lib/life/hood/level')
  const {cityLevel} = await import('@/lib/life/hood/district/level')
  const {openGround} = await import('@/lib/life/rush/sim')
  const {onRoad} = await import('@/lib/life/hood/district/footprints')
  const {startHood} = await import('@/lib/life/hood/run')
  const {restore, snapshot} = await import('@/lib/life/hood/save')
  const build = (id: string) => cityLevel(hoodLevel({id, skin: {} as never, cast: {}, given: {}, nights: {}, things: null, born: id === 'panathinaikos' ? 1963 : 1976} as never, 1), load(id), 1)

  for (const id of CLUBS) it(`${id}: a save inside a moved plan's old lot follows the plan, onto open ground and never a wall or the road`, () => {
    const l = build(id), moved = l.hood!.city!.moved ?? [], d = l.hood!.city!.district
    expect(moved.length).toBeGreaterThan(0)
    const r0 = startHood(l), base = snapshot(r0, 'test', null, false)
    for (const m of moved) {
      const c = {x: (m.lot.x0 + m.lot.x1) / 2, z: (m.lot.z0 + m.lot.z1) / 2}
      const run = startHood(l); restore(run, {...base, lay: undefined, x: c.x, z: c.z, step: r0.sim.step, got: [...r0.sim.got]})
      expect(openGround(l, run.sim.x, run.sim.z), `${id} ${JSON.stringify(c)}`).toBe(true)
      expect(onRoad(d, run.sim.x, run.sim.z, 0)).toBeNull()
      // he is in or beside the room the plan carried: the carried spot, or out of that room's door
      const near = Math.min(Math.hypot(run.sim.x - c.x - m.dx, run.sim.z - c.z - m.dz), Math.hypot(run.sim.x - m.door.x, run.sim.z - m.door.z))
      expect(near).toBeLessThan(6)
      // the job, the step and what he carries are the save's own
      expect(run.sim.step).toBe(r0.sim.step); expect(run.sim.got).toEqual(r0.sim.got); expect(run.job).toBe(r0.job)
    }
    expect(base.lay).toBe(l.hood!.city!.layout)
    // and a save made on this cut comes back exactly where it was, even where it stands in an old lot
    const s = snapshot(r0, 'test', null, false), back = startHood(l); restore(back, s)
    expect(Math.hypot(back.sim.x - r0.sim.x, back.sim.z - r0.sim.z)).toBeLessThan(0.01)
  })
})

describe('a city car stands for him and never knocks him (playtest "a car stops for him", 20.12.2026)', async () => {
  const {hoodLevel} = await import('@/lib/life/hood/level')
  const {cityLevel} = await import('@/lib/life/hood/district/level')
  const {startHood, stepHood} = await import('@/lib/life/hood/run')
  const {IDLE, STEP} = await import('@/lib/life/rush/sim')
  // the playtest's own move: he is set on the first city car's lane where it will be in 1.5 s, and stands 4 s.
  // 6.5, 80.6 and 89.7 are the moments the next lane's car came round its loop with its tail over him in Athens
  for (const id of CLUBS) it(id, () => {
    // the first car, and one with road left before its street ends (there it has no turn to take and must stand for him)
    for (const [t0, far] of [[0, false], [6.5, false], [33, false], [80.6, false], [89.7, false], [6.5, true], [89.7, true]] as [number, boolean][]) {
      const l = cityLevel(hoodLevel({id, skin: {} as never, cast: {}, given: {}, nights: {}, things: null, born: id === 'panathinaikos' ? 1963 : 1976} as never, 1), load(id), 1)
      const r = startHood(l), s = r.sim; s.t = t0
      const left = (c: (typeof l.cars)[number]) => { const all = c.path!.cum[c.path!.cum.length - 1]!; return all - ((c.p0 + c.v * s.t) % all + all) % all }
      const c = l.cars.find(c => c.path && (!far || c.v > 0 && left(c) > 60))!, lp = c.path!, total = lp.cum[lp.cum.length - 1]!, u = ((c.p0 + c.v * (s.t + 1.5)) % total + total) % total
      let k = 1; while (k < lp.cum.length - 1 && lp.cum[k]! < u) k++
      const a = lp.pts[k - 1]!, b = lp.pts[k]!, f = (u - lp.cum[k - 1]!) / ((lp.cum[k]! - lp.cum[k - 1]!) || 1)
      s.x = a[0] + (b[0] - a[0]) * f; s.z = a[1] + (b[1] - a[1]) * f; s.vx = 0; s.vz = 0
      for (let i = 0; i < Math.round(4 / STEP); i++) stepHood(r, {...IDLE})
      // (it stood for him, or it had already turned out of this street at its end: traffic.ts)
      if (far || !c.turns) expect(c.held ?? 0, `${id} t=${t0}`).toBeGreaterThan(0)
      expect(s.hits, `${id} t=${t0}`).toBe(0)
    }
  })
})

describe('a city car is solid all round (review 20.12.2026: its rear half was walked through)', async () => {
  const {hoodLevel} = await import('@/lib/life/hood/level')
  const {cityLevel} = await import('@/lib/life/hood/district/level')
  const {startHood, stepHood} = await import('@/lib/life/hood/run')
  const {IDLE, STEP} = await import('@/lib/life/rush/sim')
  const {carAt} = await import('@/lib/life/rush/level')
  for (const id of CLUBS) it(`${id}: walking into a standing car's rear quarter never ends inside it, and never knocks him`, () => {
    const l = cityLevel(hoodLevel({id, skin: {} as never, cast: {}, given: {}, nights: {}, things: null, born: id === 'panathinaikos' ? 1963 : 1976} as never, 1), load(id), 1)
    let trials = 0
    for (const c of l.cars.filter(c => c.path).slice(0, 12)) {
      for (const sd of [-1, 1]) {
        const r = startHood(l), s = r.sim, v0 = c.v; c.v = 0; c.held = 0
        const p = carAt(c, s.t), hx = -Math.sin(p.head!), hz = -Math.cos(p.head!)
        // the rear quarter: a quarter of its length from the tail, and he comes at it slantwise from behind and the side
        const tx = p.x - hx * c.len * 0.3, tz = p.z - hz * c.len * 0.3
        s.x = tx - hx * 2.5 + hz * sd * 2.5; s.z = tz - hz * 2.5 - hx * sd * 2.5; s.vx = 0; s.vz = 0
        const hits0 = s.hits
        for (let i = 0; i < Math.round(2.5 / STEP); i++) {
          const dx = tx - s.x, dz = tz - s.z, L = Math.hypot(dx, dz) || 1
          stepHood(r, {...IDLE, x: dx / L, z: dz / L})
          const q = carAt(c, s.t), u = (s.x - q.x) * hx + (s.z - q.z) * hz, w = (s.x - q.x) * hz - (s.z - q.z) * hx
          expect(Math.abs(u) < c.len / 2 && Math.abs(w) < c.wid / 2, `${id} car ${l.cars.indexOf(c)} frame ${i}`).toBe(false)
        }
        expect(s.hits).toBe(hits0)
        c.v = v0; trials++
      }
    }
    expect(trials).toBeGreaterThan(10)
  })
})

// a boy with his back to a house, and somebody who comes to stand against him: he is not pushed through the wall (playtest, 31.12.2026: the street's own ground runs on under some houses, and a push asked only for ground)
it('nobody pushes him through a wall', () => {
  for (const id of ['panathinaikos', 'hapoel-tel-aviv']) {
    const L = cityLevel(hoodLevel({id, skin: {} as never, cast: {}, given: {}, nights: {}, things: null, born: 1979} as never, 1), JSON.parse(readFileSync(`public/life/city/${id}.json`, 'utf8')) as never, 1), d = L.hood!.city!.district
    let n = 0
    for (const b of d.buildings) { 
      for (let i = 0, j = b.p.length - 1; i < b.p.length && n < 40; j = i++) { const a = b.p[j]!, q = b.p[i]!, l = Math.hypot(q.x - a.x, q.z - a.z); if (l < 4) continue
        for (const s of [1, -1]) { const nx = -(q.z - a.z) / l * s, nz = (q.x - a.x) / l * s, x = (a.x + q.x) / 2 + nx * 0.3, z = (a.z + q.z) / 2 + nz * 0.3
          if (!openGround(L, x, z) || !openGround(L, x + nx * 0.5, z + nz * 0.5) || L.standers.some(p => Math.hypot(p.x - x, p.z - z) < 2)) continue
          // (where the street's own ground runs on under the house: there a push was let through)
          if (!inArea(L, x - nx * 0.45, z - nz * 0.45)) continue
          n++; const run = startHood({...L, standers: [...L.standers, {x: x + nx * 0.1, z: z + nz * 0.1, face: 0, role: 'fan', look: L.standers[0]!.look}]}); run.sim.x = x; run.sim.z = z
          for (let k = 0; k < 60; k++) { stepHood(run, {x: 0, z: 0, sprint: false, act: false}); expect(behindFront(d, run.sim.x, run.sim.z), `${id} ${x.toFixed(1)},${z.toFixed(1)} step ${k}`).toBe(false) } } } }
    expect(n, id).toBeGreaterThan(1)
  }
})
