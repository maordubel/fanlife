/**
 * LIFE · Athens — write each club's own sheet over its quarter of the one map (lib/life/hood/district/clubQuarter.ts): his
 * home, the walk on the real streets to the ground, every room at its real place, the bus. The streets and houses stay in the
 * quarter's file, once. Run after athens.ts: node --import tsx scripts/life/city/athens-clubs.ts [club]
 */
import {readFileSync, writeFileSync} from 'node:fs'
import {buildDistrict, districtFrame, inPoly, nearestOn, toLocal, type District} from '@/lib/life/hood/district/build'
import {layClub, type ClubSheet} from '@/lib/life/hood/district/clubQuarter'
import type {QuarterId} from '@/lib/life/hood/district/quarters'
import {cityOf} from '@/lib/life/hood/city'
import {districtGates} from '@/lib/life/hood/district/standGates'
import {readQuarterMap, walkOf} from './athens'

const CLUBS: Readonly<Record<string, QuarterId>> = {'aek-athens': 'nea-filadelfeia', olympiacos: 'piraeus'}
type V = {x: number; z: number}
const wall = (p: readonly V[], q: V) => nearestOn([...p, p[0]!], q).d

const paved = (id: number, p: V[], walk: number): District['streets'][number] => ({id, name: null, cls: 'pedestrian', kind: 'street', road: 0, walk, oneway: false, p})
/** the short footpaths, stairs and crossings his way takes between two streets, which the quarter's file leaves out (the map has them: the walk was found on it) */
function links(d: District, route: readonly V[]): District['streets'] {
  const on = (q: V) => d.streets.some(k => nearestOn(k.p, q).d < 1.2), out: V[][] = []; let run: V[] = []
  route.forEach((b, i) => { const a = route[i - 1]; if (!a || i < 2) return // (the first step is from his door to the pavement)
    if (on({x: (a.x + b.x) / 2, z: (a.z + b.z) / 2}) && on({x: a.x * 0.75 + b.x * 0.25, z: a.z * 0.75 + b.z * 0.25}) && on({x: a.x * 0.25 + b.x * 0.75, z: a.z * 0.25 + b.z * 0.75})) { if (run.length) out.push(run); run = [] } else run = run.length ? [...run, b] : [a, b] })
  if (run.length) out.push(run)
  return out.map((p, i) => paved(-1930 - i, p, 1.8))
}
/** the way he comes, ended at the gate of his family's stand, which is the one on his own side at both grounds
 *  (standGates.ts → GROUND_SIDES): straight in where the map has a way along the wall, and else over the paved ground round
 *  the stadium, which the map leaves as open land */
function toGate(d: District): Pick<ClubSheet, 'route' | 'rooms' | 'apron'> {
  const ring = d.groundShape!, g = districtGates(d as never)!.family, door = {x: Math.round(g.x * 10) / 10, z: Math.round(g.z * 10) / 10}, far = (a: V, b: V) => Math.hypot(a.x - b.x, a.z - b.z)
  const rooms = d.rooms.map(r => r.id === 'ground' ? {...r, door, face: {x: 0, z: -1}, street: null} : r), route = d.route!
  const k = route.reduce((b, q, i) => far(q, door) < far(route[b]!, door) ? i : b, 0)
  if (far(route[k]!, door) < 20) return {route: [...route.slice(0, k + 1), door], rooms, apron: links(d, route.slice(0, k + 1))}
  const c = {x: ring.reduce((a, q) => a + q.x, 0) / ring.length, z: ring.reduce((a, q) => a + q.z, 0) / ring.length}, out = 7
  const loop = ring.slice(0, -1).map(q => { const l = far(q, c); return {x: Math.round((q.x + (q.x - c.x) / l * out) * 10) / 10, z: Math.round((q.z + (q.z - c.z) / l * out) * 10) / 10} }), n = loop.length
  const at = (q: V) => loop.reduce((b, p, i) => far(p, q) < far(loop[b]!, q) ? i : b, 0), i0 = route.findIndex(q => wall(ring, q) < 60), a = at(route[i0]!), b = at(door)
  const go = (s: 1 | -1) => { const w = [loop[a]!]; for (let i = a; i !== b;) { i = (i + s + n) % n; w.push(loop[i]!) } return w }, len = (w: V[]) => w.reduce((t, q, i) => i ? t + far(q, w[i - 1]!) : 0, 0)
  const [p, q] = [go(1), go(-1)], round = len(p) < len(q) ? p : q; while (round.length > 1 && far(round[round.length - 2]!, door) < far(round[round.length - 1]!, round[round.length - 2]!)) round.pop()
  return {route: [...route.slice(0, i0 + 1), ...round, door], rooms, apron: [paved(-1920, [...loop, {...loop[0]!}], 5), paved(-1921, [route[i0]!, loop[a]!], 5), ...links(d, route.slice(0, i0 + 1))]}
}

export function buildSheet(club: string): {sheet: ClubSheet; district: District} {
  const id = CLUBS[club]!, {q, osm, home: from, end, old, ml} = readQuarterMap(id), city = cityOf(club)!
  const quarter = JSON.parse(readFileSync(`public/life/city/athens/${id}.json`, 'utf8')) as District
  const home = toLocal(osm, city.home.at[0], city.home.at[1]), way = walkOf({...osm, ways: osm.ways.filter(w => !/footway|path|steps/.test(w.t.highway ?? '') || w.p.every(p => Math.hypot(p[0] - home.x, p[1] - home.z) > 140))}, [home, end]) // (from his own street, not over the yards behind it)
  // the quarter's own frame (athens.ts) and the club's, joined: both turn the same map
  const A = districtFrame(from, end).ang, B = districtFrame(home, end).ang, t = B - A, c = Math.cos(t), s = Math.sin(t)
  // a room is chosen among what the quarter's file draws: its streets, and the places and houses on them
  const F = districtFrame(from, end).T, drawn = new Set(quarter.streets.map(k => k.id)), on = (p: readonly (readonly [number, number])[], r: number) => p.some(q => { const v = F([q[0], q[1]]); return quarter.streets.some(k => k.road + k.walk > 0 && nearestOn(k.p, v).d < r) })
  const land = {...osm, club, ways: osm.ways.filter(w => w.t.highway ? drawn.has(w.id) : w.t.natural === 'coastline' || on(w.p, 40)), nodes: osm.nodes.filter(n => on([n.p], 40))}
  const d = buildDistrict({osm: land, home, ground: end, route: [home, ...way], squeeze: 1, fill: false, ml, usual: v => old && inPoly(old, v) ? q.old!.storeys : q.storeys,
    marks: city.landmarks.map(m => { const st = m.looks.filter(l => l.state === 'standing'); return {id: m.id, glyph: m.glyph, height: m.height, at: toLocal(osm, m.at[0], m.at[1]), horizon: m.horizon, from: st.length ? Math.min(...st.map(l => l.from ?? -9999)) : null, to: st.length ? Math.max(...st.map(l => l.to ?? 9999)) : null} }) as never})
  const ox = from.x - home.x, oz = from.z - home.z, cb = Math.cos(B), sb = Math.sin(B)
  const frame = {c, s, dx: ox * cb + oz * sb, dz: -ox * sb + oz * cb}
  const sheet: ClubSheet = {club, quarter: id, name: `${q.id}: from his door to the ground`, turn: d.turn, origin: d.origin, bounds: d.bounds, frame, route: d.route!, rooms: d.rooms, marks: d.marks, skyline: d.skyline, bus: d.bus}
  Object.assign(sheet, toGate(layClub(sheet, quarter)))
  return {sheet, district: layClub(sheet, quarter)}
}

if (process.argv[1]?.endsWith('athens-clubs.ts')) for (const club of Object.keys(CLUBS)) {
  if (process.argv[2] && process.argv[2] !== club) continue
  const {sheet, district: d} = buildSheet(club), json = JSON.stringify(sheet)
  writeFileSync(`public/life/city/${club}.json`, json)
  const L = sheet.route.reduce((a, p, i) => i ? a + Math.hypot(p.x - sheet.route[i - 1]!.x, p.z - sheet.route[i - 1]!.z) : 0, 0)
  console.log(club, Math.round(json.length / 1024) + 'KB over', sheet.quarter, 'laid', Math.round(JSON.stringify(d).length / 1024) + 'KB', 'walk', Math.round(L) + 'm', 'streets', d.streets.length, 'buildings', d.buildings.length, 'stops', d.bus?.stops.length, 'squares', d.squares?.length, 'bounds', JSON.stringify(d.bounds))
  for (const r of d.rooms) { const st = d.streets.map(k => ({k, d: nearestOn(k.p, r.door).d})).sort((a, b) => a.d - b.d)[0]!
    console.log('  ', r.id.padEnd(14), r.basis.padEnd(7), String(r.dist).padStart(5) + 'm', `${r.door.x},${r.door.z}`.padEnd(16), 'street', st.d.toFixed(1).padStart(5), 'ground', d.groundShape ? wall(d.groundShape, r.door).toFixed(0).padStart(4) : '-', (r.name ?? '').slice(0, 30).padEnd(30), r.street ?? '') }
}
