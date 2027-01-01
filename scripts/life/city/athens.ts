/**
 * LIFE · the city — write Athens' quarters (lib/life/hood/district/quarters.ts) from their OpenStreetMap extracts, with the
 * pilots' own builder (build.ts), to public/life/city/athens/<quarter>.json. The walk between a quarter's places is found
 * on its real streets. Run: node --import tsx scripts/life/city/athens.ts [quarter]
 */
import {existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs'
import {RAISED, buildDistrict, inPoly, nearestOn, simplify, toLocal, type District, type OsmExtract, type RoomId} from '@/lib/life/hood/district/build'
import {auditQuarter} from './athens-audit'
import {atSea, seaOf} from '@/lib/life/hood/district/sea'
import {QUARTERS, type QuarterId} from '@/lib/life/hood/district/quarters'

type V = {x: number; z: number}
const SEA_PAST = 120
const WALKED = /^(primary|secondary|tertiary|residential|unclassified|living_street|pedestrian|footway|steps|path)(_link)?$/
/** the shortest way on the real streets through the places, in order */
export function walkOf(osm: OsmExtract, through: V[]): V[] {
  const pts: V[] = [], idx = new Map<string, number>(), adj: {to: number; w: number}[][] = []
  const node = (x: number, z: number) => { const k = x + ',' + z; let i = idx.get(k); if (i === undefined) { i = pts.length; idx.set(k, i); pts.push({x, z}); adj.push([]) } return i }
  for (const w of osm.ways) { const h = w.t.highway ?? ''; if (!WALKED.test(h) || w.t.tunnel === 'yes') continue
    const k = /footway|path|steps/.test(h) ? 1.6 : 1
    for (let i = 0; i + 1 < w.p.length; i++) { const a = node(...w.p[i]!), b = node(...w.p[i + 1]!), l = Math.hypot(pts[a]!.x - pts[b]!.x, pts[a]!.z - pts[b]!.z) * k; adj[a]!.push({to: b, w: l}); adj[b]!.push({to: a, w: l}) } }
  // only the network the first place is on: a yard's own path is no way through
  const comp = new Int32Array(pts.length).fill(-1); let big = 0, bigN = 0
  for (let s = 0; s < pts.length; s++) { if (comp[s] !== -1) continue; const q = [s]; comp[s] = s; let n = 0; while (q.length) { const u = q.pop()!; n++; for (const e of adj[u]!) if (comp[e.to] === -1) { comp[e.to] = s; q.push(e.to) } } if (n > bigN) { bigN = n; big = s } }
  const near = (q: V) => { let b = -1, bd = Infinity; pts.forEach((p, i) => { if (comp[i] !== big) return; const d = Math.hypot(p.x - q.x, p.z - q.z); if (d < bd) { bd = d; b = i } }); return b }
  const out: V[] = []
  for (let k = 0; k + 1 < through.length; k++) {
    const from = near(through[k]!), to = near(through[k + 1]!), D = new Float64Array(pts.length).fill(Infinity), prev = new Int32Array(pts.length).fill(-1)
    // a small binary heap: the quarters hold ten thousand corners
    const heap: [number, number][] = [[0, from]]; D[from] = 0
    const push = (e: [number, number]) => { heap.push(e); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p]![0] <= heap[i]![0]) break; [heap[p], heap[i]] = [heap[i]!, heap[p]!]; i = p } }
    const pop = () => { const top = heap[0]!, last = heap.pop()!; if (heap.length) { heap[0] = last; let i = 0; for (;;) { let m = i; for (const c of [2 * i + 1, 2 * i + 2]) if (c < heap.length && heap[c]![0] < heap[m]![0]) m = c; if (m === i) break; [heap[m], heap[i]] = [heap[i]!, heap[m]!]; i = m } } return top }
    while (heap.length) { const [d, u] = pop(); if (d > D[u]!) continue; if (u === to) break; for (const e of adj[u]!) { const nd = d + e.w; if (nd < D[e.to]!) { D[e.to] = nd; prev[e.to] = u; push([nd, e.to]) } } }
    if (!Number.isFinite(D[to]!)) throw new Error(`no way between places ${k} and ${k + 1}`)
    const leg: V[] = []; for (let i = to; i >= 0; i = prev[i]!) leg.unshift(pts[i]!)
    out.push(...(out.length ? leg.slice(1) : leg))
  }
  return out
}

/** what the map does not say and the street does, by the building's own id on the map: storeys above the street with the ground floor (`levels`),
 *  the top one of them standing back from it (`ret`, metres), flats half under the pavement (`semi`) */
const SEEN: Readonly<Record<number, {levels: number; ret?: number; semi?: true}>> = {490181503: {levels: 6, ret: 3, semi: true}}

/** the kinds of place a quarter keeps from the builder: real, mapped ones only (nobody lives here and no club's rooms stand here yet) */
const KEPT: ReadonlySet<RoomId> = new Set<RoomId>(['kiosk', 'cafe', 'school', 'pitch', 'park', 'bus', 'station', 'workshop', 'business', 'ground'])
/** a quarter's file: a district whose rooms are its real places, and where it stands on the map of Athens */
export type QuarterFile = District & {quarter: QuarterId; places: {id: string; at: V}[]; /** paved squares and forecourts, walked from edge to edge */ squares: {id: number; name: string | null; p: V[]}[]; /** the frame: the shared origin and the turn (build.ts districtFrame) */ centre: readonly [number, number]}

/** a quarter's extract as both its own walk and a club's life in it are built from (athens-clubs.ts): what is a street here, its old town, the footprints the map lacks */
export function readQuarterMap(id: QuarterId) {
  const q = QUARTERS.find(x => x.id === id)!, osm = JSON.parse(readFileSync(`content/life/city/athens/${id}.osm.json`, 'utf8')) as OsmExtract
  const at = q.walk.map(p => toLocal(osm, p.at[0], p.at[1])), way = walkOf(osm, at), home = way[0]!, end = q.ground ? toLocal(osm, q.ground.at[0], q.ground.at[1]) : way[way.length - 1]!
  // the hill's stairs are streets here (Strefi, Neapoli): walked, never driven
  const stairs = new Set(osm.ways.filter(w => w.t.highway === 'steps' && w.t.tunnel !== 'yes' && !(Number(w.t.layer) < 0) && w.p.reduce((a, r, i) => i ? a + Math.hypot(r[0] - w.p[i - 1]![0], r[1] - w.p[i - 1]![1]) : 0, 0) > 8).map(w => w.id))
  // a road tunnel or a station's passage is not on the street; a street's own underpass (under the railway at Perissos) is
  osm.ways = osm.ways.filter(w => !(/^(motorway|trunk|primary|secondary|steps|footway)/.test(w.t.highway ?? '') && (w.t.tunnel === 'yes' || Number(w.t.layer) < 0))).map(w => stairs.has(w.id) ? {...w, t: {...w.t, highway: 'pedestrian'}} : w)
  const old = q.old?.ring.map(p => toLocal(osm, p[0], p[1]))
  const mp = `content/life/city/athens/${id}.ml.json`, ml = existsSync(mp) ? (JSON.parse(readFileSync(mp, 'utf8')) as {buildings: {p: [number, number][]; h: number | null; f: number | null}[]}).buildings : []
  return {q, osm, at, way, home, end, stairs, old, ml}
}

export function buildQuarter(id: QuarterId): QuarterFile {
  const {q, osm, at, way, home, end, stairs, old, ml} = readQuarterMap(id)
  const d = buildDistrict({osm, home, ground: end, route: way, squeeze: 1, fill: false, ml, usual: v => old && inPoly(old, v) ? q.old!.storeys : q.storeys})
  d.buildings = d.buildings.map(b => SEEN[b.id] ? {...b, ...SEEN[b.id]!, h: Math.round((SEEN[b.id]!.levels - (SEEN[b.id]!.ret ? 1 : 0)) * 31 + (SEEN[b.id]!.semi ? RAISED * 10 : 0)) / 10, hm: 'floors' as const} : b)
  const c = Math.cos(d.turn * Math.PI / 180), s = Math.sin(d.turn * Math.PI / 180), T = (v: V): V => ({x: Math.round(((v.x - home.x) * c + (v.z - home.z) * s) * 10) / 10, z: Math.round((-(v.x - home.x) * s + (v.z - home.z) * c) * 10) / 10})
  const closed = (p: readonly [number, number][]) => p.length > 4 && p[0]![0] === p[p.length - 1]![0] && p[0]![1] === p[p.length - 1]![1]
  const squares = osm.ways.filter(w => (w.t.highway === 'pedestrian' || w.t.highway === 'footway') && closed(w.p as [number, number][])).map(w => ({id: w.id, name: w.t['name:en'] ?? w.t.name ?? null, p: w.p.map(([x, z]) => T({x, z}))}))
    .filter(k => { let a = 0; k.p.forEach((q, i) => { const n = k.p[(i + 1) % k.p.length]!; a += q.x * n.z - n.x * q.z }); return Math.abs(a / 2) > 120 && k.p.some(q => nearestOn(d.route!, q).d < 240) })
  // a square's own edge is not a street round nothing
  const ring = new Set(squares.map(k => k.id)); d.streets = d.streets.filter(s => !ring.has(s.id))
  d.streets = d.streets.map(st => stairs.has(st.id) ? {...st, walk: 1.6} : st)
  const places = q.walk.map((p, i) => ({id: p.id, at: nearestOn(d.route!, T(at[i]!)).at})).map(p => ({id: p.id, at: {x: Math.round(p.at.x * 10) / 10, z: Math.round(p.at.z * 10) / 10}}))
  const file: QuarterFile = {...d, rooms: d.rooms.filter(r => KEPT.has(r.id) && r.basis === 'osm' && (r.id !== 'ground' || !!q.ground)), groundShape: q.ground ? d.groundShape : null, quarter: id, places, squares, centre: osm.origin}
  // the harbour's water in its own outlines, a little past the last street (the picture carries it on to the horizon)
  const shore = osm.ways.filter(w => w.t.natural === 'coastline').map(w => w.p.map(([x, z]) => T({x, z})))
  if (shore.length) { const b = d.bounds, r1 = (p: V[]) => simplify(p.map(q => ({x: Math.round(q.x * 10) / 10, z: Math.round(q.z * 10) / 10})), 0.8), sea = seaOf(shore, {x0: b.x0 - SEA_PAST, x1: b.x1 + SEA_PAST, z0: b.z0 - SEA_PAST, z1: b.z1 + SEA_PAST}); file.sea = {water: sea.water.map(r1), islands: sea.islands.map(r1).filter(p => p.length > 2)} }
  // a house drawn inside another, and a scrap of street the quarter's edge cuts from everything else, are left out
  for (let k = 0; k < 3; k++) { const f = auditQuarter(file), out = new Set(f.nested), cut = new Set(f.cut.map(c => Number(c.split(' ')[0]))); if (!out.size && !cut.size) break
    if (f.cut.filter(c => !stairs.has(Number(c.split(' ')[0]))).length > file.streets.length * 0.02) throw new Error(`${id}: ${cut.size} of ${file.streets.length} streets cut off from ${places[0]!.id}`)
    file.buildings = file.buildings.filter(b => !out.has(b.id)); file.streets = file.streets.filter(st => !cut.has(st.id)) }
  return file
}

/** leave in an extract only what the quarter's walk can touch (the raw piece holds the whole neighbourhood): `athens.ts trim` */
function trim(id: QuarterId) {
  const f = `content/life/city/athens/${id}.osm.json`, m = `content/life/city/athens/${id}.ml.json`, osm = JSON.parse(readFileSync(f, 'utf8')) as OsmExtract, q = QUARTERS.find(x => x.id === id)!
  const way = walkOf(osm, q.walk.map(p => toLocal(osm, p.at[0], p.at[1]))), R = 520, near = (p: readonly (readonly [number, number])[]) => p.some(([x, z], i) => {
    // along the line, not only at its corners: a long straight street has two corners and may pass between them
    const [u, v] = p[i + 1] ?? [x, z], n = Math.ceil(Math.hypot(u - x, v - z) / 80) || 1
    for (let k = 0; k <= n; k++) if (nearestOn(way, {x: x + (u - x) * k / n, z: z + (v - z) * k / n}).d < R) return true
    return false
  })
  // a coast, a great park and a street are kept whole: whatever has one point near the walk
  const ways = osm.ways.filter(w => w.t.natural === 'coastline' || near(w.p as [number, number][]))
  writeFileSync(f, JSON.stringify({...osm, ways, nodes: osm.nodes.filter(n => near([n.p as [number, number]]))}))
  const ml = JSON.parse(readFileSync(m, 'utf8')) as {buildings: {p: [number, number][]}[]}; writeFileSync(m, JSON.stringify({...ml, buildings: ml.buildings.filter(b => near(b.p))}))
}
if (process.argv[1]?.endsWith('athens.ts') && process.argv[2] === 'trim') trim(process.argv[3] as QuarterId)
else if (process.argv[1]?.endsWith('athens.ts')) {
  mkdirSync('public/life/city/athens', {recursive: true})
  for (const q of QUARTERS) { if (process.argv[2] && process.argv[2] !== q.id) continue
    const t = Date.now(), d = buildQuarter(q.id), json = JSON.stringify(d); writeFileSync(`public/life/city/athens/${q.id}.json`, json)
    const L = d.route!.reduce((a, p, i) => i ? a + Math.hypot(p.x - d.route![i - 1]!.x, p.z - d.route![i - 1]!.z) : 0, 0)
    if (d.sea) { const wet = d.streets.filter(st => st.road > 0 && st.p.some(p => atSea(d.sea, p))).length, dry = d.places.filter(p => atSea(d.sea, p.at)).length; console.log('  sea', d.sea.water.map(p => p.length), 'islands', d.sea.islands.length, 'streets touching it', wet, 'places in it', dry) }
    console.log(q.id, Math.round(json.length / 1024) + 'KB', 'streets', d.streets.length, 'buildings', d.buildings.length, 'ml', d.buildings.filter(b => b.src === 'ml').length, 'est.height', d.buildings.filter(b => b.hm === 'fallback').length, 'walk', Math.round(L) + 'm', 'stops', d.bus?.stops.length, 'coast', d.coast?.length, 'ground', d.groundShape?.length ?? '-', 'rooms', d.rooms.map(r => r.id).join(','), (Date.now() - t) + 'ms') }
}
