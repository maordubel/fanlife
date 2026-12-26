/**
 * LIFE · the hood — HOLD THEM BACK (drum-tempo, `hold-back`): a cup final in a hall, and for two minutes the drum is his.
 * The end wants to run. Its clap climbs on its own, and his strokes are the only thing that pulls it down: he who leads,
 * waits. Over the last bars coins fly over everybody's heads, and he can only think of the tin that was emptied.
 *
 *   PLAY   strike the skin when the ring closes, not when they clap. Early strokes let them run.
 *   HAND   later the drum's owner holds out his hand: drag the stick to it and go and look for the one who did not come.
 *   ENDS   he held them; they ran away with it; he gave the drum back halfway. (`act:drum-tempo:hold-back`)
 *
 * His beat is the mean of his last strokes, the way the walk to the ground reads his thumb (`acts3d/march.ts → gapOf`).
 */
import {seeded, type ActCue, type Pt} from '../acts'
import {bark, registerVariant} from '../registry'
import {closing, clubOf, COATS, FACES, place, tread} from './ground'
import {apart, beats, clamp, ease, end, flags, fresh, holds, outro, over, reach, type Played} from './kit'
import {LOOK} from './look'
import {alpha, beacon, coin, disc, grain, hash, lin, TAU, vignette, type G} from './paint'
import {sprite, type SpriteId} from './sprites'

type Out = 'held' | 'ran' | 'handed'
export type Hold = Played<'drum-tempo', 'hold-back', Out> & {bpm: number; ph: number; hits: number[]; calmS: number; early: number; wild: boolean; stick: Pt | null; away: Pt | null; coins: {t: number; y: number; dir: 1 | -1; k: number}[]; gone: number}
/** the calm beat and how far from it is still a song; where the end starts and where it wants to go; what a stroke pulls */
export const HOLD = {calm: 96, ok: [78, 113], from: 106, top: 176, climb: 3.3, pull: 0.32, lenS: 31, coinS: 20, handS: 8, need: 0.6, skin: {x: 0.5, y: 0.78, r: 0.25}, hand: {x: 0.88, y: 0.56, r: 0.13}, breath: 2.6} as const
const GAP = 60 / HOLD.calm
/** his own beat: the mean gap of his last strokes, and it slows down by itself when he waits (null: he has stopped) */
export function hisGap(s: Pick<Hold, 'hits' | 't'>): number | null {
  const n = s.hits; if (!n.length || s.t - n[n.length - 1]! > 1.7) return null
  return n.length < 2 ? GAP : (n[n.length - 1]! - n[0]!) / (n.length - 1)
}
export const calmNow = (s: Pick<Hold, 'bpm'>): boolean => s.bpm >= HOLD.ok[0] && s.bpm <= HOLD.ok[1]
/** seconds until the stroke that holds them (0 and below: now) */
export const wait = (s: Pick<Hold, 'hits' | 't'>): number => (s.hits.length && s.t - s.hits[s.hits.length - 1]! < 1.7 ? s.hits[s.hits.length - 1]! + GAP - s.t : 0)

function strike(s: Hold, sure = false): ActCue[] {
  const last = s.hits[s.hits.length - 1], g = last === undefined ? GAP : s.t - last
  if (g < 0.12) return []
  if (g > 1.7) s.hits = []
  s.hits.push(s.t); if (s.hits.length > 4) s.hits.shift()
  const want = sure ? HOLD.calm : clamp(60 / (hisGap(s) ?? GAP), 66, HOLD.top)
  s.bpm += (want - s.bpm) * HOLD.pull; s.ph = 0
  if (!sure && g < GAP * 0.78) { s.early++; if (s.early % 3 === 1) bark(s, 'early'); return ['drum', 'clap'] }
  return ['drum']
}
const give = (s: Hold): ActCue[] => { end(s, 'handed'); s.away = {...HOLD.hand}; s.stick = null; bark(s, 'go'); return ['keep'] }

registerVariant<Hold>({
  id: 'drum-tempo', v: 'hold-back',
  start: o => { const r = seeded(o.seed); return {...fresh('drum-tempo', 'hold-back', o.level), bpm: HOLD.from + r() * 6, ph: 0, hits: [], calmS: 0, early: 0, wild: false, stick: null, away: null, coins: Array.from({length: 26}, (_, k) => ({t: HOLD.coinS + k * 0.36 + r() * 0.3, y: 0.1 + r() * 0.26, dir: r() < 0.5 ? 1 as const : -1 as const, k: Math.floor(r() * 9)})), gone: 3 + Math.floor(r() * 5)} },
  step: (s, dt) => {
    const was = s.t; if (over(s, dt, HOLD.breath)) return []
    const ev: ActCue[] = [], led = s.hits.length > 0 && s.t - s.hits[s.hits.length - 1]! < 1.15
    // the end runs by itself: faster the later it is, half as fast while somebody is leading it
    s.bpm = Math.min(HOLD.top, s.bpm + (HOLD.climb + s.lv * 0.7 + s.t * 0.06) * (led ? 0.55 : 1.5) * dt)
    const beat = Math.floor(s.ph); s.ph += s.bpm / 60 * dt; if (Math.floor(s.ph) !== beat) ev.push('clap')
    if (calmNow(s)) { s.calmS += dt; if (s.wild) { s.wild = false; bark(s, 'back') } } else if (!s.wild && s.bpm > HOLD.ok[1]) { s.wild = true; bark(s, 'run'); ev.push('crowd-murmur') }
    if (was < HOLD.handS && s.t >= HOLD.handS) bark(s, 'hand')
    if (was < HOLD.coinS && s.t >= HOLD.coinS) { bark(s, 'coins'); ev.push('reveal') }
    if (s.coins.some(c => was < c.t && s.t >= c.t)) ev.push('coins')
    if (s.t >= HOLD.lenS) { const ok = s.calmS >= HOLD.lenS * HOLD.need; end(s, ok ? 'held' : 'ran'); bark(s, ok ? 'held' : 'ran'); ev.push(ok ? 'crowd-roar' : 'crowd-groan') }
    return ev
  },
  input: (s, i) => {
    if (s.out) return []
    if (i.k === 'down') { s.stick = {...i.p}; return apart(i.p, HOLD.skin) <= HOLD.skin.r + 0.06 ? strike(s) : [] }
    if (i.k === 'move') { if (s.stick) s.stick = {...i.p}; return [] }
    const there = !!s.stick && s.t >= HOLD.handS && apart(i.p, HOLD.hand) <= HOLD.hand.r
    s.stick = null; return there ? give(s) : []
  },
  tap: s => (s.out ? [] : strike(s, true)),
  cancel: s => { s.stick = null },
  keys: [{id: 'hit', keys: [' ', 'Enter']}, {id: 'give', keys: ['ArrowRight', 'g']}],
  press: (s, id, on) => (!on || s.out ? [] : id === 'hit' ? strike(s) : s.t >= HOLD.handS ? give(s) : []),
  demo: () => [0, 1, 2, 3].map(k => ({at: 0.2 + k * GAP, dur: 0.1, pts: [{x: 0.56, y: 0.76}]})),
  cue: s => (s.out ? {k: ''} : s.bpm > HOLD.ok[1] ? {k: 'slow', hot: true, value: clamp((HOLD.top - s.bpm) / (HOLD.top - HOLD.ok[1]))} : wait(s) < 0.09 ? {k: 'now', hot: true, value: 1} : s.t < 7 ? {k: 'ring'} : s.t > HOLD.handS && s.t < HOLD.handS + 6 ? {k: 'hand'} : {k: 'good'}),
  words: () => ({goal: 'story.act.drum-tempo.hold-back.do', hint: 'story.act.drum-tempo.hold-back.hint'}),
  result: s => ({grade: s.out === 'handed' || (s.out === 'held' && s.calmS >= HOLD.lenS * 0.78) ? 'clean' : 'part', flags: flags('drum-tempo', 'hold-back', s.out ?? 'ran', {calm: Math.round(s.calmS)}), keep: null}),
  tier: s => (s.out === 'held' || s.out === 'handed' ? 'scrappy' : 'missed'),
  meter: s => (s.out ? 1 : clamp(s.t / HOLD.lenS)),
  stat: s => ({n: String(Math.round(s.calmS))}),
  draw: (g, W, H, s, ink, now, fx) => {
    const club = clubOf(ink), run = clamp((s.bpm - HOLD.ok[1]) / 50), k = outro(s, HOLD.breath, fx.reduced), ph = s.ph % 1, hop = fx.reduced || s.out === 'handed' ? 0 : Math.max(0, Math.cos(ph * TAU))
    place(g, W, H, fx, 0.55, LOOK.concreteDark)
    // the end stands round him, and turns: he is the middle of it. When it runs, nobody is on the same clap any more
    const turn = fx.reduced ? 0 : Math.sin(s.t * 0.16) * W * 0.09
    for (let r = 0; r < 5; r++) {
      const m = W * (0.13 + r * 0.03), y = H * (0.235 + r * 0.108), n = 9 - r, gap = W * 1.35 / n
      for (let c = 0; c < n; c++) {
        const i = r * 11 + c, x = -W * 0.17 + (c + 0.5 + (r % 2) * 0.4) * gap + turn * (0.4 + r * 0.25), late = (hash(i * 5) - 0.5) * run * 1.2
        const up = hash(i * 7) < 0.7, h1 = fx.reduced ? 0 : s.out === 'ran' ? Math.max(0, Math.sin(now * (5 + hash(i) * 5) + i)) * 0.6 : Math.max(0, Math.cos((s.ph + late) * TAU))
        // one place in the third row is nobody's: the one who was the surest of all that he would come
        if (r === 2 && c === s.gone) { if (s.out === 'handed') { g.save(); g.globalCompositeOperation = 'screen'; g.fillStyle = lin(g, 0, -H * 0.3, 0, y, [[0, alpha(LOOK.glowSoft, 0)], [0.35, alpha(LOOK.glowSoft, 0.1 + 0.4 * k)], [1, alpha(LOOK.glowSoft, 0.03)]]); g.beginPath(); g.moveTo(x - W * 0.01, -H * 0.35); g.lineTo(x + W * 0.01, -H * 0.35); g.lineTo(x + W * 0.1, y); g.lineTo(x - W * 0.1, y); g.fill(); g.restore() } continue }
        const who = FACES[Math.floor(hash(i * 3) * 8)]!, dim = s.out === 'handed' ? 1 - 0.45 * k : 1
        sprite(g, (up && s.out !== 'handed' ? who.replace('f-', 'u-') : who) as SpriteId, x, y - h1 * W * (0.018 + 0.02 * run), {m, tint: hash(i) < 0.62 ? club : COATS[i % 6]!, alpha: dim}); /* whole people in the dark of the back rows: they were ghosts one saw the ground through */ sprite(g, (up && s.out !== 'handed' ? who.replace('f-', 'u-') : who) as SpriteId, x, y - h1 * W * (0.018 + 0.02 * run), {m, dark: LOOK.night, alpha: (0.42 - 0.09 * r) * dim})
      }
      tread(g, W, y - 2, H * 0.026, 0.2 + r * 0.14)
    }
    // hot when it runs: the light over the end goes red-warm and close
    g.fillStyle = heat(g, W, H, run); g.fillRect(0, 0, W, H)
    g.fillStyle = lin(g, 0, H * 0.56, 0, H, [[0, alpha(LOOK.night, 0)], [0.4, alpha(LOOK.night, 0.92)]]); g.fillRect(0, H * 0.56, W, H * 0.44)
    // the coins, over everybody
    for (const c of s.coins) { const q = (s.t - c.t) / 1.5; if (q < 0 || q > 1 || s.out) continue; const x = W * (c.dir > 0 ? -0.08 + 1.16 * q : 1.08 - 1.16 * q), y = H * (c.y + 0.14 - Math.sin(q * Math.PI) * 0.2); g.strokeStyle = alpha(LOOK.silverHi, 0.35); g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x - c.dir * W * 0.07, y + W * 0.02); g.stroke(); coin(g, x, y, W * 0.022, c.k % 3 ? 'silver' : 'copper', {seed: c.k, tilt: fx.reduced ? 0.4 : Math.abs(Math.sin(s.t * 9 + c.k)) * 1.7}) }
    // the drum under his hands, and the ring that says when
    const dx = W * HOLD.skin.x, dy = H * HOLD.skin.y, w = wait(s), hot = !s.out && w < 0.1, struckT = s.hits.length ? s.t - s.hits[s.hits.length - 1]! : 9, thump = fx.reduced ? 0 : Math.max(0, 1 - struckT / 0.16)
    sprite(g, 'drum', dx, H * 1.075 + thump * 5, {h: H * 0.44, tint: club})
    if (struckT < 0.5) { g.strokeStyle = alpha(LOOK.paper, 0.8 * (1 - struckT / 0.5)); g.lineWidth = 7 * (1 - struckT); g.beginPath(); g.ellipse(dx, dy, W * (0.06 + 0.4 * struckT), W * (0.036 + 0.24 * struckT), 0, 0, TAU); g.stroke() }
    if (!s.out) closing(g, dx, dy, W * 0.115, clamp(w / GAP), hot, ink)
    // their clap runs round the rim: his ring and their beat, side by side
    for (let q = 0; q < 14; q++) { const a = Math.PI + (q / 13) * Math.PI; disc(g, dx + Math.cos(a) * W * 0.27, dy - H * 0.004 + Math.sin(a) * W * 0.165, W * (0.006 + 0.008 * hop), alpha(run > 0.05 ? LOOK.glow : LOOK.paper, 0.35 + 0.6 * hop)) }
    // two palms on the skin: he laid the stick down, he has no third hand
    if (s.out !== 'handed' && !(s.out === 'held' && k > 0.15)) { const p = s.stick ?? {x: 0.62, y: 0.74 - 0.05 * clamp(struckT * 5)}; beats(g, W * p.x, H * p.y, W * 0.062, -0.3 + 0.2 * clamp(struckT * 6)) }
    // the owner of the drum holds out his hand
    if (s.t > HOLD.handS && s.out !== 'held') { const inn = ease(clamp((s.t - HOLD.handS) / 0.7)), hx = W * (HOLD.hand.x + 0.3 * (1 - inn)), hy = H * HOLD.hand.y; if (s.out === 'handed') holds(g, 'grip', hx, hy, H * 0.42, -1.4, () => { sprite(g, 'stick', hx - W * 0.03, hy + H * 0.16, {h: H * 0.3, rot: -0.25}) }, {sleeve: LOOK.coat3}); else reach(g, 'palm', hx, hy, H * 0.42, -Math.PI / 2 + 0.18, {sleeve: LOOK.coat3}); if (s.stick && !s.out) beacon(g, hx, hy, W * 0.09, now, LOOK.white, fx.reduced); }
    // held to the last clap: they take him under the arms from both sides
    if (s.out === 'held') for (const m of [-1, 1] as const) reach(g, 'palm', W * (0.5 + m * (0.62 - 0.33 * ease(k * 1.6))), H * 0.93, H * 0.5, m * -1.25, {sleeve: m < 0 ? club : LOOK.coat4, flip: m > 0})
    vignette(g, W, H, 0.4); grain(g, W, H, 0.03)
  },
})
/** the warmth over the end as it runs away with the song */
function heat(g: G, W: number, H: number, k: number): CanvasGradient { return lin(g, 0, 0, 0, H * 0.6, [[0, alpha(LOOK.glowDeep, 0.08 + 0.34 * k)], [1, alpha(LOOK.glowDeep, 0)]]) }
