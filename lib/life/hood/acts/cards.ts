/**
 * LIFE · the hood — THE CARDS' ACTS: the mini-games the 24 playable mission cards name (M01–M24, the checklist's
 * "24 playable mission cards"), played as the real thing on touch, at the wall's level (`spray.ts`). Pure and
 * deterministic (a seed, no dice), drawn by `components/clubs/life/hood/actCardsDraw.ts` inside the one ActCard.
 * Every act: one physical verb and one goal, 20–60 seconds (`limitS`, it always ends), a TAP way that needs no steady
 * hand or timing, a meter for every sound, an in-scene hint after a stall, and a result that is a flag the story reads
 * (`script:<scene>:<what>`, the same flags the shared chapters write), never a score on screen.
 * A variant (`card-ids.ts`) is the same verb on another table. Coordinates are 0..1 across the card (x right, y down).
 */
import type {SfxName} from '../sfx'
import type {ActInput, ActResult, Pt} from './acts'
import {beatOff, seeded} from './acts'
import {CARD_VARIANTS, type CardActId} from './card-ids'

/** the sounds the cards' acts ask for, beyond the first acts' own (every one a named sound of the game) */
export type CardCue = Extract<SfxName, 'stamp' | 'click' | 'phone' | 'step' | 'gauge-up' | 'letter' | 'bell' | 'crowd-murmur' | 'crowd-groan' | 'whistle' | 'clap' | 'page' | 'sticker' | 'coins' | 'reveal' | 'objective' | 'keep' | 'door' | 'bus' | 'crowd-roar' | 'bounce' | 'tick' | 'kick' | 'gauge-down'>
type Cue = CardCue

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y)
const toward = (from: Pt, to: Pt, step: number): Pt => { const d = dist(from, to); return d <= step ? {...to} : {x: from.x + (to.x - from.x) * step / d, y: from.y + (to.y - from.y) * step / d} }
const variantOf = (id: CardActId, v?: string): string => (v && CARD_VARIANTS[id].includes(v) ? v : CARD_VARIANTS[id][0])
type Core<A extends CardActId> = {act: A; v: string; phase: string; t: number; done: boolean}

/* ─────────── KIT DETECTIVE · M03 / M12 / M13 / M19: sort by what you see, onto the right pile ─────────── */
export type KitItem = {id: number; kind: number; mark: boolean; p: Pt; home: Pt; pile: number | null}
export type Kit = Core<'kit-detective'> & {items: KitItem[]; piles: number; asks: (number | null)[]; leaveAt: number[]; gone: number[]; stayer: number; held: number | null; wrong: number}
export const KIT = {pileY: 0.8, limitS: 45, grab: 0.08} as const
export const pileX = (i: number, n: number) => (i + 0.5) / n
export function kit(seed: number, v?: string): Kit {
  const r = seeded(seed), vv = variantOf('kit-detective', v)
  const n = vv === 'coins' ? 6 : vv === 'wages' ? 6 : vv === 'shirts' ? 5 : 4
  const piles = vv === 'coins' ? 2 : 3
  const genuine = [Math.floor(r() * n), 0]; genuine[1] = (genuine[0]! + 2) % n
  const items: KitItem[] = Array.from({length: n}, (_, i) => {
    const home = {x: 0.12 + (i % 6) * 0.15 + r() * 0.03, y: 0.2 + (i % 2) * 0.18 + r() * 0.05}
    const kind = vv === 'coins' ? (r() < 0.5 ? 0 : 1) : -1
    return {id: i, kind, mark: vv === 'coins' ? kind === 1 : vv === 'shirts' ? genuine.includes(i) : false, p: {...home}, home, pile: null}
  })
  // the coins always hold both kinds (his money and Mum's change are both on the counter)
  if (vv === 'coins' && items.every(k => k.kind === items[0]!.kind)) { items[0]!.kind = 1 - items[0]!.kind; items[0]!.mark = items[0]!.kind === 1 }
  const stayer = Math.floor(r() * 3)
  return {act: 'kit-detective', v: vv, phase: vv, t: 0, done: false, items, piles, asks: vv === 'wages' ? [2, 3, null] : vv === 'shirts' ? [null, null, 1] : [null, null, null],
    leaveAt: vv === 'tasks' ? [0, 1, 2].map(i => (i === stayer ? 999 : 14 + i * 5)) : [999, 999, 999], gone: [], stayer, held: null, wrong: 0}
}
const inPile = (s: Kit, i: number) => s.items.filter(k => k.pile === i)
function kitPlace(s: Kit, k: KitItem, pile: number): Cue[] {
  const ask = s.asks[pile]
  if (s.gone.includes(pile) || (ask != null && inPile(s, pile).length >= ask)) { k.p = {...k.home}; return ['bounce'] }
  if ((s.v === 'coins' && pile !== k.kind) || (s.v === 'shirts' && pile === 2 && !k.mark)) s.wrong++
  k.pile = pile; k.p = {x: pileX(pile, s.piles) + (inPile(s, pile).length - 1) * 0.025, y: KIT.pileY + 0.08}
  if (s.items.every(x => x.pile !== null)) { s.done = true; return ['coins', 'objective'] }
  return [s.v === 'coins' ? 'coins' : s.v === 'wages' ? 'page' : 'click']
}
/** where the tap way puts the next thing: always the honest pile, the asked envelope, the real shirt in their hands */
function kitAim(s: Kit, k: KitItem): number {
  if (s.v === 'coins') return k.kind
  if (s.v === 'wages') return [0, 1].find(i => inPile(s, i).length < s.asks[i]!) ?? 2
  if (s.v === 'shirts') return k.mark && inPile(s, 2).length === 0 ? 2 : 0
  return s.stayer
}
function kitInput(s: Kit, i: ActInput): Cue[] {
  if (s.done) return []
  if (i.k === 'down') { const k = s.items.filter(x => x.pile === null).sort((a, b) => dist(a.p, i.p) - dist(b.p, i.p))[0]; s.held = k && dist(k.p, i.p) < KIT.grab ? k.id : null; return s.held !== null ? ['click'] : [] }
  const k = s.held === null ? null : s.items[s.held]!
  if (!k) return []
  if (i.k === 'move') { k.p = {...i.p}; return [] }
  s.held = null
  if (i.p.y < KIT.pileY - 0.1) { k.p = {...k.home}; return [] }
  return kitPlace(s, k, clamp(Math.floor(i.p.x * s.piles), 0, s.piles - 1))
}
const kitTap = (s: Kit): Cue[] => { const k = s.items.find(x => x.pile === null); return k && !s.done ? kitPlace(s, k, kitAim(s, k)) : [] }
function kitStep(s: Kit, dt: number): Cue[] {
  const ev: Cue[] = []
  s.t += dt
  s.leaveAt.forEach((at, i) => {
    if (s.t >= at && !s.gone.includes(i)) { s.gone.push(i); ev.push('door'); for (const k of inPile(s, i)) { k.pile = null; k.p = {...k.home} } }
  })
  if (s.t >= KIT.limitS) { for (const k of s.items) if (k.pile === null) { const a = kitAim(s, k); if (s.gone.includes(a)) { k.pile = s.stayer } else kitPlace(s, k, a) } s.done = true }
  return ev
}
function kitResult(s: Kit): ActResult {
  const grade = s.wrong === 0 ? 'clean' : 'part'
  if (s.v === 'coins') return {grade, flags: {'script:F03:honest': !inPile(s, 1).some(k => k.kind === 0), 'script:F03:own': inPile(s, 1).length}, keep: null}
  if (s.v === 'wages') return {grade: 'clean', flags: {'script:F13:debt': inPile(s, 0).length >= 2 ? 'paid' : 'owed', 'script:F13:shirt': inPile(s, 1).length >= 3 ? 'deposit' : 'short', 'script:F13:pocket': inPile(s, 2).length}, keep: null}
  if (s.v === 'shirts') { const g = inPile(s, 2)[0]; return {grade, flags: {'script:F14:gift': g ? (g.mark ? 'genuine' : 'copy') : 'none', 'script:F14:boxed': inPile(s, 0).length}, keep: null} }
  const most = [0, 1, 2].sort((a, b) => inPile(s, b).length - inPile(s, a).length)[0]!
  return {grade, flags: {'script:F22:key': most === s.stayer ? 'worker' : 'talker', 'script:F22:tasks': s.items.filter(k => k.pile !== null).length}, keep: null}
}

/* ─────────── STICKER TRIANGLE · M04: turn each offered sticker and check its back, then paste the last square ─────────── */
export type Offered = {id: number; fake: boolean; flipped: boolean; took: boolean | null}
export type Stk = Core<'sticker-triangle'> & {cards: Offered[]; swipe: {p: Pt; i: number} | null; caught: number; fooled: number; angle: number; off: number; grab: Pt | null; moved: boolean}
export const STK = {limitS: 50, cardY: 0.42, straight: 0.06} as const
export const stkX = (i: number) => 0.2 + i * 0.2
export function sticker(seed: number): Stk {
  const r = seeded(seed), cards: Offered[] = Array.from({length: 4}, (_, i) => ({id: i, fake: r() < 0.35, flipped: false, took: null}))
  const f = Math.floor(r() * 4); cards[f]!.fake = true; cards[(f + 1) % 4]!.fake = false
  return {act: 'sticker-triangle', v: 'swap', phase: 'audit', t: 0, done: false, cards, swipe: null, caught: 0, fooled: 0, angle: (r() < 0.5 ? -1 : 1) * (0.25 + r() * 0.25), off: (r() - 0.5) * 0.12, grab: null, moved: false}
}
function decide(s: Stk, c: Offered, take: boolean): Cue[] {
  c.took = take; if (c.fake && !take) s.caught++; if (c.fake && take) s.fooled++
  if (s.cards.every(x => x.took !== null)) { s.phase = 'paste'; return ['reveal'] }
  return [take ? 'sticker' : 'bounce']
}
const commitPaste = (s: Stk): Cue[] => { s.done = true; return ['keep'] }
function stkInput(s: Stk, i: ActInput): Cue[] {
  if (s.done) return []
  if (s.phase === 'paste') {
    if (i.k === 'down') { s.grab = i.p; return [] }
    if (i.k === 'move' && s.grab) { s.angle += (i.p.x - s.grab.x) * 2; s.off = clamp(s.off + (i.p.y - s.grab.y), -0.3, 0.3); s.grab = i.p; s.moved = true; return [] }
    if (i.k === 'up') { s.grab = null; return s.moved ? commitPaste(s) : [] }
    return []
  }
  if (i.k === 'down') { const at = s.cards.findIndex((c, j) => c.took === null && Math.abs(i.p.x - stkX(j)) < 0.09 && Math.abs(i.p.y - STK.cardY) < 0.15); s.swipe = at >= 0 ? {p: i.p, i: at} : null; return [] }
  if (i.k !== 'up' || !s.swipe) return []
  const c = s.cards[s.swipe.i]!, dx = i.p.x - s.swipe.p.x, dy = i.p.y - s.swipe.p.y
  s.swipe = null
  if (!c.flipped) { if (Math.abs(dy) > 0.08 || Math.abs(dx) > 0.08) { c.flipped = true; return ['page'] } return [] }
  return Math.abs(dx) > 0.1 ? decide(s, c, dx > 0) : []
}
function stkTap(s: Stk): Cue[] {
  if (s.done) return []
  if (s.phase === 'paste') { if (Math.abs(s.angle) > STK.straight) { s.angle -= Math.sign(s.angle) * Math.min(0.15, Math.abs(s.angle)); s.off *= 0.5; return ['tick'] } s.off = 0; return commitPaste(s) }
  const c = s.cards.find(x => x.took === null)!
  if (!c.flipped) { c.flipped = true; return ['page'] }
  return decide(s, c, !c.fake)
}
const stkStep = (s: Stk, dt: number): Cue[] => { s.t += dt; if (s.t >= STK.limitS && !s.done) { for (const c of s.cards) if (c.took === null) decide(s, c, !c.fake); s.done = true } return [] }
const pasteStraight = (s: Stk) => Math.abs(s.angle) <= STK.straight && Math.abs(s.off) < 0.05
const stkResult = (s: Stk): ActResult => ({grade: s.fooled === 0 && pasteStraight(s) ? 'clean' : 'part', flags: {'script:F06:audit': s.caught, 'script:F08:paste': pasteStraight(s) ? 'straight' : 'crooked'}, keep: null})

/* ─────────── TILE FLICK · M04: flick a double along the paving to stop nearest the wall; too hard bends it ─────────── */
export type Tile = Core<'tile-flick'> & {card: Pt; vel: number; moving: boolean; rival: number; best: number | null; flicks: number; bent: number; swipe: {p: Pt; t: number} | null}
export const TILE = {wall: 0.12, startY: 0.88, decel: 1.6, bendV: 0.35, flicks: 3, limitS: 45} as const
export const tile = (seed: number): Tile => ({act: 'tile-flick', v: 'tiles', phase: 'tiles', t: 0, done: false, card: {x: 0.5, y: TILE.startY}, vel: 0, moving: false, rival: 0.04 + seeded(seed)() * 0.08, best: null, flicks: 0, bent: 0, swipe: null})
/** the speed that stops a card `d` short of the wall */
export const flickFor = (d: number) => Math.sqrt(2 * TILE.decel * Math.max(0, TILE.startY - TILE.wall - d))
const flick = (s: Tile, v: number): Cue[] => { s.vel = clamp(v, 0.2, 2.5); s.moving = true; return ['click'] }
function tileInput(s: Tile, i: ActInput): Cue[] {
  if (s.done || s.moving) return []
  if (i.k === 'down') { s.swipe = {p: i.p, t: i.t}; return [] }
  if (i.k !== 'up' || !s.swipe) return []
  const dy = s.swipe.p.y - i.p.y, secs = Math.max(0.05, (i.t - s.swipe.t) / 1000)
  s.swipe = null
  return dy < 0.04 ? [] : flick(s, dy / secs * 0.5)
}
/** the tap way: a fair flick that stops a little nearer than the other boy's */
const tileTap = (s: Tile): Cue[] => (s.done || s.moving ? [] : flick(s, flickFor(s.rival * 0.6)))
function tileStep(s: Tile, dt: number): Cue[] {
  if (s.done) return []
  s.t += dt
  const ev: Cue[] = []
  if (s.moving) {
    s.card.y -= s.vel * dt; s.vel -= TILE.decel * dt
    let stopped = false
    if (s.card.y <= TILE.wall) { if (s.vel > TILE.bendV) { s.bent++; ev.push('bounce') } else { s.best = 0; ev.push('tick') } s.card.y = TILE.wall; stopped = true }
    else if (s.vel <= 0) { const d = s.card.y - TILE.wall; s.best = s.best === null ? d : Math.min(s.best, d); ev.push('tick'); stopped = true }
    if (stopped) { s.moving = false; s.vel = 0; s.flicks++; s.card = {x: 0.5, y: TILE.startY}; if (s.flicks >= TILE.flicks) { s.done = true; ev.push(won(s) ? 'crowd-roar' : 'gauge-down') } }
  }
  if (s.t >= TILE.limitS) s.done = true
  return ev
}
const won = (s: Tile) => s.best !== null && s.best < s.rival
const tileResult = (s: Tile): ActResult => ({grade: won(s) ? 'clean' : 'part', flags: {'script:F08:flick': won(s) ? 'won' : s.bent >= s.flicks && s.flicks > 0 ? 'bent' : 'lost'}, keep: null})

/* ─────────── TICKET DESK · M24 (the window: two seats side by side before they go) / M05 (the stash: carry the stub, do not tear it) ─────────── */
export const SEATS = {rows: 3, cols: 8, every: 2.2, x0: 0.1, x1: 0.9, y0: 0.2, y1: 0.7} as const
export const STASH = [{id: 'pocket', p: {x: 0.18, y: 0.78}}, {id: 'drawer', p: {x: 0.5, y: 0.84}}, {id: 'envelope', p: {x: 0.82, y: 0.78}}] as const
export type Ticket = Core<'ticket-desk'> & {taken: boolean[]; order: number[]; next: number; picks: number[]; ticket: Pt; held: boolean; last: {p: Pt; t: number} | null; strain: number; torn: boolean; spot: number | null; aim: number; dwell: number}
export const TICKET = {limitS: 45, tear: 1.2, dwellS: 2} as const
export function ticket(seed: number, v?: string): Ticket {
  const r = seeded(seed), vv = variantOf('ticket-desk', v), n = SEATS.rows * SEATS.cols
  const taken = Array.from({length: n}, () => r() < 0.45)
  const pair = Math.floor(r() * SEATS.rows) * SEATS.cols + Math.floor(r() * (SEATS.cols - 1)); taken[pair] = false; taken[pair + 1] = false
  const order = Array.from({length: n}, (_, i) => i).filter(i => !taken[i]).map(i => ({i, k: r()})).sort((a, b) => a.k - b.k).map(x => x.i)
  return {act: 'ticket-desk', v: vv, phase: vv, t: 0, done: false, taken, order, next: 0, picks: [], ticket: {x: 0.5, y: 0.35}, held: false, last: null, strain: 0, torn: false, spot: null, aim: -1, dwell: 0}
}
export const seatAt = (p: Pt): number | null => {
  if (p.x < SEATS.x0 || p.x > SEATS.x1 || p.y < SEATS.y0 || p.y > SEATS.y1) return null
  return Math.min(SEATS.rows - 1, Math.floor((p.y - SEATS.y0) / ((SEATS.y1 - SEATS.y0) / SEATS.rows))) * SEATS.cols + Math.min(SEATS.cols - 1, Math.floor((p.x - SEATS.x0) / ((SEATS.x1 - SEATS.x0) / SEATS.cols)))
}
export const besideEachOther = (a: number, b: number) => Math.floor(a / SEATS.cols) === Math.floor(b / SEATS.cols) && Math.abs(a - b) === 1
function pickSeat(s: Ticket, i: number): Cue[] {
  if (s.taken[i]) return ['bounce']
  if (s.picks.includes(i)) { s.picks = s.picks.filter(x => x !== i); return ['tick'] }
  s.picks.push(i)
  if (s.picks.length === 2) { s.done = true; return ['stamp', besideEachOther(s.picks[0]!, s.picks[1]!) ? 'objective' : 'gauge-down'] }
  return ['click']
}
const stash = (s: Ticket, i: number): Cue[] => { s.spot = i; s.ticket = {...STASH[i]!.p}; s.done = true; return ['door', 'keep'] }
function ticketInput(s: Ticket, i: ActInput): Cue[] {
  if (s.done) return []
  if (s.v === 'window') { if (i.k !== 'down') return []; const at = seatAt(i.p); return at === null ? [] : pickSeat(s, at) }
  if (i.k === 'down') { s.held = dist(i.p, s.ticket) < 0.12; s.last = {p: i.p, t: i.t}; s.aim = -1; return s.held ? ['page'] : [] }
  if (!s.held) return []
  if (i.k === 'move') {
    const speed = s.last ? dist(i.p, s.last.p) / Math.max(0.016, (i.t - s.last.t) / 1000) : 0
    if (speed > TICKET.tear) { s.strain += (speed - TICKET.tear) * 0.05; if (s.strain >= 1 && !s.torn) { s.torn = true; s.ticket = {...i.p}; s.last = {p: i.p, t: i.t}; return ['page'] } }
    s.ticket = {...i.p}; s.last = {p: i.p, t: i.t}; return []
  }
  s.held = false
  const at = STASH.findIndex(x => dist(x.p, i.p) < 0.12)
  return at >= 0 ? stash(s, at) : []
}
/** the tap way: the window picks the first two seats side by side; the stub moves gently from place to place and stays where he stops tapping */
function ticketTap(s: Ticket): Cue[] {
  if (s.done) return []
  if (s.v === 'window') {
    const n = SEATS.rows * SEATS.cols
    const a = Array.from({length: n}, (_, i) => i).find(i => i % SEATS.cols < SEATS.cols - 1 && !s.taken[i] && !s.taken[i + 1])
    if (a === undefined) { const free = Array.from({length: n}, (_, i) => i).filter(i => !s.taken[i] && !s.picks.includes(i)); return free.length ? pickSeat(s, free[0]!) : [] }
    s.picks = [a]; return pickSeat(s, a + 1)
  }
  s.aim = (s.aim + 1) % STASH.length; s.ticket = {...STASH[s.aim]!.p}; s.dwell = 0
  return ['page']
}
function ticketStep(s: Ticket, dt: number): Cue[] {
  if (s.done) return []
  const ev: Cue[] = [], before = s.t
  s.t += dt
  if (s.v === 'window') {
    if (Math.floor(s.t / SEATS.every) > Math.floor(before / SEATS.every)) {
      while (s.next < s.order.length && s.picks.includes(s.order[s.next]!)) s.next++
      const i = s.order[s.next]; if (i !== undefined) { s.taken[i] = true; s.next++; ev.push('tick') }
    }
  } else {
    s.strain = Math.max(0, s.strain - dt * 0.2)
    if (s.aim >= 0 && !s.held) { s.dwell += dt; if (s.dwell >= TICKET.dwellS) return stash(s, s.aim) }
  }
  if (s.t >= TICKET.limitS) { if (s.v === 'stash') return stash(s, s.aim >= 0 ? s.aim : 0); s.done = true }
  return ev
}
function ticketResult(s: Ticket): ActResult {
  if (s.v === 'window') { const beside = s.picks.length === 2 && besideEachOther(s.picks[0]!, s.picks[1]!); return {grade: beside ? 'clean' : 'part', flags: {'script:F30:seats': beside ? 'beside' : s.picks.length === 2 ? 'apart' : 'none'}, keep: null} }
  return {grade: s.torn ? 'part' : 'clean', flags: {'script:F01:stash': STASH[s.spot ?? 0]!.id, 'script:F01:stub': s.torn ? 'torn' : 'whole'}, keep: null}
}

/* ─────────── LOST SCARF · M06: a loop round the knot and a pull down; then the boy on the stairs, before the call goes ─────────── */
export type Scarf = Core<'lost-scarf'> & {ang: number; lastA: number | null; from: Pt | null; tangles: number; mine: 'tight' | 'loose' | null; kid: 'tied' | 'left' | null; kidT: number}
export const SCARF = {c: {x: 0.5, y: 0.45}, loop: 2 * Math.PI * 0.85, inner: 0.06, pull: 0.15, kidS: 12, limitS: 45} as const
export const scarf = (): Scarf => ({act: 'lost-scarf', v: 'knot', phase: 'mine', t: 0, done: false, ang: 0, lastA: null, from: null, tangles: 0, mine: null, kid: null, kidT: 0})
const wrapA = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
function knotDone(s: Scarf): Cue[] {
  s.ang = 0; s.lastA = null
  if (s.phase === 'mine') { s.mine = s.tangles === 0 ? 'tight' : 'loose'; s.phase = 'kid'; s.kidT = 0; return ['objective'] }
  s.kid = 'tied'; s.done = true; return ['keep']
}
function scarfInput(s: Scarf, i: ActInput): Cue[] {
  if (s.done) return []
  const r = dist(i.p, SCARF.c), a = Math.atan2(i.p.y - SCARF.c.y, i.p.x - SCARF.c.x)
  if (i.k === 'down') { s.from = i.p; s.lastA = a; return [] }
  if (i.k === 'move') {
    if (r < SCARF.inner) { s.tangles++; s.ang = 0; s.lastA = null; return ['bounce'] }
    if (s.lastA !== null) s.ang += wrapA(a - s.lastA)
    s.lastA = a; return []
  }
  s.lastA = null
  // the pull: a full loop, then let go well below the knot
  return Math.abs(s.ang) >= SCARF.loop && i.p.y - SCARF.c.y > SCARF.pull ? knotDone(s) : []
}
/** the tap way: each tap takes the loop a quarter round; once round, a tap pulls it */
const scarfTap = (s: Scarf): Cue[] => { if (s.done) return []; if (Math.abs(s.ang) >= SCARF.loop) return knotDone(s); s.ang += Math.PI / 2; return ['tick'] }
function scarfStep(s: Scarf, dt: number): Cue[] {
  if (s.done) return []
  s.t += dt
  if (s.phase === 'kid') { s.kidT += dt; if (s.kidT >= SCARF.kidS) { s.kid = 'left'; s.done = true; return ['door'] } }
  if (s.t >= SCARF.limitS) { s.mine = s.mine ?? 'loose'; s.kid = s.kid ?? 'left'; s.done = true }
  return []
}
const scarfResult = (s: Scarf): ActResult => ({grade: s.mine === 'tight' ? 'clean' : 'part', flags: {'script:F02:knot': s.mine ?? 'loose', 'script:F02:kid': s.kid ?? 'left'}, keep: null})

/* ─────────── WHO WAS THERE · M07 / M15 / M19: the move rebuilt on the table with what is on it; somebody moves one piece ─────────── */
export type Piece = {id: number; p: Pt; home: Pt; mark: Pt; set: boolean}
export type Who = Core<'who-was-there'> & {pieces: Piece[]; held: number | null; nudged: number | null; argueT: number; version: 'mine' | 'his' | null}
export const WHO = {snap: 0.08, argueS: 4, limitS: 45} as const
export const WHO_SCENE: Readonly<Record<string, string>> = {breakfast: 'F05', cafe: 'F16', hall: 'F21'}
export function who(seed: number, v?: string): Who {
  const r = seeded(seed), vv = variantOf('who-was-there', v)
  const marks: Pt[] = [{x: 0.18 + r() * 0.1, y: 0.72}, {x: 0.42 + r() * 0.15, y: 0.5}, {x: 0.6 + r() * 0.2, y: 0.24}]
  return {act: 'who-was-there', v: vv, phase: 'build', t: 0, done: false, pieces: marks.map((mark, i) => ({id: i, mark, home: {x: 0.66 + i * 0.1, y: 0.88}, p: {x: 0.66 + i * 0.1, y: 0.88}, set: false})), held: null, nudged: null, argueT: 0, version: null}
}
function setPiece(s: Who, k: Piece): Cue[] {
  k.set = true; k.p = {...k.mark}
  if (s.phase === 'argue') { s.version = 'mine'; s.done = true; return ['click', 'objective'] }
  if (s.pieces.every(x => x.set)) {
    // the other one leans over and moves one piece: his version of it
    const n = s.pieces[Math.floor(s.t * 7) % s.pieces.length]!
    n.set = false; n.p = {x: clamp(n.mark.x + 0.16), y: clamp(n.mark.y + 0.05)}; s.nudged = n.id; s.phase = 'argue'; s.argueT = 0
    return ['click', 'crowd-murmur']
  }
  return ['click']
}
function whoInput(s: Who, i: ActInput): Cue[] {
  if (s.done) return []
  if (i.k === 'down') { const k = s.pieces.filter(x => !x.set).sort((a, b) => dist(a.p, i.p) - dist(b.p, i.p))[0]; s.held = k && dist(k.p, i.p) < WHO.snap ? k.id : null; return [] }
  const k = s.held === null ? null : s.pieces[s.held]!
  if (!k) return []
  if (i.k === 'move') { k.p = {...i.p}; return [] }
  s.held = null
  return dist(k.p, k.mark) < WHO.snap ? setPiece(s, k) : []
}
const whoTap = (s: Who): Cue[] => { const k = s.phase === 'argue' ? s.pieces[s.nudged!]! : s.pieces.find(x => !x.set); return k && !s.done ? setPiece(s, k) : [] }
function whoStep(s: Who, dt: number): Cue[] {
  if (s.done) return []
  s.t += dt
  if (s.phase === 'argue') { s.argueT += dt; if (s.argueT >= WHO.argueS) { s.version = 'his'; s.done = true; return ['tick'] } }
  if (s.t >= WHO.limitS) { s.version = s.version ?? 'his'; s.done = true }
  return []
}
const whoResult = (s: Who): ActResult => { const sc = WHO_SCENE[s.v]!; return {grade: s.version === 'mine' ? 'clean' : 'part', flags: {[`script:${sc}:version`]: s.version ?? 'his', [`script:${sc}:drawn`]: true}, keep: null} }

/* ─────────── FOUR JOURNEYS · M10 (through the station crowd before the bus goes) / M22 (at Dad's pace, not ahead, not behind) ─────────── */
export type Row = {y: number; speed: number; gap0: number}
export type Journey = Core<'four-journeys'> & {me: Pt; target: Pt | null; rows: Row[]; bumps: number; caught: boolean; dad: number; beside: number; rushed: number; behind: number; assist: number; rest: number[]}
export const JOURNEY = {busS: 28, top: 0.12, gapW: 0.22, band: 0.04, walk: 0.55, limitS: 40, besideS: 12, dadV: 0.035} as const
export function journey(seed: number, v?: string): Journey {
  const r = seeded(seed), vv = variantOf('four-journeys', v)
  return {act: 'four-journeys', v: vv, phase: vv, t: 0, done: false, me: vv === 'crowd' ? {x: 0.5, y: 0.9} : {x: 0.05, y: 0.6}, target: null,
    rows: Array.from({length: 5}, (_, i) => ({y: 0.25 + i * 0.12, speed: (r() < 0.5 ? -1 : 1) * (0.06 + r() * 0.08), gap0: r()})), bumps: 0, caught: false,
    dad: 0.08, beside: 0, rushed: 0, behind: 0, assist: 0, rest: Array.from({length: 4}, (_, i) => 4 + i * 6 + r() * 2)}
}
export const gapX = (row: Row, t: number) => { const x = (row.gap0 + row.speed * t) % 1; return x < 0 ? x + 1 : x }
const inGap = (row: Row, x: number, t: number) => { const d = Math.abs(x - gapX(row, t)); return Math.min(d, 1 - d) < JOURNEY.gapW / 2 }
export const dadWalking = (s: Pick<Journey, 'rest'>, t: number) => !s.rest.some(at => t >= at && t < at + 2)
function journeyInput(s: Journey, i: ActInput): Cue[] {
  if (s.done) return []
  if (i.k === 'up') { s.target = null; return [] }
  s.target = s.v === 'crowd' ? {...i.p} : {x: i.p.x, y: s.me.y}
  return i.k === 'down' ? ['step'] : []
}
function journeyTap(s: Journey): Cue[] {
  if (s.done) return []
  if (s.v === 'pace') { s.assist = 1.5; return ['step'] }
  // the tap way through the crowd: a step to the next row, through its gap (they make way)
  const row = [...s.rows].reverse().find(r => r.y < s.me.y - 0.01)
  if (!row) { s.me = {x: s.me.x, y: JOURNEY.top - 0.01}; return [] }
  s.me = {x: gapX(row, s.t), y: row.y - JOURNEY.band - 0.01}; s.target = null
  return ['step']
}
function journeyStep(s: Journey, dt: number): Cue[] {
  if (s.done) return []
  s.t += dt
  if (s.v === 'crowd') {
    if (s.target) {
      const next = toward(s.me, s.target, JOURNEY.walk * dt)
      const hit = s.rows.find(r => Math.abs(next.y - r.y) < JOURNEY.band && !inGap(r, next.x, s.t))
      if (hit) { s.me = {x: s.me.x, y: Math.min(0.92, hit.y + JOURNEY.band + 0.06)}; s.target = null; s.bumps++; return ['bounce'] }
      s.me = next
    }
    if (s.me.y <= JOURNEY.top) { s.caught = true; s.done = true; return ['bus', 'objective'] }
    if (s.t >= JOURNEY.busS) { s.done = true; return ['bus', 'gauge-down'] }
    return []
  }
  if (dadWalking(s, s.t)) s.dad = Math.min(0.95, s.dad + JOURNEY.dadV * dt)
  if (s.assist > 0) { s.assist -= dt; s.me = {x: s.dad + 0.02, y: s.me.y} }
  else if (s.target) s.me = {x: toward(s.me, s.target, 0.3 * dt).x, y: s.me.y}
  const d = s.me.x - s.dad
  if (d > 0.07) s.rushed += dt; else if (d < -0.08) s.behind += dt; else s.beside += dt
  if (s.beside >= JOURNEY.besideS || s.dad >= 0.95 || s.t >= JOURNEY.limitS) { s.done = true; return [s.beside >= JOURNEY.besideS ? 'objective' : 'tick'] }
  return []
}
function journeyResult(s: Journey): ActResult {
  if (s.v === 'crowd') return {grade: s.caught && s.bumps <= 1 ? 'clean' : 'part', flags: {'script:F10:bus': s.caught ? 'caught' : 'missed', 'script:F10:bumps': s.bumps}, keep: null}
  const pace = s.rushed > 4 ? 'rushed' : s.beside >= JOURNEY.besideS ? 'with' : 'apart'
  return {grade: pace === 'with' ? 'clean' : 'part', flags: {'script:F27:pace': pace}, keep: null}
}

/* ─────────── ONE EXPOSURE · M23 (down to the child's eye, find the gap: the pitch opens) / M11 (the portrait: straighten it, then turn it or take it down) ─────────── */
export type Head = {x: number; w: number}
export type Exposure = Core<'one-exposure'> & {x: number; h: number; heads: Head[]; hold: number; railT: number; grab: Pt | null; angle: number; straight: boolean; how: 'child' | 'rail' | 'tall' | 'written' | 'packed' | null}
export const EXPO = {childH: 0.25, holdS: 1.2, railX: 0.94, railS: 1.5, straight: 0.04, limitS: 40} as const
export function exposure(seed: number, v?: string): Exposure {
  const r = seeded(seed), vv = variantOf('one-exposure', v)
  const heads: Head[] = []
  let x = 0.04 + r() * 0.04
  while (x < 0.9) { const w = 0.12 + r() * 0.06; heads.push({x: x + w / 2, w}); x += w + (heads.length % 2 ? 0.09 : 0.02) }
  return {act: 'one-exposure', v: vv, phase: vv, t: 0, done: false, x: 0.5, h: 0.85, heads, hold: 0, railT: 0, grab: null, angle: (r() < 0.5 ? -1 : 1) * (0.2 + r() * 0.2), straight: false, how: null}
}
/** at the child's eye the pitch shows only between two shoulders */
export const sightOpen = (s: Pick<Exposure, 'x' | 'h' | 'heads'>) => s.h <= EXPO.childH && !s.heads.some(k => Math.abs(s.x - k.x) < k.w / 2)
export const gaps = (s: Pick<Exposure, 'heads'>): number[] => s.heads.slice(1).map((k, i) => { const a = s.heads[i]!; return (a.x + a.w / 2 + k.x - k.w / 2) / 2 }).filter((g, i) => { const a = s.heads[i]!, b = s.heads[i + 1]!; return b.x - b.w / 2 - (a.x + a.w / 2) > 0.04 && g < EXPO.railX - 0.05 })
function expoInput(s: Exposure, i: ActInput): Cue[] {
  if (s.done) return []
  if (i.k === 'down') { s.grab = i.p; return [] }
  if (!s.grab) return []
  const dx = i.p.x - s.grab.x, dy = i.p.y - s.grab.y
  if (s.v === 'eye') { if (i.k === 'move') { s.x = clamp(s.x + dx); s.h = clamp(s.h - dy * 1.2); s.grab = i.p } else s.grab = null; return [] }
  if (i.k === 'move') { if (Math.abs(dx) > Math.abs(dy)) { s.angle += dx * 1.5; s.straight = Math.abs(s.angle) < EXPO.straight; s.grab = i.p } return [] }
  s.grab = null
  if (Math.abs(dy) < 0.15 || Math.abs(dy) < Math.abs(dx)) return []
  if (dy > 0) { s.how = 'packed'; s.done = true; return ['page', 'door'] }
  if (!s.straight) return ['bounce']
  s.how = 'written'; s.done = true; return ['letter', 'keep']
}
function expoTap(s: Exposure): Cue[] {
  if (s.done) return []
  if (s.v === 'portrait') { if (!s.straight) { s.angle -= Math.sign(s.angle) * Math.min(0.12, Math.abs(s.angle)); s.straight = Math.abs(s.angle) < EXPO.straight; return ['tick'] } s.how = 'written'; s.done = true; return ['letter', 'keep'] }
  if (s.h > EXPO.childH) { s.h = Math.max(EXPO.childH - 0.05, s.h - 0.3); return ['step'] }
  const g = gaps(s).sort((a, b) => Math.abs(a - s.x) - Math.abs(b - s.x))[0] ?? 0.5
  s.x = Math.abs(g - s.x) < 0.08 ? g : s.x + Math.sign(g - s.x) * 0.08
  return ['step']
}
function expoStep(s: Exposure, dt: number): Cue[] {
  if (s.done) return []
  s.t += dt
  if (s.v === 'eye') {
    if (sightOpen(s)) { if (s.hold === 0) { s.hold = dt; return ['reveal'] } s.hold += dt; if (s.hold >= EXPO.holdS) { s.how = 'child'; s.done = true; return ['crowd-roar'] } } else s.hold = 0
    if (s.x >= EXPO.railX) { s.railT += dt; if (s.railT >= EXPO.railS) { s.how = 'rail'; s.done = true; return ['crowd-roar'] } } else s.railT = 0
  }
  if (s.t >= EXPO.limitS) { s.how = s.how ?? (s.v === 'eye' ? 'tall' : 'packed'); s.done = true }
  return []
}
function expoResult(s: Exposure): ActResult {
  if (s.v === 'eye') return {grade: s.how === 'child' ? 'clean' : 'part', flags: {'script:F28:sight': s.how ?? 'tall'}, keep: null}
  return {grade: s.straight ? 'clean' : 'part', flags: {'script:F12:portrait': s.how ?? 'packed', 'script:F12:straight': s.straight}, keep: null}
}

/* ─────────── PENALTY WALL · M14: teach the deputy the tempo with your hand, then the touchline drill ─────────── */
export type Drill = Core<'penalty-wall'> & {on: number; off: number; cones: number[]; phaseT: number; hits: number; hitAt: number}
export const DRILL = {beatS: 0.6, window: 0.12, teach: 8, coneS: 0.9, cones: 8, limitS: 50} as const
export const drill = (seed: number): Drill => { const r = seeded(seed); return {act: 'penalty-wall', v: 'deputy', phase: 'teach', t: 0, done: false, on: 0, off: 0, cones: Array.from({length: DRILL.cones}, () => (r() < 0.5 ? 0 : 1)), phaseT: 0, hits: 0, hitAt: -1} }
export const coneNow = (s: Pick<Drill, 'phaseT'>) => Math.floor(s.phaseT / DRILL.coneS)
function teachBeat(s: Drill, on: boolean): Cue[] {
  if (on) s.on++; else s.off++
  if (s.on >= DRILL.teach) { s.phase = 'drill'; s.phaseT = 0; return ['whistle'] }
  return [on ? 'clap' : 'bounce']
}
function hitCone(s: Drill, side: number): Cue[] {
  const c = coneNow(s)
  if (c >= DRILL.cones || s.hitAt === c) return []
  if (s.cones[c] !== side) return ['bounce']
  s.hits++; s.hitAt = c; return ['kick']
}
function drillInput(s: Drill, i: ActInput): Cue[] {
  if (s.done || i.k !== 'down') return []
  return s.phase === 'teach' ? teachBeat(s, beatOff(s.t, DRILL.beatS) <= DRILL.window / DRILL.beatS) : hitCone(s, i.p.x < 0.5 ? 0 : 1)
}
/** the tap way: the deputy watches the hand, not the clock (every tap counts); in the drill a tap takes the lit cone */
const drillTap = (s: Drill): Cue[] => (s.done ? [] : s.phase === 'teach' ? teachBeat(s, true) : hitCone(s, s.cones[coneNow(s)] ?? 0))
function drillStep(s: Drill, dt: number): Cue[] {
  if (s.done) return []
  const before = s.t
  s.t += dt
  if (s.phase === 'drill') { s.phaseT += dt; if (coneNow(s) >= DRILL.cones) { s.done = true; return ['whistle'] } }
  if (s.t >= DRILL.limitS) s.done = true
  return s.phase === 'teach' && Math.floor(s.t / DRILL.beatS) > Math.floor(before / DRILL.beatS) ? ['tick'] : []
}
const drillResult = (s: Drill): ActResult => ({grade: s.off <= 3 && s.hits >= 6 ? 'clean' : 'part', flags: {'script:F15:deputy': s.on >= DRILL.teach && s.off <= 3 ? 'trained' : 'shaky', 'script:F15:drill': s.hits}, keep: null})

/* ─────────── PRINT ROOM · M16 (live): hold the mic steady, call the friend's number off the board, hand it back in time ─────────── */
export type Mic = Core<'print-room'> & {base: Pt; mic: Pt; finger: Pt | null; steady: number; board: number[]; mine: number; callT: number; wrong: number; queued: boolean; down: Pt | null; air: 'clean' | 'late' | 'freeze' | null; seed: number}
export const MIC = {steadyS: 2.5, r: 0.1, showS: 1.4, liveS: 20, limitS: 50} as const
export function mic(seed: number): Mic {
  const r = seeded(seed), board: number[] = []
  while (board.length < 4) { const n = 2 + Math.floor(r() * 38); if (!board.includes(n)) board.push(n) }
  return {act: 'print-room', v: 'live', phase: 'hold', t: 0, done: false, base: {x: 0.5, y: 0.62}, mic: {x: 0.5, y: 0.62}, finger: null, steady: 0, board, mine: 1 + Math.floor(r() * 3), callT: 0, wrong: 0, queued: false, down: null, air: null, seed: r() * 6}
}
export const boardShows = (s: Pick<Mic, 'callT' | 'board'>) => Math.floor(s.callT / MIC.showS) % s.board.length
const call = (s: Mic): Cue[] => { s.queued = false; if (boardShows(s) !== s.mine) { s.wrong++; return ['bounce'] } s.phase = 'back'; return ['crowd-roar'] }
const handBack = (s: Mic): Cue[] => { s.air = s.callT <= MIC.liveS ? 'clean' : 'late'; s.done = true; return ['click', 'objective'] }
function micInput(s: Mic, i: ActInput): Cue[] {
  if (s.done) return []
  if (s.phase === 'hold') { s.finger = i.k === 'up' ? null : {...i.p}; return [] }
  if (s.phase === 'call') return i.k === 'down' && i.p.y < 0.45 ? call(s) : []
  if (i.k === 'down') { s.down = i.p; return [] }
  if (i.k === 'up' && s.down && i.p.y - s.down.y > 0.12) return handBack(s)
  return []
}
/** the tap way: a tap holds the mic for a beat; on the board it waits for his friend's number and calls it; then it hands back */
function micTap(s: Mic): Cue[] {
  if (s.done) return []
  if (s.phase === 'hold') { s.steady += 0.6; if (s.steady >= MIC.steadyS) { s.phase = 'call'; s.callT = 0; return ['objective'] } return ['tick'] }
  if (s.phase === 'call') { s.queued = true; return boardShows(s) === s.mine ? call(s) : [] }
  return handBack(s)
}
function micStep(s: Mic, dt: number): Cue[] {
  if (s.done) return []
  s.t += dt
  const ev: Cue[] = []
  if (s.phase === 'hold') {
    const spike = Math.sin(s.t * 0.9 + s.seed) > 0.85 ? 0.05 : 0
    s.mic = {x: s.base.x + Math.sin(s.t * 1.7 + s.seed) * (0.08 + spike), y: s.base.y + Math.cos(s.t * 2.3 + s.seed) * 0.06}
    if (s.finger && dist(s.finger, s.mic) < MIC.r) s.steady += dt; else s.steady = Math.max(0, s.steady - dt * 0.5)
    if (s.steady >= MIC.steadyS) { s.phase = 'call'; s.callT = 0; ev.push('objective') }
  } else {
    const was = boardShows(s)
    s.callT += dt
    if (s.phase === 'call' && boardShows(s) !== was) { ev.push('tick'); if (s.queued && boardShows(s) === s.mine) ev.push(...call(s)) }
    if (s.callT > MIC.liveS) { s.air = s.phase === 'back' ? 'late' : 'freeze'; s.done = true; ev.push('gauge-down') }
  }
  if (s.t >= MIC.limitS && !s.done) { s.air = 'freeze'; s.done = true }
  return ev
}
const micResult = (s: Mic): ActResult => ({grade: s.air === 'clean' && s.wrong === 0 ? 'clean' : 'part', flags: {'script:F17:air': s.air ?? 'freeze'}, keep: null})

/* ─────────── PROGRAMME HUNT · M18: the loupe over the collar to the odd seam, which kit it is, then the knot in the photo's corner ─────────── */
export type Hunt = Core<'programme-hunt'> & {loupe: Pt; spot: Pt; knot: Pt; dwell: number; correct: 0 | 1; tries: number}
export const HUNT = {r: 0.06, dwellS: 0.8, step: 0.12, limitS: 50} as const
export function hunt(seed: number): Hunt {
  const r = seeded(seed)
  return {act: 'programme-hunt', v: 'loupe', phase: 'seam', t: 0, done: false, loupe: {x: 0.5, y: 0.5}, spot: {x: 0.15 + r() * 0.7, y: 0.12 + r() * 0.45}, knot: {x: 0.55 + r() * 0.35, y: 0.08 + r() * 0.25}, dwell: 0, correct: r() < 0.5 ? 0 : 1, tries: 0}
}
const pick = (s: Hunt, side: 0 | 1): Cue[] => { if (side !== s.correct) { s.tries++; return ['bounce'] } s.phase = 'knot'; s.dwell = 0; s.loupe = {x: 0.5, y: 0.5}; return ['objective'] }
function huntInput(s: Hunt, i: ActInput): Cue[] {
  if (s.done) return []
  if (s.phase === 'pick') return i.k === 'down' && i.p.y > 0.66 ? pick(s, i.p.x < 0.5 ? 0 : 1) : []
  if (i.k !== 'up') s.loupe = {...i.p}
  return []
}
/** the tap way: the loupe moves warmer each tap; at the swatches the tap picks the one that matches */
function huntTap(s: Hunt): Cue[] {
  if (s.done) return []
  if (s.phase === 'pick') return pick(s, s.correct)
  s.loupe = toward(s.loupe, s.phase === 'seam' ? s.spot : s.knot, HUNT.step); return ['tick']
}
function huntStep(s: Hunt, dt: number): Cue[] {
  if (s.done) return []
  s.t += dt
  if (s.phase === 'seam' || s.phase === 'knot') {
    if (dist(s.loupe, s.phase === 'seam' ? s.spot : s.knot) < HUNT.r) s.dwell += dt; else s.dwell = 0
    if (s.dwell >= HUNT.dwellS) { if (s.phase === 'seam') { s.phase = 'pick'; return ['reveal'] } s.done = true; return ['reveal', 'keep'] }
  }
  if (s.t >= HUNT.limitS) s.done = true
  return []
}
const huntResult = (s: Hunt): ActResult => ({grade: s.tries === 0 && s.phase === 'knot' ? 'clean' : 'part', flags: {'script:F19:seam': s.phase === 'seam' ? 'unseen' : s.tries === 0 ? 'matched' : 'second-look', 'script:F20:knot': s.done && s.phase === 'knot' && s.dwell >= HUNT.dwellS ? 'found' : 'missed'}, keep: null})

/* ─────────── FOUR SIGHTLINES · M20: along the step to a place where the near post shows, beside the man whose step it was ─────────── */
export type Sight = Core<'four-sightlines'> & {x: number; barry: number; clear: number[]; hold: number; at: number | null}
/** he arrives at his usual step (barry + 1), which a stranger has taken */
export const SIGHT = {places: 8, holdS: 1.2, limitS: 40} as const
export const placeX = (i: number) => 0.1 + i * 0.8 / (SIGHT.places - 1)
export const placeAt = (x: number) => clamp(Math.round((x - 0.1) / (0.8 / (SIGHT.places - 1))), 0, SIGHT.places - 1)
export function sight(seed: number): Sight {
  const r = seeded(seed), barry = 2 + Math.floor(r() * 4)
  return {act: 'four-sightlines', v: 'step', phase: 'step', t: 0, done: false, x: placeX(barry + 1), barry, clear: [barry - 1, barry < 4 ? SIGHT.places - 1 : 0], hold: 0, at: null}
}
/** his step is taken by a stranger (barry + 1); barry's own place is his */
export const standable = (s: Pick<Sight, 'barry' | 'clear'>, i: number) => i !== s.barry && i !== s.barry + 1 && s.clear.includes(i)
function sightInput(s: Sight, i: ActInput): Cue[] {
  if (s.done) return []
  s.x = clamp(i.p.x)
  if (i.k === 'up') { s.x = placeX(placeAt(s.x)); return ['step'] }
  return []
}
const sightTap = (s: Sight): Cue[] => { if (s.done) return []; const i = placeAt(s.x), to = s.barry - 1; s.x = placeX(i + Math.sign(to - i)); return ['step'] }
function sightStep(s: Sight, dt: number): Cue[] {
  if (s.done) return []
  s.t += dt
  const i = placeAt(s.x)
  if (standable(s, i) && Math.abs(s.x - placeX(i)) < 0.03) { if (s.hold === 0) { s.hold = dt; return ['reveal'] } s.hold += dt; if (s.hold >= SIGHT.holdS) { s.at = i; s.done = true; return [Math.abs(i - s.barry) === 1 ? 'objective' : 'tick'] } } else s.hold = 0
  if (s.t >= SIGHT.limitS) s.done = true
  return []
}
const sightResult = (s: Sight): ActResult => { const beside = s.at !== null && Math.abs(s.at - s.barry) === 1; return {grade: beside ? 'clean' : 'part', flags: {'script:F23:step': beside ? 'beside' : 'alone'}, keep: null} }

/* ─────────── LATE SHIFT · M21: serve the counter while the phone buzzes with the score; then the encore, held from four to one ─────────── */
export type Customer = {at: number; served: boolean; gone: boolean}
export type Shift = Core<'late-shift'> & {customers: Customer[]; checked: boolean; encoreT: number; bars: number; pressAt: number | null; tappedBar: number}
export const SHIFT = {wait: 4.5, beat: 0.5, bar: 2, window: 0.15, encoreBars: 3, limitS: 50, phone: {x: 0.78, y: 0.3}} as const
export function shift(seed: number): Shift {
  const r = seeded(seed)
  return {act: 'late-shift', v: 'counter', phase: 'shift', t: 0, done: false, customers: Array.from({length: 6}, (_, i) => ({at: 2 + i * 3.8 + r() * 1.5, served: false, gone: false})), checked: false, encoreT: 0, bars: 0, pressAt: null, tappedBar: -1}
}
export const waiting = (s: Pick<Shift, 'customers' | 't'>) => s.customers.find(c => !c.served && !c.gone && s.t >= c.at && s.t < c.at + SHIFT.wait) ?? null
export const phoneBuzz = (s: Pick<Shift, 't'>) => Math.sin(s.t * 0.8) > 0.7
function serve(s: Shift): Cue[] { const c = waiting(s); if (!c) return ['tick']; c.served = true; return ['coins'] }
function shiftInput(s: Shift, i: ActInput): Cue[] {
  if (s.done) return []
  if (s.phase === 'shift') {
    if (i.k !== 'down') return []
    if (i.p.x > SHIFT.phone.x && i.p.y < SHIFT.phone.y) { s.checked = true; const c = waiting(s); if (c) c.gone = true; return ['phone'] }
    return serve(s)
  }
  const inBar = s.encoreT % SHIFT.bar
  if (i.k === 'down') { s.pressAt = inBar; return [] }
  if (i.k === 'up' && s.pressAt !== null) {
    const pressOk = Math.abs(s.pressAt - 3 * SHIFT.beat) <= SHIFT.window, releaseOk = inBar <= SHIFT.window || SHIFT.bar - inBar <= SHIFT.window
    s.pressAt = null
    if (pressOk && releaseOk) { s.bars++; return ['clap'] }
    return ['bounce']
  }
  return []
}
/** the tap way: a tap serves whoever waits; in the encore a tap is the held note for this bar */
function shiftTap(s: Shift): Cue[] {
  if (s.done) return []
  if (s.phase === 'shift') return serve(s)
  const bar = Math.floor(s.encoreT / SHIFT.bar)
  if (bar === s.tappedBar) return []
  s.tappedBar = bar; s.bars++; return ['clap']
}
function shiftStep(s: Shift, dt: number): Cue[] {
  if (s.done) return []
  const ev: Cue[] = []
  s.t += dt
  if (s.phase === 'shift') {
    for (const c of s.customers) if (!c.served && !c.gone && s.t >= c.at + SHIFT.wait) { c.gone = true; ev.push('door') }
    if (s.customers.every(c => c.served || c.gone)) { s.phase = 'encore'; s.encoreT = 0; ev.push('bell') }
  } else {
    const before = s.encoreT
    s.encoreT += dt
    if (Math.floor(s.encoreT / SHIFT.beat) > Math.floor(before / SHIFT.beat)) ev.push('tick')
    if (s.encoreT >= SHIFT.encoreBars * SHIFT.bar + 0.5) { s.done = true; ev.push('crowd-roar') }
  }
  if (s.t >= SHIFT.limitS) s.done = true
  return ev
}
const shiftResult = (s: Shift): ActResult => ({grade: !s.checked && s.customers.every(c => c.served) ? 'clean' : 'part', flags: {'script:F25:shift': s.checked ? 'checked' : 'covered', 'script:F25:served': s.customers.filter(c => c.served).length, 'script:F26:encore': s.bars}, keep: null})

/* ─────────── BANNER CREW · M09: the top corner rope against the gusts, then the rope passed to the young one ─────────── */
export type Banner = Core<'banner-crew'> & {tension: number; gust: number; held: number; drops: number; slack: boolean; holding: boolean; assist: number; taught: boolean; from: Pt | null; seed: number}
export const BANNER = {band: 0.15, slack: 0.3, holdS: 8, limitS: 45} as const
export const gustAt = (t: number, seed: number) => clamp(0.5 + Math.sin(t * 0.9 + seed) * 0.2 + Math.sin(t * 2.3 + seed * 2) * 0.1, 0.15, 0.85)
export const banner = (seed: number): Banner => ({act: 'banner-crew', v: 'rope', phase: 'hold', t: 0, done: false, tension: 0.3, gust: 0.5, held: 0, drops: 0, slack: false, holding: false, assist: 0, taught: false, from: null, seed: seeded(seed)() * 6})
function bannerInput(s: Banner, i: ActInput): Cue[] {
  if (s.done) return []
  if (s.phase === 'pass') {
    if (i.k === 'down') { s.from = i.p; return [] }
    if (i.k === 'up' && s.from && i.p.x - s.from.x > 0.2) { s.taught = true; s.done = true; return ['clap', 'objective'] }
    return []
  }
  s.holding = i.k !== 'up'
  if (s.holding) s.tension = clamp(1 - i.p.y)
  return []
}
const bannerTap = (s: Banner): Cue[] => { if (s.done) return []; if (s.phase === 'pass') { s.taught = true; s.done = true; return ['clap', 'objective'] } s.assist = 1.5; return ['tick'] }
function bannerStep(s: Banner, dt: number): Cue[] {
  if (s.done) return []
  s.t += dt
  if (s.phase === 'hold') {
    s.gust = gustAt(s.t, s.seed)
    if (s.assist > 0) { s.assist -= dt; s.tension = s.gust } else if (!s.holding) s.tension = Math.max(0, s.tension - 0.15 * dt)
    const ev: Cue[] = []
    if (Math.abs(s.tension - s.gust) < BANNER.band) { s.held += dt; s.slack = false }
    else if (s.tension < s.gust - BANNER.slack) { if (!s.slack) { s.drops++; ev.push('crowd-groan') } s.slack = true }
    if (s.held >= BANNER.holdS) { s.phase = 'pass'; ev.push('objective') }
    if (s.t >= BANNER.limitS) s.done = true
    return ev
  }
  if (s.t >= BANNER.limitS) s.done = true
  return []
}
const bannerResult = (s: Banner): ActResult => ({grade: s.drops <= 1 && s.taught ? 'clean' : 'part', flags: {'script:F09:banner': s.held >= BANNER.holdS && s.drops <= 1 ? 'held' : 'sagged', 'script:F09:taught': s.taught}, keep: null})

/* ─────────── PHONE CALL · M17: the number on the calendar, dialled hole by hole round to the stop, before the evening goes ─────────── */
export type Dial = Core<'phone-call'> & {number: number[]; dialed: number[]; grab: {k: number; a: number; turned: number} | null; wrong: number; call: 'early' | 'late' | 'missed' | null}
export const DIAL = {c: {x: 0.5, y: 0.55}, r: 0.3, hole: 0.075, step: Math.PI / 6.5, start: -Math.PI / 3, early: 15, deadline: 25, limitS: 30, aspect: 640 / 480} as const
/** the hole of a digit: 1 first, 0 last, round the dial */
export const holeIndex = (d: number) => (d === 0 ? 9 : d - 1)
export const holeAt = (k: number): Pt => { const a = DIAL.start - k * DIAL.step; return {x: DIAL.c.x + Math.cos(a) * DIAL.r / DIAL.aspect, y: DIAL.c.y + Math.sin(a) * DIAL.r} }
/** how far the hole must travel round to the finger stop */
export const needTurn = (k: number) => (k + 1) * DIAL.step + 0.6
const angOf = (p: Pt) => Math.atan2(p.y - DIAL.c.y, (p.x - DIAL.c.x) * DIAL.aspect)
export const dial = (seed: number): Dial => { const r = seeded(seed); return {act: 'phone-call', v: 'dial', phase: 'dial', t: 0, done: false, number: Array.from({length: 4}, () => Math.floor(r() * 10)), dialed: [], grab: null, wrong: 0, call: null} }
function dialDigit(s: Dial, d: number): Cue[] {
  if (d !== s.number[s.dialed.length]) { s.wrong++; s.dialed = []; return ['bounce'] }
  s.dialed.push(d)
  if (s.dialed.length === s.number.length) { s.call = s.t <= DIAL.early ? 'early' : 'late'; s.done = true; return ['phone', 'objective'] }
  return ['click']
}
function dialInput(s: Dial, i: ActInput): Cue[] {
  if (s.done) return []
  if (i.k === 'down') { const k = Array.from({length: 10}, (_, j) => j).find(j => dist(holeAt(j), i.p) < DIAL.hole); s.grab = k === undefined ? null : {k, a: angOf(i.p), turned: 0}; return [] }
  if (!s.grab) return []
  if (i.k === 'move') { const a = angOf(i.p); s.grab.turned += wrapA(a - s.grab.a); s.grab.a = a; return [] }
  const g = s.grab; s.grab = null
  return g.turned >= needTurn(g.k) * 0.85 ? dialDigit(s, g.k === 9 ? 0 : g.k + 1) : ['tick']
}
const dialTap = (s: Dial): Cue[] => (s.done ? [] : dialDigit(s, s.number[s.dialed.length]!))
function dialStep(s: Dial, dt: number): Cue[] { if (s.done) return []; s.t += dt; if (s.t >= DIAL.deadline) { s.call = 'missed'; s.done = true; return ['gauge-down'] } return [] }
const dialResult = (s: Dial): ActResult => ({grade: s.call === 'early' ? 'clean' : 'part', flags: {'script:F18:call': s.call ?? 'missed'}, keep: null})

/* ─────────── the cards' one interface (acts.ts hands its unknown ids here) ─────────── */
export type CardActState = Kit | Stk | Tile | Ticket | Scarf | Who | Journey | Exposure | Drill | Mic | Hunt | Sight | Shift | Banner | Dial
export function newCardAct(id: CardActId, o: {seed: number; v?: string}): CardActState {
  switch (id) {
    case 'kit-detective': return kit(o.seed, o.v)
    case 'sticker-triangle': return sticker(o.seed)
    case 'tile-flick': return tile(o.seed)
    case 'ticket-desk': return ticket(o.seed, o.v)
    case 'lost-scarf': return scarf()
    case 'who-was-there': return who(o.seed, o.v)
    case 'four-journeys': return journey(o.seed, o.v)
    case 'one-exposure': return exposure(o.seed, o.v)
    case 'penalty-wall': return drill(o.seed)
    case 'print-room': return mic(o.seed)
    case 'programme-hunt': return hunt(o.seed)
    case 'four-sightlines': return sight(o.seed)
    case 'late-shift': return shift(o.seed)
    case 'banner-crew': return banner(o.seed)
    case 'phone-call': return dial(o.seed)
  }
}
export function cardStep(s: CardActState, dt: number): Cue[] {
  switch (s.act) {
    case 'kit-detective': return kitStep(s, dt); case 'sticker-triangle': return stkStep(s, dt); case 'tile-flick': return tileStep(s, dt); case 'ticket-desk': return ticketStep(s, dt)
    case 'lost-scarf': return scarfStep(s, dt); case 'who-was-there': return whoStep(s, dt); case 'four-journeys': return journeyStep(s, dt); case 'one-exposure': return expoStep(s, dt)
    case 'penalty-wall': return drillStep(s, dt); case 'print-room': return micStep(s, dt); case 'programme-hunt': return huntStep(s, dt); case 'four-sightlines': return sightStep(s, dt)
    case 'late-shift': return shiftStep(s, dt); case 'banner-crew': return bannerStep(s, dt); case 'phone-call': return dialStep(s, dt)
  }
}
export function cardInput(s: CardActState, i: ActInput): Cue[] {
  switch (s.act) {
    case 'kit-detective': return kitInput(s, i); case 'sticker-triangle': return stkInput(s, i); case 'tile-flick': return tileInput(s, i); case 'ticket-desk': return ticketInput(s, i)
    case 'lost-scarf': return scarfInput(s, i); case 'who-was-there': return whoInput(s, i); case 'four-journeys': return journeyInput(s, i); case 'one-exposure': return expoInput(s, i)
    case 'penalty-wall': return drillInput(s, i); case 'print-room': return micInput(s, i); case 'programme-hunt': return huntInput(s, i); case 'four-sightlines': return sightInput(s, i)
    case 'late-shift': return shiftInput(s, i); case 'banner-crew': return bannerInput(s, i); case 'phone-call': return dialInput(s, i)
  }
}
export function cardTap(s: CardActState): Cue[] {
  switch (s.act) {
    case 'kit-detective': return kitTap(s); case 'sticker-triangle': return stkTap(s); case 'tile-flick': return tileTap(s); case 'ticket-desk': return ticketTap(s)
    case 'lost-scarf': return scarfTap(s); case 'who-was-there': return whoTap(s); case 'four-journeys': return journeyTap(s); case 'one-exposure': return expoTap(s)
    case 'penalty-wall': return drillTap(s); case 'print-room': return micTap(s); case 'programme-hunt': return huntTap(s); case 'four-sightlines': return sightTap(s)
    case 'late-shift': return shiftTap(s); case 'banner-crew': return bannerTap(s); case 'phone-call': return dialTap(s)
  }
}
export function cardResult(s: CardActState): ActResult {
  switch (s.act) {
    case 'kit-detective': return kitResult(s); case 'sticker-triangle': return stkResult(s); case 'tile-flick': return tileResult(s); case 'ticket-desk': return ticketResult(s)
    case 'lost-scarf': return scarfResult(s); case 'who-was-there': return whoResult(s); case 'four-journeys': return journeyResult(s); case 'one-exposure': return expoResult(s)
    case 'penalty-wall': return drillResult(s); case 'print-room': return micResult(s); case 'programme-hunt': return huntResult(s); case 'four-sightlines': return sightResult(s)
    case 'late-shift': return shiftResult(s); case 'banner-crew': return bannerResult(s); case 'phone-call': return dialResult(s)
  }
}
/** the goal and the hint of the moment: `story.act.<act>.goal.<phase>` / `.hint.<phase>` (a phase is the variant when there is one step) */
export const cardWords = (s: CardActState) => ({goal: `story.act.${s.act}.goal.${s.phase}`, hint: `story.act.${s.act}.hint.${s.phase}`})
/** every phase an act can show (its words must all exist) */
export const CARD_PHASES: Readonly<Record<CardActId, readonly string[]>> = {
  'kit-detective': CARD_VARIANTS['kit-detective'], 'sticker-triangle': ['audit', 'paste'], 'tile-flick': ['tiles'], 'ticket-desk': CARD_VARIANTS['ticket-desk'],
  'lost-scarf': ['mine', 'kid'], 'who-was-there': ['build', 'argue'], 'four-journeys': CARD_VARIANTS['four-journeys'], 'one-exposure': CARD_VARIANTS['one-exposure'],
  'penalty-wall': ['teach', 'drill'], 'print-room': ['hold', 'call', 'back'], 'programme-hunt': ['seam', 'pick', 'knot'], 'four-sightlines': ['step'],
  'late-shift': ['shift', 'encore'], 'banner-crew': ['hold', 'pass'], 'phone-call': ['dial'],
}
/** 0..1: how far along the one goal is (the meter on the card) */
export function cardMeter(s: CardActState): number {
  switch (s.act) {
    case 'kit-detective': return s.items.filter(k => k.pile !== null).length / s.items.length
    case 'sticker-triangle': return s.phase === 'paste' ? 0.5 + 0.5 * clamp(1 - Math.abs(s.angle) / 0.5) : 0.5 * s.cards.filter(c => c.took !== null).length / s.cards.length
    case 'tile-flick': return s.flicks / TILE.flicks
    case 'ticket-desk': return s.v === 'window' ? s.picks.length / 2 : s.spot !== null ? 1 : 1 - clamp(s.strain)
    case 'lost-scarf': return (s.phase === 'kid' ? 0.5 : 0) + 0.5 * clamp(Math.abs(s.ang) / SCARF.loop)
    case 'who-was-there': return s.phase === 'argue' ? 1 - s.argueT / WHO.argueS : s.pieces.filter(k => k.set).length / s.pieces.length
    case 'four-journeys': return s.v === 'crowd' ? clamp((0.9 - s.me.y) / (0.9 - JOURNEY.top)) : clamp(s.beside / JOURNEY.besideS)
    case 'one-exposure': return s.v === 'eye' ? clamp(s.hold / EXPO.holdS) : clamp(1 - Math.abs(s.angle) / 0.4)
    case 'penalty-wall': return s.phase === 'teach' ? 0.5 * s.on / DRILL.teach : 0.5 + 0.5 * clamp(coneNow(s) / DRILL.cones)
    case 'print-room': return s.phase === 'hold' ? clamp(s.steady / MIC.steadyS) : clamp(1 - s.callT / MIC.liveS)
    case 'programme-hunt': return s.phase === 'pick' ? 0.5 : (s.phase === 'knot' ? 0.5 : 0) + 0.5 * clamp(s.dwell / HUNT.dwellS)
    case 'four-sightlines': return clamp(s.hold / SIGHT.holdS)
    case 'late-shift': return s.phase === 'shift' ? 0.5 * s.customers.filter(c => c.served || c.gone).length / s.customers.length : 0.5 + 0.5 * clamp(s.encoreT / (SHIFT.encoreBars * SHIFT.bar))
    case 'banner-crew': return s.phase === 'pass' ? 1 : clamp(s.held / BANNER.holdS)
    case 'phone-call': return s.dialed.length / s.number.length
  }
}
