/**
 * THE WINDOW (coin-count) as a close-up: the dark shop behind its window along the top, the shirt lit in it and the
 * price on its string, his biscuit tin open in the middle
 * with the coins in it, and the stone sill at the bottom where he lays them in a row. A coin lifts with a shadow under
 * his finger and rings as it lands; the washer looks like money and is not. Same state and hit areas (`acts.ts`, COINS).
 */
import {headFont} from '../../../type'
import type {ActState, Coins} from '../acts'
import {COINS, onSill} from '../acts'
import type {Fx, Ink} from '../registry'
import {clubOf, place, shirt} from './ground'
import {LOOK} from './look'
import {texture, alpha, beacon, coin, disc, grain, hash, lin, mix, noShadow, rad, rr, shade, TAU, vignette, wood, type G} from './paint'

/** where he counts at a table and not at a shop's window */
const INSIDE: ReadonlySet<string> = new Set(['home', 'flat', 'school', 'office', 'cafe', 'workshop', 'hall'])

export const coinsScene = {
  aspect: 0.8,
  draw(g: G, W: number, H: number, st: ActState, ink: Ink, now: number, fx: Fx) {
    const s = st as Coins, u = W / 640
    // ── the wall of the shop, stone, and in it the window: warm glass, the shirt hanging behind it ──
    const wy = H * 0.15
    // at home, at school, in an office he counts on the table: no shop window hangs in a kitchen (25.12.2026)
    const inside = INSIDE.has(fx.stage?.set ?? '')
    if (inside) { place(g, W, H, fx, 0.4); wood(g, 0, wy, W, H - wy, {base: LOOK.wood, dark: LOOK.woodDark, light: LOOK.woodLight}) } else {
    g.fillStyle = LOOK.concreteDark; g.fillRect(0, 0, W, H); texture(g, '/life/rush/tex/concrete-albedo.webp', 0, 0, W, H, 0.8, 'soft-light')
    g.fillStyle = lin(g, 0, -H * 0.3, 0, wy, [[0, LOOK.room], [1, LOOK.woodDark]]); g.fillRect(0, 0, W, wy)
    g.fillStyle = rad(g, W * 0.3, 0, 0, W * 0.6, [[0, alpha(LOOK.paper, 0.3)], [1, alpha(LOOK.paper, 0)]]); g.fillRect(0, 0, W, wy)
    // on a hanger from the kiosk's rail: it was pinned to the air (26.12.2026)
    g.fillStyle = lin(g, 0, -H * 0.205, 0, -H * 0.19, [[0, LOOK.steelHi], [1, LOOK.steelDark]]); g.beginPath(); g.rect(-20, -H * 0.205, W + 40, 12 * u); g.fill()
    g.strokeStyle = LOOK.steelHi; g.lineWidth = 7 * u; g.lineCap = 'round'; g.beginPath(); g.moveTo(W * 0.28, -H * 0.195); g.quadraticCurveTo(W * 0.31, -H * 0.23, W * 0.312, -H * 0.19); g.quadraticCurveTo(W * 0.31, -H * 0.165, W * 0.29, -H * 0.155); g.lineTo(W * 0.29, -H * 0.1); g.stroke()
    shirt(g, W * 0.29, -H * 0.035, W * 0.44, clubOf(ink))
    g.fillStyle = alpha(LOOK.white, 0.1); g.beginPath(); g.moveTo(W * 0.62, -H * 0.4); g.lineTo(W * 0.8, -H * 0.4); g.lineTo(W * 0.52, wy); g.lineTo(W * 0.34, wy); g.fill() }
    // the price on its string, clear of the tin: how many lie on the sill is said by the line over the picture (its row of empty boxes read as letters that had not loaded, 26.12.2026)
    const cw = W * 0.15, cx = W * 0.82, cy = H * 0.012, ch = W * 0.105, short = s.done && onSill(s) < s.price
    if (!inside) { g.strokeStyle = alpha(LOOK.paperDark, 0.9); g.lineWidth = 2 * u; g.beginPath(); g.moveTo(cx + cw * 0.5, -H * 0.3); g.lineTo(cx + cw * 0.5, cy); g.stroke() }
    shade(g, 12, 6, 0.5); g.fillStyle = LOOK.paper; rr(g, cx, cy, cw, ch, 6 * u); g.fill(); noShadow(g)
    g.fillStyle = short ? alpha(LOOK.stampRed, 0.6 + 0.4 * Math.sin(now * 6)) : LOOK.stampRed; g.font = headFont(Math.round(ch * 0.74)); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(s.price), cx + cw / 2, cy + ch * 0.53)
    // the window's frame and the light it lays on the stone
    if (!inside) { shade(g, 16, 10, 0.6); g.fillStyle = LOOK.woodDark; g.fillRect(0, wy, W, 20 * u); noShadow(g); g.fillStyle = alpha(LOOK.white, 0.16); g.fillRect(0, wy, W, 3 * u)
    g.fillStyle = lin(g, 0, wy + 20 * u, 0, H * 0.62, [[0, alpha(LOOK.glowSoft, 0.4)], [1, alpha(LOOK.glowSoft, 0)]]); g.fillRect(0, wy + 20 * u, W, H * 0.5) }
    // ── the tin: a round biscuit tin, open, its lid half under it ──
    const tx = W * 0.5, ty = H * 0.34, tr = W * 0.42
    disc(g, tx + tr * 0.55, ty + tr * 0.3, tr * 0.8, mix(clubOf(ink), LOOK.shadow, 0.2))
    g.strokeStyle = alpha(LOOK.paper, 0.4); g.lineWidth = 6 * u; for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(tx + tr * 0.55, ty + tr * 0.3, tr * (0.3 + k * 0.18), 0, TAU); g.stroke() }
    shade(g, 30 * u, 18 * u, 0.7); disc(g, tx, ty, tr, LOOK.chromeDark); noShadow(g)
    disc(g, tx, ty, tr * 0.96, rad(g, tx - tr * 0.3, ty - tr * 0.4, tr * 0.1, tr, [[0, LOOK.chrome], [1, LOOK.chromeDark]]))
    disc(g, tx, ty, tr * 0.88, rad(g, tx - tr * 0.2, ty - tr * 0.3, tr * 0.1, tr * 0.95, [[0, LOOK.paper], [0.6, LOOK.paperShade], [1, LOOK.paperDark]]))
    g.strokeStyle = alpha(LOOK.stampRed, 0.35); g.lineWidth = 3 * u; for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(tx, ty, tr * (0.3 + k * 0.15), 0, TAU); g.stroke() }
    for (let i = 0; i < 120; i++) {
      g.save(); g.translate(tx, ty); g.rotate(TAU * i / 120)
      g.fillStyle = alpha(i % 2 ? LOOK.chromeHi : LOOK.chromeDark, 0.54)
      g.fillRect(-1.3 * u, -tr * 0.96, 2.6 * u, tr * 0.068); g.restore()
    }
    // ── the sill: granite, lit from the window above; where the coins go glows while one is held ──
    const sy = H * (COINS.sillY - 0.06)
    if (inside) { shade(g, 24, -8, 0.5); wood(g, 0, sy, W, H - sy, {base: LOOK.woodLight, dark: LOOK.wood, light: LOOK.woodLight}); noShadow(g) } else {
    g.fillStyle = lin(g, 0, sy, 0, H, [[0, LOOK.concreteHi], [0.1, LOOK.concrete], [1, LOOK.concreteDark]]); shade(g, 24, -8, 0.5); g.fillRect(0, sy, W, H - sy); noShadow(g); texture(g, '/life/rush/tex/concrete-albedo.webp', 0, sy, W, H - sy, 0.7, 'soft-light')
    for (let i = 0; i < 400; i++) { const x = hash(i * 3.1) * W, y = sy + hash(i * 7.7) * (H - sy); g.fillStyle = alpha(i % 2 ? LOOK.white : LOOK.shadow, 0.12); g.fillRect(x, y, 2.4 * u, 2.4 * u) } }
    g.fillStyle = lin(g, 0, sy, 0, sy + 30 * u, [[0, alpha(LOOK.white, 0.35)], [1, alpha(LOOK.white, 0)]]); g.fillRect(0, sy, W, 30 * u)
    g.fillStyle = alpha(LOOK.glow, 0.12); g.fillRect(0, sy, W, H - sy)
    if (s.held !== null && !s.done) { g.fillStyle = alpha(ink.accent, 0.12 + 0.08 * Math.sin(now * 6)); g.fillRect(0, sy, W, H - sy); g.strokeStyle = alpha(ink.accent, 0.7); g.setLineDash([12 * u, 10 * u]); g.lineWidth = 3 * u; g.strokeRect(8 * u, sy + 8 * u, W - 16 * u, H - sy - 16 * u); g.setLineDash([]) }
    // the next place in the row, before the first coin is down
    if (!s.done && s.held === null && onSill(s) === 0) beacon(g, W * 0.25, H * (COINS.sillY + 0.08), 40 * u, now, ink.accent, fx.reduced)
    // ── the coins: in the tin, in his fingers, or in the row on the sill ──
    const order = [...s.coins].sort((a, b) => (a.id === s.held ? 1 : 0) - (b.id === s.held ? 1 : 0))
    for (const c of order) {
      const held = c.id === s.held, r = (c.v === 2 ? 40 : c.washer ? 34 : 32) * u, land = c.at !== undefined ? Math.max(0, 1 - (s.t - c.at) * 4) : 0
      const x = c.p.x * W, y = c.p.y * H - (held ? 14 * u : 0)
      const sq = fx.at && Math.hypot(fx.at.x - c.p.x, fx.at.y - c.p.y) < 0.08 ? fx.pop : 0
      g.save(); g.translate(x, y); if (!fx.reduced) g.scale(1 + 0.15 * sq + 0.2 * land, 1 - 0.1 * sq + 0.2 * land); g.translate(-x, -y)
      coin(g, x, y, r, c.washer ? 'washer' : c.v === 2 ? 'silver' : 'copper', {lift: held ? 1 : 0, seed: c.id})
      if (!c.washer) { g.fillStyle = alpha(LOOK.inkDark, 0.55); g.font = headFont(Math.round(r * 0.8)); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(c.v), x + r * 0.05, y + r * 0.02) }
      g.restore()
      if (land > 0) { g.globalAlpha = land; g.fillStyle = ink.accent; g.font = headFont(Math.round(42 * u)); g.textAlign = 'center'; g.fillText('+' + String(c.v), x, y - r - 30 * u * (1 - land)); g.globalAlpha = 1 }
    }
    // the washer goes back with a dull clink: a cross over it for a beat
    vignette(g, W, H, 0.45); grain(g, W, H, 0.04)
  },
}
