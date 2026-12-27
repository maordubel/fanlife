/**
 * LIFE · the hood — THE GAME IN THE FOG (chalk-goal, `fog`): the broadcaster's door. A cupboard for a commentary box, a red
 * light, and a window with nothing in it. He hears a whistle, a boot, somebody shouting, and with a finger on the wet
 * glass he puts a man where the sound was, and says it as if he saw it. Then the fog lifts, and it was not like that.
 *
 *   PLAY   listen; where the ring opens is where it came from; touch the glass there (drag to put it right, let go).
 *   TWIST  one of the five was never a man at all: the rope that knocks on the flagpole.
 *   ENDS   he wipes the glass and says so on air; or he goes on with the game he made up. (`act:chalk-goal:fog`, `:heard`)
 */
import {seeded, type ActCue, type Pt} from '../acts'
import {bark, registerVariant} from '../registry'
import {clubOf, farStand, foot, pitch} from './ground'
import {apart, clamp, ease, end, flags, fresh, outro, over, thumb, type Played} from './kit'
import {LOOK} from './look'
import {alpha, disc, grain, hash, lin, mix, noShadow, rad, rr, shade, TAU, texture, vignette, wood, type G} from './paint'
import {sprite, type SpriteId} from './sprites'

type Out = 'owned' | 'carried'
type Noise = 'whistle' | 'boot' | 'shout' | 'run' | 'rope'
export type Fog = Played<'chalk-goal', 'fog', Out> & {phase: 'hear' | 'lift' | 'own'; pt: number; n: number; spots: {k: Noise; p: Pt; ring: Pt}[]; marks: (Pt | null)[]; pen: Pt | null; wiped: number; last: Pt | null; heard: number; cur: Pt}
export const FOG = {x: [0.14, 0.86], y: [0.4, 0.66], near: 0.13, pulseS: 1.9, airS: 9, liftS: 3, wipe: 1.15, ownS: 15, deskY: 0.79, breath: 2.6} as const
const CUE: Record<Noise, ActCue> = {whistle: 'whistle', boot: 'kick', shout: 'bark', run: 'step', rope: 'click'}

function placeIt(s: Fog, p: Pt | null): ActCue[] {
  const q = s.spots[s.n]!, ok = !!p && apart(p, q.p) <= FOG.near
  s.marks.push(p); s.pen = null; if (ok) s.heard++
  bark(s, p ? (ok ? `say.${q.k}` : 'far') : 'dead'); s.n++; s.pt = 0
  const ev: ActCue[] = [p ? (ok ? 'sticker' : 'brush') : 'static']
  if (s.n >= s.spots.length) { s.phase = 'lift'; ev.push('crowd-murmur') }
  return ev
}
const own = (s: Fog): ActCue[] => { end(s, 'owned'); bark(s, 'owned'); return ['objective'] }
const carry = (s: Fog): ActCue[] => { end(s, 'carried'); bark(s, 'carried'); return ['click'] }
const wipe = (s: Fog, d: number): ActCue[] => { const was = Math.floor(s.wiped * 6); s.wiped += d; return s.wiped >= FOG.wipe ? own(s) : Math.floor(s.wiped * 6) !== was ? ['brush'] : [] }

registerVariant<Fog>({
  id: 'chalk-goal', v: 'fog',
  start: o => {
    const r = seeded(o.seed), kinds: Noise[] = ['boot', 'shout', 'run', 'rope'], lv = o.level ?? 0
    for (let i = 3; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [kinds[i], kinds[j]] = [kinds[j]!, kinds[i]!] }
    // five places far enough from one another that a finger can tell them apart; the ring is where the ear thinks it was
    const cells = [0, 1, 2, 3, 4, 5]; for (let i = 5; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [cells[i], cells[j]] = [cells[j]!, cells[i]!] }
    const spots = (['whistle', ...kinds] as Noise[]).map((k, n) => { const c = cells[n]!, p = {x: 0.24 + (c % 3) * 0.26 + (r() - 0.5) * 0.12, y: 0.45 + Math.floor(c / 3) * 0.15 + (r() - 0.5) * 0.06}, j = 0.02 + 0.02 * lv; return {k, p, ring: {x: p.x + (r() - 0.5) * 2 * j, y: p.y + (r() - 0.5) * 2 * j}} })
    return {...fresh('chalk-goal', 'fog', lv), phase: 'hear', pt: 0, n: 0, spots, marks: [], pen: null, wiped: 0, last: null, heard: 0, cur: {x: 0.5, y: 0.55}}
  },
  step: (s, dt) => {
    const was = s.pt; if (over(s, dt, FOG.breath)) return []
    s.pt += dt
    if (s.phase === 'hear') {
      const q = s.spots[s.n]!, beat = (t: number) => Math.floor((t - 0.5) / FOG.pulseS)
      if (was < 0.5 && s.pt >= 0.5) { bark(s, `hear.${q.k}`); return [CUE[q.k]] }
      // it is heard again and again until he says where: nobody has to be quick, only to listen
      if (s.pt > 0.5 && beat(was) !== beat(s.pt)) return [CUE[q.k]]
      if (s.pt >= FOG.airS && !s.pen) return placeIt(s, null)
    } else if (s.phase === 'lift') { if (s.pt >= FOG.liftS) { s.phase = 'own'; s.pt = 0; bark(s, 'truth'); return ['reveal'] } }
    else if (s.pt >= FOG.ownS) return carry(s)
    return []
  },
  input: (s, i) => {
    if (s.out || s.phase === 'lift') return []
    if (s.phase === 'own') {
      if (i.k === 'down') { if (i.p.y > FOG.deskY + 0.03) return carry(s); s.last = {...i.p}; return [] }
      if (!s.last) return []
      const d = apart(i.p, s.last); s.last = i.k === 'up' ? null : {...i.p}; return wipe(s, d)
    }
    if (i.k === 'down') { if (s.pt < 0.5 || i.p.y > FOG.deskY) return []; s.pen = {...i.p}; return ['tick'] }
    if (!s.pen) return []
    s.pen = {x: clamp(i.p.x, 0.06, 0.94), y: clamp(i.p.y, 0.34, 0.74)}
    return i.k === 'up' ? placeIt(s, s.pen) : []
  },
  tap: s => (s.out || s.phase === 'lift' ? [] : s.phase === 'own' ? wipe(s, FOG.wipe / 3) : s.pt < 0.5 ? [] : placeIt(s, {...s.spots[s.n]!.p})),
  cancel: s => { s.pen = null; s.last = null },
  keys: [{id: 'left', keys: ['ArrowLeft', 'a']}, {id: 'right', keys: ['ArrowRight', 'd']}, {id: 'up', keys: ['ArrowUp', 'w']}, {id: 'down', keys: ['ArrowDown', 's']}, {id: 'put', keys: ['Enter', ' ']}, {id: 'on', keys: ['o']}],
  press: (s, id, on) => {
    if (!on || s.out || s.phase === 'lift') return []
    if (id === 'on') return s.phase === 'own' ? carry(s) : []
    if (id === 'put') return s.phase === 'own' ? wipe(s, FOG.wipe / 3) : s.pt < 0.5 ? [] : placeIt(s, {...s.cur})
    s.cur = {x: clamp(s.cur.x + (id === 'left' ? -0.05 : id === 'right' ? 0.05 : 0), 0.08, 0.92), y: clamp(s.cur.y + (id === 'up' ? -0.04 : id === 'down' ? 0.04 : 0), 0.36, 0.72)}; return ['tick']
  },
  demo: s => { const q = s.spots[0]!.ring; return [{at: 1.1, dur: 0.6, pts: [{x: q.x + 0.05, y: q.y + 0.05}, q]}] },
  cue: s => (s.out || s.phase === 'lift' ? {k: ''} : s.phase === 'own' ? {k: 'own', hot: s.wiped > 0, value: clamp(s.wiped / FOG.wipe)} : s.pen ? {k: 'let'} : {k: s.pt > 0.5 ? `where.${s.spots[s.n]!.k}` : 'listen'}),
  words: s => ({goal: 'story.act.chalk-goal.fog.do', hint: `story.act.chalk-goal.fog.hint.${s.phase === 'own' ? 'own' : 'hear'}`}),
  result: s => ({grade: s.out === 'owned' ? (s.heard >= 3 ? 'clean' : 'part') : s.heard >= 4 ? 'clean' : 'part', flags: flags('chalk-goal', 'fog', s.out ?? 'carried', {heard: s.heard}), keep: null}),
  tier: s => (s.out === 'owned' || s.heard >= 2 ? 'scrappy' : 'missed'),
  meter: s => (s.out ? 1 : (s.n + (s.phase === 'own' ? clamp(s.wiped / FOG.wipe) : 0)) / 6),
  count: s => (s.phase === 'hear' ? {n: s.n, of: 5} : null),
  stat: s => ({n: String(s.heard)}),
  draw: (g, W, H, s, ink, now, fx) => {
    const X = (x: number) => x * W, Y = (y: number) => y * H, u = W / 720, still = fx.reduced, k = outro(s, FOG.breath, still)
    const thin = s.phase === 'hear' ? 0 : s.phase === 'lift' ? ease((s.pt - 0.4) / (FOG.liftS - 0.6)) : 1
    // what is really out there: a small ground at night, and five things that made five noises
    g.fillStyle = lin(g, 0, 0, 0, Y(0.4), [[0, LOOK.night], [1, LOOK.room]]); g.fillRect(0, 0, W, Y(0.4)); farStand(g, W, Y(0.17), Y(0.335), now, still, clubOf(ink)); pitch(g, W, H, 0.335)
    for (const x of [0.13, 0.87]) { g.strokeStyle = LOOK.steelDark; g.lineWidth = 7 * u; g.beginPath(); g.moveTo(X(x), Y(0.34)); g.lineTo(X(x), Y(0.05)); g.stroke(); disc(g, X(x), Y(0.055), 20 * u, LOOK.chromeHi); g.fillStyle = rad(g, X(x), Y(0.055), 0, X(0.45), [[0, alpha(LOOK.white, 0.5)], [1, alpha(LOOK.white, 0)]]); g.fillRect(0, 0, W, Y(0.5)) }
    if (thin > 0) s.spots.forEach((q, n) => { const px = X(q.p.x), py = Y(q.p.y), m = X(0.1 + 0.16 * (q.p.y - 0.36)); if (q.k === 'rope') pole(g, px, py, u, still ? 0 : now); else { foot(g, px, py, m * 0.5, 0.6); sprite(g, MEN[q.k]!, px, py, {m, tint: q.k === 'whistle' ? LOOK.inkDark : n % 2 ? LOOK.paper : LOOK.coat1, flip: n % 2 === 0}) } })
    // the fog: thick, with slow banks in it
    if (thin < 1) {
      g.save(); g.globalAlpha = 1 - thin; g.fillStyle = lin(g, 0, 0, 0, Y(0.8), [[0, mix(LOOK.coat3, LOOK.night, 0.25)], [0.5, LOOK.coat5], [1, LOOK.coat1]]); g.fillRect(0, 0, W, Y(0.8))
      for (let i = 0; i < 9; i++) { const y = Y(0.08 + i * 0.085), w = X(0.5 + 0.4 * hash(i)), x = ((hash(i * 7) * 1.6 + (still ? 0 : now * 0.012 * (1 + hash(i * 3)))) % 1.6 - 0.3) * W; g.fillStyle = rad(g, 0, 0, 0, 1, [[0, alpha(i % 2 ? LOOK.fabric : LOOK.chromeHi, 0.3)], [1, alpha(LOOK.fabric, 0)]]); g.save(); g.translate(x, y); g.scale(w, Y(0.09)); g.beginPath(); g.arc(0, 0, 1, 0, TAU); g.fill(); g.restore() }
      for (const x of [0.13, 0.87]) { g.fillStyle = rad(g, X(x), Y(0.07), 0, X(0.4), [[0, alpha(LOOK.white, 0.55)], [0.2, alpha(LOOK.white, 0.2)], [1, alpha(LOOK.white, 0)]]); g.fillRect(0, 0, W, Y(0.5)) } g.restore()
    }
    // the sound, for the eye: a ring that opens where it was made
    if (s.phase === 'hear' && s.pt > 0.5) { const q = s.spots[s.n]!, t = ((s.pt - 0.5) % FOG.pulseS) / 1.25; if (t < 1) for (let i = 0; i < 3; i++) { const z = clamp(t * 1.5 - i * 0.22); if (z <= 0 || z >= 1) continue; g.strokeStyle = alpha(i ? LOOK.white : LOOK.glowDeep, 0.95 * (1 - z)); g.lineWidth = (13 - 3 * i) * u * (1 - z * 0.6); g.beginPath(); g.ellipse(X(q.ring.x), Y(q.ring.y), X(0.03 + 0.15 * z), X(0.018 + 0.09 * z), 0, 0, TAU); g.stroke() } glyph(g, q.k, X(q.ring.x), Y(q.ring.y) - X(0.075), u, alpha(LOOK.inkDark, t < 1 ? 0.85 * (1 - t * 0.6) : 0.3)) }
    // his men on the wet glass, and how far each of them was from the truth
    const gone = clamp(s.wiped / FOG.wipe)
    s.marks.forEach((m, n) => { if (!m) return; const q = s.spots[n]!.p; if (thin > 0.6 && gone < 1) { g.strokeStyle = alpha(LOOK.paper, 0.75 * (1 - gone)); g.lineWidth = 4 * u; g.setLineDash([10, 10]); g.beginPath(); g.moveTo(X(m.x), Y(m.y)); g.lineTo(X(q.x), Y(q.y) - X(0.03)); g.stroke(); g.setLineDash([]) } man(g, X(m.x), Y(m.y), u, 1 - gone, thin) })
    if (s.pen) man(g, X(s.pen.x), Y(s.pen.y), u, 1, 0)
    if (s.phase === 'own' && s.last) { g.fillStyle = rad(g, X(s.last.x), Y(s.last.y), 0, X(0.13), [[0, alpha(LOOK.white, 0.35)], [1, alpha(LOOK.white, 0)]]); g.fillRect(0, 0, W, Y(0.8)) }
    if (s.phase === 'own' && !s.out && s.wiped < 0.2 && !still) { const q = (now * 0.5) % 1; thumb(g, X(0.22 + 0.56 * Math.abs(q * 2 - 1)), Y(0.6), X(0.1), -0.7) }
    // the box: its window frame, the shelf, the red light that says everybody hears him
    shade(g, 16 * u, 0, 0.7); g.fillStyle = LOOK.woodDark; g.fillRect(0, 0, W, Y(0.022)); wood(g, 0, 0, X(0.035), Y(0.8), {vertical: true, seed: 2}); wood(g, X(0.965), 0, X(0.035), Y(0.8), {vertical: true, seed: 3}); noShadow(g)
    shade(g, 24 * u, -10 * u, 0.6); wood(g, 0, Y(FOG.deskY), W, Y(1 - FOG.deskY), {base: LOOK.table, light: LOOK.tableLit, seed: 6}); noShadow(g); texture(g, '/life/rush/tex/boards-albedo.webp', 0, Y(FOG.deskY), W, Y(1 - FOG.deskY), 0.4, 'overlay')
    const live = !s.out || s.out === 'owned'; rr(g, X(0.08), Y(0.845), X(0.17), Y(0.07), 10 * u); g.fillStyle = LOOK.night; g.fill(); g.fillStyle = live ? LOOK.enamelHi : LOOK.enamelDark; rr(g, X(0.09), Y(0.853), X(0.15), Y(0.054), 8 * u); g.fill(); if (live) { g.fillStyle = rad(g, X(0.165), Y(0.88), 0, X(0.24), [[0, alpha(LOOK.glow, 0.5 + (still ? 0 : 0.12 * Math.sin(now * 3)))], [1, alpha(LOOK.glow, 0)]]); g.fillRect(0, Y(0.7), X(0.45), Y(0.3)) }
    for (let i = 0; i < 3; i++) { g.strokeStyle = alpha(LOOK.white, 0.85); g.lineWidth = 5 * u; g.beginPath(); g.arc(X(0.165), Y(0.894), (8 + i * 11) * u, -Math.PI * 0.78, -Math.PI * 0.22); g.stroke() }
    sprite(g, 'mic', X(0.62), Y(1.01), {h: Y(0.235), rot: -0.16}); sprite(g, 'cup', X(0.87), Y(0.97), {h: Y(0.1)})
    if (s.out === 'carried') { g.fillStyle = alpha(LOOK.night, 0.45 * ease(k * 1.6)); g.fillRect(0, 0, W, H) } else if (s.out === 'owned') { g.fillStyle = rad(g, X(0.5), Y(0.45), 0, X(0.9), [[0, alpha(LOOK.white, 0.22 * Math.sin(k * Math.PI))], [1, alpha(LOOK.white, 0)]]); g.fillRect(0, 0, W, H) }
    vignette(g, W, H, 0.4); grain(g, W, H, 0.03)
  },
})
const MEN: Partial<Record<Noise, SpriteId>> = {whistle: 'w-man1', boot: 'k-teen', /* whole on the grass: half a body stood in the pitch */ shout: 'w-man0', run: 'w-teen2'}
/** a man drawn with a finger on wet glass */
function man(g: G, x: number, y: number, u: number, a: number, thin: number): void {
  if (a <= 0) return
  const line = (c: string, w: number) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.arc(x, y - 58 * u, 13 * u, 0, TAU); g.moveTo(x, y - 44 * u); g.lineTo(x + 2 * u, y - 20 * u); g.lineTo(x - 13 * u, y + 2 * u); g.moveTo(x + 2 * u, y - 20 * u); g.lineTo(x + 15 * u, y); g.moveTo(x - 19 * u, y - 30 * u); g.lineTo(x, y - 38 * u); g.lineTo(x + 20 * u, y - 28 * u); g.stroke() }
  line(alpha(LOOK.night, 0.55 * a * (1 - thin * 0.4)), 13 * u); line(alpha(LOOK.white, 0.9 * a), 6 * u)
  // the drops that ran down from it
  g.strokeStyle = alpha(LOOK.white, 0.4 * a); g.lineWidth = 3 * u; for (const [q, l] of [[-13, 26], [15, 17]] as const) { g.beginPath(); g.moveTo(x + q * u, y + 4 * u); g.lineTo(x + q * u, y + l * u); g.stroke() }
}
/** the fifth noise: a flagpole and the rope that knocks on it */
function pole(g: G, x: number, y: number, u: number, now: number): void {
  foot(g, x, y, 34 * u, 0.6); g.lineCap = 'round'; g.strokeStyle = LOOK.chrome; g.lineWidth = 9 * u; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 190 * u); g.stroke(); disc(g, x, y - 194 * u, 8 * u, LOOK.brassHi)
  const sw = (6 + 10 * Math.max(0, Math.sin(now * 5))) * u; g.strokeStyle = LOOK.paper; g.lineWidth = 3 * u; g.beginPath(); g.moveTo(x, y - 184 * u); g.quadraticCurveTo(x + sw * 2.2, y - 100 * u, x + 3 * u, y - 30 * u); g.stroke()
  g.fillStyle = LOOK.coat5; g.beginPath(); g.moveTo(x, y - 184 * u); g.quadraticCurveTo(x + 38 * u, y - 196 * u + sw, x + 76 * u, y - 176 * u); g.lineTo(x + 72 * u, y - 136 * u); g.quadraticCurveTo(x + 36 * u, y - 152 * u + sw, x, y - 140 * u); g.fill()
}
/** what it sounded like, as one small drawn sign over the ring: a whistle, a boot, a mouth, two steps, a knock */
function glyph(g: G, k: Noise, x: number, y: number, u: number, c: string): void {
  g.save(); g.translate(x, y); g.scale(u, u); g.strokeStyle = c; g.fillStyle = c; g.lineWidth = 7; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath()
  if (k === 'whistle') { g.arc(-6, 2, 12, 0, TAU); g.moveTo(-4, -11); g.lineTo(22, -11); g.lineTo(22, -2); g.lineTo(6, 0) }
  else if (k === 'boot') { g.moveTo(-12, -18); g.lineTo(-12, 8); g.lineTo(20, 8); g.quadraticCurveTo(20, -4, 2, -6); g.lineTo(-1, -18) }
  else if (k === 'shout') { g.moveTo(-16, -7); g.lineTo(-4, -7); g.lineTo(10, -18); g.lineTo(10, 16); g.lineTo(-4, 6); g.lineTo(-16, 6); g.closePath(); g.moveTo(20, -8); g.quadraticCurveTo(26, 0, 20, 8) }
  else if (k === 'run') { for (const [a, b] of [[-10, 8], [8, -8]] as const) { g.moveTo(a + 5, b); g.ellipse(a, b, 5, 10, 0.3, 0, TAU) } }
  else { g.moveTo(-10, -16); g.lineTo(-10, 16); g.moveTo(2, -4); g.lineTo(14, -10); g.moveTo(2, 4); g.lineTo(14, 10) }
  g.stroke(); g.restore()
}
