/**
 * One continuous route per city (owner's status of 20.12.2026: "walking, riding and entrances first"), walked by the real
 * sim with the stick, never a teleport: his front door → the pavement → between the buildings → across a road → Rafi's
 * kiosk (Tel Aviv) or the periptero on Kifisias (Athens) and back out to its marked return point → on the bike, only the
 * way a one-way street runs → off at the bus stop → the bus (a short match cut) → off at the stop nearest the ground →
 * on foot to the gate. Every step is measured: no jump, no stop dead against a wall, no wrong-way ride.
 */
import {describe, expect, it} from 'vitest'
import {readFileSync} from 'node:fs'
import type {District} from '@/lib/life/hood/district/build'

const CLUBS = ['hapoel-tel-aviv', 'panathinaikos'] as const
type P = {x: number; z: number}
const load = (id: string) => JSON.parse(readFileSync(`public/life/city/${id}.json`, 'utf8')) as District

describe('one continuous route per city (20.12.2026)', async () => {
  const {hoodLevel} = await import('@/lib/life/hood/level')
  const {cityLevel} = await import('@/lib/life/hood/district/level')
  const {doorReturn, openGround, standSpot} = await import('@/lib/life/rush/sim')
  const {onRoad} = await import('@/lib/life/hood/district/footprints')
  const {startHood, stepHood, placeAt} = await import('@/lib/life/hood/run')
  const {BUS, cumOf, rideFrom, shelterOf, stopNear} = await import('@/lib/life/hood/district/bus')

  for (const id of CLUBS) describe(id, () => {
    const l = cityLevel(hoodLevel({id, skin: {} as never, cast: {}, given: {}, nights: {}, things: null, born: id === 'panathinaikos' ? 1963 : 1976} as never, 1), load(id), 1)
    const h = l.hood!, d = h.city!.district
    const room = (k: string) => d.rooms.find(r => r.id === k)!
    // the street a point of carriageway belongs to, and the way it runs there
    type Seg = {a: P; b: P; half: number; oneway: boolean}
    const grid = new Map<number, Seg[]>(), G = 16, gk = (i: number, j: number) => i * 65536 + j
    for (const s of d.streets) for (let i = 0; i + 1 < s.p.length; i++) {
      const a = s.p[i]!, b = s.p[i + 1]!, sg = {a, b, half: s.road / 2, oneway: s.oneway}, r = s.road / 2 + 1
      for (let gi = Math.floor((Math.min(a.x, b.x) - r) / G); gi <= Math.floor((Math.max(a.x, b.x) + r) / G); gi++)
        for (let gj = Math.floor((Math.min(a.z, b.z) - r) / G); gj <= Math.floor((Math.max(a.z, b.z) + r) / G); gj++) { const k = gk(gi, gj), c = grid.get(k); if (c) c.push(sg); else grid.set(k, [sg]) }
    }
    const streetAt = (x: number, z: number) => {
      let best: {dx: number; dz: number; oneway: boolean} | null = null, bd = Infinity
      for (const {a, b, half, oneway} of grid.get(gk(Math.floor(x / G), Math.floor(z / G))) ?? []) {
        const dx = b.x - a.x, dz = b.z - a.z, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / L2))
        const q = Math.hypot(a.x + dx * t - x, a.z + dz * t - z) - half
        if (q < bd) { bd = q; const L = Math.sqrt(L2); best = {dx: dx / L, dz: dz / L, oneway} }
      }
      return bd <= 0 ? best : null
    }
    /** the shortest way on foot (or by bike: never against a one-way street) over the ground he may stand on */
    function plan(a: P, b: P, bike = false, C = 0.75, pad = 40): P[] | null {
      const x0 = Math.min(a.x, b.x) - pad, z0 = Math.min(a.z, b.z) - pad, W = Math.ceil((Math.abs(a.x - b.x) + 2 * pad) / C), H = Math.ceil((Math.abs(a.z - b.z) + 2 * pad) / C)
      const kind = new Int8Array(W * H).fill(-1), cost = new Float64Array(W * H).fill(Infinity), from = new Int32Array(W * H).fill(-1)
      const at = (i: number) => ({x: x0 + (i % W + 0.5) * C, z: z0 + (Math.floor(i / W) + 0.5) * C})
      const open = (i: number) => { if (kind[i] === -1) { const q = at(i); kind[i] = openGround(l, q.x, q.z) ? (onRoad(d, q.x, q.z, 0) ? 2 : 1) : 0 } return kind[i]! }
      const idx = (p: P) => Math.floor((p.z - z0) / C) * W + Math.floor((p.x - x0) / C)
      const s = idx(a), g = idx(b), gx = g % W, gz = Math.floor(g / W), heap: [number, number][] = [[0, s]]; cost[s] = 0
      if (s === g) return [a, b] // (he is served where he comes back out)
      const push = (f: number, i: number) => { heap.push([f, i]); let k = heap.length - 1; while (k > 0) { const p = (k - 1) >> 1; if (heap[p]![0] <= heap[k]![0]) break; [heap[p], heap[k]] = [heap[k]!, heap[p]!]; k = p } }
      const pop = () => { const top = heap[0]!, last = heap.pop()!; if (heap.length) { heap[0] = last; let k = 0; for (;;) { const lc = 2 * k + 1, rc = lc + 1; let m = k; if (lc < heap.length && heap[lc]![0] < heap[m]![0]) m = lc; if (rc < heap.length && heap[rc]![0] < heap[m]![0]) m = rc; if (m === k) break; [heap[m], heap[k]] = [heap[k]!, heap[m]!]; k = m } } return top }
      while (heap.length) {
        const [, i] = pop(); if (i === g) break
        const ix = i % W, iz = Math.floor(i / W)
        for (const [dx, dz, w] of [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]] as const) {
          const jx = ix + dx, jz = iz + dz; if (jx < 0 || jz < 0 || jx >= W || jz >= H) continue
          const j = jz * W + jx, o = open(j); if (!o && j !== g) continue
          if (dx && dz && (!open(iz * W + jx) || !open(jz * W + ix))) continue
          if (bike && o === 2) { const q = at(j), st = streetAt(q.x, q.z); if (st?.oneway && (dx * st.dx + dz * st.dz) / w < -0.2) continue }
          // a walker keeps to the pavement and crosses where he must; a rider keeps to the road
          const c = cost[i]! + w * (bike ? (o === 2 ? 1 : 1.3) : (o === 2 ? 1.6 : 1))
          if (c < cost[j]!) { cost[j] = c; from[j] = i; push(c + Math.hypot(jx - gx, jz - gz), j) }
        }
      }
      if (from[g] === -1) return null
      const out: P[] = []; for (let i = g; i !== -1; i = from[i]!) out.push(at(i)); return out.reverse()
    }
    const run = startHood(l)
    let crossedOnFoot = 0
    /** the stick held toward the next corner of the way, sixty times a second, until he is there */
    function go(path: P[], ride?: 'bike') {
      let k = 0, jump = 0, frames = 0, stuck = 0, road = 0, wrong = 0, against = 0, crossed = 0, was = !!onRoad(d, run.sim.x, run.sim.z, 0)
      const places = new Set<string>()
      for (let i = 0; i < 300 * 60 && k < path.length; i++) {
        while (k < path.length - 1 && Math.hypot(path[k]!.x - run.sim.x, path[k]!.z - run.sim.z) < (ride ? 2.4 : 1.2)) k++
        const t = path[k]!, dx = t.x - run.sim.x, dz = t.z - run.sim.z, L = Math.hypot(dx, dz)
        if (k === path.length - 1 && L < 1) break
        const x0 = run.sim.x, z0 = run.sim.z
        for (const e of stepHood(run, {x: dx / (L || 1), z: dz / (L || 1), sprint: false, act: false, ride}) as {k: string; id?: string | null}[]) if (e.k === 'place' && e.id) places.add(e.id)
        frames++
        const step = Math.hypot(run.sim.x - x0, run.sim.z - z0); jump = Math.max(jump, step)
        stuck = step < 0.004 && frames > 30 ? stuck + 1 : 0
        if (stuck > 90) break
        const on = !!onRoad(d, run.sim.x, run.sim.z, 0); if (on) road++; if (on && !was) crossed++; was = on
        // riding along a one-way street the wrong way (within about 35° of against it) for a third of a second or more: crossing
        // it at a junction, or the arc of a turn over its corner, is not riding against it
        if (ride && on && step > 0.02) { const st = streetAt(run.sim.x, run.sim.z); against = st?.oneway && ((run.sim.x - x0) * st.dx + (run.sim.z - z0) * st.dz) / step < -0.82 ? against + 1 : 0; if (against === 20) wrong++ } else against = 0
      }
      const end = path[path.length - 1]!
      return {gap: Math.hypot(end.x - run.sim.x, end.z - run.sim.z), jump, secs: frames / 60, road: road / 60, wrong, crossed, places}
    }
    const kiosk = room('kiosk'), back = doorReturn(l, kiosk)
    // where he is served: the open pavement nearest the kiosk's door (a periptero is a booth he stands at, not in)
    let counter: P | null = null
    for (let r = 0; r < 8 && !counter; r += 0.25) for (let a = 0; a < 24; a++) { const x = kiosk.door.x + Math.cos(a / 24 * Math.PI * 2) * r, z = kiosk.door.z + Math.sin(a / 24 * Math.PI * 2) * r; if (openGround(l, x, z) && !onRoad(d, x, z, 0)) { counter = {x, z}; break } }
    const bus = d.bus!, cum = cumOf(bus.line), ground = room('ground').door
    const stops = bus.stops.map((_, i) => shelterOf(bus, cum, i))
    const first = stops.map((p, i) => ({i, p, d: Math.hypot(p.x - back.x, p.z - back.z)})).sort((a, b) => a.d - b.d).find(s => plan(back, s.p, true))! // the nearest one the one-way streets let him ride to

    it('every door in use is bound: its street, a door on open ground, a face toward the street, a return point on the pavement', () => {
      for (const r of d.rooms) {
        expect(r.street, `${r.id} has no street`).toBeTruthy()
        const q = doorReturn(l, r)
        expect(openGround(l, q.x, q.z), `${r.id} return point`).toBe(true)
        expect(onRoad(d, q.x, q.z, 0), `${r.id} return point on the road`).toBeNull()
        expect(Math.hypot(q.x - r.door.x, q.z - r.door.z), `${r.id} return point far from its door`).toBeLessThan(6)
        // the map's marker is the world's place: its door is on the marker's circle, or (a yard, a pitch: the marker in its
        // middle) a few steps in through the gate
        const p = h.places.find(x => x.id === r.id)
        if (p) expect(Math.hypot(p.x - r.door.x, p.z - r.door.z), `${r.id} marker`).toBeLessThan(p.r + (r.id === 'school' || r.id === 'pitch' ? 9 : 0))
      }
    })

    it('front door → pavement → between the buildings → across a road → the kiosk, and back out to its return point', () => {
      expect(counter).not.toBeNull()
      const w1 = plan(l.start, counter!)!; expect(w1, 'no way on foot from his door to the kiosk').not.toBeNull()
      const a = go(w1)
      expect(a.gap, `stopped short of the kiosk by ${a.gap.toFixed(1)} m`).toBeLessThan(1.5)
      expect(a.jump).toBeLessThan(0.2)
      expect(a.places.has('kiosk'), 'the kiosk never knew he came').toBe(true)
      expect(placeAt(l, run.sim.x, run.sim.z)?.id).toBe('kiosk')
      crossedOnFoot += a.crossed
      const b = go(plan(counter!, back)!)
      expect(b.gap, 'never got back out to the return point').toBeLessThan(1.5)
      expect(b.jump).toBeLessThan(0.2)
    })

    it('on the bike, only the way each one-way street runs, to the bus stop; he gets off on the pavement', () => {
      const w = plan(back, first.p, true)!; expect(w, 'no lawful ride to the stop').not.toBeNull()
      const r = go(w, 'bike')
      expect(r.gap, `the ride stopped ${r.gap.toFixed(1)} m short`).toBeLessThan(2.5)
      expect(r.wrong, 'rode against a one-way street').toBe(0)
      expect(r.jump).toBeLessThan(0.2)
      const off = standSpot(l, run.sim.x, run.sim.z); expect(onRoad(d, off.x, off.z, 0)).toBeNull()
    })

    it('the bus is a short cut to the stop nearest the ground, and he walks from it to the gate', () => {
      expect(stopNear(bus, cum, run.sim.x, run.sim.z), 'not at a stop').not.toBeNull()
      const i = stopNear(bus, cum, run.sim.x, run.sim.z)!, ride = rideFrom(bus, i, ground, cum)
      expect(ride.dur).toBeLessThanOrEqual(BUS.maxRide)
      // where the ride sets him down (HoodHost: the shelter's side of the stop), on the pavement
      const off = standSpot(l, stops[ride.to]!.x, stops[ride.to]!.z)
      expect(onRoad(d, off.x, off.z, 0)).toBeNull()
      run.sim.x = off.x; run.sim.z = off.z; run.sim.vx = run.sim.vz = 0
      const gate = standSpot(l, ground.x, ground.z), w = plan(off, gate, false, 1, 60)!
      expect(w, 'no way on foot from the stop to the gate').not.toBeNull()
      const r = go(w)
      expect(r.gap, `stopped ${r.gap.toFixed(1)} m short of the gate`).toBeLessThan(1.5)
      expect(r.jump).toBeLessThan(0.2)
      // somewhere on the way he crossed a road on foot, and came out on the far pavement
      crossedOnFoot += r.crossed
      // (Leoforos: the stop is on the ground's own side of the avenue, and the way round it is open, so there is none to cross)
      if (id !== 'panathinaikos') expect(crossedOnFoot, 'never crossed a road on foot').toBeGreaterThan(0)
    })
  })
}, 300_000)
