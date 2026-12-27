/**
 * LIFE · the acts in the street — THE SWAP (swap-wall; mini-games wave 4): two boys and two packs. He holds up a man you are
 * missing. You RIFFLE your doubles in front of him with your thumb, one flick up a card, and he says it the way it has been
 * said in every yard: got, got, got… need. Only he does not always say it. When the one he needs goes by he says "got" and
 * his face says something else for a third of a second. PULL that card down onto the ground between you, and it is a deal on
 * your terms. And then all that is left on the ground is played for at the wall: FLICK a card, nearest takes the lot.
 *
 *   yard    the school's wall, or the kiosk's: the wall stops the card, and a card that only just touches it stands up
 *   cafe    the same two, grown: across the table, and nearest the edge wins. Over it, it is on the floor.
 *
 * The men are the album's own (`../swapDeck.ts`), and what he wins is in his album afterwards.
 */
import type {ActCue} from '../acts/acts'
import type {ActId} from '../story/script/types'
import {burst, capped, clamp, lerp, resultOf, seeded, type ActCall, type Act3dDef, type Act3dState, type ArenaActor, type L3, type Stars} from './types'

export const SWAP_WALL = 'swap-wall' as unknown as ActId
/** it is over: the two of them get up off the paving, and the picture has both (a kneeling boy with his arms in the air was the last of it, 25.12.2026) */
const ease = (k: number) => k * k * (3 - 2 * k)
const upOf = (s: SwapS): number => s.v !== 'cafe' && s.phase === 'end' ? ease(clamp(s.phaseT / 0.8)) : 0
export const SWAP = {deals: 3, deck: 7, dealS: 15, flickS: 0.17, tellAt: 0.1, tellS: 0.62, answerS: 1.35, wallV: 3.3, edgeV: 1.6, from: {u: 0, y: 0.42, v: 0.5}, throws: 1, leaner: 0.02, limitS: 78, hisV: 1.42, pack: {u: 0.02, y: 0.95, v: 0.44}} as const
/** what he does when a card goes by: he has it, he needs it and says so, he needs it and hides it */
export type Mind = 'got' | 'need' | 'hides'
export type Thrown = {mine: boolean; u: number; v: number; y: number; t0: number; to: {u: number; v: number; /** it hits the wall first, and where it comes back from there */ hit: boolean; lean: boolean; out: boolean}; spin: number; done: boolean}
export type SwapS = Act3dState & {kind: 'swap'; v: 'yard' | 'cafe'; phase: 'show' | 'riffle' | 'answer' | 'walk' | 'wall' | 'end'; phaseT: number; deal: number; deck: Mind[]; top: number; topT: number; seen: number; touch: {x: number; y: number; at: number; moved: boolean} | null; pull: number
  offer: {mind: Mind; top: number; good: boolean} | null; won: number; gave: number; read: number; ground: number; thrown: Thrown[]; turn: number; turnT: number; swipe: {x: number; y: number; t: number}[]; took: boolean | null; call: ActCall | null; next: () => number}

function dealt(s: SwapS): void {
  const next = s.next, n = SWAP.deck, deck: Mind[] = Array.from({length: n}, () => 'got'), a = 2 + Math.floor(next() * (n - 3))
  // the first time he says it. From then on he learns: he hides it, and later there is one he only says he needs last
  deck[a] = s.deal === 0 ? 'need' : 'hides'; if (s.deal === 2) deck[(a + 3) % n] = 'hides'; else if (s.deal === 1 && s.lv > 1) deck[(a + 2) % n] = 'hides'
  deck[0] = 'got'; if (!deck.includes('hides') && !deck.includes('need')) deck[n - 1] = 'hides'
  s.deck = deck; s.top = 0; s.topT = s.t; s.seen = 0; s.offer = null; s.pull = 0; s.touch = null
}
const go = (s: SwapS, p: SwapS['phase']) => { s.phase = p; s.phaseT = 0; s.touch = null; s.pull = 0; s.swipe = [] }
const say = (s: SwapS, key: string, good: boolean) => { s.call = {key: `story.act3d.call.${key}`, at: s.t, good} }
export function swapStart(o: {act: SwapS['act']; seed: number; level: number; v?: string}): SwapS {
  const s: SwapS = {act: o.act, kind: 'swap', v: o.v === 'cafe' ? 'cafe' : 'yard', t: 0, done: false, lv: o.level, limit: SWAP.limitS, assist: false, fx: [], seed: o.seed, phase: 'show', phaseT: 0, deal: 0, deck: [], top: 0, topT: 0, seen: 0, touch: null, pull: 0, offer: null, won: 0, gave: 0, read: 0, ground: 0, thrown: [], turn: 0, turnT: 0, swipe: [], took: null, call: null, next: seeded(o.seed)}
  dealt(s); return s
}
/** one card is still between them: nobody has clearly come out ahead. Only then is there a wall, and one throw each settles it */
export const between = (s: SwapS): boolean => Math.abs(s.won - s.gave) <= 1
export const mind = (s: SwapS): Mind => s.deck[s.top % s.deck.length]!
/** what he says aloud about the card on top (null: he has not opened his mouth yet) */
export const aloud = (s: SwapS): 'got' | 'need' | null => (s.phase !== 'riffle' || s.t - s.topT < 0.12 ? null : mind(s) === 'need' ? 'need' : 'got')
/** what his face says, 0..1, for as long as a face takes to put itself right */
export const tell = (s: SwapS): number => { if (s.phase !== 'riffle' || mind(s) === 'got') return 0; const t = s.t - s.topT - SWAP.tellAt, l = SWAP.tellS - 0.07 * s.lv; return t < 0 || t > l ? 0 : Math.min(1, t / 0.08, (l - t) / 0.12) }
const edge = (s: SwapS) => (s.v === 'cafe' ? SWAP.edgeV : SWAP.wallV)
/** how far from the line a card lies: off the table it is nowhere, standing against the wall it is nothing */
export const gap = (s: SwapS, c: Thrown): number => (c.to.out ? 9 : c.to.lean ? 0 : Math.max(0.01, edge(s) - c.to.v))
export const nearest = (s: SwapS, mine: boolean): number => Math.min(9, ...s.thrown.filter(c => c.mine === mine && c.done).map(c => gap(s, c)))

/** a card let go: `power` in metres it wants to go, `side` where it is pointed */
export function flick(s: SwapS, mine: boolean, power: number, side: number): void {
  const e = edge(s), far = SWAP.from.v + power, cafe = s.v === 'cafe', over = far - e
  const hit = !cafe && over > 0, lean = hit && over < SWAP.leaner + 0.03, v = cafe ? far : hit && !lean ? e - 0.05 - Math.min(1.3, over * 0.75) : lean ? e - 0.02 : far
  s.thrown.push({mine, ...SWAP.from, u: mine ? 0 : -0.35, t0: s.t, spin: (s.next() - 0.5) * 9, done: false, to: {u: clamp((mine ? 0 : -0.1) + side, -0.95, 0.95), v, hit, lean, out: cafe && over > 0}})
}
export function swapStep(s: SwapS, dt: number): ActCue[] {
  if (s.done) return []
  const ev: ActCue[] = []; s.t += dt; s.phaseT += dt
  if (s.phase === 'show' && s.phaseT > (s.deal ? 0.9 : 1.5)) { go(s, 'riffle'); s.topT = s.t; ev.push('page') }
  if (s.phase === 'riffle') { const was = s.phaseT - dt; if (was < SWAP.dealS - 4 && s.phaseT >= SWAP.dealS - 4) ev.push('tick'); if (s.phaseT > SWAP.dealS) { say(s, 'slow', false); s.offer = null; ev.push('bounce'); go(s, 'answer') } }
  if (s.phase === 'answer' && s.phaseT > SWAP.answerS) { s.deal++; if (s.deal < SWAP.deals) { dealt(s); go(s, 'show') } else if (between(s)) { s.ground = 1; go(s, 'walk') } else { go(s, 'end'); ev.push('keep') } }
  if (s.phase === 'walk' && s.phaseT > 1.1) { go(s, 'wall'); s.turn = 0; s.turnT = s.t; ev.push('objective') }
  if (s.phase === 'wall') {
    // he throws first, and then they take turns
    if (s.turn % 2 === 0 && s.turn < SWAP.throws * 2 && s.t - s.turnT > 0.75) { const e = edge(s) - SWAP.from.v, off = (0.1 + 0.5 * s.next()) * (1.15 - 0.16 * s.lv) * (s.v === 'cafe' ? 0.45 : 1); flick(s, false, s.next() > 0.84 ? e + off * 0.6 : e - off, (s.next() - 0.5) * 0.7); s.turn++; ev.push('flick') }
    for (const c of s.thrown) if (!c.done && s.t - c.t0 > flightS(c)) { c.done = true; c.u = c.to.u; c.v = c.to.v; c.y = 0; ev.push(c.to.out ? 'bounce' : 'sticker'); if (c.to.lean) { say(s, 'stands', c.mine); ev.push('clap') } else if (c.to.out) say(s, 'floor', !c.mine); else if (c.mine && gap(s, c) < 0.14) { say(s, 'nearest', true); burst(s, 'spark', {u: c.u, y: 0.05, v: c.v}, 10) } s.turnT = s.t }
    if (s.turn >= SWAP.throws * 2 && s.thrown.every(c => c.done) && s.t - s.turnT > 0.7) { s.took = nearest(s, true) < nearest(s, false); if (s.took) s.won += s.ground; else s.gave += 1; say(s, s.took ? 'thelot' : 'hislot', s.took); ev.push(s.took ? 'keep' : 'crowd-groan'); if (s.took) burst(s, 'confetti', {u: 0, y: 0.7, v: s.v === 'cafe' ? 0.9 : 2.6}, 18); go(s, 'end') }
    // nobody waits for a boy who will not throw
    else if (s.turn % 2 === 1 && s.t - s.turnT > 12) { flick(s, true, (edge(s) - SWAP.from.v) * 0.6, 0); s.turn++ }
  }
  if (s.phase === 'end' && s.phaseT > 1.9) { s.done = true; ev.push('objective') }
  return ev
}
export const flightS = (c: Thrown): number => (c.to.hit ? 0.62 : 0.5)
/** the card where it is now: a flat flight, its slide, and what the wall gives back */
export function cardAt(s: SwapS, c: Thrown): {at: L3; yaw: number; pitch: number} {
  const k = clamp((s.t - c.t0) / flightS(c)), e = edge(s), a = SWAP.from, cafe = s.v === 'cafe'
  if (cafe) { const q = 1 - (1 - k) * (1 - k), out = c.to.out && k > 0.72 ? (k - 0.72) / 0.28 : 0; return {at: {u: lerp(a.u, c.to.u * 0.42, q), y: 0.006 - 0.74 * out * out, v: lerp(a.v, c.to.v, q)}, yaw: c.spin * 0.25 * q, pitch: out * 1.4} }
  if (c.to.lean && k >= 1) return {at: {u: c.to.u, y: 0.13, v: e - 0.06}, yaw: 0.1, pitch: -1.25}
  if (c.to.hit) { const h = 0.62; return k < h ? {at: {u: lerp(a.u, c.to.u, k / h), y: lerp(a.y, 0.12, k / h) + 0.16 * Math.sin(Math.PI * k / h), v: lerp(a.v, e - 0.03, k / h)}, yaw: c.spin * k, pitch: -0.2} : {at: {u: c.to.u, y: Math.max(0.012, 0.13 * (1 - (k - h) / 0.2)), v: lerp(e - 0.03, c.to.v, 1 - (1 - (k - h) / (1 - h)) ** 2)}, yaw: c.spin * k, pitch: c.to.lean ? -1.25 * ((k - h) / (1 - h)) : 0} }
  const h = 0.7, land = lerp(a.v, c.to.v, 0.86); return k < h ? {at: {u: lerp(a.u, c.to.u, k), y: lerp(a.y, 0.012, k / h) + 0.12 * Math.sin(Math.PI * k / h), v: lerp(a.v, land, k / h)}, yaw: c.spin * k, pitch: -0.15} : {at: {u: lerp(a.u, c.to.u, k), y: 0.012, v: lerp(land, c.to.v, 1 - (1 - (k - h) / (1 - h)) ** 2)}, yaw: c.spin * k, pitch: 0}
}

/** the thumb goes up: the next card */
export function riffle(s: SwapS): ActCue[] { if (s.phase !== 'riffle' || s.t - s.topT < SWAP.flickS) return []; s.top = (s.top + 1) % s.deck.length; s.topT = s.t; s.seen++; return ['page'] }
/** and down: this one, on the ground between them */
export function lay(s: SwapS): ActCue[] {
  if (s.phase !== 'riffle') return []
  const m = mind(s), good = m !== 'got'; s.offer = {mind: m, top: s.top, good}; s.gave++
  if (good) { const caught = m === 'hides'; s.won += caught ? 2 : 1; if (caught) s.read++; say(s, caught ? 'sawit' : 'deal', true); burst(s, 'spark', {u: 0, y: 0.2, v: 0.95}, 12) } else say(s, 'hadit', false)
  go(s, 'answer'); return good ? ['stamp', 'clap'] : ['stamp-miss']
}
export function swapInput(s: SwapS, i: {k: 'down' | 'move' | 'up'; p: {x: number; y: number}; t: number; aspect?: number}): ActCue[] {
  if (s.done) return []
  if (s.phase === 'riffle') {
    if (i.k === 'down') { s.touch = {...i.p, at: i.t, moved: false}; return [] }
    const h = s.touch; if (!h) return []
    const dy = i.p.y - h.y
    if (i.k === 'move') { s.pull = clamp(dy / 0.16); if (dy < -0.045) { const ev = riffle(s); if (ev.length) { h.y = i.p.y; h.moved = true } return ev } return [] }
    s.touch = null; const laid = s.pull >= 1; s.pull = 0; return laid ? lay(s) : [] }
  if (s.phase !== 'wall' || s.turn % 2 === 0) return []
  if (i.k === 'down') { s.swipe = [{...i.p, t: i.t}]; return ['tick'] }
  if (i.k === 'move') { if (s.swipe.length) { s.swipe.push({...i.p, t: i.t}); while (s.swipe.length > 2 && i.t - s.swipe[0]!.t > 110) s.swipe.shift() } return [] }
  const a = s.swipe[0], b = s.swipe[s.swipe.length - 1]; s.swipe = []; if (!a || !b) return []
  const ms = Math.max(16, b.t - a.t), v = (a.y - b.y) / (ms / 1000), asp = i.aspect ?? 0.5; if (v < 0.35) return ['bounce']
  // the wall is about two glasses a second away, a table's edge a little less
  const e = edge(s) - SWAP.from.v; flick(s, true, e * Math.min(1.6, (v / 2.15) ** 0.62), clamp(((b.x - a.x) * asp / Math.max(0.02, a.y - b.y)) * 1.5, -0.95, 0.95)); s.turn++; return ['flick']
}
/** the tap way: a tap turns a card; on the one he needs the button puts it down. At the wall it throws, not badly */
export function swapTap(s: SwapS): ActCue[] {
  if (s.done) return []
  s.assist = true
  if (s.phase === 'riffle') return tell(s) > 0 || aloud(s) === 'need' ? lay(s) : riffle(s)
  if (s.phase === 'wall' && s.turn % 2 === 1) { flick(s, true, (edge(s) - SWAP.from.v) * (0.86 + 0.09 * s.next()), (s.next() - 0.5) * 0.4); s.turn++; return ['flick'] }
  return []
}
export const swapStars = (s: SwapS): Stars => capped(s, (s.won >= 5 ? 3 : s.won >= 3 ? 2 : s.won >= 1 ? 1 : 0) as Stars)

export const SWAP_DEF: Act3dDef<SwapS> = {
  kind: 'swap', start: o => swapStart(o), step: swapStep, input: swapInput, tap: swapTap, stars: swapStars,
  result: s => resultOf(swapStars(s), {'act:swap:won': s.won, 'act:swap:gave': s.gave, 'act:swap:wall': s.took === null ? 'none' : s.took ? 'mine' : 'his', 'crew:swap:read': s.read}),
  words: s => ({goal: `story.act3d.swap.goal.${s.phase === 'wall' ? (s.turn % 2 ? s.v : 'his') : s.phase}`, hint: `story.act3d.swap.hint.${s.phase === 'wall' ? 'wall' : 'riffle'}`}),
  say: s => { const a = aloud(s); return s.phase === 'show' && s.deal === 0 ? {key: 'story.act3d.swap.say.start', who: 'mate'} : a ? {key: `story.act3d.swap.say.${a}`, who: 'mate'} : s.phase === 'answer' && s.offer ? {key: `story.act3d.swap.say.${s.offer.good ? (s.offer.mind === 'hides' ? 'caught' : 'deal') : 'laugh'}`, who: 'mate'} : s.phase === 'walk' ? {key: `story.act3d.swap.say.${s.v}`, who: 'mate'} : null },
  meter: s => clamp(s.phase === 'wall' || s.phase === 'end' ? 0.6 + 0.4 * (s.turn / (SWAP.throws * 2)) : (s.deal + (s.phase === 'answer' ? 1 : 0)) / SWAP.deals * 0.6), plane: () => null, score: s => s.won, clock: s => (s.v === 'cafe' ? 17 * 60 + 5 : 10 * 60 + 15),
  scene: s => ({k: 'swap', v: s.v, phase: s.phase, deal: s.deal, top: s.top, flip: clamp((s.t - s.topT) / SWAP.flickS), pull: s.pull, offer: s.offer ? {k: clamp(s.phaseT / 0.35), good: s.offer.good, top: s.offer.top} : null, tell: tell(s), ground: s.phase === 'answer' && s.offer?.good ? clamp((s.phaseT - 0.4) / 0.5) : 0, won: s.won,
    cards: s.thrown.map(c => ({...cardAt(s, c), mine: c.mine, best: c.done && gap(s, c) < 9 && gap(s, c) === Math.min(nearest(s, true), nearest(s, false))})), aim: s.phase === 'wall' && s.turn % 2 === 1, left: Math.ceil((SWAP.throws * 2 - s.turn) / 2)}),
  hero: s => { const table = s.v === 'cafe', y0 = 0, up = upOf(s), wall = s.phase === 'wall' || s.phase === 'end', p = SWAP.pack
    return {at: {u: wall ? (table ? 0 : 0.32) : 0, y: y0, v: wall ? (table ? -0.32 : -0.02) : -0.12}, face: wall ? 0.05 - 0.15 * up : 0, pose: {speed: 0, crouch: table ? 0 : 1 - up, knees: !table && up < 0.05, sit: table, lookDown: 0.5 - 0.4 * up, mood: s.phase === 'end' ? (s.took ? 'laugh' : 'worried') : 'neutral', grip: 0.8, celebrate: s.phase === 'end' && !!s.took,
      /* a hand at each side of the pack, where he sees them: the cards stood in the air by themselves (25.12.2026) */ reachL: wall ? null : {u: p.u - 0.075, y: (table ? 0.25 : 0) + p.y - 0.055, v: p.v - 0.05}, reachR: s.phase === 'end' ? null /* nothing in it any more */ : wall ? {u: 0.1, y: (table ? 0.86 : 0.6) + (s.swipe.length ? 0.06 : 0), v: 0.42} : {u: p.u + 0.08, y: (table ? 0.25 : 0) + p.y - 0.03 + 0.05 * clamp(1 - (s.t - s.topT) / SWAP.flickS), v: p.v + 0.02}}} },
  cast: s => { const k = tell(s), table = s.v === 'cafe', wall = s.phase === 'wall' || s.phase === 'end', up = upOf(s), c = s.phase === 'answer' && s.offer
    const him: ArenaActor & {who: string} = {who: 'mate', at: wall ? {u: -0.95 + 0.33 * up, y: 0, v: table ? 1.9 : 0.35} : {u: 0, y: 0, v: SWAP.hisV + (table ? 0.3 : 0)}, face: wall && !table ? -0.12 - 0.5 * up : Math.PI, pose: {speed: 0, crouch: table ? 0 : 1 - up, knees: !table && up < 0.05, sit: table, lean: 0.16 * k, lookDown: wall ? 0.4 * (1 - up) : table ? -0.2 : -0.22, mood: c ? (c.good ? 'surprised' : 'laugh') : k > 0.3 ? 'surprised' : aloud(s) === 'need' ? 'smile' : 'neutral',
      reachR: wall ? null : {u: -0.235 + 0.08 * k, y: (table ? 0.25 : 0) + 0.79 - 0.1 * k, v: SWAP.hisV - 0.42 - 0.12 * k + (table ? 0.3 : 0)}, reachL: wall ? null : {u: 0.2, y: (table ? 0.25 : 0) + 0.6, v: SWAP.hisV - 0.3}, grip: 0.7}}
    return [him] },
  cam: (s, aspect) => { const tall = aspect < 1, lift = s.v === 'cafe' ? 0.27 : 0
    if (s.phase === 'wall' || s.phase === 'walk') return s.v === 'cafe' ? {at: {u: 0.02, y: 1.5, v: -0.14}, look: {u: 0.04, y: 0.74, v: 1.05}, fov: tall ? 60 : 44, rate: 3} : {at: {u: 0.02, y: 1.08, v: -0.34}, look: {u: 0.04, y: 0.3, v: 2.5}, fov: tall ? 60 : 44, rate: 3}
    if (s.phase === 'end') return s.v === 'cafe' ? {at: {u: 0.62, y: 1.42, v: 2.2}, look: {u: 0.16, y: tall ? 0.86 : 1.05, v: 0.0}, fov: tall ? 52 : 38, rate: 3} : {at: {u: 0.9, y: 1.25, v: 3.1}, look: {u: 0.24, y: tall ? 0.52 : 0.86, v: -0.2}, fov: tall ? 56 : 40, rate: 3}
    // (with his own eyes: his hands and the pack are in the picture, his back is not, whatever his age)
    return {at: {u: 0, y: 1.3 + lift, v: 0.06}, look: {u: 0, y: (tall ? 0.85 : 0.94) + lift, v: 1.3}, fov: tall ? 60 : 46, rate: 4} },
}
