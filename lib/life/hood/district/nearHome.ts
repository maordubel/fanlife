/**
 * LIFE · the hood — A CHILDHOOD IS A FEW STREETS (owner, 25.12.2026: "Ofir must not be 500 metres from the boy's home in
 * the second mission; everything very near in childhood, an easy walk that does not confuse").
 *
 * The survey put each room at the nearest mapped place of its kind on the way to the ground: the mate's corner stood 534
 * walked metres from the door in Tel Aviv, the court 591, the Athens school 748. The four places a childhood runs between
 * are set here instead, round his own door. Tel Aviv's court is a real one: the pitch mapped behind Tel Nordau School. The
 * others are ours by design, so they carry no real place's name. Points are in the district file's own metres.
 * The mate waits between his door and the kiosk (29.12.2026): the first errands go one way down the street, not to both its ends.
 */
import type {District, RoomId} from './build'

type Near = Partial<Record<RoomId, {x: number; z: number; /** the mapped place that stands there */ osm?: true}>>
export const NEAR_HOME: Readonly<Record<string, Near>> = {
  'hapoel-tel-aviv': {kiosk: {x: 18, z: -30}, corner: {x: 15, z: -14}, pitch: {x: -18, z: 117, osm: true}},
  panathinaikos: {kiosk: {x: 20, z: -2}, corner: {x: 17, z: -14}, pitch: {x: 7, z: 36}, school: {x: 60, z: -30}},
  'aek-athens': {kiosk: {x: -13.2, z: -28.2}, corner: {x: -2.2, z: -19.6}, pitch: {x: 53, z: 10}, school: {x: -28, z: -53}},
  olympiacos: {kiosk: {x: 17.4, z: 15.9}, corner: {x: 5.6, z: 14.4}, pitch: {x: 0.6, z: -27}, school: {x: 47.8, z: -1}},
}
/** the longest walk from his door to each of them, metres (held by tests/life-near-home.test.ts) */
export const NEAR_MAX: Readonly<Partial<Record<RoomId, number>>> = {kiosk: 60, corner: 35, pitch: 130, school: 180}

/** the district with its childhood round his door: `dx` is how far the file was moved (level.ts → centred) */
export function nearHome(d: District, dx = 0): District {
  const near = NEAR_HOME[d.club]; if (!near) return d
  return {...d, rooms: d.rooms.map(r => { const n = near[r.id]; if (!n) return r
    const p = {x: n.x + dx, z: n.z}
    return {...r, at: p, door: p, street: null, osm: null, name: null, basis: n.osm ? 'osm' as const : 'design' as const} })}
}
