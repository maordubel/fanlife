/**
 * LIFE · the hood — HIS ROOM, AS IT GROWS WITH HIM (owner, 7.12.2026: "a feeling of belonging to the character"). Pure.
 *
 * The room says who he is before any card does: his name on the door in a child's letters, the family photograph on the
 * desk (Dad, Mum and him, drawn, never a face from the archive), and the club's things — the pennant over the bed in the
 * club's two colours from the first day, the scarf on the bedpost once it is his, the stubs he kept pinned on the wall
 * (one for every night he lived at the ground or kept a ticket of), more posters as he grows, fewer toys. The renderer
 * (`rush-render/look/room.ts`) draws exactly this list; nothing in it is a fact about the club.
 */
import type {StoryState} from './story/types'

export type RoomDress = {
  /** his name on the door (letters only, as the shell cleaned it) */ name: string
  /** the family photograph on the desk: always; from the teens it is joined by one of him and his mate */ photos: 1 | 2
  /** the pennant over the bed in the club's colours: always (it was Dad's) */ pennant: true
  /** the scarf on the bedpost: once he has it and it is not round his neck */ scarf: boolean
  /** the shirt on its hanger on the cupboard door: once it is his */ shirt: boolean
  /** stubs pinned on the wall by the bed, one for each night kept, at most twelve */ stubs: number
  /** posters on his walls: one at six, more as he grows, none taken down */ posters: number
  /** the toys on the floor: a ball and a car at six, the ball alone from ten, nothing from sixteen */ toys: 0 | 1 | 2
}

/** the keeps that are a night he was at or listened to: a stub on the wall each */
const NIGHT_KEEPS = new Set(['ticket', 'hug-ticket', 'two-slips', 'stub', 'away-ticket', 'programme', 'match-ticket', 'first-away'])
export const MAX_STUBS = 12

export function roomDress(s: Pick<StoryState, 'age' | 'keeps' | 'done'>, o: {name: string; /** the scarf is round his neck now */ wearing: boolean; /** the matchday chapters he has lived (ids), for the stubs */ nights: readonly string[]}): RoomDress {
  const kept = s.keeps.filter(k => NIGHT_KEEPS.has(k)).length
  const stubs = Math.min(MAX_STUBS, kept + o.nights.filter(id => s.done.includes(id)).length)
  return {
    name: o.name, photos: s.age >= 13 ? 2 : 1, pennant: true,
    scarf: s.keeps.includes('scarf') && !o.wearing, shirt: s.keeps.includes('shirt'),
    stubs, posters: Math.min(5, 1 + Math.floor(Math.max(0, s.age - 6) / 3)), toys: s.age >= 16 ? 0 : s.age >= 10 ? 1 : 2,
  }
}

/** the same room twice in a row is not built again */
export const roomKey = (d: RoomDress): string => [d.name, d.photos, d.scarf, d.shirt, d.stubs, d.posters, d.toys].join('|')
