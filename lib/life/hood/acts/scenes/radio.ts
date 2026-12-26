/**
 * THE RADIO (radio-dial, OPEN.03) as a close-up: a wooden kitchen set of the era on the counter, its amber dial glowing,
 * the needle under his finger along the bottom, the telescopic aerial he pulls up from the top corner, the speaker cloth
 * full of snow that thins as he nears the match, and the tuning eye that closes on the station. Mum's hand holds the
 * aerial when she steps in. Same state, same hit areas as the engine (`acts.ts`: the dial band is y > 0.62).
 */
import {headFont} from '../../../type'
import type {ActState, Radio} from '../acts'
import {RADIO} from '../acts'
import type {Fx, Ink} from '../registry'
import {LOOK} from './look'
import {boardWord} from '../board-words'
import {surface, texture, alpha, disc, grain, lin, mix, noShadow, rad, room, rr, shade, snow, TAU, vignette, wood, type G} from './paint'

export const radioScene = {
  aspect: 0.8,
  draw(g: G, W: number, H: number, st: ActState, ink: Ink, now: number, fx: Fx) {
    const s = st as Radio, u = W / 640, frame = Math.floor(now * 24)
    if (surface(g, 0, W, H)) {
      // the set hook (stage.ts): away from home the kitchen window behind the set is the room he is in (the kiosk's counter, the terrace)
      const away = fx.stage && fx.stage.set !== 'home' && fx.stage.set !== 'flat' ? fx.stage.plate : null
      if (away && texture(g, away, 0, 0, W, H * 0.3, 1)) { g.fillStyle = lin(g, 0, H * 0.18, 0, H * 0.31, [[0, alpha(LOOK.room, 0)], [1, alpha(LOOK.room, 0.92)]]); g.fillRect(0, H * 0.18, W, H * 0.13) }
      const lift = s.mumHolds ? 1 : s.aerial
      const x = W * 0.79, top = 0.333 * H /* out of the cabinet's top: not off its cloth, and not over it in the air */, tx = W * (0.79 - 0.23 * lift), ty = top - H * (0.045 + 0.178 * lift)
      g.fillStyle = LOOK.shadow; g.beginPath(); g.ellipse(x, top + 2 * u, 19 * u, 7 * u, 0, 0, TAU); g.fill(); g.fillStyle = LOOK.chrome; g.beginPath(); g.ellipse(x, top, 13 * u, 5 * u, 0, 0, TAU); g.fill()
      g.lineCap = 'round'
      for (let j = 0; j < 4; j++) {
        const a = j / 4, b = a + 0.25
        for (const [width, col] of [[10, LOOK.shadow], [8, LOOK.chrome], [4, LOOK.chromeHi]] as const) {
          g.lineWidth = (width - j * 1.15) * u
          g.strokeStyle = col
          const d = width === 4 ? -1.6 * u : 0
          g.beginPath(); g.moveTo(x + (tx - x) * a + d, top + (ty - top) * a); g.lineTo(x + (tx - x) * b + d, top + (ty - top) * b); g.stroke()
        }
      }
      disc(g, tx, ty, 8 * u, rad(g, tx - 3 * u, ty - 3 * u, 1, 10 * u, [[0, LOOK.white], [0.4, LOOK.chrome], [1, LOOK.shadow]]))
      if (lift < 0.57 && !s.mumHolds) {
        const y = ty - (fx.reduced ? 26 : 25 + Math.sin(now * 5) * 6) * u
        g.lineWidth = 3 * u; g.strokeStyle = LOOK.paper
        g.beginPath(); g.moveTo(tx - 9 * u, y + 6 * u); g.lineTo(tx, y - 3 * u); g.lineTo(tx + 9 * u, y + 6 * u); g.stroke()
      }
      const nx = Math.min(0.9, Math.max(0.1, s.dial)) * W, fy = H * 0.648
      const near = Math.max(0, 1 - Math.abs(s.dial - s.station) * 5)
      const glow = 0.18 + 0.40 * near + s.signal * 0.38
      g.fillStyle = alpha(LOOK.shadow, 0.9); rr(g, W * 0.098, H * 0.609, W * 0.804, H * 0.078, 6 * u); g.fill()
      g.fillStyle = rad(g, nx, fy, 4, W * 0.35, [[0, alpha(LOOK.glow, glow)], [1, alpha(LOOK.glowDeep, 0)]])
      g.fillRect(W * 0.1, H * 0.61, W * 0.8, H * 0.075)
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = headFont(Math.round(15 * u))
      for (let i = 0; i <= 80; i++) {
        const dx = W * (0.11 + 0.78 * i / 80)
        g.fillStyle = alpha(LOOK.glowSoft, i % 4 ? 0.65 : 1)
        g.fillRect(dx, fy - 22 * u, u * (i % 4 ? 1 : 2), (i % 4 ? 6 : 13) * u)
        if (i % 10 === 0 && i > 0 && i < 80) g.fillText(String(88 + i / 4), dx, fy + 5 * u)
      }
      g.fillStyle = LOOK.white; g.shadowColor = LOOK.glow; g.shadowBlur = 9 * u
      g.fillRect(nx - u * 1.5, fy - u * 28, 3 * u, 54 * u)
      g.shadowBlur = 0
      for (let j = 0; j < 32; j++) {
        g.fillStyle = j / 32 < s.signal ? LOOK.glowSoft : alpha(LOOK.brassHi, 0.26)
        g.fillRect((0.26 + 0.015 * j) * W, fy + 17 * u, 6 * u, 4 * u)
      }
      const angle = 2.6 + s.dial * 5.2
      disc(g, 0.207 * W + Math.cos(angle) * 18 * u, 0.745 * H + Math.sin(angle) * 18 * u, 3 * u, LOOK.paper)
      if (!fx.reduced) for (let i = 0; i < 23; i++) {
        const a = i * 19.7
        disc(g, W * (0.22 + 0.21 * Math.sin(a + now * 0.09)), ((a + now * 0.008) % 0.316) * H, (1.1 + 0.7 * Math.sin(a)) * u, alpha(LOOK.paper, 0.23))
      }
      if (!s.done && (s.held > 0 || s.signal > 0.12)) {
        const k = Math.min(1, s.held / RADIO.holdS)
        g.fillStyle = alpha(LOOK.shadow, 0.83); rr(g, W * 0.26, H * 0.89, W * 0.48, H * 0.06, 3 * u); g.fill()
        g.fillStyle = LOOK.paper; g.font = headFont(Math.round(19 * u))
        g.fillText(boardWord(s.signal >= RADIO.clearAt ? (k >= 1 ? 'hood.board.radio.on' : 'hood.board.radio.hold') : lift < 0.6 ? 'hood.board.radio.lift' : 'hood.board.radio.tune'), W / 2, H * 0.919)
        g.fillStyle = ink.accent; g.fillRect(W * 0.26, H * 0.946, W * 0.48 * k, 4 * u)
      }
      vignette(g, W, H, 0.26)
      return
    }

    // the kitchen: tiles behind, the window's morning on the left, the counter
    room(g, W, H, {base: LOOK.room, lit: LOOK.roomLit, lamp: {x: 0.25, y: 0.25}})
    texture(g, fx.stage?.plate ?? '/life/worker/universal/kitchen.webp', 0, 0, W, H * 0.66, 0.85)
    g.fillStyle = lin(g, 0, 0, 0, H * 0.52, [[0, alpha(LOOK.room, 0.1)], [1, alpha(LOOK.room, 0.75)]])
    g.fillRect(0, 0, W, H * 0.52)
    g.strokeStyle = alpha(LOOK.paper, 0.05); g.lineWidth = 2
    for (let y = 0; y < H * 0.5; y += 46 * u) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke() }
    for (let x = 0; x < W; x += 46 * u) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H * 0.5); g.stroke() }
    g.fillStyle = lin(g, 0, 0, W * 0.5, 0, [[0, alpha(LOOK.glowSoft, 0.16)], [1, alpha(LOOK.glowSoft, 0)]]); g.fillRect(0, 0, W * 0.5, H)
    wood(g, 0, H * 0.9, W, H * 0.1, {seed: 5})
    // ── the aerial: a chrome telescope from the set's top corner to where his finger lifts it ──
    const base = {x: W * 0.8, y: H * 0.43}, tipY = Math.max(0.035, RADIO.dialBand * (1 - (s.mumHolds ? 1 : s.aerial))) * H
    const tip = {x: W * (0.8 - 0.16 * (s.mumHolds ? 1 : s.aerial)), y: Math.min(H * 0.4, tipY)}
    const segs = 4
    for (let k = 0; k < segs; k++) {
      const a = k / segs, b = (k + 1) / segs, p0 = {x: base.x + (tip.x - base.x) * a, y: base.y + (tip.y - base.y) * a}, p1 = {x: base.x + (tip.x - base.x) * b, y: base.y + (tip.y - base.y) * b}
      g.lineCap = 'round'; g.strokeStyle = LOOK.chromeDark; g.lineWidth = (9 - k * 1.6) * u + 2; g.beginPath(); g.moveTo(p0.x, p0.y); g.lineTo(p1.x, p1.y); g.stroke()
      g.strokeStyle = LOOK.chrome; g.lineWidth = (9 - k * 1.6) * u; g.beginPath(); g.moveTo(p0.x, p0.y); g.lineTo(p1.x, p1.y); g.stroke()
      g.strokeStyle = alpha(LOOK.chromeHi, 0.8); g.lineWidth = 2 * u; g.beginPath(); g.moveTo(p0.x - 2 * u, p0.y); g.lineTo(p1.x - 2 * u, p1.y); g.stroke()
    }
    disc(g, tip.x, tip.y, 9 * u, rad(g, tip.x - 3 * u, tip.y - 3 * u, 1, 10 * u, [[0, LOOK.chromeHi], [1, LOOK.chromeDark]]))
    // a lift arrow beside a low aerial (the second verb, before it is found)
    if (!s.mumHolds && s.aerial < 0.5) { const k = (now * 1.4) % 1; g.strokeStyle = alpha(LOOK.paper, 0.55 * (1 - k)); g.lineWidth = 4 * u; g.lineCap = 'round'; const ax = tip.x - 34 * u, ay = tip.y - 14 * u - k * 30 * u; g.beginPath(); g.moveTo(ax - 12 * u, ay + 12 * u); g.lineTo(ax, ay); g.lineTo(ax + 12 * u, ay + 12 * u); g.stroke() }
    // Mum's hand on the aerial's tip
    if (s.mumHolds) {
      g.save(); g.translate(tip.x, tip.y); shade(g, 14, 8, 0.5)
      g.fillStyle = LOOK.skin; rr(g, -26 * u, -14 * u, 52 * u, 30 * u, 14 * u); g.fill(); noShadow(g)
      g.fillStyle = LOOK.skinShade; for (let k = 0; k < 3; k++) { rr(g, (-20 + k * 14) * u, 10 * u, 11 * u, 16 * u, 5 * u); g.fill() }
      g.fillStyle = LOOK.wool; rr(g, 18 * u, -20 * u, 40 * u, 40 * u, 8 * u); g.fill()
      g.restore()
    }
    // ── the set: a wooden cabinet with rounded shoulders ──
    const bx = W * 0.07, by = H * 0.42, bw = W * 0.86, bh = H * 0.48
    shade(g, 40 * u, 26 * u, 0.7); rr(g, bx, by, bw, bh, 34 * u); g.fillStyle = LOOK.woodDark; g.fill(); noShadow(g)
    wood(g, bx, by, bw, bh, {seed: 11, r: 34 * u, base: LOOK.wood, light: LOOK.woodLight})
    g.strokeStyle = alpha(LOOK.woodLight, 0.7); g.lineWidth = 3 * u; rr(g, bx + 4 * u, by + 4 * u, bw - 8 * u, bh - 8 * u, 30 * u); g.stroke()
    // Brass escutcheons with a countersunk slot, and a light on the wood bevel.
    for (const x of [bx + 24 * u, bx + bw - 24 * u]) for (const y of [by + 24 * u, by + bh - 24 * u]) {
      disc(g, x, y, 7 * u, LOOK.woodDark)
      disc(g, x, y - u, 5 * u, lin(g, x, y - 5 * u, x, y + 5 * u, [[0, LOOK.brassHi], [1, LOOK.brassDark]]))
      g.fillStyle = LOOK.woodDark
      g.fillRect(x - 4 * u, y - 2 * u, 8 * u, 1.5 * u)
    }
    // the speaker cloth with its brass bars, and the snow in it (the hiss you can see)
    const cx = bx + bw * 0.08, cy = by + bh * 0.08, cw = bw * 0.58, ch = bh * 0.38
    rr(g, cx, cy, cw, ch, 16 * u); g.fillStyle = mix(LOOK.fabricShade, LOOK.woodDark, 0.55); g.fill()
    g.save(); rr(g, cx, cy, cw, ch, 16 * u); g.clip()
    for (let y = cy; y < cy + ch; y += 4 * u) { g.fillStyle = alpha(LOOK.shadow, 0.14); g.fillRect(cx, y, cw, 1.5 * u) }
    texture(g, '/life/town/tex/fabric/knit.webp', cx, cy, cw, ch, 0.69, 'overlay')
    for (let j = 0; j < 72; j++) {
      g.fillStyle = alpha(j % 2 ? LOOK.paper : LOOK.shadow, 0.21)
      g.fillRect(cx + cw * j / 72, cy, 1.8 * u, ch)
    }
    snow(g, cx, cy, cw, ch, frame, Math.max(0, 0.9 - s.signal) * 0.9)
    // the voice when it clears: rings breathing out of the cloth
    if (s.signal > 0.45) { for (let k = 0; k < 3; k++) { const ph = ((now * 1.3 + k / 3) % 1); g.strokeStyle = alpha(LOOK.glowSoft, (s.signal - 0.45) * 1.6 * (1 - ph)); g.lineWidth = 4 * u; g.beginPath(); g.arc(cx + cw / 2, cy + ch / 2, (20 + ph * 120) * u, 0, TAU); g.stroke() } }
    g.restore()
    for (let k = 1; k < 5; k++) { const x = cx + (cw * k) / 5; g.fillStyle = lin(g, x - 4 * u, 0, x + 4 * u, 0, [[0, LOOK.brassDark], [0.5, LOOK.brassHi], [1, LOOK.brassDark]]); g.fillRect(x - 3 * u, cy, 6 * u, ch) }
    // the tuning eye: a dark round that closes into a bright wedge as the station comes in; the hold fills its ring
    const ex = bx + bw * 0.82, ey = cy + ch * 0.45, er = 46 * u
    disc(g, ex, ey, er + 8 * u, lin(g, ex, ey - er, ex, ey + er, [[0, LOOK.brassHi], [1, LOOK.brassDark]]))
    disc(g, ex, ey, er, LOOK.dialFace)
    const open = Math.PI * (1 - Math.min(1, s.signal / RADIO.clearAt)) * 0.9
    g.fillStyle = rad(g, ex, ey, 2, er, [[0, LOOK.glowSoft], [0.7, LOOK.glow], [1, LOOK.glowDeep]])
    g.beginPath(); g.moveTo(ex, ey); g.arc(ex, ey, er * 0.86, -Math.PI / 2 + open, -Math.PI / 2 - open + TAU); g.closePath(); g.globalAlpha = 0.35 + 0.65 * s.signal; g.fill(); g.globalAlpha = 1
    disc(g, ex, ey, er * 0.22, LOOK.dialFace)
    if (s.held > 0) { g.strokeStyle = ink.accent; g.lineWidth = 9 * u; g.lineCap = 'round'; g.beginPath(); g.arc(ex, ey, er + 18 * u, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, s.held / RADIO.holdS)); g.stroke() }
    // ── the dial: an amber glass across the band his finger works (y > 0.62), the needle exactly under his finger ──
    const dy = H * (RADIO.dialBand + 0.06), dh = H * 0.13, dx0 = W * 0.04, dw = W * 0.92
    rr(g, dx0 - 6 * u, dy - 6 * u, dw + 12 * u, dh + 12 * u, 18 * u); g.fillStyle = lin(g, 0, dy, 0, dy + dh, [[0, LOOK.brassHi], [1, LOOK.brassDark]]); g.fill()
    rr(g, dx0, dy, dw, dh, 14 * u); g.fillStyle = LOOK.dialFace; g.fill()
    g.save(); rr(g, dx0, dy, dw, dh, 14 * u); g.clip()
    const lit = 0.45 + 0.55 * s.signal
    g.fillStyle = rad(g, W * s.dial, dy + dh / 2, 4, W * 0.55, [[0, alpha(LOOK.glowSoft, 0.95 * lit)], [0.35, alpha(LOOK.glow, 0.6 * lit)], [1, alpha(LOOK.glowDeep, 0.25)]]); g.fillRect(dx0, dy, dw, dh)
    // the scale: ticks and the numbers of the band (a picture of the era's dial, not words)
    g.strokeStyle = alpha(LOOK.dialFace, 0.85); g.fillStyle = alpha(LOOK.dialFace, 0.85); g.font = headFont(Math.round(15 * u)); g.textAlign = 'center'; g.textBaseline = 'top'
    for (let i = 0; i <= 40; i++) { const x = dx0 + (dw * i) / 40, big = i % 5 === 0; g.lineWidth = big ? 3 * u : 1.6 * u; g.beginPath(); g.moveTo(x, dy + 8 * u); g.lineTo(x, dy + (big ? 30 : 20) * u); g.stroke(); if (big && i % 10 === 0) g.fillText(String(88 + i / 2), Math.min(dx0 + dw - 20 * u, Math.max(dx0 + 16 * u, x)), dy + 36 * u) }
    // a faint warmer patch where the station sits, felt more than seen (closer looks warmer)
    g.restore()
    // The second row is a signal meter. The needle above remains under the finger.
    for (let i = 0; i < 32; i++) {
      g.fillStyle = i / 32 < s.signal ? LOOK.paper : alpha(LOOK.brassHi, 0.25)
      g.fillRect(dx0 + dw * (0.18 + i * 0.02), dy + dh * 0.76, dw * 0.013, dh * 0.085)
    }
    // the needle: a red line with a brass cap, squashing under the finger
    const nx = W * s.dial, press = fx.at && fx.at.y > RADIO.dialBand ? fx.pop : 0
    g.save(); g.translate(nx, dy + dh / 2); g.scale(1 + 0.3 * press, 1 - 0.1 * press)
    shade(g, 8, 3, 0.5); g.fillStyle = LOOK.stampRed; g.fillRect(-3 * u, -dh / 2 - 10 * u, 6 * u, dh + 20 * u); noShadow(g)
    disc(g, 0, -dh / 2 - 12 * u, 9 * u, lin(g, 0, -dh / 2 - 20 * u, 0, -dh / 2, [[0, LOOK.brassHi], [1, LOOK.brassDark]]))
    g.restore()
    // the two bakelite knobs; the tuning one turns with the needle
    for (const [kx, turn] of [[0.2, s.dial * TAU * 2.5], [0.8, 0.6]] as const) {
      const x = W * kx, y = H * 0.86, r = 30 * u
      shade(g, 14, 8, 0.6); disc(g, x, y, r, LOOK.bakelite); noShadow(g)
      disc(g, x, y, r * 0.9, rad(g, x - r * 0.3, y - r * 0.4, 2, r, [[0, LOOK.bakeliteHi], [1, LOOK.bakelite]]))
      for (let k = 0; k < 16; k++) { const a = turn + (k * TAU) / 16; g.strokeStyle = alpha(LOOK.shadow, 0.5); g.lineWidth = 2 * u; g.beginPath(); g.moveTo(x + Math.cos(a) * r * 0.75, y + Math.sin(a) * r * 0.75); g.lineTo(x + Math.cos(a) * r * 0.92, y + Math.sin(a) * r * 0.92); g.stroke() }
      g.fillStyle = LOOK.brassHi; g.beginPath(); g.arc(x + Math.cos(turn) * r * 0.55, y + Math.sin(turn) * r * 0.55, 4 * u, 0, TAU); g.fill()
    }
    // a slide arrow under the dial until he has turned it (the first verb, before it is found)
    if (s.t < 6 && s.signal < 0.2) { const k = (now * 0.8) % 1; g.fillStyle = alpha(LOOK.paper, 0.5 * Math.sin(k * Math.PI)); const ax = W * (0.3 + 0.4 * k), ay = H * 0.955; g.beginPath(); g.moveTo(ax + 14 * u, ay); g.lineTo(ax - 6 * u, ay - 10 * u); g.lineTo(ax - 6 * u, ay + 10 * u); g.closePath(); g.fill() }
    vignette(g, W, H, 0.5)
    grain(g, W, H, 0.05)
  },
}
