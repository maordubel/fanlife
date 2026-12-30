/**
 * LIFE · the hood — WHAT HAPPENS IN THE HOUSE IS SEEN IN THE HOUSE (rule life-in-the-house). Pure.
 *
 * Dad sits at his table by the door and asks from there, so the first voice of a life was told on the pavement: the aerial, the
 * chair at the window, the hand that shakes, and not a radio in the picture (29.12.2026); and every film made for the flat
 * (`turns.ts → TURN_HOME`) was told instead of played. So the scene goes in when it goes in: once its game is over, or when its
 * turn has come, the boy and whoever asked are by the radio, and they walk out by the door like anybody.
 */
import {roomAt, radioIn, roomToStand, type HomePlan} from '../places/home'
import {wonRoom} from '../triumph'
import {TURN_FILMS, TURN_HOME} from '../turns'

type V = {x: number; z: number}
/** `near`: his own door is this close, or the scene is somewhere else today; `set`: how far from the radio he stands; `apart`: and the other one from him */
export const HOUSE = {near: 17, set: 2, apart: 1.3} as const
type Scene = {id: string; place: string; giver: string}

/** whose words are about a thing of the flat, though their film is written from a row: the photograph on the shelf, the table and the salt, his cupboard, the armchair and the set, the box he comes back with, two tickets on the table */
export const OF_THE_FLAT: readonly string[] = ['old-photo', 'm07-chalk', 'dads-cupboard', 'the-armchair', 'the-news', 'last-knock']
/** is this one of the scenes of the house: it is asked at home, and what turns in it was filmed among his own things */
export const houseScene = (m: Scene | null | undefined): boolean => !!m && m.place === 'home' && (TURN_HOME.includes(TURN_FILMS[m.id]!) || OF_THE_FLAT.includes(m.id))
/** and what is brought home is brought in: the batteries, and the scarf, to the radio that went quiet */
export const ENDS_INSIDE: readonly string[] = ['first-noise']

/** does it go in now: he is out on the pavement, and it is his own door. `end`: it is his father's last word of it */
export function goesIn(m: Scene | null | undefined, home: HomePlan | null | undefined, him: V, end = false): boolean {
  return (houseScene(m) || end && !!m && ENDS_INSIDE.includes(m.id)) && !!home && roomAt(home, him.x, him.z) === null && Math.hypot(home.door.x - him.x, home.door.z - him.z) <= HOUSE.near
}
/** a yes that is carried out there and then, with him: "On the chair. No shoes." is said on the pavement, and the next word is said by the radio. A way whose errand is his own home goes in with it: "on the shelf by the door, look" was looked at from the pavement. A way that sends him anywhere else leaves him in the street */
export const yesInside = (m: Scene | null | undefined, way: string): boolean => {
  const steps = (m as {approaches?: readonly {id: string; steps: readonly {do: string; who?: string; at?: string}[]}[]} | null | undefined)?.approaches?.find(a => a.id === way)?.steps ?? []
  return houseScene(m) && steps.length > 0 && steps.every(s => s.do === 'talk' && s.who === m!.giver || s.do === 'reach' && s.at === 'home')
}

/** what comes next is out in the street, by day or in the evening: the day that goes by meanwhile is seen there, and he is at his door in it */
export const outInto = (m: Scene | null | undefined, to: number): boolean => !!m && !houseScene(m) && to >= 6 * 60 && to < 22 * 60
/** he is in his room when the day has gone by, and it is his father or his mother who has something for him, about a thing of the house: they come in to him.
 *  (He stood by the radio for a whole evening with "Dad is looking for you" over his head, went out to be told about the radio, and was brought back in; played 29.12.2026) */
export const ownDoor = (m: Scene | null | undefined): boolean => houseScene(m) && (m!.giver === 'dad' || m!.giver === 'mum')

/** he is in already, and whoever asked has started for the door meanwhile: it is put to him by the two of them, not across a room */
export const calledBack = (m: Scene | null | undefined, home: HomePlan | null | undefined, him: V, who: V | null | undefined): boolean =>
  houseScene(m) && !!home && !!who && roomAt(home, him.x, him.z) !== null && Math.hypot(who.x - him.x, who.z - him.z) > 2 * HOUSE.apart

/** where the two of them are: by the radio, near each other, on floor, with nothing of the room between them, and from where what he has done there can be seen as well (triumph.ts → wonRoom); with no such place, simply by the radio */
export const byTheRadio = (home: HomePlan, open: (x: number, z: number) => boolean): Spot | null => search(home, open, (h, a) => wonRoom(h, a, 0, open) !== null) ?? search(home, open, () => true)
export type Spot = {hero: V & {heading: number}; at: V}
function search(home: HomePlan, open: (x: number, z: number) => boolean, seen: (hero: V, at: V) => boolean): Spot | null {
  const set = radioIn(home), r = home.rooms.living, ok = (x: number, z: number) => roomAt(home, x, z) === 'living' && open(x, z) && roomToStand(home, x, z)
  let best: Spot | null = null, least = Infinity
  for (let x = r.x0 + 0.3; x < r.x1; x += 0.2) for (let z = r.z0 + 0.3; z < r.z1; z += 0.2) { if (!ok(x, z)) continue
    for (let k = 0; k < 16; k++) { const a = k * Math.PI / 8, at = {x: x + Math.sin(a) * HOUSE.apart, z: z + Math.cos(a) * HOUSE.apart}
      if (!ok(at.x, at.z) || ![0.25, 0.5, 0.75].every(q => open(x + (at.x - x) * q, z + (at.z - z) * q))) continue
      // (the one who asked is the one over the set)
      const cost = Math.abs(Math.hypot(set.x - x, set.z - z) - HOUSE.set) + 0.6 * Math.hypot(set.x - at.x, set.z - at.z)
      if (cost < least && seen({x, z}, at)) { least = cost; best = {hero: {x, z, heading: a}, at} } } }
  return best
}
