/**
 * LIFE · the hood — THE BIG NIGHT IS A HEIST (the owner's screenplay, "the big nights"; story round 1.12.2026). Pure.
 *
 * A big night is a chapter that stands on a Fitter night template. It is lived as a week leading to one night:
 *   1. THE WORD: somebody in the street says it is coming (the chapter card shows the night as recorded, no result);
 *   2. THE KITCHEN TABLE: at home, three questions (money for a ticket? who comes? how do we get there?); sitting at it
 *      opens three short PREP missions in the street, any order, each a normal side mission linked to the night by its
 *      `template` and `prep`, each ending back at the table. Fast pace (owner, 21.12.2026): ONE of them, the night's
 *      `lead` (chosen from the night's own story: money, people or the thing), is the step the night waits for; the other two are errands if there is time,
 *      open until the night is lived and never in its way. Every prep is lived before its night (`director.ts`: a prep
 *      is offered only while its night is the chapter ahead; it closes when the night is lived);
 *   3. THE ROAD: one hitch on the way, always a person at its centre (a talk step before the last one, never a fail);
 *   4. THE NIGHT he gets: what he prepared decides how he knows it (`matchday.ts` GoalHow): inside and seeing it; at the
 *      gate, hearing it (no money); at the kiosk with the radio (nobody to go with); on shift, a customer his witness;
 *   5. MONDAY: the street talks about the night, and the person he gave up for it waits with a talk of two answers.
 * Club-agnostic: no club, no date, no score, no real person. Words in `heist-words.ts`. A life that never sat at the
 * table lives the night as before (no version): nothing is taken from a save.
 */
import type {PersonId, PlaceId} from '../types'
import type {GoalHow} from '../matchday'
import type {Approach, Effect, Mission, Offer, StageId, StoryState, StoryStep} from './types'

export type Need = 'money' | 'people' | 'thing'
export const NEEDS: readonly Need[] = ['money', 'people', 'thing']
/** the night he got: what he prepared, never a failure */
export type HeistVersion = 'inside' | 'gate' | 'radio' | 'witness'
export const VERSIONS: readonly HeistVersion[] = ['inside', 'gate', 'radio', 'witness']
/** how each version knows the night (the six ways of knowing in `matchday.ts`) */
export const VERSION_HOW: Readonly<Record<HeistVersion, GoalHow>> = {inside: 'seen', gate: 'heard', radio: 'radio', witness: 'work'}
/** where the night leaves him, by version (the walk ends where the card says he was): inside at the barrier; with no
 *  money at the ground's gate, outside the wall; with nobody to go with, at the kiosk's radio; on shift, behind its counter */
export const NIGHT_PLACE: Readonly<Record<HeistVersion, 'barrier' | 'ground' | 'kiosk'>> = {inside: 'barrier', gate: 'ground', radio: 'kiosk', witness: 'kiosk'}

export type Heist = {
  /** the chapter (a main mission with a night template) */
  night: string
  /** who says it is coming */
  word: PersonId
  /** who is at the centre of the hitch on the road */
  hitch: PersonId
  /** who he gave up for the night, waiting on Monday */
  gaveUp: PersonId
  /** the one prep the night waits for, chosen from the night's own story (default `LEAD`); the other two are errands */
  lead?: Need
  /** who comes, when the night's story has already named him (the promise is to his mate): the only way of the
   *  "who comes" prep, said in the night's own line (`story.s.heist.<night>.people`); nobody answers for him */
  with?: PersonId
  /** the ticket is already his when the night comes (Dad has them, his name is on the list, his mate holds it): the money is
   *  then only money, and a night with no money is still a night INSIDE. A first match is never heard from outside the wall
   *  (owner, 27.12.2026: the football moments are the most important thing; rule life-football-is-the-spine) */
  ticket?: true
}

/** seasons one and two first (1.3 the way in, 1.7 no ticket, 2.3 first away, 2.5 too dear, 2.6 the end), then the rest */
export const HEISTS: readonly Heist[] = [
  // the first time in: the night is who takes you (Dad's face says you're going): who comes
  {night: 'the-way-in', word: 'neighbour', hitch: 'mate', gaveUp: 'mate', lead: 'people', ticket: true},
  // not a ticket left in the street, so no money buys one: the mate who found the gap in the fence
  {night: 'no-ticket', word: 'kiosk', hitch: 'neighbour', gaveUp: 'neighbour', lead: 'people'},
  // the away list and the coach: who you travel with
  {night: 'first-away', word: 'kiosk', hitch: 'dad', gaveUp: 'neighbour', lead: 'people', ticket: true},
  // what they want for a ticket: the ticket money
  {night: 'too-dear', word: 'neighbour', hitch: 'mate', gaveUp: 'dad', lead: 'money'},
  // the flag comes out of the loft: what you bring
  {night: 'the-end', word: 'kiosk', hitch: 'neighbour', gaveUp: 'dad', lead: 'thing'},
  // abroad: "I've got your ticket, you've got mine" (the offer): who you go with
  {night: 'away-abroad', word: 'kiosk', hitch: 'neighbour', gaveUp: 'dad', lead: 'people', ticket: true},
  // the next one, we go together: who comes (the promise is to the mate, so Dad's seat goes to him: Dad waits on Monday)
  {night: 'the-promise', word: 'mate', hitch: 'neighbour', gaveUp: 'dad', lead: 'people', with: 'mate'},
  // the new ground, nobody knows the way in: what you carry over from the old one
  {night: 'the-new-gate', word: 'kiosk', hitch: 'mate', gaveUp: 'neighbour', lead: 'thing'},
  // nobody in the street sleeps: what goes up when it happens
  {night: 'nobody-went-home', word: 'kiosk', hitch: 'mate', gaveUp: 'mate', lead: 'thing'},
]
const BY_NIGHT = new Map(HEISTS.map(h => [h.night, h]))
export const heistOf = (night: string): Heist | null => BY_NIGHT.get(night) ?? null

export const prepId = (night: string, need: Need) => `${night}-${need}`
/** the one thing at the table the night waits for when a night names none: what he brings to hold up. Every big night
 *  names its own (owner decision, 21.12.2026, rule life-matchday-day B): the money where its story is getting a ticket,
 *  who comes where it is who you go with, the thing where it is what you bring. Asking for the money takes the gate away
 *  that night (he has the ticket), asking for who comes takes the radio away (he has company); each version is still
 *  lived on some night of every life (`VERSION_NIGHTS`). The table says why this one comes first (`story.heist.<night>.first`). */
export const LEAD: Need = 'thing'
export const leadOf = (night: string): Need => heistOf(night)?.lead ?? LEAD
/** the versions a night can still be lived in, given its lead: money required, or a ticket already his, means no gate; who comes required means no radio */
export const versionsFor = (night: string): HeistVersion[] => {
  const lead = leadOf(night), has = !!heistOf(night)?.ticket
  return VERSIONS.filter(v => !((lead === 'money' || has) && v === 'gate') && !(lead === 'people' && v === 'radio'))
}
/** the nights each version can be lived on */
export const VERSION_NIGHTS: Readonly<Record<HeistVersion, readonly string[]>> = Object.fromEntries(VERSIONS.map(v => [v, HEISTS.filter(h => versionsFor(h.night).includes(v)).map(h => h.night)])) as unknown as Record<HeistVersion, readonly string[]>
/** the table's line for why the lead comes first on this night */
export const leadWhy = (night: string): string => `story.heist.${night}.first`
/** the night's required prep (not an errand, not Monday) */
export const isLead = (m: Pick<Mission, 'id' | 'prep'>): boolean => !!m.prep && m.id === prepId(m.prep, leadOf(m.prep))
/** a big night's prep (any of the three, not its Monday) */
export const isPrep = (m: Pick<Mission, 'id' | 'prep'>): boolean => !!m.prep && m.id !== mondayId(m.prep)
export const mondayId = (night: string) => `${night}-monday`
/** the Monday talk after a big night (not one of its preps) */
export const isMonday = (m: Pick<Mission, 'id' | 'prep'>): boolean => !!m.prep && m.id === mondayId(m.prep)
export const wordFlag = (night: string) => `heist:${night}:word`
export const tableFlag = (night: string) => `heist:${night}:table`
export const wasFlag = (night: string) => `heist:${night}:was`
/** the table sits at home, with Dad; from forty, when the steps have beaten him, next door's table (Dad listens from his chair) */
export const TABLE: {who: PersonId; at: PlaceId} = {who: 'dad', at: 'home'}
export const AFTER_DAD = 40
export const tableWho = (age: number): PersonId => (age >= AFTER_DAD ? 'neighbour' : TABLE.who)

const talk = (who: PersonId, say: string): StoryStep => ({do: 'talk', who, say})
const get = (at: PlaceId, item: Extract<StoryStep, {do: 'collect'}>['item'], n = 1): StoryStep => ({do: 'collect', at, item, n})
const go = (at: PlaceId): StoryStep => ({do: 'reach', at})
const a = (id: string, steps: StoryStep[], effects: Effect[], needs?: Approach['needs']): Approach => ({id, steps, effects, ...(needs ? {needs} : {})})
/** money buys three things only (owner's screenplay): a ticket at the kiosk window, travel (`trip.ts`), a season shirt (`cupboard.ts`) */
export const TICKET_PRICE = 3

/** the ways each question is answered in the street: two or three, none conditional (two always-open ways, one last step) */
const PREP_WAYS: Readonly<Record<Need, readonly Approach[]>> = {
  money: [
    a('coupon', [get('kiosk', 'paper'), talk('kiosk', 'story.s.heist.money.coupon')], [{bond: 'kiosk', n: 1}]),
    // the only shift going is the night's own: he will hear it from behind the counter
    a('shift', [get('kiosk', 'bag', 2), talk('kiosk', 'story.s.heist.money.shift')], [{money: 2}]),
    a('loan', [talk('mate', 'story.s.heist.money.loan')], [{flag: 'story:owe:crew'}, {bond: 'mate', n: 1}]),
    // he has the money already: the ticket bought at the kiosk window
    a('buy', [talk('kiosk', 'story.s.heist.money.buy')], [{money: -TICKET_PRICE}], {money: TICKET_PRICE}),
  ],
  people: [
    a('dad', [talk('dad', 'story.s.heist.people.dad')], [{bond: 'dad', n: 1}]),
    a('mate', [go('corner'), talk('mate', 'story.s.heist.people.mate')], [{bond: 'mate', n: 1}]),
  ],
  thing: [
    a('flag', [get('kiosk', 'paint'), get('home', 'cloth')], [{rep: 1}]),
    a('confetti', [get('kiosk', 'paper', 2), get('home', 'scissors')], [{rep: 1}]),
    a('radio', [get('kiosk', 'battery', 2), talk('neighbour', 'story.s.heist.thing.radio')], [{bond: 'neighbour', n: 1}]),
  ],
}
/** from forty, the one talked round is next door */
const NEXT_DOOR: Approach = a('neighbour', [talk('neighbour', 'story.s.heist.people.neighbour')], [{bond: 'neighbour', n: 1}])
export const PREP_WAY_IDS: Readonly<Record<Need, readonly string[]>> = {money: ['coupon', 'shift', 'loan', 'buy'], people: ['dad', 'mate', 'neighbour', 'ring'], thing: ['flag', 'confetti', 'radio']}

/** where the Monday talk is had: at the person's own spot */
const SPOT: Readonly<Record<PersonId, PlaceId>> = {dad: 'home', mate: 'corner', kiosk: 'kiosk', neighbour: 'home'}

/** the three prep missions and the Monday talk of one big night, as normal side missions */
export function heistMissions(night: Mission, siblings: readonly string[] = []): Mission[] {
  const h = heistOf(night.id)
  if (!h || night.kind !== 'main' || !night.template) return []
  const side = {kind: 'side', stage: night.stage as StageId, age: night.age, day: 'any', complication: null, episode: null, template: night.template, prep: night.id} as const
  const preps: Mission[] = NEEDS.map(need => ({
    ...side, id: prepId(night.id, need), giver: tableWho(night.age), place: TABLE.at,
    // the lead is the night's own step: open while the night is ahead (the table person offers it at the table, and
    // a life that never sat there still has it); the two errands open from the table; all close when the night is lived
    needs: {...(need === leadOf(night.id) ? {} : {has: [tableFlag(night.id)]}), not: [night.id, ...siblings].map(id => `story:done:${id}`)},
    // (two ways, both him: to his spot and his word there, or a phonecard and the phone — his voice on the line is the
    // prep's card, payoff.ts)
    approaches: need === 'people' && h.with ? [a(h.with, [...(SPOT[h.with] === TABLE.at ? [] : [go(SPOT[h.with])]), talk(h.with, `story.s.heist.${night.id}.people`)], [{bond: h.with, n: 1}]),
      a('ring', [get('kiosk', 'phonecard')], [{bond: h.with, n: 1}])]
      : need === 'people' && night.age >= AFTER_DAD ? [NEXT_DOOR, PREP_WAYS.people[1]!] : [...PREP_WAYS[need]],
    // every way ends back at the kitchen table
    converge: go(TABLE.at),
    aftermath: [],
  }))
  const monday: Mission = {
    ...side, id: mondayId(night.id), giver: h.gaveUp, place: SPOT[h.gaveUp],
    needs: {has: [`story:done:${night.id}`, tableFlag(night.id)]},
    // a talk of two answers
    approaches: [
      a('own-it', [talk(h.gaveUp, 'story.s.heist.monday.own-it')], [{bond: h.gaveUp, n: 1}]),
      a('make-it-up', [get('kiosk', 'sandwich'), talk(h.gaveUp, 'story.s.heist.monday.make-it-up')], [{bond: h.gaveUp, n: 2}, {money: -1}]),
    ],
    converge: talk(h.gaveUp, `story.s.heist.monday.${h.gaveUp}`),
    aftermath: [],
  }
  return [...preps, monday]
}

/** the night with its road: one hitch, a person at its centre, a step before the last one (never a fail); and the
 *  night waits for its lead prep, so the week is always lived before the night and never more than one step of it is asked */
export function withRoad(m: Mission): Mission {
  const h = heistOf(m.id)
  if (!h || m.kind !== 'main' || !m.template) return m
  const hitch = talk(h.hitch, `story.s.heist.${m.id}.road`)
  const lead = `story:done:${prepId(m.id, leadOf(m.id))}`
  return {...m, needs: {...m.needs, has: [...(m.needs?.has ?? []), lead]}, approaches: m.approaches.map(x => ({...x, steps: x.stays ? [hitch, ...x.steps] : [...x.steps, hitch]}))}
}

type S = Pick<StoryState, 'flags'>
const prepDone = (s: S, night: string, need: Need) => !!s.flags[`story:done:${prepId(night, need)}`]

/**
 * The night he gets, from what he prepared: a shift for the money puts him behind the counter; no money, outside the
 * gate (unless the ticket is already his); nobody to go with, at the kiosk with the radio; all of it, inside. Null when he never sat at the table.
 */
export function versionOf(s: S, night: string): HeistVersion | null {
  const h = heistOf(night)
  if (!h || !s.flags[tableFlag(night)]) return null
  if (s.flags[`story:how:${prepId(night, 'money')}`] === 'shift') return 'witness'
  if (!h.ticket && !prepDone(s, night, 'money')) return 'gate'
  if (!prepDone(s, night, 'people')) return 'radio'
  return 'inside'
}

/** what the night lands, by version (called by the director when the night ends): the version, and how he knew it */
export function nightEffects(s: S, night: string): Effect[] {
  const v = versionOf(s, night)
  if (!v) return []
  return [{flag: wasFlag(night), v}, ...(s.flags[`stand:goal:${night}`] ? [] : [{flag: `stand:goal:${night}`, v: VERSION_HOW[v]}])]
}

/** a stub is torn at a turnstile: a night heard from the gate or on the radio leaves none (from behind the counter only his
 *  mate's came home: `keepName.ts` calls it that) */
const TORN: Readonly<Record<string, string>> = {'the-promise': 'two-tickets'}
export function leaves(s: S, m: Pick<Mission, 'id' | 'aftermath'>): readonly Effect[] {
  const v = versionOf(s, m.id)
  return v === 'gate' || v === 'radio' ? m.aftermath.filter(e => !('keep' in e && TORN[m.id] === e.keep)) : m.aftermath
}

/** the version a night was lived in (for the stub, the aftermath and Monday) */
export const wasOf = (flags: Readonly<Record<string, unknown>>, night: string): HeistVersion | null => {
  const v = flags[wasFlag(night)]
  return v === 'inside' || v === 'gate' || v === 'radio' || v === 'witness' ? v : null
}

/** the big night ahead of him, if the spine points at one he has not lived */
export function heistAhead(s: Pick<StoryState, 'done'>, ahead: readonly Mission[]): Heist | null {
  for (const m of ahead) { const h = heistOf(m.id); if (h && !s.done.includes(m.id)) return h }
  return null
}

/**
 * What a person says about the night ahead, before anything else: the one who brings the word, until it is heard; Dad
 * at the kitchen table, until it is sat at (the night waits for the table's lead, so the table never waits for the word:
 * a boy who goes straight home is sat down there, and the table hears the word for him). Null: nothing to say about it.
 */
export function heistBeat(s: Pick<StoryState, 'flags' | 'done' | 'age'>, ahead: readonly Mission[], who: PersonId): {night: string; what: 'word' | 'table'} | null {
  const h = heistAhead(s, ahead)
  if (!h || s.flags[tableFlag(h.night)]) return null
  // the week comes with the night's own age: a boy still living an earlier chapter is not sat down for it a year early
  const age = ahead.find(m => m.id === h.night)?.age ?? s.age
  if (age > s.age) return null
  const heard = !!s.flags[wordFlag(h.night)]
  if (!heard && who === h.word) return {night: h.night, what: 'word'}
  // (the last night's Monday talk is had first: until then the next week starts with the word, as it always did)
  if (!heard && streetAfter(s) !== null) return null
  return who === tableWho(age) ? {night: h.night, what: 'table'} : null
}

/** THE KITCHEN TABLE as it stands this week: each of the three things open (with the ways open to him now), being
 * done, or done (and how); and the night it adds up to so far. Null when no big night is ahead or the table is not sat at. */
export type TableItem = {need: Need; mission: string; state: 'open' | 'doing' | 'done'; way: string | null; ways: {id: string; effect: `story:accept:${string}`}[]; lead: boolean}
export type TableView = {night: string; items: TableItem[]; version: HeistVersion; /** why the lead comes first tonight (a words key) */ why: string}
export function tableView(s: Pick<StoryState, 'flags' | 'done' | 'open'>, ahead: readonly Mission[], offers: readonly Offer[]): TableView | null {
  const h = heistAhead(s, ahead)
  if (!h || !s.flags[tableFlag(h.night)]) return null
  // the lead first (the night waits for it), then the two errands in the table's order
  const lead = leadOf(h.night), needs = [lead, ...NEEDS.filter(n => n !== lead)]
  const items = needs.map((need): TableItem => {
    const id = prepId(h.night, need), how = s.flags[`story:how:${id}`], req = need === lead
    if (s.done.includes(id)) return {need, mission: id, state: 'done', way: typeof how === 'string' ? how : null, ways: [], lead: req}
    if (s.open?.id === id) return {need, mission: id, state: 'doing', way: s.open.approach, ways: [], lead: req}
    const o = offers.find(x => x.mission.id === id)
    return {need, mission: id, state: 'open', way: null, ways: (o?.approaches ?? []).map(a => ({id: a.id, effect: `story:accept:${id}:${a.id}` as const})), lead: req}
  })
  return {night: h.night, items, version: versionOf(s, h.night) ?? 'gate', why: leadWhy(h.night)}
}
/** the table is sat at and its night is ahead: the HUD keeps a way back to it */
export const tableOpenFor = (s: Pick<StoryState, 'flags' | 'done'>, ahead: readonly Mission[]): string | null => { const h = heistAhead(s, ahead); return h && s.flags[tableFlag(h.night)] ? h.night : null }

/** the street on Monday: the last big night lived whose Monday talk is still waiting, and how he lived it */
export function streetAfter(s: Pick<StoryState, 'flags' | 'done'>): HeistVersion | null {
  for (let i = s.done.length - 1; i >= 0; i--) {
    const id = s.done[i]!, v = heistOf(id) ? wasOf(s.flags, id) : null
    if (v) return s.done.includes(mondayId(id)) ? null : v
  }
  return null
}

/** the lines a lived big night adds to its aftermath card: the version, then what he made for it */
export function heistLines(s: S, night: string): string[] {
  const v = wasOf(s.flags, night)
  if (!v) return []
  const thing = s.flags[`story:how:${prepId(night, 'thing')}`]
  return [`story.heist.was.${v}`, ...(typeof thing === 'string' ? [`story.heist.made.${thing}`] : [])]
}

/** the heist missions a mission list grows by (the director's whole life) */
export const heistSides = (missions: readonly Mission[]): Mission[] =>
  // a fork's night closes its preps when he takes another side of the fork
  missions.flatMap(m => heistMissions(m, m.fork ? missions.filter(x => x.fork === m.fork && x.id !== m.id).map(x => x.id) : []))
