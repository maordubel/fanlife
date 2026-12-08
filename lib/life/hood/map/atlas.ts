/**
 * LIFE · the hood — THE ATLAS: the district as an illustrated map (round 4; owner, 7.12.2026: "the top-down map was not
 * fixed, improved or redesigned"). His two references are hand-made city maps (refs2/4bf9689c, a seaside town with
 * inked outlines, lush green and signposts on poles; refs2/908aa482, an oblique old town of terracotta roofs and a
 * winding road): buildings stand up off the ground with their roofs and one front lit, every edge in ink, the streets
 * dark with cream lane marks, and the places are named on signposts.
 *
 * Everything here is built from the real level: the roads are the level's walkable areas, the rows of houses stand
 * where the street's buildings stand (along the main street between the side streets and along each side street), the
 * flat is the home plan, the school its lot and yard, the court, the hall and the pitch their own plans, the bus stops
 * where the dusk street puts them (look/dusk.ts), and the ground at the gate. The decade comes from the street's year
 * (`era.ts → streetKit`): the shelters, the phone box, the aerials or the dishes on the roofs, the cars.
 *
 * Map space: world x → x, world z → y·TILT, height → up the page (`project`). Pure; deterministic from the seed.
 */
import type {Level} from '@/lib/life/rush/level'
import {streetKit, yearOr, type StreetKit} from '../era'
import type {PlaceId} from '../types'
import {MISSIONS} from '../story/director'
import {frameOf, type CityFrame} from '../city/frame'
import {cityOf} from '../city'
import {drawing} from '../city/glyphs'

/** the page's tilt: ground depth is drawn at this share, a metre of height lifts LIFT up the page and SKEW to the left */
export const TILT = 0.82, LIFT = 0.78, SKEW = -0.3
export const project = (x: number, z: number, h = 0): {x: number; y: number} => ({x: x + h * SKEW, y: z * TILT - h * LIFT})

export type Rect = {x0: number; x1: number; z0: number; z1: number}
export type RoofKind = 'tile' | 'flat' | 'slate' | 'green' | 'stadium'
export type Building = Rect & {/** map height in metres of drawing (illustration scale, not the real storeys) */ h: number; roof: RoofKind; tone: number; kind: 'house' | 'home' | 'school' | 'hall' | 'kiosk' | 'shop' | 'stand' | 'far'
  /** the decade's roof detail */ top: 'aerial' | 'dish' | 'tank' | null}
export type Tree = {x: number; z: number; r: number; v: number}
export type Car = {x: number; z: number; along: 'x' | 'z'; v: number}
export type Landmark = {id: string; kind: 'bus' | 'phone' | 'pitch' | 'court' | 'yard'; x: number; z: number; key: string}
export type Atlas = {
  /** the drawn page in world metres */ page: Rect
  /** the district (the level's bounds plus the ground) */ bounds: Rect
  roads: Rect[]; walks: Rect[]
  /** where each side street crosses, and the main street's half width */ crossings: number[]; half: number; walk: number; sideW: number
  buildings: Building[]; trees: Tree[]; cars: Car[]; landmarks: Landmark[]
  green: Rect[]
  /** the ground: its bowl, its pitch, its four masts */ ground: {bowl: Rect; pitch: Rect; masts: {x: number; z: number}[]; gate: {x: number; z: number}}
  pitch: Rect; court: Rect | null; yard: Rect | null
  year: number; kit: StreetKit
  /** the real city round the district (round 5, `city/frame.ts`): null for a club with no city profile */ city: CityFrame | null
  /** the district's own sheet (the page before the city was laid round it) */ town: Rect
}

/** is a point of the page under the city's water (the sea past its shore, a river's band) */
export function wetAt(c: CityFrame | null, x: number, z: number, pad = 0): boolean {
  if (!c) return false
  if (c.sea && (x - c.anchor.x) * c.sea.n.x + (z - c.anchor.z) * c.sea.n.z > c.sea.d - pad) return true
  return c.rivers.some(r => Math.abs((x - r.p.x) * -r.dir.z + (z - r.p.z) * r.dir.x) < r.w / 2 + pad)
}

function rng(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
const hit = (a: Rect, b: Rect, pad = 0) => a.x0 < b.x1 + pad && a.x1 > b.x0 - pad && a.z0 < b.z1 + pad && a.z1 > b.z0 - pad
const R = (x0: number, x1: number, z0: number, z1: number): Rect => ({x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1)})

/** the two bus stops of the dusk street (look/dusk.ts lays them at x ±9.5, z −46 and −186, moved 12 m off a crossing) */
export function busStops(level: Pick<Level, 'crossings'>): {x: number; z: number}[] {
  const near = (z: number, d: number) => level.crossings.some(c => Math.abs(z - c) < d)
  return ([[1, -46], [-1, -186]] as const).map(([sx, sz]) => ({x: sx * 9.5, z: near(sz, 9) ? sz - 12 : sz}))
}

/** the street's side-street width (level.ts HOOD.sideW): read off the level's own areas, 7 when it cannot be */
const sideWOf = (level: Level) => { const c = level.crossings[0]; const a = c === undefined ? null : level.areas.find(q => q.x1 - q.x0 > 40 && q.z0 <= c && q.z1 >= c); return a ? a.z1 - a.z0 : 7 }

export function atlas(level: Level, year: number | null | undefined, club?: string | null): Atlas {
  const h = level.hood!, b = level.bounds, {half, walk, side} = level, r = rng(level.seed * 7919 + 17)
  const y = yearOr(year ?? h.year), kit = streetKit(y), sideW = sideWOf(level)
  const cz = [...level.crossings].sort((p, q) => q - p)
  const gateZ = b.z0, groundBowl = R(-34, 34, gateZ - 48, gateZ - 3)
  const bounds = R(b.x0, b.x1, groundBowl.z0, b.z1)
  const town = R(b.x0 - 46, b.x1 + 46, groundBowl.z0 - 30, b.z1 + 34)
  // the real city round the district: its frame, and the page grown to hold it
  const prof = cityOf(club), city = prof ? frameOf(prof, y, {x0: -side - 42, x1: side + 42, z0: groundBowl.z0, z1: b.z1 + 30}, {x: 0, z: (groundBowl.z0 + groundBowl.z1) / 2}) : null
  const page = city ? R(Math.min(town.x0, city.extent.x0 - 30), Math.max(town.x1, city.extent.x1 + 30), Math.min(town.z0, city.extent.z0 - 30), Math.max(town.z1, city.extent.z1 + 30)) : town
  // the roads: the level's own walkable areas that are streets (not the floors of the places he walks into)
  const rooms = new Set([...(h.home?.floor ?? []), ...(h.yard?.floor ?? []), ...(h.court ? [h.court.floor] : []), ...(h.hall?.floor ?? []), ...(h.stand ? [h.stand.tunnel, h.stand.walkway] : [])].map(q => `${q.x0},${q.x1},${q.z0},${q.z1}`))
  const streets = level.areas.filter(a => !rooms.has(`${a.x0},${a.x1},${a.z0},${a.z1}`))
  const roads: Rect[] = [R(-half, half, b.z0 - 2, b.z1 + 30), ...cz.map(c => R(-side - 40, side + 40, c - sideW / 2, c + sideW / 2))]
  const walks: Rect[] = [R(-walk, walk, b.z0 - 2, b.z1 + 30), ...cz.map(c => R(-side - 40, side + 40, c - sideW / 2 - 2, c + sideW / 2 + 2)), ...streets.filter(a => a.x1 - a.x0 < 40 && Math.abs(a.x0 + a.x1) > 2 * walk).map(a => R(a.x0, a.x1, a.z0, a.z1))]
  // what stands on its own lot: nothing else is built there
  const flat = h.home ? R(h.home.wallX - 9.5 - 0.3, h.home.wallX, h.home.rooms.room.z0 - 0.3, h.home.rooms.kitchen.z1 + 0.3) : null
  const yard = h.yard ? R(h.yard.lot.x0, h.yard.lot.x1, h.yard.lot.z0, h.yard.lot.z1) : null
  const court = h.court ? R(h.court.lot.x0, h.court.lot.x1, h.court.lot.z0, h.court.lot.z1) : null
  const hall = h.hall ? R(h.hall.lot.x0, h.hall.lot.x1, h.hall.lot.z0, h.hall.lot.z1) : null
  const pitch = R(h.pitch.x - h.pitch.w / 2, h.pitch.x + h.pitch.w / 2, h.pitch.z - h.pitch.d / 2, h.pitch.z + h.pitch.d / 2)
  const kiosk = level.blocks[0] ? R(level.blocks[0].x0, level.blocks[0].x1, level.blocks[0].z0, level.blocks[0].z1) : R(h.kiosk.x - 0.9, h.kiosk.x + 0.9, h.kiosk.z - 1.3, h.kiosk.z + 1.3)
  const lots = [yard, court, hall, R(pitch.x0 - 3, pitch.x1 + 3, pitch.z0 - 3, pitch.z1 + 3), kiosk].filter((q): q is Rect => !!q)
  const top = (): Building['top'] => { const k = r(); return kit.dishes && k < 0.3 ? 'dish' : kit.aerials && k < 0.55 ? 'aerial' : k < 0.68 ? 'tank' : null }
  const buildings: Building[] = []
  const put = (q: Rect, o: Partial<Building> = {}) => { if (lots.some(l => hit(q, l, 0.5)) && !o.kind) return; if (flat && hit(q, flat) && o.kind !== 'home') return; buildings.push({...q, h: 4 + Math.floor(r() * 4) * 1.1, roof: r() < 0.72 ? 'tile' : 'flat', tone: Math.floor(r() * 6), kind: 'house', top: top(), ...o}) }
  // the main street's two rows, between the side streets: one house after another along the pavement
  const bands: [number, number][] = []; { let z1 = b.z1 + 26; for (const c of cz) { bands.push([c + sideW / 2 + 2.4, z1]); z1 = c - sideW / 2 - 2.4 } bands.push([gateZ + 2, z1]) }
  for (const [z0, z1] of bands) for (const sd of [-1, 1]) {
    let z = z0 + 0.4
    while (z < z1 - 3) { const len = Math.min(z1 - z, 6 + r() * 7), deep = 9 + r() * 4, x0 = sd * (walk + 0.2), x1 = sd * (walk + 0.2 + deep)
      put(R(x0, x1, z, z + len - 0.3)); z += len }
    // the rows along each side street at this band's ends, set back from its pavement
    for (const zEdge of [z0, z1]) { if (zEdge === z0 && z0 <= gateZ + 3) continue
      const down = zEdge === z1 ? -1 : 1
      let x = walk + 14
      while (x < side + 34) { const len = 7 + r() * 8, deep = 9 + r() * 3
        put(R(sd * x, sd * (x + len - 0.4), zEdge + (down > 0 ? 0 : -deep), zEdge + (down > 0 ? deep : 0)), {h: 3.6 + Math.floor(r() * 3) * 1.1}); x += len }
    }
  }
  if (flat) buildings.push({...flat, x0: flat.x0 - 2.5, h: 5.2, roof: 'tile', tone: 0, kind: 'home', top: kit.aerials ? 'aerial' : kit.dishes ? 'dish' : null})
  if (h.yard) buildings.push({...R(h.yard.lot.x0, h.yard.lot.x1, h.yard.lot.z0, h.yard.facadeZ), h: 5.6, roof: 'slate', tone: 2, kind: 'school', top: null})
  if (hall) buildings.push({...R(hall.x0, hall.x1, hall.z0, hall.z1 - 2), h: 7.6, roof: 'green', tone: 1, kind: 'hall', top: null})
  buildings.push({...kiosk, h: 2.4, roof: 'flat', tone: 5, kind: 'kiosk', top: null})
  // the city past the side streets' ends: lower, quieter, in the paper's light
  for (let zz = town.z0 + 4; zz < town.z1 - 4; zz += 15 + r() * 6) for (const sd of [-1, 1]) {
    if (cz.some(c => Math.abs(zz - c) < sideW + 10)) continue
    let x = side + 22 + r() * 6; while (x < town.x1 - 3) { const len = Math.min(8 + r() * 8, town.x1 - 2 - x); if (len > 4 && zz + 12 < town.z1 - 2 && !wetAt(city, sd * x, zz, 10) && !wetAt(city, sd * (x + len), zz + 12, 10) && !(zz < gateZ - 2 && Math.abs(x) < 40)) buildings.push({...R(sd * x, sd * (x + len - 1), zz, zz + 9 + r() * 3), h: 2.6 + r() * 2, roof: r() < 0.8 ? 'tile' : 'flat', tone: Math.floor(r() * 6), kind: 'far', top: null}); x += len + 2 }
  }
  // the gardens in the middle of each block, and the trees down the pavements
  const trees: Tree[] = [], green: Rect[] = []
  for (const [z0, z1] of bands) for (const sd of [-1, 1]) if (z1 - z0 > 30) { const g = R(sd * (walk + 15), sd * (side + 28), z0 + 14, z1 - 14); if (!lots.some(l => hit(g, l))) green.push(g)
    for (let k = 0; k < (z1 - z0) / 3.5; k++) { const t = {x: sd * (walk + 16 + r() * (side - walk - 2)), z: z0 + 15 + r() * (z1 - z0 - 30), r: 2 + r() * 1.6, v: Math.floor(r() * 3)}; if (!buildings.some(q => q.kind !== 'far' && t.x > q.x0 - 1 && t.x < q.x1 + 1 && t.z > q.z0 - 1 && t.z < q.z1 + 1) && !lots.some(l => t.x > l.x0 && t.x < l.x1 && t.z > l.z0 && t.z < l.z1)) trees.push(t) } }
  for (let z = b.z1 + 20; z > gateZ + 4; z -= 9 + r() * 4) for (const sd of [-1, 1]) { if (cz.some(c => Math.abs(z - c) < sideW / 2 + 4)) continue; trees.push({x: sd * (half + 2), z, r: 1.6 + r() * 0.6, v: Math.floor(r() * 3)}) }
  for (let i = 0; i < 140; i++) { const x = (r() < 0.5 ? -1 : 1) * (side + 24 + r() * (town.x1 - side - 28)), z = town.z0 + 4 + r() * (town.z1 - town.z0 - 8); if (!wetAt(city, x, z, 4) && !buildings.some(q => x > q.x0 - 1 && x < q.x1 + 1 && z > q.z0 - 1 && z < q.z1 + 1)) trees.push({x, z, r: 2.2 + r() * 1.8, v: Math.floor(r() * 3)}) }
  // parked along the kerbs: the cars of the year
  const cars: Car[] = []
  for (let z = b.z1 + 10; z > gateZ + 8; z -= 8 + r() * 10) for (const sd of [-1, 1]) if (r() < 0.55 && !cz.some(c => Math.abs(z - c) < sideW / 2 + 5)) cars.push({x: sd * (half - 1.2), z, along: 'z', v: Math.floor(r() * 6)})
  for (const c of cz) for (let x = walk + 8; x < side; x += 9 + r() * 9) if (r() < 0.5) cars.push({x: (r() < 0.5 ? -1 : 1) * x, z: c + (r() < 0.5 ? -1 : 1) * (sideW / 2 - 1.1), along: 'x', v: Math.floor(r() * 6)})
  // the decade's landmarks
  const landmarks: Landmark[] = busStops(level).map((s, i) => ({id: `bus-${i}`, kind: 'bus' as const, x: s.x, z: s.z, key: kit.shelter === 'shelter-glass' ? 'hood.map.lm.bus.glass' : 'hood.map.lm.bus.concrete'}))
  if (kit.phone) landmarks.push({id: 'phone', kind: 'phone', x: -(walk - 0.8), z: h.kiosk.z + 5, key: kit.phone === 'phone-box' ? 'hood.map.lm.phonebox' : 'hood.map.lm.payphone'})
  // nothing of the town stands where a landmark of the city is drawn
  if (city) for (const l of city.landmarks) { const d = drawing(l.glyph, l.state); if (!d) continue; const hw = d.w * l.s + 3
    for (let i = buildings.length - 1; i >= 0; i--) { const q = buildings[i]!; if (q.kind === 'far' && q.x1 > l.x - hw && q.x0 < l.x + hw && q.z1 > l.z - 16 && q.z0 < l.z + 4) buildings.splice(i, 1) }
    for (let i = trees.length - 1; i >= 0; i--) { const t = trees[i]!; if (Math.abs(t.x) > side + 20 && Math.abs(t.x - l.x) < hw && t.z > l.z - 16 && t.z < l.z + 4) trees.splice(i, 1) } }
  buildings.sort((p, q) => (p.z1 - q.z1) || (p.x0 - q.x0))
  return {page, town, city, bounds, roads, walks, crossings: cz, half, walk, sideW, buildings, trees, cars, landmarks, green,
    ground: {bowl: groundBowl, pitch: R(-20, 20, groundBowl.z0 + 9, groundBowl.z1 - 9), masts: [[-31, groundBowl.z0 + 3], [31, groundBowl.z0 + 3], [-31, groundBowl.z1 - 3], [31, groundBowl.z1 - 3]].map(([x, z]) => ({x: x!, z: z!})), gate: {x: 0, z: gateZ}},
    pitch, court, yard: h.yard ? R(h.yard.yard.x0, h.yard.yard.x1, h.yard.yard.z0, h.yard.yard.z1) : null, year: y, kit}
}

/** the decade the map is drawn in, as a word key (`hood.map.era.<d>`) */
export const eraKey = (year: number): string => `hood.map.era.${year >= 2020 ? '20s' : year >= 2010 ? '10s' : year >= 2000 ? '00s' : year >= 1990 ? '90s' : year >= 1980 ? '80s' : '70s'}`

/** where a memory he keeps was made: the place of the last step of the mission that gave it (a talk is the speaker's place) */
const PERSON_AT: Record<string, PlaceId | null> = {dad: 'home', mate: 'corner', kiosk: 'kiosk', neighbour: 'home'}
export function keepPlaces(keeps: readonly string[]): Partial<Record<PlaceId, string[]>> {
  const out: Partial<Record<PlaceId, string[]>> = {}
  for (const k of keeps) {
    const m = MISSIONS.find(q => [...(q.aftermath ?? []), ...q.approaches.flatMap(a => a.effects)].some(e => 'keep' in e && e.keep === k))
    if (!m) continue
    const steps = m.approaches[0]?.steps ?? [], last = [...steps].reverse().find(s => s.do !== 'talk' || PERSON_AT[s.who]) ?? null
    const at = !last ? 'home' : last.do === 'talk' ? PERSON_AT[last.who] ?? 'home' : last.at
    ;(out[at] ??= []).push(k)
  }
  return out
}

/** a list of points along the streets (district.ts routeTo) put on the page */
export const onPage = (pts: readonly {x: number; z: number}[]): {x: number; y: number}[] => pts.map(p => project(p.x, p.z))
