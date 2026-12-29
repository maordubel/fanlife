/**
 * LIFE · the hood — THE CARDS' ACTS: the mini-games the 24 playable mission cards name (M01–M24, the checklist's
 * "24 playable mission cards"), played as the real thing on touch, at the wall's level (`spray.ts`). Pure and
 * deterministic (a seed, no dice), registered with the act engine (`registry.ts`) and drawn by `scenes/index.ts`.
 * Every act: one physical verb and one goal, 20–60 seconds (`limitS`, it always ends), a TAP way that needs no steady
 * hand or timing, a meter for every sound, an in-scene hint after a stall, and a result that is a flag the story reads
 * (`script:<scene>:<what>`, the same flags the shared chapters write), never a score on screen.
 * A variant (`card-ids.ts`) is the same verb on another table. Coordinates are 0..1 across the card (x right, y down).
 */
import type {SfxName} from '../sfx'
import type {ActInput, ActResult, Pt} from './acts'
import {seeded} from './acts'
import {registerAct} from './registry'
import {CARD_VARIANTS, type CardActId} from './card-ids'

/** the sounds the cards' acts ask for, beyond the first acts' own (every one a named sound of the game) */
export type CardCue = Extract<SfxName, 'crowd-hush' | 'school-bell' | 'squeak' | 'squeak-low' | 'breath' | 'knob' | 'engine-off' | 'toss' | 'mat' | 'lid' | 'flap' | 'brakes' | `note-${number}` | 'drum' | 'horn' | 'beep' | 'rocket' | 'roll' | 'dip' | 'gear-slow' | 'gear-fine' | 'gear-fast' | 'knife' | 'flick' | 'brush' | 'sniff' | 'bark' | 'step' | 'stamp' | 'click' | 'phone' | 'step' | 'gauge-up' | 'letter' | 'bell' | 'crowd-murmur' | 'crowd-groan' | 'whistle' | 'clap' | 'page' | 'sticker' | 'coins' | 'reveal' | 'objective' | 'keep' | 'door' | 'bus' | 'crowd-roar' | 'bounce' | 'tick' | 'kick' | 'gauge-down'>
type Cue = CardCue

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y)
const toward = (from: Pt, to: Pt, step: number): Pt => { const d = dist(from, to); return d <= step ? {...to} : {x: from.x + (to.x - from.x) * step / d, y: from.y + (to.y - from.y) * step / d} }
const variantOf = (id: CardActId, v?: string): string => (v && CARD_VARIANTS[id].includes(v) ? v : CARD_VARIANTS[id][0])
type Core<A extends CardActId> = {extra: true; act: A; v: string; phase: string; t: number; done: boolean; lv?: number}

/* ─────────── KIT DETECTIVE · M03 / M12 / M13 / M19: sort by what you see, onto the right pile ─────────── */
export type KitItem = {id: number; kind: number; mark: boolean; p: Pt; home: Pt; pile: number | null}
export type Kit = Core<'kit-detective'> & {items: KitItem[]; piles: number; asks: (number | null)[]; leaveAt: number[]; gone: number[]; stayer: number; held: number | null; wrong: number}
/** `tenseAt`: the queue behind him: loose things start to slide on the counter, and the clock ticks */
export const KIT = {pileY: 0.8, limitS: 45, grab: 0.08, tenseAt: 22} as const
export const pileX = (i: number, n: number) => (i + 0.5) / n
export function kit(seed: number, v?: string, lv = 0): Kit {
  const r = seeded(seed), vv = variantOf('kit-detective', v)
  const n = vv === 'coins' || vv === 'wages' || vv === 'match' ? 6 : vv === 'shirts' ? 5 : 4
  const piles = vv === 'coins' ? 2 : 3
  const genuine = [Math.floor(r() * n), 0]; genuine[1] = (genuine[0]! + 2) % n
  const items: KitItem[] = Array.from({length: n}, (_, i) => {
    const home = {x: 0.12 + (i % 6) * 0.15 + r() * 0.03, y: 0.2 + (i % 2) * 0.18 + r() * 0.05}
    const kind = vv === 'coins' ? (r() < 0.5 ? 0 : 1) : vv === 'match' ? i % 3 : -1
    return {id: i, kind, mark: vv === 'coins' ? kind === 1 : vv === 'shirts' ? genuine.includes(i) : false, p: {...home}, home, pile: null}
  })
  // the coins always hold both kinds (his money and Mum's change are both on the counter)
  if (vv === 'coins' && items.every(k => k.kind === items[0]!.kind)) { items[0]!.kind = 1 - items[0]!.kind; items[0]!.mark = items[0]!.kind === 1 }
  // two of each mark, dealt onto the table in no order
  if (vv === 'match') for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)), k = items[i]!.kind; items[i]!.kind = items[j]!.kind; items[j]!.kind = k }
  const stayer = Math.floor(r() * 3)
  return {extra: true, act: 'kit-detective', v: vv, phase: vv, t: 0, done: false, lv, items, piles, asks: vv === 'wages' ? [2, 3, null] : vv === 'shirts' ? [null, null, 1] : [null, null, null],
    leaveAt: vv === 'tasks' ? [0, 1, 2].map(i => (i === stayer ? 999 : 14 + i * 5)) : [999, 999, 999], gone: [], stayer, held: null, wrong: 0}
}
const inPile = (s: Kit, i: number) => s.items.filter(k => k.pile === i)
function kitPlace(s: Kit, k: KitItem, pile: number): Cue[] {
  const ask = s.asks[pile]
  if (s.gone.includes(pile) || (ask != null && inPile(s, pile).length >= ask)) { k.p = {...k.home}; return ['bounce'] }
  if (((s.v === 'coins' || s.v === 'match') && pile !== k.kind) || (s.v === 'shirts' && pile === 2 && !k.mark)) s.wrong++
  k.pile = pile; k.p = {x: pileX(pile, s.piles) + (inPile(s, pile).length - 1) * 0.025, y: KIT.pileY + 0.08}
  if (s.items.every(x => x.pile !== null)) { s.done = true; return ['coins', 'objective'] }
  return [s.v === 'coins' ? 'coins' : s.v === 'wages' ? 'page' : 'click']
}
/** where the tap way puts the next thing: always the honest pile, the asked envelope, the real shirt in their hands */
function kitAim(s: Kit, k: KitItem): number {
  if (s.v === 'coins' || s.v === 'match') return k.kind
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
  const ev: Cue[] = [], before = s.t
  s.t += dt
  if (s.t >= KIT.tenseAt - 6 * (s.lv ?? 0) && !s.done) {
    for (const k of s.items) if (k.pile === null && k.id !== s.held) k.p = {x: clamp(k.p.x + Math.sin(s.t * 3 + k.id) * 0.02 * dt, 0.05, 0.95), y: k.p.y}
    if (Math.floor(s.t / 2) > Math.floor(before / 2)) ev.push('tick')
  }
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
  if (s.v === 'match') return {grade, flags: {'script:OPEN:pairs': s.wrong === 0 ? 'paired' : 'mixed'}, keep: null}
  const most = [0, 1, 2].sort((a, b) => inPile(s, b).length - inPile(s, a).length)[0]!
  return {grade, flags: {'script:F22:key': most === s.stayer ? 'worker' : 'talker', 'script:F22:tasks': s.items.filter(k => k.pile !== null).length}, keep: null}
}

/* ─────────── STICKER TRIANGLE · M04: turn each offered sticker and check its back, then paste the last square ─────────── */
export type Offered = {id: number; fake: boolean; flipped: boolean; took: boolean | null}
export type Stk = Core<'sticker-triangle'> & {cards: Offered[]; swipe: {p: Pt; i: number} | null; caught: number; fooled: number; angle: number; off: number; grab: Pt | null; moved: boolean}
export const STK = {limitS: 50, cardY: 0.42, straight: 0.06} as const
export const stkX = (i: number) => 0.2 + i * 0.2
export function sticker(seed: number, lv = 0): Stk {
  const r = seeded(seed), cards: Offered[] = Array.from({length: 4}, (_, i) => ({id: i, fake: r() < 0.35, flipped: false, took: null}))
  const f = Math.floor(r() * 4); cards[f]!.fake = true; cards[(f + 1) % 4]!.fake = false
  return {extra: true, act: 'sticker-triangle', v: 'swap', phase: 'audit', t: 0, done: false, lv, cards, swipe: null, caught: 0, fooled: 0, angle: (r() < 0.5 ? -1 : 1) * (0.25 + r() * 0.25), off: (r() - 0.5) * 0.12, grab: null, moved: false}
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
  if (s.phase === 'paste') { if (Math.abs(s.angle) > STK.straight * (1 - 0.2 * (s.lv ?? 0))) { s.angle -= Math.sign(s.angle) * Math.min(0.15, Math.abs(s.angle)); s.off *= 0.5; return ['tick'] } s.off = 0; return commitPaste(s) }
  const c = s.cards.find(x => x.took === null)!
  if (!c.flipped) { c.flipped = true; return ['page'] }
  return decide(s, c, !c.fake)
}
const stkStep = (s: Stk, dt: number): Cue[] => { s.t += dt; if (s.t >= STK.limitS && !s.done) { for (const c of s.cards) if (c.took === null) decide(s, c, !c.fake); s.done = true } return [] }
const pasteStraight = (s: Stk) => Math.abs(s.angle) <= STK.straight * (1 - 0.2 * (s.lv ?? 0)) && Math.abs(s.off) < 0.05
const stkResult = (s: Stk): ActResult => ({grade: s.fooled === 0 && pasteStraight(s) ? 'clean' : 'part', flags: {'script:F06:audit': s.caught, 'script:F08:paste': pasteStraight(s) ? 'straight' : 'crooked'}, keep: null})

/* ─────────── TILE FLICK · M04: flick a double along the paving to stop nearest the wall; too hard bends it ─────────── */
export type Tile = Core<'tile-flick'> & {card: Pt; vel: number; moving: boolean; rival: number; best: number | null; flicks: number; bent: number; swipe: {p: Pt; t: number} | null; /** U35 · the aim across the lane (−0.3 … 0.3) and the power being held (when the hold began) */ aim?: number; charge?: number | null}
export const TILE = {wall: 0.12, startY: 0.88, decel: 1.6, bendV: 0.35, flicks: 3, limitS: 45} as const
export const tile = (seed: number, lv = 0): Tile => ({extra: true, act: 'tile-flick', v: 'tiles', phase: 'tiles', t: 0, done: false, lv, card: {x: 0.5, y: TILE.startY}, vel: 0, moving: false, rival: (0.04 + seeded(seed)() * 0.08) * (1 - 0.2 * lv), best: null, flicks: 0, bent: 0, swipe: null})
/** the speed that stops a card `d` short of the wall */
export const flickFor = (d: number) => Math.sqrt(2 * TILE.decel * Math.max(0, TILE.startY - TILE.wall - d))
const flick = (s: Tile, v: number): Cue[] => { s.vel = clamp(v, 0.2, 2.5); s.moving = true; return ['click'] }
/** U35 · Aim: one step across the lane, round and back (−0.3 … 0.3) */
export function tileAim(s: Tile): Cue[] { if (s.done || s.moving) return []; const a = Math.round(((s.aim ?? 0) + 0.1) * 10) / 10; s.aim = a > 0.3 ? -0.3 : a; return ['tick'] }
/** U35 · the power while it is held: rises and falls (0 … 1) so the release is the skill */
export const tilePower = (s: Pick<Tile, 'charge' | 't'>): number => (s.charge === null || s.charge === undefined ? 0 : 0.5 - 0.5 * Math.cos(Math.PI * ((s.t - s.charge) / 0.9)))
/** U35 · Hold and release: press starts the power, release flicks with it */
export function tileHold(s: Tile, on: boolean): Cue[] {
  if (s.done || s.moving) return []
  if (on) { s.charge = s.t; return [] }
  if (s.charge === null || s.charge === undefined) return []
  const p = tilePower(s); s.charge = null
  return flick(s, 0.2 + p * 2.3)
}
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
    s.card.y -= s.vel * dt; s.card.x += (s.aim ?? 0) * s.vel * dt * 0.5; s.vel -= TILE.decel * dt
    let stopped = false
    // aimed off the lane: it slides off the stones and counts for nothing
    if (Math.abs(s.card.x - 0.5) > 0.32) { ev.push('bounce'); stopped = true }
    else if (s.card.y <= TILE.wall) { if (s.vel > TILE.bendV) { s.bent++; ev.push('bounce') } else { s.best = 0; ev.push('tick') } s.card.y = TILE.wall; stopped = true }
    else if (s.vel <= 0) { const d = s.card.y - TILE.wall; s.best = s.best === null ? d : Math.min(s.best, d); ev.push('tick'); stopped = true }
    if (stopped) { s.moving = false; s.vel = 0; s.flicks++; s.card = {x: 0.5, y: TILE.startY}; s.rival *= 0.75; if (s.flicks >= TILE.flicks) { s.done = true; ev.push(won(s) ? 'crowd-roar' : 'gauge-down') } }
  }
  if (s.t >= TILE.limitS) s.done = true
  return ev
}
const won = (s: Tile) => s.best !== null && s.best < s.rival
const tileResult = (s: Tile): ActResult => ({grade: won(s) ? 'clean' : 'part', flags: {'script:F08:flick': won(s) ? 'won' : s.bent >= s.flicks && s.flicks > 0 ? 'bent' : 'lost'}, keep: null})

/* ─────────── LOST SCARF · M06: a loop round the knot and a pull down; then the boy on the stairs, before the call goes ─────────── */
export type Scarf = Core<'lost-scarf'> & {ang: number; lastA: number | null; from: Pt | null; tangles: number; mine: 'tight' | 'loose' | null; kid: 'tied' | 'left' | null; kidT: number}
export const SCARF = {c: {x: 0.5, y: 0.56}, loop: 2 * Math.PI * 0.85, inner: 0.06, pull: 0.15, kidS: 12, limitS: 45} as const
export const scarf = (): Scarf => ({extra: true, act: 'lost-scarf', v: 'knot', phase: 'mine', t: 0, done: false, ang: 0, lastA: null, from: null, tangles: 0, mine: null, kid: null, kidT: 0})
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
  if (s.phase === 'kid') { const was = s.kidT; s.kidT += dt; if (s.kidT >= SCARF.kidS) { s.kid = 'left'; s.done = true; return ['door'] } if (s.kidT > SCARF.kidS - 4 && Math.floor(s.kidT) > Math.floor(was)) return ['whistle'] }
  if (s.t >= SCARF.limitS) { s.mine = s.mine ?? 'loose'; s.kid = s.kid ?? 'left'; s.done = true }
  return []
}
const scarfResult = (s: Scarf): ActResult => ({grade: s.mine === 'tight' ? 'clean' : 'part', flags: {'script:F02:knot': s.mine ?? 'loose', 'script:F02:kid': s.kid ?? 'left'}, keep: null})

/* ─────────── PROGRAMME HUNT · M18: the loupe over the collar to the odd seam, which kit it is, then the knot in the photo's corner ─────────── */
export type Hunt = Core<'programme-hunt'> & {loupe: Pt; spot: Pt; knot: Pt; dwell: number; correct: 0 | 1; tries: number; beat: number}
export const HUNT = {r: 0.06, dwellS: 0.8, step: 0.12, limitS: 50} as const
/** how warm the loupe is (0 cold … 1 on it): the heartbeat on the card quickens with it */
export const huntWarmth = (s: Pick<Hunt, 'loupe' | 'spot' | 'knot' | 'phase'>): number => huntPicks(s) ? 0 : clamp(1 - dist(s.loupe, huntFor(s)) / 0.6)
/** the moment he chooses below the picture (a kit for the seam, a slip for the pencil mark) */
export const huntPicks = (s: Pick<Hunt, 'phase'>): boolean => s.phase === 'pick' || s.phase === 'slip'
/** what the loupe is looking for now */
const huntFor = (s: Pick<Hunt, 'spot' | 'knot' | 'phase'>): Pt => (s.phase === 'knot' ? s.knot : s.spot)
const huntR = (s: Hunt) => HUNT.r * (1 - 0.15 * (s.lv ?? 0))
/** `loupe`: the old photo (M18: the seam, the kit, the knot). `page`: anything printed or written, the pencil mark on it and the slip that carries the same one */
export function hunt(seed: number, lv = 0, v?: string): Hunt {
  const r = seeded(seed), vv = variantOf('programme-hunt', v)
  return {extra: true, act: 'programme-hunt', v: vv, phase: vv === 'page' ? 'line' : 'seam', t: 0, done: false, lv, beat: 0, /* the glass starts on a face, and the seam is on somebody's shirt, never on the grass */ loupe: {x: 0.433, y: 0.21}, spot: vv === 'page' ? {x: 0.15 + r() * 0.7, y: 0.12 + r() * 0.45} : {x: 0.166 + Math.floor(r() * 6) * 0.1338, y: r() < 0.5 ? 0.29 : 0.445}, knot: {x: 0.55 + r() * 0.35, y: 0.08 + r() * 0.25}, dwell: 0, correct: r() < 0.5 ? 0 : 1, tries: 0}
}
const pick = (s: Hunt, side: 0 | 1): Cue[] => { if (side !== s.correct) { s.tries++; return ['bounce'] } if (s.v === 'page') { s.done = true; return ['objective', 'keep'] } s.phase = 'knot'; s.dwell = 0; s.loupe = {x: 0.5, y: 0.5}; return ['objective'] }
function huntInput(s: Hunt, i: ActInput): Cue[] {
  if (s.done) return []
  if (huntPicks(s)) return i.k === 'down' && i.p.y > 0.66 ? pick(s, i.p.x < 0.5 ? 0 : 1) : []
  if (i.k !== 'up') s.loupe = {...i.p}
  return []
}
/** the tap way: the loupe moves warmer each tap; at the swatches the tap picks the one that matches */
function huntTap(s: Hunt): Cue[] {
  if (s.done) return []
  if (huntPicks(s)) return pick(s, s.correct)
  s.loupe = toward(s.loupe, huntFor(s), HUNT.step); return ['tick']
}
function huntStep(s: Hunt, dt: number): Cue[] {
  if (s.done) return []
  s.t += dt
  if (!huntPicks(s)) {
    if (dist(s.loupe, huntFor(s)) < (s.phase === 'knot' ? huntR(s) * 0.7 : huntR(s))) s.dwell += dt; else s.dwell = 0
    if (s.dwell >= HUNT.dwellS) { if (s.phase !== 'knot') { s.phase = s.v === 'page' ? 'slip' : 'pick'; return ['reveal'] } s.done = true; return ['reveal', 'keep'] }
    // the heartbeat: warmer, quicker (the visual twin is the pulse round the loupe)
    s.beat += dt * (0.8 + 5 * huntWarmth(s) ** 2)
    if (s.beat >= 1) { s.beat -= 1; if (s.t < HUNT.limitS) return ['tick'] }
  }
  if (s.t >= HUNT.limitS) s.done = true
  return []
}
const huntResult = (s: Hunt): ActResult => s.v === 'page' ? {grade: s.phase === 'slip' && s.tries === 0 && s.t < HUNT.limitS ? 'clean' : 'part', flags: {'script:OPEN:page': s.phase === 'line' || s.t >= HUNT.limitS ? 'slipped' : s.tries === 0 ? 'caught' : 'caught-late'}, keep: null} : ({grade: s.tries === 0 && s.phase === 'knot' ? 'clean' : 'part', flags: {'script:F19:seam': s.phase === 'seam' ? 'unseen' : s.tries === 0 ? 'matched' : 'second-look', 'script:F20:knot': s.done && s.phase === 'knot' && s.dwell >= HUNT.dwellS ? 'found' : 'missed'}, keep: null})

/* ─────────── PHONE CALL · M17: the number on the calendar, dialled hole by hole round to the stop, before the evening goes ─────────── */
export type Dial = Core<'phone-call'> & {number: number[]; dialed: number[]; grab: {k: number; a: number; turned: number} | null; wrong: number; call: 'early' | 'late' | 'missed' | null}
export const DIAL = {c: {x: 0.5, y: 0.55}, r: 0.3, hole: 0.075, step: Math.PI / 6.5, start: -Math.PI / 3, early: 15, deadline: 25, limitS: 30, /** the playfield's width over its height (the close-up scene is 4:5, round 4) */ aspect: 0.8} as const
/** the hole of a digit: 1 first, 0 last, round the dial */
export const holeIndex = (d: number) => (d === 0 ? 9 : d - 1)
export const holeAt = (k: number): Pt => { const a = DIAL.start - k * DIAL.step; return {x: DIAL.c.x + Math.cos(a) * DIAL.r / DIAL.aspect, y: DIAL.c.y + Math.sin(a) * DIAL.r} }
/** how far the hole must travel round to the finger stop */
export const needTurn = (k: number) => (k + 1) * DIAL.step + 0.6
const angOf = (p: Pt) => Math.atan2(p.y - DIAL.c.y, (p.x - DIAL.c.x) * DIAL.aspect)
export const dial = (seed: number, lv = 0): Dial => { const r = seeded(seed); return {extra: true, act: 'phone-call', v: 'dial', phase: 'dial', t: 0, done: false, lv, number: Array.from({length: 4 + (lv >= 2 ? 1 : 0)}, () => Math.floor(r() * 10)), dialed: [], grab: null, wrong: 0, call: null} }
export function dialDigit(s: Dial, d: number): Cue[] {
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
function dialStep(s: Dial, dt: number): Cue[] { if (s.done) return []; const was = s.t; s.t += dt; if (s.t >= DIAL.deadline) { s.call = 'missed'; s.done = true; return ['gauge-down'] } return s.t > DIAL.deadline - 6 && Math.floor(s.t) > Math.floor(was) ? ['tick'] : [] }
const dialResult = (s: Dial): ActResult => ({grade: s.call === 'early' ? 'clean' : 'part', flags: {'script:F18:call': s.call ?? 'missed'}, keep: null})

/* ─────────── registered with the act engine (`registry.ts`): the card plays them, `scenes/index.ts` paints them ─────────── */
export type CardActState = Kit | Stk | Tile | Scarf | Hunt | Dial
/** every phase an act can show (its words must all exist) */
export const CARD_PHASES: Readonly<Record<CardActId, readonly string[]>> = {
  'kit-detective': CARD_VARIANTS['kit-detective'], 'sticker-triangle': ['audit', 'paste'], 'tile-flick': ['tiles'], 'lost-scarf': ['mine', 'kid'], 'programme-hunt': ['seam', 'pick', 'knot', 'line', 'slip'], 'phone-call': ['dial'],
}
/** the goal and the hint of the moment: `story.act.<act>.goal.<phase>` / `.hint.<phase>` (a phase is the variant when there is one step) */
const cardWords = (s: {act: string; phase: string}) => ({goal: `story.act.${s.act}.goal.${s.phase}`, hint: `story.act.${s.act}.hint.${s.phase}`})
type Def<S extends CardActState> = {start: (o: {seed: number; v?: string; level?: number}) => S; step: (s: S, dt: number) => Cue[]; input: (s: S, i: ActInput) => Cue[]; tap: (s: S) => Cue[]; result: (s: S) => ActResult; meter: (s: S) => number; limit: (s: S) => number; tier: (s: S) => 'scrappy' | 'missed'}
const reg = <S extends CardActState>(id: CardActId, d: Def<S>) => registerAct<S>({id, ...d, words: cardWords,})
reg<Kit>('kit-detective', {limit: () => KIT.limitS, tier: s => (s.items.every(k => k.pile !== null) ? 'scrappy' : 'missed'), start: o => kit(o.seed, o.v, o.level ?? 0), step: kitStep, input: kitInput, tap: kitTap, result: kitResult, meter: s => s.items.filter(k => k.pile !== null).length / s.items.length})
reg<Stk>('sticker-triangle', {limit: () => STK.limitS, tier: s => (s.done && s.phase === 'paste' ? 'scrappy' : 'missed'), start: o => sticker(o.seed, o.level ?? 0), step: stkStep, input: stkInput, tap: stkTap, result: stkResult, meter: s => (s.phase === 'paste' ? 0.5 + 0.5 * clamp(1 - Math.abs(s.angle) / 0.5) : 0.5 * s.cards.filter(c => c.took !== null).length / s.cards.length)})
reg<Tile>('tile-flick', {limit: () => TILE.limitS, tier: s => (s.best !== null ? 'scrappy' : 'missed'), start: o => tile(o.seed, o.level ?? 0), step: tileStep, input: tileInput, tap: tileTap, result: tileResult, meter: s => s.flicks / TILE.flicks})
reg<Scarf>('lost-scarf', {limit: () => SCARF.limitS, tier: s => (s.mine !== null && s.kid === 'tied' ? 'scrappy' : 'missed'), start: () => scarf(), step: scarfStep, input: scarfInput, tap: scarfTap, result: scarfResult, meter: s => (s.phase === 'kid' ? 0.5 : 0) + 0.5 * clamp(Math.abs(s.ang) / SCARF.loop)})
reg<Hunt>('programme-hunt', {limit: () => HUNT.limitS, tier: s => (s.phase !== 'seam' && s.phase !== 'line' ? 'scrappy' : 'missed'), start: o => hunt(o.seed, o.level ?? 0, o.v), step: huntStep, input: huntInput, tap: huntTap, result: huntResult, meter: s => (huntPicks(s) ? (s.done ? 1 : 0.5) : (s.phase === 'knot' ? 0.5 : 0) + 0.5 * clamp(s.dwell / HUNT.dwellS))})
reg<Dial>('phone-call', {limit: () => DIAL.deadline, tier: s => (s.call === 'late' ? 'scrappy' : 'missed'), start: o => dial(o.seed, o.level ?? 0), step: dialStep, input: dialInput, tap: dialTap, result: dialResult, meter: s => s.dialed.length / s.number.length})


