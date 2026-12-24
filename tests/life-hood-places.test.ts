import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {HOOD_PLACES, WORKER_PLACES, mayUse, placesLook} from '@/lib/life/hood/places/worker'
import {hallMood, hallShot, hallVisit} from '@/lib/life/hood/places/hallStory'
import {HALL, aisleRows, bowlToWorld, hallHeight, hallLens, hallCornerLens, inHall, inHallWay, rowDepth, rowHeight} from '@/lib/life/hood/places/hall'
import {hoodLevel} from '@/lib/life/hood/level'
import {inArea} from '@/lib/life/rush/level'
import {CLUB_TOWN} from '@/lib/life/flowArtSpec'
import {CORE_CLUB_IDS} from '@/lib/clubs/resolver'

const catalog = JSON.parse(readFileSync('lib/life/worker-art/catalog.json', 'utf8')) as {entries: {path: string; cls: string}[]}
const clsOf = new Map(catalog.entries.map(e => [e.path, e.cls]))
const level = (id: string) => hoodLevel({id, skin: {strings: {}}, cast: {}, born: 1978} as never, 7)
const STILL = /^(street|alley|kioskNight)/

describe('LIFE · THE WORKER\'s places in the 3D hood (lib/life/hood/places/worker.ts, rule life-places-are-the-workers)', () => {
  it('every hood place is modelled after THE WORKER, and every reference is the catalogue\'s own file and class', () => {
    for (const p of HOOD_PLACES) {
      expect(WORKER_PLACES[p].length, p).toBeGreaterThan(0)
      for (const r of WORKER_PLACES[p]) expect(clsOf.get(`public/life/art/${r.stem}.webp`), `${p}: ${r.stem}`).toBe(r.cls)
    }
  })
  it('every hood place resolves for every core club, and only with art the club may use', () => {
    for (const id of CORE_CLUB_IDS) {
      const look = placesLook(id, 1990)
      for (const r of look.refs) expect(mayUse(r, id), `${id}: ${r.stem}`).toBe(true)
      // the universal places always resolve: the kiosk, the flat's three rooms, the schoolyard, the classroom
      for (const p of ['kiosk', 'flat-bedroom', 'flat-kitchen', 'flat-living', 'schoolyard', 'classroom'] as const) expect(look.refs.some(r => r.place === p), `${id}: ${p}`).toBe(true)
      // `hapoel-only` (Ussishkin) never off Hapoel; `tlv` never outside Tel Aviv except the street stills in Haifa and Petah Tikva
      if (id !== 'hapoel-tel-aviv') { expect(look.refs.some(r => r.cls === 'hapoel-only'), id).toBe(false); expect(look.hall).toBeNull() }
      for (const r of look.refs.filter(q => q.cls === 'tlv')) {
        if (CLUB_TOWN[id] !== 'tlv') { expect(['hfa', 'ptk']).toContain(CLUB_TOWN[id]); expect(r.stem, `${id}: ${r.stem}`).toMatch(STILL) }
      }
      if (CLUB_TOWN[id] !== 'tlv') { expect(look.ground, id).toBe('ground'); expect(look.busStop, id).toBe('shelter') }
    }
  })
  it('Hapoel gets Bloomfield by era and Ussishkin; the decade drives the flat and the kiosk', () => {
    expect(placesLook('hapoel-tel-aviv', 1986).ground).toBe('bloomfield-old'); expect(placesLook('hapoel-tel-aviv', 2021).ground).toBe('bloomfield-new')
    expect(placesLook('hapoel-tel-aviv', 1986).hall).toBe('ussishkin')
    const a = placesLook('olympiacos', 1985), b = placesLook('olympiacos', 2005), g = placesLook('celtic', 1985)
    expect(a.flat.tv).toBe('cabinet'); expect(b.flat.tv).toBe('big-crt'); expect(a.flat.computer).toBe(false); expect(b.flat.computer).toBe(true)
    expect(a.flat.floor).toBe('terrazzo'); expect(g.flat.floor).toBe('boards')
    expect(a.kiosk.freezer).toBe('round'); expect(b.kiosk.fridge).toBe(true)
  })
  it.each([...CORE_CLUB_IDS])('%s has the common hall and a clear route to centre court', id => {
    const L = level(id), h = L.hood!.hall!
    expect(L.hood!.places.some(p => p.id === 'hall')).toBe(true)
    const apart = (a: {x0: number; x1: number; z0: number; z1: number}, b: typeof a) => a.x1 < b.x0 || b.x1 < a.x0 || a.z1 < b.z0 || b.z1 < a.z0
    expect(apart(h.lot, L.hood!.yard!.lot)).toBe(true); expect(apart(h.lot, L.hood!.court!.lot)).toBe(true)
    expect(h.lot.x1).toBeLessThanOrEqual(L.bounds.x1)
    // from the side street through the door, straight under the basket's seats, out by the deep bank's corner, round its
    // boards' end and onto the court (D 0:19, A 00:14-00:17: the door is in the deep bank's half of the front, not its middle)
    const at = (u: number, v: number) => bowlToWorld(h, u, v), way = [{x: h.door.x, z: h.frontZ + 4}, at(-15.3, HALL.doorV), at(-15.3, 8), at(0, 0)]
    const free = (x: number, z: number) => inArea(L, x, z) && !L.blocks.some(b => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1)
    for (let i = 1; i < way.length; i++) for (let k = 0; k <= 20; k++) { const a = way[i - 1]!, b = way[i]!
      expect(free(a.x + (b.x - a.x) * k / 20, a.z + (b.z - a.z) * k / 20), `leg ${i} step ${k}`).toBe(true) }
    expect(inHall(h, at(0, 0).x, at(0, 0).z)).toBe(true)
    // the way in comes out between the red column and the deep bank's end (A 03:55): nothing stands across its mouth, and
    // the street door, the way and the mouth are one straight line (owner, 23.12.2026: no needless walls on the way in)
    const end = h.bowl.stands.find(b => b.face === 'x0')!, deep = h.bowl.stands.find(b => b.face === 'near')!, col = h.things.find(t => t.id === 'column')!
    expect(end.aisles).toContain(HALL.doorV); expect(h.door.x).toBeCloseTo(at(0, HALL.doorV).x)
    expect(HALL.doorV + end.tunnel!).toBeLessThanOrEqual(deep.v0 + 0.05)
    expect(at(0, HALL.doorV - end.tunnel!).x).toBeGreaterThanOrEqual(col.x1)
    expect(end.tunnel!).toBeGreaterThanOrEqual(0.7)
    // the corridor and the ways in are the low part; the court is not
    for (const u of [-23, -20, -17]) expect(inHallWay(h, at(u, HALL.doorV).x, at(u, HALL.doorV).z), `u ${u}`).toBe(true)
    expect(inHallWay(h, at(-15, 8).x, at(-15, 8).z)).toBe(false); expect(inHallWay(h, h.door.x, h.frontZ + 1)).toBe(false)
    // turning onto the court, the lens stays on the open side of the deep bank's end
    expect(hallCornerLens(h, at(-14.8, 8).x, at(-14.8, 8).z)!).toBeLessThan(at(0, deep.v0).x); for (let v = 5.2; v < deep.v0; v += 0.2) expect(hallCornerLens(h, at(-14.8, v).x, at(-14.8, v).z)! - at(0, v).x, `lens arm at v ${v}`).toBeGreaterThan(1.9)
    expect(hallCornerLens(h, at(0, 0).x, at(0, 0).z)).toBeNull()
    // the court runs back from the gable (owner, 17.12.2026: the way in is under the basket's stand)
    expect(h.court.z1 - h.court.z0).toBeCloseTo(28)
    expect(h.court.x1 - h.court.x0).toBeCloseTo(15)
    for (const bank of h.bowl.stands) {
      // every bank has a way he can take: the long banks' stairs from the first step to the last, E2's ways in under its seats
      for (const m of bank.aisles) {
        const rows = bank.face === 'x0' ? 1 : aisleRows(bank, m); expect(rows).toBeGreaterThan(0)
        for (let r = 0; r < rows; r++) { const d = rowDepth(bank, r) - bank.tread / 2
          const p = bank.face === 'x0' ? at(bank.u1 - d, m) : at(m, bank.face === 'z' ? bank.v1 - d : bank.v0 + d)
          expect(free(p.x, p.z), `${bank.id} ${m} row ${r}`).toBe(true)
          // the seats rise; under E2's the floor is the passage's own
          if (bank.face !== 'x0') expect(hallHeight(h, p.x, p.z)).toBeCloseTo(HALL.y + rowHeight(bank, r)); else expect(hallHeight(h, p.x, p.z)).toBeNull() }
      }
    }
    const q = hallLens(h, h.door.x, h.frontZ + 9); expect(q.z).toBeLessThan(h.frontZ)
  })
  it('keeps the hall tied to the scene and the old building to its era', () => {
    expect(hallVisit('hall-the-door')).toBe('door')
    expect(hallVisit('hall-on-air')).toBeUndefined()
    expect(hallVisit('hall-small-to-sew')).toBeUndefined()
    expect(hallShot('story.s.hall-the-door.end', false)).toBe('baseline')
    expect(hallShot('story.m.hall-the-door.aftermath', true)).toBe('door')
    expect(hallShot('story.s.hall-last-hands.row', false)).toBe('chairs')
    expect(hallShot('story.m.hall-on-air.c', false)).toBeUndefined()
    expect(hallShot('story.m.hall-small-to-sew.offer', false)).toBeUndefined()
    expect(hallShot('story.m.hall-sixteen.c', false)).toBe('shirts')
    expect(hallShot('story.m.found-whistle.aftermath', false)).toBe('bank')
    expect(hallShot('story.m.bus.c', false)).toBeUndefined()
    expect(hallMood({year: 2026}, true).packed).toBe(false)
    expect(hallMood({year: 1996, shot: 'bank'}, true).packed).toBe(true)
  })
  it('the bus at the stop is solid and stands on the road, never on the pavement or a crossing', () => {
    const L = level('celtic'), b = L.blocks.find(x => x.kind === 'bus')!
    expect(b.x0).toBeGreaterThan(0); expect(b.x1).toBeLessThan(L.half)
    for (const c of L.crossings) expect(b.z1 < c - 7 || b.z0 > c + 7).toBe(true)
  })
})
