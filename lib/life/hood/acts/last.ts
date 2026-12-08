/**
 * LIFE · the hood — two acts for the last rows (round 3, FAMEND and FOUND). Same bar as the wall: the real verb on touch,
 * one goal, 20–60 s, a TAP way, a meter for every sound, a hint after a stall, a result the story keeps. Pure, seeded,
 * registered (`registry.ts`). Their flags are their own (`script:FAMEND:*`, `script:FOUND:*`), so no earlier scene's memory
 * is written over.
 *
 *   POCKET CHECK (FAMEND, the door before the last away day): the hall table, the coat. Keys, two tickets, the card for
 *   the border; the rest stays (an umbrella, the old bus pass, the remote). The pocket holds five. The thing the person
 *   at the door hands you is the fifth place, or not: it is his choice, and the story remembers it.
 *   THREE YESES (FOUND.02, the founding table): three jobs for the opening week (open the hall Tuesday, take the kit
 *   sizes, keep the cashbook), three volunteers, each free only some evenings. Drag a job onto a person; he says yes only
 *   if his evening fits. The hall closes at the end of the meter: every yes must be in ink before then.
 */
import type {ActCue, Pt} from './acts'
import {registerAct, type ExtraState} from './registry'

const seeded = (seed: number) => { let r = (seed >>> 0) || 1; return () => { r = (Math.imul(r, 1103515245) + 12345) >>> 0; return (r >>> 8) / 16777216 } }
const dot = (g: CanvasRenderingContext2D, x: number, y: number, r: number, c: string) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill() }
const near = (a: Pt, b: Pt, r: number) => Math.hypot(a.x - b.x, a.y - b.y) < r

/* ─────────── POCKET CHECK ─────────── */
export type PocketKind = 'keys' | 'ticket' | 'card' | 'token' | 'umbrella' | 'pass' | 'remote'
export type PocketItem = {id: number; kind: PocketKind; p: Pt; home: Pt; in: boolean}
export type Pocket = ExtraState & {act: 'pocket-check'; items: PocketItem[]; held: number | null; wrong: number; full: number; knocks: number; knockAt: number}
/** `knock`: the person at the door knocks again, sooner each time (the rising beat of a door you have not opened) */
export const POCKET = {room: 5, limitS: 40, at: {x: 0.78, y: 0.62}, r: 0.16, knock: [10, 19, 26, 31, 35, 38] as const} as const
export const NEEDED: readonly PocketKind[] = ['keys', 'ticket', 'ticket', 'card']
export function pocket(seed: number): Pocket {
  const r = seeded(seed)
  const kinds: PocketKind[] = ['keys', 'ticket', 'ticket', 'card', 'token', 'umbrella', 'pass', 'remote'].sort(() => r() - 0.5) as PocketKind[]
  const items = kinds.map((kind, i) => { const home = {x: 0.1 + (i % 4) * 0.15, y: 0.25 + Math.floor(i / 4) * 0.28}; return {id: i, kind, p: {...home}, home, in: false} })
  return {extra: true, act: 'pocket-check', t: 0, done: false, items, held: null, wrong: 0, full: 0, knocks: 0, knockAt: -9}
}
const inPocket = (s: Pocket) => s.items.filter(k => k.in)
const essentialsIn = (s: Pocket) => NEEDED.every((k, i) => inPocket(s).filter(x => x.kind === k).length >= NEEDED.slice(0, i + 1).filter(x => x === k).length)
function pocketPut(s: Pocket, k: PocketItem): ActCue[] {
  if (inPocket(s).length >= POCKET.room) { k.p = {...k.home}; return ['bounce'] }
  k.in = true; k.p = {x: POCKET.at.x + (inPocket(s).length - 2) * 0.03, y: POCKET.at.y}
  if (!NEEDED.includes(k.kind) && k.kind !== 'token') s.wrong++
  // the pocket is closed when the essentials are in and the last place is taken, or when he says so (Done)
  if (essentialsIn(s) && inPocket(s).length >= POCKET.room) { s.done = true; return ['keep', 'door'] }
  return [k.kind === 'keys' ? 'coins' : 'page']
}
registerAct<Pocket>({
  id: 'pocket-check', start: o => pocket(o.seed),
  step: (s, dt) => {
    if (s.done) return []
    s.t += dt
    if (s.t >= POCKET.limitS) { s.done = true; return [] }
    if (s.knocks < POCKET.knock.length && s.t >= POCKET.knock[s.knocks]!) { s.knocks++; s.knockAt = s.t; return ['door'] }
    return []
  },
  limit: () => POCKET.limitS,
  tier: s => (essentialsIn(s) ? 'scrappy' : 'missed'),
  input: (s, i) => {
    if (s.done) return []
    if (i.k === 'down') { const k = s.items.find(x => near(x.p, i.p, 0.07)); if (!k) return []; if (k.in) { k.in = false; k.p = {...k.home}; return ['page'] } s.held = k.id; return [] }
    const k = s.held === null ? null : s.items[s.held]!
    if (!k) return []
    if (i.k === 'move') { k.p = {...i.p}; return [] }
    s.held = null
    if (near(i.p, POCKET.at, POCKET.r)) return pocketPut(s, k)
    k.p = {...k.home}; return []
  },
  // the tap way: the next thing he needs goes in; with those in, the token takes the last place (he can take it out again)
  tap: s => { const need = [...NEEDED, 'token' as PocketKind].find((kind, i, all) => inPocket(s).filter(x => x.kind === kind).length < all.slice(0, i + 1).filter(x => x === kind).length); const k = need ? s.items.find(x => !x.in && x.kind === need) : undefined; return k ? pocketPut(s, k) : [] },
  result: s => {
    const token = inPocket(s).some(k => k.kind === 'token'), ok = essentialsIn(s)
    return {grade: ok && s.wrong === 0 ? 'clean' : 'part', flags: {'script:FAMEND:pocket': ok ? (token ? 'token' : 'light') : 'short', 'script:FAMEND:token': token}, keep: token ? 'door-token' : null}
  },
  words: s => ({goal: `story.act.pocket-check.goal${essentialsIn(s) ? '.fourth' : ''}`, hint: 'story.act.pocket-check.hint'}),
  meter: s => Math.min(1, NEEDED.filter((k, i) => inPocket(s).filter(x => x.kind === k).length >= NEEDED.slice(0, i + 1).filter(x => x === k).length).length / NEEDED.length),
  draw: (g, W, H, s, ink) => {
    g.fillStyle = ink.b2; g.fillRect(W * 0.03, H * 0.12, W * 0.62, H * 0.7)                       // the hall table
    g.fillStyle = ink.b3; g.fillRect(W * (POCKET.at.x - 0.13), H * (POCKET.at.y - 0.25), W * 0.26, H * 0.36) // the coat
    // the door at the edge of the card: it shakes on each knock
    const kn = Math.max(0, 1 - (s.t - s.knockAt) * 3); g.fillStyle = ink.b2; g.fillRect(W * 0.93 + Math.sin(s.t * 80) * 4 * kn, H * 0.05, W * 0.06, H * 0.5); g.globalAlpha = kn; g.strokeStyle = ink.accent; g.lineWidth = 4; g.strokeRect(W * 0.93, H * 0.05, W * 0.06, H * 0.5); g.globalAlpha = 1
    g.strokeStyle = essentialsIn(s) ? ink.accent : ink.cream; g.lineWidth = 3; g.strokeRect(W * (POCKET.at.x - 0.1), H * (POCKET.at.y - 0.06), W * 0.2, H * 0.14)
    for (let k = 0; k < POCKET.room; k++) dot(g, W * (POCKET.at.x - 0.07 + k * 0.047), H * (POCKET.at.y + 0.13), 5, k < inPocket(s).length ? ink.accent : ink.line)
    for (const k of s.items) {
      if (k.in) continue
      const x = W * k.p.x, y = H * k.p.y
      if (k.kind === 'keys') { dot(g, x, y, 10, ink.cream); g.fillStyle = ink.cream; g.fillRect(x, y - 3, 22, 6) }
      else if (k.kind === 'ticket') { g.fillStyle = ink.cream; g.fillRect(x - 22, y - 12, 44, 24); g.fillStyle = ink.accent; g.fillRect(x + 10, y - 12, 3, 24) }
      else if (k.kind === 'card') { g.fillStyle = ink.accent; g.fillRect(x - 16, y - 22, 32, 44) }
      else if (k.kind === 'token') { g.strokeStyle = ink.accent; g.lineWidth = 3; g.strokeRect(x - 18, y - 18, 36, 36); dot(g, x, y, 6, ink.accent) }
      else { g.fillStyle = ink.dim; g.fillRect(x - 18, y - 14, 36, 28) }
    }
  },
})

/* ─────────── THREE YESES ─────────── */
/** evenings 0..4 (Monday..Friday); a job wants one evening; a volunteer is free on some of them */
export type Yes = ExtraState & {act: 'three-yeses'; jobs: {id: number; night: number; to: number | null}[]; free: number[][]; asked: boolean[]; held: number | null; at: Pt | null; refusals: number; limit: number}
export const YES = {limitS: 50, jobY: 0.16, personY: 0.66, nights: 5} as const
export const jobX = (i: number) => 0.2 + i * 0.3
export function yeses(seed: number): Yes {
  const r = seeded(seed)
  // three jobs on three different evenings (Tuesday is always the opening); each volunteer is free on exactly the evening
  // of one job, plus one more that fits no job: one allocation works, and only one
  const nights = [1, ...[0, 2, 3, 4].sort(() => r() - 0.5).slice(0, 2)]
  const perm = [0, 1, 2].sort(() => r() - 0.5)
  const free = perm.map(j => { const spare = [0, 1, 2, 3, 4].filter(n => !nights.includes(n))[Math.floor(r() * 2)]!; return [nights[j]!, spare].sort() })
  return {extra: true, act: 'three-yeses', t: 0, done: false, jobs: nights.map((night, id) => ({id, night, to: null})), free, asked: [false, false, false], held: null, at: null, refusals: 0, limit: YES.limitS}
}
const fits = (s: Yes, job: number, person: number) => s.free[person]!.includes(s.jobs[job]!.night)
function ask(s: Yes, job: number, person: number): ActCue[] {
  const j = s.jobs[job]!
  if (j.to !== null || s.jobs.some(x => x.to === person)) return ['bounce']
  s.asked[person] = true
  if (!fits(s, job, person)) { s.refusals++; return ['crowd-groan'] }
  j.to = person
  if (s.jobs.every(x => x.to !== null)) { s.done = true; return ['stamp', 'crowd-roar'] }
  return ['stamp']
}
const personAt = (p: Pt) => [0, 1, 2].find(i => near(p, {x: jobX(i), y: YES.personY}, 0.12)) ?? -1
registerAct<Yes>({
  id: 'three-yeses', start: o => yeses(o.seed),
  step: (s, dt) => { s.t += dt; if (s.t >= s.limit && !s.done) { s.done = true; return ['whistle'] } return [] },
  limit: s => s.limit,
  tier: s => (s.jobs.filter(x => x.to !== null).length >= 2 ? 'scrappy' : 'missed'),
  input: (s, i) => {
    if (s.done) return []
    if (i.k === 'down') { const j = s.jobs.findIndex(x => x.to === null && near(i.p, {x: jobX(x.id), y: YES.jobY}, 0.1)); s.held = j >= 0 ? j : null; s.at = i.p; return j >= 0 ? ['page'] : [] }
    if (s.held === null) return []
    if (i.k === 'move') { s.at = i.p; return [] }
    const job = s.held; s.held = null; s.at = null
    const who = personAt(i.p)
    return who >= 0 ? ask(s, job, who) : []
  },
  // the tap way: the next job goes to the one person whose evening fits (no guessing asked of him)
  tap: s => { const j = s.jobs.find(x => x.to === null); if (!j) return []; const who = [0, 1, 2].find(p => fits(s, j.id, p) && !s.jobs.some(x => x.to === p)); return who === undefined ? [] : ask(s, j.id, who) },
  result: s => { const n = s.jobs.filter(x => x.to !== null).length; return {grade: n === 3 && s.refusals === 0 ? 'clean' : 'part', flags: {'script:FOUND:yeses': n, 'script:FOUND:asked-wrong': s.refusals}, keep: null} },
  words: s => ({goal: `story.act.three-yeses.goal${s.held !== null ? '.ask' : ''}`, hint: 'story.act.three-yeses.hint'}),
  meter: s => s.jobs.filter(x => x.to !== null).length / 3,
  draw: (g, W, H, s, ink) => {
    // the closing time: a bar across the top that runs out
    g.fillStyle = ink.line; g.fillRect(W * 0.05, H * 0.03, W * 0.9, 6); g.fillStyle = ink.cream; g.fillRect(W * 0.05, H * 0.03, W * 0.9 * Math.max(0, 1 - s.t / s.limit), 6)
    // the jobs: a card with its evening marked among five
    for (const j of s.jobs) {
      if (j.to !== null) continue
      const p = s.held === j.id && s.at ? s.at : {x: jobX(j.id), y: YES.jobY}
      g.fillStyle = ink.b2; g.fillRect(W * p.x - 48, H * p.y - 28, 96, 56)
      for (let n = 0; n < YES.nights; n++) dot(g, W * p.x - 32 + n * 16, H * p.y + 12, 5, n === j.night ? ink.accent : ink.line)
      dot(g, W * p.x, H * p.y - 8, 9, ink.cream)
    }
    // the volunteers: a body and the evenings he is free; a yes in ink under him
    for (let i = 0; i < 3; i++) {
      const x = W * jobX(i), y = H * YES.personY
      dot(g, x, y - 30, 14, s.asked[i] ? ink.cream : ink.dim); g.fillStyle = ink.b3; g.fillRect(x - 18, y - 14, 36, 44)
      for (let n = 0; n < YES.nights; n++) dot(g, x - 32 + n * 16, y + 48, 5, s.free[i]!.includes(n) ? ink.cream : ink.line)
      const job = s.jobs.find(x2 => x2.to === i)
      if (job) { g.fillStyle = ink.accent; g.fillRect(x - 30, y + 62, 60, 8); dot(g, x - 32 + job.night * 16, y + 48, 7, ink.accent) }
    }
  },
})
