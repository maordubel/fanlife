/**
 * LIFE · the hood — THE CITY LEVEL: the hood's own level (every room, person, job and line of `hoodLevel`) moved onto
 * the real district (`build.ts`). Each room keeps its own plan and is carried, whole, to the door of its real place;
 * the made-up main street and side streets go, and the real streets take their place as walkable `paths`, with cars
 * driving their roads and people walking their pavements. Round 1 of `docs/fanlife/life-city-district.md`: the rooms
 * keep the plan's own turn (a later round turns them to their street). Pure.
 */
import {athensCity, isQuarter, pilotTown} from './pilot'
import {castEntry} from '../castBook'
import {districtGates} from './standGates'
import {groundLots, groundWall} from './groundPlot'
import {standFloor} from '../places/stand'
import {solidThings} from '../places/venue'
import {cumOf,shelterOf} from './bus'
import {roomOf, streetObject} from './direction'
import {onPath} from '@/lib/life/rush/level'
import {courtFolk} from '../courtFolk'
import {courtFront} from './courtFront'
import {footfall} from './footfall'
import {clearRun} from './clearRun'
import {pavementRun, addSolids, behindFront, fitWalks, kerbside, onRoad, placeShelters, prepareFronts, prepareNature, prepareOpen} from './footprints'
import {inWall} from './clear'
import {dadTable} from './dadTable'
import {nearHome} from './nearHome'
import {streetTrees, trunkSolids} from './streetTrees'
import {nearestOpen, openGround, standSpot} from '@/lib/life/rush/sim'
import {streetSeats} from './streetSeats'
import {cutStreets, settleRoom, streetBands, type Settled} from './settle'
import {lane, type Capsule, type Car, type Lane, type Level, type Rect, type Stander, type Walker} from '@/lib/life/rush/level'
import {look, rng} from '@/lib/life/rush/level'
import {inPoly, type District, type DRoom, type RoomId} from './build'

type V = {x: number; z: number}
const X_KEYS = new Set(['x', 'x0', 'x1', 'wallX'])
const Z_KEYS = new Set(['z', 'z0', 'z1', 'frontZ', 'wallZ', 'railZ', 'facadeZ', 'gateZ'])

/** a deep copy of a plan, moved by (dx, dz): every x-like and z-like number in it, nested or in lists */
export function shifted<T>(o: T, dx: number, dz: number): T {
  if (Array.isArray(o)) return o.map(v => shifted(v, dx, dz)) as T
  if (!o || typeof o !== 'object') return o
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(o as Record<string, unknown>)) out[k] = typeof v === 'number' ? (X_KEYS.has(k) ? v + dx : Z_KEYS.has(k) ? v + dz : v) : shifted(v, dx, dz)
  return out as T
}

/** the district moved so that the ground's door stands on x = 0 (the bowl, the terrace and the camera's ground stand there) */
export function centred(d: District): District {
  if (isQuarter(d.club)) return structuredClone(d)
  const g = d.rooms.find(r => r.id === 'ground')!, dx = -g.door.x
  const moved = shifted({streets: d.streets, buildings: d.buildings, green: d.green, signals: d.signals, rooms: d.rooms, bounds: d.bounds, route: d.route ?? [], coast: d.coast ?? [], marks: d.marks ?? [], skyline: d.skyline ?? [], trees: d.trees ?? [], groundShape: d.groundShape ?? null, bus: d.bus ?? null, ...(d.squares ? {squares: d.squares} : {}), ...(d.sea ? {sea: d.sea} : {})} as Pick<District, 'streets' | 'buildings' | 'green' | 'signals' | 'rooms' | 'bounds' | 'route' | 'coast' | 'marks' | 'skyline' | 'trees' | 'groundShape' | 'bus'>, dx, 0)
  // (the roads' net is packed as x, z, x, z: `shifted` moves only named x and z)
  if (moved.bus?.net) moved.bus.net = {...moved.bus.net, p: moved.bus.net.p.map((v, i) => i % 2 ? v : v + dx)}
  // Door points move with the ground. Unit approach vectors must never be translated.
  for (const [i,r] of moved.rooms.entries()) r.face = {...d.rooms[i]!.face}
  return {...moved, club: d.club, name: d.name, licence: d.licence, fetched: d.fetched, turn: d.turn, origin: d.origin, ...(d.quarter ? {quarter: d.quarter} : {})}
}

/** the way in and the terrace behind the gate: what of the stand's plan he walks on */
const standBox = (st: Parameters<typeof standFloor>[0]): Rect => { const f = standFloor(st); return {x0: Math.min(...f.map(r => r.x0)) - 1, x1: Math.max(...f.map(r => r.x1)) + 1, z0: Math.min(...f.map(r => r.z0)) - 1, z1: st.wallZ} }
const isRect = (a: unknown): a is Rect => !!a && typeof a === 'object' && 'x0' in a && 'x1' in a && 'z0' in a && 'z1' in a
const centre = (r: Rect): V => ({x: (r.x0 + r.x1) / 2, z: (r.z0 + r.z1) / 2})
const overlaps = (a: Rect, b: Rect, pad = 0) => a.x0 - pad < b.x1 && a.x1 + pad > b.x0 && a.z0 - pad < b.z1 && a.z1 + pad > b.z0

/** the street pieces he may walk: kerb to kerb and both pavements */
export function districtPaths(d: District): Capsule[] {
  const out: Capsule[] = []
  for (const s of d.streets) {
    const r = s.road / 2 + s.walk
    for (let i = 0; i + 1 < s.p.length; i++) out.push({ax: s.p[i]!.x, az: s.p[i]!.z, bx: s.p[i + 1]!.x, bz: s.p[i + 1]!.z, r})
  }
  return out
}

/** a street's line moved sideways by `off` (+ = to the right of travel) */
function offsetLine(p: V[], off: number): [number, number][] {
  return p.map((q, i) => {
    const a = p[Math.max(0, i - 1)]!, b = p[Math.min(p.length - 1, i + 1)]!, dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz) || 1
    return [Math.round((q.x - dz / L * off) * 100) / 100, Math.round((q.z + dx / L * off) * 100) / 100] as [number, number]
  })
}
const lengthOf = (p: V[]) => p.reduce((s, q, i) => i ? s + Math.hypot(q.x - p[i - 1]!.x, q.z - p[i - 1]!.z) : 0, 0)

export type CityRooms = {lots: Rect[]}

/** the cut of the pilot cities whose plans stand beside their streets (20.12.2026); a save without it, or with an older
 *  one, was made on the cut before and is carried into its room's new lot on restore (save.ts). 3: his childhood's places
 *  stand round his own door (nearHome.ts) */
export const CITY_LAYOUT = 3

/** the name of the named street nearest a point (a door's address) */
function nearestStreet(d: District, p: V): string | null {
  let best: string | null = null, bd = Infinity
  for (const s of d.streets) { if (!s.name) continue
    for (let i = 0; i + 1 < s.p.length; i++) { const a = s.p[i]!, b = s.p[i + 1]!, dx = b.x - a.x, dz = b.z - a.z, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / L2))
      const q = Math.hypot(a.x + dx * t - p.x, a.z + dz * t - p.z); if (q < bd) { bd = q; best = s.name } } }
  return best
}

/** the hood level, on the real district */
export function cityLevel(base: Level, raw: District, seed: number): Level {
  const hood = base.hood; if (!hood) return base
  // (a quarter of Athens is walked from its station: it keeps its own middle, with a ground in it or none)
  const d = isQuarter(raw.club) ? fitWalks(structuredClone(raw)) : fitWalks(nearHome(centred(raw), -raw.rooms.find(r => r.id === 'ground')!.door.x))
  const pilot = pilotTown(d.club)
  const R = (id: RoomId): DRoom | undefined => d.rooms.find(r => r.id === id)
  // a door the source data put on the carriageway (Tel Aviv's meeting corner sat in the middle of the Geula junction: report
  // 20261219074344-768879, "located in the middle of the road, not a good spot") is set on the nearest kerb before any
  // plan, marker or person is bound to it
  if (pilot) { const probe = {...d} as District
    d.rooms = d.rooms.map(r => { if (r.id === 'bus' || r.id === 'ground' || !onRoad(probe, r.door.x, r.door.z, 0)) return r
      const q = kerbside(probe, r.door.x, r.door.z, 24, 0.8); return q ? {...r, door: q} : r })
    // every door in use has its address: one the source left without a street takes the named street its door is on
    d.rooms = d.rooms.map(r => r.street ? r : {...r, street: nearestStreet(d, r.door)})
    placeShelters(d) }
  const doorOf = (id: RoomId): V | null => { const r = R(id); return r ? r.door : null }

  /* where each room's plan stands in the made-up street, and where its real place is */
  type Move = {from: V; to: V}
  const moves: Record<string, Move> = {}
  /** which of the district's rooms each move carries a plan to */
  const roomKey: Record<string, RoomId> = {}
  const add = (k: string, from: V | undefined | null, to: V | null, id?: RoomId) => { if (from && to) { moves[k] = {from, to}; if (id) roomKey[k] = id } }
  add('home', hood.home?.door ?? hood.door, doorOf('home'), 'home')
  add('kiosk', hood.kiosk, doorOf('kiosk'))
  const mate = hood.people.find(p => p.id === 'mate'); add('corner', mate, doorOf('corner'))
  add('school', hood.yard?.door ?? hood.school, doorOf('school'), 'school')
  add('pitch', hood.court ? centre(hood.court.lot) : hood.pitch, doorOf('pitch'), 'pitch')
  add('club-store', hood.shops?.club.door, doorOf('club-store'), 'club-store')
  add('fanlife-store', hood.shops?.fanlife.door, doorOf('fanlife-store'), 'fanlife-store')
  if (hood.hall) add('hall', hood.hall.door, doorOf('hall'), 'hall')
  for (const [id, vp] of Object.entries(hood.venues ?? {})) {
    const real: RoomId | null = id === 'park' ? 'park' : id === 'cafe' ? 'cafe' : id === 'workshop' ? 'workshop' : id === 'ticket' ? 'ticket' : id === 'office' ? 'office' : id === 'media' ? 'media' : id === 'station' ? 'station' : id === 'business' ? 'business' : id === 'training' ? 'training' : id === 'adult_home' ? 'adult-home' : id === 'flat_cheap' ? 'flat-cheap' : id === 'flat_average' ? 'flat-average' : id === 'flat_luxury' ? 'flat-luxury' : id === 'tattoo' ? 'tattoo' : null
    if (vp && real) add(id, vp.door, doorOf(real), real)
  }
  const gateZ0 = hood.stand ? hood.stand.wallZ + 4 : base.goal.z
  add('ground', {x: 0, z: gateZ0}, doorOf('ground'))
  const off = (k: string): V => { const m = moves[k]; return m ? {x: m.to.x - m.from.x, z: m.to.z - m.from.z} : {x: 0, z: 0} }
  const nearestMove = (p: V): string => { let best = 'home', bd = Infinity; for (const [k, m] of Object.entries(moves)) { const dd = Math.hypot(m.from.x - p.x, m.from.z - p.z); if (dd < bd) { bd = dd; best = k } } return best }
  const byNearest = <T extends object>(o: T, at: V): T => { const v = off(nearestMove(at)); return shifted(o, v.x, v.z) }

  // Bind logical targets and rendered bodies to the same source room.
  const relocate=<T extends V,>(o:T,id?:string):T=>{
    const key=id && roomOf(id)
    if(!pilot||!key||!moves[key]) return byNearest(o,o)
    const v=off(key)
    return shifted(o,v.x,v.z)
  }
  if(pilot && d.bus?.stops.length){
    const bus=d.bus,cum=cumOf(bus.line),marker=doorOf('bus')
    const stop=bus.stops.map((_,i)=>shelterOf(bus,cum,i)).sort((a,b)=>marker?
      Math.hypot(a.x-marker.x,a.z-marker.z)-Math.hypot(b.x-marker.x,b.z-marker.z):0)[0]!
    // The map and the interaction must both point at the waiting side of the shelter.
    const room=R('bus')
    if(room) room.door={...room.door,x:stop.x,z:stop.z}
    const old=base.blocks.find(b=>b.kind==='bus')
    if(old) add('bus',{x:base.walk-2,z:centre(old).z},stop)
  }

  /* the ground on its own outline (groundPlot.ts): the streets round it run whole; only the plan of the way in and the terrace
     behind the gate still turns a street away */
  const pilotWall = pilot && hood.stand ? groundWall(d) : null
  if (pilot && hood.stand) d.streets = cutStreets(d.streets, shifted(standBox(hood.stand), off('ground').x, off('ground').z), 8, true)
  /* each plan set down beside its street, never across it (owner's reports, 19.12.2026: settle.ts) */
  const settled: Record<string, Settled> = {}
  const moved: NonNullable<NonNullable<import('../types').HoodMeta['city']>['moved']> = []
  if (pilot) {
    const plan: Record<string, Rect> = {}
    if (hood.home) { const rs = Object.values(hood.home.rooms); plan.home = {x0: Math.min(...rs.map(r => r.x0)) - 1, x1: Math.max(...rs.map(r => r.x1)) + 1, z0: Math.min(...rs.map(r => r.z0)) - 1, z1: Math.max(...rs.map(r => r.z1)) + 1} }
    if (hood.yard?.lot) plan.school = hood.yard.lot
    if (hood.court?.lot) plan.pitch = hood.court.lot
    if (hood.hall?.lot) plan.hall = hood.hall.lot
    if (hood.shops) { plan['club-store'] = hood.shops.club.lot; plan['fanlife-store'] = hood.shops.fanlife.lot }
    for (const [id, v] of Object.entries(hood.venues ?? {})) if (v?.lot) plan[id] = v.lot
    const placed: Record<string, Rect> = {}
    for (const [k, r] of Object.entries(plan)) { const m = moves[k]; if (m) placed[k] = shifted(r, m.to.x - m.from.x, m.to.z - m.from.z) }
    // (with the open ground round it: no room is set down in the way round the stadium)
    if (hood.stand) { const st = hood.stand, g = off('ground'); placed.ground = pilotWall ? {x0: Math.min(...pilotWall.map(p => p.x)) - 24, x1: Math.max(...pilotWall.map(p => p.x)) + 24, z0: Math.min(...pilotWall.map(p => p.z)) - 24, z1: Math.max(st.wallZ + g.z, ...pilotWall.map(p => p.z)) + 6} : shifted({x0: Math.min(st.pitch.x0, st.far.x0) - 12, x1: Math.max(st.pitch.x1) + 12, z0: st.far.z0 - st.far.rows * st.far.depth - 6, z1: st.wallZ + 2}, g.x, g.z) }
    const bands = streetBands(d.streets)
    // land only: inside the district, off the beach, on the land side of the coast
    const beach = d.green.filter(g => g.kind === 'beach')
    // the coast's pieces bucketed in 100 m cells: a point asks the cells round it (a lot far from the sea asks nothing)
    const coastCells = new Map<number, [V, V][]>(), CC = 100, ck = (i: number, j: number) => i * 100_003 + j
    for (const c of d.coast ?? []) for (let i = 0; i + 1 < c.length; i++) { const a = c[i]!, b = c[i + 1]!
      for (let x = Math.floor(Math.min(a.x, b.x) / CC); x <= Math.floor(Math.max(a.x, b.x) / CC); x++) for (let z = Math.floor(Math.min(a.z, b.z) / CC); z <= Math.floor(Math.max(a.z, b.z) / CC); z++) { const l = coastCells.get(ck(x, z)); if (l) l.push([a, b]); else coastCells.set(ck(x, z), [[a, b]]) } }
    const side = (q: V) => { let bd = Infinity, sg = 0; const i0 = Math.floor(q.x / CC), j0 = Math.floor(q.z / CC)
      for (let i = i0 - 1; i <= i0 + 1; i++) for (let j = j0 - 1; j <= j0 + 1; j++) for (const [a, b] of coastCells.get(ck(i, j)) ?? []) {
        const dx = b.x - a.x, dz = b.z - a.z, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((q.x - a.x) * dx + (q.z - a.z) * dz) / L2)), dd = Math.hypot(a.x + dx * t - q.x, a.z + dz * t - q.z)
        if (dd < bd) { bd = dd; sg = Math.sign(dx * (q.z - a.z) - dz * (q.x - a.x)) } }
      return bd < 100 ? sg : 0 }
    // which side of the coast is land: the side most of the rooms' real doors stand on
    const land = Math.sign(d.rooms.reduce((a, r) => a + side(r.door), 0))
    const allowed = (r: Rect) => {
      if (r.x0 < d.bounds.x0 || r.x1 > d.bounds.x1 || r.z0 < d.bounds.z0 || r.z1 > d.bounds.z1) return false
      const pts = [{x: r.x0, z: r.z0}, {x: r.x1, z: r.z0}, {x: r.x0, z: r.z1}, {x: r.x1, z: r.z1}, centre(r)]
      if (land && pts.some(q => { const sg = side(q); return sg !== 0 && sg !== land })) return false
      return !beach.some(g => pts.some(q => inPoly(g.p, q)))
    }
    for (const k of Object.keys(plan)) {
      const m = moves[k]; if (!m) continue
      const s = settleRoom({lot: plan[k]!, from: m.from, door: m.to, bands, others: Object.entries(placed).filter(([q]) => q !== k).map(([, r]) => r), allowed})
      if (!s) continue
      if (placed[k] && (s.door.x !== m.to.x || s.door.z !== m.to.z)) moved.push({lot: placed[k]!, dx: s.door.x - m.to.x, dz: s.door.z - m.to.z, door: s.door, face: s.face})
      settled[k] = s; moves[k] = {from: m.from, to: s.door}; placed[k] = s.lot
      const room = roomKey[k] ? d.rooms.find(r => r.id === roomKey[k]) : undefined
      if (room) { room.door = s.door; room.face = s.face }
    }
  }
  const walkways = Object.values(settled).flatMap(s => s.walk ? [s.walk] : [])
  const walkSegs = walkways.flatMap(w => w.slice(1).map((b, i) => [w[i]!, b] as const))
  // no tree stands in a doorway or on the walk to it (owner, 19.12.2026: "clean, clear, welcoming doors")
  if (pilot && d.trees?.length) {
    const doors = d.rooms.map(r => r.door)
    const onWalk = (t: V, r: number) => walkSegs.some(([a, b]) => { const dx = b.x - a.x, dz = b.z - a.z, L2 = dx * dx + dz * dz || 1, u = Math.max(0, Math.min(1, ((t.x - a.x) * dx + (t.z - a.z) * dz) / L2)); return Math.hypot(a.x + dx * u - t.x, a.z + dz * u - t.z) < r })
    d.trees = d.trees.filter(t => !doors.some(q => Math.hypot(q.x - t.x, q.z - t.z) < 3 + Math.min(t.r, 3) * 0.5) && !onWalk(t, 2 + Math.min(t.r, 3) * 0.4))
  }

  /* the rooms, each moved whole */
  const H = {...hood}
  if (H.home) H.home = shifted(H.home, off('home').x, off('home').z)
  if (H.yard) H.yard = shifted(H.yard, off('school').x, off('school').z)
  if (H.court) { const lot = (H.court = shifted(H.court, off('pitch').x, off('pitch').z)).lot
    // the court IS the mapped pitch under it: a second, turned one never lies beneath its asphalt (owner, 25.12.2026)
    d.green = d.green.filter(g => !((g.kind === 'pitch' || g.kind === 'playground') && g.p.every(q => q.x > lot.x0 - 6 && q.x < lot.x1 + 6 && q.z > lot.z0 - 6 && q.z < lot.z1 + 6))) }
  if (H.hall) H.hall = shifted(H.hall, off('hall').x, off('hall').z)
  if (H.stand) H.stand = shifted(H.stand, off('ground').x, off('ground').z)
  if (H.shops) H.shops = {club: shifted(H.shops.club, off('club-store').x, off('club-store').z), fanlife: shifted(H.shops.fanlife, off('fanlife-store').x, off('fanlife-store').z)}
  if (H.venues) H.venues = Object.fromEntries(Object.entries(H.venues).map(([id, vp]) => [id, vp ? shifted(vp, off(id).x, off(id).z) : vp]))
  H.door = shifted(H.door, off('home').x, off('home').z)
  H.kiosk = shifted(H.kiosk, off('kiosk').x, off('kiosk').z)
  H.school = shifted(H.school, off('school').x, off('school').z)
  H.pitch = shifted(H.pitch, off('pitch').x, off('pitch').z)
  const personRoom: Record<string, string> = {dad: 'home', neighbour: 'home', kiosk: 'kiosk', mate: 'corner'}
  H.people = H.people.map(p => shifted(p, off(personRoom[p.id] ?? 'home').x, off(personRoom[p.id] ?? 'home').z))
  H.places = H.places.map(pl => relocate(pl,pl.id))
  // the pitch he is sent to is the court he plays on: the street pitch's own patch (drawn only where there is no court)
  // lay outside the court's lot, on the road (report 20261219075920-9510bc: the pitch's point on HaRav Kook)
  // the ground's place is its gate's threshold on the forecourt (twelve metres out of it is Sheerit Israel's far pavement)
  if (pilot && H.stand && moves.ground) { const g = moves.ground.to; H.places = H.places.map(pl => pl.id === 'ground' ? {...pl, x: g.x, z: g.z} : pl) }
  if (pilot && H.court) { const c = centre(H.court.lot); H.places = H.places.map(pl => pl.id === 'pitch' ? {...pl, x: c.x, z: c.z} : pl) }
  if (H.cast) H.cast = H.cast.map(c => relocate(c,castEntry(c.id)?.at))
  if (H.fixtures) H.fixtures = H.fixtures.map(f => relocate(f,f.place))
  if (H.yardKids) H.yardKids = H.yardKids.map(k => shifted(k, off('school').x, off('school').z))

  /* the lots the rooms stand on: the real buildings there give way */
  const lots: Rect[] = [H.home ? {x0: Math.min(...Object.values(H.home.rooms).map(r => r.x0)) - 1, x1: Math.max(...Object.values(H.home.rooms).map(r => r.x1)) + 1, z0: Math.min(...Object.values(H.home.rooms).map(r => r.z0)) - 1, z1: Math.max(...Object.values(H.home.rooms).map(r => r.z1)) + 1} : null,
    H.yard?.lot, H.court?.lot, H.hall?.lot, H.shops?.club.lot, H.shops?.fanlife.lot, ...Object.values(H.venues ?? {}).map(v => v?.lot),
    ...(H.stand && !pilotWall ? [{x0: Math.min(H.stand.pitch.x0, H.stand.far.x0) - 12, x1: Math.max(H.stand.pitch.x1) + 12, z0: H.stand.far.z0 - H.stand.far.rows * H.stand.far.depth - 6, z1: H.stand.wallZ + 2}] : []),
    // the ground stands on its own outline, so its streets run whole past it (groundPlot.ts)
    ...(H.stand && pilotWall ? groundLots(pilotWall, standFloor(H.stand).map(r => ({x0: r.x0 - 1, x1: r.x1 + 1, z0: r.z0 - 1, z1: Math.min(r.z1, H.stand!.wallZ)}))) : [])].filter((r): r is Rect => !!r)

  if(pilot){ prepareFronts(d,[...lots,...walkSegs.flatMap(([a,b])=>{ const n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/2)); return Array.from({length:n+1},(_,i)=>{ const x=a.x+(b.x-a.x)*i/n,z=a.z+(b.z-a.z)*i/n; return {x0:x-1.4,x1:x+1.4,z0:z-1.4,z1:z+1.4} }) })]); prepareNature(d); addSolids(d, trunkSolids(streetTrees(d, lots))); prepareOpen(d, lots) }
  /* the level's own lists: the made-up streets go, the rest moves with its room */
  const sideW = 7, streetArea = (a: Rect) => (a.z1 - a.z0) > 150 || ((a.x1 - a.x0) > 60 && (a.z1 - a.z0) <= sideW * 2 + 0.5)
  const areas = pilot ? [
    ...(H.stand?standFloor(H.stand):[]),...(H.home?.floor??[]),...(H.yard?.floor??[]),
    ...(H.court?[H.court.floor]:[]),...(H.hall?.floor??[]),
    ...(H.shops?.club.floor??[]),...(H.shops?.fanlife.floor??[]),
    ...Object.values(H.venues??{}).flatMap(v=>v?.floor??[])
  ] : base.areas.filter(a => !streetArea(a)).map(a => byNearest(a, centre(a)))
  const near = (p: V, r = 26) => Object.values(moves).some(m => Math.hypot(m.from.x - p.x, m.from.z - p.z) < r)
  const standers = base.standers.filter(s => s.cast || s.work || near(s, 30) || (hood.stand && s.z < hood.stand.wallZ + 12)).map(s => relocate(s,s.cast?castEntry(s.cast.id)?.at:hood.yardKids?.includes(s)?'school':undefined))
  const steps = base.steps.map(s => byNearest(s, s)), pickups = base.pickups.map(p => byNearest(p, p))
  const solids=new Map<string,string>()
  const rectKey=(a:Rect)=>[a.x0,a.x1,a.z0,a.z1].join('/')
  if(pilot){
    for(const [id,v] of Object.entries(hood.venues??{})) if(v) for(const b of solidThings(v)) solids.set(rectKey(b),id)
    for(const [id,s] of Object.entries(hood.shops??{})) for(const b of s.things) solids.set(rectKey(b),id+'-store')
  }
  const blocks = base.blocks.filter(b => b.kind !== 'bus').map(b => {
    const key=solids.get(rectKey(b))??roomOf(b.kind)
    if(!pilot || !moves[key])return byNearest(b,centre(b))
    const v=off(key)
    return shifted(b,v.x,v.z)
  })

  /* the real streets: walked, driven, lived on */
  const paths = districtPaths(d)
  // the short way from each moved room's door onto its real pavement (the plan keeps its own turn in round 1)
  for (const m of Object.values(moves)) paths.push({ax: m.to.x, az: m.to.z, bx: m.to.x, bz: m.to.z, r: 2.2})
  // Join each door to the actual pavement instead of leaving an isolated walkable disc.
  // a plan set back from its street: the walk from its own door to the pavement
  for (const [a, b] of walkSegs) paths.push({ax: a.x, az: a.z, bx: b.x, bz: b.z, r: 1.5})
  const settledRooms = new Set(Object.keys(settled).map(k => roomKey[k]))
  if (pilot) for (const room of d.rooms) {
    if (settledRooms.has(room.id)) continue
    const door=room.door,face=raw.rooms.find(q=>q.id===room.id)!.face
    const length=Math.hypot(face.x,face.z)
    if (length>0) paths.push({ax:door.x,az:door.z,bx:door.x+face.x*3/length,bz:door.z+face.z*3/length,r:1.55})
  }
  // the forecourt from the ground's pavement to its gate
  const gm = moves.ground; if (gm) paths.push({ax: gm.to.x, az: gm.to.z, bx: gm.to.x, bz: gm.to.z - 6, r: 3})
  // each stand gate's apron, from its threshold six metres out: walkable whatever else is cut or set round the ground (a
  // street cut at the stands, a plan settled beside its street), so both gates stay open from a street (review of PR 876)
  if (pilot) { const gg = districtGates(d); if (gg) for (const s of [gg.family, gg.ultras]) paths.push({ax: s.x, az: s.z, bx: s.x - Math.sin(s.ry) * 6, bz: s.z - Math.cos(s.ry) * 6, r: 2}) }
  // the court is open to its street along its whole front, and always joined to it (owner, 26.12.2026: "the entrance is almost all blocked")
  if (pilot && H.court) { const now = [...paths] /* (onPath keeps a book by the list: the list goes on growing) */, way = courtFront(H.court.lot, H.court.mouth, (x, z) => onPath(now, x, z), (x, z) => behindFront(d, x, z)); areas.push(...way.open); paths.push(...way.join) }
  const r = rng(seed ^ 0x51c17), cars: Car[] = [], walkers: Walker[] = []
  for (const s of d.streets) {
    const L = lengthOf(s.p)
    if (s.road > 0 && L > 45) {
      const n = Math.max(1, Math.round(L / (s.cls === 'primary' ? 70 : s.cls === 'secondary' ? 95 : 150)))
      for (const dir of s.oneway ? [1] : [1, -1]) {
        const pts = dir > 0 ? s.p : [...s.p].reverse(), ln = lane(offsetLine(pts, s.oneway ? 0 : s.road / 4))
        // one pace for a whole lane: cars in a lane never catch each other up and drive through one another
        const pace = (s.cls === 'residential' || s.cls === 'living' ? 4.5 : 7) + r() * 3.5
        for (let k = 0; k < n; k++) cars.push({path: ln, axis: 'z', lane: 0, dir: 1, v: pace, p0: (k + r() * 0.6) * (ln.cum[ln.cum.length - 1]! / n), span: [0, 0], len: 4.4, wid: 1.9, police: false, colour: Math.floor(r() * 8)})
      }
    }
    if (L > 30) {
      const clearLine = (pts: [number, number][]) => { if (!pilot) return true; let bad = 0, all = 0
        for (let i = 0; i + 1 < pts.length; i++) { const [ax, az] = pts[i]!, [bx, bz] = pts[i + 1]!, l = Math.hypot(bx - ax, bz - az); for (let t = 0; t < l; t += 3) { all++; if (behindFront(d, ax + (bx - ax) * t / l, az + (bz - az) * t / l)) bad++ } }
        return all > 0 && bad / all < 0.04 }
      const n = Math.min(pilot ? 7 : 6, Math.round(L / (athensCity(d.club) ? 45 : 55)) + (s.cls === 'pedestrian' ? (pilot ? 3 : 2) : 0))
      // a person walks where the pavement really is clear: its middle, else its kerb edge, else not on that side at all
      // (owner, 19.12.2026: "people walking through houses"; Athens' streets where the houses stand at the kerb)
      const sideLine = (sd: number) => { for (const o of [s.road / 2 + s.walk / 2, s.road / 2 + 0.55]) { const line = offsetLine(s.p, sd * o), pts = pilot ? pavementRun(d, line) : line; if (pts && clearLine(pts)) return pts } return null }
      const sides = {[1]: sideLine(1), [-1]: sideLine(-1)} as Record<number, [number, number][] | null>
      for (let k = 0; k < n; k++) { const want = r() < 0.5 ? -1 : 1, sd = sides[want] ? want : -want, pts = sides[sd]; if (!pts) continue; const ln = lane(pts); walkers.push({path: ln, x: 0, z0: r() * ln.cum[ln.cum.length - 1]! * 2, v: 1.1 + r() * 0.6, span: [0, 0], look: look(r, {kit: r() < 0.25, scarf: r() < 0.35})}) }
    }
  }
  const all = [...paths.map(c => ({x: c.ax, z: c.az})), ...lots.map(centre)]
  const bounds = {x0: Math.min(d.bounds.x0, ...all.map(p => p.x)) - 20, x1: Math.max(d.bounds.x1, ...all.map(p => p.x)) + 20, z0: Math.min(d.bounds.z0, ...lots.map(l => l.z0)) - 10, z1: Math.max(d.bounds.z1, ...all.map(p => p.z)) + 10}
  // he steps out of his own front door onto his real street; the walk ends at the ground's gate
  const hm = moves.home, start = hm ? {x: hm.to.x, z: hm.to.z} : base.start, goal = gm ? {...base.goal, x: gm.to.x, z: gm.to.z - 1} : base.goal

  // the same number of people, on the streets he walks (footfall.ts; a hand of its own: nothing else in the city moves)
  const rw = rng(seed ^ 0x2f007), folk = pilot && d.bus ? footfall(walkers, d.bus.line, path => ({path, x: 0, z0: rw() * path.cum[path.cum.length - 1]! * 2, v: 1.1 + rw() * 0.6, span: [0, 0], look: look(rw, {kit: rw() < 0.25, scarf: rw() < 0.35})})) : walkers
  const city:Level={...base, start, goal, bounds, areas, paths, cars, walkers: folk, standers, steps, pickups, blocks, crossings: [], side: 0, surges: [],
    length: Math.hypot(goal.x - start.x, goal.z - start.z), hood: {...H, city: {district: d, lots, ...(pilot ? {layout: CITY_LAYOUT} : {}), ...(moved.length ? {moved} : {})}}}
  if(pilot){
    // nobody stands inside a wall, a trunk or the void: a fan at the gate, a neighbour, a sticker (audit 18.12.2026)
    const land=<T extends V>(o:T):T=>{ const q=nearestOpen(city,o.x,o.z,10); return q && (q.x!==o.x||q.z!==o.z) ? {...o,x:q.x,z:q.z} : o }
    // and nobody waits on the asphalt or with a shoulder in the plaster (street audit, 23.12.2026): the nearest spot of the
    // pavement a body fits on, never inside the kiosk. Who sits, works or stands in a played plot has his own place
    const inLot=(x:number,z:number)=>lots.some(l=>x>l.x0-0.5&&x<l.x1+0.5&&z>l.z0-0.5&&z<l.z1+0.5), at=(x:number,z:number,r:number)=>({x,z,ry:0,hw:r,hl:r}), k=city.hood!.kiosk
    const amiss=(x:number,z:number)=>onRoad(d,x,z,0)||inWall(d.buildings,at(x,z,0.3))
    // nor inside another person: whoever is moved finds room between those who stand there already
    const taken:V[]=[], crowd=(x:number,z:number,r:number)=>taken.some(p=>Math.hypot(p.x-x,p.z-z)<r), here=<T extends V>(o:T):T=>{ taken.push({x:o.x,z:o.z}); return o }
    const stand=<T extends V>(o:T):T=>{ const q=land(o); if(inLot(q.x,q.z)||(!amiss(q.x,q.z)&&!crowd(q.x,q.z,0.4))) return here(q)
      for(let r=0.4;r<=24;r+=0.4) for(let i=0;i<16;i++){ const x=q.x+Math.cos(i*Math.PI/8)*r, z=q.z+Math.sin(i*Math.PI/8)*r
        if(!onRoad(d,x,z,0.25)&&!inWall(d.buildings,at(x,z,0.42))&&!inLot(x,z)&&Math.hypot(x-k.x,z-k.z)>1.7&&!crowd(x,z,0.6)&&openGround(city,x,z)) return here({...q,x,z}) }
      return here(q) }
    // the story's people first: each keeps his own solid body (a hidden stander at his very spot: hood/level.ts), and the
    // strangers find room round them
    const was=city.hood?.people??[], folk=was.map(stand), own=(s:V&{hidden?:boolean})=>s.hidden ? was.findIndex(p=>Math.hypot(p.x-s.x,p.z-s.z)<0.01) : -1
    if(city.hood) city.hood={...city.hood, people: folk}
    // whoever reads, writes or folds something in the road steps up onto the pavement, and what is in the hands comes along
    // (and so does the spot he is spoken to at)
    const withWork=(s:Stander):Stander=>{ const q=stand(s)
      if(city.hood?.cast) city.hood={...city.hood, cast: city.hood.cast.map(c=>Math.hypot(c.x-s.x,c.z-s.z)<0.01?{...c,x:q.x,z:q.z,...(c.work?{work:{...c.work,x:c.work.x+q.x-s.x,z:c.work.z+q.z-s.z}}:{})}:c)}
      return {...q,work:{...s.work!,x:s.work!.x+q.x-s.x,z:s.work!.z+q.z-s.z}} }
    city.standers=city.standers.map(s=>{ const i=own(s); return i>=0 ? {...s,x:folk[i]!.x,z:folk[i]!.z} : s.work && !s.sit && onRoad(d,s.x,s.z,0) ? withWork(s) : s.sit||s.work ? here(land(s)) : stand(s) }); city.pickups=city.pickups.map(land)
    // a named passer-by who made room is spoken to where he stands now
    if(city.hood?.cast) city.hood={...city.hood, cast: city.hood.cast.map(c=>{ const b=city.standers.find(s=>s.cast?.id===c.id); return b && (b.x!==c.x||b.z!==c.z) ? {...c,x:b.x,z:b.z,...(b.work&&c.work?{work:{...c.work,x:b.work.x,z:b.work.z}}:{})} : c })}
    // he steps out of his front door onto the pavement, never onto the asphalt (owner's report, 19.12.2026: "located in the
    // middle of the road, not a good spot")
    city.start=standSpot(city,city.start.x,city.start.z)
    // a shelter the built city leaves him unable to stand at (a line's last stop beside the ground's lot) is set again on
    // its side of the road where he can (GIS audit, 20.12.2026); the bus room's door goes with it
    if(d.bus?.shelters){ const shelterOk=(x:number,z:number)=>openGround(city,x,z) && !lots.some(l=>x>l.x0-0.5&&x<l.x1+0.5&&z>l.z0-0.5&&z<l.z1+0.5)
      const was=d.bus.shelters, bad=was.map((s,i)=>shelterOk(s.x,s.z)?-1:i).filter(i=>i>=0)
      if(bad.length){ placeShelters(d,shelterOk,bad)
        const room=d.rooms.find(r=>r.id==='bus'), now=d.bus.shelters!
        if(room) bad.forEach(i=>{ if(Math.hypot(room.door.x-was[i]!.x,room.door.z-was[i]!.z)<0.01) room.door={...room.door,x:now[i]!.x,z:now[i]!.z} }) } }
  }
  // the cafés' terraces and the beach (owner, 19.12.2026): seated people where the sim lets a body stand, the furniture
  // under them drawn from the same list (look/district.ts)
  { const trunks = streetTrees(d, lots) // a table stands between its chairs, 0.62 m ahead of each: no trunk in its reach
    const seats = streetSeats(d, {seed, open: (x, z) => openGround(city, x, z) && !onRoad(d, x, z, 0) && !trunks.some(t => Math.hypot(t.x - x, t.z - z) < 1.4)}), rs = rng(seed ^ 0x5ea7)
    // Dad's own table by his door: he sits down to it, and the solid body the sim knows with him
    const dad = city.hood?.people.find(p => p.id === 'dad'), tb = pilot && dad ? dadTable({dad, door: city.start, ok: (x, z) => openGround(city, x, z) && !city.standers.some(s => !(s.hidden && Math.hypot(s.x - dad.x, s.z - dad.z) < 0.01) && Math.hypot(s.x - x, s.z - z) < 0.7) && !trunks.some(t => Math.hypot(t.x - x, t.z - z) < 0.9) && !onRoad(d, x, z, 0.2)}) : null
    if (tb && dad) { const at = {x: tb.dad.x, z: tb.dad.z}, his = (q: V) => Math.hypot(q.x - dad.x, q.z - dad.z) < 0.01
      city.standers = city.standers.map(s => s.hidden && his(s) ? {...s, ...at} : s)
      city.hood = {...city.hood!, people: city.hood!.people.map(p => p === dad ? {...p, ...at, seat: tb.dad} : p)}
      const old = (o: {x: number; z: number; face: number}, sit: boolean): Stander => ({x: o.x, z: o.z, face: o.face, ...(sit ? {sit: true} : {}), role: 'fan', look: look(rs, {kit: false, scarf: false, cap: rs() < 0.4}), atHis: true})
      city.standers.push(old(tb.friend, true)); if (tb.watcher) city.standers.push(old(tb.watcher, false)) }
    for (const t of [...seats.cafes, ...seats.beach]) for (const q of t.seats) city.standers.push({x: q.x, z: q.z, face: q.face, sit: true, role: 'fan', look: look(rs, {kit: rs() < 0.12, scarf: false, cap: t.kind === 'beach' ? rs() < 0.5 : rs() < 0.15})})
    // the court's own people, at its edges, each doing something (courtFolk.ts)
    if (city.hood?.court) for (const q of courtFolk(city.hood.court)) city.standers.push({...q, role: 'fan', look: look(rs, {kit: rs() < 0.2, scarf: false, size: 1})})
    if (city.hood?.city) city.hood = {...city.hood, city: {...city.hood.city, seats: tb ? {...seats, cafes: [...seats.cafes, tb.terrace]} : seats}} }
  if(pilot){
    // Leave the prop at its authored location. Travel and mission targets use its accessible side.
    H.places.forEach(place=>{
      const landing=streetObject(city,place.x,place.z)??moves[place.id]?.to
      if(landing){place.x=landing.x;place.z=landing.z}
      // a place's own point (where the map marks it and the game says he has arrived) never on the asphalt (GIS audit)
      if(onRoad(d,place.x,place.z,0)){ const q=kerbside(d,place.x,place.z,12,0.4) ?? standSpot(city,place.x,place.z); place.x=q.x; place.z=q.z }
    })
  }
  // whoever was moved is a new body: the yard's children are read again from the people who really stand in this city
  // (they were kept as copies: drawn twice, and the ones on the pavement never went home)
  if (city.hood) city.hood = {...city.hood, yardKids: city.standers.filter(k => k.crew === 'yard'), crews: city.standers.filter(k => k.crew), /* where they stand in this city, not on the street it was laid from */ bodies: city.standers.filter(k => k.cast)}
  // and whoever walks does it on the clear part of his line: not through a wall, a fence or a parked thing, not once
  // (owner, 26.12.2026: "figures pass through walls and fences")
  if (pilot) { const clear = new Map<Lane, Lane | null>()
    city.walkers = city.walkers.flatMap(w => { if (!w.path) return [w]; if (!clear.has(w.path)) clear.set(w.path, clearRun(w.path, city.blocks, (x, z) => behindFront(d, x, z))); const path = clear.get(w.path); return path ? [path === w.path ? w : {...w, path}] : [] }) }
  return city
}
