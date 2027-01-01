/**
 * LIFE · the hood — THE DISTRICT (owner, 17.12.2026: "how do we make our map a whole city … not one long street with side
 * streets, but a city, a neighbourhood, a real map that recalls the city we play in; every room in its right place; as
 * faithful to the source as we can").
 *
 * Built from the club's OpenStreetMap extract (`content/life/city/<club>.osm.json`, © OpenStreetMap contributors, ODbL):
 * the real streets, buildings, green and the real places a life visits, in the game's frame: metres, turned so that the
 * walk from home to the ground runs toward −z (the way the old street ran, so the camera, the horizon and the city
 * frame keep their meaning), home at the origin. Real scale: nothing is squeezed. Pure: the script
 * `scripts/life/city/district.ts` writes the result to `public/life/city/<club>.json` for the game to load.
 *
 * Where a room stands: each is the REAL place of its kind nearest the spot the story needs (the nearest kiosk to home,
 * the nearest school, the pitch, the café on the way, the stadium itself). `basis` says how it was chosen: `osm` = a
 * mapped place of that kind (its id kept), `design` = no such place mapped, so a building on the right street stands
 * in for it. Nothing is invented about a real place: a name is shown only when the map carries one.
 */
import {coverMap, type Net, type NetStop} from './busNet'
import {settleGround} from './groundPlot'

export type OsmTags = Record<string, string>
export type OsmWay = {id: number; t: OsmTags; p: [number, number][]}
export type OsmNode = {id: number; t: OsmTags; p: [number, number]}
export type OsmExtract = {club: string; name: string; origin: [number, number]; licence: string; fetched: string; ways: OsmWay[]; nodes: OsmNode[]}

type V = {x: number; z: number}
export type StreetClass = 'primary' | 'secondary' | 'tertiary' | 'residential' | 'living' | 'pedestrian'
/** the street's character, from its real name: the seafront promenade, a planted boulevard, or an ordinary street */
export type StreetKind = 'promenade' | 'boulevard' | 'street'
export type DStreet = {id: number; name: string | null; cls: StreetClass; kind: StreetKind; /** carriageway width, metres */ road: number; /** pavement each side */ walk: number; oneway: boolean; p: V[]}
/** where a building comes from: OpenStreetMap, Overture's ML footprints, or a stand-in in a street wall; and how its height was found */
/** how far over the pavement the first homes stand where flats are half under it (`DBuilding.semi`), metres */
export const RAISED = 1.5
export type DBuilding = {id: number; p: V[]; h: number; levels: number; kind: 'flat' | 'shop' | 'civic' | 'industrial' | 'fill'; src?: 'osm' | 'ml' | 'fill' | 'gis'; hm?: 'source' | 'floors' | 'fallback' | 'survey'; /** the year it was built, where the city's register gives it (not drawn in a story year before) */ y?: number; /** Athens' retiré: over `h` one more storey stands this many metres back from the street, behind a planted edge */ ret?: number; /** flats half under the pavement: their windows sit in the plinth */ semi?: true
  /** the last year it stood */ to?: number; /** its roof where it is known: tiles, corrugated sheet, or flat */ roof?: 'tile' | 'sheet' | 'flat'
  /** one of the streets drawn exactly as they stood (`Precinct`): no block stands in for what is not there yet, or any more */ real?: true}
/** does the building stand in the story's year? Elsewhere in the city a low block stays before its year (its street would have a hole); in a precinct the hole is the truth */
/** The street is drawn once, as it stood in his ninth year, and stays so all his life: the house of the Home Center by the ground (1990)
 *  stands three years early for a boy of 1978, or the place he meets his friends at would never be there at all */
const SOONER: Readonly<Record<number, number>> = {8114: 1987}
export const standsIn = (b: Pick<DBuilding, 'y' | 'to' | 'h' | 'real'> & {id?: number}, year: number) => b.real ? (!b.y || (SOONER[b.id ?? 0] ?? b.y) <= year) && (!b.to || year <= b.to) : !b.y || b.y <= year || b.h < 21
/** streets drawn exactly as they stood: every footprint where it is and as long as it is, none made up (OSM metres; `ring`: the ground's own way round, already in the game's metres) */
/** opens a court into a footprint from its longest wall: it starts `from` metres along that wall (from its small-x end), `wide` along it, `deep` in */
export function openCourt(p: readonly V[], o: {from: number; wide: number; deep: number}): V[] {
  let k = 0, L = 0; p.forEach((a, i) => { const e = p[(i + 1) % p.length]!, l = Math.hypot(e.x - a.x, e.z - a.z); if (l > L) { L = l; k = i } })
  const a = p[k]!, e = p[(k + 1) % p.length]!, back = a.x > e.x, tx = (e.x - a.x) / L, tz = (e.z - a.z) / L, s = inPoly([...p], {x: (a.x + e.x) / 2 - tz, z: (a.z + e.z) / 2 + tx}) ? 1 : -1
  const at = (t: number, y: number): V => ({x: Math.round((a.x + tx * t - tz * s * y) * 10) / 10, z: Math.round((a.z + tz * t + tx * s * y) * 10) / 10}), t0 = back ? L - o.from - o.wide : o.from, t1 = t0 + o.wide
  return [...p.slice(0, k + 1), at(t0, 0), at(t0, o.deep), at(t1, o.deep), at(t1, 0), ...p.slice(k + 1)]
}
export type Precinct = {/** courts a footprint does not show: the building's id, and the opening (metres of the plan) */ courts?: Record<string, {from: number; wide: number; deep: number}>; at: V; reach: number; raised: Record<string, number>; leave: readonly number[]; ring: V[]; ringWalk: number
  /** workshops the register does not call so */ works: readonly number[]; /** the crowns the photograph shows (radius in real metres) */ trees: DTree[]; /** its garden's paths, `w` real metres wide (one point: a round place) */ paths: {w: number; p: V[]}[]
  traced: {id: number; p: V[]; floors: number; h: number; to?: number; roof?: 'tile' | 'sheet' | 'flat'}[]}
/** a real tree crown (the city's canopy survey): its middle and radius, metres */
export type DTree = {x: number; z: number; r: number}
export type DGreen = {id: number; kind: 'park' | 'pitch' | 'playground' | 'trees' | 'beach'; name: string | null; p: V[]}
/** mapped stops whose own side of the road has no ground to wait on at the city's drawn size: another one serves there */
const NO_ROOM = new Set([3182285710])
/** Smolenskin, 84 m of side street in the north: the plot of Tel Aviv's hall */
const HALL_STREET = 35193674

export type RoomId = 'home' | 'kiosk' | 'corner' | 'school' | 'pitch' | 'ground' | 'cafe' | 'club-store' | 'fanlife-store' | 'ticket' | 'station' | 'workshop' | 'park' | 'training' | 'office' | 'media' | 'business' | 'bus' | 'adult-home' | 'flat-cheap' | 'flat-average' | 'flat-luxury' | 'hall' | 'tattoo'
export type DRoom = {id: RoomId; basis: 'osm' | 'design' | 'profile'; osm: number | null; name: string | null
  /** the place itself (a shop's point, a school's middle) */ at: V
  /** where its door meets the street: on the pavement edge of the nearest street */ door: V
  /** the way the door faces (unit, toward the street) */ face: V
  street: string | null; dist: number}
/** a quarter's rival ground among its buildings: solid to walk against, drawn by look/rivalOutside.ts and never as a house */
export const GROUND_BLOCK = -1914
export type District = {
  club: string; name: string; licence: string; fetched: string
  /** how the OSM frame was turned: degrees from east-x to the game's x (the walk home→ground runs toward −z) */ turn: number
  origin: V
  bounds: {x0: number; x1: number; z0: number; z1: number}
  streets: DStreet[]; buildings: DBuilding[]; green: DGreen[]
  /** street crossings with traffic lights (real `traffic_signals`) */ signals: V[]
  rooms: DRoom[]
  /** the way the walk goes, in the game's frame */
  route: V[]
  /** the mapped coastlines (the sea lies to the right of each) */
  coast?: V[][]
  /** a harbour's water in its own outlines (sea.ts): drawn in place of the strips pushed out from `coast` */
  sea?: {water: V[][]; islands: V[][]}
  /** the stations' mouths on the pavement (hood/quarter/level.ts): the stairs he comes up and goes down by; `ry` is the way out of them */
  /** the quarter of Athens' one map it is laid on (clubQuarter.ts) */ quarter?: string
  /** a quarter's paved squares, by their outlines (scripts/life/city/athens.ts) */
  squares?: {id: number; name: string | null; p: V[]}[]
  /** a quarter's named places (the station, the port): what is moored asks where the port is */
  places?: {id: string; at: V}[]
  mouths?: {id: string; name: string; lines: number[]; x: number; z: number; ry: number; /** no room for stairs on this pavement: the sign alone */ sign?: true}[]
  /** the real tree crowns near the walk, where the city surveys them (Tel Aviv-Yafo's canopy 2024) */
  trees?: DTree[]
  /** a garden's paths, metres (one point: a round place, `w` across) */ paths?: {w: number; p: V[]}[]
  /** the profile's landmarks standing inside the district */
  marks?: {id: string; glyph: string; height: number; at: V}[]
  /** the landmarks beyond it that the walk sees on its horizon (Lycabettus ahead on Alexandras, Shalom Tower over the
   *  seafront), where they really stand, with the years they stand in */
  skyline?: {id: string; glyph: string; height: number; at: V; from: number | null; to: number | null}[]
  /** the ground's real outline (its stadium), for its outside walls */
  groundShape?: V[] | null
  /** the bus: its way along real roads from home's quarter to the ground, and its real stops on it (owner, 17.12.2026: public transport, a short ride in the game) */
  bus?: {line: V[]; /** the stops of that line in their order, then the rest of the map's (busNet.ts) */ stops: NetStop[]; /** the roads a bus can take: a ride between any two stops runs along them */ net?: Net
    /** where each stop's shelter stands, set by the city (footprints.ts placeShelters): the real pole's side of the road, on its pavement */
    shelters?: (V & {ry: number})[]} | null
}

const CLASS: Record<string, StreetClass> = {primary: 'primary', primary_link: 'primary', trunk: 'primary', secondary: 'secondary', secondary_link: 'secondary', tertiary: 'tertiary', tertiary_link: 'tertiary', residential: 'residential', unclassified: 'residential', living_street: 'living', pedestrian: 'pedestrian'}
const ROAD: Record<StreetClass, number> = {primary: 16, secondary: 12, tertiary: 9.5, residential: 7, living: 5, pedestrian: 0}
const WALK: Record<StreetClass, number> = {primary: 3.5, secondary: 3, tertiary: 2.6, residential: 2.2, living: 2.4, pedestrian: 5}

/** the district's walkable window: this far either side of the home–ground line, and past each end */
export const DISTRICT_SIDE = 420
export const DISTRICT_PAST = 160
/** the land kept either side of an owner's route */
export const DISTRICT_ROUTE_SIDE = 240

/** inside a polygon (even-odd) */
export function inPoly(p: V[], q: V): boolean {
  let o = false
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[i]!, b = p[j]!; if ((a.z > q.z) !== (b.z > q.z) && q.x < (b.x - a.x) * (q.z - a.z) / (b.z - a.z) + a.x) o = !o }
  return o
}
const areaOf = (p: V[]) => { let a = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += (p[j]!.x + p[i]!.x) * (p[j]!.z - p[i]!.z); return a / 2 }
/** the seafront walk's width beside its road, metres (Tel Aviv's runs about 20, squeezed) */
const PROMENADE_WIDTH = 14
/** the surveyed trees drawn: those within this many metres of the walk, at most this many (the street's weight) */
const TREE_REACH = 90, TREE_CAP = 2200
const dist = (a: V, b: V) => Math.hypot(a.x - b.x, a.z - b.z)
const centroid = (p: V[]): V => { let x = 0, z = 0; for (const q of p) { x += q.x; z += q.z } return {x: x / p.length, z: z / p.length} }

/** the nearest point on a polyline, with its segment's direction */
export function nearestOn(p: V[], q: V): {at: V; d: number; dir: V} {
  let best = {at: p[0]!, d: Infinity, dir: {x: 1, z: 0}}
  for (let i = 0; i + 1 < p.length; i++) {
    const a = p[i]!, b = p[i + 1]!, dx = b.x - a.x, dz = b.z - a.z, L2 = dx * dx + dz * dz || 1
    const t = Math.max(0, Math.min(1, ((q.x - a.x) * dx + (q.z - a.z) * dz) / L2)), at = {x: a.x + dx * t, z: a.z + dz * t}, d = dist(at, q)
    if (d < best.d) { const L = Math.sqrt(L2); best = {at, d, dir: {x: dx / L, z: dz / L}} }
  }
  return best
}

/** Ramer–Douglas–Peucker on a closed or open polyline */
export function simplify(p: V[], eps: number): V[] {
  if (p.length < 4) return p
  const keep = new Uint8Array(p.length); keep[0] = keep[p.length - 1] = 1
  const st: [number, number][] = [[0, p.length - 1]]
  while (st.length) {
    const [i, j] = st.pop()!; let md = 0, mi = -1
    for (let k = i + 1; k < j; k++) { const d = nearestOn([p[i]!, p[j]!], p[k]!).d; if (d > md) { md = d; mi = k } }
    if (md > eps && mi > 0) { keep[mi] = 1; st.push([i, mi], [mi, j]) }
  }
  return p.filter((_, k) => keep[k])
}

/** clip a polyline to a box, keeping each run inside as its own piece */
function clipLine(p: V[], inside: (q: V) => boolean): V[][] {
  const out: V[][] = []; let cur: V[] = []
  for (let i = 0; i < p.length; i++) {
    const q = p[i]!
    if (inside(q)) cur.push(q)
    else {
      if (cur.length && i > 0) cur.push(q) // keep the step that leaves, so the street runs to the edge
      if (cur.length > 1) out.push(cur)
      cur = i + 1 < p.length && inside(p[i + 1]!) ? [q] : []
    }
  }
  if (cur.length > 1) out.push(cur)
  return out
}

/** the towns of the six-storey polykatoikia: the Athens clubs' districts and the city's quarters (quarters.ts) */
const isAthens = (city: string) => city === 'panathinaikos' || city === 'aek-athens' || city === 'olympiacos' || city.startsWith('athens-')
const levelsOf = (t: OsmTags, city: string): number => {
  const l = Number(t['building:levels']); if (l > 0 && l < 60) return Math.round(l)
  const h = Number(String(t.height ?? '').replace(/[^\d.]/g, '')); if (h > 0) return Math.max(1, Math.round(h / 3.1))
  // unmapped heights: the district's usual block (Athens' polykatoikia runs six storeys; Tel Aviv's south, three or four)
  return isAthens(city) ? 6 : 3
}
const kindOf = (t: OsmTags): DBuilding['kind'] => {
  const b = t.building ?? ''
  if (/school|church|public|civic|hospital|government|university|kindergarten|mosque|synagogue/.test(b) || t.amenity) return 'civic'
  if (/industrial|warehouse|garage|service|hangar/.test(b)) return 'industrial'
  if (/retail|commercial|shop|supermarket|office/.test(b) || t.shop) return 'shop'
  return 'flat'
}

/** `route`: the way the walk really goes (owner's choice), home first and the ground last; the district is the land either side of it. Absent, the straight line. */
export type DistrictInput = {/** streets drawn exactly as they stood */ precinct?: Precinct; osm: OsmExtract; home: V; ground: V; route?: V[]; /** Overture's ML footprints of buildings the map lacks (OSM metres) */ ml?: {p: [number, number][]; h: number | null; f: number | null}[]; /** the city drawn closer together (owner, 17.12.2026: "shrink each city sensibly … the right walk, the right surroundings"): distances times this, street widths and storeys kept */ squeeze?: number; /** false: no stand-in blocks where the map shows none (the quarters: a gap is a square, a yard or a dig, rule life-full-city) */ fill?: boolean; /** the quarter's own usual storeys at a point of the map's metres (quarters.ts), where neither the map nor its neighbours say */ usual?: (q: V) => readonly [number, number]; /** the city's own register (OSM metres): surveyed footprints with height and year built, and the tree canopy; when given it replaces the map's buildings */ gis?: {buildings: {id: number; floors: number | null; h: number | null; year: number | null; p: V[]}[]; trees: DTree[]}; /** the city profile's landmarks (OSM metres): inside the district they stand in it, beyond it the ones seen on the horizon make its skyline */ marks?: {id: string; glyph: string; height: number; at: V; horizon?: boolean; from?: number | null; to?: number | null}[]}

/** home and ground in the OSM extract's metres (x east, z south) from their latitude and longitude */
export function toLocal(osm: OsmExtract, lat: number, lon: number): V {
  const [lat0, lon0] = osm.origin, kx = 111320 * Math.cos(lat0 * Math.PI / 180), kz = 110540
  return {x: (lon - lon0) * kx, z: (lat0 - lat) * kz}
}

/** how close each city is drawn (1 = real scale): Tel Aviv's three kilometres of seafront walked in about half */
export const DISTRICT_SQUEEZE: Record<string, number> = {'hapoel-tel-aviv': 0.55, 'panathinaikos': 1}

/** the district's frame: OSM metres (x east, z south) → the game's metres, turned so home→ground runs toward −z, home at
 *  the origin, distances times `squeeze`. `ang` is the walk's bearing in the OSM frame (0 = −z): a heading in the OSM frame
 *  minus `ang` is the same heading in the game's. Shared by the district build and the placed street scans. */
export function districtFrame(home: V, ground: V, squeeze = 1): {ang: number; T: (q: [number, number]) => V} {
  const ang = Math.atan2(ground.x - home.x, -(ground.z - home.z))
  const c = Math.cos(ang), s = Math.sin(ang)
  return {ang, T: ([x, z]) => { const dx = (x - home.x) * squeeze, dz = (z - home.z) * squeeze; return {x: Math.round((dx * c + dz * s) * 10) / 10, z: Math.round((-dx * s + dz * c) * 10) / 10} }}
}

export function buildDistrict({osm, home, ground, route: way, marks: marksIn, squeeze = 1, ml, gis, fill = true, usual, precinct}: DistrictInput): District {
  // turn so home→ground runs toward −z, home at the origin
  const {T, ang} = districtFrame(home, ground, squeeze)
  const L = dist(home, ground) * squeeze
  // the walk's line in the game's frame: the owner's route, or straight from home to the ground
  const routeT = (way && way.length >= 2 ? way : [home, ground]).map(q => T([q.x, q.z]))
  const curved = routeT.length > 2, SIDE = curved ? DISTRICT_ROUTE_SIDE : DISTRICT_SIDE
  const bounds = curved
    ? {x0: Math.min(...routeT.map(q => q.x)) - SIDE, x1: Math.max(...routeT.map(q => q.x)) + SIDE, z0: Math.min(...routeT.map(q => q.z)) - SIDE, z1: Math.max(...routeT.map(q => q.z)) + SIDE}
    : {x0: -DISTRICT_SIDE, x1: DISTRICT_SIDE, z0: -L - DISTRICT_PAST, z1: DISTRICT_PAST}
  const inB = (q: V, pad = 0) => curved ? nearestOn(routeT, q).d <= SIDE + pad : q.x >= bounds.x0 - pad && q.x <= bounds.x1 + pad && q.z >= bounds.z0 - pad && q.z <= bounds.z1 + pad

  const streets: DStreet[] = []
  for (const w of osm.ways) {
    // a promenade mapped as a footway is still the city's promenade: walked like a pedestrian street
    const prom = /promenade|esplanade|טיילת|παραλιακ/i.test((w.t.name ?? '') + ' ' + (w.t['name:en'] ?? '')) && /footway|path|cycleway/.test(w.t.highway ?? '')
    const cls = prom ? 'pedestrian' : CLASS[w.t.highway ?? '']; if (!cls) continue
    if (w.t.area === 'yes') continue
    const p = w.p.map(T)
    const nm = `${w.t.name ?? ''} ${w.t['name:en'] ?? ''}`
    const kind: StreetKind = prom || /promenade|esplanade|טיילת|herbert samuel|הרברט סמואל/i.test(nm) ? 'promenade' : /^(sderot|שדרות)|boulevard|blvd|λεωφόρος/i.test(nm.trim()) || /sderot|שדרות/i.test(nm) ? 'boulevard' : 'street'
    for (const run of clipLine(p, q => inB(q))) streets.push({id: w.id, name: w.t['name:en'] ?? w.t.name ?? null, cls, kind, road: Number(w.t.width) > 3 && cls !== 'pedestrian' ? Math.min(28, Number(w.t.width)) : ROAD[cls], walk: WALK[cls], oneway: w.t.oneway === 'yes', p: simplify(run, 0.6)})
  }

  const buildings: DBuilding[] = []
  /* the precinct: a footprint keeps the map's own scale, so neighbours still touch and a long front stays long; where the
     street, kept at its real width, reaches into it, its wall is moved back to the pavement (the block loses depth, not length) */
  const zone = precinct ? {c: T([precinct.at.x, precinct.at.z]), r: precinct.reach * squeeze} : null, inZone = (q: V) => !!zone && dist(q, zone.c) < zone.r
  const lanes = zone ? [...streets.filter(st => st.p.some(q => dist(q, zone.c) < zone.r + 60) && st.id !== 1019035652).map(st => ({p: st.p, r: st.road / 2 + st.walk + 0.25})), {p: precinct!.ring, r: precinct!.ringWalk + 0.4}] : []
  const setBack = (p0: V[]): V[] => {
    const mid = centroid(p0), out: V[] = []
    for (let i = 0; i + 1 < p0.length; i++) { const a = p0[i]!, b = p0[i + 1]!, n = Math.max(1, Math.ceil(dist(a, b) / 3)); for (let k = 0; k < n; k++) out.push({x: a.x + (b.x - a.x) * k / n, z: a.z + (b.z - a.z) * k / n}) }
    const pushed = out.map(q0 => {
      let q = q0
      for (let k = 0; k < 6; k++) {
        let deep = 0.02, to = q
        for (const l of lanes) for (let i = 0; i + 1 < l.p.length; i++) {
          const a = l.p[i]!, b = l.p[i + 1]!, n = nearestOn([a, b], q); if (n.d > l.r + 4) continue
          const L = dist(a, b) || 1, nx = (b.z - a.z) / L, nz = -(b.x - a.x) / L, sd = Math.sign((mid.x - a.x) * nx + (mid.z - a.z) * nz) || 1
          const u = ((q.x - a.x) * (b.x - a.x) + (q.z - a.z) * (b.z - a.z)) / (L * L), off = ((q.x - a.x) * nx + (q.z - a.z) * nz) * sd
          if (u >= 0 && u <= 1) { if (l.r - off > deep && off > -l.r) { deep = l.r - off; to = {x: q.x + nx * sd * deep, z: q.z + nz * sd * deep} } }
          else if (l.r - n.d > deep && n.d > 0.01) { deep = l.r - n.d; to = {x: q.x + (q.x - n.at.x) / n.d * deep, z: q.z + (q.z - n.at.z) / n.d * deep} }
        }
        if (to === q) break; q = to
      }
      return {x: Math.round(q.x * 10) / 10, z: Math.round(q.z * 10) / 10}
    })
    return simplify([...pushed, {...pushed[0]!}], 0.35)
  }
  /** what is left of a footprint once the streets have their width: nothing under three metres deep */
  const sits = (p: V[]) => { if (p.length < 4 || Math.abs(areaOf(p)) < 10) return false; let len = 0; for (let i = 1; i < p.length; i++) len += dist(p[i - 1]!, p[i]!); return Math.abs(areaOf(p)) * 4 / len > 2.4 && !lanes.some(l => nearestOn(l.p, centroid(p)).d < l.r - 0.5) && !(precinct && inPoly(precinct.ring, centroid(p))) }
  const exact: DBuilding[] = []
  const shrink = (p: V[]) => { if (squeeze >= 1) return p; const ctr = centroid(p), k = Math.min(1, Math.sqrt(squeeze) * 1.12) / squeeze; return p.map(q => ({x: ctr.x + (q.x - ctr.x) * k * squeeze, z: ctr.z + (q.z - ctr.z) * k * squeeze})) }
  // the city's own register first: every footprint with its surveyed height and the year it went up
  if (gis) {
    const osmKind = osm.ways.filter(w => w.t.building && w.p.length > 3 && kindOf(w.t) !== 'flat').map(w => ({p: w.p.map(T), k: kindOf(w.t)}))
    for (const g of gis.buildings) {
      let p = simplify(g.p.map(q => T([q.x, q.z])), 0.5); if (p.length < 4) continue
      const ctr = centroid(p); if (!inB(ctr)) continue
      if (inZone(ctr)) {
        if (precinct!.leave.includes(g.id)) continue
        const q = setBack(p), f = Math.max(1, g.floors || Math.min(2, Math.round((g.h ?? 4) / 6))); if (!sits(q)) continue
        const y = precinct!.raised[String(g.id)] ?? (g.year && g.year > 1800 ? g.year : undefined)
        const court = precinct!.courts?.[String(g.id)]
        exact.push({id: g.id, p: court ? openCourt(q, court) : q, levels: f, h: Math.round((f > 5 && g.h ? g.h : f * 3.2 + (f === 1 ? 1.4 : 0.9)) * 10) / 10, kind: precinct!.works.includes(g.id) || f === 1 && Math.abs(areaOf(q)) > 60 ? 'industrial' : 'flat', src: 'gis', hm: 'floors', real: true, ...(y ? {y} : {})}); continue
      }
      p = shrink(p)
      // a surveyed height far past its floors (a spire, a mast, a survey slip) is drawn to its floors
      const h0 = g.h && g.h > 2 ? g.h : (g.floors ?? 3) * 3.1, h = g.floors && g.floors > 0 ? Math.min(h0, Math.max(12, g.floors * 4.4)) : h0, levels = g.floors && g.floors > 0 ? g.floors : Math.max(1, Math.round(h / 3.1))
      const k = osmKind.find(o => Math.abs(o.p[0]!.x - ctr.x) < 120 && Math.abs(o.p[0]!.z - ctr.z) < 120 && inPoly(o.p, centroid(g.p.map(q => T([q.x, q.z])))))?.k ?? 'flat'
      buildings.push({id: g.id, p, levels, h: Math.round(h * 10) / 10, kind: k, src: 'gis', hm: g.h ? 'survey' : 'floors', ...(g.year && g.year > 1800 ? {y: g.year} : {})})
    }
  }
  for (const w of gis ? [] : osm.ways) {
    if (!w.t.building || w.p.length < 4) continue
    let p = simplify(w.p.map(T), 0.5); if (p.length < 4) continue
    if (!inB(centroid(p))) continue
    // squeezed, a building keeps more of its size than the distances between: the blocks stay full
    if (squeeze < 1) { const ctr = centroid(p), k = Math.min(1, Math.sqrt(squeeze) * 1.12) / squeeze; p = p.map(q => ({x: ctr.x + (q.x - ctr.x) * k * squeeze, z: ctr.z + (q.z - ctr.z) * k * squeeze})) }
    const levels = levelsOf(w.t, osm.club), hm: DBuilding['hm'] = Number(w.t.height) > 0 ? 'source' : Number(w.t['building:levels']) > 0 ? 'floors' : 'fallback'
    buildings.push({id: w.id, p, levels, h: Math.round(levels * 3.1 * 10) / 10, kind: kindOf(w.t), src: 'osm', hm})
  }

  // the buildings the map lacks, from Overture's ML footprints: only where no mapped building already stands
  for (const [i, b] of (gis ? [] : ml ?? []).entries()) {
    let p = simplify(b.p.map(T), 0.5); if (p.length < 4) continue
    const ctr = centroid(p); if (!inB(ctr)) continue
    if (buildings.some(o => Math.abs(o.p[0]!.x - ctr.x) < 90 && Math.abs(o.p[0]!.z - ctr.z) < 90 && (inPoly(o.p, ctr) || p.some(q => inPoly(o.p, q))))) continue
    if (squeeze < 1) { const k = Math.min(1, Math.sqrt(squeeze) * 1.12) / squeeze; p = p.map(q => ({x: ctr.x + (q.x - ctr.x) * k * squeeze, z: ctr.z + (q.z - ctr.z) * k * squeeze})) }
    const levels = b.h && b.h > 0 ? Math.max(1, Math.round(b.h / 3.1)) : b.f && b.f > 0 ? Math.round(b.f) : levelsOf({}, osm.club)
    buildings.push({id: -100000 - i, p, levels, h: Math.round(levels * 3.1 * 10) / 10, kind: 'flat', src: 'ml', hm: b.h ? 'source' : b.f ? 'floors' : 'fallback'})
  }

  // squeezed, a block keeps its street's real width: a building that now reaches into the street is drawn smaller about
  // its middle until it stands back behind the pavement, or left out
  if (squeeze < 1) {
    const reach = (q: V) => { let worst = Infinity; for (const st of streets) { const r = st.road / 2 + st.walk + 0.3; if (Math.abs(st.p[0]!.x - q.x) > 400 && Math.abs(st.p[st.p.length - 1]!.x - q.x) > 400) continue; const n = nearestOn(st.p, q); worst = Math.min(worst, n.d - r) } return worst }
    for (let i = buildings.length - 1; i >= 0; i--) {
      const b = buildings[i]!, ctr = centroid(b.p)
      let p = b.p, ok = false
      for (let k = 0; k < 5 && !ok; k++) { ok = p.every(q => reach(q) >= 0); if (!ok) p = p.map(q => ({x: ctr.x + (q.x - ctr.x) * 0.8, z: ctr.z + (q.z - ctr.z) * 0.8})) }
      const w = Math.max(...p.map(q => q.x)) - Math.min(...p.map(q => q.x)), dd = Math.max(...p.map(q => q.z)) - Math.min(...p.map(q => q.z))
      if (!ok || Math.min(w, dd) < 3.5) buildings.splice(i, 1); else b.p = p.map(q => ({x: Math.round(q.x * 10) / 10, z: Math.round(q.z * 10) / 10}))
    }
  }

  for (const t of precinct?.traced ?? []) { const p0 = t.p.map(q => T([q.x, q.z])), q = setBack([...p0, {...p0[0]!}]); if (sits(q)) exact.push({id: t.id, p: q, levels: t.floors, h: t.h, kind: 'industrial', src: 'gis', hm: 'survey', real: true, ...(t.to ? {to: t.to} : {}), ...(t.roof ? {roof: t.roof} : {})}) }
  buildings.push(...exact)

  const green: DGreen[] = []
  for (const w of osm.ways) {
    const k = w.t.natural === 'beach' ? 'beach' : w.t.leisure === 'pitch' || w.t.leisure === 'stadium' ? 'pitch' : w.t.leisure === 'playground' ? 'playground' : w.t.leisure === 'park' || w.t.leisure === 'garden' || w.t.landuse === 'grass' || w.t.landuse === 'recreation_ground' ? 'park' : w.t.natural === 'wood' || w.t.natural === 'scrub' ? 'trees' : null
    if (!k || w.p.length < 4) continue
    const p = simplify(w.p.map(T), 0.6); if (!inB(centroid(p)) && !(usual && p.some(q => inB(q, -20)))) continue // (a quarter keeps a great park it only touches)
    green.push({id: w.id, kind: k, name: w.t['name:en'] ?? w.t.name ?? null, p})
  }
  // the street walls: where the map has no building along a pavement (unmapped, or lost to the squeeze), a block of the
  // district's usual height stands in, so a street reads as a street from end to end (basis: design, kind 'fill')
  if (fill) {
    const occupied = (q: V) => buildings.some(b => Math.abs(b.p[0]!.x - q.x) < 80 && Math.abs(b.p[0]!.z - q.z) < 80 && inPoly(b.p, q))
    const clear = (q: V) => { for (const st of streets) { if (st.p.every(a => Math.abs(a.x - q.x) > 300 || Math.abs(a.z - q.z) > 300)) continue; if (nearestOn(st.p, q).d < st.road / 2 + st.walk + 0.4) return false } return true }
    let fid = -1
    const lv = levelsOf({}, osm.club)
    for (const st of streets) {
      if (st.kind === 'promenade' || st.cls === 'pedestrian' && st.kind !== 'street') continue
      const back = st.road / 2 + st.walk + 0.6
      for (let i = 0; i + 1 < st.p.length; i++) {
        const a = st.p[i]!, b = st.p[i + 1]!, L = dist(a, b); if (L < 12) continue
        const dx = (b.x - a.x) / L, dz = (b.z - a.z) / L, nx = dz, nz = -dx
        for (const sd of [1, -1]) for (let t = 6; t + 6 < L; t += 11) {
          const fx = a.x + dx * t + nx * sd * back, fz = a.z + dz * t + nz * sd * back, deep = 11, wide = 10.5
          const corners: V[] = [{x: fx - dx * wide / 2, z: fz - dz * wide / 2}, {x: fx + dx * wide / 2, z: fz + dz * wide / 2}, {x: fx + dx * wide / 2 + nx * sd * deep, z: fz + dz * wide / 2 + nz * sd * deep}, {x: fx - dx * wide / 2 + nx * sd * deep, z: fz - dz * wide / 2 + nz * sd * deep}]
          const mid = {x: fx + nx * sd * deep / 2, z: fz + nz * sd * deep / 2}
          if (inZone(mid) || !inB(mid) || occupied(mid) || corners.some(occupied) || !corners.every(clear) || green.some(g => inPoly(g.p, mid))) continue
          const extra = Math.floor(((fx * 13.7 + fz * 7.3) % 3 + 3) % 3) - 1
          buildings.push({id: fid--, p: corners.map(q => ({x: Math.round(q.x * 10) / 10, z: Math.round(q.z * 10) / 10})), levels: Math.max(2, lv + extra), h: Math.round(Math.max(2, lv + extra) * 3.1 * 10) / 10, kind: 'fill', src: 'fill', hm: 'fallback'})
        }
      }
    }
  }



  // a building whose height the map does not give stands to its quarter's own measure (still marked 'fallback'): Tel
  // Aviv's seafront hotels and towers along the promenade, three or four storeys in the White City's blocks, two or three
  // in Jaffa; Athens' polykatoikia six storeys, a floor or two more on the avenues. Deterministic per building.
  {
    const proms = streets.filter(st => st.kind === 'promenade'), avenues = streets.filter(st => st.cls === 'primary' || st.cls === 'secondary')
    const hash = (q: V) => { const v = Math.sin(q.x * 12.9898 + q.z * 78.233) * 43758.5453; return v - Math.floor(v) }
    const near = (list: DStreet[], q: V, r: number) => list.some(st => st.p.some(a => Math.abs(a.x - q.x) < r + 60 && Math.abs(a.z - q.z) < r + 60) && nearestOn(st.p, q).d < r)
    // a quarter's houses are read from their mapped neighbours first (three or more within 60 m: their middle height)
    const known = usual ? buildings.filter(b => b.hm !== 'fallback' && b.src !== 'fill' && b.kind === 'flat').map(b => ({c: centroid(b.p), lv: b.levels})) : []
    for (const b of buildings) {
      if (b.hm !== 'fallback' && b.src !== 'fill') continue
      const c = centroid(b.p), u = hash(c)
      let lv = b.levels
      if (usual) {
        const by = known.filter(k => dist(k.c, c) < 60).map(k => k.lv).sort((a, b) => a - b), [lo, hi] = usual({x: home.x + (c.x * Math.cos(ang) - c.z * Math.sin(ang)) / squeeze, z: home.z + (c.x * Math.sin(ang) + c.z * Math.cos(ang)) / squeeze}), area = Math.abs(areaOf(b.p))
        lv = area < 28 ? 1 : b.kind === 'industrial' ? 1 + Math.floor(u * 2) : by.length >= 3 ? Math.max(1, by[by.length >> 1]! + Math.floor(u * 3) - 1) : area < 70 ? Math.min(lo, 2 + Math.floor(u * 2)) : lo + Math.floor(u * (hi - lo + 1))
        b.levels = lv; b.h = Math.round(lv * 3.1 * 10) / 10; continue
      }
      if (osm.club === 'hapoel-tel-aviv') {
        const jaffa = c.z < L * -0.82
        lv = near(proms, c, 70 * Math.max(squeeze, 0.6)) ? 6 + Math.floor(u * 9) : jaffa ? 2 + Math.floor(u * 2) : near(avenues, c, 18) ? 4 + Math.floor(u * 3) : 3 + Math.floor(u * 2)
      } else if (isAthens(osm.club)) {
        lv = near(avenues, c, 20) ? 7 + Math.floor(u * 2) : 5 + Math.floor(u * 3)
      }
      b.levels = lv; b.h = Math.round(lv * 3.1 * 10) / 10
    }
  }

  // the shore: each mapped coastline (land on its left, the sea on its right), drawn as the sea
  // the mapped pieces are joined end to start into one shore; the longest run is the sea's edge (breakwaters and islets
  // drawn on their own would throw the sea across the land)
  const pieces = osm.ways.filter(w => w.t.natural === 'coastline').map(w => w.p.map(T))
  const chains: V[][] = []
  while (pieces.length) {
    let c = pieces.shift()!, grew = true
    while (grew) {
      grew = false
      for (let i = 0; i < pieces.length; i++) {
        const q = pieces[i]!
        if (dist(c[c.length - 1]!, q[0]!) < 0.6) { c = [...c, ...q.slice(1)]; pieces.splice(i, 1); grew = true; break }
        if (dist(q[q.length - 1]!, c[0]!) < 0.6) { c = [...q, ...c.slice(1)]; pieces.splice(i, 1); grew = true; break }
      }
    }
    chains.push(c)
  }
  const lenOf = (p: V[]) => p.reduce((a, q, i) => i ? a + dist(q, p[i - 1]!) : 0, 0)
  const shore = chains.sort((a, b) => lenOf(b) - lenOf(a))[0]
  // (a quarter keeps every shore it touches: Piraeus has the port on one side and the bay on the other)
  const coast: V[][] = usual ? chains.filter(c => lenOf(c) > 120 && c.some(q => inB(q, 60))).flatMap(c => clipLine(c, q => inB(q, 500))).map(c => simplify(c, 1)) : shore && lenOf(shore) > 300 && shore.some(q => inB(q, 400)) ? [simplify(shore, 1)] : []

  // Tel Aviv's promenade is the wide stone walk on the sea side of Herbert Samuel; where the map gives only the road, the
  // walk is laid beside it, seaward, and nothing stands on it (THE WORKER's promenade plates: palms, globes, the sea wall)
  if (coast.length && !usual) {
    const shoreP = coast[0]!, toShore = (q: V) => { let m = Infinity; for (const c of shoreP) { const d = dist(c, q); if (d < m) m = d } return m }
    const feet = streets.filter(st => st.kind === 'promenade' && st.road === 0)
    const bands: V[][] = []
    for (const st of streets.filter(st => st.kind === 'promenade' && st.road > 0)) {
      let band: V[] = []
      const flush = () => { if (band.length > 1 && !feet.some(f => f.p.some(q => dist(q, band[Math.floor(band.length / 2)]!) < PROMENADE_WIDTH))) bands.push(band); band = [] }
      for (let i = 0; i < st.p.length; i++) {
        const a = st.p[Math.max(0, i - 1)]!, b = st.p[Math.min(st.p.length - 1, i + 1)]!, L = dist(a, b) || 1, nx = -(b.z - a.z) / L, nz = (b.x - a.x) / L, q = st.p[i]!
        const off = st.road / 2 + st.walk + PROMENADE_WIDTH / 2, l = {x: q.x + nx * off, z: q.z + nz * off}, r = {x: q.x - nx * off, z: q.z - nz * off}
        const sea = toShore(l) < toShore(r) ? l : r
        if (toShore(sea) > 180) { flush(); continue }
        band.push({x: Math.round(sea.x * 10) / 10, z: Math.round(sea.z * 10) / 10})
      }
      flush()
    }
    bands.forEach((p, i) => streets.push({id: -(i + 1), name: null, cls: 'pedestrian', kind: 'promenade', road: 0, walk: PROMENADE_WIDTH / 2, oneway: false, p}))
    const onBand = (q: V) => bands.some(p => nearestOn(p, q).d < PROMENADE_WIDTH / 2 + 3)
    for (let i = buildings.length - 1; i >= 0; i--) if (onBand(centroid(buildings[i]!.p)) || buildings[i]!.p.some(onBand)) buildings.splice(i, 1)
  }

  const signals = osm.nodes.filter(n => n.t.highway === 'traffic_signals').map(n => T(n.p)).filter(q => inB(q))

  /* the rooms, each at the real place of its kind nearest where the story wants it */
  const H: V = {x: 0, z: 0}, G: V = T([ground.x, ground.z])
  const mainStreets = streets.filter(st => st.cls !== 'pedestrian')
  const doorOf = (at: V, prefer?: (st: DStreet) => boolean): Pick<DRoom, 'door' | 'face' | 'street'> => {
    let best: {st: DStreet; n: ReturnType<typeof nearestOn>} | null = null
    for (const st of mainStreets) { if (prefer && !prefer(st)) continue; const n = nearestOn(st.p, at); if (!best || n.d < best.n.d) best = {st, n} }
    if (!best) return {door: at, face: {x: 0, z: 1}, street: null}
    const {st, n} = best, off = st.road / 2 + st.walk - 0.4
    // the side of the street the place stands on
    const nx = -n.dir.z, nz = n.dir.x, sd = (at.x - n.at.x) * nx + (at.z - n.at.z) * nz >= 0 ? 1 : -1
    return {door: {x: Math.round((n.at.x + nx * off * sd) * 10) / 10, z: Math.round((n.at.z + nz * off * sd) * 10) / 10}, face: {x: -nx * sd, z: -nz * sd}, street: st.name}
  }
  const pts: {id: number; t: OsmTags; at: V}[] = [
    ...osm.nodes.map(n => ({id: n.id, t: n.t, at: T(n.p)})),
    ...osm.ways.filter(w => w.t.amenity || w.t.leisure || w.t.shop).map(w => ({id: w.id, t: w.t, at: centroid(w.p.map(T))})),
  ].filter(q => inB(q.at, -8))
  const taken = new Set<number>()
  const pick = (test: (t: OsmTags) => boolean, near: V, max = Infinity): {id: number; t: OsmTags; at: V} | null => {
    let best: {id: number; t: OsmTags; at: V} | null = null, bd = max
    for (const q of pts) { if (taken.has(q.id) || !test(q.t)) continue; const d = dist(q.at, near); if (d < bd) { bd = d; best = q } }
    if (best) taken.add(best.id)
    return best
  }
  // a point a share of the way along the walk, `side` metres off it (+ to the left of the way, the inland side on a sea walk)
  const routeLen = routeT.reduce((a, q, i) => i ? a + dist(q, routeT[i - 1]!) : 0, 0)
  const along = (f: number, side = 0): V => {
    let u = f * routeLen
    for (let i = 1; i < routeT.length; i++) {
      const a = routeT[i - 1]!, b = routeT[i]!, l = dist(a, b)
      if (u <= l || i === routeT.length - 1) { const k = Math.min(1, u / (l || 1)), dx = (b.x - a.x) / (l || 1), dz = (b.z - a.z) / (l || 1); return {x: a.x + (b.x - a.x) * k + dz * side, z: a.z + (b.z - a.z) * k - dx * side} }
      u -= l
    }
    return G
  }
  const rooms: DRoom[] = []
  // a stand-in (no such place mapped) takes the nearest real building to the spot: never in a park, a pitch or the ground
  const usedB = new Set<number>()
  const standIn = (near: V): V => {
    let best: DBuilding | null = null, bd = Infinity
    for (const b of buildings) {
      if (usedB.has(b.id) || b.kind === 'civic') continue
      const c = centroid(b.p); if (green.some(g => inPoly(g.p, c))) continue
      // a stand-in never shares its corner with another room: each room's plan needs its own lot
      if (rooms.some(r => dist(r.at, c) < 34)) continue
      const d = dist(c, near); if (d < bd) { bd = d; best = b }
    }
    if (!best) return near
    usedB.add(best.id); return centroid(best.p)
  }
  const put = (id: RoomId, q: {id: number; t: OsmTags; at: V} | null, fallback: V, prefer?: (st: DStreet) => boolean) => {
    const at = q ? q.at : standIn(fallback)
    rooms.push({id, basis: q ? 'osm' : 'design', osm: q?.id ?? null, name: q ? (q.t['name:en'] ?? q.t.name ?? null) : null, at, ...doorOf(at, prefer), dist: Math.round(dist(at, H))})
  }
  const isGround = (t: OsmTags) => t.leisure === 'stadium' || (t.leisure === 'pitch' && /stadium|bloomfield|nikolaidis|leoforos|νικολαΐδης/i.test(t.name ?? '' + (t['name:en'] ?? '')))
  rooms.push({id: 'home', basis: 'profile', osm: null, name: null, at: H, ...doorOf(H, st => st.cls === 'residential' || st.cls === 'living' || st.cls === 'tertiary'), dist: 0})
  const gq = pick(isGround, G, 220); put('ground', gq, G)
  const gAt = rooms[rooms.length - 1]!.at
  // the ground's own outline (its mapped stadium or pitch), and its gate on the side that faces home: the terrace and
  // the pitch of the stand's plan lie behind the gate, toward −z, inside the real ground
  const gPoly = osm.ways.filter(w => (w.t.leisure === 'stadium' || w.t.leisure === 'pitch' || /stadium/.test(w.t.building ?? '')) && w.p.length > 4).map(w => w.p.map(T)).filter(p => inPoly(p, gAt)).sort((a, b) => Math.abs(areaOf(b)) - Math.abs(areaOf(a)))[0] ?? null
  if (gPoly) {
    const near = gPoly.reduce((b, q) => q.z > b.z ? q : b, gPoly[0]!), front = {x: gAt.x, z: near.z + 2}
    Object.assign(rooms[rooms.length - 1]!, {...doorOf(front), face: {x: 0, z: -1}})
  }
  put('kiosk', pick(t => t.shop === 'kiosk' || t.shop === 'convenience' || t.shop === 'newsagent', H, 450), along(0.12, 12))
  put('cafe', pick(t => t.amenity === 'cafe', along(0.35), 400), along(0.35, -14))
  put('school', pick(t => t.amenity === 'school' && !/λύκειο|high/i.test(t.name ?? ''), H, 900) ?? pick(t => t.amenity === 'school', H, 900), along(0.25, 60))
  put('pitch', pick(t => (t.leisure === 'pitch' || t.leisure === 'playground') && !isGround(t), along(0.2), 600), along(0.2, -70))
  put('park', pick(t => t.leisure === 'park' && !!t.name, along(0.5), 700) ?? pick(t => t.leisure === 'park', along(0.5), 700), along(0.5, 80))
  put('bus', pick(t => t.highway === 'bus_stop', along(0.45), 300), along(0.45, 10))
  put('station', pick(t => t.amenity === 'bus_station' || t.railway === 'station' || t.railway === 'subway_entrance' || t.railway === 'tram_stop', along(0.6), 900) ?? pick(t => t.highway === 'bus_stop', along(0.7), 400), along(0.7, 20))
  put('workshop', pick(t => /car_repair|tyres|motorcycle|bicycle|hardware|doityourself/.test(t.shop ?? ''), along(0.4), 700), along(0.4, 40))
  put('business', pick(t => /supermarket|bakery|butcher|greengrocer|convenience/.test(t.shop ?? ''), along(0.55), 500), along(0.55, -30))
  put('corner', null, along(0.3))
  put('ticket', null, {x: gAt.x + 14, z: gAt.z + 40}, st => st.cls !== 'residential')
  put('club-store', pick(t => /clothes|sports|gift/.test(t.shop ?? ''), {x: gAt.x, z: gAt.z + 120}, 300), {x: gAt.x + 30, z: gAt.z + 110}, st => st.cls !== 'residential')
  put('fanlife-store', pick(t => /clothes|sports|gift/.test(t.shop ?? ''), {x: gAt.x, z: gAt.z + 160}, 320), {x: gAt.x - 30, z: gAt.z + 150}, st => st.cls !== 'residential')
  const groundPoly = green.find(g => g.kind === 'pitch' && inPoly(g.p, gAt))?.p
  const pickOff = (test: (t: OsmTags) => boolean, near: V, max: number) => { const q = pick(t => test(t), near, max); if (q && groundPoly && inPoly(groundPoly, q.at)) { return pick(test, near, max) } return q }
  put('training', pickOff(t => t.leisure === 'pitch' && !isGround(t), {x: gAt.x, z: gAt.z - 60}, 450), {x: gAt.x + 80, z: gAt.z - 60})
  put('office', pick(t => t.amenity === 'ticket' || /office/.test(t.building ?? ''), gAt, 300), {x: gAt.x - 50, z: gAt.z + 60})
  put('media', null, {x: gAt.x + 50, z: gAt.z + 70})
  // the club's hall (its house and its plates): no mapped place, a real building a street back from the ground. Tel Aviv's
  // stands where the real one stood, by the Yarkon at the north end of town: past home, as far north as the district goes
  // (its plot is bigger than any block there at the city's drawn size, so it takes the ground of one short side street)
  if (osm.club === 'hapoel-tel-aviv') { const at = {x: 1, z: 227}, side = streets.findIndex(st => st.id === HALL_STREET); if (side >= 0) { mainStreets.splice(mainStreets.indexOf(streets[side]!), 1); streets.splice(side, 1) }
    rooms.push({id: 'hall', basis: 'design', osm: null, name: null, at, ...doorOf(at), dist: Math.round(dist(at, H))}) }
  else put('hall', null, {x: gAt.x - 90, z: gAt.z + 140})
  // the homes of his grown-up years: a flat of his own a few streets from his parents', and the three he can move to
  // (cheap, average, the good one); none is a mapped place, so each takes a real block of flats on a real street
  put('adult-home', null, along(0.15, -60))
  put('flat-cheap', null, along(0.45, 90))
  put('flat-average', null, along(0.25, -110))
  const tall = buildings.filter(b => b.kind === 'flat' && !usedB.has(b.id)).sort((a, b) => b.levels - a.levels)[0]
  put('flat-luxury', null, tall ? centroid(tall.p) : along(0.6, 120))
  // the tattoo artist (hood/ink.ts): a small front on a side street, halfway to the ground
  put('tattoo', null, along(0.5, 45), st => st.cls === 'residential')
  // the corner where the mate waits: the real crossing nearest a third of the way (a traffic light if there is one)
  const corner = rooms.find(r => r.id === 'corner')!
  const sig = signals.reduce<V | null>((b, q) => !b || dist(q, along(0.3)) < dist(b, along(0.3)) ? q : b, null)
  if (sig && dist(sig, along(0.3)) < 220) Object.assign(corner, {at: sig, ...doorOf(sig), basis: 'osm' as const, dist: Math.round(dist(sig, H))})

  // the landmarks that stand in the walk itself (Jaffa's clock tower on the way to the ground): built where they stand
  const marks = (marksIn ?? []).map(m => ({id: m.id, glyph: m.glyph, height: m.height, at: T([m.at.x, m.at.z])})).filter(m => inB(m.at, 60))
  const skyline = (marksIn ?? []).filter(m => m.horizon).map(m => ({id: m.id, glyph: m.glyph, height: m.height, at: T([m.at.x, m.at.z]), from: m.from ?? null, to: m.to ?? null})).filter(m => !inB(m.at, 60))
  /* the bus line: the shortest way by road from the stop nearest home to the stop nearest the ground (Dijkstra over the
     real streets, junctions where two streets meet), and the real stops along it */
  const bus = (() => {
    const key = (q: V) => `${Math.round(q.x * 2)},${Math.round(q.z * 2)}`
    const pts = new Map<string, V>(), adj = new Map<string, {to: string; w: number}[]>()
    const link = (a: V, b: V) => { const ka = key(a), kb = key(b); if (ka === kb) return; pts.set(ka, a); pts.set(kb, b); const w = dist(a, b); (adj.get(ka) ?? adj.set(ka, []).get(ka)!).push({to: kb, w}); (adj.get(kb) ?? adj.set(kb, []).get(kb)!).push({to: ka, w}) }
    const roads = streets.filter(st => st.road >= 7)
    for (const st of roads) for (let i = 0; i + 1 < st.p.length; i++) link(st.p[i]!, st.p[i + 1]!)
    // junctions: an end or a bend of one street lying on another street joins the two there
    const all = [...pts.values()]
    for (const st of roads) for (let i = 0; i + 1 < st.p.length; i++) { const a = st.p[i]!, b = st.p[i + 1]!; for (const q of all) { if (Math.abs(q.x - a.x) > dist(a, b) + 3 && Math.abs(q.x - b.x) > dist(a, b) + 3) continue; const n = nearestOn([a, b], q); if (n.d < 2.5 && dist(n.at, a) > 1 && dist(n.at, b) > 1) { link(a, q); link(q, b) } } }
    const nearestNode = (q: V) => { let best: string | null = null, bd = Infinity; for (const [k, v] of pts) { const dd = dist(v, q); if (dd < bd) { bd = dd; best = k } } return best }
    const from = nearestNode(along(0.02)), to = nearestNode({x: G.x, z: G.z + 60}); if (!from || !to) return null
    const D = new Map<string, number>([[from, 0]]), prev = new Map<string, string>(), done = new Set<string>()
    while (true) {
      let u: string | null = null, ud = Infinity
      for (const [k, v] of D) if (!done.has(k) && v < ud) { ud = v; u = k }
      if (!u || u === to) break
      done.add(u)
      for (const e of adj.get(u) ?? []) { const nd = ud + e.w; if (nd < (D.get(e.to) ?? Infinity)) { D.set(e.to, nd); prev.set(e.to, u) } }
    }
    if (!D.has(to)) return null
    const line: V[] = []; for (let k: string | undefined = to; k; k = prev.get(k)) line.unshift(pts.get(k)!)
    const cum = line.map((_, i) => i ? 0 : 0); for (let i = 1; i < line.length; i++) cum[i] = cum[i - 1]! + dist(line[i - 1]!, line[i]!)
    const total = cum[cum.length - 1] ?? 0; if (total < 150) return null
    // the real stops on the way: named bus stops within 25 m of the line, at least 180 m apart, the first and last kept
    const onLine = (q: V) => { let bd = Infinity, bu = 0; for (let i = 0; i + 1 < line.length; i++) { const n = nearestOn([line[i]!, line[i + 1]!], q); if (n.d < bd) { bd = n.d; bu = cum[i]! + dist(line[i]!, n.at) } } return {d: bd, u: bu} }
    const cands = osm.nodes.filter(n => n.t.highway === 'bus_stop').map(n => ({n, at: T(n.p)})).map(c => ({...c, ...onLine(c.at)})).filter(c => c.d < 25).sort((a, b) => a.u - b.u)
    const stops: {name: string | null; osm: number | null; at: V; d: number}[] = []
    for (const c of cands) if (!stops.length || c.u - stops[stops.length - 1]!.d > 180) stops.push({name: c.n.t['name:en'] ?? c.n.t.name ?? null, osm: c.n.id, at: c.at, d: Math.round(c.u)})
    const at = (u: number): V => { let i = 1; while (i < line.length - 1 && cum[i]! < u) i++; const a = line[i - 1]!, b = line[i]!, k = (u - cum[i - 1]!) / ((cum[i]! - cum[i - 1]!) || 1); return {x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k} }
    if (!stops.length || stops[0]!.d > 120) stops.unshift({name: null, osm: null, at: at(15), d: 15})
    if (total - stops[stops.length - 1]!.d > 120) stops.push({name: null, osm: null, at: at(total - 15), d: Math.round(total - 15)})
    const own = (id: number | null) => { const nm = osm.nodes.find(n => n.id === id)?.t.name; return nm ? {own: nm} : {} }
    const {net, stops: whole} = coverMap({roads, walk: streets, line: stops.map(s => ({...s, ...own(s.osm), on: at(s.d)})),
      mapped: osm.nodes.filter(n => n.t.highway === 'bus_stop' && !NO_ROOM.has(n.id)).map(n => ({name: n.t['name:en'] ?? n.t.name ?? null, own: n.t.name ?? null, osm: n.id, at: T(n.p)})),
      inside: p => p.x > bounds.x0 + 4 && p.x < bounds.x1 - 4 && p.z > bounds.z0 + 4 && p.z < bounds.z1 - 4})
    return {line: simplify(line, 0.8), stops: whole, net}
  })()

  // the real tree crowns along the walk (the city's canopy survey), each kept off the carriageway and out of the blocks
  let trees: DTree[] | undefined
  // a garden of the precinct wears the crowns the old photograph shows, not today's
  const own: DTree[] = (precinct?.trees ?? []).map(t => ({...T([t.x, t.z]), r: Math.round(t.r * Math.max(squeeze, 0.75) * 10) / 10})).filter(t => inB(t) && !buildings.some(b => inPoly(b.p, t)))
  const garden = precinct ? green.filter(g => g.kind === 'park' && g.p.some(inZone)) : []
  if (gis?.trees.length) {
    const near: (DTree & {d: number})[] = []
    for (const t of gis.trees) {
      let q = T([t.x, t.z]); const d = nearestOn(routeT, q).d; if (d > TREE_REACH || garden.some(g => inPoly(g.p, q))) continue
      for (const st of streets) {
        if (st.road <= 0 || Math.abs(st.p[0]!.x - q.x) > 500 && Math.abs(st.p[st.p.length - 1]!.x - q.x) > 500) continue
        const n = nearestOn(st.p, q), keep = st.road / 2 + 0.9
        if (n.d < keep) { const nx = -n.dir.z, nz = n.dir.x, sd = (q.x - n.at.x) * nx + (q.z - n.at.z) * nz >= 0 ? 1 : -1; q = {x: n.at.x + nx * sd * keep, z: n.at.z + nz * sd * keep} }
      }
      if (buildings.some(b => Math.abs(b.p[0]!.x - q.x) < 60 && Math.abs(b.p[0]!.z - q.z) < 60 && inPoly(b.p, q))) continue
      near.push({x: Math.round(q.x * 10) / 10, z: Math.round(q.z * 10) / 10, r: Math.max(1.6, Math.min(6, t.r * Math.max(squeeze, 0.75))), d})
    }
    trees = near.sort((a, b) => a.d - b.d).slice(0, TREE_CAP).map(({x, z, r}) => ({x, z, r})).concat(own)
  }

  // the ground's own block in the register (the stadium as one footprint) gives way to the ground drawn by its era
  if (gPoly) for (let i = buildings.length - 1; i >= 0; i--) if (buildings[i]!.src === 'gis' && inPoly(gPoly, centroid(buildings[i]!.p))) buildings.splice(i, 1)

  const paths = precinct?.paths.map(q => ({w: Math.round(Math.max(1.8, q.w * squeeze) * 10) / 10, p: q.p.map(v => T([v.x, v.z]))}))
  return settleGround({...(trees ? {trees} : {}), ...(paths?.length ? {paths} : {}), bus, groundShape: gPoly ? simplify(gPoly, 0.8) : null, marks, skyline, coast, route: routeT, club: osm.club, name: osm.name, licence: osm.licence, fetched: osm.fetched, turn: Math.round(ang * 180 / Math.PI * 10) / 10, origin: {x: home.x, z: home.z}, bounds, streets, buildings, green, signals, rooms})
}
