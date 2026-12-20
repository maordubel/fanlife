/**
 * LIFE · Bloomfield as it really is (owner, 20.12.2026: "the area round Bloomfield and the stadium's entrances, as close
 * and identical to the original as possible"). Locks the sourced facts of docs/life/bloomfield-reference.md into the
 * district the game plays: each stand's gate on its real side, each gate reached on foot from a named street, no street
 * through the ground, and the shell's stands and floodlights by era.
 */
import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import type {District} from '@/lib/life/hood/district/build'
import {atStreetGate, bearingIn, districtGates, doorGates, gateLanding, GROUND_SIDES, groundPitch} from '@/lib/life/hood/district/standGates'
import {bloomfieldEra, groundEra} from '@/lib/life/hood/district/groundEra'
import {CLUB_GATES} from '@/lib/life/hood/cinema/gate'

type V = {x: number; z: number}
const d = JSON.parse(readFileSync('public/life/city/hapoel-tel-aviv.json', 'utf8')) as District
const g = districtGates(d)!
const unit = (p: V, c: V): V => { const L = Math.hypot(p.x - c.x, p.z - c.z) || 1; return {x: (p.x - c.x) / L, z: (p.z - c.z) / L} }
const dot = (a: V, b: V) => a.x * b.x + a.z * b.z
/** OSM way 852310281 (leisure=pitch): the touchlines run at bearing 15.8° (NNE–SSW), measured from the extract */
const PITCH_BEARING = 15.8

describe('Bloomfield: the two gates where they really are', () => {
  it('reads the real pitch inside the squeezed outline, so the touchlines run the real way', () => {
    const pitch = groundPitch(d.groundShape!, d.green)
    expect(pitch).not.toBeNull()
    // the pitch the gates read is the mapped field, not the stadium's own outline
    expect(pitch!.length).toBeLessThan(d.groundShape!.length)
    expect(Math.abs(dot(g.axis, bearingIn(d.turn, PITCH_BEARING)))).toBeGreaterThan(0.99)
  })
  it('puts Gate 7 (the family stand, Dad\'s) on the east touchline and Gate 5 (the lads\') at the north end', () => {
    expect(CLUB_GATES['hapoel-tel-aviv']).toMatchObject({family: '7', ultras: '5'})
    expect(GROUND_SIDES['hapoel-tel-aviv']).toMatchObject({family: 90, ultras: 0})
    const fam = unit(g.family, g.centre), end = unit(g.ultras, g.centre)
    // on the side the sources give, within the turn of the real ground off the compass (the pitch runs at 15.8°)
    expect(dot(fam, bearingIn(d.turn, 90))).toBeGreaterThan(Math.cos(25 * Math.PI / 180))
    expect(dot(end, bearingIn(d.turn, 0))).toBeGreaterThan(Math.cos(25 * Math.PI / 180))
    // the family gate on a long side (across the pitch), the end's behind a goal (along it)
    expect(Math.abs(dot(fam, g.axis))).toBeLessThan(0.1)
    expect(Math.abs(dot(end, g.axis))).toBeGreaterThan(0.99)
    // each gate faces the ground as he walks in
    for (const s of [g.family, g.ultras]) expect(dot({x: Math.sin(s.ry), z: Math.cos(s.ry)}, unit(g.centre, s))).toBeGreaterThan(0.99)
  })
  it('keeps the gates outside the wall, a pavement in front of the turnstiles', () => {
    const inside = (p: V, s: readonly V[]) => { let c = false; for (let i = 0, j = s.length - 1; i < s.length; j = i++) { const a = s[i]!, b = s[j]!; if ((a.z > p.z) !== (b.z > p.z) && p.x < (b.x - a.x) * (p.z - a.z) / (b.z - a.z) + a.x) c = !c } return c }
    for (const s of [g.family, g.ultras]) expect(inside(s, d.groundShape!)).toBe(false)
  })
})

/** capsules of the walkable streets (kerb to kerb and both pavements), with the street's name */
const caps = d.streets.flatMap(s => s.p.slice(1).map((q, i) => ({a: s.p[i]!, b: q, r: s.road / 2 + s.walk, name: s.name})))
const segDist = (p: V, a: V, b: V) => { const dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(a.x + dx * t - p.x, a.z + dz * t - p.z) }
const segSeg = (a: V, b: V, c: V, e: V) => Math.min(segDist(a, c, e), segDist(b, c, e), segDist(c, a, b), segDist(e, a, b))

describe('Bloomfield: every gate is walked to from a named street', () => {
  for (const which of ['family', 'ultras'] as const) it(`reaches the ${which} gate on foot from a named street near the ground`, () => {
    const gate = g[which], near = caps.filter(c => segDist(g.centre, c.a, c.b) < 160)
    const start = near.filter(c => segDist(gate, c.a, c.b) <= c.r + 1.5)
    expect(start.length, `${which}: the gate's threshold stands on a walkable street or forecourt`).toBeGreaterThan(0)
    const seen = new Set(start), queue = [...start]; let named: string | null = start.find(c => c.name)?.name ?? null
    while (queue.length && !named) { const c = queue.shift()!
      for (const o of near) if (!seen.has(o) && segSeg(c.a, c.b, o.a, o.b) <= c.r + o.r) { seen.add(o); queue.push(o); if (o.name) { named = o.name; break } } }
    expect(named, `${which}: a named street joins the gate's forecourt`).not.toBeNull()
  })
})

describe('Bloomfield: he can stand at each gate in the game', () => {
  it('finds both gates on open ground in the city level the sim plays', async () => {
    const {hoodLevel} = await import('@/lib/life/hood/level')
    const {cityLevel} = await import('@/lib/life/hood/district/level')
    const {openGround} = await import('@/lib/life/rush/sim')
    const base = hoodLevel({id: 'hapoel-tel-aviv', skin: {} as never, cast: {}, given: {}, nights: {}, things: null, born: 1980} as never, 1)
    const l = cityLevel(base, d, 1), gg = districtGates(l.hood!.city!.district)!
    // the threshold and two paces out into the street
    for (const s of [gg.family, gg.ultras]) for (const out of [0, 2, 4]) expect(openGround(l, s.x - Math.sin(s.ry) * out, s.z - Math.cos(s.ry) * out)).toBe(true)
  }, 120_000)
  it('keeps the door at the real Gate 5 and makes Gate 7 a working way in that lands him inside the ground', async () => {
    const {hoodLevel} = await import('@/lib/life/hood/level')
    const {cityLevel} = await import('@/lib/life/hood/district/level')
    const {openGround} = await import('@/lib/life/rush/sim')
    const {inStand} = await import('@/lib/life/hood/places/stand')
    const base = hoodLevel({id: 'hapoel-tel-aviv', skin: {} as never, cast: {}, given: {}, nights: {}, things: null, born: 1980} as never, 1)
    const l = cityLevel(base, d, 1), dd = l.hood!.city!.district, gg = districtGates(dd)!
    const dg = doorGates(gg, dd.rooms.find(r => r.id === 'ground')!.door)
    expect(dg.door).toBe('ultras')
    expect(dg.other?.stand).toBe('family')
    expect(dg.other?.gate).toBe(gg.family)
    // he reaches the trigger from the street side, before the wall
    const g7 = gg.family
    expect(atStreetGate(g7, g7.x - Math.sin(g7.ry) * 3, g7.z - Math.cos(g7.ry) * 3)).toBe(true)
    expect(atStreetGate(g7, gg.ultras.x, gg.ultras.z)).toBe(false)
    // the cut lands him on the stand's floor, at the tunnel's mouth
    const sp = l.hood!.stand!, at = gateLanding(sp)
    expect(openGround(l, at.x, at.z)).toBe(true)
    expect(at.z).toBeLessThan(sp.wallZ)
    expect(inStand(sp, at.x, at.z) || (at.z >= sp.tunnel.z0 && at.z <= sp.tunnel.z1)).toBe(true)
    // the landing is at the ground (the place event fires there): a mission's own gate beat plays on that arrival
    const {placeAt} = await import('@/lib/life/hood/run')
    expect(placeAt(l, at.x, at.z)?.id).toBe('ground')
    expect(placeAt(l, g7.x - Math.sin(g7.ry) * 3, g7.z - Math.cos(g7.ry) * 3)?.id ?? null).not.toBe('ground')
  }, 120_000)
})

describe('Bloomfield: the streets go round the ground, never through it', () => {
  it('has no street inside the stadium wall', () => {
    const ring = d.groundShape!, c = {x: ring.reduce((s, p) => s + p.x, 0) / ring.length, z: ring.reduce((s, p) => s + p.z, 0) / ring.length}
    const inside = (p: V) => { let o = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const a = ring[i]!, b = ring[j]!; if ((a.z > p.z) !== (b.z > p.z) && p.x < (b.x - a.x) * (p.z - a.z) / (b.z - a.z) + a.x) o = !o } return o }
    // the wall pulled in by a tenth: the forecourt round the ground runs along the outline itself
    const deep = (p: V) => inside({x: c.x + (p.x - c.x) / 0.9, z: c.z + (p.z - c.z) / 0.9})
    const through: string[] = []
    for (const cp of caps) for (let k = 0; k <= 20; k++) { const p = {x: cp.a.x + (cp.b.x - cp.a.x) * k / 20, z: cp.a.z + (cp.b.z - cp.a.z) * k / 20}; if (deep(p)) { through.push(cp.name ?? '(unnamed)'); break } }
    expect(through).toEqual([])
  })
  it('keeps the streets the sources name round the ground (HaTkuma, Sheerit Israel, HaThiya)', () => {
    const names = new Set(caps.filter(c => segDist(g.centre, c.a, c.b) < 140).map(c => c.name))
    for (const n of ['HaTkuma', 'Sheerit Israel', 'HaThiya']) expect(names.has(n), n).toBe(true)
    // HaTkuma on the west (the VIP gates' street), Sheerit Israel on the north, HaThiya to the south
    const side = (n: string) => { const ps = caps.filter(c => c.name === n && segDist(g.centre, c.a, c.b) < 140).flatMap(c => [c.a, c.b]); const m = {x: ps.reduce((s, p) => s + p.x, 0) / ps.length, z: ps.reduce((s, p) => s + p.z, 0) / ps.length}; return unit(m, g.centre) }
    expect(dot(side('HaTkuma'), bearingIn(d.turn, 270))).toBeGreaterThan(0.5)
    expect(dot(side('Sheerit Israel'), bearingIn(d.turn, 0))).toBeGreaterThan(0.5)
    expect(dot(side('HaThiya'), bearingIn(d.turn, 180))).toBeGreaterThan(0.4) // it runs south-east, WNW to ESE
  })
})

describe('Bloomfield by era: stands, roof and floodlights', () => {
  it('is the old ground through the story\'s years: four open stands, four masts, the west roof from 1993', () => {
    for (const y of [1983, 1986, 1990, 1992]) expect(bloomfieldEra(y)).toMatchObject({roofed: [], twoTier: [], masts: 4, trusses: 0, face: 'old', closed: false})
    for (const y of [1993, 1999, 2005, 2012, 2015]) expect(bloomfieldEra(y)).toMatchObject({roofed: ['west'], masts: 4, trusses: 0, face: 'old', closed: false})
  })
  it('is shut for the rebuild, then rebuilt: the east stand in two tiers, the lights on two trusses, no masts', () => {
    for (const y of [2016, 2017, 2018]) expect(bloomfieldEra(y).closed).toBe(true)
    expect(bloomfieldEra(2019)).toMatchObject({roofed: ['west'], twoTier: ['east'], masts: 0, trusses: 2, face: 'new', skin: false, closed: false})
    expect(bloomfieldEra(2024)).toMatchObject({masts: 0, trusses: 2, face: 'new', skin: true})
  })
  it('records the era for Bloomfield only; another ground keeps its own picture', () => {
    expect(groundEra('hapoel-tel-aviv', 1990)?.masts).toBe(4)
    expect(groundEra('panathinaikos', 1990)).toBeNull()
  })
})
