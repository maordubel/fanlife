/**
 * LIFE · the hood — THE CLOSE-UPS THAT ARE A PITCH OR A STAGE: a trial on dust, a combination in the last minute, a live
 * microphone on the line, the last song of the night. Rules, hit areas and flags stay in each act's own file.
 */
import {COMBO, type Combo} from '../arcs'
import {boardShows, coneAt, ENCORE, fiftyY, MIC, TRIALS, trialsLoose, type Encore, type Mic, type Trials} from '../bible'
import {closing, chalkArrow, clubOf, COATS, farStand, foot, lettering, paperName, pitch, place} from './ground'
import type {Scene} from './index'
import {holds} from './kit'
import {LOOK} from './look'
import {alpha, beacon, disc, lin, mix, noShadow, paper, rad, rr, shade, TAU, texture, vignette, wood, type G} from './paint'
import {closeUp, sprite, type SpriteId} from './sprites'

const FULL = 720 / 900
const ball = (g: G, x: number, y: number, h: number) => { foot(g, x, y, h * 0.6, 0.6); sprite(g, 'ball', x, y, {h}) }
const goal = (g: G, W: number, H: number, y: number, w: number, h: number) => {
  g.strokeStyle = alpha(LOOK.paper, 0.35); g.lineWidth = 2; for (let i = 0; i <= 16; i++) { g.beginPath(); g.moveTo(W * (0.5 - w / 2 + w * i / 16), H * (y - h)); g.lineTo(W * (0.5 - w / 2 + w * i / 16), H * y); g.stroke() } for (let i = 0; i <= 6; i++) { g.beginPath(); g.moveTo(W * (0.5 - w / 2), H * (y - h * i / 6)); g.lineTo(W * (0.5 + w / 2), H * (y - h * i / 6)); g.stroke() }
  g.strokeStyle = LOOK.white; g.lineWidth = 10; g.lineCap = 'round'; g.beginPath(); g.moveTo(W * (0.5 - w / 2), H * y); g.lineTo(W * (0.5 - w / 2), H * (y - h)); g.lineTo(W * (0.5 + w / 2), H * (y - h)); g.lineTo(W * (0.5 + w / 2), H * y); g.stroke()
}

/** THE TRIAL ON DUST: cones that come at him, one clean tackle, one ball that is nobody's, one name on a card */
export const trialsScene: Scene = {aspect: FULL, draw(g, W, H, st, ink, now, fx) {
  const s = st as unknown as Trials, club = clubOf(ink), run = Math.floor(s.t * 8) % 3
  place(g, W, H, fx, 0.3); if (s.phase !== 'sign') { pitch(g, W, H, 0.17, true); goal(g, W, H, 0.185, 0.34, 0.085) }
  if (s.phase === 'cones') {
    for (let k = TRIALS.cones - 1; k >= s.cone; k--) {
      const y = 0.75 - (coneAt(k) - s.pt) * 0.22, side = s.sides[k] === 'L' ? -1 : 1; if (y < 0.2) continue
      const near = (y - 0.17) / 0.6, x = 0.5 + side * (0.07 + 0.12 * near), hot = Math.abs(s.pt - coneAt(k)) <= TRIALS.win
      foot(g, W * x, H * y + 8, W * 0.1 * near); sprite(g, 'cone', W * x, H * y + 12, {h: W * (0.05 + 0.17 * near)})
      if (k === s.cone) chalkArrow(g, W * (x + side * (0.09 + 0.1 * near)), H * y - W * 0.05 * near, W * (0.02 + 0.045 * near) * (hot ? 1.25 : 1), side < 0 ? Math.PI : 0, hot ? LOOK.white : alpha(LOOK.paper, 0.8))
    }
    const lean = s.cone > 0 && s.pt - coneAt(s.cone - 1) < 0.35 ? (s.sides[s.cone - 1] === 'L' ? -1 : 1) : 0, x = W * (0.5 + lean * 0.09)
    foot(g, x, H * 0.945, W * 0.15, 0.6); sprite(g, `r-me${run}` as SpriteId, x, H * 0.95, {m: W * 0.31, tint: club, rot: lean * 0.12}); ball(g, x + W * 0.09 * (lean || 1), H * 0.955, W * 0.075)
  } else if (s.phase === 'tackle') {
    const ax = 0.5 + Math.sin(s.pt * 2.3) * 0.25 + Math.sin(s.pt * 5.1) * 0.06, loose = trialsLoose(s), way = Math.cos(s.pt * 2.3) > 0 ? 1 : -1, bx = ax + way * (loose ? 0.15 : 0.065)
    foot(g, W * ax, H * 0.59, W * 0.13, 0.6); sprite(g, `w-teen${Math.floor(s.t * 7) % 4}` as SpriteId, W * ax, H * 0.595, {m: W * 0.25, flip: way < 0, tint: LOOK.paper}); ball(g, W * bx, H * 0.605, W * 0.07)
    if (loose) closing(g, W * bx, H * 0.605 - W * 0.035, W * 0.07, 0, true, ink)
    foot(g, W * 0.5, H * 0.965, W * 0.17, 0.6); sprite(g, 'b-me2', W * 0.5, H * 0.97, {m: W * 0.33, tint: club})
  } else if (s.phase === 'fifty') {
    const y = fiftyY(s.pt), mid = (TRIALS.fiftyWin[0] + TRIALS.fiftyWin[1]) / 2, k = Math.max(0, (mid - y) / 0.4), hot = y >= TRIALS.fiftyWin[0] && y <= TRIALS.fiftyWin[1], in1 = 0.2 * Math.min(1, s.pt / TRIALS.fiftyRoll)
    closing(g, W * 0.5, H * mid, W * 0.075, k, hot, ink); ball(g, W * 0.5, H * y + W * 0.035, W * (0.045 + 0.05 * y))
    for (const m of [-1, 1]) { const x = W * (0.5 + m * (0.42 - in1)); foot(g, x, H * 0.62, W * 0.14, 0.6); sprite(g, `${m < 0 ? 'w-me' : 'w-teen'}${Math.floor(s.t * 8 + (m > 0 ? 2 : 0)) % 4}` as SpriteId, x, H * 0.625, {m: W * 0.25, flip: m > 0, tint: m < 0 ? club : LOOK.paper}) }
  } else {
    // the coach holds his board out to him: the paper stood in the air over the pitch until 26.12.2026
    holds(g, 'pinch', W * 0.2, H * 0.235, H * 0.42, Math.PI - 0.42, () => {
      shade(g, 34, 20, 0.55); rr(g, W * 0.045, H * 0.19, W * 0.91, H * 0.66, 18); g.fillStyle = LOOK.woodDark; g.fill(); noShadow(g); wood(g, W * 0.045, H * 0.19, W * 0.91, H * 0.66, {seed: 23, r: 18, vertical: true})
      paper(g, W * 0.5, H * 0.53, W * 0.84, H * 0.56, {rot: -0.01}); shade(g, 8, 5, 0.5); rr(g, W * 0.4, H * 0.178, W * 0.2, H * 0.062, 10); g.fillStyle = lin(g, 0, H * 0.178, 0, H * 0.24, [[0, LOOK.steelHi], [1, LOOK.steelDark]]); g.fill(); noShadow(g)
    }, {sleeve: LOOK.coat3, flip: true})
    paperName(g, W, H, {y: 0.62, x0: 0.18, x1: 0.82, k: Math.min(1, s.ink / TRIALS.signLen), club, now, still: fx.reduced}) }
  if (s.phase !== 'sign') vignette(g, W, H, 0.3)
}}

/** THE LAST MINUTE: out to the left, back through the middle, then the right corner of the goal */
export const comboScene: Scene = {aspect: FULL, draw(g, W, H, st, ink, now, fx) {
  const s = st as unknown as Combo, club = clubOf(ink); farStand(g, W, 0, H * 0.2, now, fx.reduced, club, s.k / 3); pitch(g, W, H, 0.2); goal(g, W, H, 0.29, 0.42, 0.125)
  g.strokeStyle = alpha(LOOK.paper, 0.8); g.lineWidth = 6; g.strokeRect(W * 0.14, H * 0.292, W * 0.72, H * 0.13)
  const last = s.k > 0 ? s.at[s.k - 1]! : 0, m = Math.min(1, (s.t - last) / 0.45), run = Math.floor(s.t * 8) % 3
  // where the ball goes with every move: his feet, the mate's, ahead of him, the net
  const spot = [[0.52, 0.83], [0.21, 0.6], [0.56, 0.62], [0.655, 0.255]] as const, a = spot[Math.max(0, s.k - 1)]!, b = spot[s.k]!, bx = a[0] + (b[0] - a[0]) * m, by = a[1] + (b[1] - a[1]) * m - Math.sin(m * Math.PI) * (s.k === 3 ? 0.06 : 0.02)
  const hx = 0.47 + (s.k > 1 ? 0.03 : 0), hy = s.k > 1 ? 0.72 : 0.9
  { const kx = W * (0.5 + 0.09 * Math.sin(now * 1.4) * (fx.reduced ? 0 : 1)); foot(g, kx, H * 0.294, W * 0.05, 0.5); sprite(g, 's-man', kx, H * 0.297, {h: H * 0.105, tint: LOOK.steel}) }
  foot(g, W * 0.18, H * 0.63, W * 0.1, 0.6); sprite(g, `r-teen${run}` as SpriteId, W * 0.18, H * 0.635, {m: W * 0.16, tint: club}); foot(g, W * hx, H * hy, W * 0.14, 0.6)
  if (s.k === 3 || (m < 1 && s.k > 0)) sprite(g, 'k-me', W * hx, H * hy + 4, {m: W * (s.k > 1 ? 0.2 : 0.27), tint: club}); else sprite(g, `r-me${run}` as SpriteId, W * hx, H * hy + 4, {m: W * (s.k > 1 ? 0.2 : 0.27), tint: club})
  ball(g, W * bx, H * by + W * 0.02, W * (0.03 + 0.06 * by))
  if (s.k < 3 && !s.done) { const d = s.at[s.k]! - s.t, hot = Math.abs(d) <= COMBO.win, dir = COMBO.dir[COMBO.moves[s.k]!]; closing(g, W * bx, H * by - W * 0.012, W * 0.085, Math.max(0, d) / COMBO.gap, hot, ink); chalkArrow(g, W * 0.82, H * 0.86, W * (hot ? 0.095 : 0.075), dir === 'L' ? Math.PI : dir === 'U' ? -Math.PI / 2 : 0, hot ? LOOK.white : alpha(LOOK.paper, 0.75)) }
  vignette(g, W, H, 0.35)
}}

/** THE MICROPHONE: hold it at the mouth while the crowd pushes; his number comes up on the board; bring it back */
export const micScene: Scene = {aspect: FULL, draw(g, W, H, st, ink, now, fx) {
  const s = st as unknown as Mic, club = clubOf(ink), jolt = fx.reduced ? 0 : Math.hypot(s.v.x, s.v.y) * 60
  farStand(g, W, 0, H * 0.42, now, fx.reduced, club, 0.6); pitch(g, W, H, 0.42); g.fillStyle = alpha(LOOK.night, 0.35); g.fillRect(-20, -20, W + 40, H + 40)
  const hold = s.phase === 'hold'
  if (hold) {
    // the ring is under his chin, where the head of the mic goes: it lay over his eyes and mouth (26.12.2026)
    const face = closeUp('f-star', W * MIC.cue.x, H * (MIC.cue.y - 0.04), H * 0.36); sprite(g, 'f-star', face.x + Math.sin(now * 9) * jolt * 0.3, face.y, {h: face.h, tint: club})
    const ok = Math.hypot(s.mic.x - MIC.cue.x, s.mic.y - MIC.cue.y) <= MIC.cueR
    g.strokeStyle = ok ? LOOK.white : ink.accent; g.lineWidth = ok ? 6 : 10; g.setLineDash(ok ? [] : [18, 12]); g.beginPath(); g.arc(W * MIC.cue.x, H * MIC.cue.y, W * 0.125, 0, TAU); g.stroke(); g.setLineDash([])
  } else {
    // the fourth man lifts the board over his head
    const n = boardShows(s), mine = n === s.amit && s.phase === 'board'
    sprite(g, 'u-old', W * 0.5, H * 1.04, {h: H * 0.64, tint: LOOK.night}); shade(g, 26, 14, 0.7); rr(g, W * 0.24, H * 0.13, W * 0.52, H * 0.3, 26); g.fillStyle = LOOK.night; g.fill(); noShadow(g); g.strokeStyle = mine ? LOOK.white : LOOK.steel; g.lineWidth = mine ? 12 : 8; g.stroke()
    g.save(); rr(g, W * 0.27, H * 0.155, W * 0.46, H * 0.25, 14); g.clip(); g.shadowColor = LOOK.led; g.shadowBlur = 26; if (n !== null && s.phase === 'board') lettering(g, String(n), W * 0.5, H * 0.29, W * 0.3, LOOK.led, W * 0.44); else for (let i = 0; i < 3; i++) disc(g, W * (0.42 + i * 0.08), H * 0.28, 9, LOOK.led); noShadow(g); g.fillStyle = alpha(LOOK.night, 0.5); for (let y = 0; y < 30; y++) g.fillRect(W * 0.26, H * 0.15 + y * 8, W * 0.48, 2); g.restore()
    // his number, on the back of the producer's hand-written card
    holds(g, 'pinch', W * 0.13, H * 0.635, H * 0.3, 0.2, () => { paper(g, W * 0.16, H * 0.55, W * 0.23, H * 0.15, {rot: -0.09, lift: 0.4}); lettering(g, String(s.amit), W * 0.16, H * 0.545, W * 0.13, LOOK.inkBlue, W * 0.2, {rot: -0.09}) }, {sleeve: LOOK.coat1})
    if (s.phase === 'pull' && !s.done) chalkArrow(g, W * 0.2, H * 0.8 + (fx.reduced ? 0 : Math.abs(Math.sin(now * 4)) * 18), W * 0.075, Math.PI / 2, LOOK.white)
  }
  // nobody ends in the air over the grass: the foot of the picture goes into the dark, where the air time is written
  g.fillStyle = lin(g, 0, H * 0.8, 0, H * 0.95, [[0, alpha(LOOK.night, 0)], [1, LOOK.night]]); g.fillRect(-20, H * 0.8, W + 40, H * 0.4)
  // his own arm, from his own side: it comes up from under the picture, and the mic stands under the mouth it asks, never over the face
  const x = hold ? s.mic.x : 0.72, y = hold ? s.mic.y - 0.064 : s.pulled ? 1.1 : 0.66, mr = hold ? (x - 0.5) * 0.4 : 0.2, md = W * 0.09, mc = H * y + W * 0.25
  /* once the arm is pulled out the mic went on lying in the dark with no hand on it (26.12.2026) */ if (hold || !s.pulled) holds(g, 'grip', W * x - Math.sin(mr) * md, mc + Math.cos(mr) * md, W * 0.54, mr - 1.2, () => { sprite(g, 'mic', W * x, H * y + W * 0.545, {h: W * 0.6, rot: mr, tint: LOOK.steelDark}) }, {sleeve: LOOK.coat3})
  // on air: the light goes down with the twenty seconds
  if (!s.done) { g.lineCap = 'round'; g.lineWidth = 12; g.strokeStyle = alpha(LOOK.night, 0.6); g.beginPath(); g.moveTo(W * 0.3, H * 0.965); g.lineTo(W * 0.7, H * 0.965); g.stroke(); g.strokeStyle = MIC.live - s.t < 5 ? ink.accent : LOOK.paper; g.beginPath(); g.moveTo(W * 0.3, H * 0.965); g.lineTo(W * (0.3 + 0.4 * Math.max(0, 1 - s.t / MIC.live)), H * 0.965); g.stroke() }
}}

/** THE ENCORE: hands of a hall in front, the lights on the count, notes that come down to the line */
export const encoreScene: Scene = {aspect: FULL, draw(g, W, H, st, ink, now, fx) {
  const s = st as unknown as Encore, club = clubOf(ink), line = 0.78, good = s.notes.filter(n => n.hit === 'good').length / s.notes.length, held = s.held !== null
  // a band's own stage has the lamps and the neck of the guitar; anywhere else it is a song people sing, where they stand: the place behind, and every held note a scarf (a guitar on the terrace said another story, 26.12.2026)
  const gig = fx.stage?.set === 'hall' || fx.stage?.set === 'workshop', top = 0.1, half = (y: number) => W * (0.1 + 0.08 * y)
  if (!gig) { place(g, W, H, fx, 0.5); g.fillStyle = lin(g, 0, H * 0.45, 0, H, [[0, alpha(LOOK.night, 0)], [1, alpha(LOOK.night, 0.85)]]); g.fillRect(-20, 0, W + 40, H + 20) } else {
  g.fillStyle = lin(g, 0, 0, 0, H, [[0, LOOK.night], [0.6, mix(LOOK.night, club, 0.35)], [1, LOOK.night]]); g.fillRect(-20, -20, W + 40, H + 40)
  g.save(); g.globalCompositeOperation = 'screen'
  for (let k = 0; k < 6; k++) { const x = W * (0.05 + k * 0.18), a = (fx.reduced ? 0 : Math.sin(now * 0.8 + k * 1.3) * 0.3) + (k - 2.5) * -0.1, c = k % 2 ? LOOK.paper : club; g.save(); g.translate(x, -10); g.rotate(a); g.fillStyle = lin(g, 0, 0, 0, H * 0.8, [[0, alpha(c, held ? 0.75 : 0.4)], [1, alpha(c, 0)]]); g.beginPath(); g.moveTo(-9, 0); g.lineTo(9, 0); g.lineTo(W * 0.12, H * 0.8); g.lineTo(-W * 0.12, H * 0.8); g.fill(); g.restore() } g.restore()
  // the lane, a neck of a guitar: strings, frets that pass with the beat
  g.fillStyle = lin(g, 0, H * top, 0, H, [[0, alpha(LOOK.woodDark, 0)], [0.2, alpha(LOOK.woodDark, 0.92)], [1, LOOK.woodDark]]); g.beginPath(); g.moveTo(W * 0.5 - half(top), H * top); g.lineTo(W * 0.5 + half(top), H * top); g.lineTo(W * 0.5 + half(1), H); g.lineTo(W * 0.5 - half(1), H); g.fill()
  for (let i = 0; i < 6; i++) { const y = top + ((i / 6 + s.t * ENCORE.speed) % 0.9); g.strokeStyle = alpha(LOOK.steelHi, 0.35 * y); g.lineWidth = 4; g.beginPath(); g.moveTo(W * 0.5 - half(y), H * y); g.lineTo(W * 0.5 + half(y), H * y); g.stroke() }
  for (const m of [-0.6, -0.2, 0.2, 0.6]) { g.strokeStyle = alpha(LOOK.steelHi, 0.5); g.lineWidth = 3; g.beginPath(); g.moveTo(W * 0.5 + half(top) * m, H * top); for (let k = 1; k <= 12; k++) { const y = top + (1 - top) * k / 12; g.lineTo(W * 0.5 + half(y) * m + (held && !fx.reduced ? Math.sin(now * 60 + k) * 3 : 0), H * y) } g.stroke() }
  }
  const cloths = () => { for (const n of s.notes) {
    const y0 = line - (n.at - s.t) * ENCORE.speed, y1 = y0 - n.len * ENCORE.speed; if (y0 < top || y1 > 0.95) continue
    const a = Math.max(top, y1), b = Math.min(0.94, y0), c = n.hit === 'miss' ? LOOK.steelDark : n.hit === 'half' ? LOOK.steel : n.hit === 'good' ? LOOK.white : club
    if (!gig) { // a knitted scarf in the club's two colours, as long as the note
      const wide = (y: number) => half(y) * 0.72, cut = () => { g.beginPath(); g.moveTo(W * 0.5 - wide(a), H * a); g.lineTo(W * 0.5 + wide(a), H * a); g.lineTo(W * 0.5 + wide(b), H * b); g.lineTo(W * 0.5 - wide(b), H * b); g.closePath() }, two = LOOK.paper, gone = n.hit === 'miss' || n.hit === 'half', /* it comes out of the evening above, it is not cut off there */ seen = (c2: string) => { const f = g.createLinearGradient(0, H * top, 0, H * (top + 0.1)); f.addColorStop(0, alpha(c2, 0)); f.addColorStop(1, alpha(c2, 1)); return f }
      g.save(); g.globalAlpha = n.hit === 'miss' ? 0.4 : gone ? 0.65 : 1; shade(g, 18, 8, 0.5); cut(); g.fillStyle = seen(club); g.fill(); noShadow(g); g.save(); cut(); g.clip()
      for (let q = 0, y = y0; y > y1; q++, y -= 0.05) if (q % 2) { g.fillStyle = seen(two); g.fillRect(0, H * (y - 0.05), W, H * 0.05) }
      texture(g, '/life/town/tex/fabric/knit.webp', W * 0.3, H * Math.max(a, top + 0.1), W * 0.4, H * Math.max(0.001, b - Math.max(a, top + 0.1)), 0.4, 'soft-light'); g.restore()
      g.strokeStyle = two; g.lineWidth = 5; for (const [y, d] of [[y0, 1], [y1, -1]] as const) if (y > top && y < 0.94) for (let q = 0; q < 9; q++) { const x = W * 0.5 + wide(y) * (-0.92 + q * 0.23); g.beginPath(); g.moveTo(x, H * y); g.lineTo(x + Math.sin(now * 3 + q) * (fx.reduced ? 0 : 3), H * y + d * 20); g.stroke() }
      if (n.hit === 'good') { cut(); g.strokeStyle = LOOK.white; g.lineWidth = 7; g.stroke() } g.restore(); continue
    }
    g.fillStyle = c; g.beginPath(); g.moveTo(W * 0.5 - half(a) * 0.62, H * a); g.lineTo(W * 0.5 + half(a) * 0.62, H * a); g.lineTo(W * 0.5 + half(b) * 0.62, H * b); g.lineTo(W * 0.5 - half(b) * 0.62, H * b); g.fill(); g.strokeStyle = LOOK.paper; g.lineWidth = 5; g.stroke()
    if (n.hit === null) { rr(g, W * 0.5 - half(b) * 0.7, H * b - 14, half(b) * 1.4, 26, 13); g.fillStyle = LOOK.white; g.fill() }
  } }
  const next = s.notes.find(n => n.hit === null && n.down === null), hot = !!next && Math.abs(s.t - next.at) <= ENCORE.win
  // on a terrace the line is his own two hands on two ropes from the roof: the scarves are tied between them, he pulls each one down and holds it as long as it is sung (they hung in the sky with nobody at either end, 26.12.2026)
  const wd = half(line) * 0.72, hy = H * line, hh = H * 0.3
  const hung = () => { for (const [c, w] of [[alpha(LOOK.shadow, 0.6), 13], [LOOK.dust, 8]] as const) for (const m of [-1, 1]) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); /* from the roof, which on a phone is far over the photograph */ g.moveTo(W * 0.5 + m * half(-0.9) * 0.72, -H * 0.9); g.lineTo(W * 0.5 + m * half(1.5) * 0.72, H * 1.5); g.stroke() } cloths() }
  if (gig) cloths(); else holds(g, 'grip', W * 0.5 - wd, hy, hh, 0.34, () => holds(g, 'grip', W * 0.5 + wd, hy, hh, -0.34, hung, {sleeve: club}), {sleeve: club, flip: true})
  if (gig) { g.lineWidth = hot || held ? 16 : 8; g.strokeStyle = hot || held ? LOOK.white : LOOK.paper; g.lineCap = 'round'; g.beginPath(); g.moveTo(W * 0.27, H * line); g.lineTo(W * 0.73, H * line); g.stroke() }
  if (held || (hot && !gig)) beacon(g, W * 0.5, H * line, W * 0.13, now, LOOK.white, fx.reduced)
  // (his own people, in their colours: seven black shapes stood here until 30.12.2026)
  for (let k = 0; k < 7; k++) { const up = k / 7 < 0.25 + good, hop = fx.reduced ? 0 : Math.abs(Math.sin(now * 5 + k)) * 14; sprite(g, up ? (['u-teen', 'u-girl', 'u-man', 'u-mum'] as const)[k % 4]! : 'f-teen', W * (k * 0.165), H * 1.1 - hop, {h: H * 0.24, tint: k % 3 === 2 ? COATS[k % COATS.length]! : club}) }
  /* under their shoulders it is dark, all the way down the glass */ g.fillStyle = lin(g, 0, H * 0.98, 0, H * 1.08, [[0, alpha(LOOK.night, 0)], [1, LOOK.night]]); g.fillRect(-20, H * 0.98, W + 40, H * 0.4)
  g.fillStyle = rad(g, W * 0.5, H * line, 0, W * 0.5, [[0, alpha(club, held ? 0.4 : 0.12)], [1, alpha(club, 0)]]); g.fillRect(0, 0, W, H)
}}
