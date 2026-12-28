/**
 * LIFE · the hood — a club track's stations as the hood's missions (pure; `tracks/types.ts`).
 *
 * A station becomes a side mission of the life, open only on its own club's track (`trackFlag`), at the age the track's
 * birth year gives him in that station's year, after the station before it (a track is lived in order). Every way ends
 * on the giver's last line (a station held at the barrier, `title-night.ts → HELD_STATIONS`, ends at its ground); the complication's answer is remembered (`track:<id>`), the Box keeps what the book says
 * stays, and the giver is a little closer for it.
 */
import {STAGES, type Approach, type Mission, type StageId} from '../types'
import type {Challenge} from '../challenge/table'
import type {Station, Track} from './types'
import {HELD_STATIONS} from '../title-night'

export const trackFlag = (club: string): string => `track:${club}`
export const stationId = (t: Pick<Track, 'key'>, s: Pick<Station, 'n'>): string => `${t.key}-${s.n}`
/** how old he is in a station: from the track's birth year, never younger than the life's first age */
export const stationAge = (t: Pick<Track, 'born'>, s: Pick<Station, 'year'>): number => Math.max(STAGES[0]!.ages[0], s.year - t.born)
const stageAt = (age: number): StageId => (STAGES.find(x => age >= x.ages[0] && age <= x.ages[1]) ?? STAGES[STAGES.length - 1]!).id

export function trackMissions(t: Track): Mission[] {
  return t.stations.map((s, i): Mission => {
    const id = stationId(t, s), /* (a station that closes with childhood never holds up the one after it) */ before = t.stations.slice(0, i).reverse().find(x => x.until === undefined), prev = before ? stationId(t, before) : null, who = s.giver[1], age = stationAge(t, s)
    // a night lived in the stand: a word written after the ground is reached is said there, by the one beside him (story/lived.ts)
    const meet: Record<string, string> = {}
    const ways = !s.lived ? s.ways : s.ways.map(w => { const g = w.stays ? -1 : w.steps.findIndex(x => x.do === 'reach' && x.at === s.place), after = g < 0 ? [] : w.steps.slice(g + 1)
      if (!after.length || !after.every(x => x.do === 'talk')) return w
      const first = after[0]!; meet[w.id] = first.do === 'talk' && first.say ? first.say : `story.s.${id}.${w.id}`
      return {...w, steps: w.steps.slice(0, g + 1)} })
    const approaches: Approach[] = ways.map(w => ({id: w.id, ...(w.needs ? {needs: w.needs} : {}), ...(w.stays ? {stays: true as const} : {}), effects: [...(w.fx ?? []), {flag: `track:${id}:way`, v: w.id}],
      // a talk written with no line says the station's own line for that way
      // two people asked on one way: the second says it in his own words (`<way>.2`), never the first one's line again
      steps: w.steps.map((st, i) => st.do === 'talk' && !st.say ? {...st, say: `story.s.${id}.${w.id}${w.steps.slice(0, i).some(x => x.do === 'talk') ? '.2' : ''}`} : st)}))
    return {
      id, kind: 'side', stage: stageAt(age), age, giver: who, place: s.place, day: s.day,
      needs: {has: [trackFlag(t.club), ...[...new Set([prev, s.after ? stationId(t, {n: s.after}) : null])].flatMap(x => x ? [`story:done:${x}`] : [])]},
      approaches,
      complication: {choices: s.choices.map(c => ({id: c, effects: [{flag: `track:${id}`, v: c}]}))},
      // a station held at the barrier to the whistle ends at its ground (the live match follows), not with a word at home
      converge: HELD_STATIONS.has(id) || s.lived?.end === 'stand' ? {do: 'reach', at: s.place} : {do: 'talk', who, say: `story.s.${id}.end`},
      aftermath: [...(s.keep ? [{keep: s.keep}] : []), ...(s.flags ?? []).map(f => ({flag: f})), {bond: who, n: 1}, {flag: `track:${id}:where`, v: s.where}],
      ...(s.lived ? {lived: {...s.lived, ...(Object.keys(meet).length ? {meet} : {})}, ...(s.lived.turn === 'whistle' ? {turnAtWhistle: true as const} : {})} : {}),
      template: null, episode: null, ...(s.turnAfterGame ? {turnAfterGame: true as const} : {}), ...(s.until === undefined ? {} : {until: s.until}),
      fail: s.fail === 'none' ? {kind: 'none', words: ''} : {kind: s.fail, words: `story.miss.${id}`, hint: `story.miss.${id}.hint`},
    }
  })
}

/** the ways that play as a challenge, by `mission/way` (merged into `challenge/table.ts`) */
export function trackChallenges(t: Track): Record<string, Challenge> {
  const out: Record<string, Challenge> = {}
  for (const s of t.stations) for (const w of s.ways) if (w.challenge) out[`${stationId(t, s)}/${w.id}`] = w.challenge
  return out
}
