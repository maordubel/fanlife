/**
 * LIFE · the hood — the STORY IN THE STREET: the director's missions played as hood jobs (rule life-story-watch).
 *
 * Pure glue between `director.ts` (what is in front of him) and `run.ts` (the street's rules):
 *   · `storyLevel` lays every approach of every mission into the level once (its steps and its things on the ground), so
 *     the picture is built once; whatever is not part of the open mission is kept off the street (`sim.got`);
 *   · `syncOffers` makes the director's offers the level's jobs, the first in focus (the renderer marks its giver);
 *   · `storyTalk` is what a person says: the giver's offer, then a choice between the approaches (always leavable);
 *   · `applyEffect` carries out what he chose in a talk: accept a way, answer the complication, call it a day, drop it;
 *   · `finishStory` lands the mission (approach, complication, aftermath) and says what changed;
 *   · `beatsAfter` is the order of the cards after a mission: the watch card (a night the Fitter dated), the aftermath,
 *     the time card when the life moves on a year or more.
 * Nothing is done for him: every step is still his own walk or his own talk.
 */
import {OPEN_SPOTS} from '../opening'
import {lifeSeed, looseFound, looseOut, looseSpot} from '../packets'
import {commitMatchday} from './matchday-card'
import {hoodWay} from '../way'
import {wayTo, type Way} from '../steer'
import type {Level, PickupKind} from '@/lib/life/rush/level'
import {botInput, type Input} from '@/lib/life/rush/sim'
import type {ArchiveRef} from '@/lib/life/universal/types'
import {acceptJob, offerJobs, type HoodRun} from '../run'
import type {TalkChoice, TalkNode, TalkScript} from '../talk'
import type {HoodJob, PersonId} from '../types'
import {accept as acceptMission, SKIP, ahead, applyEffects, endDay, isFinished, missionById, MISSIONS, nextChapter, newLife, nextMissions, resolve, stageOf, stepsOf, visitNow, walkAway, waits} from './director'
import {cityStory} from '../district/direction'
import {routeTo} from '../district'
import {CAST_SAYS, climbs, sliceOf, toHoodJob, walkableNear, type StoryJobPlan} from './job'
import {MOMENTS, momentFlag} from './moments'
import {layFinds} from './challenge/run'
import {remembered} from './remember'
import {STORY_WORDS} from './words'
import {FLARE_OUT} from './flare'
import {TURN_INSIDE, turnStep} from './way-acts'
import {livedAs, mayPass, turnInMatch} from './lived'
import {isCore} from './order'
import {heistAhead, heistBeat, heistOf, isLead, isMonday, NEEDS, tableOpenFor, tableWho, streetAfter, tableFlag, versionOf, versionsFor, wordFlag, type HeistVersion} from './heist'
import type {Mission, Offer, StoryEvent, StoryState} from './types'
import {trackOfMission, withTrack} from './tracks'
import {cardOf} from './script/cards'
import {registerAskSource} from './drama/ask'
import {byOf, giverHere, giverKeys, STREET_GIVERS} from './givers'
import {saysIt} from './whose-line'
import {witnessFlag} from './miss'

/** the way-finder of a level, built once (`way.ts`) */
const WAYS = new WeakMap<object, Way>()

/** the person a mission belongs to asks it at his own spot (drama/ask.ts): he reads what is in front of him here */
registerAskSource(nextMissions)

export const planKey = (mission: string, approach: string): string => `${mission}/${approach}`
/** a big night's plan as its version leaves him (`job.ts → stepsFor`): the same way, ending where the card says he was */
export const versionPlanKey = (mission: string, approach: string, version: HeistVersion): string => `${planKey(mission, approach)}/${version}`
/** the mission and way a plan key is for (a version's plan is still that way) */
export const planWay = (key: string): string => key.split('/').slice(0, 2).join('/')

/** the hood's level with every story plan in it, and where each plan's steps and things are */
export type StoryLevel = {level: Level; plans: Readonly<Record<string, StoryJobPlan>>; picks: Readonly<Record<string, readonly number[]>>; /** stickers lying about the street whatever the mission: THE ALBUM's own, found in free roam (things.ts) */ free: readonly number[]}

/** the story as it stands in this run: the director's state, the open plan, and the complication's answer once given */
export type StoryPlay = {state: StoryState; plan: string | null; choice: string | null; /** the complication was put to him since the last step */ asked: boolean; /** the last word (a shared chapter's `close`) was put to him */ closing?: boolean}

export const newPlay = (state: StoryState = newLife()): StoryPlay => ({state, plan: null, choice: null, asked: false})

/** the offer's job: the mission's id, given by its giver, with the steps of its first open way (replaced when he picks one) */
const offerJob = (sl: StoryLevel, o: Offer): HoodJob => sl.plans[planKey(o.mission.id, o.approaches[0]!.id)]!.job

export function storyLevel(base: Level): StoryLevel {
  if (!base.hood) throw new Error('not a hood level')
  const level: Level = {...base, steps: [...base.steps], pickups: [...base.pickups], hood: {...base.hood, jobs: []}}
  const plans: Record<string, StoryJobPlan> = {}, picks: Record<string, number[]> = {}
  for (const m of MISSIONS) for (const a of m.approaches) {
    const plan = toHoodJob(level, m, a.id), at = level.pickups.length
    level.steps.push(...plan.steps); level.pickups.push(...plan.pickups)
    plans[planKey(m.id, a.id)] = plan; picks[planKey(m.id, a.id)] = plan.pickups.map((_, i) => at + i)
    // a big night outside the wall ends at the gate or the kiosk, never at the barrier (the version is known when he sets off)
    if (heistOf(m.id)) for (const v of versionsFor(m.id)) if (v !== 'inside') {
      const vp = toHoodJob(level, m, a.id, v), vat = level.pickups.length, k = versionPlanKey(m.id, a.id, v)
      level.steps.push(...vp.steps); level.pickups.push(...vp.pickups)
      plans[k] = vp; picks[k] = vp.pickups.map((_, i) => vat + i)
    }
  }
  // stickers on the pavements: nobody sends him for them, he comes across them half way along the walks he is sent on
  const free: number[] = []
  for (const sp of stickerSpots(base)) { const q = walkableNear(level, sp.x, sp.z); free.push(level.pickups.length); level.pickups.push({x: q.x, z: q.z, kind: 'sticker', step: null}) }
  // knots of people singing on the main street, between the crossings (RUSH's own rings): on a matchday walk, stand in
  // one a moment and the song carries him — the walk to the ground has something in it (feel pass)
  const gate = -(base.length - 14)
  for (const f of [0.3, 0.55, 0.8]) { const z = Math.round(gate * f); if (base.crossings.every(c => Math.abs(c - z) > 11)) level.rings = [...level.rings, {x: 0, z, r: 3.6}] }
  // the FIND ways hide their first thing in one of a few places (`challenge/run.ts`)
  layFinds(level, plans, picks, base.seed)
  const sl: StoryLevel = {level, plans, picks, free}
  // a new life's offers are in the level from the start: the picture always has somebody to mark
  level.hood!.jobs.push(...nextMissions(newLife()).map(o => offerJob(sl, o)))
  return sl
}

/**
 * Where the street's own stickers lie (feel pass, 01.12.2026: the first half hour walked 110-120 s with nothing
 * happening, most of it the same walk from home to the pitch three times). Six places, and since 27.12.2026 only ONE of
 * them has a sticker in any week (packets.ts, owner: "not so easy to find"): the first of a life lies on the way to the
 * kiosk; after that it is past the corner, the school or the pitch, where nobody sends him, or on the far pavement of the
 * long way to the ground. The album says near what.
 */
export function stickerSpots(base: Level): {x: number; z: number}[] {
  const h = base.hood!, home = h.places.find(p => p.id === 'home') ?? {x: 0, z: base.start.z}, kerb = base.half + 2.2
  const out: {x: number; z: number}[] = []
  const along = (p: {x: number; z: number}, f: number, side: number) => {
    if(cityStory(h.city?.district.club)){
      const line=routeTo(base,home,p)
      const length=(i:number)=>Math.hypot(line[i]!.x-line[i-1]!.x,line[i]!.z-line[i-1]!.z)
      let total=0
      for(let i=1;i<line.length;i++) total+=length(i)
      let remaining=total*f
      for(let i=1;i<line.length;i++){
        const d=length(i)
        if(d>0&&remaining<=d){
          const a=line[i-1]!,b=line[i]!,dx=(b.x-a.x)/d,dz=(b.z-a.z)/d
          return {x:a.x+dx*remaining+side*dz*1.6,z:a.z+dz*remaining-side*dx*1.6}
        }
        remaining-=d
      }
    }
    const sideStreet = Math.abs(p.x) > kerb + 3, main = Math.abs(p.z - home.z), cross = sideStreet ? Math.abs(p.x) - kerb : 0, d = (main + cross) * f, dir = Math.sign(p.z - home.z) || -1
    return d <= main ? {x: side * kerb, z: home.z + dir * d} : {x: side * (kerb + d - main), z: p.z}
  }
  const past = (p: {x: number; z: number}) => { const d = Math.hypot(p.x - home.x, p.z - home.z) || 1; return {x: p.x + (p.x - home.x) / d * 11, z: p.z + (p.z - home.z) / d * 11} }
  for (const id of ['kiosk', 'corner', 'school', 'pitch'] as const) { const p = h.places.find(q => q.id === id); if (p) out.push(id === 'kiosk' ? along(p, 0.5, Math.sign(p.x) || -1) : past(p)) }
  const ground = h.places.find(p => p.id === 'ground') ?? {x: 0, z: base.goal.z}
  out.push(along(ground, 1 / 3, 1), along(ground, 2 / 3, -1))
  // a club whose hood lacks a place still has six (the old spread along the street)
  for (let k = 0; out.length < 6; k++) out.push({x: (k % 2 ? 1 : -1) * kerb, z: Math.round(base.goal.z * (0.2 + 0.15 * k))})
  // the place a life opens on is kept clear (opening.ts → OPEN_SPOTS): one that would lie at his feet, or in the lens behind him, lies up the street instead, on the pavement
  const s = OPEN_SPOTS[h.city?.district.club ?? '']
  return out.slice(0, 6).map(p => s && Math.hypot(p.x - s.x, p.z - s.z) < 9 ? {x: s.x + Math.sin(s.heading) * 17 + Math.cos(s.heading) * 5, z: s.z + Math.cos(s.heading) * 17 - Math.sin(s.heading) * 5} : p)
}

/** the one sticker that lies in the neighbourhood this week (packets.ts), as the level's own pickup; null once he has it */
export const looseIx = (sl: StoryLevel, s: StoryState): number | null => !sl.free.length || !looseOut(s.flags, s.week) ? null
  : sl.free[looseSpot({seed: lifeSeed(s.flags), week: s.week, found: looseFound(s.flags), spots: sl.free.length})] ?? null

/** keep off the street everything that is not the open plan's (a thing is his only when a job asks for it) */
export function keepOff(run: HoodRun, sl: StoryLevel, play: StoryPlay): void {
  const loose = looseIx(sl, play.state), mine = new Set([...(play.plan ? sl.picks[play.plan] ?? [] : []), ...(loose === null ? [] : [loose])])
  run.sim.got.forEach((_, i) => { if (!mine.has(i)) run.sim.got[i] = true; else if (i === loose) run.sim.got[i] = false })
}

/** the director's offers become the level's jobs (main first, then the small jobs, then the week's work) */
export function syncOffers(run: HoodRun, sl: StoryLevel, play: StoryPlay): Offer[] {
  const offers = nextMissions(play.state)
  if (!play.plan) offerJobs(run, offers.map(o => offerJob(sl, o)))
  keepOff(run, sl, play)
  return offers
}

/** the mission in focus: the open one, else whoever comes over with theirs before the next chapter (director.ts → visitNow), else the first offered */
export function focusOf(play: StoryPlay): Mission | null {
  if (play.plan) return missionById(play.plan.split('/')[0]!)
  return visitNow(play.state) ?? nextMissions(play.state)[0]?.mission ?? null
}

/* ───────────── they come themselves (rule life-they-come-themselves) ───────────── */
/** is there a body of that name in this street today (district/comes.ts → canCome) */
export type HereNow = (who: string) => boolean

/**
 * Who brings him what is in front of him: the person the mission belongs to (givers.ts → byOf), when he is there in his own
 * years and has a body in this street; else the street body that carries it. Asaf's wall is asked by Asaf, not by his
 * mate for him. What belongs to the street's four stays theirs: a big night's word, its table and its errands, the week's work.
 */
/** what is said down a telephone, from somewhere else: nobody walks up and says "stay on the line" */
export const ON_THE_LINE: ReadonlySet<string> = new Set(['ata-other-city', 'ata-the-window', 'fen-breaths'])
export function bringerOf(play: StoryPlay, here: HereNow, m: Mission | null = focusOf(play)): string | null {
  if (!m) return null
  const who = byOf(m), s = play.state
  if (play.plan || who === m.giver || m.prep || m.kind === 'standing' || ON_THE_LINE.has(m.id) || !giverHere(who, s.age) || !here(who)) return m.giver
  return heistBeat(s, ahead(s), m.giver) ? m.giver : who
}

/** what he says when he stands in front of him: his own offer and its ways, and his own line if he is put off */
export function bringTalk(play: StoryPlay, m: Mission, by: string): TalkScript {
  const cast = !(STREET_GIVERS as readonly string[]).includes(by), said = cast ? {speaker: by} : {}
  // (a cast book person has no street id: `cast` says whose body the lens and the lips follow)
  const who = (cast ? m.giver : by) as PersonId, k = `story.m.${m.id}`, start = `m:${m.id}`
  const ways: TalkChoice[] = m.approaches.filter(a => nextMissions(play.state).find(o => o.mission.id === m.id)?.approaches.some(x => x.id === a.id))
    .map(a => ({key: remembered(play.state, `${k}.a.${a.id}`), to: null, effect: `story:accept:${m.id}:${a.id}` as const}))
  const quiet: TalkChoice[] = m.quiet ? [{key: `${k}.skip`, to: null, effect: `story:skip:${m.id}`}] : []
  return {who, start, ...(cast ? {cast: by} : {}), nodes: {
    [start]: {id: start, who, ...said, line: remembered(play.state, `${k}.offer`), choices: [...ways, ...quiet, LATER]},
    later: {id: 'later', who, ...said, line: giverKeys(by).voice, next: null},
  }}
}

/** the street body is walked up to while somebody else has the thing for him: he says who is on the way, and does not say it for them */
export const sentTalk = (who: PersonId): TalkScript => single(who, 'story.talk.sent')

/* ───────────── the talks ───────────── */

const single = (who: PersonId, line: string): TalkScript => ({who, start: 'a', nodes: {a: {id: 'a', who, line, next: null}}})
const LATER: TalkChoice = {key: 'story.talk.later', to: 'later'}

/**
 * A night held at the barrier (HoodHost's hold, liveMatch.ts) is not a mission he can leave by a word: the match is on, and
 * dropping it there would leave the hold with no plan behind it (review of #901). The talk keeps every other choice.
 */
export function withoutDrop(s: TalkScript): TalkScript {
  const nodes = Object.fromEntries(Object.entries(s.nodes).map(([k, n]) => [k, n.choices ? {...n, choices: n.choices.filter(c => c.effect !== 'story:drop')} : n]))
  return {...s, nodes}
}
/** the hold after a talk's effect: a dropped mission takes its held night with it (null), anything else keeps it */
export const holdAfter = (act: {k: string} | null | undefined, hold: string | null): string | null => (act?.k === 'dropped' ? null : hold)

/**
 * What `who` says when he talks to them and no step of the open mission is theirs. A giver with offers: the offer, then
 * the approaches (two always open) and "Not now"; more than one offer: a short menu first. Dad also lets him call it a day
 * while the chapter waits for matchday. During a mission its giver can be told to leave it for now. Every talk can be left.
 */
export function storyTalk(play: StoryPlay, who: PersonId, here: HereNow = () => false, /** what he has walked over about: said first ("Got a minute?" and a list, from a father who has just crossed the street to him, was a menu with a moustache, 30.12.2026) */ about?: string): TalkScript {
  const base = storyTalkPlain(play, who, here, about)
  // the table is sat at and the night is ahead: at home, the table person says it in one line, and the table opens (TableCard)
  const night = play.plan ? null : tableOpenFor(play.state, ahead(play.state))
  if (!night || who !== tableWho(missionById(night)?.age ?? play.state.age) || base.nodes[base.start]?.line === 'story.heist.table') return base
  // what the person has for him comes first (the night's own step, the chapter, the night itself); the table is one more
  // choice beside it, never in front of it. With nothing else to offer, the table is what they say.
  const table: TalkChoice = {key: 'story.heist.table.open', to: null, effect: 'hood:table'}
  const start = base.nodes[base.start]
  if (start?.choices?.length) {
    const cs = start.choices, at = cs.findIndex(c => c.key === LATER.key)
    return {...base, nodes: {...base.nodes, [base.start]: {...start, choices: at < 0 ? [...cs, table] : [...cs.slice(0, at), table, ...cs.slice(at)]}}}
  }
  return {...base, start: 'table-again', nodes: {...base.nodes, later: {id: 'later', who, line: 'story.talk.later.line', next: null}, 'table-again': {id: 'table-again', who, line: 'story.heist.table.again', choices: [table, LATER]}}}
}

/**
 * What the giver says when he comes back in the middle of it and asks: the short reminder, or, when the reminder is only
 * a place or a thing ("The card."), the ask itself, so the next step is always said in a whole line. Measured on the
 * English source, so every language answers with the same line.
 */
export function reminderKey(s: Pick<StoryState, 'flags' | 'keeps'>, id: string): string {
  const again = `story.m.${id}.again`, offer = `story.m.${id}.offer`, ask = STORY_WORDS[offer] ?? ''
  const words = (STORY_WORDS[again] ?? '').split(/\s+/).filter(Boolean).length
  // only a person's own ask can be said again: a narrated opening is not theirs to repeat
  return words <= 2 && ask.startsWith('“') ? remembered(s, offer) : again
}

function storyTalkPlain(play: StoryPlay, who: PersonId, here: HereNow, about?: string): TalkScript {
  const later: TalkNode = {id: 'later', who, line: 'story.talk.later.line', next: null}
  // a big night ahead (heist.ts): the word in the street first, then the kitchen table's three questions
  const hb = play.plan ? null : heistBeat(play.state, ahead(play.state), who)
  if (hb?.what === 'word') return {who, start: 'w', nodes: {w: {id: 'w', who, line: `story.heist.${hb.night}.word`, choices: [{key: 'story.heist.word.ok', to: null, effect: `story:heist:${hb.night}:word` as const}]}}}
  if (hb?.what === 'table') return {who, start: 't', nodes: {later, t: {id: 't', who, line: 'story.heist.table', choices: [...NEEDS.map(n => ({key: `story.heist.q.${n}`, to: null, effect: `story:heist:${hb.night}:table` as const})), LATER]}}}
  // Monday: the street talks about the night he lived, until the person he gave up for it has had their talk
  const idle = (w: PersonId): TalkScript => { const v = streetAfter(play.state); return single(w, v ? `story.heist.street.${v}` : remembered(play.state, `story.idle.${w}`)) }
  if (play.plan) {
    const m = missionById(play.plan.split('/')[0]!)!
    if (m.giver !== who) return idle(who)
    return {who, start: 'a', nodes: {a: {id: 'a', who, line: reminderKey(play.state, m.id), choices: [{key: 'story.talk.carry-on', to: null}, {key: 'story.talk.drop', to: 'later', effect: 'story:drop'}]}, later}}
  }
  // a big night's errands are offered from the kitchen table only (TableCard), never mixed into a person's other offers;
  // its lead (the step the night waits for) is the table person's own offer too, so the night is never only behind a card
  // (what belongs to somebody who is here today is theirs to ask: they come with it themselves, `bringerOf`)
  const offers = nextMissions(play.state).filter(o => !o.mission.prep || isMonday(o.mission) || isLead(o.mission))
  const his = offers.filter(o => bringerOf(play, here, o.mission) === who), closes = (o: typeof his[number]) => o.why === 'main' ? 0 : o.mission.until ?? Infinity
  // four are put to him at once: when there are more, what closes with these years is said before what can wait
  const mine = his.length > 4 ? his.map((o, i) => ({o, i})).sort((a, b) => { const x = closes(a.o), y = closes(b.o); return x === y ? a.i - b.i : x - y }).map(q => q.o) : his
  if (!mine.length && !(who === 'dad' && waits(play.state) > 0) && offers[0]?.mission.giver === who) return sentTalk(who)
  const nodes: Record<string, TalkNode> = {later}
  for (const o of mine) {
    const k = `story.m.${o.mission.id}`
    // a quiet chapter can be let go, at no cost (director.skip)
    const quiet: TalkChoice[] = o.mission.quiet && o.why === 'main' ? [{key: `${k}.skip`, to: null, effect: `story:skip:${o.mission.id}`}] : []
    nodes[`m:${o.mission.id}`] = {id: `m:${o.mission.id}`, who, line: remembered(play.state, `${k}.offer`), choices: [...o.approaches.map(a => ({key: remembered(play.state, `${k}.a.${a.id}`), to: null, effect: `story:accept:${o.mission.id}:${a.id}` as const})), ...quiet, LATER]}
  }
  // Dad sends him to bed, all his life (rule life-dad-lives)
  const dayOff = who === 'dad' && waits(play.state) > 0
  if (dayOff) nodes.night = {id: 'night', who, line: 'story.end-day.line', next: null}
  if (!mine.length && !dayOff) return idle(who)
  if (mine.length === 1 && !dayOff) return {who, start: `m:${mine[0]!.mission.id}`, nodes}
  const menu: TalkChoice[] = [...mine.slice(0, 4).map(o => ({key: `story.m.${o.mission.id}.title`, to: `m:${o.mission.id}`})), ...(dayOff ? [{key: 'story.end-day', to: 'night', effect: 'story:end-day' as const}] : []), LATER]
  nodes.menu = {id: 'menu', who, line: 'story.talk.menu', choices: menu}
  // a chapter is never behind a menu (feel pass): its offer comes first, the small jobs behind "Something else?"
  // (the Monday talk after a big night is put first the same way: the one he gave up is waiting)
  // a shared chapter of the screenplay is a chapter too (story/order.ts): when he has exactly one to give, the talk opens on it
  // (the first morning: one walk, one talk, one yes, never "Got a minute?")
  const cores = mine.filter(o => isCore(o.mission.id))
  const main = mine.find(o => isMonday(o.mission)) ?? mine.find(o => o.why === 'main') ?? mine.find(o => o.mission.id === about) ?? (cores.length === 1 ? cores[0] : undefined)
  if (main) { const n = nodes[`m:${main.mission.id}`]!; nodes[n.id] = {...n, choices: [...n.choices!.slice(0, -1), {key: 'story.talk.other', to: 'menu'}, LATER]}; return {who, start: n.id, nodes} }
  return {who, start: 'menu', nodes}
}

/** the ways lived somewhere else than the rest of their mission: their turn is said where he is, with the same answers (`<mission>/<way>`) */
export const TURN_ELSEWHERE: readonly string[] = ['hta-cup-stall/tv-with-dad', 'hta-sixteen-years/elsewhere']
/** the ways whose own first line already answered the mission's question: they are asked their own, with the same answers (words: `script/words-turns.ts`) */
export const TURN_OF_THE_WAY: ReadonlySet<string> = new Set([
  'aek-other-room/now', 'aek-return-it/tear', 'oly-unfold/corridor', 'stp-ink-runs/skip-letter', 'fen-busy-line/own-up', 'raj-stamp/by-hand', 'raj-after-a-loss/let-dad', 'raj-changed-hand/record', 'zri-through-the-window/ask', 'zri-which-cup/friend-shows', 'home-a-sentence/say-it-now', 'draw-the-window/the-holder', 'intl-scarf/the-shift-lead', 'r-story-s3/ask-someone', 'found-morning/trained-hand', 'first-away/the-crew', 'no-ticket/ask-dad', 'no-ticket/radio', 'the-window/own-up', 'her-seat/ahead', 'md12-back/seat', 'the-window/work-it-off', 'hta-sixteen-years/dads-car',
])
/** the words of the turn he is given: the mission's, or his way's own */
export const turnKey = (m: Mission, plan?: string | null): string => plan && (TURN_ELSEWHERE.includes(plan) || TURN_OF_THE_WAY.has(plan)) ? `story.turn.${plan.replace('/', '.')}` : `story.m.${m.id}.c`

/** the complication, told as it happens: nobody in the street says it, he answers it (or leaves it, and it comes back) */
export function complicationTalk(m: Mission, state?: StoryState, plan?: string | null): TalkScript | null {
  if (!m.complication) return null
  const k = turnKey(m, plan)
  // the line may be said the way his life makes it (`remember.ts`: who is at the door, for one)
  return {who: m.giver, start: 'c', narration: true, nodes: {c: {id: 'c', who: m.giver, line: state ? remembered(state, k) : k, mood: 'surprised', choices: m.complication.choices.map(c => ({key: state ? remembered(state, `${k}.${c.id}`) : `${k}.${c.id}`, to: null, effect: `story:answer:${c.id}` as const}))}}}
}

const playedIt = (m: Mission, play: StoryPlay): boolean => { const a = play.state.flags[`act:${m.id}`]; return a !== undefined && a !== 'left' }
/** his last step was done before the game was (he walked away from the call and came back to it): its turn is still owed before the end */
export function owesTurn(play: StoryPlay): Mission | null {
  const m = play.plan && !play.choice && !play.asked ? missionById(play.plan.split('/')[0]!) : null
  // (one who was taken out before the whistle hears nothing from inside)
  return m?.complication && ((m.turnAtWhistle && play.state.flags[FLARE_OUT] !== m.id) || (m.turnAfterGame && playedIt(m, play))) ? m : null
}

/**
 * When what is owed at the end is asked. A turn of the last whistle needs the whistle: heard from the stand it is asked now;
 * on a night the archive has no row for, the match goes by first with no name, no score and no goal ('match'); lived anywhere
 * else (at the kiosk's radio, behind the counter, at a shut gate), or walked out of early, it never happened to him (null).
 */
export function turnNow(owed: Mission | null, o: {place: 'barrier' | 'radio' | null; end: 'full-time' | 'left' | null}): 'ask' | 'match' | null {
  if (!owed?.turnAtWhistle) return owed ? 'ask' : null
  return o.place !== 'barrier' || o.end === 'left' ? null : o.end === 'full-time' ? 'ask' : 'match'
}

/** what the whistle asks on a night that ends at home, still unanswered though he lived the night to its end: it is put to him again on his way */
export const whistleOwed = (m: Mission, play: StoryPlay): boolean =>
  !!m.complication && !!m.turnAtWhistle && m.lived?.end === 'home' && !play.choice && !play.asked && livedAs(play.state.flags, m.id)?.end === 'full-time'

/** `turnStep`, read once for a plan (the loop asks every frame). A night inside the ground has one step more than its way is written with, the rail (job.ts → barrierSpot): the turn is counted on the way as written, so it comes at the same moment in every version; one that happens in the ground (`TURN_INSIDE`, `climbs`) is counted with it, and is asked past the gate. */
const TURNS = new Map<string, number>()
const turnStepOf = (plan: string, m: Mission, steps: number): number => { const k = `${plan}#${steps}`; if (!TURNS.has(k)) { const way = plan.split('/')[1] ?? '', wrote = m.approaches.some(a => a.id === way) ? stepsOf(m, way).length : steps; TURNS.set(k, m.lived?.turn === 'gate' ? Math.max(0, steps - (m.lived.end === 'home' && steps > wrote ? 3 : 2)) : steps > wrote || climbs(m, way) ? (TURN_INSIDE.has(m.id) || climbs(m, way) ? Math.max(0, steps - 2) : turnStep(m, way, wrote)) : turnStep(m, way, steps)) } return TURNS.get(k)! }

/** the open mission wants its complication now: at least one of his steps is done, the last one is not, and it is unanswered */
export function wantsComplication(run: HoodRun, play: StoryPlay): Mission | null {
  if (!play.plan || play.choice || play.asked || run.job !== 'active') return null
  const m = missionById(play.plan.split('/')[0]!)
  const j = run.level.hood!.jobs[0]
  // (a turn of the last whistle, or of the place he ends at, is the end's: `owesTurn`)
  if (!m?.complication || !j || m.turnAtWhistle || m.turnAtEnd || turnInMatch(m) !== null) return null
  // (a small moment of a match asks him inside it, at his place, once it has happened in front of him: story/slice.ts)
  if (run.level.hood?.stand && sliceOf(m, play.plan.split('/')[1])) return null
  // (a turn of the home he comes back to waits until he is at its door: story/lived.ts)
  if (m.lived?.turn === 'home') { const L = run.level.steps?.[j.from + j.steps - 1]; return run.sim.step === j.from + j.steps - 1 && (!L || Math.hypot(L.x - run.sim.x, L.z - run.sim.z) < 9) ? m : null }
  // a turn about the game waits for the game (`act:<mission>`: how it went), and is not put to one who would not play it
  if (m.turnAfterGame) { if (!playedIt(m, play)) return null }
  // every other turn is asked where it is written for: at the end of his way, after his game (way-acts.ts → turnStep)
  else if (run.sim.step <= j.from + turnStepOf(play.plan, m, j.steps)) return null
  return run.sim.step > j.from && run.sim.step < j.from + j.steps ? m : null
}

/** what the open mission has to ask him now: its turn, then its last word */
export const dueNow = (run: HoodRun, play: StoryPlay): Mission | null => wantsComplication(run, play) ?? wantsClose(run, play)

/**
 * First what he does, then what he is asked about it (rule life-mini-games-hand 34). `busy`: the way's own game is being called
 * or played. The turn and the last word are not put to him meanwhile (`dueNow` and not busy), and the mission's next step
 * waits for all of them: without this the last line of a way was said before its game, and a short way ended before its question.
 */
export const missionWaits = (run: HoodRun, play: StoryPlay, busy: boolean): boolean => run.job === 'active' && !!play.plan && (busy || !!dueNow(run, play))

/** the last word, told as it happens (the screenplay's third scene): who asks it is heard, the answer lands at once */
export const closeFlag = (mission: string) => `story:close:${mission}`
export function closeTalk(m: Mission): TalkScript | null {
  if (!m.close) return null
  const k = `story.m.${m.id}.z`
  const by = ASKED_BY_HIM.has(m.id) && m.converge?.do === 'talk' ? m.converge.who : m.giver
  // (whoever brought the chapter ends it: it is they who stand there, and the lens is on them: whose-line.ts)
  const cast = ASKED_BY_HIM.has(m.id) ? saysIt(m, 'z', by) : null
  return {who: by, start: 'z', narration: true, ...(cast ? {cast} : {}), ...(ASKED_BY_HIM.has(m.id) ? {beside: true} : {}), nodes: {z: {id: 'z', who: by, line: k, choices: m.close.choices.map(c => ({key: `${k}.${c.id}`, to: null, effect: `story:close:${c.id}` as const}))}}}
}

/** the last words that are told of the one he ends beside: he is in the picture as they are read. (Dad asked how it went, and the glass had the
 *  boy's back and an empty street, 30.12.2026.) The others are of a table, a drawer, or somebody who is not standing there */
export const ASKED_BY_HIM: ReadonlySet<string> = new Set(['f01-drawer', 'f02-colour', 'f05-after', 'f08-table', 'f10-way', 'f12-face', 'f15-trusted', 'f17-almost', 'f18-diary', 'f27-favour', 'f32-road', 'm03-rafis-bank', 'm20-barrys-step', 'local-oly', 'local-stp'])
/** the last words that belong to the place he is still in, or to the way back: they are put to him before he sets off. Every other
 *  one is asked where it ends, by whoever is there (rule life-met-there) */
export const ASKED_ON_THE_WAY: ReadonlySet<string> = new Set(['f03-window', 'f05-after', 'f14-evening', 'f15-trusted', 'f16-bigger', 'f17-almost', 'f21-place', 'f24-elsewhere',
  'f25-ordinary', 'f26-one-evening', 'f28-their-first', 'm24-two-tickets', 'local-pao', 'local-zri', 'local-par', 'local-uni', 'found-yeses', 'md01-turnstile', 'md02-green'])
/** the open mission wants its last word now: he is on its last step, the complication is behind him, the word not yet said */
export function wantsClose(run: HoodRun, play: StoryPlay): Mission | null {
  if (!play.plan || play.closing || run.job !== 'active') return null
  const m = missionById(play.plan.split('/')[0]!)
  const j = run.level.hood!.jobs[0]
  if (!m?.close || !j || play.state.flags[closeFlag(m.id)] !== undefined) return null
  if (m.complication && !play.choice) return null
  if (run.sim.step !== j.from + j.steps - 1) return null
  // (what is asked at home is asked at home: not in the stand he has yet to walk out of)
  // (and so is what is asked by whoever he is walking to: "at home, he asks how it went" was put to him alone, by the school)
  const L = m.lived?.end === 'home' || !ASKED_ON_THE_WAY.has(m.id) ? run.level.steps?.[run.sim.step] : null
  // (whoever asks it stands within an arm or two of him; a room is a room from its door)
  return !L || Math.hypot(L.x - run.sim.x, L.z - run.sim.z) < (L.who && ASKED_BY_HIM.has(m.id) ? Math.max(3, L.r) : 9) ? m : null
}

/**
 * The match is over, what it asked is answered, and the last word waits at home: the stairs, the crowd and the road are cut
 * (rule life-pace-chain 2), and he is in his own street, before whoever has the last word there. Where he stands then and which way he looks, or null while there is still something for him
 * in the ground. A turn of the home he comes back to is no reason to stay.
 */
export function homeAfter(run: HoodRun, play: StoryPlay): {x: number; z: number; face: number} | null {
  const m = play.plan && run.job === 'active' ? missionById(play.plan.split('/')[0]!) : null, j = run.level.hood?.jobs[0]
  if (!m || m.lived?.end !== 'home' || !j || run.sim.step !== j.from + j.steps - 1 || run.level.steps?.[run.sim.step - 1]?.key !== 'story.o.reach.barrier') return null
  if (m.turnAtWhistle && m.complication && !play.choice) return null
  const st = run.level.start, L = run.level.steps![run.sim.step]!, dx = L.x - st.x, dz = L.z - st.z, d = Math.hypot(dx, dz) || 1, k = Math.max(0, d - 1.7) / d
  return {x: st.x + dx * k, z: st.z + dz * k, face: Math.atan2(dx, dz)}
}

/** a step of the open mission was done: the complication may be put to him again if he walked away from it */
export const stepDone = (play: StoryPlay): StoryPlay => (play.asked && !play.choice ? {...play, asked: false} : play)

export type StoryAct =
  | {k: 'accepted'; mission: Mission; approach: string; /** the giver's word that opened the way, said as he said yes (run.ts → acceptJob) */ said?: string}
  | {k: 'answered'; choice: string}
  /** the last word of a shared chapter was said */
  | {k: 'closed'; choice: string}
  | {k: 'day'; events: StoryEvent[]}
  | {k: 'dropped'; mission: Mission}
  /** a quiet chapter let go: the host finishes it at once */
  | {k: 'skipped'; mission: Mission}

/** what a choice in a story talk does. Anything not a story effect changes nothing. */
export function applyEffect(run: HoodRun, sl: StoryLevel, play: StoryPlay, effect: string | null): {play: StoryPlay; act: StoryAct | null} {
  if (!effect?.startsWith('story:')) return {play, act: null}
  const [, what, a, b] = effect.split(':')
  if (what === 'accept' && a && b && !play.plan) {
    const v = heistOf(a) ? versionOf(play.state, a) : null, vk = v && v !== 'inside' ? versionPlanKey(a, b, v) : null
    const key = vk && sl.plans[vk] ? vk : planKey(a, b), plan = sl.plans[key], m = missionById(a)
    if (!plan || !m) return {play, act: null}
    const state = acceptMission(play.state, a, b)
    const next: StoryPlay = {state, plan: key, choice: null, asked: false}
    for (const i of sl.picks[key] ?? []) run.sim.got[i] = false
    const said = acceptJob(run, a, plan.job).find(e => e.k === 'say')
    keepOff(run, sl, next)
    return {play: next, act: {k: 'accepted', mission: m, approach: b, ...(said && said.k === 'say' ? {said: said.key} : {})}}
  }
  // the moment: remembered, never scored (moments.ts). Only a moment the story knows, and only once.
  if (what === 'moment' && a && b) { const m = MOMENTS.find(x => x.mission === a); if (!m || !(m.ids as readonly string[]).includes(b) || play.state.flags[momentFlag(a)] !== undefined) return {play, act: null}; return {play: {...play, state: {...play.state, flags: {...play.state.flags, [momentFlag(a)]: b}}}, act: null} }
  // the word heard, the table sat at: the week of a big night opens (heist.ts)
  if (what === 'heist' && a && (b === 'word' || b === 'table') && heistOf(a) && !play.plan) {
    const flag = b === 'word' ? wordFlag(a) : tableFlag(a)
    if (play.state.flags[flag]) return {play, act: null}
    const next: StoryPlay = {...play, state: {...play.state, flags: {...play.state.flags, [flag]: true, ...(b === 'table' ? {[wordFlag(a)]: true} : {})}}}
    syncOffers(run, sl, next)
    return {play: next, act: null}
  }
  // a quiet chapter let go: it is open with nothing to walk, and the host lands it as finished on its next tick
  if (what === 'skip' && a && !play.plan) {
    const m = missionById(a)
    if (!m?.quiet || !nextMissions(play.state).some(o => o.mission.id === a && o.why === 'main')) return {play, act: null}
    const next: StoryPlay = {state: {...play.state, open: {id: a, approach: SKIP}}, plan: planKey(a, SKIP), choice: null, asked: true}
    keepOff(run, sl, next)
    return {play: next, act: {k: 'skipped', mission: m}}
  }
  if (what === 'answer' && a && play.plan) return {play: {...play, choice: a, asked: true}, act: {k: 'answered', choice: a}}
  // the last word: it changes people, things and promises now (the indicators say so as he answers), once
  if (what === 'close' && a && play.plan) {
    const m = missionById(play.plan.split('/')[0]!), c = m?.close?.choices.find(x => x.id === a)
    if (!m || !c || play.state.flags[closeFlag(m.id)] !== undefined) return {play, act: null}
    const out = applyEffects(play.state, [...c.effects, {flag: closeFlag(m.id), v: c.id}])
    return {play: {...play, state: out.state, closing: true}, act: {k: 'closed', choice: a}}
  }
  if (what === 'end-day' && !play.plan) {
    const out = endDay(play.state), next = {...play, state: out.state}
    syncOffers(run, sl, next)
    return {play: next, act: {k: 'day', events: out.events}}
  }
  if (what === 'drop' && play.plan) {
    const m = missionById(play.plan.split('/')[0]!)!
    const gone = walkAway(play.state), {[witnessFlag(m.id)]: _late, ...flags} = gone.flags // (a chapter he left is not one he was late for)
    const next: StoryPlay = {state: {...gone, flags}, plan: null, choice: null, asked: false}
    run.job = 'idle'; run.board[m.id] = 'idle'; run.sim.step = run.level.steps.length
    syncOffers(run, sl, next)
    return {play: next, act: {k: 'dropped', mission: m}}
  }
  return {play, act: null}
}

/** what changed in him, for the aftermath card: bonds with people, money, the street's opinion, the Box */
export type StoryDelta = {bonds: {who: string; n: number}[]; money: number; rep: number; kept: string[]}

export function deltaOf(before: StoryState, after: StoryState): StoryDelta {
  const who = [...new Set([...Object.keys(before.bonds), ...Object.keys(after.bonds)])]
  return {
    bonds: who.map(w => ({who: w, n: (after.bonds[w] ?? 0) - (before.bonds[w] ?? 0)})).filter(x => x.n !== 0),
    money: after.money - before.money, rep: after.rep - before.rep, kept: after.keeps.filter(k => !before.keeps.includes(k)),
  }
}

/** the open mission ends (its last step is done): the director lands it and the next offers come up */
export function finishStory(run: HoodRun, sl: StoryLevel, play: StoryPlay): {play: StoryPlay; mission: Mission; approach: string; choice: string | null; events: StoryEvent[]; delta: StoryDelta} {
  if (!play.plan) throw new Error('STORY_NOTHING_OPEN')
  const [id, approach] = play.plan.split('/') as [string, string]
  const mission = missionById(id)!
  // (he was taken out with the flare before the question came: nobody answers it for him)
  const unasked = !play.choice && (play.state.flags[FLARE_OUT] === id || !!sliceOf(mission, approach)) // (or he left the stand before it came)
  const out = resolve(play.state, play.choice ?? (unasked ? null : undefined))
  const choice = mission.complication && !unasked && !(mayPass(mission) && !play.choice) ? (mission.complication.choices.find(c => c.id === play.choice) ?? mission.complication.choices[0]!).id : null
  // the matchday card (matchday-card.ts): where he stood, with whom, what he knew; committed once, here, the one story writer
  const next = newPlay(commitMatchday(out.state, mission, approach))
  // (a new week's loose sticker is laid here too: keepOff)
  syncOffers(run, sl, next)
  return {play: next, mission, approach, choice, events: out.events, delta: deltaOf(play.state, out.state)}
}

/* ───────────── the cards after a mission ───────────── */

export type Beat =
  | {k: 'watch'; mission: string; night: ArchiveRef}
  | {k: 'aftermath'; mission: string; night: ArchiveRef | null; delta: StoryDelta; approach: string}
  | {k: 'chapter'; from: number | null; to: number; next: string | null; stage: string}
  | {k: 'stage-end'; stage: string}
  /** a directed moment: one picture, one line, three things his hands can do (`hood/gesture.ts`) */
  | {k: 'gesture'; id: 'long-way' | 'way-home' | 'after-loss' | 'scene' | /** the line under the cutting (hood/caption.ts) */ 'caption' | /** the shirt in the kiosk's window (hood/shirtEye.ts) */ 'eye' | /** the contact strip: which frame to print (hood/shutter.ts) */ 'print' | /** the away list: the way, then one place short (hood/trip.ts) */ 'trip'; mission: string | null}
  /** the feel pass: the paper the morning after a dated matchday (the headline is the archive row's), his name in the caption */
  | {k: 'paper'; mission: string; night: ArchiveRef; age: number; /** he was not there: he heard it */ heard?: boolean}
  /** the feel pass: the stage looked back on — his ways, the Box, the people, the Heart (`feel/voice.ts → recapOf`) */
  | {k: 'recap'; stage: string}

/**
 * The order of the cards: a mission on a dated night gets the watch card first (when something is on record to watch),
 * then the aftermath; a small job gets its aftermath; the week's work gets none (a banner says it). Then, if the life
 * moved on a year or more, the time card for the chapter ahead; at the end of a stage, its closing card.
 */
export function beatsAfter(o: {mission: Mission; approach: string; events: StoryEvent[]; delta: StoryDelta; state: StoryState; night: ArchiveRef | null; canWatch: boolean}): Beat[] {
  const out: Beat[] = []
  if (o.mission.kind === 'main' && o.night && o.canWatch) out.push({k: 'watch', mission: o.mission.id, night: o.night})
  if (o.mission.kind !== 'standing') out.push({k: 'aftermath', mission: o.mission.id, night: o.mission.kind === 'main' ? o.night : null, delta: o.delta, approach: o.approach})
  for (const e of o.events) {
    if (e.k === 'bridge') { /* (the card of a new year names a chapter only when that chapter is what comes: it said "the drawer", and the street sent him to somebody on the roof, 29.12.2026) */ const c = nextChapter(o.state), next = visitNow(o.state) ? null : c; out.push({k: 'chapter', from: e.from, to: e.to, next: next?.id ?? null, stage: stageOf(e.to)}) }
    if (e.k === 'stage-end') out.push({k: 'stage-end', stage: e.stage})
  }
  return out
}

/** the card a new life opens on: the first chapter's title */
export function openingBeat(state: StoryState): Beat {
  const next = nextChapter(state)
  return {k: 'chapter', from: null, to: state.age, next: next?.id ?? null, stage: stageOf(state.age)}
}

/** what he is carrying for the open mission, by kind */
export function carried(run: HoodRun, sl: StoryLevel, play: StoryPlay): {kind: PickupKind; n: number}[] {
  if (!play.plan) return []
  const n = new Map<PickupKind, number>()
  for (const i of sl.picks[play.plan] ?? []) if (run.sim.got[i]) { const k = run.level.pickups[i]!.kind; n.set(k, (n.get(k) ?? 0) + 1) }
  return [...n].map(([kind, c]) => ({kind, n: c}))
}

/** the givers to mark: the focus (the main mission when there is one) and the optional ones */
export function giversOf(play: StoryPlay, here: HereNow = () => false): {main: string | null; side: string[]} {
  if (play.plan) return {main: null, side: []}
  const f = focusOf(play), by = (m: Mission) => bringerOf(play, here, m) ?? m.giver, main = f ? by(f) : null
  return {main, side: [...new Set(nextMissions(play.state).filter(o => o.mission.id !== f?.id).map(o => by(o.mission)))].filter(g => g !== main)}
}

/* ───────────── the test's player ───────────── */

/** how long somebody of the cast book takes to walk over with his word (HoodHost: setOff) */
const COMES_OVER = 5
/**
 * The bots' half of rule life-whose-line: a line of somebody of the cast book is brought to him by them, so a bot does not walk to
 * where they live (a coach behind a fence; three bots walked at it to the end of their time). Asked every frame with what it last gave back.
 */
export function castComes(run: HoodRun, since: number, dt: number): number {
  const st = run.job === 'active' ? run.level.steps[run.sim.step] : undefined
  if (st?.key !== CAST_SAYS || Math.hypot(st.x - run.sim.x, st.z - run.sim.z) <= st.r) return 0
  if (since + dt < COMES_OVER) return since + dt
  st.x = run.sim.x; st.z = run.sim.z; return 0
}
/**
 * Walks to a person the way RUSH's own bot walks to a talk step (it routes along the streets and waits at the kerb),
 * and presses talk when close. The real level and the real sim are only read.
 */
export function walkToTalk(run: HoodRun, who: PersonId): Input {
  const p = run.level.hood!.people.find(q => q.id === who)!
  // out of a room first, the way the arrow shows a player (way.ts): a place's far corner is not a way to the kiosk
  const way = WAYS.get(run.level) ?? (WAYS.set(run.level, hoodWay(run.level)), WAYS.get(run.level)!), next = wayTo(way, run.sim, p)
  if (Math.hypot(next.x - p.x, next.z - p.z) > 0.5) return walkTo(run, next)
  const st = {kind: 'talk' as const, x: p.x, z: p.z, r: p.r, key: '', say: null, npc: null, cost: 0, hold: 0, group: 0, joins: false, leaves: false, reveals: false}
  return botInput({...run.level, steps: [st]}, {...run.sim, step: 0})
}

/** a walk he asked for (Enter stand): the bot's own steering toward a point, round what is in the way */
export function walkTo(run: HoodRun, to: {x: number; z: number}, r = 1.2): Input {
  const st = {kind: 'reach' as const, x: to.x, z: to.z, r, key: '', say: null, npc: null, cost: 0, hold: 0, group: 0, joins: false, leaves: false, reveals: false}
  return botInput({...run.level, steps: [st]}, {...run.sim, step: 0})
}

/** the story has nothing more written for him (free roam and the week's work go on) */
export const storyOver = (play: StoryPlay): boolean => isFinished(play.state)

/**
 * The QA stand only: the director walked on, without the street, until `missionId` is offered (first open way, first
 * answer each time). It never runs in the game; it lets a test or a screenshot start at a later chapter.
 */
/** a new life, on its club's track when the club has one; the QA stand may start it at a later mission */
export function startAt(club: string | null | undefined, missionId?: string | null): StoryState {
  const s0 = withTrack(newLife(), club)
  return missionId && missionById(missionId) ? fastForward(s0, missionId) : s0
}

export function fastForward(state: StoryState, missionId: string, cap = 200): StoryState {
  let s = state
  // a big night's errand or Monday: the word is heard and the table sat at as soon as its night is ahead (its lead needs no table)
  const target = missionById(missionId), night = target && !isLead(target) ? target.prep ?? null : null, track = trackOfMission(missionId), shared = !!missionById(missionId)?.shared || !!cardOf(missionId)
  for (let i = 0; i < cap && !nextMissions(s).some(o => o.mission.id === missionId) && !isFinished(s); i++) {
    if (night && heistAhead(s, ahead(s))?.night === night && !s.flags[tableFlag(night)]) { s = {...s, flags: {...s.flags, [wordFlag(night)]: true, [tableFlag(night)]: true}}; continue }
    const offers = nextMissions(s), main = offers.find(o => o.why === 'main')
    // a club track's station: the stations before it on the same track are lived first, as they come
    // a big night waits for its lead prep: it is lived first, by its first way
    const lead = offers.find(o => isLead(o.mission) && o.mission.prep === missionId)
    const pre = lead ? lead : track ? offers.find(o => o.mission.id !== missionId && trackOfMission(o.mission.id) === track) : shared ? offers.find(o => o.mission.id !== missionId && !!o.mission.shared && o.mission.age <= (missionById(missionId)?.age ?? 0)) : undefined
    if (!pre && !main && waits(s) > 0) { s = endDay(s).state; continue }
    const o = pre ?? main ?? offers[0]!
    s = resolve(acceptMission(s, o.mission.id, o.approaches[0]!.id)).state
  }
  return s
}
