/**
 * LIFE · the acts in the street — THE STALL (stall-shift; mini-games wave 4): he stands behind a board and they stand before
 * it. Everything is SLID across the board, the way it is done: the thing they came for, and then their change, coin by coin,
 * into an open hand. Who waits longest is seen on HIM: his weight goes to the other leg, he looks down the road, he is two
 * steps away. Three at once, and one of them is in a hurry.
 *
 *   cup     the end's own stall outside the ground. A man in a coat walks past twice: PULL THE CLOTH down over it all, or
 *           sell one more while he is still at the corner (it pays double, and he may be quicker than you).
 *   kiosk   Rafi's counter at thirteen: nobody comes to check, but the regular says "the usual", and he bought it earlier.
 *
 * What is left in the tray at the end is real money in his pocket (`act:stall:pay`, HoodHost).
 */
import type {ActCue} from '../acts/acts'
import type {ActId} from '../story/script/types'
import {burst, capped, clamp, lerp, resultOf, seeded, type ActCall, type Act3dDef, type Act3dState, type ArenaActor, type L3, type Stars} from './types'

export const STALL_SHIFT = 'stall-shift' as unknown as ActId
export type Good = 'scarf' | 'cap' | 'cup' | 'flag' | 'cone' | 'drink' | 'paper'
export const GOODS: Readonly<Record<'cup' | 'kiosk', readonly Good[]>> = {cup: ['scarf', 'cap', 'cup', 'flag'], kiosk: ['paper', 'drink', 'cone', 'cup']}
const PRICE: Readonly<Record<Good, number>> = {scarf: 7, cap: 6, cup: 2, flag: 4, cone: 3, drink: 2, paper: 4}
export const COINS = [1, 2, 5] as const
/** the board's top and middle (build.py: counter), where what is on it stands, where they stand, and the man's own pavement */
export const STALL = {y: 0.92, v: 0.68, goodV: 0.82, goodU: [-0.36, -0.12, 0.12, 0.36], /** the till stands a thumb up the glass, never at its foot */ coinV: 0.585, coinY: 0.045, coinU: [-0.22, 0, 0.22], slots: [{u: -0.39, v: 1.8}, {u: 0.02, v: 2.75}, {u: 0.39, v: 1.8}], manV: 4.4, manS: 7.4, manU: 5.2, sees: 1.25, limitS: 56, inS: 0.85, outS: 0.9, bodies: 5, /** two steps away */ back: 0.62} as const
export type Buyer = {slot: 0 | 1 | 2; who: number; want: number; due: number; got: number; pays: number; k: 'come' | 'want' | 'pay' | 'go'; t0: number; /** when he came to the board, and how long he gives it */ at: number; wait: number; happy: boolean; /** he only says "the usual" */ usual: boolean; hurry: boolean}
export type StallS = Act3dState & {kind: 'stall'; v: 'cup' | 'kiosk'; buyers: Buyer[]; came: number; served: number; lost: number; money: number; tips: number; streak: number; best: number; wrong: number; nextIn: number; bought: Record<number, number>
  grab: {k: 'good' | 'coin'; i: number; p: L3; from: L3} | {k: 'cloth'; y: number; was: number} | null; cloth: number; shut: boolean
  man: {t0: number; caught: boolean} | null; men: number; caught: number; fly: {k: 'good' | 'coin'; i: number; from: L3; to: L3; t0: number; back: boolean}[]; call: ActCall | null; endT: number; next: () => number}

export function stallStart(o: {act: StallS['act']; seed: number; level: number; v?: string}): StallS {
  return {act: o.act, kind: 'stall', v: o.v === 'kiosk' ? 'kiosk' : 'cup', t: 0, done: false, lv: o.level, limit: STALL.limitS, assist: false, fx: [], seed: o.seed, buyers: [], came: 0, served: 0, lost: 0, money: 0, tips: 0, streak: 0, best: 0, wrong: 0, nextIn: 0.2, bought: {}, grab: null, cloth: 0, shut: false, man: null, men: 0, caught: 0, fly: [], call: null, endT: -1, next: seeded(o.seed)}
}
const say = (s: StallS, key: string, good: boolean) => { s.call = {key: `story.act3d.call.${key}`, at: s.t, good} }
/** where the man in the coat is on his pavement */
export const manU = (s: Pick<StallS, 'man' | 't'>): number | null => (s.man ? -STALL.manU + (2 * STALL.manU * (s.t - s.man.t0)) / STALL.manS : null)
/** he is on his way and not here yet: what is sold now is sold under his nose */
export const daring = (s: StallS): boolean => { const u = manU(s); return u !== null && u > -3.6 && u < -STALL.sees }
export const left = (b: Buyer, t: number): number => clamp(1 - (t - b.at) / b.wait)
/** what waiting does to a body: `leg` −1 … 1 his weight on this leg or that, `look` 0 … 1 down the road, `away` metres he has
 *  gone back from the board (only while he has nothing here yet: nobody walks away from his own change) */
export function patience(b: Pick<Buyer, 'k' | 'at' | 'wait' | 'slot'>, t: number): {leg: number; look: number; away: number} {
  if (b.k !== 'want' && b.k !== 'pay') return {leg: 0, look: 0, away: 0}
  const l = clamp(1 - (t - b.at) / b.wait), w = t - b.at, ease = (k: number) => { const x = clamp(k); return x * x * (3 - 2 * x) }
  return {leg: ease((0.78 - l) / 0.08) * clamp(Math.sin(w * 1.9 + b.slot) * 3, -1, 1), look: ease((0.52 - l) / 0.06) * ease(0.5 + 1.4 * Math.sin(w * 1.5)), away: b.k === 'want' ? STALL.back * ease((0.24 - l) / 0.08) : 0}
}
const slotAt = (i: number): L3 => ({u: STALL.slots[i]!.u, y: 0, v: STALL.slots[i]!.v})
export const goodAt = (i: number): L3 => ({u: STALL.goodU[i]!, y: STALL.y, v: STALL.goodV})
export const coinAt = (i: number): L3 => ({u: STALL.coinU[i]!, y: STALL.y + STALL.coinY, v: STALL.coinV})
/** his open hand, over the board */
export const palmAt = (i: number): L3 => { const p = STALL.slots[i]!; return {u: p.u * 0.86 + (i === 1 ? 0.05 : 0), y: i === 1 ? 1.2 : 1.1, v: p.v - (i === 1 ? 0.55 : 0.52)} }

function come(s: StallS): void {
  const taken = new Set(s.buyers.map(b => b.slot)), free = ([0, 2, 1] as const).filter(i => !taken.has(i)); if (!free.length) return
  const busy = new Set(s.buyers.map(b => b.who)), old = Object.keys(s.bought).map(Number).filter(w => !busy.has(w))
  // the regular: he was here before, and you were the one who served him
  const usual = s.v === 'kiosk' && old.length > 1 && s.came >= 4 && s.came % 3 === 1, pool = Array.from({length: STALL.bodies}, (_, i) => i).filter(i => !busy.has(i) && (usual ? old.includes(i) : true)); if (!pool.length) return
  const who = pool[Math.floor(s.next() * pool.length)]!, want = usual ? s.bought[who]! : Math.floor(s.next() * 4), price = PRICE[GOODS[s.v][want]!], pays = price < 5 && s.next() > 0.35 ? 5 : 10, hurry = s.came > 2 && s.next() > 0.72
  s.came++; s.buyers.push({slot: free[Math.floor(s.next() * Math.min(2, free.length))]!, who, want, due: pays - price, got: 0, pays, k: 'come', t0: s.t, at: s.t + STALL.inS, wait: (hurry ? 8 : 12.5) - 0.8 * s.lv, happy: true, usual, hurry})
}
function leave(s: StallS, b: Buyer, happy: boolean): void { b.k = 'go'; b.t0 = s.t; b.happy = happy }

export function stallStep(s: StallS, dt: number): ActCue[] {
  if (s.done) return []
  const ev: ActCue[] = []; s.t += dt; s.fly = s.fly.filter(f => s.t - f.t0 < 0.5)
  const want = s.grab?.k === 'cloth' ? s.cloth : s.shut ? 1 : 0; s.cloth += (want - s.cloth) * Math.min(1, dt * 14)
  if (s.endT >= 0) { if (s.t - s.endT > 1.9) { s.done = true; ev.push('objective') } return ev }
  // they come faster as kick-off gets nearer, and nobody new while it is covered
  s.nextIn -= dt * (s.shut ? 0.25 : 1); const open = s.t < s.limit - 5
  if (s.nextIn <= 0 && open && s.buyers.length < 3) { come(s); s.nextIn = lerp(3.9, 2.1, s.t / s.limit) - 0.2 * s.lv; ev.push('step') }
  for (const b of s.buyers) {
    if (b.k === 'come' && s.t >= b.at) b.k = 'want'
    // under the cloth they wait with you; the clock on them runs at half
    if (s.shut && (b.k === 'want' || b.k === 'pay')) b.at += dt * 0.6
    if ((b.k === 'want' || b.k === 'pay') && left(b, s.t) <= 0) { if (b.k === 'pay') { s.served++; s.money += PRICE[GOODS[s.v][b.want]!] - 2 } s.lost++; s.streak = 0; leave(s, b, false); say(s, 'walked', false); ev.push('crowd-murmur') }
  }
  s.buyers = s.buyers.filter(b => !(b.k === 'go' && s.t - b.t0 > STALL.outS))
  // the man in the coat
  if (s.v === 'cup' && !s.man && s.men < 2 && s.t > (s.men ? 37 : 17) + 0.001) { s.man = {t0: s.t, caught: false}; s.men++; ev.push('whistle'); say(s, 'coat', false) }
  const u = manU(s)
  if (u !== null) { if (Math.abs(u) < STALL.sees && s.cloth < 0.75 && !s.man!.caught) { s.man!.caught = true; s.caught++; s.money = Math.max(0, s.money - 8); s.streak = 0; s.shut = true; s.grab = null; say(s, 'fined', false); ev.push('crowd-groan') } if (u > STALL.manU) { s.man = null; s.shut = false; ev.push('objective') } }
  if (s.t >= s.limit || (!open && !s.buyers.length && !s.man)) { s.endT = s.t; s.shut = false; s.grab = null; if (stallStars(s) > 0) { say(s, 'sold', true); burst(s, 'confetti', {u: 0, y: 1.2, v: 0.6}, 16); ev.push('coins', 'clap') } else ev.push('gauge-down') }
  return ev
}

const flyTo = (s: StallS, k: 'good' | 'coin', i: number, from: L3, to: L3, back = false) => { s.fly.push({k, i, from, to, t0: s.t, back}) }
/** something slid across the board to one of them */
export function give(s: StallS, k: 'good' | 'coin', i: number, slot: number, from: L3): ActCue[] {
  const b = s.buyers.find(x => x.slot === slot && (x.k === 'want' || x.k === 'pay')), home = k === 'good' ? goodAt(i) : coinAt(i)
  if (!b || (k === 'good') !== (b.k === 'want')) { flyTo(s, k, i, from, home, true); return ['bounce'] }
  if (k === 'good') {
    if (b.want !== i) { flyTo(s, k, i, from, home, true); b.at -= b.wait * 0.2; s.streak = 0; say(s, 'notthat', false); return ['bounce', 'crowd-murmur'] }
    flyTo(s, k, i, from, palmAt(slot)); s.bought[b.who] = i; if (!b.due) return paid(s, b); b.k = 'pay'; b.got = 0; return ['stamp', 'coins'] }
  flyTo(s, k, i, from, palmAt(slot)); b.got += COINS[i]!
  if (b.got < b.due) return ['coins']
  if (b.got > b.due) { s.wrong++; s.streak = 0; s.served++; s.money += Math.max(0, PRICE[GOODS[s.v][b.want]!] - (b.got - b.due)); leave(s, b, true); say(s, 'toomuch', false); return ['coins', 'bounce'] }
  return ['coins', ...paid(s, b)]
}
function paid(s: StallS, b: Buyer): ActCue[] {
  const dare = daring(s), tip = (left(b, s.t) > 0.55 ? 1 : 0) + (dare ? PRICE[GOODS[s.v][b.want]!] : 0); s.served++; s.streak++; s.best = Math.max(s.best, s.streak); s.money += PRICE[GOODS[s.v][b.want]!] + tip; s.tips += tip; leave(s, b, true); burst(s, 'spark', palmAt(b.slot), 8)
  if (dare) say(s, 'onemore', true); else if (s.streak >= 3 && s.streak % 3 === 0) say(s, 'flowing', true)
  return ['clap']
}
export const slotOf = (u: number): 0 | 1 | 2 => (u < -0.2 ? 0 : u > 0.2 ? 2 : 1)

export function stallInput(s: StallS, i: {k: 'down' | 'move' | 'up'; p: {x: number; y: number}; aim: L3 | null}): ActCue[] {
  if (s.done || s.endT >= 0) return []
  if (i.k === 'down') {
    if (s.shut || !i.aim || i.p.y < 0.42) { s.grab = {k: 'cloth', y: i.p.y, was: s.shut ? 1 : 0}; return ['tick'] }
    const near = (list: readonly number[], v: number, r: number) => { let at = -1, best = r; list.forEach((u, n) => { const d = Math.hypot(u - i.aim!.u, (v - i.aim!.v) * 0.8); if (d < best) { best = d; at = n } }); return {at, d: at < 0 ? 9 : best} }
    // (the till and the goods are neighbours: the finger has the nearer of the two)
    const c = near(STALL.coinU, STALL.coinV, 0.16), g = near(STALL.goodU, STALL.goodV, 0.19), coin = c.d <= g.d
    if (c.at < 0 && g.at < 0) return []
    s.grab = {k: coin ? 'coin' : 'good', i: coin ? c.at : g.at, p: {...i.aim}, from: {...i.aim}}; return ['tick'] }
  const g = s.grab; if (!g) return []
  if (g.k === 'cloth') { const d = i.p.y - g.y; if (i.k === 'move') { s.cloth = clamp(g.was + d / 0.24); return [] }
    s.grab = null; const was = s.shut; s.shut = g.was ? d > -0.07 : d > 0.1; return s.shut !== was ? ['roll'] : [] }
  if (i.aim) g.p = {...i.aim}
  if (i.k === 'move') return []
  s.grab = null
  // pushed over the edge of the board: it goes to whoever is there; let go on the board, it goes back to its place
  return g.p.v > STALL.v + 0.36 ? give(s, g.k, g.i, slotOf(g.p.u), g.p) : (flyTo(s, g.k, g.i, g.p, g.k === 'good' ? goodAt(g.i) : coinAt(g.i), true), [])
}
/** the one to serve now: whose patience is shortest */
export const urgent = (s: StallS): Buyer | null => [...s.buyers].filter(b => b.k === 'want' || b.k === 'pay').sort((a, b) => left(a, s.t) - left(b, s.t))[0] ?? null
export const coinFor = (due: number): number => (due >= 5 ? 2 : due >= 2 ? 1 : 0)
/** the tap way: what the most impatient of them needs now, or the cloth when the man is near */
export function stallTap(s: StallS): ActCue[] {
  if (s.done || s.endT >= 0) return []
  s.assist = true; const u = manU(s)
  if (u !== null && u > -3 && u < STALL.sees && !s.shut) { s.shut = true; return ['roll'] }
  if (s.shut && (u === null || u >= STALL.sees)) { s.shut = false; return ['roll'] }
  const b = urgent(s); if (!b || s.shut) return []
  const c = coinFor(b.due - b.got); return b.k === 'want' ? give(s, 'good', b.want, b.slot, goodAt(b.want)) : give(s, 'coin', c, b.slot, coinAt(c))
}
export const stallStars = (s: StallS): Stars => { const all = Math.max(1, s.came), k = (s.served - 0.5 * s.wrong) / all; return capped(s, (s.served < 3 ? 0 : k >= 0.82 && !s.caught && s.wrong < 2 ? 3 : k >= 0.6 ? 2 : k >= 0.35 ? 1 : 0) as Stars) }

function buyerActor(s: StallS, b: Buyer): ArenaActor & {who: string} {
  const to = slotAt(b.slot), from = {u: to.u * 2.2 + (b.slot === 1 ? 0.7 : 0), y: 0, v: 5.4}, k = b.k === 'come' ? clamp((s.t - b.t0) / STALL.inS) : b.k === 'go' ? 1 - clamp((s.t - b.t0) / STALL.outS) : 1, e = k * k * (3 - 2 * k), walk = b.k === 'come' || b.k === 'go', l = left(b, s.t)
  const f = Math.atan2(-(from.u - to.u), from.v - to.v), off = Math.PI - Math.atan2(-to.u, to.v) * -0.35
  // each looks out of the queue, never through whoever stands beside him
  const p = patience(b, s.t), road = b.slot === 0 ? -1 : 1, step = p.away > 0.02 && p.away < STALL.back - 0.02
  return {who: `row:${b.who}`, at: {u: lerp(from.u, to.u, e) + 0.045 * p.leg, y: 0, v: lerp(from.v, to.v, e) + p.away}, face: b.k === 'go' ? f : b.k === 'come' ? f + Math.PI : off + road * (0.95 * p.look + (p.away / STALL.back) * 0.35),
    pose: {speed: walk ? 2.4 : step ? 0.8 : 0, mood: b.k === 'go' ? (b.happy ? 'smile' : 'worried') : l < 0.35 ? 'worried' : 'warm', lean: b.hurry && !walk ? 0.1 + 0.05 * Math.sin(s.t * 7) : 0, lookDown: walk ? 0 : 0.35 * (1 - p.look), effort: l < 0.35 ? 0.4 : 0, /* the palm is out for the change; the other hand is at his own side (it hung across his lap, 26.12.2026) */ ...(b.k === 'pay' ? {reachR: palmAt(b.slot), reachL: {u: to.u + 0.3, y: 0.86, v: to.v - 0.02}} : {})}}
}
export const STALL_DEF: Act3dDef<StallS> = {
  kind: 'stall', start: o => stallStart(o), step: stallStep, input: stallInput, tap: stallTap, stars: stallStars,
  result: s => resultOf(stallStars(s), {'act:stall:pay': s.money, 'act:stall:caught': s.caught, 'crew:stall:served': s.served}),
  words: s => { const u = manU(s), b = urgent(s); return {goal: `story.act3d.stall.goal.${s.endT >= 0 ? (stallStars(s) > 0 ? 'done' : 'light') : u !== null && u < STALL.sees ? (s.shut ? 'hush' : 'cloth') : s.shut ? 'open' : !b ? 'wait' : b.k === 'pay' ? 'change' : b.usual ? 'usual' : 'give'}`, hint: `story.act3d.stall.hint.${s.v}`} },
  say: s => { const u = manU(s); return s.t < 3 ? {key: `story.act3d.stall.say.${s.v}`, who: 'mate'} : u !== null && u < -2.2 ? {key: 'story.act3d.stall.say.coat', who: 'mate'} : null },
  meter: s => clamp(s.t / s.limit), plane: () => ({n: {u: 0, y: 1, v: 0}, d: STALL.y + 0.04}), score: s => s.money, clock: s => (s.v === 'kiosk' ? 16 * 60 + 20 : 18 * 60),
  scene: s => ({k: 'stall', v: s.v, goods: GOODS[s.v], held: s.grab && s.grab.k !== 'cloth' ? {k: s.grab.k, i: s.grab.i, at: {u: s.grab.p.u, y: STALL.y + 0.06, v: Math.min(1.7, s.grab.p.v)}} : null, cloth: s.cloth, money: s.money,
    buyers: s.buyers.filter(b => b.k === 'want' || b.k === 'pay').map(b => ({slot: b.slot, want: b.want, due: b.k === 'pay' ? b.due - b.got : null, left: left(b, s.t), hurry: b.hurry, usual: b.usual && s.t - b.at < 4.5})),
    fly: s.fly.map(f => ({k: f.k, i: f.i, from: f.from, to: f.to, t: clamp((s.t - f.t0) / 0.26), back: f.back})), man: manU(s)}),
  hero: s => { const g = s.grab && s.grab.k !== 'cloth' ? s.grab : null, f = s.fly[s.fly.length - 1], live = f && !f.back && s.t - f.t0 < 0.3 ? f : null, over = s.cloth
    const R: L3 = g ? {u: g.p.u + 0.03, y: STALL.y + 0.08, v: Math.min(1.12, g.p.v - 0.05)} : live ? {u: live.to.u * 0.7, y: 1.02, v: 1.0} : {u: 0.4 - 0.05 * over, y: STALL.y + 0.05 + 0.1 * over, v: 0.4 + 0.36 * over}, L: L3 = {u: -0.4 + 0.05 * over, y: STALL.y + 0.05 + 0.1 * over, v: 0.4 + 0.36 * over}
    return {at: {u: 0, y: 0, v: -0.1}, face: 0, pose: {speed: 0, lookDown: s.endT >= 0 && !stallStars(s) ? 0.55 : 0.2, mood: s.endT >= 0 && !stallStars(s) ? 'worried' : 'warm', grip: g ? 0.8 : 0.3, reachR: R, reachL: L, celebrate: s.endT >= 0 && stallStars(s) > 0 && s.t - s.endT > 0.5}} },
  cast: s => { const u = manU(s); return [...s.buyers.map(b => buyerActor(s, b)), {who: 'mate', at: {u: -1.42, y: 0, v: 0.62}, face: -0.9, pose: {speed: 0, mood: s.man && !s.shut ? 'worried' : 'smile', gesture: s.man && !s.shut ? 'point' : null}},
    ...(u !== null ? [{who: 'guard:1', at: {u, y: 0, v: STALL.manV}, face: -Math.PI / 2 - (Math.abs(u) < 1.6 ? 0.7 * (1 - Math.abs(u) / 1.6) : 0), pose: {speed: Math.abs(u) < STALL.sees ? 1.1 : 1.5, mood: 'neutral' as const}}] : [])] },
  // his own eyes, a little higher: his hands on the board, their faces over it
  cam: (s, aspect) => { const tall = aspect < 1, end = s.endT >= 0; return end ? {at: {u: 0.75, y: 1.75, v: 2.3}, look: {u: -0.05, y: 1.2, v: 0.2}, fov: tall ? 50 : 36, rate: 3} : {at: {u: 0, y: 2.22, /* over his brow: his own hair lay in the money tray (26.12.2026) */ v: 0.1}, look: {u: 0, y: tall ? 0.94 : 1.14, v: 1.82}, fov: tall ? 74 : 52, rate: 5} },
}
