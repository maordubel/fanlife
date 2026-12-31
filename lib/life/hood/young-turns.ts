/**
 * LIFE · the hood — SEVEN MORE TURNS OF HIS YOUNG YEARS, SEEN (rules life-the-turn-is-seen, life-the-answer-is-done; 29.12.2026): his
 * coins at the kiosk with Mum beside him, two coats for a goal in the yard, a boy who laughs at the man from his poster, a friend with
 * nothing to put in a box, a hat that comes forward over the
 * heads, the shirt of the season held up in front of him, and the whistle that takes Dad away in a crowd. Pure.
 */
import type {Film, FilmActor, FilmPose, Geo, Shot, V} from './film'
import {ballAt, eye, hand, spot, turned} from './team-turns'
import {add, at3, ease, faceTo, flow, mix, tallOf} from './triumph'

export type YoungTurnId = 'turn-bank' | 'turn-coats' | 'turn-laugh' | 'turn-box' | 'turn-hatful' | 'turn-size' | 'turn-lost' | 'turn-away'
export const YOUNG_TURN_IDS: readonly YoungTurnId[] = ['turn-bank', 'turn-coats', 'turn-laugh', 'turn-box', 'turn-hatful', 'turn-size', 'turn-lost', 'turn-away']
/** how far ahead of him each needs ground (metres) */
export const YOUNG_ROOM: Readonly<Record<YoungTurnId, number>> = {'turn-bank': 1.7, 'turn-coats': 3.6, 'turn-laugh': 2.4, 'turn-box': 1.4, 'turn-hatful': 3.2, 'turn-size': 1.7, 'turn-lost': 4.2, 'turn-away': 2.2}
type More = FilmActor & {who: string}
const NOBODY = (g: Geo): FilmActor => ({...g.K, face: 0, pose: {}})

/* ── his coins, the man with the last one in the box, and Mum, who is nearer than he thought (m03-rafis-bank) ── */
export const RAFI = (g: Geo): V => spot(g, 1.3, -0.1)
export const MUM_BY = (g: Geo): V => spot(g, 0.5, -0.92)
export const palmful = (g: Geo) => hand(g.H, faceTo(g.H, RAFI(g)), 0.27, 0.05, 0.64 * tallOf(g))
const counts = (g: Geo, k: number): FilmPose => ({handR: palmful(g), palm: true, handL: (h => ({...h, y: h.y + 0.05 + 0.02 * Math.sin(k * 22)}))(palmful(g)), look: palmful(g), bend: 0.1})
const rafi = (g: Geo, pose: FilmPose): FilmActor => { const p = RAFI(g); return {...p, face: faceTo(p, g.H), pose: {mood: 'warm', look: palmful(g), bend: 0.14, ...pose}} }
const mumBy = (g: Geo, seen: number): More => { const p = MUM_BY(g), f = faceTo(p, g.H); return {who: 'mum', ...p, face: turned(f + 1.5, f, seen), pose: {mood: seen > 0.6 ? 'neutral' : 'warm', look: at3(seen > 0.5 ? g.H : spot(g, 2.4, -1.6), seen > 0.5 ? 0.86 * tallOf(g) : 1.4)}} }
const BANK: readonly Shot[] = [
  {dur: 2.3, glide: true, cue: 'coins', caption: 'sp.bank.turn.1', at: (k, g) => ({thing: {id: 'coin', up: 0, at: at3(palmful(g), palmful(g).y + 0.035)}, cam: eye(g, mix(1.25, 1.05, ease(k)), 0.56, 1.08, spot(g, 0.75, 0), 0.98, 58), hero: {...g.H, face: faceTo(g.H, RAFI(g)), pose: {mood: 'neutral', ...counts(g, k)}}, other: rafi(g, {}), more: [mumBy(g, 0)]})},
  {dur: 2.4, glide: true, caption: 'sp.bank.turn.2', at: (k, g) => { const e = ease(k / 0.8), saw = ease((k - 0.45) / 0.35)
    return {thing: {id: 'coin', up: 0, at: at3(palmful(g), palmful(g).y + 0.035)}, cam: bankCam(g, e), hero: {...g.H, face: faceTo(g.H, RAFI(g)), pose: {mood: 'neutral', ...counts(g, 0)}}, other: rafi(g, {look: saw > 0.5 ? at3(MUM_BY(g), 1.5) : palmful(g)}), more: [mumBy(g, saw)]} }},
  {dur: 2.2, glide: true, caption: 'sp.bank.turn.3', at: (k, g) => ({thing: {id: 'coin', up: 0, at: at3(palmful(g), palmful(g).y + 0.035)}, cam: bankCam(g, 1), hero: {...g.H, face: turned(faceTo(g.H, RAFI(g)), faceTo(g.H, MUM_BY(g)), 0.5 * ease(k / 0.4)), pose: {mood: 'surprised', ...counts(g, 0), look: k > 0.25 ? at3(MUM_BY(g), 1.5) : palmful(g)}}, other: rafi(g, {look: at3(g.H, 0.9 * tallOf(g))}), more: [mumBy(g, 1)]})},
]
function bankCam(g: Geo, e: number) { const a = eye(g, 1.05, 0.56, 1.08, spot(g, 0.75, 0), 0.98, 58), p = spot(g, 0.95, 1.62), l = spot(g, 0.22, -0.5); return {x: mix(a.x, p.x, e), y: mix(a.y, 1.3, e), z: mix(a.z, p.z, e), lx: mix(a.lx, l.x, e), ly: mix(a.ly, 1.16, e), lz: mix(a.lz, l.z, e), fov: g.tall ? 58 : 43} }

/* ── two coats for a goal: some are on it already, and two are not on anything (f05-after) ── */
export const GOAL = (g: Geo): V => spot(g, 3.3, 0)
export const coats = (g: Geo, ball: V, up = 0) => ({id: 'coats' as const, up: 0, at: at3(GOAL(g), 0.01), turn: Math.atan2(-g.d.x, -g.d.z), also: ballAt(ball, up)})
export const AT_HIS = (g: Geo): V => spot(g, 0.42, 0.1)
export const LEFT_OUT = (g: Geo, i: number): V => spot(g, 1.9 + 0.35 * i, -1.55 - 0.5 * i)
export const keeper = (g: Geo, pose: FilmPose, a = 0): More => { const p = spot(g, 3.15, a); return {who: 'boy:1', ...p, face: faceTo(p, g.H), pose: {mood: 'smile', bend: 0.22, look: at3(AT_HIS(g), 0.2), handR: hand(p, faceTo(p, g.H), 0.16, 0.42, 0.62 * tallOf(g)), handL: hand(p, faceTo(p, g.H), 0.16, -0.42, 0.62 * tallOf(g)), ...pose}} }
export const caller = (g: Geo, pose: FilmPose): More => { const p = spot(g, 2.35, 0.62); return {who: 'boy:2', ...p, face: faceTo(p, g.H), pose: {mood: 'smile', joy: 0.4, look: at3(g.H, 0.9 * tallOf(g)), ...pose}} }
export const outside = (g: Geo, i: number, pose: FilmPose = {}): More => { const p = LEFT_OUT(g, i); return {who: `boy:${3 + i}`, ...p, face: faceTo(p, spot(g, 2.4, 0)), pose: {mood: 'worried', look: at3(spot(g, 2.4, 0), 0.8), lookDown: 0.15, ...pose}} }
const COATS: readonly Shot[] = [
  {dur: 2.5, glide: true, caption: 'sp.coats.turn.1', at: (k, g) => ({thing: coats(g, AT_HIS(g)), cam: eye(g, mix(1.7, 1.45, ease(k)), 0.56, 1.1, GOAL(g), 0.5, 60), hero: {...g.H, face: Math.atan2(g.d.x, g.d.z), pose: {mood: 'smile', look: at3(GOAL(g), 0.7)}}, other: NOBODY(g), more: [keeper(g, {}, 0.1 * Math.sin(k * 6)), caller(g, {handR: at3(spot(g, 2.2, 0.72), (0.98 + 0.05 * Math.sin(k * 14)) * tallOf(g)), speak: k > 0.2 && k < 0.7 ? 0.7 : 0}), outside(g, 0), outside(g, 1)]})},
  {dur: 2.7, glide: true, caption: 'sp.coats.turn.2', at: (k, g) => { const e = ease(k / 0.75), l = {x: mix(GOAL(g).x, LEFT_OUT(g, 0).x, e * 0.8), z: mix(GOAL(g).z, LEFT_OUT(g, 0).z, e * 0.8)}, T = tallOf(g)
    return {thing: coats(g, AT_HIS(g)), cam: eye(g, mix(1.45, 1.35, e), mix(0.56, 0.62, e), mix(1.1, 1.05, e), l, mix(0.5, 0.62 * T, e), 60), hero: {...g.H, face: turned(Math.atan2(g.d.x, g.d.z), faceTo(g.H, LEFT_OUT(g, 0)), 0.8 * e), pose: {mood: e > 0.5 ? 'neutral' : 'smile', look: at3(l, 0.8 * T)}}, other: NOBODY(g), more: [keeper(g, {}), caller(g, {}), outside(g, 0, {look: at3(g.H, 0.85 * T), lookDown: 0.25 * (1 - e)}), outside(g, 1)]} }},
]

/* ── the paper, the man on it, and everybody's eyes on him (dads-hero) ── */
export const LAUGHER = (g: Geo): V => spot(g, 1.35, -0.06)
export const paperUp = (g: Geo, up: number, sh = 0) => { const p = LAUGHER(g), T = tallOf(g), f = faceTo(p, g.H); return hand(p, f, mix(0.24, 0.3, up), 0.02 + sh, mix(0.6, 0.79, up) * T) }
export const laugher = (g: Geo, up: number, pose: FilmPose = {}, sh = 0): More => { const p = LAUGHER(g), f = faceTo(p, g.H), c = paperUp(g, up, sh), r = {x: -Math.cos(f), z: Math.sin(f)}; return {who: 'boy:4', ...p, face: f, pose: {mood: 'laugh', joy: 0.5, look: at3(g.H, 0.92 * tallOf(g)), handR: at3({x: c.x + r.x * 0.14, z: c.z + r.z * 0.14}, c.y), handL: at3({x: c.x - r.x * 0.14, z: c.z - r.z * 0.14}, c.y), grip: 0.7, ...pose}} }
export const paper = (g: Geo, up: number, sh = 0) => ({id: 'newspaper' as const, up: 0, at: paperUp(g, up, sh)})
/** two more, a step behind him: `on` 0 the paper … 1 him */
export const lookers = (g: Geo, on: number, mood: FilmPose['mood'] = 'smile'): More[] => [0, 1].map(i => { const p = spot(g, 2.25 + 0.2 * i, i ? 0.52 : -0.62); return {who: `boy:${1 + i}`, ...p, face: faceTo(p, g.H), pose: {mood, look: on > 0.5 ? at3(g.H, 0.92 * tallOf(g)) : at3(LAUGHER(g), 0.8 * tallOf(g))}} })
const LAUGH: readonly Shot[] = [
  {dur: 2.3, glide: true, cue: 'page', caption: 'sp.laugh.turn.1', at: (k, g) => { const up = ease((k - 0.1) / 0.45), T = tallOf(g); return {thing: paper(g, up), cam: eye(g, mix(1.35, 1.2, ease(k)), 0.52, 1.03, LAUGHER(g), 0.82 * T, 56), hero: {...g.H, face: faceTo(g.H, LAUGHER(g)), pose: {mood: 'neutral', look: paperUp(g, up)}}, other: NOBODY(g), more: [laugher(g, up, {mood: 'smile'}), ...lookers(g, 0)]} }},
  {dur: 2.3, glide: true, caption: 'sp.laugh.turn.2', at: (k, g) => { const T = tallOf(g), sh = 0.012 * Math.sin(k * 26) * (k < 0.7 ? 1 : 0); return {thing: paper(g, 1, sh), cam: eye(g, mix(1.2, 1.0, ease(k)), mix(0.52, 0.48, ease(k)), 1.02, LAUGHER(g), 0.84 * T, mix(56, 52, ease(k))), hero: {...g.H, face: faceTo(g.H, LAUGHER(g)), pose: {mood: 'surprised', look: at3(LAUGHER(g), 0.92 * T)}}, other: NOBODY(g), more: [laugher(g, 1, {speak: 0.8}, sh), ...lookers(g, 0, 'laugh')]} }},
  // and it goes quiet: the lens comes round to his own face
  {dur: 2.4, glide: true, caption: 'sp.laugh.turn.3', at: (k, g) => { const T = tallOf(g), e = ease(k / 0.8), a = eye(g, 1.0, 0.48, 1.02, LAUGHER(g), 0.84 * T, 52), p = spot(g, 1.0, 1.12), l = spot(g, 0.06, 0.02); return {thing: paper(g, 1 - 0.25 * e), cam: {x: mix(a.x, p.x, e), y: mix(a.y, 0.98 * T, e), z: mix(a.z, p.z, e), lx: mix(a.lx, l.x, e), ly: mix(a.ly, 0.84 * T, e), lz: mix(a.lz, l.z, e), fov: g.tall ? mix(52, 54, e) : mix(37, 40, e)}, hero: {...g.H, face: faceTo(g.H, LAUGHER(g)), pose: {mood: 'worried', look: at3(LAUGHER(g), 0.92 * T)}}, other: NOBODY(g), more: [laugher(g, 1 - 0.25 * e, {mood: 'smile', joy: 0.2}), ...lookers(g, 1, 'neutral')]} }},
]

/* ── his box, and a friend with two empty hands (the-box) ── */
export const PAL = (g: Geo): V => spot(g, 1.12, 0.04)
export const boxAt = (g: Geo, y = 0.6, out = 0.27) => hand(g.H, faceTo(g.H, PAL(g)), out, 0, y * tallOf(g))
export const boxHeld = (g: Geo, y = 0.6, out = 0.27): FilmPose => { const f = faceTo(g.H, PAL(g)), T = tallOf(g); return {handR: hand(g.H, f, out, 0.13, y * T - 0.03), handL: hand(g.H, f, out, -0.13, y * T - 0.03), grip: 0.4} }
export const pal = (g: Geo, pose: FilmPose): FilmActor => { const p = PAL(g); return {...p, face: faceTo(p, g.H), pose: {mood: 'warm', ...pose}} }
export const emptyHands = (g: Geo, k: number): FilmPose => { const p = PAL(g), f = faceTo(p, g.H), T = tallOf(g); return {handR: hand(p, f, mix(0.12, 0.25, k), 0.17, mix(0.46, 0.6, k) * T), handL: hand(p, f, mix(0.12, 0.25, k), -0.17, mix(0.46, 0.6, k) * T), palm: true} }
const BOX: readonly Shot[] = [
  {dur: 2.5, glide: true, caption: 'sp.box.turn.1', at: (k, g) => { const b = boxAt(g); return {thing: {id: 'box', up: 0, at: b}, cam: eye(g, mix(1.2, 1.05, ease(k)), 0.6, 1.05, spot(g, 0.7, 0.05), 0.76 * tallOf(g), 58), hero: {...g.H, face: faceTo(g.H, PAL(g)), pose: {mood: 'smile', look: k < 0.5 ? b : at3(PAL(g), 0.92 * tallOf(g)), ...boxHeld(g)}}, other: pal(g, {mood: 'smile', bend: 0.22 * ease(k / 0.4), look: b})} }},
  {dur: 2.7, glide: true, caption: 'sp.box.turn.2', at: (k, g) => { const T = tallOf(g), e = ease(k), up = ease((k - 0.12) / 0.3), b = boxAt(g); return {thing: {id: 'box', up: 0, at: b}, cam: eye(g, mix(1.05, 0.92, e), mix(0.6, 0.54, e), 1.04, spot(g, mix(0.7, 0.95, e), 0.05), mix(0.76, 0.8, e) * T, mix(58, 54, e)), hero: {...g.H, face: faceTo(g.H, PAL(g)), pose: {mood: up > 0.6 ? 'worried' : 'smile', look: at3(PAL(g), 0.7 * T), ...boxHeld(g)}}, other: pal(g, {mood: up > 0.3 ? 'worried' : 'warm', bend: 0.1, lookDown: 0.2, look: at3(spot(g, 0.82, 0.04), 0.6 * T), ...emptyHands(g, up)})} }},
]

/* ── still short, and a hat comes forward over the heads (too-dear) ── */
export const ROW = [[1.05, 0.3], [1.5, -0.42], [2.0, 0.74], [2.35, 0.04], [2.9, 0.9], [3.0, -0.62]] as const
export const crowdOf = (g: Geo, hat: V & {y: number}, near: number, mood: FilmPose['mood'] = 'warm'): More[] => ROW.map(([d, a], i) => { const p = spot(g, d, a), n = Math.hypot(hat.x - p.x, hat.z - p.z), up = Math.max(0, 1 - n / 0.75) * near
  return {who: `pal:${i}`, ...p, face: faceTo(p, g.H), pose: {mood, look: n < 1.2 ? hat : at3(g.H, 0.92 * tallOf(g)), handR: up > 0.12 ? at3({x: mix(p.x, hat.x, Math.min(1, up * 1.6)), z: mix(p.z, hat.z, Math.min(1, up * 1.6))}, hat.y - 0.06) : null, grip: 0.3}} })
/** where the hat is on its way, `k` 0 the last row … 1 over the first of them */
export const hatWay = (g: Geo, k: number) => { const q = Math.min(0.999, Math.max(0, k)) * 4, i = Math.floor(q), e = ease(q - i), A = [ROW[4], ROW[3], ROW[2], ROW[1], ROW[0]] as const, p = A[i]!, n = A[i + 1]!; return at3(spot(g, mix(p[0], n[0], e) - 0.12, mix(p[1], n[1], e) * 0.6), tallOf(g) * (1.13 + 0.05 * Math.sin(Math.PI * e))) }
export const hatful = (at: {x: number; y: number; z: number}) => ({id: 'hatful' as const, up: 0, at})
const his = (g: Geo): FilmPose => ({handR: hand(g.H, Math.atan2(g.d.x, g.d.z), 0.24, 0.05, 0.62 * tallOf(g)), palm: true})
const HATFUL: readonly Shot[] = [
  {dur: 2, glide: true, cue: 'coins', caption: 'sp.hatful.turn.1', at: (k, g) => { const h = hatWay(g, 0), f = Math.atan2(g.d.x, g.d.z); return {thing: hatful(h), cam: eye(g, mix(1.35, 1.25, ease(k)), 0.5, 1.02, spot(g, 0.9, 0.05), 0.84 * tallOf(g), 60), hero: {...g.H, face: f, pose: {mood: 'worried', look: his(g).handR!, bend: 0.1, ...his(g)}}, other: NOBODY(g), more: crowdOf(g, h, 1)} }},
  {dur: 2.8, glide: true, caption: 'sp.hatful.turn.2', marks: [{at: 0.7, cue: 'coins'}, {at: 1.9, cue: 'coins'}], at: (k, g) => { const h = hatWay(g, ease(k) * 0.8), T = tallOf(g), e = ease(k / 0.35); return {thing: hatful(h), cam: eye(g, mix(1.25, 1.15, ease(k)), 0.5, mix(1.02, 0.94, e), spot(g, mix(0.9, 1.7, e), 0.05), mix(0.84, 1.02, e) * T, 60), hero: {...g.H, face: Math.atan2(g.d.x, g.d.z), pose: {mood: 'surprised', look: h, ...(k < 0.5 ? his(g) : {})}}, other: NOBODY(g), more: crowdOf(g, h, 1)} }},
  {dur: 2.4, glide: true, caption: 'sp.hatful.turn.3', marks: [{at: 0.6, cue: 'coins'}], at: (k, g) => { const h = hatWay(g, mix(0.8, 1, ease(k / 0.5))), T = tallOf(g); return {thing: hatful(h), cam: eye(g, mix(1.15, 1.05, ease(k)), 0.5, 0.94, spot(g, mix(1.7, 1.35, ease(k)), 0.05), mix(1.02, 0.98, ease(k)) * T, 60), hero: {...g.H, face: Math.atan2(g.d.x, g.d.z), pose: {mood: 'surprised', look: k < 0.55 ? h : at3(spot(g, 2.4, mix(-0.5, 0.5, ease((k - 0.55) / 0.4))), 0.92 * T)}}, other: NOBODY(g), more: crowdOf(g, h, 1)} }},
]
/* ── the shirt of the season, his size, and what he has in his hand (f03-window) ── */
export const SELLER = (g: Geo): V => spot(g, 1.35, 0.02)
/** by its shoulders: `up` 0 at his belt … 1 for him to see */
export const showsIt = (g: Geo, up: number): FilmPose => { const p = SELLER(g), f = faceTo(p, g.H), y = mix(0.9, 1.14, up); return {handR: hand(p, f, 0.3, 0.21, y), handL: hand(p, f, 0.3, -0.21, y), grip: 0.8} }
export const CRATE = (g: Geo): V => spot(g, 0.95, 0.62)
export const crateAt = (g: Geo) => ({id: 'box' as const, up: 0, at: at3(CRATE(g), 0.09)})
export const inPalm = (g: Geo) => hand(g.H, faceTo(g.H, SELLER(g)), 0.26, 0.08, 0.62 * tallOf(g))
export const coinAt = (c: {x: number; y: number; z: number}) => ({id: 'coin' as const, up: 0, at: {...c, y: c.y + 0.035}})
const SIZE: readonly Shot[] = [
  {dur: 2.5, glide: true, cue: 'page', caption: 'sp.size.turn.1', at: (k, g) => { const up = ease((k - 0.08) / 0.45), p = SELLER(g), T = tallOf(g); return {thing: {id: 'kit', up: 0, of: 'other', also: crateAt(g)}, cam: eye(g, mix(1.45, 1.25, ease(k)), 0.52, 1.06, p, 1.16, 58), hero: {...g.H, face: faceTo(g.H, p), pose: {mood: up > 0.5 ? 'surprised' : 'neutral', joy: 0.5 * up, look: at3(p, mix(0.9, 1.2, up))}}, other: {...p, face: faceTo(p, g.H), pose: {mood: 'warm', look: at3(g.H, 0.9 * T), ...showsIt(g, up)}}} }},
  {dur: 2.6, glide: true, caption: 'sp.size.turn.2', marks: [{at: 0.5, cue: 'coins'}], at: (k, g) => { const p = SELLER(g), T = tallOf(g), e = ease(k), c = inPalm(g), low = ease((k - 0.1) / 0.3); return {thing: {id: 'kit', up: 0, of: 'other', also: {...crateAt(g), also: coinAt(c)}}, cam: eye(g, mix(1.25, 1.02, e), mix(0.52, 0.62, e), mix(1.06, 1.14, e), spot(g, mix(1.35, 0.75, e), 0.03), mix(1.16, 0.95, e), 58), hero: {...g.H, face: faceTo(g.H, p), pose: {mood: low > 0.5 ? 'worried' : 'surprised', bend: 0.1 * low, look: k > 0.2 && k < 0.75 ? c : at3(p, 1.2), handR: c, palm: true}}, other: {...p, face: faceTo(p, g.H), pose: {mood: 'warm', look: k > 0.4 ? c : at3(g.H, 0.9 * T), ...showsIt(g, 1)}}} }},
]

/* ── the whistle, everybody at once, and he is not where he was (f04-round) ── */
/** who, how far to his side as he passes and where he comes to a stop, from where, how fast, and how deep */
const RUSH = [['man:0', 0.95, 0.72, -2.4, 3.3, 3.2], ['pal:0', -0.85, -1.05, -2.9, 3.6, 3.3], ['man:3', -1.5, -1.6, -2.2, 3.1, 3.5], ['man:1', 1.65, 1.25, -3.6, 3.5, 3.6], ['pal:1', 0.8, 0.26, -5.2, 3.7, 3.4], ['man:2', -0.9, -0.16, -5.8, 3.4, 3.7], ['pal:2', -1.0, -0.6, -6.6, 3.6, 3.3]] as const
export const KEEPS_ORDER = (g: Geo): V => spot(g, 2.1, 1.05)
/** where Dad is, `sec` into it: a hand's length away, then a back among backs */
export const DAD_GOES = (g: Geo, sec: number): V => { const q = Math.max(0, sec - 0.7); return spot(g, 0.85 + Math.min(3.65, 1.7 * q), -0.42 + Math.min(0.05, 0.03 * q)) }
/** everybody else, all of them one way; the man at the gate is the only one who stands */
/** (glad only when there is something to be glad of: `won.up`, the match just played was his club's) */
export const rushes = (g: Geo, sec: number, glad = !!g.won?.up): More[] => [...RUSH.map(([who, a, to, d, v, D], i) => { const at = d + v * sec, in1 = at >= D, q = ease((Math.min(at, D) - 0.6) / (D - 0.6)), p = spot(g, Math.min(at, D), mix(a, to, q))
  return {who, ...p, face: Math.atan2(g.d.x, g.d.z) + (in1 ? 0.12 * Math.sin(sec * 1.7 + i) : 0), pose: {mood: glad ? 'smile' as const : 'neutral' as const, joy: glad ? 0.9 : 0, speed: in1 ? 0 : v, speak: glad ? 0.5 : 0, handR: glad && in1 && i % 3 === 0 ? at3(add(p, g.d, 0.1), 1.95 + 0.06 * Math.sin(sec * 9 + i)) : null, look: at3(spot(g, Math.min(at, D) + 5, to), 1.6)}} }),
  {who: 'steward', ...KEEPS_ORDER(g), face: faceTo(KEEPS_ORDER(g), g.H), pose: {mood: 'neutral', look: at3(spot(g, 1, -0.5), 1.4)}}]
const goes = (g: Geo, sec: number): FilmActor => ({...DAD_GOES(g, sec), face: Math.atan2(g.d.x, g.d.z), pose: {mood: g.won?.up ? 'smile' : 'neutral', joy: g.won?.up ? 0.6 : 0, speed: sec > 0.7 && sec < 2.85 ? 1.7 : 0, look: at3(spot(g, 8, 0), 1.6)}})
const LOST: readonly Shot[] = [
  {dur: 2.4, glide: true, open: true, cue: 'whistle', caption: 'sp.lost.turn.1', at: (k, g) => { const s = k * 2.4, T = tallOf(g); return {cam: eye(g, mix(1.7, 1.5, ease(k)), 0.4, 1.12, spot(g, 2, -0.2), 1.05, 60), hero: {...g.H, face: Math.atan2(g.d.x, g.d.z), pose: {mood: 'surprised', look: at3(DAD_GOES(g, s), 1.5), handR: s < 0.8 ? hand(g.H, faceTo(g.H, DAD_GOES(g, 0)), 0.3, 0, 0.72 * T) : null}}, other: goes(g, s), more: rushes(g, s)} }},
  {dur: 2.4, glide: true, open: true, caption: 'sp.lost.turn.2', at: (k, g) => { const s = 2.4 + k * 2.4, e = ease(k / 0.85), T = tallOf(g), a = eye(g, 1.5, 0.4, 1.12, spot(g, 2, -0.2), 1.05, 60), p = spot(g, 0.95, 1.2), l = spot(g, 0.02, 0), sw = 0.9 * Math.sin(k * 5.2); return {cam: {x: mix(a.x, p.x, e), y: mix(a.y, 0.98 * T, e), z: mix(a.z, p.z, e), lx: mix(a.lx, l.x, ease(k / 0.5)), ly: mix(a.ly, 0.84 * T, e), lz: mix(a.lz, l.z, ease(k / 0.5)), fov: g.tall ? mix(60, 56, e) : mix(45, 41, e)}, hero: {...g.H, face: Math.atan2(g.d.x, g.d.z) + 0.5 * sw, pose: {mood: 'worried', look: at3(spot(g, 2, -1.8 * sw), 1.45)}}, other: goes(g, s), more: rushes(g, s)} }},
  {dur: 2.2, glide: true, open: true, caption: 'sp.lost.turn.3', at: (k, g) => { const s = 4.8 + k * 2.2, e = ease(k), T = tallOf(g), a = spot(g, 0.95, 1.2), p = spot(g, -1.75, 0.75), l = spot(g, mix(0.02, 1.4, ease((k - 0.42) / 0.58)), 0.1 * e); return {cam: {x: mix(a.x, p.x, e) + g.a.x * 0.7 * Math.sin(Math.PI * e), y: mix(0.98, 1.3, e) * T, z: mix(a.z, p.z, e) + g.a.z * 0.7 * Math.sin(Math.PI * e), lx: l.x, ly: mix(0.84, 0.74, e) * T, lz: l.z, fov: g.tall ? mix(56, 60, e) : mix(41, 45, e)}, hero: {...g.H, face: Math.atan2(g.d.x, g.d.z) - 0.2, pose: {mood: 'worried', lookDown: 0, look: at3(spot(g, 3, -0.6), 1.3)}}, other: goes(g, s), more: rushes(g, s)} }},
]
/* ── one ticket, and a hand that goes past him with it (the-street-empties; story/first-day.ts) ── */
export const GIVES = (g: Geo): V => spot(g, 1.3, -0.3)
export const TAKES = (g: Geo): V => spot(g, 1.62, 0.72)
/** the ticket: `out` 0 in Dad's pocket … 1 held out over the boy's head height; `past` 0 toward the boy … 1 at the neighbour's hand; `kept` 1 is at the neighbour's own chest */
export const ticketGoes = (g: Geo, out: number, past = 0, kept = 0) => { const D = GIVES(g), N = TAKES(g), pocket = hand(D, faceTo(D, g.H), 0.17, 0.17, 0.86), his = at3(add(D, dirTo(D, g.H), 0.46), 1.16), mid = at3(add(D, dirTo(D, N), 0.5), 1.2), own = at3(add(N, dirTo(N, D), 0.26), 1.2)
  const p = (a: typeof his, b: typeof his, e: number, arc = 0) => ({x: mix(a.x, b.x, e), y: mix(a.y, b.y, e) + arc * Math.sin(Math.PI * e), z: mix(a.z, b.z, e)}); return p(p(p(pocket, his, out, 0.06), mid, past, 0.05), own, kept) }
const dirTo = (a: V, b: V): V => { const x = b.x - a.x, z = b.z - a.z, l = Math.hypot(x, z) || 1; return {x: x / l, z: z / l} }
export const gives = (g: Geo, out: number, past: number, pose: FilmPose = {}): FilmActor => { const D = GIVES(g), T = ticketGoes(g, out, past); return {...D, face: turned(faceTo(D, g.H), faceTo(D, TAKES(g)), 0.75 * past), pose: {mood: 'neutral', look: out > 0.4 ? T : at3(g.H, 0.95 * tallOf(g)), handR: T, grip: 0.8, bend: 0.1 * out * (1 - past), ...pose}} }
export const takes = (g: Geo, reach: number, kept: number, pose: FilmPose = {}): More => { const N = TAKES(g), D = GIVES(g), T = ticketGoes(g, 1, 1, kept), f = turned(faceTo(N, g.H), faceTo(N, D), 0.8), rest = hand(N, f, 0.16, 0.24, 0.84); return {who: 'neighbour', ...N, face: f, pose: {mood: 'surprised', look: reach > 0.3 ? T : at3(D, 1.55), handR: at3({x: mix(rest.x, T.x, reach), z: mix(rest.z, T.z, reach)}, mix(rest.y, T.y, reach)), grip: 0.7 * reach, ...pose}} }
const awayCam = (g: Geo, e: number) => { const l = spot(g, 1.35, mix(0.04, 0.2, e)); return eye(g, mix(1.35, 1.6, e), mix(0.78, 0.74, e), mix(1.12, 1.16, e), l, mix(1.16, 1.2, e), 60) }
const AWAY: readonly Shot[] = [
  // it comes out of his pocket and toward the boy, who is sure of it
  {dur: 2.8, glide: true, cue: 'page', caption: 'sp.empty.turn.1', at: (k, g) => { const out = ease((k - 0.12) / 0.55)
    return {thing: {id: 'ticket', up: 0, at: ticketGoes(g, out)}, cam: awayCam(g, 0.2 * ease(k)), hero: {...g.H, face: faceTo(g.H, GIVES(g)), pose: {mood: out > 0.6 ? 'surprised' : 'neutral', joy: 0.5 * out, look: out > 0.4 ? ticketGoes(g, out) : at3(GIVES(g), 1.6)}}, other: gives(g, out, 0), more: [takes(g, 0, 0, {mood: 'warm'})]} }},
  // and goes on, past him
  {dur: 2.9, glide: true, caption: 'sp.empty.turn.2', at: (k, g) => { const past = ease((k - 0.08) / 0.36), reach = ease((k - 0.3) / 0.22), kept = ease((k - 0.62) / 0.24), let_ = kept > 0.02, T = ticketGoes(g, 1, past, kept), D = GIVES(g), h = hand(D, faceTo(D, g.H), 0.16, 0.26, 0.84), e = ease((k - 0.64) / 0.26), m = ticketGoes(g, 1, 1)
    return {thing: {id: 'ticket', up: 0, at: T}, cam: awayCam(g, mix(0.2, 1, ease(k / 0.7))), hero: {...g.H, face: turned(faceTo(g.H, D), faceTo(g.H, TAKES(g)), 0.5 * past * (1 - e)), pose: {mood: 'surprised', look: let_ ? at3(D, 1.6) : T}}, other: {...gives(g, 1, past, let_ ? {mood: 'warm', look: at3(g.H, 0.95 * tallOf(g)), handR: {x: mix(m.x, h.x, e), y: mix(m.y, h.y, e), z: mix(m.z, h.z, e)}, grip: 0.3} : {}), face: turned(faceTo(D, g.H), faceTo(D, TAKES(g)), 0.75 * past * (1 - e))}, more: [takes(g, reach, kept)]} }},
]

export const YOUNG_SHOTS: Readonly<Record<YoungTurnId, Film>> = {
  'turn-bank': {with: 'kiosk', after: null, shots: flow(BANK)}, 'turn-coats': {with: null, after: null, shots: flow(COATS)}, 'turn-laugh': {with: null, after: null, shots: flow(LAUGH)},
  'turn-box': {with: 'mate', after: null, shots: flow(BOX)}, 'turn-hatful': {with: null, after: null, shots: flow(HATFUL)},
  'turn-size': {with: 'kiosk', after: null, shots: flow(SIZE)}, 'turn-lost': {with: 'dad', after: null, shots: flow(LOST)},
  'turn-away': {with: 'dad', after: null, shots: flow(AWAY)},
}
