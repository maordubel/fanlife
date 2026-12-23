/**
 * LIFE · the hood — THE WALL, on every club's track (owner, 1.12.2026 16:02): before a big night, a wall on the way to the
 * ground, and a piece sprayed on it as the real act (`lib/life/hood/spray.ts`, `SprayWall.tsx`). One per track, after the
 * station whose big night it stands before; open only on that club. The piece stays on the wall (a decal kept with the life)
 * and the street reacts to it. Its fail is soft: the paint ran out before the outline was up.
 */
import type {Mission} from '../types'
import {get, go, type Track} from './types'
import {careful, t} from './kit'
import {stationAge, stationId, trackFlag} from './build'
import {STAGES, type StageId} from '../types'

/** the wall stands at the corner on the way to the ground */
export const WALL_PLACE = 'corner' as const
/** by track: the station it comes after, and the year of the night it is sprayed for */
export const WALLS: Readonly<Record<string, {after: string; year: number}>> = {
  oly: {after: 'unfold', year: 2024}, hpt: {after: 'scarf', year: 1992}, aek: {after: 'other-room', year: 1977}, pao: {after: 'circle', year: 1987},
  ata: {after: 'dont-throw', year: 2024}, cel: {after: 'two-names', year: 2003}, stp: {after: 'black-card', year: 2024}, par: {after: 'empty-side', year: 1966},
  fen: {after: 'side-a', year: 2008}, raj: {after: 'stamp', year: 2013}, zri: {after: 'which-cup', year: 2023}, hta: {after: 'cup-stall', year: 1999},
}
export const wallId = (key: string): string => `${key}-wall`
/** the wall of the teens (`teen.ts`), sprayed for the end behind the goal: the same corner, the same paint */
export const TEEN_WALL = 'the-wall'
const SPRAY_MISSIONS: ReadonlySet<string> = new Set([...Object.keys(WALLS).map(wallId), TEEN_WALL])
/** a mission whose piece is sprayed at the corner. By name, never by how the id ends: `open-wall`, `m11-wall` and
 *  `home-red-wall` are other walls, with games of their own (mini-games wave 0, 23.12.2026). */
export const isSprayWall = (mission: string): boolean => SPRAY_MISSIONS.has(mission)
export const sprayedFlag = (mission: string): string => `spray:${mission}`
export const decalFlag = (mission: string): string => `spray:decal:${mission}`
const stageAt = (age: number): StageId => (STAGES.find(x => age >= x.ages[0] && age <= x.ages[1]) ?? STAGES[STAGES.length - 1]!).id

export function wallMission(tr: Track): Mission | null {
  const w = WALLS[tr.key]
  if (!w) return null
  const id = wallId(tr.key), age = stationAge(tr, {year: w.year})
  return {
    id, kind: 'side', stage: stageAt(age), age, giver: 'mate', place: WALL_PLACE, day: 'any',
    needs: {has: [trackFlag(tr.club), `story:done:${stationId(tr, {n: w.after})}`]},
    approaches: [
      {id: 'cans', steps: [get('kiosk', 'paint', 2), go(WALL_PLACE)], effects: [{flag: `track:${id}:way`, v: 'cans'}]},
      {id: 'with-friend', steps: [t('mate'), go(WALL_PLACE)].map(s => s.do === 'talk' ? {...s, say: `story.s.${id}.with-friend`} : s), effects: [{flag: `track:${id}:way`, v: 'with-friend'}]},
    ],
    complication: {choices: [{id: 'sign-with-a-shape', effects: [{flag: `track:${id}`, v: 'shape'}]}, {id: 'leave-it-bare', effects: [{flag: `track:${id}`, v: 'bare'}]}]},
    converge: {do: 'talk', who: 'mate', say: `story.s.${id}.end`},
    aftermath: [{keep: 'the-wall-piece'}, {bond: 'mate', n: 1}],
    template: null, episode: null,
    fail: {kind: 'soft', words: 'story.miss.wall', hint: 'story.miss.wall.hint'},
  }
}
/** the cans are carried (no running with them): the soft slip the piece can end in is the paint running out */
export const wallChallenges = (tr: Track) => WALLS[tr.key] ? {[`${wallId(tr.key)}/cans`]: careful(3), [`${wallId(tr.key)}/with-friend`]: careful(3)} : {}

/** he has just reached `place`: does the wall open now (a wall mission is open and its piece not yet sprayed)? */
export function wallDue(o: {place: string | null; open: string | null; flags: Readonly<Record<string, unknown>>}): boolean {
  return o.place === WALL_PLACE && !!o.open && isSprayWall(o.open) && !o.flags[sprayedFlag(o.open)]
}
