/**
 * LIFE · the hood — THE CLOSE-UPS THAT ARE THINGS: a goal rebuilt on a slate or with what stands on the table, orders at a
 * hatch, a plan of cards, a scarf's knot, crates off a van, a name on a line, a first kit, a glass case. The things are
 * real (`sprites.ts`, THE WORKER's props) or painted (`ground.ts`); the rules, hit areas and flags stay in the act's own file.
 */
import {CREST, EXHIBIT, lastShirt, rackAt, SIGN, signY, sketchHome, slotAt, type Crest, type CrestId, type Exhibit, type Guarantee} from '../arcs'
import {crateBeat, CRATES, crateWage, cuffAt, CUFFS, GIVE, REBUILD, type Crates, type Cuffs, type Give, type PieceKind, type Rebuild} from '../bible'
import {boardWord as bw} from '../board-words'
import {SCARF, type Scarf} from '../cards'
import {squashed} from '../juice'
import {COUNTER, MOSAIC, nextGust, type Counter, type Mosaic} from '../paths'
import {chalkArrow, closing, clubOf, COATS, concrete, foot, lettering, photo, place, plank, scribble, shirt} from './ground'
import type {Scene} from './index'
import {ease, holds, pen, reach} from './kit'
import {LOOK} from './look'
import {alpha, beacon, disc, hash, lin, mix, noShadow, paper, rad, rr, shade, tabletop, TAU, texture, vignette, wood, type G} from './paint'
import {bodyAt, closeUp, prop, sprite, type SpriteId} from './sprites'

const FULL = 720 / 900, TALL = 720 / 972

/** THE GOAL, AGAIN: on a school slate with magnets, or on a café table with a salt, a glass and two cups; then the toast */
const STAND_IN: Readonly<Record<PieceKind, SpriteId>> = {scorer: 'bottles', defender: 'salt', keeper: 'cup', ball: 'ball'}
function piece(g: G, W: number, x: number, y: number, k: PieceKind, table: boolean, club: string, ghost = false): void {
  if (k === 'ball') { if (!ghost) foot(g, x, y + W * 0.03, W * 0.045); sprite(g, 'ball', x, y + W * 0.036, {h: W * 0.072, alpha: ghost ? 0.5 : 1}); return }
  if (table) { foot(g, x, y + W * 0.075, W * 0.09); sprite(g, k === 'scorer' ? 'cup2' : STAND_IN[k], x, y + W * 0.08, {h: W * (k === 'defender' ? 0.21 : 0.17), tint: k === 'scorer' ? club : undefined}); return }
  const c = k === 'scorer' ? club : k === 'defender' ? LOOK.paper : LOOK.steel
  shade(g, 10, 6, 0.6); disc(g, x, y, W * 0.052, c); noShadow(g); g.fillStyle = rad(g, x - W * 0.018, y - W * 0.022, 0, W * 0.055, [[0, alpha(LOOK.white, 0.6)], [1, alpha(LOOK.white, 0)]]); g.fill()
  lettering(g, bw(`hood.board.piece.${k}.mark`), x, y + 3, W * 0.052, k === 'defender' ? LOOK.inkDark : LOOK.white, W * 0.08)
}
export const rebuildScene: Scene = {aspect: FULL, draw(g, W, H, st, ink, now, fx) {
  const s = st as unknown as Rebuild, table = s.act === 'cup-table', club = clubOf(ink)
  if (table) tabletop(g, W, H, {lamp: {x: 0.5, y: 0.3}}); else {
    wood(g, -20, -20, W + 40, H + 40, {base: LOOK.wood, dark: LOOK.woodDark, light: LOOK.woodLight}); shade(g, 20, 8, 0.6); rr(g, W * 0.03, H * 0.07, W * 0.94, H * 0.8, 10); g.fillStyle = lin(g, 0, 0, W, H, [[0, LOOK.grassDark], [1, mix(LOOK.grassDark, LOOK.night, 0.6)]]); g.fill(); noShadow(g)
    for (let k = 0; k < 7; k++) { g.save(); g.translate(W * hash(k * 5), H * (0.15 + 0.65 * hash(k * 5 + 1))); g.rotate(hash(k) - 0.5); g.fillStyle = alpha(LOOK.paper, 0.035); g.fillRect(-W * 0.3, -24, W * 0.6, 48); g.restore() }
  }
  // the goal, its net and the argument's line, in chalk
  const chalk = table ? LOOK.paper : LOOK.paper; g.strokeStyle = alpha(chalk, 0.28); g.lineWidth = 2
  for (let i = 1; i < 12; i++) { g.beginPath(); g.moveTo(W * (0.3 + i * 0.4 / 12), H * 0.12); g.lineTo(W * (0.3 + i * 0.4 / 12), H * 0.22); g.stroke() } for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(W * 0.3, H * (0.12 + i * 0.025)); g.lineTo(W * 0.7, H * (0.12 + i * 0.025)); g.stroke() }
  g.strokeStyle = alpha(chalk, 0.92); g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.moveTo(W * 0.3, H * 0.22); g.lineTo(W * 0.3, H * 0.12); g.lineTo(W * 0.7, H * 0.12); g.lineTo(W * 0.7, H * 0.22); g.stroke()
  g.lineWidth = 4; g.globalAlpha = 0.6; g.beginPath(); g.moveTo(W * 0.08, H * 0.22); g.lineTo(W * 0.92, H * 0.22); g.moveTo(W * 0.18, H * 0.22); g.lineTo(W * 0.18, H * 0.46); g.lineTo(W * 0.82, H * 0.46); g.lineTo(W * 0.82, H * 0.22); g.stroke(); g.beginPath(); g.arc(W * 0.5, H * 0.46, W * 0.12, 0, Math.PI); g.stroke(); g.globalAlpha = 1
  if (s.phase === 'toast') {
    const gx = 0.5 + s.glass, hot = Math.abs(s.glass) <= REBUILD.clinkWin
    closing(g, W * 0.5, H * 0.6, W * 0.13, Math.min(1, Math.abs(s.glass) * 2.4), hot, ink)
    sprite(g, 'cup', W * 0.36, H * 0.69, {h: W * 0.3, tint: club, rot: hot ? 0.12 : 0}); sprite(g, 'cup2', W * (gx + 0.14), H * 0.69, {h: W * 0.3, rot: hot ? -0.12 : 0}); vignette(g, W, H, 0.4); return
  }
  if (s.phase === 'look') for (const q of s.pieces) { const r = W * (q.k === 'ball' ? 0.05 : 0.082) * (fx.reduced ? 1 : 1 + 0.08 * Math.sin(s.pt * 5)); g.strokeStyle = LOOK.paper; g.lineWidth = 5; g.setLineDash([12, 9]); g.beginPath(); g.arc(W * q.home.x, H * q.home.y, r, 0, TAU); g.stroke(); g.setLineDash([]) }
  s.pieces.forEach((q, k) => squashed(g, W * q.p.x, H * q.p.y, k === s.held ? fx.pop : 0, fx.reduced, () => piece(g, W, W * q.p.x, H * q.p.y, q.k, table, club)))
  vignette(g, W, H, 0.4)
}}

/** LATE SHIFT: orders at the hatch, three trays: a coffee, the papers, the cold cans */
function goods(g: G, k: number, x: number, y: number, h: number, tint?: string): void {
  if (k === 0) sprite(g, 'cup', x, y + h * 0.5, {h, tint}); else if (k === 1) prop(g, 'propNewspaper', x, y, h * 1.05, -0.08); else sprite(g, 'cans', x, y + h * 0.45, {h: h * 0.9, tint})
}
export const shiftScene: Scene = {aspect: TALL, draw(g, W, H, st, ink, now, fx) {
  const s = st as unknown as Counter, club = clubOf(ink); place(g, W, H, fx, 0.5)
  wood(g, -20, H * 0.6, W + 40, H * 0.42, {base: LOOK.wood, dark: LOOK.woodDark, light: LOOK.woodLight})
  g.fillStyle = alpha(LOOK.shadow, 0.4); g.fillRect(-20, H * 0.6, W + 40, 14)
  // the rail the orders hang on
  g.fillStyle = lin(g, 0, H * 0.055, 0, H * 0.085, [[0, LOOK.steelHi], [1, LOOK.steelDark]]); g.fillRect(-20, H * 0.055, W + 40, H * 0.026)
  for (let j = Math.min(s.slips.length - 1, s.at + 4); j > s.at; j--) { const x = W * (0.5 + (j - s.at) * (j % 2 ? 0.17 : -0.17) * Math.ceil((j - s.at) / 2)); paper(g, x, H * 0.15, W * 0.15, H * 0.13, {rot: (hash(j) - 0.5) * 0.12, color: j >= COUNTER.slips ? LOOK.paperShade : LOOK.paper}); goods(g, s.slips[j]!, x, H * 0.155, W * 0.075) }
  COUNTER.trays.forEach((x, i) => {
    const on = !!s.held && Math.abs(s.held.x - x) < 0.13 && s.held.y > COUNTER.trayY - 0.15
    shade(g, 20, 10, 0.6); rr(g, W * (x - 0.137), H * 0.655, W * 0.274, H * 0.24, 18); g.fillStyle = lin(g, 0, H * 0.655, 0, H * 0.9, [[0, on ? club : LOOK.steelDark], [1, LOOK.night]]); g.fill(); noShadow(g); g.strokeStyle = on ? LOOK.white : LOOK.steelHi; g.lineWidth = on ? 7 : 4; g.stroke()
    goods(g, i, W * x, H * 0.77, W * 0.17)
  })
  if (s.done) return
  // the order in front of him hangs on its string until he takes it down
  if (!s.held) { const q = COUNTER.slipAt; g.strokeStyle = LOOK.dust; g.lineWidth = 4; g.beginPath(); g.moveTo(W * q.x, H * 0.07); g.lineTo(W * q.x, H * q.y - H * 0.06); g.stroke() }
  const p = s.held ?? COUNTER.slipAt, sway = s.held || fx.reduced ? 0 : Math.sin(now * 2.2) * 0.025
  squashed(g, W * p.x, H * p.y, s.held ? fx.pop : 0, fx.reduced, () => { paper(g, W * p.x, H * p.y + W * 0.05, W * 0.36, H * 0.25, {rot: sway, lift: s.held ? 1 : 0.4}); g.save(); g.translate(W * p.x, H * p.y + W * 0.05); g.rotate(sway); g.fillStyle = club; g.fillRect(-W * 0.18, -H * 0.125, W * 0.36, 12); scribble(g, -W * 0.13, H * 0.09, W * 0.26, 1, H * 0.03, LOOK.inkBlue, s.at); goods(g, s.slips[s.at]!, 0, -H * 0.012, W * 0.2); g.restore() })
}}

/** THE MOSAIC: the plan on a clipboard, the block of cards held over sixteen heads; the wind turns one back */
export const mosaicScene: Scene = {aspect: TALL, draw(g, W, H, st, ink, now, fx) {
  const s = st as unknown as Mosaic, club = clubOf(ink); place(g, W, H, fx, 0.66, LOOK.concreteDark)
  g.fillStyle = lin(g, 0, H * 0.36, 0, H, [[0, LOOK.concreteDark], [1, LOOK.night]]); g.fillRect(-20, H * 0.345, W + 40, H * 0.67)
  // the plan, pinned to its board, and the hand that holds it up beside him
  const plan = () => { shade(g, 22, 10, 0.6); rr(g, W * 0.3, H * 0.085, W * 0.4, H * 0.255, 14); g.fillStyle = LOOK.wood; g.fill(); noShadow(g); paper(g, W * 0.5, H * 0.222, W * 0.35, H * 0.215); rr(g, W * 0.42, H * 0.072, W * 0.16, H * 0.03, 8); g.fillStyle = LOOK.steelHi; g.fill()
    s.plan.forEach((v, j) => card(W * (0.401 + (j % 4) * 0.066), H * (0.153 + Math.floor(j / 4) * 0.046), W * 0.061, H * 0.042, v)) }
  const card = (x: number, y: number, w: number, h: number, on: boolean, turn = 1) => { g.save(); g.translate(x, y); g.scale(Math.max(0.08, Math.abs(turn)), 1); g.fillStyle = lin(g, -w / 2, -h / 2, w / 2, h / 2, on ? [[0, mix(club, LOOK.white, 0.16)], [1, mix(club, LOOK.shadow, 0.2)]] : [[0, LOOK.white], [1, LOOK.paperShade]]); rr(g, -w / 2, -h / 2, w, h, w * 0.05); g.fill(); g.restore() }
  holds(g, 'pinch', W * 0.325, H * 0.225, H * 0.3, 1.2, plan, {sleeve: club})
  // what still differs from the plan is felt, not marked; a card the wind took flutters
  s.now.forEach((v, j) => {
    const c = j % 4, r = Math.floor(j / 4), x = W * (0.185 + c * 0.21), y = H * (0.435 + r * 0.155), gust = j === s.gusted ? Math.max(0, 1 - (s.t - s.gustAt) / 0.9) : 0
    // he looks over his card, his fingers round its two sides
    const who = (['f-teen', 'f-man', 'f-mum', 'f-old'] as const)[(j * 7 + r) % 4]!, up = closeUp(who, x, y - H * 0.028, H * 0.052); sprite(g, who, up.x, up.y, {h: up.h, tint: COATS[j % 6]!})
    shade(g, 12, 8, 0.5); card(x, y + H * 0.014, W * 0.196, H * 0.1, v, fx.reduced ? 1 : Math.cos(gust * TAU * 1.5)); noShadow(g)
    for (const m of [-1, 1]) for (let q = 0; q < 3; q++) { g.fillStyle = q % 2 ? LOOK.skinShade : LOOK.skin; rr(g, x + m * W * 0.09 - W * 0.012, y + H * (0.02 + q * 0.008), W * 0.024, H * 0.0074, 6); g.fill() }
    if (gust > 0) { g.globalAlpha = gust; g.strokeStyle = ink.accent; g.lineWidth = 8; rr(g, x - W * 0.098, y - H * 0.036, W * 0.196, H * 0.1, 8); g.stroke(); g.globalAlpha = 1 }
  })
  const soon = Math.max(0, 1 - (nextGust(s) - s.t) / 1.5)
  if (soon > 0 && !s.done) { g.strokeStyle = alpha(LOOK.paper, soon * 0.7); g.lineWidth = 5; g.lineCap = 'round'; for (let k = 0; k < 7; k++) { const x = W * (((fx.reduced ? 0 : s.t * 0.9) + k * 0.19) % 1.2 - 0.1), y = H * (0.06 + k * 0.045); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + W * 0.08, y - 10, x + W * 0.17, y + 4); g.stroke() } }
  void MOSAIC; concrete(g, W, H, 0.12)
}}

/** LOST SCARF: his own hands' work: the loop round the knot, then the pull; then the boy on the stairs */
// (bars from edge to edge, like the one he has round his neck in the street: it had white patches down the middle, 30.12.2026)
export function knit(g: G, path: () => void, w: number, club: string): void {
  g.lineCap = 'butt'; g.lineJoin = 'round'; shade(g, 18, 10, 0.55); path(); g.lineWidth = w; g.strokeStyle = club; g.stroke(); noShadow(g)
  path(); g.lineWidth = w; g.strokeStyle = LOOK.paper; g.setLineDash([w * 0.5, w * 0.5]); g.stroke(); g.setLineDash([])
  // it is round and soft: its edges go into the shade, its middle takes the light, the stitch runs across
  path(); g.lineWidth = w; g.strokeStyle = alpha(LOOK.shadow, 0.2); g.setLineDash([3, 5]); g.stroke(); g.setLineDash([])
  path(); g.lineWidth = w; g.strokeStyle = alpha(LOOK.shadow, 0.16); g.stroke(); path(); g.lineWidth = w * 0.76; g.strokeStyle = alpha(LOOK.white, 0.1); g.stroke(); path(); g.lineWidth = w * 0.4; g.strokeStyle = alpha(LOOK.white, 0.1); g.stroke()
}
/** the near edge of a table across the foot of the picture: its top catches the light, its front goes dark */
function board(g: G, W: number, H: number, y: number): void {
  shade(g, 26, -12, 0.55); wood(g, -20, y, W + 40, H * 1.02 - y, {base: LOOK.wood, dark: LOOK.woodDark, light: LOOK.woodLight}); noShadow(g)
  g.fillStyle = lin(g, 0, y, 0, y + H * 0.012, [[0, alpha(LOOK.white, 0.28)], [1, alpha(LOOK.white, 0)]]); g.fillRect(-20, y, W + 40, H * 0.012)
}
export const scarfScene: Scene = {aspect: FULL, draw(g, W, H, st, ink, now, fx) {
  const s = st as unknown as Scarf, club = clubOf(ink), kid = s.phase === 'kid', cx = W * SCARF.c.x, cy = H * SCARF.c.y, k = Math.min(1, Math.abs(s.ang) / SCARF.loop)
  place(g, W, H, fx, 0.45)
  const ny = cy - H * 0.13, stand = closeUp(kid ? 'f-boy' : 'n-me', cx, ny, H * (kid ? 0.28 : 0.3)); sprite(g, kid ? 'f-boy' : 'n-me', stand.x, stand.y, {h: stand.h, tint: LOOK.coat3})
  // the light falls off below the knot, so the hands' work is what is lit
  g.fillStyle = lin(g, 0, cy + H * 0.12, 0, H * 0.98, [[0, alpha(LOOK.night, 0)], [1, alpha(LOOK.night, 0.55)]]); g.fillRect(0, cy + H * 0.12, W, H)
  const w = W * 0.115, r = W * 0.15, bodyM = bodyAt(kid ? 'f-boy' : 'n-me', stand.x, stand.y, stand.h), wide = bodyM?.shoulderL && bodyM.shoulderR ? Math.min(W * 0.27, Math.abs(bodyM.shoulderL.x - bodyM.shoulderR.x) * 0.36) : W * 0.2
  // round his neck and no wider than it, one end down, the other in his hand
  knit(g, () => { g.beginPath(); g.moveTo(cx - wide, ny + H * 0.012); g.quadraticCurveTo(cx, ny + H * 0.075, cx + wide, ny + H * 0.012) }, w, club)
  knit(g, () => { g.beginPath(); g.moveTo(cx - wide * 0.86, ny + H * 0.02); g.quadraticCurveTo(cx - W * 0.12, cy + H * 0.04, cx - W * 0.07, H * 0.9) }, w, club)
  const edge = Math.min(H * 0.965, stand.y - H * 0.035)
  const front = () => { if (!kid) board(g, W, H, edge); else { shade(g, 26, -12, 0.55); g.fillStyle = lin(g, 0, edge, 0, H, [[0, LOOK.concrete], [0.12, LOOK.concreteDark], [1, LOOK.night]]); g.fillRect(-20, edge, W + 40, H); noShadow(g); g.fillStyle = LOOK.steelHi; g.fillRect(-20, edge - 6, W + 40, 12) } }
  // it is on him: the knot under his chin and both ends down, and no mark of the game left on his face (26.12.2026)
  if (s.done) { if (!kid || s.kid === 'tied') { knit(g, () => { g.beginPath(); g.moveTo(cx - W * 0.03, ny + H * 0.06); g.quadraticCurveTo(cx + W * 0.08, cy + H * 0.02, cx + W * 0.07, H * 0.82) }, w, club); knit(g, () => { g.beginPath(); g.moveTo(cx - W * 0.075, ny + H * 0.062); g.lineTo(cx + W * 0.055, ny + H * 0.07) }, w * 0.95, club) } front(); return }
  // from below, round, and down again: the hand never starts on his mouth
  const dir = s.ang < 0 ? -1 : 1, a = Math.PI / 2 + dir * k * TAU, ring = r * 1.18
  if (k < 1) { g.strokeStyle = alpha(LOOK.white, 0.85); g.lineWidth = 9; g.setLineDash([16, 14]); g.beginPath(); g.arc(cx, cy, ring, a, Math.PI / 2 + dir * TAU, dir < 0); g.stroke(); g.setLineDash([]) }
  if (k > 0.02) knit(g, () => { g.beginPath(); g.arc(cx, cy, r, Math.PI / 2, a, dir < 0) }, w * 0.9, club)
  if (k >= 1) { knit(g, () => { g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + W * 0.06, H * 0.86) }, w, club); chalkArrow(g, W * 0.8, cy + H * 0.17 + (fx.reduced ? 0 : Math.abs(Math.sin(now * 4)) * 16), W * 0.065, Math.PI / 2, LOOK.white) }
  else { const x = cx + Math.cos(a) * ring, y = cy + Math.sin(a) * ring; beacon(g, x, y, W * 0.05, now, LOOK.white, fx.reduced); disc(g, x, y, W * 0.035, club); g.strokeStyle = LOOK.white; g.lineWidth = 5; g.stroke() }
  // the kitchen table he stands behind: nobody is cut off in the air, and the long end lies on it
  front()
  if (kid) { const left = Math.max(0, 1 - s.kidT / SCARF.kidS); g.lineWidth = 14; g.lineCap = 'round'; g.strokeStyle = alpha(LOOK.shadow, 0.5); g.beginPath(); g.moveTo(W * 0.25, H * 0.955); g.lineTo(W * 0.75, H * 0.955); g.stroke(); g.strokeStyle = left < 0.33 ? ink.accent : LOOK.paper; g.beginPath(); g.moveTo(W * 0.25, H * 0.955); g.lineTo(W * (0.25 + 0.5 * left), H * 0.955); g.stroke() }
}}

/** CRATE SHIFT: off the van on the beat: glass to the left, gently; cans to the right. Then the foreman counts the notes into his palm */
export const cratesScene: Scene = {aspect: FULL, draw(g, W, H, st, ink, now, fx) {
  const s = st as unknown as Crates, club = clubOf(ink); place(g, W, H, fx, 0.62)
  if (s.phase === 'stack') {
    // the van itself (its open doors hung on nothing, before a shelf, 26.12.2026): it stands on the road, its box and its roof lamps over the doors
    g.fillStyle = rad(g, W * 0.5, H * 0.63, 0, W * 0.6, [[0, alpha(LOOK.night, 0.85)], [1, alpha(LOOK.night, 0)]]); g.fillRect(-20, H * 0.5, W + 40, H * 0.2)
    rr(g, W * 0.215, H * 0.028, W * 0.57, H * 0.56, 16); g.fillStyle = lin(g, 0, H * 0.028, 0, H * 0.58, [[0, LOOK.steelHi], [0.2, LOOK.steel], [1, LOOK.steelDark]]); g.fill()
    for (const x of [0.3, 0.5, 0.7]) { rr(g, W * (x - 0.03), H * 0.048, W * 0.06, H * 0.014, 4); g.fillStyle = club; g.fill() }
    // the van's open doors and its light
    rr(g, W * 0.25, H * 0.09, W * 0.5, H * 0.47, 12); g.fillStyle = lin(g, 0, H * 0.09, 0, H * 0.56, [[0, LOOK.night], [1, LOOK.steelDark]]); g.fill(); g.strokeStyle = LOOK.steelHi; g.lineWidth = 9; g.stroke()
    for (const m of [0, 1]) { g.fillStyle = lin(g, W * (m ? 0.75 : 0.08), 0, W * (m ? 0.92 : 0.25), 0, m ? [[0, LOOK.steelHi], [1, LOOK.steel]] : [[0, LOOK.steel], [1, LOOK.steelHi]]); g.beginPath(); const x0 = m ? 0.755 : 0.245, x1 = m ? 0.93 : 0.07; g.moveTo(W * x0, H * 0.09); g.lineTo(W * x1, H * 0.13); g.lineTo(W * x1, H * 0.61); g.lineTo(W * x0, H * 0.56); g.fill() }
    g.fillStyle = LOOK.streetHi; g.fillRect(-20, H * 0.61, W + 40, H * 0.4); texture(g, '/life/rush/tex/asphalt-albedo.webp', 0, H * 0.61, W, H * 0.39, 0.7, 'overlay')
    for (const x of [0.29, 0.71]) { rr(g, W * (x - 0.05), H * 0.585, W * 0.1, H * 0.085, 10); g.fillStyle = LOOK.night; g.fill() }
    rr(g, W * 0.2, H * 0.568, W * 0.6, H * 0.034, 8); g.fillStyle = lin(g, 0, H * 0.568, 0, H * 0.602, [[0, LOOK.steelHi], [1, LOOK.steelDark]]); g.fill()
    for (const x of [0.235, 0.765]) { rr(g, W * (x - 0.02), H * 0.574, W * 0.04, H * 0.02, 4); g.fillStyle = club; g.fill() }
    const down = {glass: 0, cans: 0}; for (const m of ['glass', 'cans'] as const) { const x = m === 'glass' ? 0.2 : 0.8; plank(g, W * (x - 0.18), H * 0.89, W * 0.36, H * 0.06); s.kinds.slice(0, s.at).forEach(q => { if (q !== m || down[m] > 2) return; const n = down[m]++; /* one on the other, each of them whole on its pallet (they stood in each other and over its edge, 26.12.2026) */ sprite(g, m === 'glass' ? 'bottles' : 'cans', W * x, H * 0.9 - n * W * 0.115, {h: W * 0.125, tint: m === 'cans' ? club : undefined}) }) }
    const k = s.kinds[s.at]; if (!k) return
    const beat = Math.min(1, Math.max(0, (s.pt - s.at * crateBeat(s)) / crateBeat(s))), wob = fx.reduced ? 0 : Math.sin(now * 9) * 0.02 * beat, lift = fx.reduced ? 0 : (1 - Math.min(1, beat * 5)) * H * 0.05
    squashed(g, W * 0.5, H * 0.42, fx.pop, fx.reduced, () => { foot(g, W * 0.5, H * 0.545, W * 0.2, 0.7); sprite(g, k === 'glass' ? 'bottles' : 'cans', W * 0.5, H * 0.55 - lift, {h: W * (k === 'glass' ? 0.34 : 0.26), rot: wob, tint: k === 'cans' ? club : undefined}) })
    const go = fx.reduced ? 0 : Math.sin(now * 5) * 8; chalkArrow(g, W * (k === 'glass' ? 0.12 : 0.88) + (k === 'glass' ? -go : go), H * 0.635, W * 0.06, k === 'glass' ? Math.PI : 0, LOOK.paper)
    g.lineWidth = 12; g.lineCap = 'round'; g.strokeStyle = alpha(LOOK.night, 0.6); g.beginPath(); g.moveTo(W * 0.35, H * 0.63); g.lineTo(W * 0.65, H * 0.63); g.stroke(); g.strokeStyle = beat > 0.75 ? ink.accent : LOOK.paper; g.beginPath(); g.moveTo(W * 0.35, H * 0.63); g.lineTo(W * (0.35 + 0.3 * (1 - beat)), H * 0.63); g.stroke(); return
  }
  // the van is empty: his open hand, the foreman's with the notes, and one note at a time between them (what the glass cost stays up there)
  g.fillStyle = rad(g, W * 0.5, H * 0.5, 0, W * 0.9, [[0, alpha(LOOK.glowSoft, 0.24)], [1, alpha(LOOK.night, 0.55)]]); g.fillRect(-20, -20, W + 40, H + 40)
  const from = {x: 0.66, y: 0.25}, palm = {x: 0.42, y: 0.68}, wage = crateWage(s), out = fx.reduced ? 0 : ease((s.pt - wage * CRATES.noteS) / 0.8), k = fx.reduced ? 0 : ease(s.pt / CRATES.noteS - s.paid)
  const note = (x: number, y: number, rot: number, up: boolean) => { g.save(); g.translate(W * x, H * y); g.rotate(rot); shade(g, up ? 20 : 8, up ? 14 : 4, 0.5); rr(g, -W * 0.13, -H * 0.05, W * 0.26, H * 0.1, 6); g.fillStyle = lin(g, -W * 0.13, 0, W * 0.13, 0, [[0, LOOK.dustHi], [1, LOOK.dust]]); g.fill(); noShadow(g); g.strokeStyle = alpha(LOOK.dustDark, 0.8); g.lineWidth = 2; rr(g, -W * 0.118, -H * 0.041, W * 0.236, H * 0.082, 4); g.stroke(); disc(g, 0, 0, W * 0.03, alpha(LOOK.dustDark, 0.5)); g.restore() }
  reach(g, 'palm', W * palm.x, H * palm.y, H * 0.56, 0.16, {sleeve: club})
  for (let n = 0; n < s.paid; n++) note(palm.x + (hash(n * 3) - 0.5) * 0.06, palm.y - 0.02 - n * 0.006, -0.35 + (hash(n * 7) - 0.5) * 0.3, false)
  reach(g, 'palm', W * from.x, H * (from.y - 0.4 * out), H * 0.5, Math.PI + 0.42, {sleeve: LOOK.coat4, flip: true})
  for (let n = 0; n < CRATES.notes - s.paid - (s.paid < wage ? 1 : 0); n++) note(from.x + n * 0.006, from.y - 0.4 * out - n * 0.007, 0.5 + n * 0.03, false)
  if (s.paid < wage) note(from.x + (palm.x - from.x) * k, from.y + (palm.y - 0.05 - from.y) * k - Math.sin(k * Math.PI) * 0.05, 0.5 - 0.85 * k, true)
}}

/** CUFFS: a shirt too big for him, held out by the arms; every swipe up rolls a turn */
export const cuffsScene: Scene = {aspect: FULL, draw(g, W, H, st, ink, now, fx) {
  const s = st as unknown as Cuffs, club = clubOf(ink), {x: px, y: fy, h: hh} = closeUp('n-me', W * 0.5, H * 0.46, H * 0.27); place(g, W, H, fx, 0.35)
  sprite(g, 'n-me', px, fy, {h: hh, tint: club})
  // the family shirt hangs off him like a tent: hung on his own neck and shoulders, however tall he is this year
  const at = bodyAt('n-me', px, fy, hh), nx = at?.neck?.x ?? W * 0.5, ny = (at?.neck?.y ?? H * 0.44) + H * 0.004, own = at?.shoulderL && at.shoulderR ? Math.abs(at.shoulderL.x - at.shoulderR.x) / 2 : W * 0.13
  const nw = own * 0.62, /* a father's shirt on a boy, not a balloon: his own shoulders and a hand more (26.12.2026) */ sw = Math.max(own * 1.16, W * 0.135), sy = ny + H * 0.035, soft = (pts: readonly number[], w: number, a = 0.3) => { for (let i = 0; i < 5; i++) { g.strokeStyle = alpha(LOOK.shadow, a / 5); g.lineWidth = w * (1 - i / 5); g.beginPath(); g.moveTo(pts[0]!, pts[1]!); g.quadraticCurveTo(pts[2]!, pts[3]!, pts[4]!, pts[5]!); g.stroke() } }
  const light = (x: number, w: number) => lin(g, x - w, 0, x + w, 0, [[0, alpha(LOOK.shadow, 0.34)], [0.3, alpha(LOOK.white, 0.1)], [0.6, alpha(LOOK.shadow, 0)], [1, alpha(LOOK.shadow, 0.46)]])
  g.lineCap = 'round'
  // the body of it: the shoulders dropped, the chest wide, the hem lost behind the table
  const tent = () => { g.beginPath(); g.moveTo(nx - nw, ny - H * 0.012); g.quadraticCurveTo(nx, ny + H * 0.045, nx + nw, ny - H * 0.012); g.quadraticCurveTo(nx + sw * 0.85, ny + H * 0.008, nx + sw, sy + H * 0.05); g.quadraticCurveTo(nx + sw * 0.94, H * 0.8, nx + sw * 1.06, H * 1.04); g.lineTo(nx - sw * 1.06, H * 1.04); g.quadraticCurveTo(nx - sw * 0.94, H * 0.8, nx - sw, sy + H * 0.05); g.quadraticCurveTo(nx - sw * 0.85, ny + H * 0.008, nx - nw, ny - H * 0.012); g.closePath() }
  const knitted = (x: number, y: number, w: number, h: number) => texture(g, '/life/town/tex/fabric/jersey.webp', x, y, w, h, 0.3, 'soft-light') || texture(g, '/life/town/tex/fabric/knit.webp', x, y, w, h, 0.22, 'soft-light')
  shade(g, 26, 14, 0.5); tent(); g.fillStyle = club; g.fill(); noShadow(g); g.save(); tent(); g.clip(); knitted(nx - sw * 1.2, ny, sw * 2.4, H)
  g.fillStyle = light(nx, sw * 1.05); g.fillRect(nx - sw * 1.2, ny - H * 0.05, sw * 2.4, H)
  soft([nx - nw * 0.9, ny + H * 0.05, nx - sw * 0.3, H * 0.68, nx - sw * 0.42, H * 0.86], 34); soft([nx + nw * 0.8, ny + H * 0.06, nx + sw * 0.42, H * 0.7, nx + sw * 0.3, H * 0.92], 40); soft([nx - sw * 0.1, H * 0.76, nx + sw * 0.05, H * 0.88, nx - sw * 0.12, H * 1.02], 36); soft([nx + sw * 0.72, H * 0.62, nx + sw * 0.6, H * 0.8, nx + sw * 0.74, H * 1], 44)
  g.restore()
  // the collar, too wide for his neck, with its own thickness
  g.strokeStyle = alpha(LOOK.shadow, 0.35); g.lineWidth = 24; g.beginPath(); g.moveTo(nx - nw, ny - H * 0.004); g.quadraticCurveTo(nx, ny + H * 0.054, nx + nw, ny - H * 0.004); g.stroke()
  g.strokeStyle = LOOK.paper; g.lineWidth = 19; g.beginPath(); g.moveTo(nx - nw, ny - H * 0.012); g.quadraticCurveTo(nx, ny + H * 0.045, nx + nw, ny - H * 0.012); g.stroke()
  for (const k of [0, 1] as const) {
    // the sleeve hangs past the hand; every turn brings it up his arm
    const c = cuffAt(s, k), m = k ? 1 : -1, /* his arm is inside it (it stood beside an empty sleeve until 26.12.2026) */ x = nx + m * Math.max(own * 1.36, W * Math.abs(c.x - 0.5)) , /* rolled to the elbow and still on its sleeve (the last turn left the cuffs beside him in the air) */ y = Math.max(sy + H * 0.2, H * (c.y + 0.1 * (1 - s.rolls[k] / CUFFS.per))), ax = nx + m * sw * 0.8, w = Math.max(W * 0.14, own * 0.62)
    const sleeve = () => { g.beginPath(); /* from the collar over his own shoulder: his tee stood out past the shirt he is meant to drown in */ g.moveTo(nx + m * nw * 0.96, ny - H * 0.006); g.quadraticCurveTo(nx + m * sw * (at ? 1.12 : 1.62), ny - H * 0.006, nx + m * sw * (at ? 1.36 : 2.02), ny + H * 0.135); g.quadraticCurveTo(x + m * w * 0.56, (ny + H * 0.13 + y) / 2, x + m * w * 0.5, y); g.lineTo(x - m * w * 0.5, y); g.quadraticCurveTo(x - m * w * 0.5, (sy + H * 0.26 + y) / 2, ax - m * sw * 0.08, sy + H * 0.13); g.closePath() }
    shade(g, 20, 10, 0.5, -m * 4); sleeve(); g.fillStyle = club; g.fill(); noShadow(g); g.save(); sleeve(); g.clip(); knitted(x - W * 0.2, ny, W * 0.4, H * 0.6)
    g.fillStyle = light(x + m * w * 0.1, w * 0.72); g.fillRect(x - W * 0.3, ny - H * 0.05, W * 0.6, H)
    // the cloth gathers above the cuff, the more he has to spare
    for (let q = 0; q < 3; q++) { const yy = y - H * (0.045 + q * 0.05); soft([x - m * w * 0.5, yy - H * 0.004, x, yy + H * 0.026, x + m * w * 0.44, yy - H * 0.01], 26, 0.32) } g.restore()
    squashed(g, x, y, s.side === k ? fx.pop : 0, fx.reduced, () => { for (let r = 0; r <= s.rolls[k]; r++) { const yy = y - r * H * 0.017, col = r ? mix(club, LOOK.white, 0.05 + 0.025 * r) : LOOK.paper; shade(g, 8, 5, 0.45); rr(g, x - w * 0.55, yy - H * 0.018, w * 1.1, H * 0.036, H * 0.015); g.fillStyle = lin(g, x - w * 0.55, 0, x + w * 0.55, 0, [[0, mix(col, LOOK.shadow, 0.3)], [0.35, col], [1, mix(col, LOOK.shadow, 0.38)]]); g.fill() } noShadow(g) })
    if (s.rolls[k] < CUFFS.per) chalkArrow(g, x + m * W * 0.125, y - H * 0.05 - (fx.reduced ? 0 : Math.abs(Math.sin(now * 3 + k)) * 14), W * 0.045, -Math.PI / 2, LOOK.white)
  }
  // the kitchen table he stands behind
  board(g, W, H, H * 0.97)
}}

/** KEEPSAKE GIVE: one thing on a shelf, and whoever is there with an open hand */
export function keepThing(g: G, k: string, x: number, y: number, h: number, club: string, gifted = false): void {
  if (k === 'shirt') shirt(g, x, y, h * 1.05, club)
  else if (k === 'scarf') { const w = h * 1.05, p = () => { g.beginPath(); g.moveTo(x - w * 0.5, y - h * 0.16); g.quadraticCurveTo(x, y + h * 0.14, x + w * 0.5, y - h * 0.16) }; knit(g, p, h * 0.27, club); knit(g, () => { g.beginPath(); g.moveTo(x - w * 0.44, y - h * 0.12); g.lineTo(x - w * 0.36, y + h * 0.42) }, h * 0.24, club); knit(g, () => { g.beginPath(); g.moveTo(x + w * 0.44, y - h * 0.12); g.lineTo(x + w * 0.36, y + h * 0.42) }, h * 0.24, club) }
  else if (k === 'badge') sprite(g, 'badge', x, y + h * 0.4, {h: h * 0.8, tint: club})
  else if (k === 'ticket') { paper(g, x, y, h * 0.62, h * 0.95, {rot: 0.12}); g.save(); g.translate(x, y); g.rotate(0.12); g.fillStyle = club; g.fillRect(-h * 0.31, -h * 0.475, h * 0.62, h * 0.2); g.strokeStyle = alpha(LOOK.inkDark, 0.5); g.lineWidth = 2; g.setLineDash([5, 5]); g.beginPath(); g.moveTo(-h * 0.31, h * 0.2); g.lineTo(h * 0.31, h * 0.2); g.stroke(); g.setLineDash([]); scribble(g, -h * 0.2, -h * 0.12, h * 0.4, 2, h * 0.13, LOOK.inkDark, 3); g.restore() }
  else photo(g, 'f-old', x, y, h * 0.78, {rot: -0.06, tint: club})
  if (gifted) { g.save(); g.translate(x + h * 0.42, y - h * 0.46); g.rotate(0.3); paper(g, 0, 0, h * 0.34, h * 0.22); g.fillStyle = LOOK.stampRed; g.beginPath(); const q = h * 0.065; g.moveTo(0, q); g.bezierCurveTo(-q * 2.1, -q * 0.5, -q * 0.9, -q * 1.7, 0, -q * 0.55); g.bezierCurveTo(q * 0.9, -q * 1.7, q * 2.1, -q * 0.5, 0, q); g.fill(); g.restore() }
}
export const giveScene: Scene = {aspect: FULL, draw(g, W, H, st, ink, now, fx) {
  const s = st as unknown as Give, club = clubOf(ink), hx = W * GIVE.hands.x, hy = H * GIVE.hands.y, edge = H * 0.535; place(g, W, H, fx, 0.45)
  // whoever it is for sits across the table, and it lies on this side of it (it stood on a shelf in the air, and his arm came down over his own face, until 26.12.2026)
  const child = s.to === 'child', back = s.gave && !fx.reduced ? ease(s.pt / 0.9) : 0, dy = -H * 0.05 * back, coat = child && s.gave ? club : LOOK.coat3
  if (child) sprite(g, 'f-boy', hx, H * 0.66, {h: H * 0.42, tint: coat}); else sprite(g, 'f-old', hx, H * 0.66, {h: H * 0.5, tint: coat})
  shade(g, 26, -10, 0.55); g.fillStyle = LOOK.woodDark; g.fillRect(-20, edge, W + 40, 14); noShadow(g); wood(g, 0, edge, W, H - edge, {base: LOOK.wood, dark: LOOK.woodDark, light: LOOK.woodLight})
  // a child asks with both hands, palms up; an old man puts out one and does not hurry. The arms come from his shoulders, never from over his head
  g.save(); g.beginPath(); g.rect(-W, edge, W * 3, H); g.clip()
  if (child) for (const m of [-1, 1] as const) reach(g, 'palm-boy', hx + m * W * 0.088, hy + dy, H * 0.21, Math.PI + m * 0.5, {flip: m > 0, of: 'f-boy'})
  else reach(g, 'palm', hx, hy + dy + (fx.reduced ? 0 : Math.sin(now * 5.2) * 1.6), H * 0.24, Math.PI + 0.95, {sleeve: coat, flip: true, of: 'f-old'})
  g.restore()
  if (s.held !== null) { beacon(g, hx, hy, W * GIVE.r * 0.9, now, LOOK.white, fx.reduced); if (s.hold > 0) { g.lineCap = 'round'; g.lineWidth = 14; g.strokeStyle = LOOK.white; g.beginPath(); g.arc(hx, hy, W * 0.17, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, s.hold / GIVE.holdS)); g.stroke() } }
  squashed(g, W * s.p.x, H * s.p.y + dy, s.held !== null ? fx.pop : 0, fx.reduced, () => keepThing(g, s.k, W * s.p.x, H * s.p.y + dy, W * (s.held !== null || s.gave ? 0.24 : 0.3), club))
}}

/** GUARANTEE: a page, a dotted line, his own hand. The ink stays */
export const signScene: Scene = {aspect: FULL, draw(g, W, H, st, ink, now, fx) {
  const s = st as unknown as Guarantee, club = clubOf(ink), k = Math.min(1, s.ink / SIGN.need); tabletop(g, W, H, {lamp: {x: 0.3, y: 0.2}})
  paper(g, W * 0.5, H * 0.5, W * 0.86, H * 0.8, {rot: -0.008}); g.fillStyle = club; g.fillRect(W * 0.14, H * 0.155, W * 0.16, H * 0.05); scribble(g, W * 0.34, H * 0.18, W * 0.4, 1, H * 0.05, LOOK.inkDark, 9); scribble(g, W * 0.15, H * 0.27, W * 0.68, 7, H * 0.036, alpha(LOOK.inkDark, 0.45), 2)
  g.fillStyle = alpha(club, 0.08); rr(g, W * 0.12, H * 0.545, W * 0.76, H * 0.15, 12); g.fill()
  const line = (to: number) => { g.beginPath(); for (let x = SIGN.x0; x <= to + 0.001; x += 0.008) { const y = signY(x); if (x === SIGN.x0) g.moveTo(W * x, H * y); else g.lineTo(W * x, H * y) } g.stroke() }
  g.strokeStyle = alpha(LOOK.inkDark, 0.5); g.lineWidth = 5; g.lineCap = 'round'; g.setLineDash([2, 14]); line(SIGN.x1); g.setLineDash([]); g.strokeStyle = LOOK.inkBlue; g.lineWidth = 10; if (k > 0) line(SIGN.x0 + (SIGN.x1 - SIGN.x0) * k)
  const x = SIGN.x0 + (SIGN.x1 - SIGN.x0) * k, py = signY(x); if (k < 1) beacon(g, W * x, H * py, W * 0.04, now, LOOK.stampRed, fx.reduced); pen(g, W * x, H * py + 4, H * 0.22)
  if (s.ink < 0.05 && !s.done) { g.globalAlpha = 0.75; chalkArrow(g, W * 0.5, H * 0.81 + (fx.reduced ? 0 : Math.abs(Math.sin(now * 2.5)) * 10), W * 0.035, Math.PI / 2, LOOK.inkDark); g.globalAlpha = 1 }
}}

/** THE FIRST KIT: three drawings and one shirt; the radio that must not say it yet; seven shirts off the rail, the last badge on its head */
export function crestMark(g: G, k: CrestId, x: number, y: number, r: number, c: string): void {
  g.save(); g.translate(x, y); g.fillStyle = c; g.strokeStyle = c; g.lineWidth = r * 0.2; g.lineCap = 'round'
  if (k === 'wheel') { g.beginPath(); g.arc(0, 0, r * 0.8, 0, TAU); g.stroke(); for (let i = 0; i < 8; i++) { g.save(); g.rotate(i * TAU / 8); g.fillRect(-r * 0.13, -r * 1.08, r * 0.26, r * 0.32); g.fillRect(-r * 0.05, -r * 0.75, r * 0.1, r * 0.75); g.restore() } g.beginPath(); g.arc(0, 0, r * 0.24, 0, TAU); g.fill() }
  else if (k === 'star') { g.beginPath(); for (let j = 0; j < 10; j++) { const a = j * Math.PI / 5, d = r * (j % 2 ? 0.45 : 1.08); g.lineTo(Math.sin(a) * d, -Math.cos(a) * d) } g.closePath(); g.fill() }
  else {
    // two hands that hold each other: a wrist and a cuff from either side, one palm, and the four fingers of the other over it
    for (const m of [-1, 1]) { g.save(); g.scale(m, 1); g.rotate(0.3); rr(g, r * 0.2, -r * 0.24, r * 0.78, r * 0.48, r * 0.12); g.fill(); rr(g, r * 0.98, -r * 0.34, r * 0.24, r * 0.68, r * 0.08); g.fill(); g.restore() }
    rr(g, -r * 0.5, -r * 0.42, r, r * 0.8, r * 0.3); g.fill(); g.save(); g.rotate(-0.42); rr(g, -r * 0.46, -r * 0.62, r * 0.66, r * 0.26, r * 0.13); g.fill(); g.restore()
    g.save(); g.rotate(0.3); g.strokeStyle = LOOK.paper; g.lineWidth = r * 0.08; for (let i = 0; i < 4; i++) { rr(g, -r * 0.44 + i * r * 0.03, -r * 0.27 + i * r * 0.17, r * 0.62, r * 0.17, r * 0.08); g.fill(); g.stroke() } g.restore()
  }
  g.restore()
}
export const crestScene: Scene = {aspect: TALL, draw(g, W, H, st, ink, now, fx) {
  const s = st as unknown as Crest, club = clubOf(ink); place(g, W, H, fx, 0.55)
  if (s.phase === 'rack') {
    const n = s.picked.filter(Boolean).length, worn = (x: number, y: number, w: number, head: number, c: string) => { shirt(g, x, y, w, c); g.save(); g.translate(x + w * 0.17, y - w * 0.14); g.rotate(head); disc(g, 0, 0, w * 0.11, LOOK.paper); crestMark(g, s.crest ?? 'wheel', 0, 0, w * 0.075, club); g.restore() }
    if (lastShirt(s)) {
      // the last one, held up to the light: he turns the badge the right way up, or it goes in the box as it is
      const k = s.turned ? (fx.reduced ? 1 : ease(s.pt / 0.5)) : 0; g.fillStyle = rad(g, W * 0.5, H * 0.42, 0, W * 0.8, [[0, alpha(LOOK.glowSoft, 0.3)], [1, alpha(LOOK.night, 0.5)]]); g.fillRect(-20, -20, W + 40, H + 40)
      // on the rail, on its hanger: a shirt with nobody and nothing holding it is not a shirt (26.12.2026)
      g.fillStyle = lin(g, 0, H * 0.115, 0, H * 0.13, [[0, LOOK.steelHi], [1, LOOK.steelDark]]); g.fillRect(-20, H * 0.115, W + 40, 14)
      g.strokeStyle = LOOK.steelHi; g.lineWidth = 9; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(W * 0.5 - 16, H * 0.112); g.quadraticCurveTo(W * 0.5 + 4, H * 0.085, W * 0.5 + 14, H * 0.118); g.quadraticCurveTo(W * 0.5 + 12, H * 0.145, W * 0.5, H * 0.16); g.lineTo(W * 0.5, H * 0.24); g.moveTo(W * 0.5, H * 0.24); g.lineTo(W * 0.3, H * 0.32); g.moveTo(W * 0.5, H * 0.24); g.lineTo(W * 0.7, H * 0.32); g.stroke()
      worn(W * 0.5, H * 0.44, W * 0.78, Math.PI * (1 - k), club); if (s.turned === null) beacon(g, W * (0.5 + 0.78 * 0.17), H * 0.44 - W * 0.78 * 0.14, W * 0.1, now, LOOK.white, fx.reduced)
    } else {
      for (const y of [0.3, 0.6]) { g.fillStyle = lin(g, 0, H * (y - 0.1), 0, H * (y - 0.085), [[0, LOOK.steelHi], [1, LOOK.steelDark]]); g.fillRect(-20, H * (y - 0.098), W + 40, 11) }
      // the hanger stays when the shirt has gone into the box
      s.picked.forEach((on, k) => { const p = rackAt(k), x = W * p.x, y = H * p.y; g.strokeStyle = LOOK.steelHi; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, H * (p.y - 0.092)); g.lineTo(x, H * (p.y - 0.078)); if (on) { g.lineTo(x - W * 0.06, H * (p.y - 0.05)); g.lineTo(x + W * 0.06, H * (p.y - 0.05)); g.lineTo(x, H * (p.y - 0.078)) } g.stroke(); if (!on) worn(x, y, W * 0.21, 0, club) })
    }
    for (let k = 0; k < CREST.need; k++) disc(g, W * (0.5 + (k - 3) * 0.07), H * 0.885, W * 0.018, k < n ? club : alpha(LOOK.paper, 0.4)); return
  }
  // the shirt and the three drawings lie on his desk (they hung in the air of the office until 26.12.2026)
  board(g, W, H, H * 0.035); shirt(g, W * CREST.shirt.x, H * (CREST.shirt.y + 0.02), W * 0.62, club)
  const cx = W * (CREST.shirt.x + 0.1), cy = H * (CREST.shirt.y - 0.045)
  if (s.crest) { shade(g, 10, 4, 0.4); disc(g, cx, cy, W * 0.066, LOOK.paper); noShadow(g); crestMark(g, s.crest, cx, cy, W * 0.045, club) } else { g.strokeStyle = LOOK.paper; g.lineWidth = 4; g.setLineDash([9, 8]); g.beginPath(); g.arc(cx, cy, W * 0.066, 0, TAU); g.stroke(); g.setLineDash([]); if (s.held) beacon(g, cx, cy, W * 0.07, now, LOOK.white, fx.reduced) }
  if (s.phase === 'radio') {
    const k = 1 - s.pt / CREST.radioS, j = fx.reduced ? 0 : Math.sin(now * 38) * 3; prop(g, 'propRadio', W * 0.5 + j, H * 0.79, H * 0.25)
    for (let r = 0; r < 3; r++) { const a = ((fx.reduced ? 0.4 : now * 1.4) + r / 3) % 1; g.strokeStyle = alpha(LOOK.paper, 0.8 * (1 - a)); g.lineWidth = 7; for (const m of [-1, 1]) { g.beginPath(); g.arc(W * 0.5, H * 0.78, W * (0.24 + a * 0.2), m < 0 ? Math.PI - 0.5 : -0.5, m < 0 ? Math.PI + 0.5 : 0.5); g.stroke() } }
    closing(g, W * 0.5, H * 0.8, W * 0.12, k, k < 0.4, ink); return
  }
  CREST.sketches.forEach((c, k) => { if (c === s.held) return; const p = sketchHome(k); sheet(c, W * p.x, H * p.y, (k - 1) * 0.07, 0) }); if (s.held && s.at) sheet(s.held, W * s.at.x, H * s.at.y, 0, 1)
  function sheet(c: CrestId, x: number, y: number, rot: number, lift: number) { paper(g, x, y, W * 0.25, H * 0.19, {rot, lift}); g.save(); g.translate(x, y); g.rotate(rot); crestMark(g, c, 0, 0, W * 0.07, club); g.restore() }
}}

/** EXHIBITION: a case with five lit places; what was given to him carries a heart on its label */
export const exhibitScene: Scene = {aspect: TALL, draw(g, W, H, st, ink, now, fx) {
  const s = st as unknown as Exhibit, club = clubOf(ink); place(g, W, H, fx, 0.55)
  shade(g, 30, 12, 0.6); rr(g, W * 0.012, H * 0.045, W * 0.976, H * 0.6, 12); g.fillStyle = lin(g, 0, H * 0.04, 0, H * 0.65, [[0, LOOK.woodDark], [1, LOOK.night]]); g.fill(); noShadow(g)
  for (let k = 0; k < EXHIBIT.slots; k++) {
    const p = slotAt(k), x = W * (p.x - 0.125), y = H * (p.y - 0.108), w = W * 0.25, h = H * 0.216, q = s.items.find(i => i.slot === k)
    shade(g, 20, 8, 0.6); rr(g, x, y, w, h, 10); g.fillStyle = LOOK.leather; g.fill(); noShadow(g); g.save(); rr(g, x + 7, y + 7, w - 14, h - 14, 6); g.clip(); g.fillStyle = lin(g, 0, y, 0, y + h, [[0, mix(LOOK.glowSoft, LOOK.concreteDark, q ? 0.45 : 0.72)], [1, LOOK.concreteDark]]); g.fillRect(x, y, w, h); g.fillStyle = rad(g, x + w / 2, y + 8, 0, h, [[0, alpha(LOOK.white, q ? 0.6 : 0.24)], [1, alpha(LOOK.white, 0)]]); g.fillRect(x, y, w, h); g.restore()
    if (q) keepThing(g, q.k, W * p.x, H * p.y, W * 0.17, club, q.gifted); else if (s.held !== null) beacon(g, W * p.x, H * p.y, W * 0.06, now, LOOK.white, fx.reduced)
    g.strokeStyle = alpha(LOOK.white, 0.5); g.lineWidth = 4; g.beginPath(); g.moveTo(x + w * 0.68, y + 12); g.lineTo(x + w * 0.9, y + h * 0.36); g.stroke()
  }
  wood(g, -20, H * 0.69, W + 40, H * 0.33, {base: LOOK.wood, dark: LOOK.woodDark, light: LOOK.woodLight})
  s.items.forEach((q, k) => { if (q.slot === null && k !== s.held) keepThing(g, q.k, W * q.p.x, H * q.p.y, W * 0.155, club, q.gifted) })
  if (s.held !== null) { const q = s.items[s.held]!; keepThing(g, q.k, W * q.p.x, H * q.p.y, W * 0.2, club, q.gifted) }
}}
