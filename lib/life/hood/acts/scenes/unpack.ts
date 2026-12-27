/**
 * LIFE · the hood — THE BAG UNDER THE BED (pocket-check, `unpack`): the traveller's reverse day. The bag was always packed.
 * Tonight it is pulled out and emptied, thing after thing, each to the place it has in this room and has not been in for
 * years. A child watches from the other side of the bed. And at the bottom there is something he never put there.
 *
 *   PLAY   the same drag as the pocket, the other way: out of the bag, into the room.
 *   ENDS   everything is home, and the thing he did not know goes back to the hand it came from; or that one stays in the
 *          bag; or the bag is still half full when the light goes out. (`act:pocket-check:unpack`, `:out`)
 */
import {seeded, type ActCue, type Pt} from '../acts'
import {bark, registerVariant} from '../registry'
import {foot, place} from './ground'
import {apart, clamp, ease, end, flags, fresh, outro, over, reach, toward, type Played} from './kit'
import {LOOK} from './look'
import {alpha, beacon, disc, grain, hash, lin, mix, noShadow, rad, rr, shade, TAU, texture, vignette, wood, type G} from './paint'
import {prop, sprite} from './sprites'

type Out = 'home' | 'kept' | 'packed'
type Thing = 'brush' | 'passport' | 'jacket' | 'tape' | 'socks' | 'stone'
export type Unpack = Played<'pocket-check', 'unpack', Out> & {items: {k: Thing; p: Pt; in: boolean}[]; at: number; held: boolean; /** the last thing has been out of the bag and looked at */ away: boolean; cur: number; wrong: number; laid: number}
/** where each thing lives, and the bag it comes out of */
export const UNPACK = {places: {brush: {x: 0.17, y: 0.28}, passport: {x: 0.5, y: 0.435}, jacket: {x: 0.86, y: 0.25}, tape: {x: 0.5, y: 0.2}, socks: {x: 0.86, y: 0.5}, stone: {x: 0.17, y: 0.56}} as Record<Thing, Pt>, bag: {x: 0.5, y: 0.78}, mouth: {x: 0.5, y: 0.72}, r: 0.15, limitS: 60, breath: 3} as const
const ORDER: readonly Thing[] = ['brush', 'passport', 'jacket', 'tape', 'socks', 'stone']

function lay(s: Unpack, p: Pt): ActCue[] {
  const i = s.items[s.at]!, home = UNPACK.places[i.k]; s.held = false
  if (apart(p, home) <= UNPACK.r) {
    i.in = true; i.p = {...home}; s.at++; s.laid = s.t; bark(s, i.k)
    if (i.k === 'stone') { end(s, 'home'); return ['keep'] }
    return i.k === 'passport' ? ['door', 'sticker'] : i.k === 'brush' ? ['click', 'sticker'] : ['sticker']
  }
  // the thing he does not know may also stay where it was
  if (i.k === 'stone' && apart(p, UNPACK.bag) <= 0.2) { if (!s.away) return []; end(s, 'kept'); bark(s, 'kept'); return ['page'] }
  const on = ORDER.some(k => k !== i.k && apart(p, UNPACK.places[k]) <= UNPACK.r * 0.8)
  if (on) { if (i.k !== 'stone') s.wrong++; bark(s, i.k === 'stone' ? 'what' : 'no'); return ['bounce'] }
  return []
}

registerVariant<Unpack>({
  id: 'pocket-check', v: 'unpack',
  start: o => { const r = seeded(o.seed), a: Thing[] = ['brush', 'passport', 'jacket', 'tape', 'socks']; for (let i = 4; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j]!, a[i]!] } return {...fresh('pocket-check', 'unpack', o.level), items: [...a, 'stone' as const].map(k => ({k, p: {...UNPACK.mouth}, in: false})), at: 0, held: false, away: false, cur: 0, wrong: 0, laid: 0} },
  step: (s, dt) => {
    const was = s.t; if (over(s, dt, UNPACK.breath)) return []
    const i = s.items[s.at]; if (i && !s.held) toward(i.p, UNPACK.mouth, Math.min(1, dt * 10))
    if (i?.k === 'stone' && s.t - s.laid >= 0.9 && was - s.laid < 0.9) { bark(s, 'what'); return ['reveal'] }
    if (s.t >= UNPACK.limitS) { end(s, 'packed'); bark(s, 'packed'); return ['click'] }
    return []
  },
  input: (s, i) => {
    const it = s.items[s.at]; if (s.out || !it) return []
    if (i.k === 'down') { if (apart(i.p, it.p) > 0.2) return []; s.held = true; it.p = {...i.p}; return ['tick'] }
    if (!s.held) return []
    it.p = {...i.p}; if (it.k === 'stone' && apart(i.p, UNPACK.bag) > 0.24) s.away = true
    return i.k === 'up' ? lay(s, i.p) : []
  },
  tap: s => { const i = s.items[s.at]; return s.out || !i ? [] : lay(s, UNPACK.places[i.k]) },
  cancel: s => { s.held = false },
  keys: [{id: 'left', keys: ['ArrowLeft', 'a']}, {id: 'right', keys: ['ArrowRight', 'd']}, {id: 'put', keys: ['Enter', ' ']}],
  press: (s, id, on) => { if (!on || s.out) return []; if (id === 'put') return lay(s, UNPACK.places[ORDER[s.cur]!]); s.cur = (s.cur + (id === 'left' ? 5 : 1)) % 6; return ['tick'] },
  demo: s => { const to = UNPACK.places[s.items[0]!.k]; return [{at: 0.4, dur: 1.3, pts: [UNPACK.mouth, {x: (UNPACK.mouth.x + to.x) / 2, y: (UNPACK.mouth.y + to.y) / 2 - 0.03}, to]}] },
  cue: s => { const i = s.items[s.at]; return s.out || !i ? {k: ''} : i.k === 'stone' ? {k: 'stone', hot: true} : {k: `to.${i.k}`, value: s.at / 6} },
  words: s => ({goal: 'story.act.pocket-check.unpack.do', hint: `story.act.pocket-check.unpack.hint${s.items[s.at]?.k === 'stone' ? '.stone' : ''}`}),
  result: s => ({grade: s.out !== 'packed' && s.out !== null && s.wrong <= 1 ? 'clean' : 'part', flags: flags('pocket-check', 'unpack', s.out ?? 'packed', {out: s.items.filter(q => q.in).length}), keep: null}),
  tier: s => (s.out === 'packed' && s.at < 4 ? 'missed' : 'scrappy'),
  meter: s => (s.out === 'home' || s.out === 'kept' ? 1 : s.at / 6),
  count: s => ({n: Math.min(5, s.at), of: 5}),
  stat: s => ({n: String(s.items.filter(q => q.in).length)}),
  draw: (g, W, H, s, _ink, now, fx) => {
    const X = (x: number) => x * W, Y = (y: number) => y * H, u = W / 720, still = fx.reduced, k = outro(s, UNPACK.breath, still), it = s.items[s.at], has = (q: Thing) => s.items.some(i => i.k === q && i.in), landed = (q: Thing) => (s.t - s.laid < 0.5 && s.items[s.at - 1]?.k === q ? 1 - (s.t - s.laid) / 0.5 : 0)
    place(g, W, H, fx, 0.55, LOOK.room)
    // the room: one wall, one lamp, places that have been empty
    g.fillStyle = lin(g, 0, 0, 0, Y(0.6), [[0, mix(LOOK.cloth, LOOK.night, 0.5)], [1, mix(LOOK.cloth, LOOK.roomLit, 0.35)]]); g.fillRect(0, 0, W, Y(0.62)); g.strokeStyle = alpha(LOOK.white, 0.03); g.lineWidth = 18 * u; for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(X(i / 11), 0); g.lineTo(X(i / 11), Y(0.6)); g.stroke() }
    g.fillStyle = rad(g, X(0.62), Y(0.2), 0, X(0.8), [[0, alpha(LOOK.glowSoft, 0.34)], [1, alpha(LOOK.glowSoft, 0)]]); g.fillRect(0, 0, W, Y(0.62))
    shelf(g, X(0.3), Y(0.245), X(0.4), u, has('tape'), landed('tape')); sink(g, X(0.17), Y(0.33), u, has('brush')); hook(g, X(0.86), Y(0.14), u, has('jacket'), landed('jacket')); chest(g, X(0.5), Y(0.5), u, has('passport'), landed('passport')); basket(g, X(0.86), Y(0.545), u, has('socks'))
    // the child on the other side of the bed. It has not asked anything yet
    const lift = has('stone') ? Math.sin(k * Math.PI) * 0.02 : 0; sprite(g, 'f-boy', X(0.17), Y(0.685 - lift), {h: Y(0.27), tint: LOOK.paperShade}); if (it?.k === 'stone' && !s.out) reach(g, 'palm-boy', X(0.27), Y(0.6), Y(0.2), 0.7, {sleeve: LOOK.paperShade, of: 'f-boy'})
    if (has('stone')) { reach(g, 'palm-boy', X(0.27), Y(0.6 - lift), Y(0.2), 0.5, {sleeve: LOOK.paperShade, of: 'f-boy'}); thing(g, 'stone', X(0.265), Y(0.598 - lift), 54 * u) }
    // the bed, and the bag on it, less full each time
    shade(g, 30 * u, -8 * u, 0.55); rr(g, -20, Y(0.625), W + 40, Y(0.5), 30 * u); g.fillStyle = lin(g, 0, Y(0.62), 0, H, [[0, LOOK.clothLit], [0.3, LOOK.cloth], [1, mix(LOOK.cloth, LOOK.night, 0.55)]]); g.fill(); noShadow(g); texture(g, '/life/town/tex/fabric/knit.webp', 0, Y(0.63), W, Y(0.37), 0.4, 'soft-light'); g.strokeStyle = alpha(LOOK.night, 0.35); g.lineWidth = 5 * u; for (const [a, b] of [[0.05, 0.8], [0.93, 0.72]] as const) { g.beginPath(); g.moveTo(X(a), Y(0.66)); g.quadraticCurveTo(X(a + 0.06), Y(b), X(a - 0.02), Y(0.99)); g.stroke() }
    const empty = clamp(s.at / 6), flat = s.out && s.out !== 'packed' ? ease(k * 1.4) : 0; bag(g, X(UNPACK.bag.x), Y(UNPACK.bag.y + 0.12) + Y(0.16) * flat, u, empty + flat * 0.4, s.out === 'kept' ? false : flat > 0.6)
    // what is still under the one on top
    if (!s.out) s.items.slice(s.at + 1, s.at + 3).reverse().forEach((q, n) => { g.save(); g.globalAlpha = 0.8; thing(g, q.k === 'stone' ? 'socks' : q.k, X(0.5 + (n ? -0.09 : 0.1)), Y(0.775), 66 * u, 0.4 - n); g.restore() })
    if (it && !s.out) {
      // its place shines a little, for who does not remember where things go in this house
      const to = UNPACK.places[it.k], near = apart(it.p, to) <= UNPACK.r; if (s.held || s.t - s.laid > 3.5) { g.strokeStyle = alpha(LOOK.paper, near ? 0.95 : 0.55); g.lineWidth = (near ? 8 : 5) * u; g.setLineDash(near ? [] : [14, 12]); g.beginPath(); g.arc(X(to.x), Y(to.y), X(0.105), 0, TAU); g.stroke(); g.setLineDash([]) }
      if (!s.held) beacon(g, X(it.p.x), Y(it.p.y), X(0.085), now, LOOK.white, still)
      foot(g, X(it.p.x), Y(it.p.y) + 52 * u, 60 * u, 0.35); thing(g, it.k, X(it.p.x), Y(it.p.y) - (s.held ? 14 * u : 0), (s.held ? 128 : 112) * u, s.held ? 0.06 : 0)
    }
    if (s.out === 'packed') { g.fillStyle = alpha(LOOK.night, 0.75 * ease(k * 1.4)); g.fillRect(0, 0, W, H) } else if (s.out) { g.fillStyle = rad(g, X(0.2), Y(0.5), 0, X(0.9), [[0, alpha(LOOK.glowSoft, 0.28 * ease(k * 1.5))], [1, alpha(LOOK.glowSoft, 0)]]); g.fillRect(0, 0, W, H) }
    vignette(g, W, H, 0.4); grain(g, W, H, 0.03)
  },
})
/** each thing, drawn as it is held: about `z` high */
function thing(g: G, k: Thing, x: number, y: number, z: number, rot = 0): void {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(z / 100, z / 100)
  if (k === 'passport') prop(g, 'propPassport', 0, 0, 104, -0.1)
  else if (k === 'tape') prop(g, 'propCassette', 0, 0, 92, 0.1)
  else if (k === 'brush') { g.rotate(0.6); shade(g, 8, 5, 0.5); rr(g, -7, -58, 14, 112, 7); g.fillStyle = lin(g, -7, 0, 7, 0, [[0, LOOK.sky], [1, LOOK.inkBlue]]); g.fill(); noShadow(g); for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? LOOK.white : LOOK.glass; g.fillRect(-28, -55 + i * 5.6, 22, 5) } }
  else if (k === 'jacket') { shade(g, 10, 6, 0.5); g.fillStyle = lin(g, -50, 0, 50, 0, [[0, LOOK.coat3], [0.5, LOOK.coat1], [1, LOOK.coat3]]); g.beginPath(); g.moveTo(-18, -52); g.lineTo(18, -52); g.lineTo(44, -36); g.lineTo(58, 40); g.lineTo(42, 44); g.lineTo(34, -2); g.lineTo(36, 56); g.lineTo(-36, 56); g.lineTo(-34, -2); g.lineTo(-42, 44); g.lineTo(-58, 40); g.lineTo(-44, -36); g.closePath(); g.fill(); noShadow(g); g.strokeStyle = LOOK.chrome; g.lineWidth = 2.5; g.beginPath(); g.moveTo(0, -46); g.lineTo(0, 56); g.stroke(); g.strokeStyle = alpha(LOOK.shadow, 0.4); g.lineWidth = 3; g.beginPath(); g.moveTo(-16, -50); g.quadraticCurveTo(0, -34, 16, -50); g.moveTo(-28, 22); g.lineTo(-13, 26); g.moveTo(28, 22); g.lineTo(13, 26); g.stroke() }
  else if (k === 'socks') { shade(g, 9, 5, 0.5); disc(g, 0, 0, 40, rad(g, -12, -14, 3, 46, [[0, LOOK.fabric], [1, LOOK.fabricShade]])); noShadow(g); g.strokeStyle = alpha(LOOK.shadow, 0.28); g.lineWidth = 4; g.beginPath(); g.arc(-6, 4, 24, -0.6, 2.4); g.moveTo(14, -36); g.quadraticCurveTo(30, -8, 8, 36); g.stroke(); g.strokeStyle = LOOK.inkBlue; g.lineWidth = 6; g.beginPath(); g.arc(0, 0, 37, 2.6, 4); g.stroke() }
  // a flat stone somebody painted: a road, a small house, a sun
  else { shade(g, 9, 6, 0.55); g.beginPath(); g.ellipse(0, 0, 50, 36, 0, 0, TAU); g.fillStyle = rad(g, -16, -14, 4, 60, [[0, LOOK.concreteHi], [1, LOOK.concrete]]); g.fill(); noShadow(g); g.save(); g.clip(); g.strokeStyle = LOOK.inkBlue; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(-42, 20); g.quadraticCurveTo(-10, 2, 6, 14); g.stroke(); g.fillStyle = LOOK.stampRed; g.fillRect(8, -4, 22, 19); g.beginPath(); g.moveTo(4, -3); g.lineTo(19, -18); g.lineTo(34, -3); g.fill(); disc(g, -22, -13, 7, LOOK.glow); g.restore() }
  g.restore()
}
function shelf(g: G, x: number, y: number, w: number, u: number, has: boolean, k: number): void {
  for (let i = 0; i < 3; i++) { const h = (46 + 26 * hash(i)) * u; g.fillStyle = [LOOK.wool, LOOK.felt, LOOK.coat2][i]!; g.fillRect(x + (8 + i * 26) * u, y - h, 21 * u, h); g.fillStyle = alpha(LOOK.paper, 0.35); g.fillRect(x + (8 + i * 26) * u, y - h * 0.8, 21 * u, 4 * u) } prop(g, 'propCassette', x + w * 0.83, y - 26 * u, 50 * u, 0.02)
  if (has) prop(g, 'propCassette', x + w * 0.52, y - 28 * u - 10 * u * k, 56 * u, -0.05); shade(g, 10 * u, 8 * u, 0.5); wood(g, x, y, w, 15 * u, {r: 3}); noShadow(g)
}
function sink(g: G, x: number, y: number, u: number, has: boolean): void {
  if (has) { g.save(); g.translate(x + 6 * u, y - 82 * u); g.rotate(-0.42); g.scale(0.8, 0.8); thing(g, 'brush', 0, 0, 96 * u); g.restore() }
  shade(g, 8 * u, 5 * u, 0.4); g.beginPath(); g.moveTo(x - 30 * u, y - 66 * u); g.lineTo(x + 30 * u, y - 66 * u); g.lineTo(x + 23 * u, y); g.lineTo(x - 23 * u, y); g.closePath(); g.fillStyle = alpha(LOOK.glass, 0.5); g.fill(); noShadow(g); g.strokeStyle = alpha(LOOK.white, 0.6); g.lineWidth = 3 * u; g.stroke(); g.fillStyle = alpha(LOOK.white, 0.35); g.fillRect(x - 17 * u, y - 58 * u, 6 * u, 48 * u); shade(g, 10 * u, 8 * u, 0.5); rr(g, x - 86 * u, y, 172 * u, 16 * u, 7 * u); g.fillStyle = LOOK.chromeHi; g.fill(); noShadow(g)
}
function hook(g: G, x: number, y: number, u: number, has: boolean, k: number): void { wood(g, x - 62 * u, y - 16 * u, 124 * u, 26 * u, {r: 5}); for (const m of [-34, 34]) { g.strokeStyle = LOOK.brassHi; g.lineWidth = 7 * u; g.lineCap = 'round'; g.beginPath(); g.moveTo(x + m * u, y); g.quadraticCurveTo(x + m * u, y + 26 * u, x + (m + 11) * u, y + 18 * u); g.stroke() } if (has) thing(g, 'jacket', x - 30 * u, y + 92 * u, 152 * u, k * 0.16) }
function chest(g: G, x: number, y: number, u: number, has: boolean, k: number): void {
  const w = 262 * u; shade(g, 18 * u, 10 * u, 0.55); wood(g, x - w / 2, y - 128 * u, w, 200 * u, {seed: 14, r: 6}); noShadow(g); wood(g, x - w * 0.54, y - 138 * u, w * 1.08, 15 * u, {r: 4, light: LOOK.woodLight})
  const out = has ? 26 * u * k : 26 * u; shade(g, 16 * u, 10 * u, 0.6); wood(g, x - w * 0.45, y - 108 * u + out, w * 0.9, 58 * u, {base: LOOK.woodLight, r: 5, seed: 21}); noShadow(g); if (out > 2) { g.fillStyle = LOOK.shadow; g.fillRect(x - w * 0.43, y - 112 * u, w * 0.86, out + 6 * u); if (has) prop(g, 'propPassport', x, y - 100 * u, 40 * u, 0.2) } rr(g, x - 26 * u, y - 84 * u + out, 52 * u, 10 * u, 5 * u); g.fillStyle = LOOK.brassHi; g.fill()
  wood(g, x - w * 0.45, y - 36 * u, w * 0.9, 58 * u, {base: LOOK.wood, r: 5, seed: 22}); rr(g, x - 26 * u, y - 12 * u, 52 * u, 10 * u, 5 * u); g.fillStyle = LOOK.brass; g.fill()
}
function basket(g: G, x: number, y: number, u: number, has: boolean): void {
  if (has) thing(g, 'socks', x - 8 * u, y - 56 * u, 74 * u); shade(g, 14 * u, 8 * u, 0.5); g.beginPath(); g.moveTo(x - 74 * u, y - 46 * u); g.lineTo(x + 74 * u, y - 46 * u); g.lineTo(x + 58 * u, y + 62 * u); g.lineTo(x - 58 * u, y + 62 * u); g.closePath(); g.fillStyle = LOOK.brassDark; g.fill(); noShadow(g); g.save(); g.clip(); for (let r = 0; r < 7; r++) for (let i = 0; i < 9; i++) { g.fillStyle = (i + r) % 2 ? LOOK.brass : mix(LOOK.brass, LOOK.shadow, 0.35); rr(g, x - 78 * u + i * 18 * u, y - 46 * u + r * 16 * u, 16 * u, 13 * u, 4 * u); g.fill() } g.restore(); g.fillStyle = LOOK.brassHi; rr(g, x - 80 * u, y - 54 * u, 160 * u, 14 * u, 7 * u); g.fill()
}
/** the bag: canvas, its mouth open. `empty` lets it sink; `shut` is a bag that is not going anywhere */
function bag(g: G, x: number, y: number, u: number, empty: number, shut: boolean): void {
  const w = 430 * u, h = (188 - 66 * clamp(empty)) * u, c = LOOK.denim; foot(g, x, y + 8 * u, w * 0.56, 0.6); shade(g, 20 * u, 12 * u, 0.55)
  g.beginPath(); g.moveTo(x - w * 0.5, y); g.bezierCurveTo(x - w * 0.56, y - h * 0.6, x - w * 0.47, y - h, x - w * 0.4, y - h); g.lineTo(x + w * 0.4, y - h); g.bezierCurveTo(x + w * 0.47, y - h, x + w * 0.56, y - h * 0.6, x + w * 0.5, y); g.closePath(); g.fillStyle = lin(g, 0, y - h, 0, y, [[0, mix(c, LOOK.white, 0.12)], [1, mix(c, LOOK.night, 0.5)]]); g.fill(); noShadow(g); g.save(); g.clip(); texture(g, '/life/town/tex/fabric/denim.webp', x - w * 0.55, y - h, w * 1.1, h, 0.6, 'soft-light'); g.restore()
  if (!shut) { g.beginPath(); g.ellipse(x, y - h, w * 0.4, 38 * u, 0, 0, TAU); g.fillStyle = LOOK.night; g.fill(); g.strokeStyle = LOOK.chrome; g.lineWidth = 5 * u; g.setLineDash([7, 5]); g.stroke(); g.setLineDash([]) }
  g.strokeStyle = LOOK.leather; g.lineWidth = 17 * u; g.lineCap = 'round'; for (const m of [-1, 1]) { g.beginPath(); g.moveTo(x + m * w * 0.24, y - h * 0.86); g.lineTo(x + m * w * 0.26, y - 6 * u); g.stroke(); disc(g, x + m * w * 0.243, y - h * 0.72, 7 * u, LOOK.brassHi) } g.beginPath(); g.moveTo(x - w * 0.24, y - h * 0.8); g.bezierCurveTo(x - w * 0.18, y - h * 0.18, x + w * 0.18, y - h * 0.18, x + w * 0.24, y - h * 0.8); g.stroke()
}
