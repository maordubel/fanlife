/**
 * LIFE · the open world — THE REST OF THE NEIGHBOURHOOD (GOLD bible §17 world atlas, §18 rooms and props). Every place
 * the bible adds to the hood is a building or a square he walks into with his own body, on the side streets:
 *   cafe · workshop · ticket office · club office · press desk · travel hub · his adult home · his business ·
 *   the training ground (dressing room and pitch) · the quiet square.
 * One engine builds them all from the bible's own data (`gold/interiors.json`: each room's footprint, atmosphere,
 * occupants and props): the room stands behind a front door on the pavement, every prop of the bible stands in it, solid
 * where it is furniture, and every prop is a SPOT he can use (its bible id kept). Nothing is invented on top: a prop
 * says what the bible says it is for. The shops have their own plan (`shop.ts`); home, kiosk, corner, school, pitch,
 * ground and hall were already in the street.
 * Pure: numbers only. The level lays the floors; `rush-render/look/venue.ts` builds them.
 */
import DATA from '../gold/interiors.json'
import FLATS from './flats.json'
import {dressRoom, type Stood} from './venueDress'
import {followLens, type FollowLens, type Offset, type Rect} from './lens'

export type VenueId = 'cafe' | 'workshop' | 'ticket' | 'office' | 'media' | 'station' | 'adult_home' | 'business' | 'training' | 'park' | /** the three flats he can leave home for (story/grownup.ts; rule life-grown-up) */ 'flat_cheap' | 'flat_average' | 'flat_luxury' | /** the tattoo artist's, open to him from sixteen (hood/ink.ts) */ 'tattoo'
export const VENUES: readonly VenueId[] = ['cafe', 'workshop', 'ticket', 'office', 'media', 'station', 'adult_home', 'business', 'training', 'park', 'flat_cheap', 'flat_average', 'flat_luxury', 'tattoo']
/** the three flats (rule life-grown-up), and the flat kind each stands for */
export const FLAT_VENUES = {cheap: 'flat_cheap', average: 'flat_average', luxury: 'flat_luxury'} as const satisfies Record<string, VenueId>
/** the squares out of doors: no roof, no front wall, a low fence and a gap for a gate */
const OPEN: ReadonlySet<string> = new Set(['park', 'Training pitch'])

export type BibleRoom = {place: string; room: string; w: number; d: number; atmosphere: string; occupants: string; props: {id: string; object: string; purpose: string}[]}
export const ROOMS: readonly BibleRoom[] = (DATA as {rooms: BibleRoom[]}).rooms
/** the flats are not the bible's: our own rooms in the same shape (places/flats.json) */
export const FLAT_ROOMS: readonly BibleRoom[] = (FLATS as {rooms: BibleRoom[]}).rooms
export const ALL_ROOMS: readonly BibleRoom[] = [...ROOMS, ...FLAT_ROOMS]
export const roomsOf = (place: string): BibleRoom[] => ALL_ROOMS.filter(r => r.place === place)

/** how a prop stands in the room: furniture he walks round, a thing on a table, something on a wall, something on the floor */
export type PropShape = 'table' | 'counter' | 'seat' | 'sofa' | 'tall' | 'bench' | 'wall' | 'small' | 'ball' | 'cones' | 'goal' | 'tree' | 'fountain' | 'path' | 'door' | 'window' | 'clock'
export function shapeOf(object: string): PropShape {
  const o = object.toLowerCase()
  if (/door|turnstile/.test(o)) return 'door'
  if (/window/.test(o)) return 'window'
  if (/clock/.test(o)) return 'clock'
  if (/tree/.test(o)) return 'tree'
  if (/fountain|water tap/.test(o)) return 'fountain'
  if (/^path$/.test(o)) return 'path'
  if (/ball/.test(o)) return 'ball'
  if (/cone/.test(o)) return 'cones'
  if (/goal/.test(o)) return 'goal'
  if (/sofa|double bed/.test(o)) return 'sofa'
  if (/bench/.test(o)) return 'bench'
  if (/chair|seat|stool/.test(o)) return 'seat'
  if (/counter|desk|table/.test(o)) return o === 'press desk' ? 'counter' : /counter/.test(o) ? 'counter' : 'table'
  if (/rack|locker|shelf|stock|wardrobe/.test(o)) return 'tall'
  if (/board|notice|sign|calendar|frame|photo|map|manifest|timetable|whiteboard|correction|noticeboard|price/.test(o)) return 'wall'
  return 'small'
}
const SOLID: ReadonlySet<PropShape> = new Set(['table', 'counter', 'sofa', 'tall', 'bench', 'tree', 'fountain', 'goal'])
const HEIGHT: Record<PropShape, number> = {table: 0.76, counter: 1.05, seat: 0.46, sofa: 0.85, tall: 1.9, bench: 0.45, wall: 0, small: 0.2, ball: 0.22, cones: 0.3, goal: 1.2, tree: 4, fountain: 0.9, path: 0, door: 0, window: 0, clock: 0}

export type VenueSpot = {id: string; object: string; purpose: string; room: string; shape: PropShape; x: number; z: number; r: number}
export type VenueThing = Rect & {id: string; shape: PropShape; h: number; face: number}
export type VenueRoom = Rect & {name: string; open: boolean; atmosphere: string; occupants: string}
export type VenuePlan = {
  id: VenueId
  lot: Rect
  frontZ: number; door: {x: number; z: number; w: number}; dir: 1 | -1
  rooms: VenueRoom[]
  floor: Rect[]
  /** every prop as it stands (solid ones are the level's blocks too) */ things: VenueThing[]
  spots: VenueSpot[]
  /** what the room is lived in with (venueDress.ts): no spot, solid where a body meets it */ dress: Stood[]
  /** where the bible's occupants stand, one each */ people: {x: number; z: number; face: number}[]
  ceiling: number
  y: number
  /** a room with a glass door to a balcony along its right side (picture: rush-render/look/ownFlat.ts) */ balcony: Balcony | null
  /** the furniture of a flat furnished as a home, and its balcony's walls and rail: solid, drawn by ownFlat.ts */ fitted: (Rect & {h: number})[]
}

/** `x0` is the wall between the room and the balcony, `open` the doorway in it, `x1` where the balcony ends (named as every rect's are, so a
 *  place that is moved onto its real street takes them along: under other names the wall was left behind, and stood before the lens) */
export type Balcony = {x0: number; x1: number; open: {z0: number; z1: number}; walls: Rect[]}
/** the two rented flats that are furnished as homes (owner, 30.12.2026): how deep the balcony is and where its door stands open,
 *  every piece of furniture by its footprint, and for each of the story's things its footprint and where he stands to use it.
 *  Metres of the room: across from its left wall, then from the street side. The same flat in every town. */
type Fit = {deep: number; rail: number; open: readonly [number, number]; solid: readonly (readonly [number, number, number, number, number])[]; use: Readonly<Record<string, readonly [number, number, number, number, number, number]>>}
export const FITTED: Partial<Record<VenueId, {room: string; fit: Fit}>> = {
  flat_luxury: {room: 'Living room', fit: {deep: 1.75, rail: 0.4, open: [2.35, 4.2],
    solid: [[0, 1.15, 4.92, 5.2, 2.2], [1.32, 2.12, 4.0, 4.78, 1], [0.86, 1.24, 4.44, 4.82, 0.4], [0.08, 0.62, 2.85, 3.35, 1], [0, 0.48, 1.72, 2.7, 0.9], [0, 0.46, 0.2, 1.56, 0.6], [1.5, 2.3, 0.08, 0.5, 1], [4.55, 5.1, 4.76, 5.14, 0.6], [6.2, 6.6, 0.1, 1.5, 0.6], [6.2, 6.6, 4.2, 5.1, 0.6]],
    use: {table: [0.02, 0.62, 3.5, 4.4, 1.2, 3.72], sofa: [4.3, 5.12, 0.3, 2.1, 3.75, 1.55], screen: [4.6, 5.05, 4.8, 5.1, 4.55, 3.95], lamp: [0.1, 0.4, 0.5, 0.8, 1.1, 0.95], 'photo frame': [0, 0.06, 1.8, 2.6, 1.15, 2.2], window: [6.6, 6.62, 2.4, 3.4, 5.95, 2.9]}}},
  flat_average: {room: 'Living room', fit: {deep: 1.35, rail: 0.36, open: [0.5, 1.75],
    solid: [[0, 0.6, 0.12, 1.42, 0.95], [0.3, 0.64, 2.28, 2.62, 0.8], [0.84, 1.18, 2.28, 2.62, 0.8], [1.16, 1.8, 3.02, 3.92, 0.45], [3.72, 4.02, 2.0, 3.0, 1.8], [3.62, 4.02, 3.1, 4.2, 0.7], [4.75, 5.0, 3.6, 4.2, 0.7]],
    use: {sofa: [0.02, 0.87, 2.76, 4.56, 2.25, 3.4], table: [0, 1.22, 1.58, 2.1, 1.85, 1.95], radio: [3.76, 4.0, 2.1, 2.5, 3.0, 2.4], calendar: [3.6, 4.0, 4.54, 4.6, 3.1, 3.85], window: [5.04, 5.06, 0.7, 1.7, 4.62, 1.15]}}},
}

export const VENUE = {gap: 1.2, wall: 0.16, ceiling: 3.2, y: 0.16, door: 1.6, margin: 0.7} as const

/**
 * A venue on a side-street lot: `x0` the near edge of the frontage, `frontZ` the front wall's line, `dir` which way it
 * runs from the street. Rooms of one place stand one behind the other (a dressing room, then the pitch behind it).
 */
// Metres from the left jamb wall and the street. The last two coordinates are the
// standing position, so neighbouring items sharing a desk still have distinct actions.
type Setting = readonly [number, number, number, number]
const settings: Partial<Record<VenueId, Record<string, Setting>>> = {
  cafe: {
    table:[1.65,2.4,2.81,2.35], chair:[1.65,3.18,2.45,3.28],
    newspaper:[1.22,2.4,1.22,1.46], radio:[5.5,4.32,5.5,3.36],
    tv:[3.5,4.5,3.5,3.55], counter:[5.5,4.32,4.83,3.36]
  },
  ticket: {
    window:[2,2.95,2,1.95], 'price board':[.75,2.95,.75,2],
    tray:[1.32,2.5,1.32,1.65],ticket:[2.68,2.5,2.68,1.65],'queue rail':[.88,1,.88,.53]
  },
  office: {
    ledger:[1.25,4.3,1.25,3.36],contract:[1.92,4.3,1.92,3.36],
    chairs:[2.75,4.12,2.75,3.2],whiteboard:[4.55,4.96,4.55,3.55],
    phone:[.58,4.3,.58,3.36],folder:[5.38,1.42,4.47,1.42]
  },
  media: {
    notes:[1.32,3.44,1.32,2.51],radio:[.63,3.44,.63,2.51],draft:[2,3.44,2,2.51],
    photo:[1.32,3.96,2.85,2.36],clock:[3.08,3.96,3.08,3], 'correction card':[4.13,3.96,4.13,3]
  },
  workshop: {
    table:[2.1,2.2,2.1,1.3],cloth:[1.66,2.2,1.4,1.3],pattern:[2.54,2.2,2.8,1.3],
    rack:[6.5,5.45,6.5,4.5],bin:[.55,3.75,1.45,3.75],
    'paint tray':[4,5.4,4,4.5],clips:[3.3,5.4,3.3,4.5]
  },
  business: {
    'stock rack':[1.45,5.48,1.45,4.45],counter:[6,3.8,6,2.84],ledger:[6.4,3.8,6.65,2.84],
    box:[2.64,5.36,2.64,4.44],notice:[6,5.95,6,4.83]
  },
  tattoo: {
    'tattoo bench':[2.9,3.3,2.9,2.35],'flash board':[1.1,4.96,1.1,4.05],table:[4.7,3.5,4.62,2.6]
  }
}

export function venuePlan(id: VenueId, x0: number, frontZ: number, dir: 1 | -1): VenuePlan {
  const list = roomsOf(id), W = Math.max(...list.map(r => r.w)) + 0.4
  let v = 0
  const rooms: VenueRoom[] = [], things: VenueThing[] = [], spots: VenueSpot[] = [], people: VenuePlan['people'] = [], asked: number[] = []
  const P = (u: number, vv: number) => ({x: x0 + u, z: frontZ + dir * vv})
  const R = (u0: number, u1: number, v0: number, v1: number): Rect => { const a = frontZ + dir * v0, b = frontZ + dir * v1; return {x0: x0 + u0, x1: x0 + u1, z0: Math.min(a, b), z1: Math.max(a, b)} }
  const inward = dir > 0 ? 0 : Math.PI
  let balcony: Balcony | null = null
  for (const room of list) {
    const u0 = (W - room.w) / 2, open = OPEN.has(room.place) || OPEN.has(room.room)
    const rr: VenueRoom = {...R(u0, u0 + room.w, v, v + room.d), name: room.room, open, atmosphere: room.atmosphere, occupants: room.occupants}
    rooms.push(rr)
    const home = FITTED[id]?.room === room.room ? FITTED[id]!.fit : null, at0 = u0, v0 = v
    const Q = (a: number, b: number, c: number, d: number) => R(at0 + a, at0 + b, v0 + c, v0 + d)
    if (home) { const w = room.w - home.deep, [a, b] = home.open, o = Q(w, w, a, b)
      balcony = {x0: rr.x0 + w, x1: rr.x1 - home.rail, open: {z0: o.z0, z1: o.z1}, walls: [Q(w - 0.07, w + 0.07, 0, a), Q(w - 0.07, w + 0.07, b, room.d), Q(room.w - home.rail, room.w, 0, room.d)]} }
    // the props round the room: along the back wall, then the two side walls, the front wall's corners; a door at the front
    const m = VENUE.margin, slots: {u: number; v: number; face: number}[] = []
    const n = room.props.length, back = Math.ceil(n / 3), side = Math.ceil((n - back) / 2)
    // (a room with another behind it keeps the middle of its back wall clear: that is the doorway through: survey, 16.12.2026)
    const through = rooms.length < list.length, gap = 2.2
    for (let i = 0; i < back; i++) {
      if (!through) { slots.push({u: u0 + m + ((room.w - 2 * m) * (i + 0.5)) / back, v: v + room.d - m, face: inward + Math.PI}); continue }
      const half = (room.w - 2 * m - gap) / 2, k = (i + 0.5) / back, left = k < 0.5, kk = left ? k * 2 : (k - 0.5) * 2
      slots.push({u: u0 + m + (left ? 0 : half + gap) + half * kk, v: v + room.d - m, face: inward + Math.PI})
    }
    for (let i = 0; i < side; i++) slots.push({u: u0 + m, v: v + 1.2 + ((room.d - 2.2) * (i + 0.5)) / side, face: Math.PI / 2})
    for (let i = 0; i < n - back - side; i++) slots.push({u: u0 + room.w - m, v: v + 1.2 + ((room.d - 2.2) * (i + 0.5)) / Math.max(1, n - back - side), face: -Math.PI / 2})
    room.props.forEach((p, i) => {
      const own = home?.use[p.object.toLowerCase()]
      if (own) { const [a, b, c, d, su, sv] = own, stand = P(at0 + su, v0 + sv), shape = shapeOf(p.object), left = a < room.w / 2
        things.push({...Q(a, b, c, d), id: p.id, shape, h: HEIGHT[shape], face: left ? Math.PI / 2 : -Math.PI / 2}); spots.push({id: p.id, object: p.object, purpose: p.purpose, room: room.room, shape, ...stand, r: 1.0}); return }
      const shape = shapeOf(p.object), setting = settings[id]?.[p.object.toLowerCase()]
      const s = setting ? {u:u0+setting[0], v:v+setting[1], face:shape==='window'||shape==='wall'||shape==='clock' ? inward : inward+Math.PI} : shape === 'door' ? {u: W / 2, v: v + 0.25, face: inward} : slots[i]!
      const at = P(s.u, s.v), big = shape === 'table' || shape === 'counter' ? [1.4, 0.8] : shape === 'sofa' ? [1.8, 0.8] : shape === 'tall' ? [1.2, 0.45] : shape === 'bench' ? [1.6, 0.45] : shape === 'tree' || shape === 'fountain' ? [1.0, 1.0] : shape === 'goal' ? [2.0, 0.6] : [0.5, 0.5]
      // a box along the wall it stands against: long side along the wall
      const along = Math.abs(Math.sin(s.face)) > 0.5, w = along ? big[1]! : big[0]!, dd = along ? big[0]! : big[1]!
      const desk = (id==='office' && p.object==='ledger') || (id==='media' && p.object==='notes')
      if(desk) things.push({x0:at.x-1.04,x1:at.x+1.04,z0:at.z-.38,z1:at.z+.38,id:p.id+'-surface',shape:'table',h:.76,face:s.face})
      // what hangs, hangs ON the wall: it stood up to half a metre in front of it (frames of 23.12.2026)
      const flat = shape === 'wall' || shape === 'window' || shape === 'clock', sideWall = !setting && Math.abs(Math.sin(s.face)) > 0.5
      const t = !flat || id === 'ticket' ? at : sideWall ? P(s.face > 0 ? u0 + 0.25 : u0 + room.w - 0.25, s.v) : P(s.u, v + room.d + (setting ? 0.19 : -0.25))
      things.push({x0: t.x - w / 2, x1: t.x + w / 2, z0: t.z - dd / 2, z1: t.z + dd / 2, id: p.id, shape, h: HEIGHT[shape], face: s.face})
      // he stands a step in front of it, toward the middle of the room
      const step = shape === 'door' ? 0 : 0.95, cx = (rr.x0 + rr.x1) / 2, cz = (rr.z0 + rr.z1) / 2, k = Math.hypot(cx - at.x, cz - at.z) || 1
      const approach = setting ? P(u0+setting[2],v+setting[3]) : null
      spots.push({id: p.id, object: p.object, purpose: p.purpose, room: room.room, shape, x: approach?.x ?? at.x + ((cx - at.x) / k) * step, z: approach?.z ?? at.z + ((cz - at.z) / k) * step, r: 1.0})
    })
    // the occupants: one person for each name the bible gives the room (at most three), standing off the props
    asked.push(room.occupants.split(/,| and /).map(s => s.trim()).filter(Boolean).slice(0, 3).length)
    v += room.d + (rooms.length < list.length ? 0.2 : 0)
  }
  const D = v
  const door = {...P(W / 2, 0), w: VENUE.door}
  const lot = R(0, W, 0, D + 0.3)
  const floor: Rect[] = [R(W / 2 - VENUE.door / 2 + 0.1, W / 2 + VENUE.door / 2 - 0.1, -0.9, 0.4), ...rooms.map(r => ({x0: r.x0, x1: r.x1, z0: r.z0, z1: r.z1}))]
  // the doorway between two rooms of one place (the dressing room's door onto the pitch)
  for (let i = 1; i < rooms.length; i++) { const a = rooms[i - 1]!, edge = dir > 0 ? a.z1 : a.z0; floor.push({x0: x0 + W / 2 - 0.8, x1: x0 + W / 2 + 0.8, z0: edge - 0.4, z1: edge + 0.4}) }
  // the ways that stay clear: in from the street, and through to the next room
  const cx = x0 + W / 2, ways: Rect[] = [{x0: cx - 0.7, x1: cx + 0.7, ...((a, b) => ({z0: Math.min(a, b), z1: Math.max(a, b)}))(frontZ - dir, frontZ + dir * 1.1)}]
  for (let i = 1; i < rooms.length; i++) { const a = rooms[i - 1]!, edge = dir > 0 ? a.z1 : a.z0; ways.push({x0: cx - 0.8, x1: cx + 0.8, z0: edge - 1.1, z1: edge + 1.1}) }
  const stood = things.filter(t => t.shape !== 'door' && t.shape !== 'wall' && t.shape !== 'window' && t.shape !== 'clock')
  const fit = FITTED[id]?.fit, r0 = rooms[0], fitted: (Rect & {h: number})[] = fit && r0 ? [...fit.solid.map(([a, b, c, d, h]) => ({x0: r0.x0 + a, x1: r0.x0 + b, z0: Math.min(frontZ + dir * c, frontZ + dir * d), z1: Math.max(frontZ + dir * c, frontZ + dir * d), h})), ...(balcony as Balcony | null)!.walls.map((q, i) => ({...q, h: i < 2 ? 2.4 : 1.05}))] : []
  if (balcony) { const b = balcony as Balcony; ways.push({x0: b.x0 - 0.7, x1: b.x0 + 0.7, z0: b.open.z0, z1: b.open.z1}) }
  const dress = rooms.flatMap(r => dressRoom(`${id}/${r.name}`, r, dir, [...stood, ...fitted], spots, ways))
  // each stands by something of the room, off the ways, off every spot he uses and off each other: three in a heap in the
  // middle hid the whole room from the lens (frames of 23.12.2026)
  const solid: Rect[] = [...stood, ...dress.flatMap(q => q.rect ? [q.rect] : [])]
  const off = (r: Rect, x: number, z: number) => Math.hypot(Math.max(r.x0 - x, 0, x - r.x1), Math.max(r.z0 - z, 0, z - r.z1))
  rooms.forEach((r, i) => {
    const mx = (r.x0 + r.x1) / 2, mz = (r.z0 + r.z1) / 2, here: {x: number; z: number}[] = []
    for (let k = 0; k < asked[i]!; k++) {
      let best: {x: number; z: number} | null = null, cost = Infinity
      for (let x = r.x0 + 0.5; x <= r.x1 - 0.5; x += 0.25) for (let z = r.z0 + 0.5; z <= r.z1 - 0.5; z += 0.25) {
        const near = Math.min(9, ...solid.map(q => off(q, x, z)))
        if (near < 0.38 || ways.some(w => off(w, x, z) < 0.2) || spots.some(q => Math.hypot(q.x - x, q.z - z) < 0.6)) continue
        const apart = Math.min(9, ...here.map(h => Math.hypot(h.x - x, h.z - z)))
        const c = Math.abs(near - 0.45) + Math.max(0, 2.2 - apart) * 1.6 + Math.max(0, 1.5 - Math.abs(x - mx)) * 1.2 + (dir * (z - mz) < 0 ? 0.5 : 0)
        if (c < cost) { cost = c; best = {x, z} }
      }
      if (!best) break
      here.push(best); people.push({...best, face: Math.atan2(mx - best.x, mz - best.z)})
    }
  })
  return {id, lot, frontZ, door, dir, rooms, floor, dress, things: things.filter(t => t.shape !== 'door'), spots, people, ceiling: VENUE.ceiling, y: VENUE.y, balcony, fitted}
}

const inside = (q: Rect, x: number, z: number) => x >= q.x0 && x <= q.x1 && z >= q.z0 && z <= q.z1
export const solidThings = (p: VenuePlan): (Rect & {h: number})[] => [...p.fitted, ...p.things.filter(t => SOLID.has(t.shape)), ...p.dress.flatMap(q => (q.rect ? [{...q.rect, h: q.h ?? 0.8}] : []))]
/** a place's front is a wall, and so are its two corners, and he goes in and out by its door (the real cities draw a front and
 *  leave the ground under it open): where he is held beside the door, on whichever side of the wall he is, or null */
/** from the street he is held farther out than from the room: the painted wall stands 17 cm before the line, and with his back against it the lens looked from inside the house (review, 25.12.2026) */
export const FRONT_HOLD = 0.3, STREET_HOLD = 0.55, SIDE_HOLD = 0.15, CORNER = 1.6
export function frontHeld(p: Pick<VenuePlan, 'door' | 'lot' | 'frontZ' | 'dir' | 'rooms'>, x: number, z: number): {x: number; z: number} | null {
  if (p.rooms[0]?.open) return null
  const deep = (z - p.frontZ) * p.dir, wide = deep <= 0 ? SIDE_HOLD : 0 // (from the street the wall is as wide as its corners' hold, or he slips in between the two)
  if (deep > -STREET_HOLD && deep < FRONT_HOLD && x >= p.lot.x0 - wide && x <= p.lot.x1 + wide && Math.abs(x - p.door.x) >= p.door.w / 2) return {x, z: p.frontZ + p.dir * (deep < 0 ? -STREET_HOLD : FRONT_HOLD)}
  if (deep > 0 && deep < CORNER) for (const at of [p.lot.x0, p.lot.x1]) if (Math.abs(x - at) < SIDE_HOLD) return {x: at + (x < at ? -SIDE_HOLD : SIDE_HOLD), z}
  return null
}
export const inVenue = (p: VenuePlan, x: number, z: number): boolean => inside(p.lot, x, z) && (p.dir > 0 ? z > p.frontZ : z < p.frontZ)
export const venueRoomAt = (p: VenuePlan, x: number, z: number): VenueRoom | null => (inVenue(p, x, z) ? p.rooms.find(r => inside(r, x, z)) ?? null : null)
export function venueUse(p: VenuePlan, x: number, z: number): VenueSpot | null {
  if (!inVenue(p, x, z)) return null
  let best: VenueSpot | null = null, bd = Infinity
  for (const s of p.spots) { if (s.shape === 'door') continue; const d = Math.hypot(s.x - x, s.z - z); if (d < s.r && d < bd) { best = s; bd = d } }
  return best
}
export const VENUE_LENS: Offset = {dx: 0.5, dy: 3.0, dz: 4.8, look: 1.25, fov: 62}
export function venueLens(p: VenuePlan, at: {x: number; z: number}, far = 1): FollowLens {
  const o = p.dir > 0 ? {...VENUE_LENS, dz: -VENUE_LENS.dz} : VENUE_LENS
  return followLens({x0: p.lot.x0 + 0.5, x1: p.lot.x1 - 0.5, z0: p.lot.z0 + 0.5, z1: p.lot.z1 - 0.5}, p.y, at, o, far)
}

/**
 * Where each place stands: on a side-street row (a crossing, a side, the row on the home side or the ground side),
 * near the main street first, never across another place's lot. The bible's districts lead the choice: the residential
 * places on the first street, the match corridor nearer the ground (bible §17 anchors).
 */
export type Site = {x0: number; frontZ: number; dir: 1 | -1}
export function venueSites(crossings: readonly number[], sideW: number, walk: number, side: number, taken: readonly Rect[]): Partial<Record<VenueId, Site>> {
  const [c1, c2, c3] = crossings as [number, number, number]
  // preferred street per place: c1 residential, c2 community and travel, c3 the match corridor
  const want: [VenueId, number, -1 | 1][] = [
    ['park', c1, 1], ['adult_home', c1, 1], ['business', c1, -1], ['workshop', c2, -1], ['media', c2, -1], ['station', c2, -1],
    ['cafe', c3, 1], ['ticket', c3, -1], ['office', c3, 1], ['training', c2, 1],
    // the flats: the room by the ground on the match corridor, the flat by the square on the first street, the one across town far out
    ['flat_cheap', c3, -1], ['flat_average', c1, -1], ['flat_luxury', c2, 1],
    // last of all, so nobody who stood before it moves
    ['tattoo', c3, 1],
  ]
  const out: Partial<Record<VenueId, Site>> = {}, used: Rect[] = [...taken]
  const hit = (a: Rect, b: Rect) => a.x0 < b.x1 - 0.05 && a.x1 > b.x0 + 0.05 && a.z0 < b.z1 - 0.05 && a.z1 > b.z0 + 0.05
  for (const [id, cz, xs] of want) {
    const probe = venuePlan(id, 0, 0, 1), W = probe.lot.x1 - probe.lot.x0, D = probe.lot.z1 - probe.lot.z0
    let placed: Site | null = null
    for (const street of [cz, c1, c2, c3]) {
      for (const sx of [xs, -xs] as const) for (const dir of [1, -1] as const) {
        const frontZ = street + dir * (sideW + 0.4)
        for (let x = walk + 11; x + W <= side - 0.5 && !placed; x += 2) {
          const x0 = sx > 0 ? x : -x - W, lot: Rect = {x0, x1: x0 + W, z0: Math.min(frontZ, frontZ + dir * D), z1: Math.max(frontZ, frontZ + dir * D)}
          if (!used.some(u => hit(u, lot))) placed = {x0, frontZ, dir}
        }
        if (placed) break
      }
      if (placed) break
    }
    if (placed) { out[id] = placed; const p = venuePlan(id, placed.x0, placed.frontZ, placed.dir); used.push(p.lot) }
  }
  return out
}
