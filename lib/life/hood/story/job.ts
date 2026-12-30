/**
 * LIFE · the hood — a story mission, handed to the hood as the job shape it already plays (`HoodJob`, `Step`, `Pickup`).
 *
 * The adapter invents no geometry: a talk step stands on the person, a reach step on the named place, a collect step
 * beside the place, all read from the level's own `hood` meta. The job's steps are APPENDED to the level's steps
 * (`from` points at the first), so the job already in the level keeps its own indexes.
 */
import {streetObject} from '../district/direction'
import type {Level, Pickup, Step} from '@/lib/life/rush/level'
import type {HoodJob, PersonId} from '../types'
import {stepsOf} from './director'
import {hallVisit} from '../places/hallStory'
import {filmAfter} from '../film'
import {WALK_IN_AT_GATE} from '../arrival'
import type {Mission, StoryStep} from './types'
import {HELD_STATIONS} from './title-night'
import {heistOf, NIGHT_PLACE, type HeistVersion} from './heist'
import {SLICES, type Slice} from './slice'
import {HIS_MATCH, ON_THE_GRASS} from './his-match'
import {saysIt} from './whose-line'

/** `HoodJob` with its approach: the job id is the mission id, the approach says which steps it plays */
export type StoryJob = HoodJob & {approach: string}
export type StoryJobPlan = {job: StoryJob; steps: Step[]; pickups: Pickup[]}

const BASE = {npc: null, cost: 0, hold: 0, group: 0, joins: false, leaves: false, reveals: false} as const

/**
 * A thing put down beside a place has to lie where he can walk: inside the walkable union, off the kiosk's box and a
 * pace clear of anybody standing there. The nearest such point to where it was meant to lie (the level's own rects only).
 */
export function walkableNear(level: Level, x: number, z: number): {x: number; z: number} {
  const local=streetObject(level,x,z)
  if(local) return local
  const m = 0.7
  if (!level.areas?.length) return {x, z}
  const free = (px: number, pz: number) => !(level.blocks ?? []).some(b => px > b.x0 - 0.5 && px < b.x1 + 0.5 && pz > b.z0 - 0.5 && pz < b.z1 + 0.5) && !(level.hood?.people ?? []).some(q => Math.hypot(q.x - px, q.z - pz) < 1.2)
  let best = {x, z}, bd = Infinity
  for (const a of level.areas) {
    const cx = Math.max(a.x0 + m, Math.min(a.x1 - m, x)), cz = Math.max(a.z0 + m, Math.min(a.z1 - m, z))
    for (const [dx, dz] of [[0, 0], [1.3, 0], [-1.3, 0], [0, 1.3], [0, -1.3], [1.3, 1.3], [-1.3, -1.3], [1.3, -1.3], [-1.3, 1.3]] as const) {
      const px = Math.max(a.x0 + m, Math.min(a.x1 - m, cx + dx)), pz = Math.max(a.z0 + m, Math.min(a.z1 - m, cz + dz))
      if (!free(px, pz)) continue
      const d = Math.hypot(px - x, pz - z)
      if (d < bd) { bd = d; best = {x: px, z: pz} }
    }
  }
  return best
}

/**
 * A matchday chapter that ends at the ground ends INSIDE it, at the barrier, when the ground has an inside
 * (`places/stand.ts`): kick-off and the night are what he came for. Not the chapters whose own film is the gate's
 * (the walk in with Dad, the same step, their first: those end at the gate, where their picture is taken), and not the
 * one that ends at a coach door. Given the way he took, not a way that stays where it is (no-ticket's radio: no ticket,
 * no gate; the night is lived on the kiosk's crate).
 */
const AT_THE_GATE: ReadonlySet<string> = new Set(['too-dear'])
export function endsInside(level: Level, m: Mission, approach?: string): boolean {
  return !!level.hood?.stand && holdsAtBarrier(m, approach)
}
/** the same, for any ground with an inside: the chapter is held at the barrier for the live match (no level needed) */
export function holdsAtBarrier(m: Pick<Mission, 'id' | 'kind' | 'day' | 'converge' | 'approaches' | 'lived'>, approach?: string): boolean {
  if ((m.kind !== 'main' && !HELD_STATIONS.has(m.id) && !m.lived) || m.day !== 'matchday' || AT_THE_GATE.has(m.id) || (filmAfter(m.id) && !WALK_IN_AT_GATE.has(m.id))) return false
  if (approach && m.approaches.find(a => a.id === approach)?.stays) return false
  if (m.lived) return true
  const c = m.converge
  return c.do === 'reach' && c.at === 'ground'
}
/**
 * The small chapters of the matchday (MD01–MD17, the two of the end's songs) happen IN the ground: the turnstile, the green, the
 * whistle, the tall hat right in front. Their ways ended at its gate, so what they ask was asked in the street, before he had
 * arrived (seen 28.12.2026: picture and text apart). Where the ground has an inside, the way goes up into the stand: the gate,
 * then what is asked there, then his place at the rail. No night is held for them (`holdsAtBarrier` is the chapter's own).
 */
export function climbs(m: Pick<Mission, 'id' | 'kind' | 'day' | 'place' | 'converge' | 'approaches'>, approach?: string): boolean {
  const c = m.converge
  return m.kind === 'side' && m.day === 'matchday' && m.place === 'ground' && /^(md\d\d|ul01|ul09)-/.test(m.id) && c?.do === 'reach' && c.at === 'ground' && !m.approaches.find(a => a.id === approach)?.stays
}
/** the piece of a match this way comes up into (story/slice.ts), or null: a way that leaves the ground, a moment of the gate, a night of the archive */
export const sliceOf = (m: Parameters<typeof climbs>[0] | null | undefined, approach?: string): Slice | null => (m && SLICES[m.id] && climbs(m, approach) ? SLICES[m.id]! : null)
/**
 * What is said in his ear in such a moment ("now look", "hold on to me when it goes in"), and by whom. It was said as he agreed to
 * go, at the door of the house, and the game of the stand opened there and then (seen 28.12.2026, the first of them played through):
 * it is said at the rail, in the match, and his game opens on it. Null: nobody has a word for him there.
 */
export const sliceLine = (m: Mission | null | undefined, approach: string): {who: PersonId; say: string} | null => {
  const t = m && sliceOf(m, approach) ? stepsOf(m, approach).find(s => s.do === 'talk') : null
  return t && t.do === 'talk' && t.say ? {who: t.who as PersonId, say: t.say} : null
}
/** where he stands at the barrier: in the way down from the tunnel, a body's width short of the rail */
export const barrierSpot = (level: Level): {x: number; z: number; r: number} | null => { const st = level.hood?.stand; return st ? {x: 0, z: st.walkway.z0 + 1.0, r: 1.5} : null }

/** the step that is a word with somebody of the cast book: the words name them (`{who}`) */
export const CAST_SAYS = 'story.o.talk.cast'
/** whose voice a step's line is; in the stand it is whoever is beside him there (sliceLine) */
export const voiceOf = (m: Mission, approach: string, who: string): string | null => (sliceOf(m, approach) ? null : saysIt(m, approach, who))
export const objectiveKey = (s: StoryStep): string => s.do === 'talk' ? `story.o.talk.${s.who}` : s.do === 'reach' ? `story.o.reach.${s.at}` : `story.o.collect.${s.item}`

/** the steps of a way as the night's version leaves him (heist.ts → NIGHT_PLACE): behind the kiosk's counter or at its
 *  radio, the walk ends at the kiosk; at the gate, at the ground and never through it; inside (or no version), as written */
export function stepsFor(m: Mission, approachId: string, version?: HeistVersion | null): {steps: readonly StoryStep[]; out: 'ground' | 'kiosk' | null} {
  const all = stepsOf(m, approachId), place = version && heistOf(m.id) ? NIGHT_PLACE[version] : 'barrier'
  if (place === 'barrier' || all.at(-1)?.do !== 'reach') return {steps: all, out: null}
  return {steps: place === 'kiosk' ? [...all.slice(0, -1), {do: 'reach', at: 'kiosk'}] : all, out: place}
}

export function toHoodJob(level: Level, m: Mission, approachId: string, version?: HeistVersion | null): StoryJobPlan {
  const hood = level.hood
  if (!hood) throw new Error('not a hood level')
  const from = level.steps.length
  const steps: Step[] = [], pickups: Pickup[] = []
  const {steps: all, out} = stepsFor(m, approachId, version), up = !out && climbs(m, approachId), inside = !out && (up || endsInside(level, m, approachId)) ? barrierSpot(level) : null
  const later = inside && !out && sliceOf(m, approachId) ? sliceLine(m, approachId)?.say : null
  all.forEach((s, i) => {
    if (later && s.do === 'talk' && s.say === later) return // (said at the rail: `sliceLine`)
    if (s.do === 'talk') {
      // (in the morning he plays himself everybody who speaks to him is on the grass: his-match.ts)
      const by = voiceOf(m, approachId, s.who), mid = HIS_MATCH.includes(m.id) ? hood.places.find(q => q.id === 'pitch') : null, off = ON_THE_GRASS[by ?? s.who]
      if (mid && off) { const q = walkableNear(level, mid.x + off.x, mid.z + off.z); steps.push({...BASE, kind: 'talk', x: q.x, z: q.z, r: 2.6, key: by ? `story.o.talk.${by}` : objectiveKey(s), say: s.say, who: s.who} as Step); return }
      // (whoever gave it says it, from where they stand; HoodHost sends them over to him: whose-line.ts)
      const own = by ? hood.cast?.find(c => c.id === by) : null
      if (own) { steps.push({...BASE, kind: 'talk', x: own.x, z: own.z, r: 2.6, key: CAST_SAYS, say: s.say, who: s.who} as Step); return }
      const p = hood.people.find(x => x.id === s.who)
      if (!p) throw new Error(`STORY_PERSON: ${s.who}`)
      steps.push({...BASE, kind: 'talk', x: p.x, z: p.z, r: p.r, key: objectiveKey(s), say: s.say, who: s.who} as Step)
      return
    }
    if (s.do === 'reach' && s.at === 'school' && hood.hall && hallVisit(m.id)) {
      const door = hood.hall.door
      steps.push({...BASE, kind: 'reach', x: door.x, z: door.z + .8, r: 2, key: 'hood.place.hall', say: null} as Step)
      return
    }
    const place = hood.places.find(x => x.id === s.at)
    if (!place) throw new Error(`STORY_PLACE: ${s.at}`)
    // (the gate is still a step of its own: the knot of people outside is a moment, and the walk in is not a minute of nothing)
    // a held station's ways, and some of the small chapters', already reach its ground: the last step is then only the barrier inside it (no second arrival)
    if (s.do === 'reach' && inside && i === all.length - 1 && (up || HELD_STATIONS.has(m.id) || !!m.lived) && all[i - 1]?.do === 'reach' && (all[i - 1] as {at: string}).at === s.at) { steps.push({...BASE, kind: 'reach', x: inside.x, z: inside.z, r: inside.r, key: 'story.o.reach.barrier', say: null} as Step); return }
    if (s.do === 'reach' && inside && i === all.length - 1) { steps.push({...BASE, kind: 'reach', x: place.x, z: place.z, r: Math.min(place.r, 4), key: objectiveKey(s), say: null} as Step, {...BASE, kind: 'reach', x: inside.x, z: inside.z, r: inside.r, key: 'story.o.reach.barrier', say: null} as Step); return }
    // (a night lived there and told at home: his place inside, the match, and then the way home: story/lived.ts)
    if (s.do === 'reach' && inside && m.lived?.end === 'home' && s.at === 'ground') { steps.push({...BASE, kind: 'reach', x: place.x, z: place.z, r: Math.min(place.r, 4), key: objectiveKey(s), say: null} as Step, {...BASE, kind: 'reach', x: inside.x, z: inside.z, r: inside.r, key: 'story.o.reach.barrier', say: null} as Step); return }
    if (s.do === 'reach') { steps.push({...BASE, kind: 'reach', x: place.x, z: place.z, r: Math.min(place.r, 4), key: objectiveKey(s), say: null} as Step); return }
    // the things lie a step apart beside the place, on the side its own steps have not used yet
    const n = s.n ?? 1, side = i % 2 ? 1 : -1
    // the kiosk's things lie on the open pavement in front of its counter, never in the gap behind its keeper
    const ox = s.at === 'kiosk' ? 3.4 : 0
    const c = walkableNear(level, place.x + ox, place.z + side * 2.2)
    steps.push({...BASE, kind: 'collect', x: c.x, z: c.z, r: 1.1, key: objectiveKey(s), say: null} as Step)
    for (let k = 0; k < n; k++) { const q = walkableNear(level, c.x + (k - (n - 1) / 2) * 1.4, c.z); pickups.push({x: q.x, z: q.z, kind: s.item, step: from + i}) }
  })
  const key = `story.m.${m.id}`
  return {job: {id: m.id, approach: approachId, giver: m.giver, from, steps: steps.length, titleKey: `${key}.title`, offerKey: `${key}.offer`, againKey: `${key}.again`, doneKey: `${key}.done`}, steps, pickups}
}
