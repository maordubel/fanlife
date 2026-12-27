/**
 * LIFE · the hood — THE CAFÉ IS ONE ROOM, AND EVERYTHING IN IT IS A GAME HE KNOWS (owner's plan, wave 6). Pure.
 *
 * He sits down, moves the room with his finger and touches what he wants: the cards on the table (Gate 9), the screen
 * over the counter (a goal rebuilt), the slate (who started), the covered picture (Blind Cow), the ballot box, the
 * tactics board (his all-time eleven), the album (the swap), and three that are played only here:
 *   · THE BUZZER — the quiz machine: a question is typed on the screen; whoever hits first answers, him or the friend.
 *   · THE CUTTINGS — the paper: shirts and nights cut out of it go on a string, each between the two it belongs between.
 *   · THE ROAD BOARD — the map with no names: a night away is read out and the pin goes where they went.
 * Nothing in the room is later than the year his life has reached; every night and shirt is the club's own record.
 */
import {haversineKm} from '@/lib/away-days/distance'
import {hash, rounds, type Road, type RoadBook, type Round} from './clubRounds'
import {slipOf, type SlipQuestion} from './slip'
import type {HoodThings} from './things'

/* ——— the room ——— */
export const CAFE_THINGS = ['road', 'paper', 'quiz', 'album', 'goal', 'xi', 'rumble', 'cow', 'vote', 'legends', 'manager'] as const
export type CafeThing = (typeof CAFE_THINGS)[number]
/** where each thing is in the picture (scripts/life/blender/cafe/room.py), in per cent of it: x, y, width, height */
export type Spot = readonly [number, number, number, number]
export const SPOTS: Readonly<Record<CafeThing, Spot>> = {
  road: [2, 12, 21, 34], paper: [1.5, 83, 21.5, 15.5], quiz: [26.4, 21.5, 16.4, 56], album: [23.6, 84, 23.6, 15.5],
  goal: [55.8, 6, 17, 23], xi: [57.2, 30.4, 13.4, 17], rumble: [54.4, 82.5, 21.4, 16], cow: [78.6, 12, 10.2, 25], vote: [81, 38, 7.4, 13], legends: [76.2, 84, 23, 15],
  // the board on the front of the counter
  manager: [54.4, 65.6, 22, 12],
}
/** the four places the room rests at, and what is in front of him there */
export const STOPS: readonly {at: number; things: readonly CafeThing[]}[] = [
  {at: 12.4, things: ['road', 'paper']}, {at: 35, things: ['quiz', 'album']}, {at: 64.4, things: ['goal', 'xi', 'rumble', 'manager']}, {at: 86.6, things: ['cow', 'vote', 'legends']},
]
export const stopOf = (t: CafeThing): number => STOPS.findIndex(s => s.things.includes(t))
/** the faces the page writes on: the screen over the counter in each picture, the slate, the machine's screen and its light */
export type Era = 'then' | 'now'
export const eraOf = (year: number | null): Era => (year !== null && year < 2006 ? 'then' : 'now')
export const FACES: Readonly<{tv: Record<Era, Spot>; slate: Spot; quiz: Spot; light: Spot}> = {
  tv: {now: [56.93, 10.78, 15.44, 17.35], then: [58.53, 6.68, 10.17, 15.09]}, slate: [58.03, 31.53, 11.81, 14.54], quiz: [29.84, 37.13, 9.9, 15.56], light: [27.13, 23.3, 13.23, 7.56],
}
/** which seat of the street's café he came to (places/venue.ts) opens the room at which thing */
export const SEAT_AT: Readonly<Record<string, CafeThing>> = {'cafe.common-room.01': 'rumble', 'cafe.common-room.02': 'quiz', 'cafe.common-room.03': 'goal', 'cafe.common-room.04': 'paper', 'cafe.common-room.05': 'rumble', 'cafe.common-room.06': 'goal'}

/* ——— what is on it tonight ——— */
export type {Road, RoadBook}
export type Cutting = {id: string; year: number; shirt?: string; vs?: string; h?: string}
export type Table = Partial<Record<'goal' | 'xi' | 'rumble' | 'cow' | 'vote' | 'legends' | 'manager', Round>> & {roads: Road[]; home: RoadBook['from'] | null; cuttings: Cutting[]; asks: SlipQuestion[]}

const by = (seed: string) => <T extends {id: string}>(a: T, b: T) => hash(seed + a.id) - hash(seed + b.id) || (a.id < b.id ? -1 : 1)
export const PINS = 5, LINE = 5, QUESTIONS = 7
/** five nights away he could have been on, no ground twice */
export function roadsOf(book: RoadBook | null | undefined, year: number | null, seed: string, n = PINS): Road[] {
  if (!book || year === null) return []
  const out: Road[] = [], at = new Set<string>(), list = book.list.filter(q => q.y < year).sort(by(seed))
  // five different years when he has lived enough of them, and in the order he travelled them
  for (const years of [true, false]) for (const r of list) { const k = `${Math.round(r.lat)}:${Math.round(r.lng)}`; if (out.length === n || at.has(k) || (years && out.some(q => q.y === r.y))) continue; at.add(k); out.push(r) }
  return out.length === n ? out.sort((a, b) => a.y - b.y) : []
}
/** one more than is played: the first already hangs. No two of one season, shirts and nights in turn while there are both */
export function cuttingsOf(things: HoodThings | null | undefined, year: number | null, seed: string, n = LINE + 1): Cutting[] {
  if (!things || year === null) return []
  const shirts: Cutting[] = [...things.kits].filter(k => k.year < year && !!k.src).map(k => ({id: k.id ?? `shirt:${k.season}`, year: k.year, shirt: k.src})).sort(by(seed))
  const nights: Cutting[] = [...(things.shelf?.roads?.list ?? []).map(r => ({id: r.id, year: r.y, vs: r.vs, ...(r.h ? {h: r.h[0]} : {})})), ...(things.shelf?.clips ?? []).map(c => ({id: c.id, year: +c.day.slice(0, 4), vs: c.vs}))].filter(q => q.year < year).sort(by(seed))
  const out: Cutting[] = [], taken = new Set<string>(), said = new Set<string>()
  const free = (c: Cutting) => !out.some(q => Math.abs(q.year - c.year) < 2) && !(c.shirt && taken.has(c.shirt)) && !(c.vs && said.has(c.vs))
  for (let i = 0; out.length < n && i < n * 2; i++) { const lane = i % 2 ? nights : shirts, c = lane.find(free) ?? (i % 2 ? shirts : nights).find(free); if (!c) break; out.push(c); if (c.shirt) taken.add(c.shirt); if (c.vs) said.add(c.vs) }
  return out.length >= 4 ? out : []
}
/** the most the bank can give him tonight, an odd number so that somebody wins */
export function questionsOf(things: HoodThings | null | undefined, year: number | null, seed: string): SlipQuestion[] {
  for (const n of [QUESTIONS, 5, 3]) { const q = slipOf(things?.quiz, year === null ? null : year - 1, 'buzzer/' + seed, n); if (q.length === n) return q }
  return []
}
/** a tactics board is for whoever has an opinion */
export const XI_FROM = 12
export function tableOf(things: HoodThings | null | undefined, club: string, year: number | null, seed: string, age: number): Table {
  const out: Table = {roads: roadsOf(things?.shelf?.roads, year, seed), home: things?.shelf?.roads?.from ?? null, cuttings: cuttingsOf(things, year, seed), asks: questionsOf(things, year, seed)}
  for (const r of rounds(things ?? undefined, club, year, 'cupboard', null, seed, age >= XI_FROM ? 54 : 0)) if (r.kind === 'goal' || r.kind === 'xi' || r.kind === 'rumble' || r.kind === 'cow' || r.kind === 'vote' || r.kind === 'legends' || r.kind === 'manager') out[r.kind] = r
  return out
}
export const isOpen = (t: Table, k: CafeThing, album: boolean): boolean => (k === 'road' ? t.roads.length > 0 && !!t.home : k === 'paper' ? t.cuttings.length > 0 : k === 'quiz' ? t.asks.length > 0 : k === 'album' ? album : k === 'rumble' ? true : !!t[k])

/* ——— THE BUZZER ——— */
export const BUZZ = {cps: 22, wait: 6, pick: 7, told: 2.1, soon: 0.72} as const
export type BuzzPhase = 'ask' | 'his' | 'pick' | 'told' | 'end'
export type BuzzS = {seed: number; qs: readonly SlipQuestion[]; i: number; phase: BuzzPhase; t: number; me: number; him: number; /** he hit before the end of the question: it is worth two */ early: boolean; /** the friend was wrong and left it to him */ free: boolean; picked: number | null; /** who took it */ took: 'me' | 'him' | null; run: number; best: number; fast: number}
export const buzzStart = (qs: readonly SlipQuestion[], seed: number): BuzzS => ({seed, qs, i: 0, phase: 'ask', t: 0, me: 0, him: 0, early: false, free: false, picked: null, took: null, run: 0, best: 0, fast: 0})
export const typeS = (q: SlipQuestion): number => q.prompt.length / BUZZ.cps
export const typed = (s: BuzzS): string => (s.phase === 'ask' ? s.qs[s.i]!.prompt.slice(0, Math.ceil(s.t * BUZZ.cps)) : s.qs[s.i]!.prompt)
/** when the friend's hand comes down, and whether he knows: he is quick on some and never on all */
export const hisHand = (s: BuzzS): number => { const h = hash(`hand/${s.seed}/${s.i}`) % 1000 / 1000; return typeS(s.qs[s.i]!) * (h < 0.18 ? 0.86 : 1) + (h < 0.18 ? 0 : 0.9 + h * 3.6) }
export const heKnows = (s: BuzzS): boolean => hash(`knows/${s.seed}/${s.i}`) % 100 < 58
export type BuzzCue = 'hit' | 'his' | 'right' | 'wrong' | 'next' | 'end'
const told = (s: BuzzS, took: BuzzS['took']) => { s.took = took; s.phase = 'told'; s.t = 0; if (took === 'me') { s.me += s.early ? 2 : 1; s.run++; s.best = Math.max(s.best, s.run); if (s.early) s.fast++ } else { s.run = 0; if (took === 'him') s.him += 1 } }
export function buzzHit(s: BuzzS): BuzzCue | null { if (s.phase !== 'ask' || s.t < 0.35) return null; s.early = s.t < typeS(s.qs[s.i]!) * BUZZ.soon; s.phase = 'pick'; s.t = 0; return 'hit' }
export function buzzPick(s: BuzzS, k: number): BuzzCue | null { if (s.phase !== 'pick' || k < 0 || k > 3) return null; s.picked = k; const ok = k === s.qs[s.i]!.right; told(s, ok ? 'me' : s.free ? null : 'him'); return ok ? 'right' : 'wrong' }
export function buzzStep(s: BuzzS, dt: number): BuzzCue | null {
  if (s.phase === 'end') return null
  s.t += dt
  if (s.phase === 'ask') { if (s.t >= hisHand(s)) { s.phase = 'his'; s.t = 0; return 'his' } return null }
  if (s.phase === 'his') { if (s.t < 1.5) return null; if (heKnows(s)) { told(s, 'him'); return 'wrong' } s.free = true; s.phase = 'pick'; s.t = 0; return 'next' }
  if (s.phase === 'pick') { if (s.t < BUZZ.pick) return null; told(s, s.free ? null : 'him'); return 'wrong' }
  if (s.t < BUZZ.told) return null
  if (s.i + 1 >= s.qs.length) { s.phase = 'end'; s.t = 0; return 'end' }
  s.i++; s.phase = 'ask'; s.t = 0; s.early = false; s.free = false; s.picked = null; s.took = null
  return 'next'
}
export const buzzWon = (s: BuzzS): boolean => s.me > s.him

/* ——— THE CUTTINGS ——— */
/** what already hangs, the oldest first; and the ones still in the paper, the next first */
export type LineS = {hung: Cutting[]; left: Cutting[]; right: number; last: {id: string; ok: boolean} | null}
export const lineStart = (c: readonly Cutting[]): LineS => ({hung: c.slice(0, 1), left: c.slice(1), right: 0, last: null})
export const placeOf = (s: LineS, c: Cutting): number => s.hung.filter(q => q.year < c.year).length
/** he pegs the next one in a gap; a wrong one moves to its own place by itself, so the string is always true */
export function peg(s: LineS, gap: number): LineS { const c = s.left[0]; if (!c) return s; const at = placeOf(s, c), ok = gap === at; return {hung: [...s.hung.slice(0, at), c, ...s.hung.slice(at)], left: s.left.slice(1), right: s.right + (ok ? 1 : 0), last: {id: c.id, ok}} }

/* ——— THE ROAD BOARD ——— */
export const NEAR = [150, 450, 1000] as const
export const kmOff = (r: Road, at: {lat: number; lng: number}): number => haversineKm({latitude: r.lat, longitude: r.lng}, {latitude: at.lat, longitude: at.lng})
export const pinPoints = (km: number): 0 | 1 | 2 | 3 => (km <= NEAR[0] ? 3 : km <= NEAR[1] ? 2 : km <= NEAR[2] ? 1 : 0)
export const roadWon = (points: number, pins = PINS): boolean => points >= pins * 2

export {tallyAfter, tallyOf, type Tally} from './cafeTally'
