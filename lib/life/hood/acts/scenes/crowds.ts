/**
 * LIFE · the hood — THE CLOSE-UPS THAT ARE PEOPLE: a face in a full terrace, who sees over whom, who stood where, a lost
 * child, leaflets on a pavement, a way through a crowd, a walk home at somebody's pace, a drum that holds a stand. The
 * bodies are the street's own (`sprites.ts`); the rules, the hit areas and the flags stay in each act's own file.
 */
import {beatPhase, unity} from '../../terrace'
import {LEDGER, LOST, SPOTS, type Drum, type Ledger, type Lost, type Spot} from '../arcs'
import {PACE, RUN, type Pace, type Run} from '../bible'
import {boardWord as bw} from '../board-words'
import {CROWD, crowdFace, type Crowd} from '../chapters2'
import {isBlocked, STEPS, WITNESS, type Steps, type Witness} from '../paths'
import {chalkArrow, closing, clubOf, COATS, concrete, FACES, farStand, foot, lettering, photo, pitch, place, pavement, road, tread} from './ground'
import type {Scene} from './index'
import {beats, ease, holds, reach} from './kit'
import {LOOK} from './look'
import {alpha, mix, beacon, disc, hash, lin, noShadow, paper, rad, rr, shade, TAU, texture, verdictMark, vignette, wood} from './paint'
import {prop, sprite, type SpriteId} from './sprites'

const FULL = 720 / 900, TALL = 720 / 972

/** FIND MY PEOPLE: rows of a terrace that slides under the finger; the one he looks for wears the scarf over a dark coat */
export const findScene: Scene = {aspect: FULL, draw(g, W, H, st, ink, now, fx) {
  const s = st as unknown as Crowd, club = clubOf(ink)
  place(g, W, H, fx, 0.55, LOOK.concreteDark)
  type One = {x: number; y: number; id: SpriteId; tint?: string; k: number; him?: boolean}
  const all: One[] = s.others.map((p, k) => ({...p, ...crowdFace(k), k})), waves = s.wave > 0 || s.found
  s.decoys.forEach((p, k) => all.push({...p, id: k % 2 ? 'f-man' : 'f-teen', /* the club's shirt and no scarf: the caps sat over their eyes like bowls (26.12.2026) */ tint: club, k: k + 90}))
  all.push({...s.who, id: waves ? 'friend-up' : 'friend', tint: club, k: 3, him: true})
  for (const y of CROWD.rows) {
    const near = (y - 0.2) / 0.55, m = W * (0.215 + 0.075 * near), base = H * y + m * 0.5
    g.fillStyle = alpha(LOOK.night, 0.3); g.fillRect(-20, H * y - m * 0.2, W + 40, m * 0.7)
    for (const p of all) {
      if (Math.abs(p.y - y) > 0.01) continue
      const x = p.x - s.view; if (x < -0.15 || x > 1.15) continue
      const sway = fx.reduced ? 0 : Math.sin(now * (1.6 + (p.k % 5) * 0.2) + p.k) * W * 0.004 * (1 + 2 * Math.min(1, s.t / CROWD.limitS))
      sprite(g, p.id, W * x + sway, base, {m, tint: p.tint ?? COATS[p.k % COATS.length]!, flip: p.k % 3 === 1 && !p.him})
    }
    tread(g, W, base - 2, H * 0.03, 0.35 + 0.5 * near)
  }
  const fy = H * 0.86; g.fillStyle = lin(g, 0, fy, 0, H, [[0, LOOK.concreteDark], [1, LOOK.night]]); g.fillRect(-20, fy, W + 40, H - fy)
  // the crush barrier in front of everybody, and along it where on the terrace he is looking
  g.lineCap = 'round'; g.lineWidth = 15; g.strokeStyle = LOOK.steelDark; g.beginPath(); g.moveTo(-20, H * 0.885); g.lineTo(W + 20, H * 0.885); g.stroke(); g.lineWidth = 5; g.strokeStyle = LOOK.steelHi; g.beginPath(); g.moveTo(-20, H * 0.881); g.lineTo(W + 20, H * 0.881); g.stroke()
  g.lineWidth = 15; g.strokeStyle = club; g.beginPath(); g.moveTo(W * (0.04 + 0.92 * s.view / CROWD.width), H * 0.885); g.lineTo(W * (0.04 + 0.92 * (s.view + 1) / CROWD.width), H * 0.885); g.stroke()
  concrete(g, W, H, 0.25); vignette(g, W, H, 0.4)
  if (s.found) beacon(g, W * (s.who.x - s.view), H * s.who.y, W * 0.12, now, LOOK.paper, fx.reduced)
}}

/** SIGHTLINES: three steps of the end, faces to the pitch. Who can see has his arms up; who cannot looks at a back */
const SIZE: Readonly<Record<number, readonly SpriteId[]>> = {1: ['f-boy', 'f-girl', 'f-boy'], 2: ['f-teen', 'f-mum', 'f-gran'], 3: ['f-man', 'f-big', 'f-old']}
export const stepsScene: Scene = {aspect: TALL, draw(g, W, H, st, ink, now, fx) {
  const s = st as unknown as Steps, club = clubOf(ink), cols = STEPS.cols
  // the stand he stands before, seen from the pitch: concrete going up into the dark, and the rows above. The place's own plate looks out from the terrace at the grass, and the grass was behind the people as well as before them (26.12.2026)
  g.fillStyle = lin(g, 0, 0, 0, H, [[0, LOOK.night], [0.3, mix(LOOK.night, LOOK.concreteDark, 0.75)], [1, LOOK.concreteDark]]); g.fillRect(-20, -20, W + 40, H + 40); concrete(g, W, H, 0.6)
  farStand(g, W, 0, H * 0.13, now, fx.reduced, club)
  const nth: Record<number, number> = {1: 0, 2: 0, 3: 0}, who = s.h.map(v => SIZE[v]![nth[v]!++ % 3]!)
  const one = (i: number, x: number, y: number, up: boolean) => {
    const v = s.h[i]!, blind = isBlocked(s.h, i), m = W * (0.2 + 0.03 * v), id = !blind && !up ? who[i]!.replace('f-', 'u-') as SpriteId : who[i]!
    const hop = fx.reduced || blind || up ? 0 : Math.abs(Math.sin(now * 5 + i)) * 7
    sprite(g, id, x, y - hop, {m, tint: blind ? COATS[i % 6]! : club, alpha: 1})
    if (blind && !up) { const top = y - m * 0.88; disc(g, x + m * 0.24, top - 4, m * 0.13, LOOK.paper); verdictMark(g, x + m * 0.24, top - 4, m * 0.11, false, LOOK.stampRed) }
  }
  for (let r = STEPS.rows - 1; r >= 0; r--) {
    const y = H * (STEPS.y0 + r * STEPS.dy + 0.085)
    for (let c = 0; c < cols; c++) { const i = r * cols + c; if (s.held !== i || !s.at) one(i, W * (STEPS.x0 + c * STEPS.dx), y, false) }
    tread(g, W, y - 2, H * 0.062, 1 - r * 0.22)
  }
  pitch(g, W, H, 0.875); g.strokeStyle = LOOK.paper; g.lineWidth = 5; g.beginPath(); g.moveTo(-10, H * 0.9); g.lineTo(W + 10, H * 0.9); g.stroke(); g.strokeRect(W * 0.3, H * 0.9, W * 0.4, H * 0.07)
  concrete(g, W, H * 0.87, 0.35)
  if (s.held !== null && s.at) { foot(g, W * s.at.x, H * s.at.y + W * 0.16, W * 0.12); one(s.held, W * s.at.x, H * s.at.y + W * 0.13, true) }
  if (s.t - s.lateAt < 1.4 && !fx.reduced) { g.globalAlpha = 1 - (s.t - s.lateAt) / 1.4; g.strokeStyle = ink.accent; g.lineWidth = 8; g.strokeRect(12, H * (STEPS.y0 - 0.12), W - 24, H * 0.2); g.globalAlpha = 1 }
}}

/** WHO WAS THERE: a photograph of the four of them, then one with four holes in it; four faces to put back */
const CLUE: readonly SpriteId[] = ['f-old', 'f-mum', 'f-big', 'f-girl']
/** the same four on their feet in the picture: nobody floats over the ground from the hip up */
const STOOD: readonly SpriteId[] = ['s-old', 's-mum', 's-big', 's-girl']
/**
 * A print on the table, taken in the street of his town. Whoever is not remembered is cut out of it: the table is seen through the
 * hole, with the white of the paper round it. (They were black men with a question mark on them, on a road that ran through his
 * living room: owner, 29.12.2026, "designs that speak the language of our game more", rule life-close-ups-are-ours.)
 */
export const witnessScene: Scene = {aspect: TALL, draw(g, W, H, st, ink, now, fx) {
  const s = st as unknown as Witness, club = clubOf(ink), peek = WITNESS.peekS - s.lv
  const x0 = W * 0.055, y0 = H * 0.13, pw = W * 0.89, ph = H * 0.605, edge = W * 0.028, line = H * 0.3
  wood(g, -20, -20, W + 40, H + 40, {seed: 41, base: LOOK.wood, dark: LOOK.woodDark, light: LOOK.woodLight})
  g.fillStyle = rad(g, W * 0.5, H * 0.42, W * 0.2, W * 1.05, [[0, alpha(LOOK.night, 0)], [1, alpha(LOOK.night, 0.62)]]); g.fillRect(-20, -20, W + 40, H + 40)
  g.save(); g.translate(W / 2, y0 + ph / 2); g.rotate(-0.008); g.translate(-W / 2, -(y0 + ph / 2))
  shade(g, 26, 10, 0.6); paper(g, W / 2, y0 + ph / 2, pw + edge * 2, ph + edge * 2, {r: 5}); noShadow(g)
  g.save(); g.beginPath(); g.rect(x0, y0, pw, ph); g.clip()
  g.fillStyle = lin(g, 0, y0, 0, line, [[0, LOOK.sky], [1, LOOK.concreteHi]]); g.fillRect(x0, y0, pw, ph)
  if (fx.stage?.print) texture(g, fx.stage.print, x0, line - pw * 0.5, pw, pw)
  pavement(g, W, H, 0.3)
  // twenty years in a tin: the colour has gone out of it, but not all of it
  g.save(); g.globalCompositeOperation = 'color'; g.fillStyle = alpha(mix(LOOK.paperDark, LOOK.woodDark, 0.45), 0.72); g.fillRect(x0, y0, pw, ph); g.restore()
  g.fillStyle = alpha(LOOK.paper, 0.1); g.fillRect(x0, y0, pw, ph)
  for (const pl of [...s.places].sort((a, b) => a.p.y - b.p.y)) {
    const back = s.cards.some(c => c.placed && c.clue === pl.clue), slip = s.t - pl.shown < WITNESS.slipShowS
    const seen = back || slip ? 1 : Math.max(0, Math.min(1, peek + 0.6 - s.t)), x = W * pl.p.x, y = H * (pl.p.y + 0.11), h = H * 0.235, who = STOOD[pl.clue]!
    foot(g, x, y - 6, W * 0.13, 0.55 * (0.4 + 0.6 * seen))
    if (seen < 1) { for (const [dx, dy] of [[-5, 0], [5, 0], [0, -5], [0, 5], [-4, -4], [4, -4]] as const) sprite(g, who, x + dx, y + dy, {h, dark: LOOK.paper}); sprite(g, who, x, y, {h, dark: LOOK.woodDark}); sprite(g, who, x + 3, y + 5, {h: h * 0.985, dark: LOOK.wood, alpha: 0.75}) }
    if (seen > 0) sprite(g, who, x, y, {h, tint: back ? club : COATS[pl.clue]!, alpha: seen})
    if (s.held !== null && !back) beacon(g, x, H * pl.p.y, W * 0.09, now, alpha(LOOK.paper, 1), fx.reduced)
  }
  // the fold it was kept with, and the light on the paper
  g.fillStyle = lin(g, x0 + pw * 0.5 - 5, 0, x0 + pw * 0.5 + 5, 0, [[0, alpha(LOOK.shadow, 0)], [0.5, alpha(LOOK.shadow, 0.22)], [0.55, alpha(LOOK.white, 0.3)], [1, alpha(LOOK.white, 0)]]); g.fillRect(x0 + pw * 0.5 - 5, y0, 10, ph)
  g.fillStyle = lin(g, x0, y0, x0 + pw, y0 + ph, [[0, alpha(LOOK.white, 0.13)], [0.4, alpha(LOOK.white, 0)], [1, alpha(LOOK.shadow, 0.16)]]); g.fillRect(x0, y0, pw, ph)
  g.restore(); g.restore()
  s.cards.forEach((c, i) => { if (c.placed) return; const held = s.held === i && s.at, p = held ? s.at! : {x: 0.14 + i * 0.24, y: WITNESS.cardY}; photo(g, CLUE[c.clue]!, W * p.x, H * p.y, W * (held ? 0.23 : 0.2), {rot: held ? 0 : (hash(i + 4) - 0.5) * 0.16, tint: COATS[c.clue]!, lift: held ? 1 : 0}) })
}}

/** a painted sign of one of the four places round a ground, white on enamel */
export function spotSign(g: CanvasRenderingContext2D, k: Spot, x: number, y: number, r: number, c: string): void {
  g.save(); g.translate(x, y); g.fillStyle = c; g.strokeStyle = c; g.lineWidth = r * 0.16; g.lineCap = 'round'; g.lineJoin = 'round'
  if (k === 'stall') { g.beginPath(); g.moveTo(-r, -r * 0.7); g.lineTo(r, -r * 0.7); g.lineTo(r * 1.15, -r * 0.1); for (let i = 3; i >= 0; i--) g.arc((i - 1.5) * r * 0.575, -r * 0.1, r * 0.2875, 0, Math.PI); g.closePath(); g.fill(); g.fillRect(-r * 0.95, r * 0.45, r * 1.9, r * 0.22); g.fillRect(-r * 0.95, r * 0.45, r * 0.16, r * 0.6); g.fillRect(r * 0.79, r * 0.45, r * 0.16, r * 0.6) }
  else if (k === 'gate') { g.beginPath(); g.arc(0, -r * 0.05, r * 0.92, Math.PI, 0); g.moveTo(-r * 0.92, -r * 0.05); g.lineTo(-r * 0.92, r); g.moveTo(r * 0.92, -r * 0.05); g.lineTo(r * 0.92, r); for (const q of [-0.45, 0, 0.45]) { g.moveTo(r * q, -r * 0.75 + Math.abs(q) * r * 0.25); g.lineTo(r * q, r) } g.stroke() }
  else if (k === 'steps') { g.beginPath(); g.moveTo(-r, r * 0.9); for (let i = 0; i < 4; i++) { g.lineTo(-r + i * r * 0.5, r * 0.9 - (i + 1) * r * 0.42); g.lineTo(-r + (i + 1) * r * 0.5, r * 0.9 - (i + 1) * r * 0.42) } g.lineTo(r, r * 0.9); g.closePath(); g.fill() }
  else { for (const m of [-1, 1]) { disc(g, m * r * 0.52, -r * 0.68, r * 0.25, c); g.beginPath(); if (m < 0) { rr(g, m * r * 0.52 - r * 0.3, -r * 0.34, r * 0.6, r * 1.34, r * 0.2, false) } else { g.moveTo(r * 0.52, -r * 0.4); g.lineTo(r * 0.95, r * 0.6); g.lineTo(r * 0.68, r * 0.6); g.lineTo(r * 0.68, r); g.lineTo(r * 0.36, r); g.lineTo(r * 0.36, r * 0.6); g.lineTo(r * 0.09, r * 0.6); g.closePath() } g.fill() } }
  g.restore()
}
/** LOST CHILD: four signs of the ground, and two people who each saw him in two places */
export const lostScene: Scene = {aspect: TALL, draw(g, W, H, st, ink, now, fx) {
  const s = st as unknown as Lost, club = clubOf(ink)
  place(g, W, H, fx, 0.6, LOOK.concreteDark)
  for (const k of SPOTS) {
    const p = LOST.at[k], x = W * p.x, y = H * p.y, w = W * 0.42, h = H * 0.235, hit = s.pick === k
    // found: he comes up behind the sign that says where he was
    if (hit && k === s.truth) sprite(g, 'u-boy', x, y - h * 0.34, {h: h * 0.8, tint: club})
    g.save(); g.translate(x, y); if (hit) g.scale(1.05, 1.05)
    /* on their rods from the roof, all the way up */ g.lineWidth = 6; g.strokeStyle = LOOK.steelDark; for (const m of [-1, 1]) { g.beginPath(); g.moveTo(m * w * 0.3, -h / 2); g.lineTo(m * w * 0.3, p.y < 0.5 ? -y : -h * 0.86); g.stroke() }
    shade(g, 22, 10, 0.6); rr(g, -w / 2, -h / 2, w, h, 14); g.fillStyle = club; g.fill(); noShadow(g)
    g.fillStyle = lin(g, -w / 2, -h / 2, w / 2, h / 2, [[0, alpha(LOOK.white, 0.28)], [0.4, alpha(LOOK.white, 0)], [1, alpha(LOOK.shadow, 0.35)]]); g.fill()
    rr(g, -w / 2 + 9, -h / 2 + 9, w - 18, h - 18, 8); g.strokeStyle = LOOK.paper; g.lineWidth = 4; g.stroke()
    spotSign(g, k, 0, -h * 0.13, h * 0.2, LOOK.paper); lettering(g, bw('hood.board.spot.' + k), 0, h * 0.31, h * 0.17, LOOK.paper, w * 0.84); g.restore()
  }
  g.fillStyle = lin(g, 0, H * 0.76, 0, H, [[0, alpha(LOOK.night, 0)], [0.2, LOOK.night]]); g.fillRect(-20, H * 0.76, W + 40, H * 0.26)
  ;([['f-old', s.a, LOOK.coat4], ['f-mum', s.b, LOOK.coat1]] as const).forEach(([who, list, tint], k) => {
    const x = W * (0.02 + k * 0.49)
    sprite(g, who, x + W * 0.1, H * 1.0, {h: H * 0.2, tint})
    rr(g, x + W * 0.17, H * 0.79, W * 0.29, H * 0.18, 18); shade(g, 12, 5, 0.5); g.fillStyle = LOOK.paper; g.fill(); noShadow(g); g.beginPath(); g.moveTo(x + W * 0.175, H * 0.88); g.lineTo(x + W * 0.145, H * 0.905); g.lineTo(x + W * 0.175, H * 0.92); g.fill()
    list.forEach((q, i) => spotSign(g, q, x + W * (0.245 + i * 0.14), H * 0.875, W * 0.044, LOOK.inkDark))
  })
  g.fillStyle = lin(g, 0, H * 0.94, 0, H * 1.01, [[0, alpha(LOOK.night, 0)], [1, LOOK.night]]); g.fillRect(-20, H * 0.94, W + 40, H * 0.1)
}}

/** LEAFLET LEDGER: people going past on a pavement, a pile that gets thin, and then a hand with nothing in it */
const WALKERS = ['w-man', 'w-mum', 'w-old', 'w-teen', 'w-big', 'w-girl'] as const
const walk = (who: string, t: number, k = 0) => `${who}${Math.floor((t + k) * 5.2) % 4}` as SpriteId
export const ledgerScene: Scene = {aspect: FULL, draw(g, W, H, st, ink, now, fx) {
  const s = st as unknown as Ledger, club = clubOf(ink)
  place(g, W, H, fx, 0.35); pavement(g, W, H, 0.5, 0, fx.stage?.set)
  s.passers.forEach((x, k) => {
    if (x <= -0.1 || x >= 1.12) return
    const near = s.phase === 'hand' && x > 0 && x < 1, m = W * 0.27, y = H * 0.79
    foot(g, W * x, y, W * 0.12, 0.6); sprite(g, walk(WALKERS[k % 6]!, s.t, k * 0.17), W * x, y, {m, tint: COATS[k % 6]!})
    if (near) chalkArrow(g, W * x, y - m * 1.98 - (fx.reduced ? 0 : Math.abs(Math.sin(now * 4 + k)) * 10), W * 0.05, Math.PI / 2, LOOK.paper)
  })
  // the pile in his hand; when the last one has gone the hand is still out, open, and there is nothing in it
  if (s.phase === 'empty') { reach(g, 'palm', W * 0.5, H * (0.82 - 0.04 * (fx.reduced ? 1 : ease(s.pt / 0.6))), H * 0.5, -0.08, {sleeve: LOOK.coat3}); return }
  // the pile stands in his fingers, its front leaf to us; it gets thinner with every one that goes
  const cx = W * 0.5, cy = H * 0.86, fw = W * 0.24, fh = W * 0.33, left = LEDGER.leaflets - s.given
  if (left > 0) holds(g, 'pinch', cx - fw * 0.36, cy + fh * 0.4, H * 0.42, 0.42, () => { for (let k = left - 1; k >= 0; k--) flyer(g, cx + k * 5, cy - k * 4, fw, fh, -0.06 + k * 0.012, club, k === 0) }, {sleeve: LOOK.coat3, flip: true})
}}

/** a leaflet of the hall: the club's band with the megaphone on it, the lines, the box to sign */
function flyer(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, rot: number, club: string, face: boolean): void {
  paper(g, x, y, w, h, {rot}); if (!face) return
  g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = club; g.fillRect(-w * 0.44, -h * 0.45, w * 0.88, h * 0.3)
  g.fillStyle = LOOK.paper; g.beginPath(); g.moveTo(-w * 0.2, -h * 0.34); g.lineTo(-w * 0.04, -h * 0.34); g.lineTo(w * 0.2, -h * 0.42); g.lineTo(w * 0.2, -h * 0.19); g.lineTo(-w * 0.04, -h * 0.27); g.lineTo(-w * 0.2, -h * 0.27); g.closePath(); g.fill(); g.fillRect(-w * 0.14, -h * 0.27, w * 0.07, h * 0.07)
  g.fillStyle = alpha(LOOK.inkDark, 0.75); g.fillRect(-w * 0.36, -h * 0.08, w * 0.72, h * 0.035); g.fillStyle = alpha(LOOK.inkDark, 0.4); for (let i = 0; i < 4; i++) g.fillRect(-w * 0.36, h * (0.02 + i * 0.065), w * (i === 3 ? 0.4 : 0.72), h * 0.018)
  g.fillStyle = club; g.fillRect(-w * 0.36, h * 0.33, w * 0.34, h * 0.07); g.restore()
}

/** PLATFORM RUN and CONCOURSE WALK: a way through people crossing; the bus that will not wait; five fans and three seats */
/** the bus at the kerb, side on: a roof that takes the light, one band of glass with the seats behind it, its wheels and the step under the open door */
function busBack(g: CanvasRenderingContext2D, W: number, H: number, k: number, color: string): void {
  const x0 = W * 0.03, w = W * 0.94, top = -H * 0.09, low = H * 0.142, body = () => rr(g, x0, top, w, low - top, 26)
  shade(g, 30, 16, 0.7); body(); g.fillStyle = lin(g, 0, top, 0, low, [[0, mix(color, LOOK.white, 0.25)], [0.12, color], [0.62, color], [1, mix(color, LOOK.shadow, 0.5)]]); g.fill(); noShadow(g)
  g.save(); body(); g.clip()
  // the lights are on inside: glass, the seat backs against it, a grab rail
  const y0 = -H * 0.035, h = H * 0.088
  for (const [a, n] of [[0.055, 3], [0.625, 3]] as const) for (let i = 0; i < n; i++) {
    const x = W * (a + i * 0.107), q = W * 0.1; rr(g, x, y0, q, h, 9); g.fillStyle = lin(g, 0, y0, 0, y0 + h, [[0, mix(LOOK.night, LOOK.glowSoft, 0.55)], [1, mix(LOOK.night, LOOK.glowSoft, 0.28)]]); g.fill()
    g.fillStyle = alpha(LOOK.night, 0.7); rr(g, x + q * 0.12, y0 + h * 0.52, q * 0.34, h * 0.5, 7); g.fill(); rr(g, x + q * 0.56, y0 + h * 0.52, q * 0.34, h * 0.5, 7); g.fill()
    g.fillStyle = alpha(LOOK.white, 0.14); g.beginPath(); g.moveTo(x + q * 0.55, y0); g.lineTo(x + q * 0.8, y0); g.lineTo(x + q * 0.35, y0 + h); g.lineTo(x + q * 0.1, y0 + h); g.fill()
    g.strokeStyle = LOOK.bakelite; g.lineWidth = 5; rr(g, x, y0, q, h, 9); g.stroke()
  }
  g.fillStyle = alpha(LOOK.paper, 0.85); g.fillRect(x0, H * 0.066, w, H * 0.006); g.fillStyle = alpha(LOOK.shadow, 0.3); g.fillRect(x0, H * 0.115, w, 3)
  g.restore()
  for (const x of [0.2, 0.8]) { disc(g, W * x, H * 0.142, W * 0.058, LOOK.night); disc(g, W * x, H * 0.142, W * 0.032, lin(g, 0, H * 0.12, 0, H * 0.165, [[0, LOOK.chrome], [1, LOOK.chromeDark]])); disc(g, W * x, H * 0.142, W * 0.011, LOOK.bakelite) }
  // the door: the lit step inside, and its two leaves closing on it
  const dy = -H * 0.045, dh = H * 0.185; g.fillStyle = lin(g, 0, dy, 0, dy + dh, [[0, LOOK.glowSoft], [0.7, mix(LOOK.glowSoft, LOOK.night, 0.35)], [1, mix(LOOK.glowSoft, LOOK.night, 0.6)]]); g.fillRect(W * 0.395, dy, W * 0.21, dh)
  g.fillStyle = LOOK.steelDark; g.fillRect(W * 0.395, dy + dh * 0.82, W * 0.21, dh * 0.18); g.fillStyle = LOOK.steelHi; g.fillRect(W * 0.395, dy + dh * 0.82, W * 0.21, 4)
  g.strokeStyle = LOOK.brassHi; g.lineWidth = 6; g.beginPath(); g.moveTo(W * 0.5, dy); g.lineTo(W * 0.5, dy + dh * 0.82); g.stroke()
  const open = W * 0.095 * k
  for (const m of [-1, 1]) { const x = W * 0.5 + (m < 0 ? -W * 0.105 : open), q = Math.max(1, W * 0.105 - open); g.fillStyle = LOOK.bakelite; g.fillRect(x, dy, q, dh); g.fillStyle = alpha(LOOK.glass, 0.5); g.fillRect(x + 4, dy + 5, Math.max(0, q - 8), dh * 0.86) }
}
export const runScene: Scene = {aspect: FULL, draw(g, W, H, st, ink, now, fx) {
  const s = st as unknown as Run, abroad = s.act === 'concourse-walk', club = clubOf(ink)
  if (s.phase === 'flow') {
    pavement(g, W, H, 0.15, 0); const k = Math.max(0, 1 - s.pt / (abroad ? RUN.walkS : RUN.busS))
    if (abroad) {
      // up the steps, into the light of the ground
      const top = -H * 0.24, foot0 = H * 0.17, l = W * 0.29, wd = W * 0.42
      g.fillStyle = lin(g, 0, top, 0, foot0, [[0, LOOK.night], [0.5, LOOK.concreteDark], [1, LOOK.concrete]]); g.fillRect(-20, top, W + 40, foot0 - top); texture(g, '/life/rush/tex/concrete-albedo.webp', -20, top, W + 40, foot0 - top, 0.5, 'overlay')
      g.fillStyle = lin(g, 0, H * 0.02, 0, H * 0.1, [[0, club], [1, mix(club, LOOK.shadow, 0.25)]]); g.fillRect(-20, H * 0.03, W + 40, H * 0.03)
      // the mouth: its own thickness in the dark, the sky of the ground beyond, and the flight of steps that fills it
      shade(g, 20, 10, 0.6); g.fillStyle = LOOK.bakelite; g.fillRect(l - W * 0.025, -H * 0.13, wd + W * 0.05, foot0 + H * 0.13); noShadow(g)
      g.fillStyle = lin(g, 0, -H * 0.11, 0, H * 0.06, [[0, LOOK.sky], [1, LOOK.paper]]); g.fillRect(l, -H * 0.11, wd, H * 0.2)
      for (let i = 0; i < 6; i++) { const y = H * (0.035 + i * 0.0225), h = H * 0.0228; g.fillStyle = mix(LOOK.concreteHi, LOOK.concreteDark, 0.75 - i * 0.1); g.fillRect(l, y, wd, h); g.fillStyle = mix(LOOK.concreteHi, LOOK.paper, 0.3); g.fillRect(l, y, wd, h * 0.3) }
      for (const m of [0, 1]) { g.fillStyle = lin(g, l + m * wd, 0, l + m * wd + (m ? -1 : 1) * W * 0.05, 0, [[0, alpha(LOOK.shadow, 0.6)], [1, alpha(LOOK.shadow, 0)]]); g.fillRect(m ? l + wd - W * 0.05 : l, -H * 0.11, W * 0.05, foot0 + H * 0.11) }
      g.fillStyle = rad(g, W * 0.5, H * 0.1, 0, W * 0.6, [[0, alpha(LOOK.paper, 0.5 * k + 0.12)], [1, alpha(LOOK.paper, 0)]]); g.fillRect(0, 0, W, H * 0.6)
    } else {
      // the station's street behind the bus: over its roof there was only black (26.12.2026)
      const top = -H * 0.24, h = H * 0.15 - top, plate = fx.stage?.plate
      if (plate) texture(g, plate, -20, top, W + 40, h); g.fillStyle = lin(g, 0, top, 0, H * 0.15, [[0, alpha(LOOK.night, 0.8)], [0.5, alpha(LOOK.night, 0.45)], [1, alpha(LOOK.night, 0.6)]]); if (plate) g.fillRect(-20, top, W + 40, h)
      g.fillStyle = LOOK.concrete; g.fillRect(-20, H * 0.15, W + 40, H * 0.02); busBack(g, W, H, k, club) }
    const M = (y: number) => W * (0.075 + 0.105 * Math.max(0, y))
    const draw: {y: number; go: () => void}[] = s.crowd.flatMap((c, i) => [-1, 1].map((m, j) => ({y: c.y + j * 0.004, go: () => { const x = W * (c.x + m * c.w * 0.55), y = H * (c.y + 0.035); foot(g, x, y, M(c.y) * 0.42, 0.55); sprite(g, walk(WALKERS[(i * 2 + j) % 6]!, s.t * Math.abs(c.v) * 4, i * 0.3 + j * 0.4), x, y, {m: M(c.y), tint: COATS[(i + j * 2) % 6]!, flip: c.v < 0}) }})))
    const step = s.aim ? Math.floor(s.t * 7) % 4 : 1
    if (abroad) draw.push({y: s.dad.y, go: () => { /* beside him and a step behind, never walking through him */ const x = W * (s.dad.x + 0.1); foot(g, x, H * (s.dad.y + 0.035), M(s.dad.y) * 0.42); sprite(g, `b-dad${s.aim ? Math.floor(s.t * 6) % 4 : 1}` as SpriteId, x, H * (s.dad.y + 0.035), {m: M(s.dad.y), tint: LOOK.coat4}) }})
    draw.push({y: s.hero.y, go: () => { foot(g, W * s.hero.x, H * (s.hero.y + 0.035), M(s.hero.y) * 0.45, 0.65); sprite(g, (s.aim && !abroad ? `r-me${Math.floor(s.t * 8) % 3}` : `b-me${step}`) as SpriteId, W * s.hero.x, H * (s.hero.y + 0.035), {m: M(s.hero.y), tint: club}) }})
    if (s.aim) { g.strokeStyle = alpha(LOOK.paper, 0.7); g.lineWidth = 5; g.beginPath(); g.ellipse(W * s.aim.x, H * s.aim.y, W * 0.045, W * 0.016, 0, 0, TAU); g.stroke() }
    draw.sort((a, b) => a.y - b.y).forEach(d => d.go()); vignette(g, W, H, 0.35); return
  }
  if (s.phase === 'rival') {
    // the only bus left is theirs: grey, full, its doors going
    const k = Math.max(0, 1 - s.pt / RUN.rivalS)
    road(g, W, H); shade(g, 30, 16, 0.6); rr(g, W * 0.04, H * 0.06, W * 0.92, H * 0.6, 34); g.fillStyle = lin(g, 0, 0, 0, H * 0.66, [[0, LOOK.steelHi], [1, LOOK.steel]]); g.fill(); noShadow(g)
    for (const [x, f] of [[0.17, 'f-big'], [0.83, 'f-man']] as const) { g.save(); rr(g, W * (x - 0.1), H * 0.12, W * 0.2, H * 0.24, 14); g.fillStyle = LOOK.night; g.fill(); g.clip(); sprite(g, f, W * x, H * 0.37, {h: H * 0.2, tint: LOOK.coat3}); g.restore() }
    g.fillStyle = LOOK.glowSoft; g.fillRect(W * 0.32, H * 0.12, W * 0.36, H * 0.52); for (let i = 0; i < 3; i++) { g.fillStyle = i % 2 ? LOOK.steelDark : LOOK.steel; g.fillRect(W * 0.32, H * (0.55 + i * 0.03), W * 0.36, H * 0.03) }
    const o = W * 0.17 * k; for (const m of [-1, 1]) { const x = W * 0.5 + (m < 0 ? -W * 0.18 : o); g.fillStyle = alpha(LOOK.steelDark, 0.96); g.fillRect(x, H * 0.12, W * 0.18 - o, H * 0.52); g.strokeStyle = LOOK.steelHi; g.lineWidth = 5; g.strokeRect(x, H * 0.12, W * 0.18 - o, H * 0.52) }
    foot(g, W * 0.5, H * 0.95, W * 0.16); sprite(g, 'b-me1', W * 0.5, H * 0.96, {h: H * 0.38, tint: club}); chalkArrow(g, W * 0.76, H * 0.76 - (fx.reduced ? 0 : Math.abs(Math.sin(now * 4)) * 14), W * 0.06, -Math.PI / 2, LOOK.paper); return
  }
  // the cab: three seats behind, the tray for the fare, and five on the kerb
  road(g, W, H); shade(g, 26, 12, 0.6); rr(g, W * 0.08, H * 0.04, W * 0.84, H * 0.46, 40); g.fillStyle = LOOK.night; g.fill(); noShadow(g)
  RUN.seats.forEach((p, k) => { rr(g, W * (p.x - 0.095), H * (p.y - 0.17), W * 0.19, H * 0.29, 22); g.fillStyle = lin(g, 0, H * 0.07, 0, H * 0.36, [[0, LOOK.leather], [1, LOOK.bakelite]]); g.fill(); g.strokeStyle = alpha(LOOK.brassHi, 0.4); g.lineWidth = 3; g.setLineDash([7, 6]); g.stroke(); g.setLineDash([])
    const f = s.fans.find(q => q.seat === k); if (f) fan(f, p.x, p.y + 0.12) })
  rr(g, W * 0.3, H * 0.375, W * 0.4, H * 0.09, 14); g.fillStyle = LOOK.steelDark; g.fill(); g.strokeStyle = LOOK.steelHi; g.lineWidth = 4; g.stroke(); for (let k = 0; k < s.paid; k++) disc(g, W * (0.4 + k * 0.1), H * 0.42, W * 0.032, LOOK.copperHi)
  g.fillStyle = LOOK.concrete; g.fillRect(-20, H * 0.915, W + 40, H * 0.12); g.fillStyle = LOOK.concreteHi; g.fillRect(-20, H * 0.915, W + 40, 8)
  function fan(f: Run['fans'][number], x: number, y: number) { const i = s.fans.indexOf(f); sprite(g, f.kid ? 'f-boy' : (['f-man', 'f-teen', 'f-big', 'f-mum', 'f-old'] as const)[i]!, W * x, H * y, {m: W * 0.225, tint: f.kid ? club : COATS[i]!}) }
  s.fans.forEach((f, i) => { if (f.seat === null && !(s.held?.k === 'fan' && s.held.i === i)) fan(f, f.p.x, f.p.y + 0.1) })
  s.coins.forEach((c, i) => { shade(g, 8, 4, 0.6); disc(g, W * c.x, H * c.y, W * 0.034, rad(g, W * c.x - 6, H * c.y - 6, 2, W * 0.036, [[0, LOOK.copperHi], [1, LOOK.copper]])); noShadow(g); void i })
  if (s.held?.k === 'fan') { const f = s.fans[s.held.i]!; fan(f, f.p.x, f.p.y + 0.1) }
}}

/** DAD'S PACE: the two of them from behind on the way home, his foot on the ground with a ring; then the phone */
export const paceScene: Scene = {aspect: FULL, draw(g, W, H, st, ink, now, fx) {
  const s = st as unknown as Pace, club = clubOf(ink)
  if (s.phase === 'walk') {
    // the slabs come toward them with each step
    place(g, W, H, fx, 0.4); pavement(g, W, H, 0.42, fx.reduced ? 0 : (s.pt / s.period) % 1, fx.stage?.set)
    const near = Math.round(s.pt / s.period) * s.period, e = s.pt - near, hot = Math.abs(e) <= PACE.win, ahead = near - s.pt > 0 ? near - s.pt : near + s.period - s.pt
    const beat = Math.floor((s.pt / s.period) * 2 + 0.5) % 4, dx = W * 0.41, y = H * 0.85, m = W * 0.36
    closing(g, dx + (beat < 2 ? -1 : 1) * W * 0.035, y - 8, W * 0.055, hot ? 0 : Math.min(1, ahead / s.period), hot, ink)
    foot(g, dx, y, W * 0.2, 0.7); sprite(g, `b-dad${beat}` as SpriteId, dx, y, {m, tint: LOOK.coat4})
    const x = W * (0.63 + s.gap * 0.35), my = y - H * s.gap * 0.28, mine = Math.floor((s.pt / s.period) * 2 + 0.5 + s.gap * 3 + 8) % 4
    foot(g, x, my, W * 0.18, 0.6); sprite(g, `b-me${mine}` as SpriteId, x, my, {m: m * (1 - s.gap * 0.25), tint: club}); vignette(g, W, H, 0.45); return
  }
  place(g, W, H, fx, 0.6); g.fillStyle = rad(g, W * 0.5, H * 0.45, 0, W * 0.7, [[0, alpha(LOOK.foilHi, 0.3)], [1, alpha(LOOK.foilHi, 0)]]); g.fillRect(0, 0, W, H)
  const y = H * (s.out ? 0.5 : 0.98), hand = (what: () => void) => holds(g, 'pinch', W * 0.7, y + H * 0.3, H * 0.42, -0.35, what, {sleeve: club, flip: true})
  if (!s.out) hand(() => { prop(g, 'propPhone2020', W * 0.5, y, H * 0.78) })
  if (!s.out) { chalkArrow(g, W * 0.5, H * 0.42 - (fx.reduced ? 0 : Math.abs(Math.sin(now * 4)) * 16), W * 0.07, -Math.PI / 2, LOOK.paper); return }
  // in his own hand: the phone hung over the road (26.12.2026)
  hand(() => { prop(g, 'propPhone2020', W * 0.5, y, H * 0.78); /* whoever he rings is not the man beside him */ sprite(g, 'friend', W * 0.5, H * 0.52, {h: H * 0.27, tint: LOOK.coat2, melt: true}) })
  beacon(g, W * PACE.call.x, H * PACE.call.y, W * 0.085, now, LOOK.white, fx.reduced); disc(g, W * PACE.call.x, H * PACE.call.y, W * 0.08, club)
  g.save(); g.translate(W * PACE.call.x, H * PACE.call.y); g.rotate(-0.8); g.strokeStyle = LOOK.white; g.lineWidth = 14; g.lineCap = 'round'; g.beginPath(); g.arc(0, -W * 0.03, W * 0.04, 0.5, Math.PI - 0.5); g.stroke(); g.restore()
}}

/** DRUM TEMPO: three blocks of the stand over the drum; the one he faces is lit, and a block that holds jumps as one */
export const drumScene: Scene = {aspect: FULL, draw(g, W, H, st, ink, now, fx) {
  const s = st as unknown as Drum, club = clubOf(ink), ph = beatPhase(s.tr), near = Math.min(ph, 1 - ph)
  place(g, W, H, fx, 0.6, LOOK.concreteDark)
  for (let r = 0; r < 4; r++) {
    const m = W * (0.15 + r * 0.022), y = H * (0.27 + r * 0.105)
    s.tr.sections.forEach((x, k) => {
      const cx = W * (0.18 + k * 0.32), on = s.tr.target === k, with3 = x.coh * x.eng
      for (let c = 0; c < 3; c++) {
        const i = r * 9 + k * 3 + c, up = hash(i * 7) < 0.25 + 0.75 * with3, off = (hash(i * 3) - 0.5) * (1 - x.coh) * 2 + x.err
        const hop = fx.reduced || !up ? 0 : Math.max(0, Math.cos((ph + off) * TAU)) * W * 0.022
        const who = (up ? FACES[i % 5]!.replace('f-', 'u-') : FACES[i % 5]!) as SpriteId, px = cx + (c - 1) * W * 0.088
        sprite(g, who, px, y - hop, {m, tint: hash(i) < 0.3 + 0.7 * with3 ? club : COATS[i % 6]!})
        // a block he does not face is in the shade, never a block of glass (the seats showed through them, 26.12.2026)
        if (!on) sprite(g, who, px, y - hop, {m, dark: LOOK.night, alpha: 0.4})
      }
    })
    tread(g, W, y - 2, H * 0.03, 0.3 + r * 0.16)
  }
  // the light on the block he faces: soft at its edges, and it ends on the people, not on a line
  const tx = W * (0.18 + s.tr.target * 0.32); g.save(); g.globalCompositeOperation = 'screen'; g.fillStyle = lin(g, 0, -H * 0.35, 0, H * 0.62, [[0, alpha(LOOK.glowSoft, 0)], [0.5, alpha(LOOK.glowSoft, 0.07)], [0.75, alpha(LOOK.glowSoft, 0.05)], [1, alpha(LOOK.glowSoft, 0)]])
  for (let q = 0; q < 7; q++) { const e = 0.35 + q * 0.14; g.beginPath(); g.moveTo(tx - W * 0.02 * e, -H * 0.4); g.lineTo(tx + W * 0.02 * e, -H * 0.4); g.lineTo(tx + W * 0.19 * e, H * 0.62); g.lineTo(tx - W * 0.19 * e, H * 0.62); g.fill() } g.restore()
  g.fillStyle = lin(g, 0, H * 0.6, 0, H, [[0, alpha(LOOK.night, 0)], [0.35, LOOK.night]]); g.fillRect(-20, H * 0.6, W + 40, H * 0.42)
  const hit = near < 0.1 ? 1 - near / 0.1 : 0, y = H * 1.03; sprite(g, 'drum', W * 0.5, y, {h: H * 0.37, tint: club})
  closing(g, W * 0.5, H * 0.79, W * 0.11, near * 2, near < 0.13, ink)
  beats(g, W * (0.6 - 0.05 * hit), H * (0.725 + 0.055 * hit), W * 0.062, -0.1 - 0.2 * hit)
  for (let k = 0; k < 3; k++) { rr(g, W * (0.18 + k * 0.32) - W * 0.1, H * 0.655, W * 0.2, 10, 5); g.fillStyle = alpha(LOOK.paper, 0.25); g.fill(); rr(g, W * (0.18 + k * 0.32) - W * 0.1, H * 0.655, Math.max(10, W * 0.2 * s.tr.sections[k]!.coh), 10, 5); g.fillStyle = club; g.fill() }
  if (s.done && unity(s.tr) > 0.6) beacon(g, W * 0.5, H * 0.79, W * 0.3, now, LOOK.paper, fx.reduced)
}}
