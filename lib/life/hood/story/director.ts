/**
 * LIFE · the hood — the STORY DIRECTOR. Pure and deterministic: the same state and the same choices, the same life.
 *
 * What it guarantees (tests/life-story-director.test.ts walks seeded random lives for every core club):
 *   · `nextMissions` is NEVER empty — a chapter when one is ready, the small jobs around it, and the week's standing
 *     work when the next chapter waits for matchday or the written life has ended;
 *   · every mission keeps at least one approach open whatever the state, and main missions keep two;
 *   · whatever is chosen, the mission CONVERGES: it ends, its aftermath lands, the next one is offered;
 *   · the week walks to matchday (day 6) and starts again; a chapter moves the life on to its own age.
 * It never reads a club: the club arrives later, as a cast, a skin and (through `night.ts`) an archive night.
 */
import {isLead, isMonday, isPrep, leaves, nightEffects} from './heist'
import {HIS_MATCH} from './his-match'
import {behind, dayGoesOn, nextOfFirstDay} from './first-day'
import {MOVE_OUT, mustMove, weekLedger} from './grownup'
import {LIFE_MISSIONS, LIFE_SPINE, routeOf, standingFor} from './stages'
import {byOf, giverHere, STREET_GIVERS} from './givers'
import {CORE, expired, heldBy, isCore, isLocal, isOfAYear, isStation, OF_A_YEAR, tooSoon} from './order'
import {keptFlag, metFlag} from './title-night'
import {OWED} from './call'
import {mayPass} from './lived'
import {witnessOf} from './miss'
import {MATCHDAY, STAGES, type Approach, type Cond, type Effect, type Mission, type Offer, type StageId, type StoryEvent, type StoryState} from './types'
export type {StoryEvent, StoryState}

/** the whole written life, six to forty-eight (`stages.ts`): chapters, small jobs and the standing work of every stage */
export const MISSIONS: readonly Mission[] = LIFE_MISSIONS
/** the written life, slot after slot (a slot of two is a fork). Later stages join here as they are written. */
export const SPINE: readonly (readonly string[])[] = LIFE_SPINE
const BY_ID = new Map(MISSIONS.map(m => [m.id, m]))

export const missionById = (id: string): Mission | null => BY_ID.get(id) ?? null
export const doneFlag = (id: string) => `story:done:${id}`

export function newLife(): StoryState {
  return {v: 1, age: 6, week: 1, day: MATCHDAY, money: 0, rep: 0, flags: {}, bonds: {}, keeps: [], done: [], times: {}, open: null, route: 'family'}
}

export function holds(state: StoryState, c: Cond | undefined): boolean {
  if (!c) return true
  return (c.has ?? []).every(f => !!state.flags[f]) && (c.not ?? []).every(f => !state.flags[f]) && state.money >= (c.money ?? 0) && (!c.any?.length || c.any.some(f => !!state.flags[f])) && (!c.little || (!!state.flags['story:parent'] && state.flags['love:kids'] !== 'none'))
}

/** how many slots of the spine are behind him */
export function chapter(state: StoryState): number {
  // one past the last slot lived: a slot written later between two he has already lived is never put back in front of him (saves)
  let i = SPINE.length
  while (i > 0 && !SPINE[i - 1]!.some(id => state.done.includes(id))) i--
  return i
}

/** the written life is finished: every slot of the spine is behind him (free roam and the standing work go on) */
export const isFinished = (state: StoryState): boolean => chapter(state) >= SPINE.length

export const stageOf = (age: number): StageId => (STAGES.find(s => age >= s.ages[0] && age <= s.ages[1]) ?? STAGES[STAGES.length - 1]!).id

const openApproaches = (state: StoryState, m: Mission): Approach[] => m.approaches.filter(a => holds(state, a.needs))
const offer = (state: StoryState, m: Mission, why: Offer['why']): Offer => ({mission: m, approaches: openApproaches(state, m), why})

/** the chapter(s) the spine points at now, whether or not today is their day */
export function ahead(state: StoryState): Mission[] {
  const slot = SPINE[chapter(state)]
  return slot ? slot.map(id => BY_ID.get(id)!) : []
}

/** every club's own nights, in the order of his years (order.ts → isStation); only his own club's hold their needs */
const STATIONS: readonly Mission[] = MISSIONS.filter(isStation)
/** the next night of his own club he has not come to yet, if nothing but the years stands before it */
const nextStation = (state: StoryState): Mission | undefined => STATIONS.find(m => !state.done.includes(m.id) && holds(state, m.needs) && state.age <= (m.until ?? Infinity))

/** a small thing of this very year he has not lived yet, in the order it is written (order.ts → OF_A_YEAR): the year does not turn before it */
export const yearHolds = (state: StoryState): Mission | undefined => OF_A_YEAR.map(id => BY_ID.get(id)).find(m => !!m && m.age === state.age && !state.done.includes(m.id) && holds(state, m.needs) && !expired(state, m))

/** the age the life moves on to: the youngest of the next main chapter, the next shared chapter and the next night of his club not yet lived (null: nothing ahead) */
export function nextAge(state: StoryState): number | null {
  const ages = [ahead(state)[0]?.age, CORE.map(id => BY_ID.get(id)).find(m => m && !behind(state, m.id))?.age, ahead(state).length ? nextStation(state)?.age : undefined, yearHolds(state)?.age].filter((a): a is number => typeof a === 'number')
  return ages.length ? Math.min(...ages) : null
}

/** the chapter the life is walking toward now: a shared chapter of this age that is in front of him, else the next main one */
export function nextChapter(state: StoryState): Mission | null {
  const core = CORE.map(id => BY_ID.get(id)).find(m => m && !behind(state, m.id))
  const main = ahead(state)[0] ?? null
  return core && core.age <= state.age && core.age <= (main?.age ?? Infinity) && holds(state, core.needs) ? core : main
}

/** days until the chapter ahead can be played (0: today) */
export function waits(state: StoryState): number {
  const next = ahead(state)
  if (!next.length || next.some(m => m.day === 'any')) return 0
  return (MATCHDAY - state.day + 7) % 7
}

/** how many things he does with people he knows between one new face and the next */
const NEW_FACE = 1
const isStreetFour = (who: string): boolean => (STREET_GIVERS as readonly string[]).includes(who)

/**
 * What is in front of him now. Never empty:
 *   a mission he already accepted → only that one;
 *   a chapter ready today → it (both sides of a fork), with the side jobs that are open;
 *   the chapter waits for matchday, or the written life is over → side jobs and the standing work of the week.
 */
export function nextMissions(state: StoryState): Offer[] {
  if (state.open) { const m = BY_ID.get(state.open.id); if (m) return [offer(state, m, 'open')] }
  // his first day is one story, and nothing else is offered inside it (first-day.ts)
  { const m = BY_ID.get(nextOfFirstDay(state) ?? ''); if (m && holds(state, m.needs)) return [offer(state, m, 'side')] }
  // (order.ts) the next main chapter waits while a shared chapter of a younger age is in front of him; a small chapter of a stage behind him has closed
  // (heist.ts) a big night's prep is lived in its own week: offered only while its night is the chapter ahead, never after it
  const aheadIds = new Set(ahead(state).map(m => m.id))
  const inFront = (id: string) => SPINE.findIndex(s => s.includes(id)) >= chapter(state)
  const open = (m: Mission) => m.kind === 'side' && !behind(state, m.id) && m.age <= state.age && state.age <= (m.until ?? Infinity) && holds(state, m.needs) && !expired(state, m) && (!isPrep(m) || aheadIds.has(m.prep!)) && !tooSoon(m.id, state, inFront)
  const held = heldBy(state, ahead(state)[0] ?? null, id => { const m = BY_ID.get(id); return !!m && open(m) }, STATIONS) ?? (yearHolds(state) && ahead(state)[0]!.age > state.age ? yearHolds(state)!.id : null)
  // (a main chapter that needs something waits for it: the way home is walked only after the trip abroad with Dad)
  // (at 25 a life still in his parents' flat leaves before the next chapter: grownup.ts)
  const main: Offer[] = waits(state) === 0 && !held && !mustMove(state) ? ahead(state).filter(m => holds(state, m.needs)).map(m => offer(state, m, 'main')) : []
  // (at 25 the move out IS the chapter in front of him: it is offered as the main one, and the next waits behind it)
  if (mustMove(state)) { const mv = BY_ID.get(MOVE_OUT); if (mv) main.push(offer(state, mv, 'main')) }
  const open0 = MISSIONS.filter(open), core = open0.some(m => isCore(m.id))
  // one chapter at a time: the club's own chapter waits while a shared one is in front of him
  const sides = open0.filter(m => !(core && isLocal(m.id))).map(m => offer(state, m, 'side'))
  // the week's work of the stage he is living (a boy's papers round, a young man's shift)
  // (the one done least often first, so the week is never the same chore twice in a row)
  const standing = main.length ? [] : rotate(standingFor(state.age), state).map(m => offer(state, m, 'standing'))
  // the Monday after a big night comes first: the one he gave up for it is waiting (heist.ts)
  // the screenplay's shared chapters, then the club's own track, come first among the small jobs: its station is the story of that club (tracks/), never under the fold of a menu
  const track = (o: Offer) => o.mission.shared ? 0 : isOfAYear(o.mission.id) && o.mission.age === state.age ? 0.5 + OF_A_YEAR.indexOf(o.mission.id) / 100 : (o.mission.needs?.has ?? []).some(f => f.startsWith('track:')) ? 1 : 2
  // somebody he has never met goes before one he knows, among jobs of the same kind (rule life-they-come-themselves): two new faces never come one straight after the other
  const leaned = (m: Mission) => (m.needs?.has ?? []).some(f => f.startsWith('bio:lean:'))
  const met = new Set<string>(), askers = state.done.flatMap(id => { const m = BY_ID.get(id); return m ? [byOf(m)] : [] })
  let since = NEW_FACE; for (const who of askers) { if (met.has(who) || isStreetFour(who)) since++; else { met.add(who); since = 0 } }
  const stranger = (o: Offer) => { const who = byOf(o.mission); return since >= NEW_FACE && !isStreetFour(who) && !met.has(who) && giverHere(who, state.age) ? 0 : 1 }
  // the one prep a big night waits for stands where the night will stand, until it is done (heist.ts → LEAD)
  const monday = sides.filter(o => isMonday(o.mission)), lead = sides.filter(o => isLead(o.mission)), rest = sides.filter(o => !isMonday(o.mission) && !isLead(o.mission)).map((o, i) => ({o, i, t: track(o), n: track(o) < 1 ? 0 : stranger(o) /* the shared chapters keep the screenplay's own order */, w: track(o) === 2 && leaned(o.mission) ? 0 : 1 /* what his own choices opened comes before any other small job: the road he leaned toward is seen, not left in the notebook */})).sort((a, b) => a.t - b.t || a.w - b.w || a.n - b.n || a.i - b.i).map(x => x.o)
  const all = [...monday, ...main, ...lead, ...rest.filter(o => !main.some(x => x.mission.id === o.mission.id)), ...standing].filter(o => o.approaches.length > 0)
  // he is in the middle of a matchday: the next moment of it comes before anything that can wait for tomorrow
  const last = state.day === MATCHDAY && state.flags[MATCHDAY_ON] === state.week ? BY_ID.get(state.done.at(-1) ?? '') : undefined
  const goes = last && last.kind !== 'main' && last.day === 'matchday' && all[0] && !laterToday(all[0].mission, last) ? all.find(o => laterToday(o.mission, last) && (o.mission.needs?.has ?? []).includes(doneFlag(last.id))) : undefined
  // (nor does anything come between two moments of the morning he plays himself)
  const plays = nextOfMorning(state), on = plays ? all.find(o => o.mission.id === plays) : goes
  return on ? [on, ...all.filter(o => o !== on)] : all
}
const MORNING_ON = 'day:his-match'
/** he is in it: one of its moments is open, or the next of them is what comes now */
export const inMorning = (s: StoryState): boolean => (s.open ? HIS_MATCH.includes(s.open.id) : nextOfMorning(s) !== null)
/** the next moment of the morning he is in the middle of; null: he is not in it, or it is over */
export function nextOfMorning(s: StoryState): string | null {
  if (s.flags[MORNING_ON] !== s.week * 7 + s.day) return null
  const i = HIS_MATCH.indexOf(s.done.at(-1) ?? ''); return i < 0 ? null : HIS_MATCH[i + 1] ?? null
}
/** the week whose matchday he is in the middle of: a small moment of it is over and the next is ahead */
const MATCHDAY_ON = 'day:matchday'
/** the matchday he is living is not over: one of its small moments is open, or the next of them is what comes now (the clock waits for it, dayTurn.ts → heldClock) */
export function midMatchday(s: StoryState): boolean {
  if (s.day !== MATCHDAY) return false
  if (s.open) { const m = BY_ID.get(s.open.id); return !!m && m.kind !== 'main' && m.day === 'matchday' && !isMonday(m) }
  if (s.flags[MATCHDAY_ON] !== s.week) return false
  const n = nextMissions(s)[0]?.mission; return !!n && n.kind !== 'main' && n.day === 'matchday' && !isMonday(n)
}
/** a scene of the matchday at the same hour as `m` or after it */
const GOLD = 16 * 60 + 50 // (a matchday scene with no hour of its own: the gold hour before kick-off, daylight.ts)
const laterToday = (n: Mission, m: Mission): boolean => n.day === 'matchday' && !isMonday(n) && (n.hour ?? GOLD) >= (m.hour ?? GOLD)

/** what happens on a matchday happens on the matchday (rule life-a-day-is-a-day): the days left of this week go by */
export const toMatchday = (s: StoryState): StoryState => (s.day < MATCHDAY ? {...s, day: MATCHDAY, flags: {...s.flags, [WENT_BY]: s.done.length}} : s)
/** how much he had lived when a week's days went by for a matchday thing */
const WENT_BY = 'day:went-by'
/** a night went by over his street before the next scene (its hour was already behind the clock): it is a night of his week, whatever came before it cost. When what waits for him then is a thing of the matchday, the days before it go by with it */
export function nightWent(s: StoryState): StoryState {
  if (s.open) return s
  const n = endDay(s).state; return inFront(n)?.day === 'matchday' ? toMatchday(n) : n
}
/** what is in front of him: whoever comes over with a thing of his own, else the first offer */
const inFront = (s: StoryState): Mission | null => visitNow(s) ?? nextMissions(s)[0]?.mission ?? null
/** the day the light lands on before the scene in front of him: a thing of the matchday, a chapter's or a visitor's, is said on its Saturday and never before it. `night`: a night goes by and no day of the story has gone by with it */
export function landsOn(s: StoryState, night: boolean): StoryState {
  const on = inFront(s)?.day === 'matchday' ? toMatchday(s) : s
  return night ? nightWent(on) : on
}

/** the flag a visit leaves: how many things he had lived when somebody came with theirs, so nobody comes twice before the next one */
export const VISIT = 'visit:heard'
/** whose thing it was: only that one is lived without a day of the week */
export const VISIT_OF = 'visit:of'
/** how many evenings a person still has with him, as his life stands (what another road or another club opens is not counted): whoever has the fewest comes first, or their one evening would pass unseen */
const eveningsLeft = (state: StoryState, who: string): number => MISSIONS.filter(m => byOf(m) === who && m.kind === 'side' && !state.done.includes(m.id) && !expired(state, m) && holds(state, m.needs)).length
/** the years he can still meet them: some live here for ten years and are gone */
const yearsLeft = (who: string, age: number): number => { let n = 0; while (n < 40 && giverHere(who, age + n)) n++; return n }
/**
 * Somebody he has never met comes over with their own small thing before the next chapter (rule life-they-come-themselves,
 * 27.12.2026). A chapter in front of him always goes first, so a boy who follows the story never went near the small jobs:
 * the people who only have those (Asaf, Liron, Tamar, Nico, Azoulay) stood at their spots a whole life and nobody met them.
 * One visit between two chapters, never on the day of a match, never before he knows the street, and once it was heard the
 * chapter is in front of him again, whatever he said. The week keeps its days (`resolve`), so nothing written for them is lost.
 */
const VISITS = new WeakMap<StoryState, {done: StoryState['done']; flags: StoryState['flags']; keeps: StoryState['keeps']; age: number; day: number; open: StoryState['open']; m: Mission | null}>()
/** (asked several times a frame: one answer for one state of his life) */
export function visitNow(state: StoryState): Mission | null {
  const c = VISITS.get(state); if (c && c.done === state.done && c.flags === state.flags && c.keeps === state.keeps && c.age === state.age && c.day === state.day && c.open === state.open) return c.m
  const m = visitOf(state); VISITS.set(state, {done: state.done, flags: state.flags, keeps: state.keeps, age: state.age, day: state.day, open: state.open, m}); return m
}
function visitOf(state: StoryState): Mission | null {
  if (state.open || state.done.length < 3 || (typeof state.flags[VISIT] === 'number' && state.flags[VISIT] >= state.done.length - 1)) return null
  const offers = nextMissions(state), first = offers[0]
  if (!first || nextOfMorning(state) /* he is on the grass */ || first.mission.id === MOVE_OUT || first.mission.day === 'matchday' || first.mission.prep) return null
  const met = new Set(state.done.flatMap(id => { const m = BY_ID.get(id); return m ? [byOf(m)] : [] }))
  // (a thing of the matchday is lived on the matchday, and a visit costs the week no day: whoever has one comes on the matchday itself, or as a week begins that waits for no Saturday of its own, and the chapter opens the week after it)
  const today = (m: Mission) => m.day !== 'matchday' || (state.day === 0 && waits(state) === 0) || state.day >= MATCHDAY
  const news = offers.filter(o => o !== first && o.why === 'side' && !o.mission.prep && today(o.mission) && !isStreetFour(byOf(o.mission)) && !met.has(byOf(o.mission)) && giverHere(byOf(o.mission), state.age))
  return news.map(o => ({m: o.mission, n: o.mission.shared ? 0 : eveningsLeft(state, byOf(o.mission)) /* a shared chapter that has waited behind the main one comes before a small job */, y: yearsLeft(byOf(o.mission), state.age)})).sort((a, b) => a.n - b.n || a.y - b.y)[0]?.m ?? null
}
/** whoever came was heard: a yes opens their thing as always, and anything else puts the chapter in front of him again */
export const visitHeard = (state: StoryState, id: string | null = visitNow(state)?.id ?? null): StoryState => ({...state, flags: {...state.flags, [VISIT]: state.done.length, ...(id ? {[VISIT_OF]: id} : {})}})

/** he said yes to a person and picked a way: the mission is open, nothing else is offered until it ends */
export function accept(state: StoryState, missionId: string, approachId: string): StoryState {
  if (state.open) throw new Error(`STORY_OPEN: ${state.open.id} is not finished`)
  const o = nextMissions(state).find(x => x.mission.id === missionId)
  if (!o) throw new Error(`STORY_NOT_OFFERED: ${missionId}`)
  if (!o.approaches.some(a => a.id === approachId)) throw new Error(`STORY_APPROACH: ${missionId}.${approachId}`)
  const open = {id: missionId, approach: approachId}
  if (o.mission.day === 'matchday') state = toMatchday(state)
  // the game an earlier mission still owed him is not this one's (call.ts → owedCall)
  if (state.flags[OWED] !== undefined) { const {[OWED]: _, ...flags} = state.flags; state = {...state, flags} }
  // a job of the week is done again: its game is played again (the last time's grade would say it had already been)
  if (o.mission.kind === 'standing' && state.flags[`act:${missionId}`] !== undefined) { const flags = {...state.flags}; delete flags[`act:${missionId}`]; return {...state, flags, open} }
  return {...state, open}
}

/** the way a quiet chapter is let go: nothing walked, nothing lost (`skip`) */
export const SKIP = 'skip'
/** a quiet chapter, let go: it lands as lived (its aftermath, the life moves on) with no way's effects and no answer asked */
export function skip(state: StoryState, missionId: string): {state: StoryState; events: StoryEvent[]} {
  const m = BY_ID.get(missionId)
  if (!m?.quiet || state.open || !nextMissions(state).some(o => o.mission.id === missionId)) throw new Error(`STORY_NOT_QUIET: ${missionId}`)
  return resolve({...state, open: {id: missionId, approach: SKIP}})
}

/** he changed his mind before the end: the mission closes with nothing changed and is offered again */
export const walkAway = (state: StoryState): StoryState => {
  const id = state.open?.id
  if (!id) return {...state, open: null}
  // the title night's beat and the lads' meeting belong to that attempt (title-night.ts): a replay plays them again
  const flags = {...state.flags}; delete flags[keptFlag(id)]; delete flags[metFlag(id)]
  return {...state, open: null, flags}
}

/** the week's work, the one done least often first (a stable order between equals) */
export const rotate = (list: readonly Mission[], state: Pick<StoryState, 'times'>): Mission[] =>
  list.map((m, i) => ({m, i})).sort((a, b) => (state.times[a.m.id] ?? 0) - (state.times[b.m.id] ?? 0) || a.i - b.i).map(x => x.m)

/** what an outcome changes, landed on the state (the feel layer lands a challenge's slip or clean finish through it) */
export function applyEffects(state: StoryState, effects: readonly Effect[]): {state: StoryState; events: StoryEvent[]} {
  const events: StoryEvent[] = []
  return {state: apply(state, effects, events), events}
}

function apply(state: StoryState, effects: readonly Effect[], events: StoryEvent[]): StoryState {
  const s = {...state, flags: {...state.flags}, bonds: {...state.bonds}, keeps: [...state.keeps]}
  for (const e of effects) {
    if ('flag' in e) { if (!e.when || s.flags[e.when[0]] === e.when[1]) s.flags[e.flag] = e.v ?? true }
    else if ('bond' in e) s.bonds[e.bond] = (s.bonds[e.bond] ?? 0) + e.n
    else if ('money' in e) s.money = Math.max(0, s.money + e.money)
    else if ('rep' in e) s.rep = s.rep + e.rep
    else if ('drop' in e) s.keeps = s.keeps.filter(k => k !== e.drop)
    else if (e.ifFlag && s.flags[e.ifFlag[0]] !== e.ifFlag[1]) continue
    else if (!s.keeps.includes(e.keep)) { s.keeps.push(e.keep); events.push({k: 'kept', id: e.keep}) }
  }
  return s
}

/**
 * The day moves on. The build-up to matchday is FELT, not served (feel pass, 24.11.2026): when the next chapter waits for
 * matchday, a day of the week's work jumps to its eve, and the eve to the day itself, so at most two small jobs stand
 * between two matchday chapters and the week still reads Monday → the eve → matchday.
 */
const tomorrow = (s: StoryState, events: StoryEvent[]): StoryState => {
  if (s.day < MATCHDAY) {
    const w = waits(s)
    if (w > 1) { events.push({k: 'midweek', from: s.day, to: MATCHDAY - 1}); return {...s, day: MATCHDAY - 1} }
    return {...s, day: s.day + 1}
  }
  events.push({k: 'week', week: s.week + 1})
  // the week's money (grownup.ts): the wage from nineteen in, the rent of his own flat and his own car out
  return weekLedger({...s, day: 0, week: s.week + 1})
}

/** a small moment of a matchday is over and the same matchday goes on: the next moment of it, or the chapter that waited for today, is still ahead of this hour,
 *  and it is what comes next (a chapter of another day that is waiting for him comes on its own day) */
export function sameMatchday(s: StoryState, m: Mission): boolean {
  if (m.kind === 'main' || m.day !== 'matchday' || s.day !== MATCHDAY) return false
  const next = nextMissions(s)
  return !!next[0] && laterToday(next[0].mission, m) && next.some(({mission: n, why}) => laterToday(n, m) && (why === 'main' || (n.needs?.has ?? []).includes(doneFlag(m.id))))
}

/** the day ends with no job done (the front door): the week still walks to matchday */
export function endDay(state: StoryState): {state: StoryState; events: StoryEvent[]} {
  if (state.open) throw new Error(`STORY_OPEN: ${state.open.id} is not finished`)
  const events: StoryEvent[] = []
  return {state: tomorrow(state, events), events}
}

/**
 * The open mission ends. `choice` answers its complication (a main mission always has one; an unknown or missing
 * answer takes the first, so nothing can strand him; a turn about a game he never played is not answered for him: it is
 * left unsaid, and nothing remembers it). Approach, complication and aftermath land in that order.
 */
export function resolve(state: StoryState, choice?: string | null): {state: StoryState; events: StoryEvent[]} {
  if (!state.open) throw new Error('STORY_NOTHING_OPEN')
  const m = BY_ID.get(state.open.id)!
  const skipped = !!m.quiet && state.open.approach === SKIP
  const how = skipped ? {id: SKIP, steps: [], effects: []} : m.approaches.find(a => a.id === state.open!.approach) ?? m.approaches[0]!
  const events: StoryEvent[] = []
  const picked = skipped || choice === null || (mayPass(m) && !choice) ? null : m.complication ? m.complication.choices.find(c => c.id === choice) ?? m.complication.choices[0]! : null
  let s = apply({...state, open: null}, how.effects, events)
  if (picked) s = apply(s, picked.effects, events)
  // a big night lands the night he prepared for (heist.ts): the version, and how he knew it
  s = apply(s, [...leaves(s, m), ...nightEffects(s, m.id)], events)
  s.flags[`story:how:${m.id}`] = how.id
  // (he heard it from outside the wall: he has not been in, whatever the evening left in his pocket)
  if (witnessOf(s.flags, m.id) === 'heard-outside' && !state.flags['story:been-inside']) delete s.flags['story:been-inside']
  if (picked) s.flags[`story:met:${m.id}`] = picked.id
  // the route he leans into follows the last fork's lean (a lean, not a lock)
  s = {...s, route: routeOf(s)}
  if (m.kind === 'standing') s = {...s, times: {...s.times, [m.id]: (s.times[m.id] ?? 0) + 1}}
  else { s = {...s, done: [...s.done, m.id]}; s.flags[doneFlag(m.id)] = true }
  events.push({k: 'aftermath', mission: m.id, key: `story.m.${m.id}.aftermath`})
  if (m.kind === 'main' || isCore(m.id) || isStation(m) || isOfAYear(m.id)) {
    if (m.kind === 'main' && m.template) events.push({k: 'watch', mission: m.id, template: m.template})
    // the life moves on to the age of what comes next: the next main chapter, or a shared chapter written for a younger age (order.ts)
    const next = ahead(s)[0], to = nextAge(s)
    if (to !== null && to > s.age) { events.push({k: 'bridge', from: s.age, to}); s = {...s, age: to} }
    if (m.kind === 'main' && (!next || stageOf(next.age) !== m.stage)) events.push({k: 'stage-end', stage: m.stage})
  }
  // the week of a big night is lived at the kitchen table's pace: a prep does not move the day on
  // (a visit is lived on the way to the chapter it came before: the week keeps its days, and nothing written for them is lost)
  const visit = m.kind === 'side' && state.flags[VISIT] === state.done.length && state.flags[VISIT_OF] === m.id
  // (nor does one moment of a matchday: the turnstile, the green, the whistle are one day at the ground; a year never turns inside one)
  if (m.prep || (dayGoesOn(m.id, state.done) && s.age === state.age)) return {state: s, events}
  if (HIS_MATCH.includes(m.id) && s.age === state.age) { const goes = {...s, flags: {...s.flags, [MORNING_ON]: s.week * 7 + s.day}}
    if (nextOfMorning(goes) && nextMissions(goes)[0]?.mission.id === nextOfMorning(goes)) return {state: goes, events} }
  const on = {...s, flags: {...s.flags, [MATCHDAY_ON]: s.week}}
  if (s.age === state.age && sameMatchday(on, m)) return {state: on, events}
  // (when the days went by for this visit, the chapter it came before opens the next week, with all its days)
  return {state: visit && state.flags[WENT_BY] !== state.done.length ? s : tomorrow(s, events), events}
}

/** the steps of the open mission as he must do them: the approach's own, then the one every approach ends on */
export function stepsOf(m: Mission, approachId: string) {
  const how = m.approaches.find(a => a.id === approachId)
  if (!how) throw new Error(`STORY_APPROACH: ${m.id}.${approachId}`)
  return how.stays ? [...how.steps] : [...how.steps, m.converge]
}
