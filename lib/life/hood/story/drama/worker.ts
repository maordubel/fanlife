/**
 * LIFE · the hood — THE WORKER's conversations, read the way THE WORKER read them (rule life-restoration-cast).
 *
 * THE WORKER's own LIFE held 1,278 conversations (1983–2026): who you meet, a branch chosen by what has happened,
 * lines, choices, and what each choice leaves. They are its canon, so they play on its club only, and they arrive
 * lazily (`loadWorker`), so no other club downloads a line of them. A conversation is THERE with its person (a person
 * of the street, one of the cast book) or at a place (`at:<place>`: the kiosk, the pitch, the hall, home), in the
 * years THE WORKER sets it. Each opening plays the first branch whose condition holds, once: a branch already lived is
 * not played again, but a later one (a callback) is. A branch's own effects land when it opens; a choice's when it is
 * taken. Built as a drama (types.ts), so the same talk, acts, films and memory carry it. Pure except the loader.
 */
import {MATCHDAY, type Cond, type Effect, type StoryState} from '../types'
import type {ActId} from '../script/types'
import {tellerSays} from '../../speech/teller'
import {placeKey, saidHere, spotOf} from '../../speech/where'
import type {DChoice, DLine, Drama, Presence} from './types'

export const WORKER_CLUB = 'hapoel-tel-aviv'
type WEffect = Effect | {rel: string; axis: 'aff' | 'trust' | 'cool'; n: number}
type WCond = Record<string, unknown>
export type WChoice = {id: string; key: string; when?: WCond; note?: string; fx?: WEffect[]; toasts?: string[]; next?: string; act?: ActId; pres?: Presence}
export type WBranch = {when?: WCond; lines?: [string, string][]; fx?: WEffect[]; toasts?: string[]; next?: string; act?: ActId; pres?: Presence; choices?: WChoice[]}
export type WTalk = {giver: string; from: number; to: number; src: string; b: WBranch[]; /** nothing in it is THE WORKER's club's alone: every club plays it, with its own people and colours */ port?: true}
export type WorkerData = {talks: Record<string, WTalk>; words: Record<string, string>; /** the every-club version of a line, where it names somebody: `{hero}`, `{dad}`, `{colour}` … */ ported?: Record<string, string>}
/** the colour a club's people say when THE WORKER's people say “red” */
export const CLUB_COLOUR: Readonly<Record<string, string>> = {'hapoel-tel-aviv': 'red', 'hapoel-petah-tikva': 'blue', 'aek-athens': 'yellow', panathinaikos: 'green', olympiacos: 'red', celtic: 'green', 'st-pauli': 'brown',
  'partizan-belgrade': 'black-and-white', fenerbahce: 'yellow-and-navy', 'raja-casablanca': 'green', 'zrinjski-mostar': 'red', atalanta: 'black-and-blue'}
/** the same colour in Hebrew, by gender and number: him, her, them, them (f) */
const HE_COLOUR: Readonly<Record<string, readonly [string, string, string, string]>> = {green: ['ירוק', 'ירוקה', 'ירוקים', 'ירוקות'], blue: ['כחול', 'כחולה', 'כחולים', 'כחולות'], yellow: ['צהוב', 'צהובה', 'צהובים', 'צהובות'], brown: ['חום', 'חומה', 'חומים', 'חומות']}
const HE_RED: Readonly<Record<string, number>> = {'אדום': 0, 'אדומה': 1, 'אדומים': 2, 'אדומות': 3}
/** red that is nobody's club: an editor's pen, a card, a light */
const PLAIN_RED = /red (?:circle|pen|pencil|card|light|line|wine|eyes)|(?:עיגול|עט|כרטיס|אור|קו|יין|עיניים) (?:ב)?אדו/i
/** THE WORKER's red is his club's: at another club the shirt, the scarf, the sign and the shout are that club's own colour (26.12.2026: the end of Panathinaikos shouted "Red") */
export function ownColour(t: string, club: string): string {
  const col = CLUB_COLOUR[club]; if (!col || col === 'red' || col.includes('-') || PLAIN_RED.test(t)) return t
  const he = HE_COLOUR[col], en = t.replace(/\b(R|r)ed\b/g, (_, r: string) => r === 'R' ? col.charAt(0).toUpperCase() + col.slice(1) : col)
  return he ? en.replace(/(^|[^א-ת])([ושהבלמכ]{0,3})(אדומים|אדומות|אדומה|אדום)(?![א-ת])/g, (_, b: string, a: string, w: string) => b + a + he[HE_RED[w]!]) : en
}
/** a ported line with the club's own names in it; an unknown name stays the role's own word */
export function fillPorted(t: string, nameOf: (who: string) => string, club: string): string {
  const col = CLUB_COLOUR[club] ?? 'club'
  return ownColour(t, club).replace(/\{(\w+)\}/g, (m, k: string) => k === 'colour' ? col : k === 'Colour' ? col.charAt(0).toUpperCase() + col.slice(1) : nameOf(k) || m)
}

/**
 * The clubs whose LIFE may play THE WORKER's hall talks (its basketball hall, and every talk that speaks of basketball):
 * research manual §8 ("football and basketball where documented"; Panathinaikos "own basketball anchors", Olympiacos "own
 * football and basketball stories"), world.json (Panathinaikos: the indoor hall beside the ground, The Indian's Tomb), and
 * the owner's list (17.12.2026: AEK, Partizan and Fenerbahçe too). Everywhere else the hall keeps quiet: no club is given
 * a basketball past its record does not show (Zrinjski's pack disables a basketball route outright).
 */
export const BASKETBALL_CLUBS: ReadonlySet<string> = new Set([WORKER_CLUB, 'olympiacos', 'panathinaikos', 'aek-athens', 'partizan-belgrade', 'fenerbahce'])
const COURT = /basket|\bhoops?\b|euroleague|\bdunk/i
let COURTS: Set<string> | null = null
/** a talk of THE WORKER's hall: given at the hall, or speaking of basketball in any of its words */
export function courtTalk(conv: string): boolean {
  if (!DATA) return false
  if (!COURTS) {
    COURTS = new Set(Object.entries(DATA.talks).filter(([, t]) => t.giver === 'at:hall').map(([c]) => c))
    for (const src of [DATA.words, DATA.ported ?? {}]) for (const [k, v] of Object.entries(src)) if (COURT.test(v)) COURTS.add(k.slice(3).split('|')[0]!)
  }
  return COURTS.has(conv)
}
/** may this club play this talk: THE WORKER's club all of it; another club the ported ones, the hall's only with basketball */
const playsOn = (conv: string, t: WTalk, club: string): boolean => club === WORKER_CLUB || (!!t.port && (BASKETBALL_CLUBS.has(club) || !courtTalk(conv)))

let DATA: WorkerData | null = null
/** THE WORKER's conversations, once (its club only); the words join the hood's table */
export async function loadWorker(addWords: (w: Record<string, string>) => void, club: string = WORKER_CLUB, nameOf: (who: string) => string = () => ''): Promise<WorkerData> {
  if (!DATA) DATA = (await import('./worker-talks.gen')).DATA
  addWords(club === WORKER_CLUB ? DATA.words : Object.fromEntries(Object.entries(DATA.words).map(([k, v]) => [k, DATA!.ported?.[k] ? fillPorted(DATA!.ported[k]!, nameOf, club) : ownColour(v, club)])))
  return DATA
}
/** (tests and the QA stand set the data directly) */
export const setWorker = (d: WorkerData | null): void => { DATA = d; COURTS = null }
export const workerReady = (): boolean => !!DATA

type S = Pick<StoryState, 'flags' | 'money' | 'keeps' | 'bonds' | 'age'> & {week?: number; day?: number | string}
const STREET = ['dad', 'mate', 'kiosk', 'neighbour']
const num = (v: unknown) => Number(v ?? 0) || 0
const COIN = 1500
/** THE WORKER's condition, against the hood's life: its flags live under `wk:`, its money is the hood's coins */
export function wkHolds(c: WCond | undefined, s: S): boolean {
  if (!c) return true
  for (const [k, v] of Object.entries(c)) {
    const o = v as Record<string, unknown>
    switch (k) {
      case 'flag': if (!s.flags[`wk:${v}`]) return false; break
      case 'notFlag': if (s.flags[`wk:${v}`]) return false; break
      case 'flagIs': if (s.flags[`wk:${o.flag}`] !== o.value) return false; break
      case 'all': if (!(v as WCond[]).every(x => wkHolds(x, s))) return false; break
      case 'any': if (!(v as WCond[]).some(x => wkHolds(x, s))) return false; break
      case 'none': if ((v as WCond[]).some(x => wkHolds(x, s))) return false; break
      case 'minAgorot': if (s.money * COIN < num(v)) return false; break
      case 'hasItem': if (!s.keeps.includes(`w-${String(v)}`)) return false; break
      case 'lacksItem': if (s.keeps.includes(`w-${String(v)}`)) return false; break
      case 'relationshipMemory': if (!s.flags[`mem:${who(String(o.who))}:${o.eventId}`]) return false; break
      case 'relationship': case 'bond': { const w = who(String(o.who)); if ((STREET.includes(w) ? num(s.bonds[w]) : num(s.flags[`aff:${w}`])) <= 0) return false; break }
      // the minute of a match, the laces, the gate, the army route: THE WORKER's own clock and engines, not the hood's
      default: return false
    }
  }
  return true
}
const WHO: Readonly<Record<string, string>> = {kobi: 'dad', ofir: 'mate', rafi: 'kiosk', shopkeeper: 'kiosk', batya: 'neighbour', neighbour: 'neighbour', michel: 'organiser'}
const who = (w: string) => WHO[w] ?? w

export const workerDramaId = (conv: string, branch: number) => `wk-${conv}-${branch}`
export const playedFlag = (conv: string) => `wkb:${conv}`
export const workerDayFlag = (who: string) => `wk-day:${who}`
const played = (s: S, conv: string): number[] => String(s.flags[playedFlag(conv)] ?? '').split(',').filter(Boolean).map(Number)
/** the branch of a conversation that plays now, or null (none holds, or the one that holds was lived) */
export function branchNow(t: WTalk, conv: string, s: S): number | null {
  const i = t.b.findIndex(b => wkHolds(b.when, s))
  return i < 0 || played(s, conv).includes(i) ? null : i
}
const today = (s: S) => `${s.week ?? 0}:${s.day ?? ''}`
/** what speaks of a match that is on today. In THE WORKER every one of its days was the day of a match; here the week has seven, and the radio of a Monday
 *  said "It is happening now. Without you." (played 29.12.2026) */
export const OF_THE_DAY: ReadonlySet<string> = new Set(['radio', 'radio-a6', 'radio-a6-dead', 'ofir-matchday', 'neighbour', 'kiosk-man', 'route-shelter', 'route-stream-1990', 'kobi-out-late', 'terrace-fan', 'gate-family', 'a5-kickoff', 'a6-half', 'kobi-a5-gate',
  'kobi-table-1990', 'ofir-1990', 'kiosk-man-1990', 'kobi-gate-1990', 'ticket-window-1990', 'ofir-ground-1990', 'vendor-1990', 'uc-radio-1990', 'uc-lanes-1990'])
const onItsDay = (conv: string, s: S): boolean => !OF_THE_DAY.has(conv) || s.day === undefined || s.day === MATCHDAY
/** THE WORKER's conversation this person (or this place: `at:<place>`) has for him now; one a day each */
export function workerFor(o: {who: string; club: string; state: S; any?: boolean}): {conv: string; branch: number} | null {
  if (!DATA) return null
  if (!o.any && o.state.flags[workerDayFlag(placeKey(o.who))] === today(o.state)) return null
  for (const [conv, t] of Object.entries(DATA.talks)) {
    if (!saidHere(spotOf(conv, t.giver), o.who) || o.state.age < t.from || o.state.age > t.to || !playsOn(conv, t, o.club) || !onItsDay(conv, o.state)) continue
    const b = branchNow(t, conv, o.state)
    if (b !== null) return {conv, branch: b}
  }
  return null
}
/** a conversation of these that can be played now, whoever gives it: one that belongs to a place and not to a chance meeting (the
 *  stand's own: speech/staged.ts). The day's one-conversation limit is not asked: this one is not a visit to that person */
export function workerTalkNow(convs: readonly string[], state: S, club: string): {conv: string; branch: number; who: string} | null {
  for (const conv of convs) {
    const t = DATA?.talks[conv]; if (!t || state.age < t.from || state.age > t.to || !playsOn(conv, t, club)) continue
    const b = branchNow(t, conv, state); if (b !== null) return {conv, branch: b, who: t.giver}
  }
  return null
}
/** a choice's effects, made the hood's own: a relationship step is a bond (the street) or fondness / trust (anyone else) */
function own(fx: readonly WEffect[] | undefined, s: S): Effect[] {
  const out: Effect[] = []
  const acc: Record<string, number> = {}
  for (const e of fx ?? []) {
    if (!('rel' in e)) { out.push(e); continue }
    if (e.axis === 'cool') { const k = `aff:${e.rel}`; acc[k] = (acc[k] ?? num(s.flags[k])) - 1; continue }
    if (STREET.includes(e.rel) || e.rel === 'child') { if (e.axis === 'aff') out.push({bond: e.rel, n: e.n}); continue }
    const k = `${e.axis}:${e.rel}`; acc[k] = (acc[k] ?? num(s.flags[k])) + e.n
  }
  for (const [k, v] of Object.entries(acc)) out.push({flag: k, v})
  return out
}
const warm = (fx: readonly WEffect[] | undefined) => (fx ?? []).some(e => ('rel' in e && e.n > 0 && e.axis !== 'cool') || ('bond' in e && e.n > 0))
const cold = (fx: readonly WEffect[] | undefined) => (fx ?? []).some(e => ('rel' in e && (e.n < 0 || e.axis === 'cool')) || ('bond' in e && e.n < 0))
const noteOf = (fx: readonly WEffect[] | undefined, pres?: Presence) => warm(fx) ? 'dr.wk.note.warm' : cold(fx) ? 'dr.wk.note.cold' : pres ? `dr.wk.note.${pres}` : (fx ?? []).some(e => 'keep' in e) ? 'dr.wk.note.keep' : 'dr.wk.note.plain'
export const WORKER_NOTE_WORDS: Readonly<Record<string, string>> = {
  'dr.wk.note.warm': 'They will remember it.', 'dr.wk.note.cold': 'It cost something between you.', 'dr.wk.note.keep': 'Something for the Box.', 'dr.wk.note.plain': 'It stays with this life.',
  'dr.wk.note.inside': 'You were there.', 'dr.wk.note.late': 'You got there late.', 'dr.wk.note.radio': 'You lived it on the radio.', 'dr.wk.note.home': 'You lived it at home.', 'dr.wk.note.outside': 'You were outside it.',
}
/** a conversation's branch as a drama: lines with their speakers, the choices that hold now, a choice's toasts as the
 * picture's own lines after it. `openFx`: what the branch itself leaves (and that it was lived), landed on opening. */
export function workerDrama(conv: string, branch: number, s: S, /** where he is (the flat's room, a place's id, null in the street): the teller says only what that picture does not; left out: every line */ here?: string | null): (Drama & {openFx: Effect[]; openNext?: string; openAct?: ActId}) | null {
  const t = DATA?.talks[conv], b = t?.b[branch]
  if (!t || !b) return null
  const id = workerDramaId(conv, branch)
  const all = b.lines ?? [], said = here === undefined ? all : tellerSays(all, k => DATA!.words[k] ?? '', here)
  const lines: DLine[] = said.map(([w, key]) => ({who: w, text: '', key}))
  for (const k of b.toasts ?? []) lines.push({who: 'n', text: '', key: k})
  const choices: DChoice[] = (b.choices ?? []).filter(c => wkHolds(c.when, s)).map(c => ({
    id: c.id, label: '', key: c.key, note: '', noteKey: noteOf(c.fx, c.pres), fx: own(c.fx, s), aff: 0, trust: 0,
    lines: (c.toasts ?? []).map(k => ({who: 'n', text: '', key: k})), ...(c.act ? {act: c.act} : {}), ...(c.pres ? {presence: c.pres} : {}), ...(c.next && DATA!.talks[c.next] ? {next: c.next} : {}),
  }))
  const mark = [...played(s, conv), branch].join(',')
  const openFx: Effect[] = [...own(b.fx, s), {flag: playedFlag(conv), v: mark}, ...(s.week !== undefined ? [{flag: workerDayFlag(placeKey(spotOf(conv, t.giver) ?? t.giver)), v: today(s)}] : [])]
  if (b.pres) openFx.push({flag: `pres:${id}`, v: b.pres})
  return {id, origin: [`the-worker:lib/life/content/${t.src}.ts#${conv}`], who: t.giver, from: t.from, to: t.to, title: '', titleKey: `wk.${conv}|name`, lines, choices,
    openFx, ...(b.next && DATA!.talks[b.next] ? {openNext: b.next} : {}), ...(b.act ? {openAct: b.act} : {})}
}
/** the conversation a `goto` leads to, as it stands now (its first branch that holds and is not lived) */
export function workerNext(conv: string, s: S, club: string = WORKER_CLUB): {conv: string; branch: number} | null {
  const t = DATA?.talks[conv]
  if (!t || !playsOn(conv, t, club)) return null
  const b = branchNow(t, conv, s)
  return b === null ? null : {conv, branch: b}
}
/** the cast book's places a conversation may be THERE at (`at:<place>`), for the host's arrival hook */
export const WORKER_PLACES: readonly string[] = ['home', 'kiosk', 'corner', 'school', 'pitch', 'ground', 'hall', 'club-store', 'workshop', 'media', 'office']
export type {Cond}
