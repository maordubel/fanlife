/**
 * LIFE · the hood — the DRAMA engine (types.ts). Pure.
 *
 *   dramaFor     the conversation this person has for him now (his years, its needs, not lived yet), or null
 *   dramaScript  the conversation as a talk script: a plate and a face on every line, the choices, each answered
 *   dramaChoose  what a choice leaves: the story's own effects plus fondness / trust / memory / presence, the act
 *                that follows, the film after, and the one line that tells him what stayed
 *   dramaStay    the gesture a person greets him with, from the last drama he lived with him
 *   dramaWords   every words key the dramas print (English, club-agnostic; names filled at print time)
 *
 * A drama is played once (`dr:<id>` = the choice). A person offers at most one a week, so the missions he also gives
 * are never crowded out. THE WORKER's adult screenplay (`worker-adult.ts`) is THE WORKER's own canon and plays on its
 * club only; the restored scenes and the arcs are written for every club.
 */
import {inWorldOrder} from './world-order'
import {checkInWords} from './checkins'
import type {StoryState, Effect, Cond} from '../types'
import type {TalkChoice, TalkNode, TalkScript} from '../../talk'
import type {PersonId} from '../../types'
import type {ActId} from '../script/types'
import type {BridgeId} from '../../film'
import type {DChoice, DLine, Drama} from './types'
import {RESTORE} from './restore'
import {ARCS_YOUNG} from './arcs-young'
import {REBEL} from './rebel'
import {MEGAPHONE} from './megaphone'
import {HOOK_WORDS} from './hooks'
import {ARCS_GROWN} from './arcs-grown'
import {LOVE} from './love'
import {WORKER_ADULT} from './worker-adult'
import {DRAMA_KEEPS} from './keeps'
import {TWINS, originalOf, twinAnswer} from './twins'
import {WORKER_NOTE_WORDS} from './worker'
import {askFor, askScript} from './ask'
import {castEntry} from '../../castBook'
export {DRAMA_KEEPS} from './keeps'

export type {Drama, DChoice, DLine} from './types'
/** a drama that belongs to one club's canon (THE WORKER's adult screenplay) */
type Clubbed = Drama & {club?: string}

/**
 * THE WORKER scenes that are about one real night (spec 19.12.2026 §7): when the conversation is over, that night's
 * archive row is offered as the record (the watch card). The row itself is the club layer's (`lib/clubs/life/worker-nights.ts`,
 * keyed by these ids, read from the archive and held by tests/life-worker-nights.test.ts); the screenplay stays as generated.
 */
export const WORKER_NIGHT_SCENES: readonly string[] = ['w-e01', 'w-e03', 'w-e04', 'w-e05', 'w-c03', 'w-c04', 'w-c06', 'w-c07', 'w-d03', 'w-d04', 'w-d06', 'w-n01', 'w-z06', 'w-f03']
const onItsNight = (d: Clubbed): Clubbed => !d.night && WORKER_NIGHT_SCENES.includes(d.id) ? {...d, night: d.id} : d
export const DRAMAS: readonly Clubbed[] = [...RESTORE, ...ARCS_YOUNG, ...REBEL, ...MEGAPHONE, ...ARCS_GROWN, ...LOVE, ...(WORKER_ADULT as readonly Clubbed[]).map(onItsNight)]
const STREET: readonly string[] = ['dad', 'mate', 'kiosk', 'neighbour']
export const isStreet = (who: string): who is PersonId => STREET.includes(who)

export const dramaFlag = (id: string) => `dr:${id}`
export const dramaWeekFlag = (who: string) => `dr-week:${who}`
export const affFlag = (who: string) => `aff:${who}`, trustFlag = (who: string) => `trust:${who}`
export const memFlag = (who: string, ev: string) => `mem:${who}:${ev}`
/** dramas built while playing (THE WORKER's conversations, worker.ts), by id, so a choice finds its drama again */
const BUILT = new Map<string, Clubbed>()
export const registerBuilt = (d: Clubbed): void => { BUILT.set(d.id, d) }
export const dramaById = (id: string): Clubbed | null => DRAMAS.find(d => d.id === id) ?? BUILT.get(id) ?? null
/** the fares the dramas quote, in the game's own coins (the same scale as the away trip's) */
export const FARES: Readonly<Record<string, string>> = {fare: '2', fare2: '4'}

type S = Pick<StoryState, 'flags' | 'money' | 'keeps' | 'bonds' | 'done' | 'age'>
/** a condition read against the life: `keep:<id>` asks the Box, `bond:<who>` a bond above nothing, anything else a flag */
const has = (s: S, f: string): boolean => f.startsWith('keep:') ? s.keeps.includes(f.slice(5)) : f.startsWith('bond:') ? (s.bonds[f.slice(5)] ?? 0) > 0 : !!s.flags[f]
export function condOk(s: S, c: Cond | undefined): boolean {
  if (!c) return true
  return (c.has ?? []).every(f => has(s, f)) && (c.not ?? []).every(f => !has(s, f)) && s.money >= (c.money ?? 0) && (!c.any?.length || c.any.some(f => has(s, f)))
}

/** the people whose first drama comes before their cast book meeting (it IS their first meeting) */
const firsts = new Set(DRAMAS.filter(d => d.first).map(d => d.who))
/** the drama this person has for him now, in the order of his years; null when he has none (or has had his this week) */
export function dramaFor(o: {who: string; club: string; state: S & {week?: number}; /** ignore the one-a-week rule (the QA stand) */ any?: boolean}): Clubbed | null {
  const s = o.state
  // (one drama a week; past it, or with none due, the person still asks what is his to ask: ask.ts)
  // (only once they have met: the cast book's own meeting, or his first drama, comes first)
  const met = () => !!s.flags[`scene:cb-${o.who}`] || o.who === 'organiser' || DRAMAS.some(d => d.who === o.who && d.first && !!s.flags[dramaFlag(d.id)])
  const ask = () => { const d = met() ? askFor(o.who, s) : null; if (d) registerBuilt(d); return d }
  if (!o.any && s.week !== undefined && s.flags[dramaWeekFlag(o.who)] === s.week) return ask()
  const mine = DRAMAS.filter(d => d.who === o.who && (!d.club || d.club === o.club))
  // a person of the cast book meets him first (his own meeting); only a drama marked `first` comes before it
  const metFirst = !firsts.has(o.who) && !isStreet(o.who) && o.who !== 'home' ? !!s.flags[`scene:cb-${o.who}`] || o.who === 'organiser' : true
  // one conversation, once (twins.ts): on THE WORKER's club its own scene is played, and the one written from it only when
  // the years of the original have gone by unlived
  const twice = (d: Clubbed) => { const t = TWINS[d.id]; if (t) return !!s.flags[dramaFlag(t.of)]; const w = originalOf(d.id), o1 = w ? DRAMAS.find(x => x.id === w) : null; return !!o1 && o1.club === o.club && s.age <= o1.to }
  return mine.filter(d => s.age >= d.from && s.age <= d.to && !s.flags[dramaFlag(d.id)] && !twice(d) && condOk(s, d.needs) && inWorldOrder(d, s.age, id => !!s.flags[dramaFlag(id)] || !!(TWINS[id] && s.flags[dramaFlag(TWINS[id]!.of)]) /* the same conversation, told by its twin */) && (d.after ?? []).every(m => s.done.includes(m)) && (d.first || metFirst))
    .sort((a, b) => a.from - b.from)[0] ?? ask()
}

/* ─────────── the script ─────────── */
export const lineKey = (id: string, i: number) => `dr.${id}.l${i}`
export const choiceKey = (id: string, c: string, short = false) => `dr.${id}.c.${c}${short ? '.short' : ''}`
export const replyKey = (id: string, c: string, i: number, short = false) => `dr.${id}.c.${c}${short ? '.short' : ''}.l${i}`
export const DRAMA_EFFECT = 'story:drama:'
const node = (id: string, giver: PersonId, l: DLine, key: string, next: string | null, choices?: TalkChoice[]): TalkNode =>
  ({id, who: isStreet(l.who) ? l.who : giver, line: key, speaker: l.who, ...(l.close ? {shot: 'close' as const} : {}), ...(l.mood ? {mood: l.mood} : {}), ...(choices ? {choices} : {next})})
/** the choices he can take now: one he cannot afford is offered as its `short` (the same intention, another outcome) */
export function openChoices(d: Drama, s: S): {c: DChoice; short: boolean}[] {
  return d.choices.flatMap((c): {c: DChoice; short: boolean}[] => condOk(s, c.needs) ? [{c, short: false}] : c.short ? [{c, short: true}] : [])
}
export function dramaScript(d: Drama, s: S): TalkScript {
  if (d.ask) return askScript(d, s)
  const giver: PersonId = isStreet(d.who) ? d.who : 'dad'
  const nodes: Record<string, TalkNode> = {}
  const opts = openChoices(d, s)
  d.lines.forEach((l, i) => {
    const last = i === d.lines.length - 1
    nodes[`n${i}`] = node(`n${i}`, giver, l, l.key ?? lineKey(d.id, i), last ? null : `n${i + 1}`,
      last ? opts.map(({c, short}) => ({key: (!short && c.key) || choiceKey(d.id, c.id, short), to: (short ? c.short!.lines : c.lines).length ? `r.${c.id}.0` : null, effect: `${DRAMA_EFFECT}${d.id}:${c.id}${short ? '!short' : ''}` as const})) : undefined)
  })
  for (const {c, short} of opts) {
    const ls = short ? c.short!.lines : c.lines
    ls.forEach((l, i) => { nodes[`r.${c.id}.${i}`] = node(`r.${c.id}.${i}`, giver, l, l.key ?? replyKey(d.id, c.id, i, short), i < ls.length - 1 ? `r.${c.id}.${i + 1}` : null) })
  }
  // a street person's drama is filmed on him; anybody else's is told on the glass (no two-shot of the wrong body)
  // (unless he stands there himself: `cast` is his own body in the street, filmed when the player is in front of it)
  return {who: giver, start: 'n0', nodes, narration: !isStreet(d.who), ...(!isStreet(d.who) && castEntry(d.who) ? {cast: d.who} : {})}
}

/* ─────────── what a choice leaves ─────────── */
export type DramaOutcome = {fx: Effect[]; act: ActId | null; bridge: BridgeId | null; noteKey: string; night: string | null; drama: string; choice: string; /** THE WORKER's conversation that follows */ next?: string}
export function parseDramaEffect(e: string): {id: string; choice: string; short: boolean} | null {
  if (!e.startsWith(DRAMA_EFFECT)) return null
  const [id, rest] = e.slice(DRAMA_EFFECT.length).split(':')
  if (!id || !rest) return null
  return {id, choice: rest.replace(/!short$/, ''), short: rest.endsWith('!short')}
}
const num = (v: unknown) => Number(v ?? 0) || 0
export function dramaChoose(d: Clubbed, choiceId: string, short: boolean, s: S & {week?: number}): DramaOutcome | null {
  const c = d.choices.find(x => x.id === choiceId)
  if (!c) return null
  const sh = short && c.short ? c.short : null
  const aff = sh ? sh.aff ?? 0 : c.aff ?? 0, trust = sh ? sh.trust ?? 0 : c.trust ?? 0
  const fx: Effect[] = [...((sh ? sh.fx : c.fx) ?? [])]
  fx.push({flag: dramaFlag(d.id), v: sh ? `${c.id}!short` : c.id})
  if (s.week !== undefined) fx.push({flag: dramaWeekFlag(d.who), v: s.week}, {flag: `drw:${d.id}`, v: s.week})
  const twin = twinAnswer(d.id, c.id)
  if (twin) { fx.push({flag: dramaFlag(twin.id), v: twin.answer}); if (s.week !== undefined) fx.push({flag: `drw:${twin.id}`, v: s.week}) }
  // fondness and trust: a street person's bond; anybody else's two numbers (castBook's `aff:` / `trust:`)
  if (isStreet(d.who)) { if (aff) fx.push({bond: d.who, n: aff}) }
  else if (d.who !== 'home') {
    if (aff) fx.push({flag: affFlag(d.who), v: num(s.flags[affFlag(d.who)]) + aff})
    if (trust) fx.push({flag: trustFlag(d.who), v: num(s.flags[trustFlag(d.who)]) + trust})
  }
  for (const r of (sh ? [] : c.rel ?? [])) {
    if (r.aff) fx.push({flag: affFlag(r.who), v: num(s.flags[affFlag(r.who)]) + r.aff})
    if (r.trust) fx.push({flag: trustFlag(r.who), v: num(s.flags[trustFlag(r.who)]) + r.trust})
  }
  if (!sh && c.mem) fx.push({flag: memFlag(d.who, c.mem), v: true})
  // how he lived the night: kept as it was, never upgraded (rule: no fabricated attendance)
  const pres = sh ? sh.presence : c.presence
  if (pres) fx.push({flag: `pres:${d.id}`, v: pres})
  // (a night lived inside is also remembered as such, whichever scene it was: "were you there?" reads it, owner 19.12.2026)
  if (pres === 'inside') fx.push({flag: 'pres:inside', v: d.id})
  return {fx, act: sh ? null : c.act ?? null, bridge: sh ? null : c.bridge ?? null, noteKey: (!sh && c.noteKey) || `${choiceKey(d.id, c.id, !!sh)}.note`, night: d.night ?? null, drama: d.id, choice: c.id, ...(!sh && c.next ? {next: c.next} : {})}
}
/** an act inside a drama has finished: what its tier leaves, and the line that says it */
export function dramaActDone(d: Drama, choiceId: string, tier: 'clean' | 'scrappy' | 'missed', s: S): {fx: Effect[]; key: string | null} {
  const c = d.choices.find(x => x.id === choiceId)
  const fx: Effect[] = [{flag: `${dramaFlag(d.id)}:act`, v: tier}]
  if (tier === 'clean') { if (isStreet(d.who)) fx.push({bond: d.who, n: 1}); else if (d.who !== 'home') fx.push({flag: affFlag(d.who), v: num(s.flags[affFlag(d.who)]) + 1}) }
  return {fx, key: c?.actAfter ? `${choiceKey(d.id, choiceId)}.act.${tier}` : null}
}

/** the gesture this person greets him with now: the last drama he lived with him (null: the cast book's own gesture) */
export function dramaStay(who: string, flags: Readonly<Record<string, unknown>>): string | null {
  const lived = DRAMAS.filter(d => d.who === who && flags[dramaFlag(d.id)]).sort((a, b) => b.from - a.from)
  for (const d of lived) {
    const v = String(flags[dramaFlag(d.id)]), short = v.endsWith('!short'), c = d.choices.find(x => x.id === v.replace(/!short$/, ''))
    if (!c) continue
    if (short ? c.short?.stay : c.stay) return `${choiceKey(d.id, c.id, short)}.stay`
  }
  return null
}

/* ─────────── words ─────────── */
export function dramaWords(): Record<string, string> {
  const out: Record<string, string> = {...WORKER_NOTE_WORDS, ...HOOK_WORDS, ...checkInWords(), 'dr.who.n': '', 'dr.who.interviewer': 'The interviewer', 'dr.who.all': 'Everyone', 'dr.who.shachor': 'Shachor', 'dr.who.ilan': 'Ilan', 'dr.who.elder': 'The old man next door', 'dr.who.holder': 'The man with the tickets', 'dr.who.shopkeeper': 'The shopkeeper', 'dr.who.kobi': 'Dad', 'dr.who.ofir': 'The little one', 'dr.who.pogi': 'You',
    'dr.see': '{name} · {title}', 'dr.see.street': '{name} wants a word', 'dr.after': 'What stayed', 'dr.signed': 'Signed. It’s in your album now.'}
  for (const d of DRAMAS) {
    out[`dr.${d.id}.title`] = d.title
    d.lines.forEach((l, i) => { out[lineKey(d.id, i)] = l.text })
    for (const c of d.choices) {
      const k = choiceKey(d.id, c.id)
      out[k] = c.label; out[`${k}.note`] = c.note ?? ''; if (c.stay) out[`${k}.stay`] = c.stay
      c.lines.forEach((l, i) => { out[replyKey(d.id, c.id, i)] = l.text })
      if (c.actAfter) for (const t of ['clean', 'scrappy', 'missed'] as const) out[`${k}.act.${t}`] = c.actAfter[t]
      if (c.short) { const ks = choiceKey(d.id, c.id, true); out[ks] = c.short.label; out[`${ks}.note`] = c.short.note; if (c.short.stay) out[`${ks}.stay`] = c.short.stay; c.short.lines.forEach((l, i) => { out[replyKey(d.id, c.id, i, true)] = l.text }) }
    }
  }
  return out
}
/** every words key a drama can print */
export function dramaKeys(d: Drama): string[] {
  return [`dr.${d.id}.title`, ...d.lines.map((_, i) => lineKey(d.id, i)), ...d.choices.flatMap(c => [choiceKey(d.id, c.id), `${choiceKey(d.id, c.id)}.note`, ...c.lines.map((_, i) => replyKey(d.id, c.id, i)),
    ...(c.short ? [choiceKey(d.id, c.id, true), `${choiceKey(d.id, c.id, true)}.note`, ...c.short.lines.map((_, i) => replyKey(d.id, c.id, i, true))] : [])])]
}
