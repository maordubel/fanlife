import {readFileSync} from 'node:fs'
import {describe, expect, it} from 'vitest'
import {HOOD_PLACES, WORKER_PLACES, mayUse, placesLook} from '@/lib/life/hood/places/worker'
import {hallMood, hallShot, hallVisit} from '@/lib/life/hood/places/hallStory'
import {hallHeight, hallLens, HALL, inHall} from '@/lib/life/hood/places/hall'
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
    // from the side street, straight through the doors to the centre of the court
    const cz = (h.court.z0 + h.court.z1) / 2
    for (let k = 0; k <= 20; k++) { const z = h.frontZ + 4 - (h.frontZ + 4 - cz) * (k / 20), x = h.door.x
      expect(inArea(L, x, z), `step ${k}`).toBe(true); expect(L.blocks.some(b => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1), `step ${k}`).toBe(false) }
    expect(inHall(h, h.door.x, cz)).toBe(true)
    // the court runs back from the gable (owner, 17.12.2026: the way in is under the basket's stand)
    expect(h.court.z1 - h.court.z0).toBeCloseTo(28)
    expect(h.court.x1 - h.court.x0).toBeCloseTo(15)
    for (const bank of h.stands) {
      const x = (bank.x0 + bank.x1) / 2, z = (bank.z0 + bank.z1) / 2
      // every bank's middle is walkable: the long banks' middle aisle, and E2's way in under its seats (owner, 17.12.2026)
      expect(inArea(L, x, z)).toBe(true)
      expect(L.blocks.some(b => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1)).toBe(false)
      // the seats rise: the long banks at their aisle, E2 beside the way in (under it the floor is the passage's)
      const sx = x + (bank.face === 'x0' ? 3 : 0)
      expect(hallHeight(h, sx, z)).toBeGreaterThan(HALL.y)
      if (bank.face === 'near') { // S1 rises away from the court, toward +x in the street's frame
        const first = hallHeight(h, bank.x0 + HALL.row / 2, z)!
        expect(hallHeight(h, bank.x0 + 1.5 * HALL.row, z)).toBeGreaterThan(first)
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
    expect(hallMood({year: 2026, full: true}, false).packed).toBe(true)
  })
  it('the bus at the stop is solid and stands on the road, never on the pavement or a crossing', () => {
    const L = level('celtic'), b = L.blocks.find(x => x.kind === 'bus')!
    expect(b.x0).toBeGreaterThan(0); expect(b.x1).toBeLessThan(L.half)
    for (const c of L.crossings) expect(b.z1 < c - 7 || b.z0 > c + 7).toBe(true)
  })
})
