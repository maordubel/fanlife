/**
 * THE DESKS — four close-ups of paper work done by hand (round 4):
 *   THREE YESES (three-yeses): the founding table; three job cards, each with its evening ringed on a week strip, and
 *     three volunteers with their free evenings in their diaries. Drag a job onto the one whose evening fits: a yes in ink.
 *   SORT IT OUT (ticket-desk): the ticket window from inside; the queue at the glass, the slip on the counter. Written
 *     down goes left into the book, only said goes right onto the spike. More come with the second post.
 *   MAKE IT FIT (fanzine-deadline): the paste-up board; typed strips in a column, the blue pencil box it must fit, the
 *     source line circled in red. Swipe a strip out sideways; the editor phones in late lines.
 *   THE PULL (print-room): the screen in its wooden frame over the paper; pull the squeegee down steady and level, and
 *     the design comes through row by row.
 * Same state and hit areas as the engines (`last.ts` YES, `paths.ts` DESK, COLUMN, PULL).
 */
import type {ActState} from '../acts'
import type {Yes} from '../last'
import {YES, jobX} from '../last'
import type {Column, Desk, Pull} from '../paths'
import {COLUMN, PULL} from '../paths'
import type {Fx, Ink} from '../registry'
import {LOOK} from './look'
import {alpha, disc, grain, hash, lin, mix, noShadow, paper, rr, shade, tabletop, TAU, verdictMark, vignette, wood, type G} from './paint'

/** a week strip: five boxes, the marked ones filled (`ring`: one circled in red pencil) */
function week(g: G, x: number, y: number, bw: number, filled: number[], ring: number | null, color: string, u: number): void {
  for (let n = 0; n < YES.nights; n++) {
    const bx = x + (n - 2.5) * bw
    g.strokeStyle = alpha(LOOK.inkDark, 0.7); g.lineWidth = 2 * u; g.strokeRect(bx + 2 * u, y, bw - 4 * u, bw - 4 * u)
    if (filled.includes(n)) { g.fillStyle = color; g.fillRect(bx + 5 * u, y + 3 * u, bw - 10 * u, bw - 10 * u) }
    if (ring === n) { g.strokeStyle = LOOK.stampRed; g.lineWidth = 3.5 * u; g.beginPath(); g.ellipse(bx + bw / 2, y + bw / 2 - 2 * u, bw * 0.62, bw * 0.6, 0.2, 0, TAU); g.stroke() }
  }
}

export const yesScene = {
  aspect: 0.8,
  draw(g: G, W: number, H: number, st: ActState, ink: Ink, now: number) {
    const s = st as Yes, u = W / 640
    tabletop(g, W, H, {seed: 51, lamp: {x: 0.5, y: 0.45}})
    // the hall's clock: closing time as a candle burning down along the top
    const left = Math.max(0, 1 - s.t / s.limit)
    g.fillStyle = alpha(LOOK.paper, 0.12); g.fillRect(W * 0.06, H * 0.025, W * 0.88, 10 * u); g.fillStyle = lin(g, 0, 0, W, 0, [[0, LOOK.glowDeep], [1, LOOK.glowSoft]]); g.fillRect(W * 0.06, H * 0.025, W * 0.88 * left, 10 * u)
    disc(g, W * 0.06 + W * 0.88 * left, H * 0.025 + 5 * u, (9 + 2 * Math.sin(now * 13)) * u, alpha(LOOK.glowSoft, 0.9))
    // the volunteers: head and shoulders, their diaries open under them; a yes stamped once given
    for (let i = 0; i < 3; i++) {
      const x = W * jobX(i), y = H * YES.personY, job = s.jobs.find(j => j.to === i)
      const near = s.held !== null && s.at && Math.hypot(s.at.x - jobX(i), s.at.y - YES.personY) < 0.12
      if (near) { g.fillStyle = alpha(ink.accent, 0.2); disc(g, x, y, 100 * u, alpha(ink.accent, 0.18)) }
      shade(g, 18, 10, 0.5); g.fillStyle = [LOOK.denim, LOOK.wool, LOOK.leather][i]!; rr(g, x - 70 * u, y - 30 * u, 140 * u, 130 * u, 50 * u); g.fill(); noShadow(g)
      disc(g, x, y - 70 * u, 46 * u, [LOOK.skin, LOOK.skinHi, LOOK.skinShade][i]!); g.fillStyle = [LOOK.inkDark, LOOK.leather, LOOK.paperDark][i]!; g.beginPath(); g.arc(x, y - 80 * u, 46 * u, Math.PI * 1.05, Math.PI * 1.95); g.fill()
      disc(g, x - 14 * u, y - 70 * u, 4 * u, LOOK.inkDark); disc(g, x + 14 * u, y - 70 * u, 4 * u, LOOK.inkDark)
      if (s.asked[i] && !job) { g.strokeStyle = LOOK.inkDark; g.lineWidth = 3 * u; g.beginPath(); g.arc(x, y - 44 * u, 12 * u, Math.PI * 1.15, Math.PI * 1.85); g.stroke() }
      else { g.strokeStyle = LOOK.inkDark; g.lineWidth = 3 * u; g.beginPath(); g.arc(x, y - 58 * u, 12 * u, Math.PI * 0.2, Math.PI * 0.8); g.stroke() }
      paper(g, x, y + 92 * u, 176 * u, 70 * u, {color: mix(LOOK.paper, LOOK.glowSoft, 0.15)})
      week(g, x, y + 76 * u, 32 * u, s.free[i]!, job ? job.night : null, LOOK.inkBlue, u)
      if (job) verdictMark(g, x + 50 * u, y - 20 * u, 40 * u, true, ink.accent)
    }
    // the job cards waiting at the top (the one in his hand follows it)
    for (const j of s.jobs) {
      if (j.to !== null) continue
      const held = s.held === j.id, p = held && s.at ? s.at : {x: jobX(j.id), y: YES.jobY}
      paper(g, p.x * W, p.y * H, 170 * u, 120 * u, {rot: held ? 0.06 : (j.id - 1) * 0.04, lift: held ? 1 : 0})
      g.save(); g.translate(p.x * W, p.y * H)
      // what the job is, as a picture: the hall's key, a tape measure, the cashbook
      if (j.id === 0) { g.strokeStyle = LOOK.brass; g.lineWidth = 6 * u; g.beginPath(); g.arc(-30 * u, -24 * u, 14 * u, 0, TAU); g.moveTo(-16 * u, -24 * u); g.lineTo(34 * u, -24 * u); g.moveTo(24 * u, -24 * u); g.lineTo(24 * u, -12 * u); g.stroke() }
      else if (j.id === 1) { g.fillStyle = LOOK.glowDeep; disc(g, -20 * u, -24 * u, 20 * u, LOOK.glowDeep); g.fillStyle = LOOK.paper; g.fillRect(-4 * u, -30 * u, 50 * u, 12 * u); for (let k = 0; k < 6; k++) { g.fillStyle = LOOK.inkDark; g.fillRect(k * 8 * u, -30 * u, 2 * u, 6 * u) } }
      else { g.fillStyle = LOOK.felt; rr(g, -34 * u, -44 * u, 68 * u, 40 * u, 4 * u); g.fill(); g.fillStyle = LOOK.paper; g.fillRect(-4 * u, -44 * u, 8 * u, 40 * u) }
      g.restore()
      week(g, p.x * W, p.y * H + 10 * u, 28 * u, [], j.night, LOOK.inkBlue, u)
    }
    if (s.held === null && !s.done && s.t < 5) { const k = (now * 0.7) % 1; g.strokeStyle = alpha(LOOK.paper, 0.5 * (1 - k)); g.lineWidth = 4 * u; g.setLineDash([10 * u, 10 * u]); g.beginPath(); g.moveTo(W * jobX(0), H * (YES.jobY + 0.1)); g.lineTo(W * jobX(0), H * (YES.jobY + 0.1 + 0.25 * k)); g.stroke(); g.setLineDash([]) }
    vignette(g, W, H, 0.45); grain(g, W, H, Math.floor(now * 24), 0.04)
  },
}

export const deskScene = {
  aspect: 0.8,
  draw(g: G, W: number, H: number, st: ActState, ink: Ink, now: number) {
    const s = st as Desk, u = W / 640
    // the window: the queue outside under the street lamp, through the glass and its brass grille
    g.fillStyle = lin(g, 0, 0, 0, H * 0.22, [[0, LOOK.night], [1, mix(LOOK.night, LOOK.glowDeep, 0.25)]]); g.fillRect(0, 0, W, H * 0.22)
    const waiting = Math.max(0, Math.min(6, s.cards.length - s.at))
    for (let k = waiting - 1; k >= 0; k--) {
      const x = W * (0.5 + k * 0.11 - (k ? 0.02 : 0)), y = H * (0.2 - k * 0.006), sc = 1 - k * 0.09
      g.fillStyle = mix([LOOK.crowdA, LOOK.crowdB, LOOK.crowdC][k % 3]!, LOOK.night, k * 0.12); rr(g, x - 60 * sc * u, y - 50 * sc * u, 120 * sc * u, 110 * sc * u, 40 * sc * u); g.fill()
      disc(g, x, y - 80 * sc * u, 34 * sc * u, mix(LOOK.skin, LOOK.night, k * 0.15))
      g.fillStyle = k % 2 ? ink.accent : LOOK.paper; g.fillRect(x - 40 * sc * u, y - 46 * sc * u, 80 * sc * u, 12 * sc * u)
    }
    for (let k = 0; k <= 8; k++) { g.fillStyle = lin(g, 0, 0, 8 * u, 0, [[0, LOOK.brassDark], [1, LOOK.brassHi]]); g.fillRect(W * k / 8 - 3 * u, 0, 6 * u, H * 0.22) }
    g.fillStyle = alpha(LOOK.glass, 0.12); g.fillRect(0, 0, W, H * 0.22)
    // the counter
    wood(g, 0, H * 0.22, W, H * 0.78, {seed: 61, base: LOOK.wood})
    g.fillStyle = alpha(LOOK.glowSoft, 0.08); g.fillRect(0, H * 0.22, W, H * 0.78)
    // left: the book (written down); right: the spike (only said)
    paper(g, W * 0.15, H * 0.78, W * 0.3, H * 0.28, {color: LOOK.paper, rot: -0.05})
    g.save(); g.translate(W * 0.15, H * 0.78); g.rotate(-0.05); g.fillStyle = LOOK.wool; g.fillRect(-W * 0.15, -H * 0.14, 10 * u, H * 0.28)
    for (let k = 0; k < 8; k++) { g.fillStyle = alpha(LOOK.inkBlue, k < s.cards.slice(0, s.at).filter(c => c === 'written').length ? 0.8 : 0.15); g.fillRect(-W * 0.1, -H * 0.11 + k * 22 * u, W * (0.16 + hash(k) * 0.06), 4 * u) }
    g.restore()
    disc(g, W * 0.85, H * 0.86, 40 * u, LOOK.bakelite); g.fillStyle = lin(g, 0, 0, 6 * u, 0, [[0, LOOK.chromeDark], [1, LOOK.chromeHi]]); g.fillRect(W * 0.85 - 3 * u, H * 0.6, 6 * u, H * 0.26)
    const spiked = s.cards.slice(0, s.at).filter(c => c === 'said').length
    for (let k = 0; k < Math.min(8, spiked); k++) { g.save(); g.translate(W * 0.85, H * (0.84 - k * 0.025)); g.rotate((hash(k + 3) - 0.5) * 0.8); paper(g, 0, 0, 80 * u, 50 * u, {lift: 0}); g.restore() }
    // the pile on the counter and the slip in hand
    for (let j = Math.min(s.cards.length - 1, s.at + 4); j > s.at; j--) paper(g, W * 0.5 + (j - s.at) * 4 * u, H * 0.42 - (j - s.at) * 4 * u, W * 0.32, H * 0.36, {rot: (hash(j) - 0.5) * 0.06, color: j >= 8 ? mix(LOOK.paper, LOOK.glowSoft, 0.3) : LOOK.paper})
    const fl = s.t - s.fling
    if (fl < 0.35) { const k = fl / 0.35; g.save(); g.globalAlpha = 1 - k; paper(g, W * (0.5 + s.flung * 0.36 * k), H * (0.42 + 0.36 * k), W * 0.32 * (1 - 0.5 * k), H * 0.36 * (1 - 0.5 * k), {rot: s.flung * k * 0.8}); g.restore() }
    if (!s.done && s.at < s.cards.length) {
      const c = s.cards[s.at]!, x = W * (0.5 + s.dx), y = H * 0.42
      g.save(); g.translate(x, y); g.rotate(s.dx * 0.6)
      paper(g, 0, 0, W * 0.34, H * 0.38, {lift: Math.min(1, Math.abs(s.dx) * 4)})
      if (c === 'written') {
        // a letter: handwriting lines, a signature, an envelope's stamp
        for (let k = 0; k < 7; k++) { g.strokeStyle = LOOK.inkBlue; g.lineWidth = 2.5 * u; g.beginPath(); const y0 = -H * 0.13 + k * 26 * u, len = W * (0.2 + 0.08 * hash(k + s.at)); for (let q = 0; q <= 16; q++) { const xx = -W * 0.13 + len * q / 16; g[q ? 'lineTo' : 'moveTo'](xx, y0 + Math.sin(q * 2.1 + k) * 3 * u) } g.stroke() }
        g.strokeStyle = LOOK.inkDark; g.lineWidth = 3 * u; g.beginPath(); g.moveTo(W * 0.02, H * 0.14); g.bezierCurveTo(W * 0.06, H * 0.1, W * 0.08, H * 0.17, W * 0.13, H * 0.12); g.stroke()
        g.fillStyle = LOOK.stampRed; g.fillRect(W * 0.08, -H * 0.17, 34 * u, 40 * u)
      } else {
        // only said: a speech bubble from the face at the glass, no ink on it at all
        g.fillStyle = LOOK.white; g.strokeStyle = LOOK.inkDark; g.lineWidth = 3 * u
        g.beginPath(); g.ellipse(0, -H * 0.03, W * 0.13, H * 0.1, 0, 0, TAU); g.fill(); g.stroke()
        g.beginPath(); g.moveTo(-W * 0.04, H * 0.06); g.lineTo(-W * 0.08, H * 0.14); g.lineTo(W * 0.0, H * 0.065); g.fill()
        for (let k = 0; k < 3; k++) disc(g, -W * 0.05 + k * W * 0.05, -H * 0.03, 7 * u, LOOK.inkDark)
      }
      g.restore()
      // the two ways, while the slip is moving
      const k = Math.min(1, Math.abs(s.dx) * 5)
      verdictMark(g, W * 0.15, H * 0.56, 30 * u, true, alpha(ink.accent, 0.3 + 0.7 * (s.dx < 0 ? k : 0)))
      g.strokeStyle = alpha(LOOK.paper, 0.3 + 0.7 * (s.dx > 0 ? k : 0)); g.lineWidth = 6 * u; g.beginPath(); g.ellipse(W * 0.85, H * 0.56, 30 * u, 22 * u, 0, 0, TAU); g.stroke()
    }
    vignette(g, W, H, 0.45); grain(g, W, H, Math.floor(now * 24), 0.04)
  },
}

export const fanzineScene = {
  aspect: 0.8,
  draw(g: G, W: number, H: number, st: ActState, ink: Ink, now: number, fx: Fx) {
    const s = st as Column, u = W / 640
    tabletop(g, W, H, {seed: 71, lamp: {x: 0.5, y: 0.4}})
    // the paste-up board: a white sheet, the blue pencil box the column must fit in
    paper(g, W * 0.5, H * 0.52, W * 0.84, H * 0.98, {color: LOOK.paper})
    const top = H * COLUMN.top, lh = H * COLUMN.h
    g.strokeStyle = alpha(LOOK.inkBlue, 0.8); g.lineWidth = 3 * u; g.setLineDash([14 * u, 6 * u]); g.strokeRect(W * 0.14, top - 6 * u, W * 0.72, lh * s.fit + 12 * u); g.setLineDash([])
    g.fillStyle = alpha(LOOK.inkBlue, 0.07); g.fillRect(W * 0.14, top + lh * s.fit + 6 * u, W * 0.72, H)
    // the strips: typed lines glued on; the source circled in red; the late ones still damp (brighter)
    s.lines.forEach((on, i) => {
      const y = top + i * lh, gone = Math.min(1, (s.t - s.cutAt[i]!) * 3)
      if (!on && gone >= 1) return
      const shift = on ? 0 : gone * W * 0.9, late = i >= COLUMN.lines
      g.save(); g.globalAlpha = on ? 1 : 1 - gone; g.translate(shift, 0); g.rotate(on ? 0 : gone * 0.1)
      shade(g, 4, 2, 0.35); g.fillStyle = late ? mix(LOOK.paper, LOOK.glowSoft, 0.35) : mix(LOOK.paper, LOOK.white, 0.4); g.fillRect(W * 0.16, y + lh * 0.12, W * 0.68, lh * 0.76); noShadow(g)
      // the type: dashes of different lengths in black ink (a line of a fanzine column, not legible here)
      let x = W * 0.19
      for (let q = 0; q < 9 && x < W * 0.8; q++) { const wd = (22 + hash(i * 13 + q) * 46) * u; g.fillStyle = alpha(LOOK.inkDark, 0.85); g.fillRect(x, y + lh * 0.42, Math.min(wd, W * 0.8 - x), lh * 0.18); x += wd + 10 * u }
      if (i === s.source) { g.strokeStyle = LOOK.stampRed; g.lineWidth = 4 * u; g.beginPath(); g.ellipse(W * 0.5, y + lh / 2, W * 0.37, lh * 0.55, -0.01, 0, TAU); g.stroke(); g.fillStyle = LOOK.stampRed; g.font = `700 ${Math.round(46 * u)}px Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('“', W * 0.11, y + lh * 0.62) }
      if (!on && gone < 1) verdictMark(g, W * 0.5, y + lh / 2, 18 * u, false, LOOK.stampRed)
      g.restore()
      if (late && s.t - (COLUMN.lateAt.find((_, k) => k === i - COLUMN.lines) ?? -9) < 1.2) { g.strokeStyle = alpha(ink.accent, 0.8); g.lineWidth = 3 * u; g.strokeRect(W * 0.15, y + lh * 0.08, W * 0.7, lh * 0.84) }
    })
    // the scissors, resting by the column (the verb)
    g.save(); g.translate(W * 0.9, H * 0.3); g.rotate(-0.4 + (fx.at ? fx.pop * 0.3 : 0))
    shade(g, 10, 6, 0.5); g.strokeStyle = LOOK.chrome; g.lineWidth = 7 * u; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -90 * u); g.moveTo(0, 0); g.lineTo(-10 * u, -88 * u); g.stroke(); noShadow(g)
    g.strokeStyle = LOOK.stampRed; g.lineWidth = 7 * u; g.beginPath(); g.arc(-8 * u, 22 * u, 16 * u, 0, TAU); g.stroke(); g.beginPath(); g.arc(14 * u, 20 * u, 16 * u, 0, TAU); g.stroke()
    g.restore()
    vignette(g, W, H, 0.4); grain(g, W, H, Math.floor(now * 24), 0.04)
  },
}

export const printScene = {
  aspect: 0.8,
  draw(g: G, W: number, H: number, st: ActState, ink: Ink, now: number, fx: Fx) {
    const s = st as Pull, u = W / 640
    tabletop(g, W, H, {seed: 81, base: LOOK.woodDark, lamp: {x: 0.5, y: 0.3}})
    // the paper under the screen, the design coming through it row by row (a banner: stripes and a star)
    const x0 = W * 0.16, x1 = W * 0.84, y0 = H * 0.12, y1 = H * 0.84, rows = PULL.rows, rh = (y1 - y0) / rows
    g.fillStyle = LOOK.paper; g.fillRect(x0, y0, x1 - x0, y1 - y0)
    const design = () => {
      g.fillStyle = ink.accent; for (let k = 0; k < 3; k++) g.fillRect(x0, y0 + (y1 - y0) * (0.1 + k * 0.3), x1 - x0, (y1 - y0) * 0.12)
      g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 40 * u : 100 * u; g[k ? 'lineTo' : 'moveTo'](W / 2 + Math.cos(a) * r, (y0 + y1) / 2 + Math.sin(a) * r) } g.closePath(); g.fillStyle = LOOK.inkDark; g.fill()
    }
    for (let r = 0; r < rows; r++) { g.save(); g.beginPath(); g.rect(x0, y0 + r * rh, x1 - x0, rh + 0.5); g.clip(); g.globalAlpha = Math.min(1, s.ink[r]!); design(); g.restore() }
    // the mesh over it, and the frame
    g.strokeStyle = alpha(LOOK.fabricShade, 0.18); g.lineWidth = 1
    for (let x = x0; x < x1; x += 6 * u) { g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y1); g.stroke() }
    for (let y = y0; y < y1; y += 6 * u) { g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke() }
    for (const [x, y, w, h] of [[x0 - 36 * u, y0 - 36 * u, x1 - x0 + 72 * u, 36 * u], [x0 - 36 * u, y1, x1 - x0 + 72 * u, 36 * u], [x0 - 36 * u, y0, 36 * u, y1 - y0], [x1, y0, 36 * u, y1 - y0]] as const) wood(g, x, y, w, h, {seed: Math.round(x + y), base: LOOK.woodLight})
    // where he has inked: the row marks down the side (thin rows glow, done rows dark)
    for (let r = 0; r < rows; r++) disc(g, x1 + 18 * u, y0 + (r + 0.5) * rh, 5 * u, s.ink[r]! >= 0.9 ? ink.accent : alpha(LOOK.paper, 0.2 + 0.6 * s.ink[r]!))
    // the squeegee: a rubber blade in a wooden grip, as level (or crooked) as his finger holds it
    const sy = H * s.y, tilt = s.tilt * 0.35
    g.save(); g.translate(W / 2, sy); g.rotate(tilt); if (!fx.reduced && fx.at) g.scale(1, 1 - 0.15 * fx.pop)
    shade(g, 18, 12, 0.6)
    g.fillStyle = LOOK.inkDark; rr(g, -W * 0.38, -4 * u, W * 0.76, 14 * u, 4 * u); g.fill(); noShadow(g)
    wood(g, -W * 0.36, -54 * u, W * 0.72, 52 * u, {seed: 87, base: LOOK.woodLight, r: 12 * u})
    // the ink bead along the blade
    g.fillStyle = alpha(ink.accent, 0.9); rr(g, -W * 0.37, -14 * u, W * 0.74, 10 * u, 5 * u); g.fill()
    g.restore()
    // level: a spirit bubble on the grip
    const lvl = 1 - Math.abs(s.tilt)
    g.fillStyle = alpha(LOOK.glass, 0.6); rr(g, W / 2 - 40 * u, sy - 46 * u, 80 * u, 18 * u, 9 * u); g.fill()
    disc(g, W / 2 + s.tilt * 30 * u, sy - 37 * u, 7 * u, lvl > 0.7 ? ink.accent : LOOK.stampRed)
    // the steady band of speed, as a hint down the right edge: two marks per second
    if (s.strokes === 0 && !s.last) { const k = (now * 0.8) % 1; g.fillStyle = alpha(LOOK.paper, 0.6 * (1 - k)); const ay = y0 + (y1 - y0) * k; g.beginPath(); g.moveTo(W * 0.08, ay + 20 * u); g.lineTo(W * 0.04, ay); g.lineTo(W * 0.12, ay); g.closePath(); g.fill() }
    vignette(g, W, H, 0.45); grain(g, W, H, Math.floor(now * 24), 0.04)
  },
}
