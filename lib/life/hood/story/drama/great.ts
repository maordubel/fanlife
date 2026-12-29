/**
 * LIFE · the hood — THE GREAT NIGHTS (owner, 17.12.2026: big emphasis on football fandom, the adoration of the team and its
 * players, the great moments of each club's history, with the real matches attached from the archive). Pure.
 *
 * The club's great nights reach the game as `things.great` (`lib/clubs/life/great.ts`, on the server): rows of the club's
 * approved archive, dated to the day, sourced, that say the club won a title, a final, a European night, a derby or by five
 * or more; one a year, with the scorers only where the club's own match record names them. This file lives them:
 *
 *   greatNights   the nights he can live around this age: the year he is in (the one before when the story steps over it), never after the story
 *                 year, never before he is six (so never before his birth)
 *   greatAt       what a great night has for him here, today (one a day):
 *                   the build-up and the night   who he goes with is read from his life (Dad when he is a boy, the mate,
 *                                                the crew, alone; later his other half or his child, by `love:*` and
 *                                                `story:parent`); how he gets in is his choice (the ticket desk, the last
 *                                                bus, the radio at home, outside the wall), each with one of the hood's
 *                                                acts; the presence (`pres:gn-<k>`) is what that choice really was
 *                   the morning after            the street (the kiosk's paper, the mate, the neighbour) talks about the
 *                                                night's heroes: only the names the archive records for that match
 *                   years later                  "Where were you that night?", answered from the presence he really had
 *   greatWatch    after the night and its act: the archive night's own link (the watch beat), and the presence made
 *                 honest by the act (a ticket desk missed is a night outside, a last bus missed a night on the radio);
 *                 a presence is only ever lowered, never raised
 *
 * Words are English and written here as data; the real facts (opponent, date, title as recorded, scorers) are filled in
 * at runtime from the archive row only, and the result is registered like `players.ts` does (addHoodWords).
 */
import type {ArchiveRef} from '../../../universal/types'
import {titleShown} from '../../i18n/archive'
import {made as mk, nameOf} from '../../i18n/made'
import {TRIP} from '../../trip'
import type {ActId} from '../script/types'
import type {Effect} from '../types'
import type {DChoice, DLine, Drama, Presence} from './types'

export type GreatKind = 'title' | 'final' | 'europe' | 'derby' | 'rout'
/** one great night of the club, as the server hands it over: the archive row exactly as approved, and what kind of night it was */
export type GreatRow = {kind: GreatKind; night: ArchiveRef; /** the night was won and the two legs together were lost */ out?: true}
/**
 * The wire form the page hands the game (`things.great`): one tuple a night, no key names, the year and the result read
 * back from the day and the score, the source's title left out when it is its publisher's name. Measured under 15 KB a
 * club (tests/life-great-nights.test.ts). `greatRowsOf` reads it back into the archive rows exactly as approved.
 */
type WireMatch = [home: string, away: string, homeGoals: number, awayGoals: number, us: 'h' | 'a' | /** our home match, played on somebody else’s ground */ 'n', note: string | null, scorers?: [string, number | null][], lineup?: string[]]
export type GreatWire = [kind: GreatKind | `${GreatKind}-out`, factId: string, title: string, on: string, hint: string, locale: string, source: [title: string, publisher: string, url: string | null] | [publisher: string, url: string | null], match?: WireMatch]
export function greatToWire(rows: readonly GreatRow[]): GreatWire[] {
  return rows.map(({kind, night: n, out}) => {
    const src = n.sources[0]!, m = n.match, d = m?.detail
    const source: GreatWire[6] = src.title === src.publisher ? [src.publisher, src.url] : [src.title, src.publisher, src.url]
    const wm: WireMatch | null = m ? [m.home, m.away, m.homeGoals, m.awayGoals, m.us === 'away' ? 'a' : n.venue === 'neutral' ? 'n' : 'h', m.note, ...(d?.scorers.length || d?.lineup.length ? [d.scorers.map(x => [x.name, x.minute] as [string, number | null]), ...(d.lineup.length ? [d.lineup] : [])] as [[string, number | null][], string[]?] : [])] as WireMatch : null
    return [out ? `${kind}-out` : kind, n.factId, n.title, n.on!, n.hint, n.locale, source, ...(wm ? [wm] : [])] as GreatWire
  })
}
const decoded = new WeakMap<readonly GreatWire[], GreatRow[]>()
export function greatRowsOf(wire: readonly GreatWire[] | null | undefined): GreatRow[] {
  if (!wire?.length) return []
  const hit = decoded.get(wire); if (hit) return hit
  const rows = wire.map(([said, factId, title, on, hint, locale, src, wm]): GreatRow => {
    const sources = [src.length === 2 ? {title: src[0], publisher: src[0], url: src[1]} : {title: src[0], publisher: src[1], url: src[2]}]
    const night: ArchiveRef = {factId, title, on, year: Number(on.slice(0, 4)), precision: 'day', hint, locale, sources}
    if (wm) { const [home, away, homeGoals, awayGoals, u, note, sc, lu] = wm, us = u === 'a' ? 'away' as const : 'home' as const, ours = us === 'home' ? homeGoals : awayGoals, theirs = us === 'home' ? awayGoals : homeGoals
      night.match = {home, away, homeGoals, awayGoals, us, result: ours > theirs ? 'won' : ours < theirs ? 'lost' : 'drew', note, ...(sc ? {detail: {scorers: sc.map(([name, minute]) => ({name, minute})), lineup: lu ?? [], bench: []}} : {})}
      if (u === 'n') night.venue = 'neutral' }
    const kind = said.replace(/-out$/, '') as GreatKind
    return {kind, night, ...(kind !== said ? {out: true as const} : {})}
  })
  decoded.set(wire, rows); return rows
}
/** LIFE begins at six: a night before that is not his to live (and so never one before his birth) */
export const GREAT_FIRST_AGE = 6
/** the last age the server sends nights for */
export const GREAT_LAST_AGE = 70
/** a great night is remembered aloud ten years later at the soonest */
export const MEMORY_YEARS = 10
/** the morning after keeps for two weeks of the life; after that the paper is old */
export const MORNING_WEEKS = 2
/** the ticket and the fare, in the game's own coins */
export const TICKET = 3, FARE = 1
/** a night abroad: from eighteen, and it costs the train of the away list and the ticket */
export const TRIP_AGE = 18, FAR_FARE = TRIP.fare.train + TICKET

/** how far a presence goes: a presence is only ever lowered, never raised (rule: no fabricated attendance) */
export const PRESENCE_RANK: Readonly<Record<Presence, number>> = {inside: 4, late: 3, outside: 2, radio: 1, home: 0}
export const lowerOf = (a: Presence, b: Presence): Presence => (PRESENCE_RANK[a] <= PRESENCE_RANK[b] ? a : b)
const isPresence = (v: unknown): v is Presence => typeof v === 'string' && v in PRESENCE_RANK

const hash = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h }
/** the night's short id in flags and drama ids (no colon: a drama effect splits on it) */
export function greatKey(r: GreatRow): string {
  const k = r.night.factId.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
  return k.length <= 36 ? k : `${k.slice(0, 26)}-${hash(r.night.factId).toString(36)}`
}
export const nightId = (k: string) => `gn-${k}`, morningId = (k: string) => `gn-${k}-am`, memoryId = (k: string) => `gn-${k}-mem`
export const GREAT_WATCH = 'gn-watch', GREAT_TODAY = 'gn-today'
const dayFlag = (k: string) => `gn-day:${k}`, ageFlag = (k: string) => `gn-age:${k}`, withFlag = (k: string) => `gn-with:${k}`, inFlag = (k: string) => `gn-in:${k}`

/** the ages the story's main chapters stop at (a test holds them to the director's) */
export const STORY_AGES: ReadonlySet<number> = new Set([6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 21, 22, 23, 25, 26, 28, 30, 31, 33, 34, 36, 38, 40, 41, 42, 44, 46, 48, 50, 56, 60])
/** the nights he can live around this age: those of the year he is in (the street never talks in one year about "this week" of another), and those of the year before only when the story steps over that year; never after it, never before he is six */
export function greatNights(rows: readonly GreatRow[], born: number | null, age: number): GreatRow[] {
  if (born === null) return []
  const now = born + age
  return rows.filter(r => r.night.precision === 'day' && !!r.night.on && r.night.sources.length > 0 && r.night.year >= born + GREAT_FIRST_AGE && r.night.year <= now && r.night.year >= (STORY_AGES.has(age - 1) ? now : now - 1))
}

/* ─────────── who he goes with: read from his life, never chosen for him by a dice ─────────── */
export type Company = 'dad' | 'mate' | 'crew' | 'alone' | 'partner' | 'child'
type Life = {age: number; flags: Readonly<Record<string, unknown>>; bonds: Readonly<Record<string, number>>}
export function companyOf(s: Life, kind: GreatKind): Company {
  const f = s.flags
  if (s.age <= 12) return 'dad'
  const little = (f['love:kids'] === 'own' && !!f['story:parent']) || f['love:kids'] === 'godchild'
  if (s.age >= 30 && little) return 'child'
  if (s.age >= 20 && f['love:with'] === true) return 'partner'
  if (s.age >= 16 && s.age <= 35 && kind !== 'rout') return 'crew'
  if (s.age < 16 || (s.bonds.mate ?? 0) > 0) return 'mate'
  return 'alone'
}

/* ─────────── the words (data; facts filled at runtime) ─────────── */
const KIND: Record<GreatKind, string> = {title: 'the title', final: 'the final', europe: 'a European night', derby: 'the derby', rout: 'a night of goals'}
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
/** the approved day, printed: "2 May 2009" */
export const dayOf = (on: string): string => { const [y, m, d] = on.split('-').map(Number); return `${d} ${mk(MONTHS[(m ?? 1) - 1]!)} ${y}` }
const opponentOf = (n: ArchiveRef): string | null => (n.match ? nameOf(n.match.us === 'home' ? n.match.away : n.match.home) : null)
/** a night in another country: nobody runs for the last bus to it, and no boy queues for it with his father */
export const farAway = (r: GreatRow): boolean => r.kind === 'europe' && (r.night.match?.us === 'away' || r.night.venue === 'neutral')
/** an away night at home in this country, in another town: the supporters' coach, not the last bus */
const outOfTown = (r: GreatRow): boolean => r.kind === 'rout' && r.night.match?.us === 'away'
/** the names the archive records for that match: its scorers (most goals first), else its eleven, else none */
export function heroesOf(n: ArchiveRef): {names: string[]; scorers: boolean} {
  const d = n.match?.detail
  if (d?.scorers.length) { const by = new Map<string, number>(); for (const s of d.scorers) by.set(s.name, (by.get(s.name) ?? 0) + 1); return {names: [...by.entries()].sort((a, b) => b[1] - a[1]).map(e => e[0]), scorers: true} }
  if (d?.lineup.length === 11) return {names: [...d.lineup], scorers: false}
  return {names: [], scorers: false}
}
const list = (xs: readonly string[]) => (xs.length <= 1 ? xs.join('') : mk('{first} and {last}', {first: xs.slice(0, -1).join(', '), last: xs[xs.length - 1]!}))

const WITH: Record<Company, [speaker: string, line: string, along: string]> = {
  dad: ['dad', 'Shoes on. I’ve waited years to take you to one like this.', ' with Dad'],
  mate: ['mate', 'Everyone’s going. Everyone. Are you coming or what?', ' with your mate'],
  crew: ['mate', 'The crew meets at six. Flags, drums, the lot. You in?', ' with the crew'],
  alone: ['n', 'Nobody to ring. It doesn’t matter. A night like this, you go anyway.', ''],
  partner: ['partner', 'Go on. I can see it on your face. Just come back hoarse.', ' together'],
  child: ['child', 'Can I come? Please. I’ll stand still. I promise.', ' with the little one'],
}
/** the same people on a night played in another country */
const FAR: Record<Company, string> = {
  dad: 'It’s far. We hear it here, you and me.', mate: 'They’re playing abroad. Kiosk or kitchen? Pick.', crew: 'It’s abroad. Passport, scarf. You in?',
  alone: 'Nobody to ring. They’re far away tonight. You’ll be with them anyway.', partner: 'Go to them, or turn that radio up. But stop pacing.', child: 'How far is it? Can we hear it from here?',
}
/** nobody knows beforehand that a night will end in five: it opens as an ordinary one */
const PLAIN: Record<Company, string> = {
  dad: 'Come on. An ordinary one. Those are the best.', mate: 'Nothing on tonight. Coming?', crew: 'Nothing on tonight. Coming?',
  alone: 'Nobody to ring. You go out of habit.', partner: 'Go on, go. Be back for supper.', child: 'Can I come? Please. I’ll stand still. I promise.',
}
/** he has taken him before: Dad does not say it the same way twice */
const DAD_AGAIN: readonly string[] = ['Again? Good. Shoes.', 'You’re late. I’m never late.', 'Scarf on? Then we’re off.', 'You pick the step tonight.', 'Eat something. It’s a long night.', 'Coat. I’m not hearing it from your mother.']
/** the way in that is played inside the ground, by his age and the night */
function insideAct(c: Company, age: number, kind: GreatKind, year: number, before: number): {act: ActId; label: string; said: string} {
  if (c === 'dad') return {act: 'ticket-desk', label: 'Queue with Dad at the ticket desk', said: before ? 'Two. He knows the way.' : 'Two, please. One for him. His first one like this.'}
  if (c === 'child') return {act: 'ticket-desk', label: 'Queue at the ticket desk, the little one on your shoulders', said: 'Two, please. One of them is very small and very loud.'}
  if (age <= 17 || kind === 'rout') return {act: 'drum-tempo', label: 'Pay at the gate and get behind the drum', said: 'Under the stand, the drum already going. You find the beat.'}
  if (age >= 36) return {act: 'one-exposure', label: 'Pay in, and take one photo of the night', said: year >= 2008 ? 'You lift the phone, then lower it. Look first.' : 'One frame left on the roll. You wait for the moment.'}
  if (kind === 'derby') return {act: 'banner-crew', label: 'Pay in and help carry the banner', said: 'Forty metres of cloth and six of you under it.'}
  return {act: 'tifo-mosaic', label: 'Pay in and hold up your square of the mosaic', said: 'A coloured card on every seat. Yours is a corner.'}
}
const IN_AFTER: Record<string, [string, string, string]> = {
  'ticket-desk': ['The last two tickets in the row. You are in.', 'The queue nearly beat you. In at the whistle.', 'The window shuts two in front of you. You hear it from outside, through the wall.'],
  inside: ['Your part of it worked. The whole ground saw it.', 'Not perfect. Nobody noticed. Everybody sang.', 'You lost it for a minute. The night carried you anyway.'],
}
const PRES_SAID: Record<Presence, string> = {
  inside: 'Inside. I was inside. I can still tell you where I stood.',
  late: 'Inside, just. Up the steps as it kicked off.',
  outside: 'Outside the wall. I never saw it. I heard every second.',
  radio: 'At home, by the radio. I heard it before I ever saw it.',
  home: 'At home. I heard it from the street before the radio.',
}
const PRES_TOLD: Record<Presence, string> = {
  inside: 'You tell it from the stand: where you stood, who grabbed you, what it sounded like inside.',
  late: 'You tell it from the turnstile: in as it started, up the steps two at a time.',
  outside: 'You tell it from outside the wall: the roar first, the news after.',
  radio: 'You tell it from the kitchen: the radio, the dial, the shout through the window.',
  home: 'You tell it from home: the street knew before you did.',
}
const PRES_AFTER: Record<Presence, string> = {
  inside: 'You were inside for it.', late: 'You got in as it kicked off.', outside: 'You heard it from outside the wall.', radio: 'You heard it on the radio.', home: 'You heard it at home.',
}
/** his radio was the kiosk's: the same night, told from the counter */
const KIOSK_SAID = 'At the kiosk. He heard it first, then all of us.', KIOSK_TOLD = 'You tell it from the kiosk: his radio on the counter, nobody buying anything.'
/** he missed the last bus: it came to him on a shop's radio */
const GLASS_SAID = 'On a shop radio, with my nose to the glass.', GLASS_TOLD = 'You tell it from the shop window: a radio inside, your nose to the glass.'
const heardAt = (way: unknown, p: Presence, kiosk: string, glass: string): string | null => (p !== 'radio' ? null : way === 'kiosk' ? kiosk : way === 'bus' ? glass : null)
const TOLD_WITH: Record<Company | 'home' | 'kiosk' | 'wall' | 'next-room', string> = {
  dad: 'Your father. You say him first.', mate: 'Your mate, and his scarf.', crew: 'The crew, every one of them, by name.',
  alone: 'Nobody, you came alone. Then everybody around you.', partner: 'Your other half, hoarse for a week after.', child: 'The little one, on your shoulders.',
  home: 'Nobody. You, and the radio.', kiosk: 'Half the street, and the man from the kiosk.', wall: 'A hundred strangers without a ticket.', 'next-room': 'Your other half, in the next room.',
}
/** who really was beside him: he was asked by one lot and may have stayed in, and then they went without him */
function besideHim(r: GreatRow, company: Company, p: Presence, age: number, way: unknown): string {
  if (company === 'child' && p !== 'inside' && p !== 'late') return 'The little one, right beside you.'
  // his father takes him by the hand wherever they hear it; a boy's mate stands with him at the radio on a night abroad
  if (company === 'dad' || ((company === 'mate' || company === 'crew') && farAway(r) && age < TRIP_AGE)) return TOLD_WITH[company === 'crew' ? 'mate' : company]
  // they set out together and missed the bus, or the gate was shut on them: they were together all the same
  if (way && way !== 'kiosk' && way !== 'trip' && company !== 'alone') return TOLD_WITH[company] ?? TOLD_WITH.alone
  if (p === 'radio' || p === 'home') return way === 'kiosk' ? TOLD_WITH.kiosk : TOLD_WITH[company === 'partner' ? 'next-room' : 'home']
  return p === 'outside' ? TOLD_WITH.wall : TOLD_WITH[company] ?? TOLD_WITH.alone
}

/* ─────────── the way there: the real walk, in the hood's own places ─────────── */
/**
 * Each way in is a walk through the hood's own place ids (home → the street → the transport → the gate → the stand), so it
 * plays the same on the classic hood and on a club's real district (owner, 17.12.2026, PR 816): the street is named only
 * when the district hands its real name in at runtime (`street`); otherwise the line stays neutral.
 */
export type WayStep = 'home' | 'corner' | 'kiosk' | 'ticket' | 'station' | 'ground'
export const GREAT_WAY: Readonly<Record<'desk' | 'gate' | 'bus' | 'radio' | 'outside', readonly WayStep[]>> = {
  desk: ['home', 'corner', 'ticket', 'ground'],
  gate: ['home', 'corner', 'kiosk', 'ground'],
  bus: ['home', 'corner', 'station', 'ground'],
  radio: ['home'],
  outside: ['home', 'corner', 'ground'],
}
const STEP: Record<WayStep, string> = {
  home: 'Your door', corner: 'the corner, scarves already out', kiosk: 'the kiosk, the paper under your arm', ticket: 'the ticket window, the queue round the block',
  station: 'the stop, the last bus', ground: 'the gate, the steps, the stand',
}
/** the walk said as one line: the street only when the district names it */
export function walkLine(way: readonly WayStep[], street: string | null = null, shut = false): string {
  if (way.length === 1) return street ? mk('Your kitchen on {street}. The radio, the dial, the door left open to the street.', {street}) : mk('Your kitchen. The radio, the dial, the door left open to the street.')
  const steps = way.map((p, i) => i === 0 && street ? mk('Your door on {street}', {street}) : p === 'ground' && shut ? mk('the gate, shut; the wall, and the roar over it') : mk(STEP[p]))
  return `${steps.join(mk('. Then '))}.`
}
const wayOf = (choice: string, act: ActId | null): readonly WayStep[] => choice === 'in' ? (act === 'ticket-desk' ? GREAT_WAY.desk : GREAT_WAY.gate) : choice === 'bus' ? GREAT_WAY.bus : choice === 'radio' ? GREAT_WAY.radio : GREAT_WAY.outside

/* ─────────── building a drama with its words ─────────── */
type L = [string, string]
const ln = (ls: readonly L[]): DLine[] => ls.map(([who, text]) => ({who, text}))
/** every words key the drama prints, under the engine's own keys (index.ts → dramaKeys) */
export function wordsOf(d: Drama): Record<string, string> {
  // a line with a hole was said in his language when it was filled; every other line is said here
  const out: Record<string, string> = {[`dr.${d.id}.title`]: mk(d.title)}
  d.lines.forEach((l, i) => { out[`dr.${d.id}.l${i}`] = mk(l.text) })
  for (const c of d.choices) {
    const k = `dr.${d.id}.c.${c.id}`
    out[k] = mk(c.label); out[`${k}.note`] = mk(c.note)
    c.lines.forEach((l, i) => { out[`${k}.l${i}`] = mk(l.text) })
    if (c.actAfter) for (const t of ['clean', 'scrappy', 'missed'] as const) out[`${k}.act.${t}`] = mk(c.actAfter[t])
    if (c.short) { const ks = `${k}.short`; out[ks] = mk(c.short.label); out[`${ks}.note`] = mk(c.short.note); c.short.lines.forEach((l, i) => { out[`${ks}.l${i}`] = mk(l.text) }) }
  }
  return out
}
export type Built = {drama: Drama & {openFx: Effect[]}; words: Record<string, string>; storyWords: Record<string, string>; kind: 'night' | 'morning' | 'memory'; row: GreatRow}
const origin = (r: GreatRow, beat: string) => [`archive:${r.night.factId}`, ...r.night.sources.map(s => `source:${s.publisher}`), `owner-2026-12-17:great-nights:${beat}`]

type State = {age: number; week?: number; day?: number | string; money: number; flags: Readonly<Record<string, unknown>>; bonds: Readonly<Record<string, number>>}
const todayOf = (s: State) => `${s.week ?? 0}:${s.day ?? ''}`

/** the great nights he has already lived: the tenth does not open like the first */
const livedBefore = (s: State, k: string): number => Object.keys(s.flags).filter(f => f.startsWith('gn-day:') && f !== dayFlag(k)).length
/** THE BUILD-UP AND THE NIGHT */
export function nightDrama(r: GreatRow, s: State, place: string, street: string | null = null): Built {
  const k = greatKey(r), id = nightId(k), n = r.night, opp = opponentOf(n), company = companyOf(s, r.kind), [sp, near, along] = WITH[company], today = todayOf(s), before = livedBefore(s, k)
  const far = farAway(r), rout = r.kind === 'rout', big = r.kind === 'title' || r.kind === 'final', kind = mk(KIND[r.kind]), goes = far && s.age >= TRIP_AGE
  const said = far ? (company === 'crew' && !goes ? FAR.mate : FAR[company]) : rout ? PLAIN[company] : company === 'dad' && before ? DAD_AGAIN[(before - 1) % DAD_AGAIN.length]! : near
  const mark: Effect[] = [{flag: GREAT_WATCH, v: k}, {flag: dayFlag(k), v: today}, {flag: ageFlag(k), v: s.age}, {flag: withFlag(k), v: company}]
  const inn = insideAct(company, s.age, r.kind, n.year, rout ? 1 : before), ia = inn.act === 'ticket-desk' ? IN_AFTER['ticket-desk']! : IN_AFTER.inside!
  const bond: Effect[] = company === 'dad' ? [{bond: 'dad', n: 1}] : company === 'mate' || company === 'crew' ? [{bond: 'mate', n: 1}] : company === 'partner' ? [{bond: 'partner', n: 1}] : company === 'child' ? [{bond: 'child', n: 1}] : []
  const pays = company !== 'dad'
  const radioShort = {label: 'No money for a ticket. Home, and the radio', lines: ln([['n', 'You count it twice. It isn’t there. Home, then, with the radio on loud.'], ['n', walkLine(GREAT_WAY.radio, street)]]), note: 'No ticket. You heard it at home, on the radio.', presence: 'radio' as const, fx: mark}
  const radio: DChoice = {id: 'radio', label: 'Stay in with the radio', lines: ln([['n', walkLine(GREAT_WAY.radio, street)], ['n', 'The dial between two stations until the voice comes clear.']]), note: 'You heard it on the radio, at home.', act: 'radio-dial', presence: 'radio', aff: 0, trust: 0,
    actAfter: {clean: 'Clear as a bell. Every word of it.', scrappy: 'Crackle, then the roar. Enough.', missed: 'Static at the worst moment. You heard the street before the radio.'}, /* (the crew went without him: nothing is owed for staying in) */ fx: far && !(goes && company === 'crew') ? [...mark, ...bond] : mark}
  // another country: home and its radio, the kiosk and its radio, and for a grown man the journey itself
  const abroad: DChoice[] = [
    radio,
    {id: 'kiosk', label: 'Stand at the kiosk. His radio is louder', lines: ln([['n', 'He turns it to face the street. For two hours nobody buys a thing.']]), note: 'You heard it at the kiosk, with half the street.', presence: 'radio', aff: 0, trust: 0, fx: [...mark, {flag: inFlag(k), v: 'kiosk'}, {bond: 'kiosk', n: 1}]},
    ...(goes ? [{id: 'trip', label: 'Go. Passport, scarf, two shirts', lines: ln([['n', 'A plane, a bus, a corner of somebody else’s ground. All of you in one corner, louder than the rest.']]), note: 'You were there, in the away corner.', act: 'pocket-check' as const, presence: 'inside' as const, aff: 0, trust: 0,
      actAfter: {clean: 'Passport, ticket, scarf. In that order. You were the first in the line.', scrappy: 'The ticket was in the other pocket. It always is.', missed: 'The scarf stayed on the chair. Somebody in the corner lent you half of his.'},
      // the little one and his other half stay at home: who was beside him that night is told as it was
      fx: [...mark, ...(company === 'child' || company === 'partner' ? [{flag: withFlag(k), v: 'alone'}] : bond), {flag: inFlag(k), v: 'trip'}, {money: -FAR_FARE}], needs: {money: FAR_FARE},
      short: {label: 'You count the fare twice. Home, and the radio', lines: ln([['n', walkLine(GREAT_WAY.radio, street)]]), note: 'No fare. You heard it at home, on the radio.', presence: 'radio' as const, fx: mark}}] : []),
  ]
  const coach = outOfTown(r)
  const atHome = (): DChoice[] => [
    {id: 'in', label: inn.label, lines: ln([['n', walkLine(wayOf('in', inn.act), street)], ['n', inn.said]]), note: rout ? 'An ordinary night' : mk('In for {kind}{along}.', {kind, along: along && mk(along)}), act: inn.act, actAfter: {clean: ia[0], scrappy: ia[1], missed: ia[2]}, presence: 'inside', aff: 0, trust: 0,
      fx: [...mark, {flag: inFlag(k), v: inn.act}, ...(pays ? [{money: -TICKET * (company === 'child' ? 2 : 1)}] : []), ...bond], ...(pays ? {needs: {money: TICKET * (company === 'child' ? 2 : 1)}, short: radioShort} : {})},
    {id: 'bus', label: coach ? mk('Run for the supporters’ coach{along}', {along: along && mk(along)}) : mk('Run for the last bus{along}', {along: along && mk(along)}), lines: ln(coach ? [['n', 'The coach, engine running, scarves out of every window.']] : [['n', walkLine(GREAT_WAY.bus, street)], ['n', 'The last bus, standing room only, scarves out of every window.']]), note: coach ? 'The coach. In as it kicked off.' : 'The last bus. In as it kicked off.', act: 'last-bus', presence: 'late', aff: 0, trust: 0,
      actAfter: {clean: 'Through the turnstile as the whistle goes. You are in.', scrappy: 'In at kick-off, out of breath, up the steps two at a time.', missed: coach ? 'The coach pulls away without you. You hear it on a shop radio, nose to the glass.' : 'The bus pulls away without you. You hear it on a shop radio, nose to the glass.'},
      fx: [...mark, {flag: inFlag(k), v: 'bus'}, {money: -FARE}, ...bond], needs: {money: FARE},
      short: coach ? {label: 'No fare. Home, and the radio', lines: ln([['n', walkLine(GREAT_WAY.radio, street)]]), note: 'No fare. You heard it at home, on the radio.', presence: 'radio', fx: mark}
        : {label: 'No fare. Walk it, and hear it from outside', lines: ln([['n', 'You walk. By the time you get there the gates are shut.'], ['n', walkLine(GREAT_WAY.outside, street, true)]]), note: 'You walked. You heard it from outside the wall.', presence: 'outside', fx: mark}},
    radio,
    {id: 'outside', label: 'No ticket. Stand outside under the lights', lines: ln([['n', walkLine(GREAT_WAY.outside, street, true)], ['n', 'A hundred others without tickets, reading the game off the roar.']]), note: 'Outside the wall, reading it off the roar.', act: 'terrace-echo', presence: 'outside', aff: 0, trust: 0,
      actAfter: {clean: 'You read every chance off the noise. You knew the goal before the radio did.', scrappy: 'Some of it you guessed. The last roar you didn’t need to.', missed: 'The noise came in waves you couldn’t read. Then one you could.'}, fx: mark},
  ]
  const choices = far ? abroad : atHome(), day = dayOf(n.on!)
  const lines = ln([
    ['n', rout ? (opp ? mk('{opp}. Nobody on the street mentions it.', {opp}) : 'A match nobody on the street mentions.') : opp ? mk('All week the street talks about one thing: {kind} against {opp}.', {kind, opp}) : mk('All week the street talks about one thing: {kind}.', {kind})],
    [sp, said],
    ['n', big || (!before && !rout && !r.out) ? mk('{day}. The kind of night people talk about for years.', {day}) : far ? mk('{day}. Every window on the street has a radio in it.', {day}) : mk('{day}. The street empties early.', {day})],
  ])
  const drama = {id, origin: origin(r, 'night'), who: `at:${place}`, from: s.age, to: s.age, title: rout ? 'An ordinary night' : mk('The build-up · {kind}', {kind}), lines, choices, openFx: [{flag: GREAT_TODAY, v: today}] as Effect[]}
  return {drama, words: wordsOf(drama), storyWords: {}, kind: 'night', row: r}
}

/** THE MORNING AFTER: the street talks about the night's heroes (only the names the archive records for that match) */
const PAPER: Record<string, [string, string]> = {
  kiosk: ['kiosk', 'The back page is pegged up on the kiosk'],
  corner: ['mate', 'Your mate has the paper rolled up like a baton'],
  home: ['neighbour', 'The neighbour waves the paper over the fence'],
}
export function morningDrama(r: GreatRow, s: State, place: string): Built {
  const k = greatKey(r), id = morningId(k), n = r.night, [sp, paper] = PAPER[place] ?? PAPER.kiosk!, h0 = heroesOf(n), h = {names: h0.names.map(nameOf), scorers: h0.scorers}, first = h.scorers ? h.names[0]! : '', title = titleShown(n.title)!
  const pres = isPresence(s.flags[`pres:${nightId(k)}`]) ? s.flags[`pres:${nightId(k)}`] as Presence : 'home'
  const keep = `gn-paper-${k}`, today = todayOf(s)
  const cheer = r.out ? 'Won it. Still out. Proud anyway.' : h.scorers ? (h.names.length === 1 ? mk('{first}! Did you see {first}? I’ll be saying that name till I die.', {first}) : mk('{names}! I’ll be saying those names till I die.', {names: list(h.names)}))
    : h.names.length ? mk('Read the eleven out with me: {names}. Every one of them.', {names: list(h.names)}) : 'What a night. Nobody on this street slept.'
  const sing = h.scorers ? mk('Sing “{first}” down the street', {first}) : h.names.length ? 'Sing the eleven, name by name' : 'Sing last night’s song down the street'
  const choices: DChoice[] = [
    {id: 'paper', label: 'Buy the paper and keep the back page', lines: ln([['n', 'You fold it so the score is on the outside.']]), note: mk('The back page is yours: “{title}”.', {title}), needs: {money: FARE}, fx: [{money: -FARE}, {keep}], aff: 0, trust: 0,
      short: {label: 'Read it over somebody’s shoulder', lines: ln([['n', 'You read it twice over a stranger’s shoulder. He lets you.']]), note: 'You read the paper over a stranger’s shoulder.'}},
    {id: 'sing', label: sing, lines: ln([['n', 'The street joins in by the second line.']]), note: h.scorers ? mk('You sang {first} down the street. The street sang back.', {first}) : 'You sang it down the street. The street sang back.', fx: [{rep: 1}], aff: 0, trust: 0},
    {id: 'tell', label: 'Tell them where you were', lines: ln([['n', heardAt(s.flags[inFlag(k)], pres, KIOSK_TOLD, GLASS_TOLD) ?? PRES_TOLD[pres]]]), note: 'You told it as it was.', fx: [{bond: sp, n: 1}], aff: 0, trust: 0},
  ]
  const drama = {id, origin: origin(r, 'morning'), who: `at:${place}`, from: s.age, to: s.age, title: mk('The morning after · {kind}', {kind: mk(KIND[r.kind])}),
    lines: ln([['n', mk('The morning after. {paper}: “{title}”.', {paper: mk(paper), title})], [sp, cheer]]), choices, openFx: [{flag: GREAT_TODAY, v: today}] as Effect[]}
  return {drama, words: wordsOf(drama), storyWords: {[`story.keep.${keep}`]: mk('The back page: “{title}”', {title})}, kind: 'morning', row: r}
}

/** YEARS LATER: "Where were you that night?", answered from the presence he really had */
export function memoryDrama(r: GreatRow, s: State, place: string): Built | null {
  const k = greatKey(r), id = memoryId(k), n = r.night, p = s.flags[`pres:${nightId(k)}`]
  if (!isPresence(p)) return null
  const company = (s.flags[withFlag(k)] as Company | undefined) ?? 'alone', little = (s.flags['love:kids'] === 'own' && !!s.flags['story:parent']) || s.flags['love:kids'] === 'godchild'
  const asker = s.age >= 30 && little ? 'child' : 'mate'
  const beside = besideHim(r, company, p, Number(s.flags[ageFlag(k)] ?? s.age), s.flags[inFlag(k)])
  const choices: DChoice[] = [
    {id: 'true', label: 'Tell it as it was', lines: ln([['hero', heardAt(s.flags[inFlag(k)], p, KIOSK_SAID, GLASS_SAID) ?? PRES_SAID[p]]]), note: 'You told it as it was.', aff: 0, trust: 0, fx: [{rep: 1}]},
    // nobody to name, or a hundred he never knew: said, not played
    {id: 'who', label: 'Name everyone who was with you', lines: ln([['n', beside]]), aff: 0, trust: 0,
      ...(beside === TOLD_WITH.home ? {note: 'You said it plainly: you and the radio.'} : beside === TOLD_WITH.wall ? {note: 'You never learned their names. You remember the noise.'}
        : {note: 'You named everybody who was with you that night.', act: 'who-was-there' as const, actAfter: {clean: 'Every name, in order. Nobody left out.', scrappy: 'You missed one. You remember him on the way home.', missed: 'The names blur. The night doesn’t.'}})},
    {id: 'small', label: '“Around.” Leave it at that', lines: ln([['n', 'Some nights you keep for yourself.']]), note: 'You kept that night to yourself.', aff: 0, trust: 0},
  ]
  const drama = {id, origin: origin(r, 'memory'), who: `at:${place}`, from: s.age, to: s.age, title: 'Where were you that night?',
    lines: ln([['n', mk('Years later, somebody brings it up, the way people do: {day}, “{title}”.', {day: dayOf(n.on!), title: titleShown(n.title)!})], [asker, 'Where were you that night?']]), choices, openFx: [{flag: GREAT_TODAY, v: todayOf(s)}] as Effect[]}
  return {drama, words: wordsOf(drama), storyWords: {}, kind: 'memory', row: r}
}

/* ─────────── what a great night has for him here, today ─────────── */
export const NIGHT_PLACES: readonly string[] = ['home', 'kiosk', 'corner', 'station', 'ticket', 'ground']
export const MORNING_PLACES: readonly string[] = ['kiosk', 'corner', 'home']
export const MEMORY_PLACES: readonly string[] = ['ground', 'corner', 'kiosk', 'hall']
const weekOf = (v: unknown): number | null => { const w = typeof v === 'string' ? Number(v.split(':')[0]) : NaN; return Number.isFinite(w) ? w : null }

/** what is in front of him at this age: a station of younger years he never took does not hold a great night back for the rest of his life */
export const waitingNow = (state: {age: number}, offered: readonly {id: string; age: number}[]): string[] => offered.filter(m => m.age >= state.age).map(m => m.id)
/** the days of the recorded nights behind him (chapters and conversations he has lived) and in front of him now */
export function nightDays(nights: Readonly<Record<string, {on?: string | null; precision?: string} | undefined>>, state: {done: readonly string[]; flags: Readonly<Record<string, unknown>>}, offered: readonly string[]): {lived: string[]; ahead: string[]} {
  const day = (id: string) => { const n = nights[id]; return n?.precision === 'day' && n.on ? [n.on] : [] }
  return {lived: Object.keys(nights).filter(id => state.done.includes(id) || !!state.flags[`dr:${id}`]).flatMap(day), ahead: offered.filter(id => !state.done.includes(id)).flatMap(day)}
}

export function greatAt(o: {rows: readonly GreatRow[]; born: number | null; place: string; state: State; /** the real street of his home, only from a club's district data at runtime */ street?: string | null; /** the days of the recorded nights he has lived in his chapters */ lived?: readonly string[]; /** the days of the recorded nights his chapters offer him now */ ahead?: readonly string[]}): Built | null {
  const s = o.state, f = s.flags, today = todayOf(s)
  if (o.born === null || !o.rows.length || f[GREAT_TODAY] === today || f[GREAT_WATCH]) return null
  const lived = o.rows.filter(r => !!f[`dr:${nightId(greatKey(r))}`])
  // the morning after: a later day than the night, within two weeks of it
  if (MORNING_PLACES.includes(o.place)) for (const r of lived) {
    const k = greatKey(r), was = f[dayFlag(k)], wk = weekOf(was)
    if (f[`dr:${morningId(k)}`] || was === today || wk === null || (s.week ?? 0) - wk > MORNING_WEEKS) continue
    return morningDrama(r, s, o.place)
  }
  // years later: "Where were you that night?"
  if (MEMORY_PLACES.includes(o.place)) for (const r of lived) {
    const k = greatKey(r), at = Number(f[ageFlag(k)])
    if (f[`dr:${memoryId(k)}`] || !Number.isFinite(at) || s.age < at + MEMORY_YEARS) continue
    const m = memoryDrama(r, s, o.place); if (m) return m
  }
  // the build-up and the night: the earliest great night of these years he has not lived, and never one older than the last he did
  // (the last of any scene: a great night never walks back behind a chapter's night, and waits for a chapter whose night came first)
  if (NIGHT_PLACES.includes(o.place)) {
    const last = lived.reduce((d, x) => ((x.night.on ?? '') > d ? x.night.on! : d), [...(o.lived ?? [])].sort().at(-1) ?? ''), first = [...(o.ahead ?? [])].sort()[0] ?? '9999'
    const r = greatNights(o.rows, o.born, s.age).filter(x => (x.night.on ?? '') > last && x.night.on! < first && !f[`dr:${nightId(greatKey(x))}`]).sort((a, b) => (a.night.on ?? '').localeCompare(b.night.on ?? ''))[0]
    if (r) return nightDrama(r, s, o.place, o.street ?? null)
  }
  return null
}

/** the names of what these nights left him (their stubs, their back pages), from the club's own rows: a life opened again calls them the same */
export function greatKeepWords(rows: readonly GreatRow[], keeps: readonly string[]): Record<string, string> {
  const out: Record<string, string> = {}
  for (const r of rows) { const k = greatKey(r), title = titleShown(r.night.title)
    if (!title) continue
    if (keeps.includes(`gn-stub-${k}`)) out[`story.keep.gn-stub-${k}`] = mk('Your ticket stub: {title}', {title})
    if (keeps.includes(`gn-paper-${k}`)) out[`story.keep.gn-paper-${k}`] = mk('The back page: “{title}”', {title}) }
  return out
}
/** the year of each night, by its key */
export const greatYears = (rows: readonly GreatRow[]): Record<string, number> => Object.fromEntries(rows.flatMap(r => (r.night.on ? [[greatKey(r), Number(r.night.on.slice(0, 4))]] : [])))

/** what the act did to the presence: a ticket desk missed is a night outside, a last bus missed a night on the radio; never higher */
export function afterAct(choice: string, tier: unknown, was: Presence, inAct: unknown = null): Presence {
  if (tier !== 'missed' || choice.endsWith('!short')) return was
  const now: Presence = choice === 'in' && inAct === 'ticket-desk' ? 'outside' : choice === 'bus' ? 'radio' : was
  return lowerOf(now, was)
}

/**
 * After the night (and its act): the archive night's own link, the presence made honest by the act, and the words the
 * watch card's fallback prints (the row's title, and what he really did). Null when no night is waiting.
 */
export function greatWatch(rows: readonly GreatRow[], flags: Readonly<Record<string, unknown>>): {night: ArchiveRef | null; mission: string; fx: Effect[]; storyWords: Record<string, string>} | null {
  const k = flags[GREAT_WATCH]
  if (typeof k !== 'string' || !k) return null
  const r = rows.find(x => greatKey(x) === k) ?? null, id = nightId(k), fx: Effect[] = [{flag: GREAT_WATCH, v: ''}]
  const was = flags[`pres:${id}`], choice = String(flags[`dr:${id}`] ?? '')
  let pres: Presence | null = isPresence(was) ? was : null
  if (pres) { const now = afterAct(choice, flags[`dr:${id}:act`], pres, flags[inFlag(k)]); if (now !== pres) { fx.push({flag: `pres:${id}`, v: now}); pres = now } }
  if (!r) return {night: null, mission: id, fx, storyWords: {}}
  // the stub is torn at the turnstile: only a night he got into leaves one
  const stub = `gn-stub-${k}`, inn = pres === 'inside' || pres === 'late'
  if (inn) fx.push({keep: stub})
  return {night: r.night, mission: id, fx, storyWords: {...(inn ? greatKeepWords([r], [stub]) : {}), [`story.m.${id}.title`]: titleShown(r.night.title)!, [`story.m.${id}.aftermath`]: mk(pres ? PRES_AFTER[pres] : PRES_AFTER.home)}}
}
