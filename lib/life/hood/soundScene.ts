/**
 * LIFE · the hood — what the street SOUNDS like (owner, 28.11.2026: "improve the sounds; the whole experience").
 *
 * Pure: what should be heard, from where he stands, the hour and the day. `components/clubs/life/sound.ts` plays it from
 * the recordings the game already owns (public/life/sfx). Three layers:
 *   - the street's own air, by the hour: a day street, a dusk street (quieter deep in the night);
 *   - the ground: on a matchday evening the crowd is heard long before the stand is seen, and it grows with every step
 *     toward it, the way a boy first learns where the ground is;
 *   - his own steps, at the pace he moves.
 * Behind a menu the world is turned down, never off: he is still standing in it.
 */
import {isDark, lightAt, wrapDay} from './daylight'
import {callsAt, cityOf} from './city'
import {groundFull} from './groundDay'
import {TOWN_PEOPLE, type LifeTown} from '@/lib/life/flowArtSpec'

export type SoundScene = {street: {name: string; level: number}; ground: {name: string; level: number} | null; /** the full ground, heard only at the gate and inside: the owner's own ground recording over the far crowd */ stand: {name: string; level: number} | null; /** seconds between his footfalls, or 0 when he stands */ stepEvery: number
  /** the room's own tone under everything when he is inside (null outside: the street is the air) */ room: {name: string; level: number} | null
  /** what his feet are on: the footstep set (`step-<floor>-1..3`, public/life/sfx) */ floor: Floor}

/* ───────────── room tone and the floor under his feet (workplan 19.12.2026 item 16) ───────────── */

/** the kinds of place the ear tells apart: the flat's four rooms, the school's two, the venues behind a door, the open */
export type RoomKind = 'street' | 'home-hall' | 'living' | 'kitchen' | 'bedroom' | 'corridor' | 'class' | 'yard' | 'kiosk' | 'shop' | 'cafe' | 'workshop' | 'office' | 'station' | 'club-hall' | 'stand' | 'tunnel' | 'park' | 'beach'
/** what a foot lands on: five sets (`step-<floor>-1..3`), each heard only once the owner has recorded it (see `audible`) */
export type Floor = 'asphalt' | 'tile' | 'wood' | 'concrete' | 'sand'
export const FLOORS: readonly Floor[] = ['asphalt', 'tile', 'wood', 'concrete', 'sand']

/**
 * Only what Maor recorded makes a sound (tests/life-audio.test.ts, "רק מה שמאור הקליט"): a room tone or a footstep is
 * played only when `public/life/sfx/manifest.json` lists it with a `maor-*` source. Until then the mapping below is data
 * and the room and the steps are silent; the street, the crowd and the park (his recordings) are what is heard.
 */
export function audible(name: string | null | undefined, recorded: ReadonlySet<string>): string | null {
  return name && recorded.has(name) ? name : null
}
/** the recorded names from the sfx manifest: the keys whose source starts with `maor-` */
export function recordedOf(manifest: Readonly<Record<string, {source?: string}>> | null | undefined): Set<string> {
  return new Set(Object.entries(manifest ?? {}).filter(([, v]) => /^maor-/.test(v?.source ?? '')).map(([k]) => k))
}
/** what he would need to record for every room and floor to be heard (the list in the PR, held by the test) */
export function recordingsWanted(recorded: ReadonlySet<string>): string[] {
  const want = new Set<string>()
  for (const f of FLOORS) for (const n of [1, 2, 3]) want.add(`step-${f}-${n}`)
  for (const t of Object.values(ROOM_TONE)) if (t.name) want.add(t.name)
  return [...want].filter(k => !recorded.has(k)).sort()
}

/**
 * The room tone per kind: the loop it wants (public/life/sfx, `amb-*`; heard only once recorded), how loud it sits, and how much of the
 * street still comes in through the walls (1 outside, about a quarter behind a closed door). Outdoors there is no room
 * tone: the street, the ground and the city's air are the room. The levels sit under the cues and the voice, like the
 * street does (0.36 at its loudest).
 */
export const ROOM_TONE: Readonly<Record<RoomKind, {name: string | null; level: number; street: number; indoor?: true}>> = {
  street: {name: null, level: 0, street: 1},
  yard: {name: null, level: 0, street: 0.8},
  kiosk: {name: null, level: 0, street: 0.9},
  stand: {name: null, level: 0, street: 0.6},
  beach: {name: null, level: 0, street: 0.35},
  park: {name: 'amb-park', level: 0.22, street: 0.5},
  'home-hall': {name: 'amb-room', level: 0.16, street: 0.3, indoor: true},
  living: {name: 'amb-room', level: 0.2, street: 0.28, indoor: true},
  kitchen: {name: 'amb-kitchen', level: 0.26, street: 0.25, indoor: true},
  bedroom: {name: 'amb-room', level: 0.22, street: 0.22, indoor: true},
  corridor: {name: 'amb-hall', level: 0.22, street: 0.3, indoor: true},
  class: {name: 'amb-classroom', level: 0.26, street: 0.22, indoor: true},
  shop: {name: 'amb-room', level: 0.18, street: 0.35, indoor: true},
  cafe: {name: 'amb-kitchen', level: 0.2, street: 0.4, indoor: true},
  workshop: {name: 'amb-hall', level: 0.24, street: 0.3, indoor: true},
  office: {name: 'amb-room', level: 0.16, street: 0.25, indoor: true},
  station: {name: 'amb-station', level: 0.3, street: 0.5, indoor: true},
  'club-hall': {name: 'amb-hall', level: 0.28, street: 0.25, indoor: true},
  tunnel: {name: 'amb-tunnel', level: 0.3, street: 0.2, indoor: true},
}

/** the venues behind a door (HoodHost's INDOOR place ids, places/*) as the ear hears them */
const PLACE_ROOM: Readonly<Record<string, RoomKind>> = {
  'club-store': 'shop', 'fanlife-store': 'shop', business: 'shop', cafe: 'cafe', workshop: 'workshop', ticket: 'office', office: 'office',
  media: 'office', station: 'station', hall: 'club-hall', kiosk: 'kiosk', adult_home: 'living', flat_cheap: 'living', flat_average: 'living', flat_luxury: 'living', tattoo: 'office',
}
const HOME_ROOM: Readonly<Record<string, RoomKind>> = {hall: 'home-hall', living: 'living', kitchen: 'kitchen', room: 'bedroom'}

/** where he stands, as the ear hears it: a room of the flat or the school first, then the stand, a venue, the green, the street */
export function roomKind(o: {/** places/home.ts roomAt */ home?: string | null; /** places/school.ts schoolRoomAt */ school?: string | null; yard?: boolean; stand?: boolean; tunnel?: boolean; /** the place he is at (run events) */ place?: string | null; /** the district's green under him */ green?: 'beach' | 'park' | null}): RoomKind {
  if (o.home && HOME_ROOM[o.home]) return HOME_ROOM[o.home]!
  if (o.school === 'class') return 'class'
  if (o.school === 'corridor') return 'corridor'
  if (o.tunnel) return 'tunnel'
  if (o.stand) return 'stand'
  if (o.yard) return 'yard'
  if (o.place && PLACE_ROOM[o.place]) return PLACE_ROOM[o.place]!
  if (o.green === 'beach') return 'beach'
  if (o.green === 'park') return 'park'
  return 'street'
}

/**
 * The floor: the street is asphalt, the terrace and the tunnel are poured concrete, the beach is sand. A Mediterranean or a
 * North African flat is tiled through (terrazzo and ceramic, every room); a northern town's flat has wooden floors in its
 * rooms and tile in the kitchen. A sports hall is boards; a school, a shop and a station are tile; the club's workshop is
 * concrete. A park's paths are trodden earth, closest to the sand set.
 */
export function floorOf(k: RoomKind, town?: LifeTown | null): Floor {
  const north = town ? TOWN_PEOPLE[town] === 'north' : false
  switch (k) {
    case 'street': case 'kiosk': case 'yard': return 'asphalt'
    case 'stand': case 'tunnel': case 'workshop': return 'concrete'
    case 'beach': case 'park': return 'sand'
    case 'club-hall': return 'wood'
    case 'living': case 'bedroom': case 'home-hall': case 'office': return north ? 'wood' : 'tile'
    default: return 'tile'
  }
}

/** the district's green under a point (a beach or a park; the real district's `green`), with bounds cached per district */
type GreenPoly = {kind?: string; p: readonly {x: number; z: number}[]}
type GreenBox = {kind: 'beach' | 'park'; x0: number; x1: number; z0: number; z1: number; p: readonly {x: number; z: number}[]}
const greens = new WeakMap<object, GreenBox[]>()
export function greenAt(d: {green?: readonly GreenPoly[]} | null | undefined, x: number, z: number): 'beach' | 'park' | null {
  if (!d?.green?.length) return null
  let list = greens.get(d)
  if (!list) {
    list = d.green.filter(g => (g.kind === 'beach' || g.kind === 'park') && g.p.length >= 3).map(g => ({kind: g.kind as 'beach' | 'park', x0: Math.min(...g.p.map(q => q.x)), x1: Math.max(...g.p.map(q => q.x)), z0: Math.min(...g.p.map(q => q.z)), z1: Math.max(...g.p.map(q => q.z)), p: g.p}))
    greens.set(d, list)
  }
  for (const g of list) {
    if (x < g.x0 || x > g.x1 || z < g.z0 || z > g.z1) continue
    let inside = false
    for (let i = 0, j = g.p.length - 1; i < g.p.length; j = i++) { const a = g.p[j]!, c = g.p[i]!; if ((a.z > z) !== (c.z > z) && x < a.x + (z - a.z) * (c.x - a.x) / (c.z - a.z)) inside = !inside }
    if (inside) return g.kind
  }
  return null
}

const H = (h: number, m = 0) => h * 60 + m

export function soundScene(o: {clock: number; /** how far he is from the ground's gate, in metres */ toGround: number; matchday: boolean; /** a match is being played now */ live?: boolean; speed: number; sprinting: boolean; /** a panel is over the street */ covered: boolean; /** a conversation: the street steps back for the words */ talking: boolean; /** the room he is in (roomKind); absent: the street */ room?: RoomKind; /** on the way in to the stand: how much of the ground comes down the stairs to him (places/wayIn.ts wayOpen) */ way?: number; /** the town, for the flat's floors */ town?: LifeTown | null}): SoundScene {
  const m = wrapDay(o.clock), dark = isDark(m), lit = Math.min(1, lightAt(m).lit)
  const duck = o.covered ? 0.35 : o.talking ? 0.6 : 1
  // deep in the night the street is nearly asleep
  const late = m > H(22, 30) || m < H(5) ? 0.55 : 1
  const rk = o.room ?? 'street', rt = ROOM_TONE[rk]
  // inside, the street comes in through the walls, softer; the room's own tone sits under the cues
  // (owner, 26.12.2026: "a whoosh-whoosh that never stops". The two street loops are made, not recorded: nine seconds that
  //  swell and sink again for ever. The street's air is the owner's own recording, even from end to end, softer in the dark)
  const night = dark || lit > 0.4, street = {name: 'amb-park', level: (night ? 0.14 : 0.2) * duck * late * (rt.name === 'amb-park' ? 0 : rt.street)}
  const room = rt.name ? {name: rt.name, level: rt.level * duck} : null
  // the crowd gathers from the gold hour and is gone an hour and a half into the night
  const on = groundFull({matchday: o.matchday, clock: m, live: o.live})
  const near = Math.max(0, Math.min(1, 1 - o.toGround / 300))
  // behind walls the far crowd is dulled with the street (never below a whisper on a matchday evening)
  const ground = on ? {name: 'crowd-bed', level: Math.max(0.02, near ** 1.7 * 0.5 * (o.way ?? (rt.indoor ? Math.max(0.4, rt.street) : 1))) * duck} : null
  const stand = on && near > 0.8 ? {name: 'crowd-real-murmur', level: ((near - 0.8) / 0.2) ** 1.4 * 0.42 * (o.way ?? 1) * duck} : null
  const stepEvery = o.covered || o.talking || o.speed < 0.4 ? 0 : o.sprinting ? 0.27 : Math.max(0.34, Math.min(0.62, 0.74 / Math.max(1, o.speed)))
  return {street, ground, stand, stepEvery, room, floor: floorOf(rk, o.town)}
}

/**
 * The CITY's own air under the street (round 5; owner, 8.12.2026: "a neighbourhood that really recalls the city"): the
 * sea's wash where the city has a sea, the river where it has one, and now and then a call across it, each in its years
 * (`city/<club>.ts` sound): a ship's horn from the port, a tram's bell where trams run that year, church bells by day,
 * gulls by day. `sound.ts` synthesises them (no recording is fetched for them); `every` is the seconds between calls.
 */
export type CityAir = {bed: 'sea' | 'river' | null; level: number; calls: ('horn' | 'tram' | 'bells' | 'gulls')[]; every: number}
export function cityAir(o: {club: string | null | undefined; year: number | null | undefined; clock: number; covered: boolean; /** metres to the shore in the real district: the wash grows from far to near */ toSea?: number | null}): CityAir {
  const p = cityOf(o.club)
  if (!p) return {bed: null, level: 0, calls: [], every: 0}
  const m = wrapDay(o.clock), day = m >= H(7) && m <= H(20), awake = m >= H(6) || m < H(0, 30)
  const calls = callsAt(p, o.year).filter(k => (k === 'bells' || k === 'gulls' ? day : k === 'tram' ? awake : true))
  const sea = p.sound.bed === 'sea' ? (o.toSea != null ? 0.3 * Math.max(0, Math.min(1, 1 - o.toSea / 420)) : 0.16) : 0.1
  return {bed: p.sound.bed, level: sea * (o.covered ? 0.35 : 1), calls, every: o.covered ? 0 : 38}
}
