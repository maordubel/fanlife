/**
 * TWO CLOSE-UPS AT HOME (round 4):
 *   THE DRAWER (drawer-pull): the kitchen dresser front-on, the stuck drawer and its brass handle. Dad's count is a ring
 *     that closes on the handle: pull down toward you as it lands, and the drawer gives a little more each time (pulls on
 *     the count in a row pull harder). When it comes out, what was in it shows.
 *   THE DOOR (pocket-check): the hall table from above, the coat by the door with its pocket, the list on the coat.
 *     Keys, two tickets and the card go in; the pocket holds five; the door knocks again, sooner each time.
 * Same state and hit areas as the engines (`acts.ts` DRAWER, `last.ts` POCKET).
 */
import type {ActState, Drawer} from '../acts'
import {DRAWER, beatOff, drawerWindow} from '../acts'
import type {Pocket, PocketKind} from '../last'
import {NEEDED, POCKET} from '../last'
import type {Fx, Ink} from '../registry'
import {clubOf, photo, place} from './ground'
import {LOOK} from './look'
import {sprite} from './sprites'
import {alpha, disc, grain, hash, lin, mix, noShadow, paper, rad, room, rr, shade, tabletop, texture, TAU, verdictMark, vignette, wood, type G} from './paint'

export const drawerScene = {
  aspect: 0.8,
  draw(g: G, W: number, H: number, st: ActState, ink: Ink, now: number, fx: Fx) {
    const s = st as Drawer, u = W / 640
    // the room he stands in, and in it the dresser, front-on: its top with an edge, the two of them in a frame, a lamp's light down its face
    place(g, W, H, fx, 0.42)
    shade(g, 40, 20, 0.7); wood(g, W * 0.05, H * 0.15, W * 0.9, H * 0.86, {seed: 31, vertical: true, r: 4 * u}); noShadow(g)
    shade(g, 14, 10, 0.6); wood(g, W * 0.015, H * 0.12, W * 0.97, H * 0.036, {seed: 37, base: LOOK.woodLight, r: 7 * u}); noShadow(g)
    g.fillStyle = lin(g, 0, H * 0.15, 0, H * 0.34, [[0, alpha(LOOK.shadow, 0.45)], [0.16, alpha(LOOK.shadow, 0)], [1, alpha(LOOK.shadow, 0)]]); g.fillRect(W * 0.05, H * 0.15, W * 0.9, H * 0.2)
    shade(g, 14, 8, 0.6); wood(g, W * 0.72, H * 0.004, W * 0.2, H * 0.118, {seed: 39, base: LOOK.woodDark, r: 5 * u}); noShadow(g)
    g.save(); g.beginPath(); g.rect(W * 0.736, H * 0.017, W * 0.168, H * 0.092); g.clip(); g.fillStyle = lin(g, 0, -H * 0.09, 0, H * 0.11, [[0, LOOK.sky], [1, LOOK.concreteDark]]); g.fillRect(W * 0.7, -H * 0.1, W * 0.22, H * 0.22)
    /* whole faces: the frame used to cut both heads off */ sprite(g, 'f-dad', W * 0.79, H * 0.109, {h: H * 0.082}); sprite(g, 'f-me', W * 0.86, H * 0.109, {h: H * 0.064}); g.restore()
    g.fillStyle = alpha(LOOK.white, 0.1); g.beginPath(); g.moveTo(W * 0.75, H * 0.017); g.lineTo(W * 0.78, H * 0.017); g.lineTo(W * 0.755, H * 0.109); g.lineTo(W * 0.736, H * 0.109); g.lineTo(W * 0.736, H * 0.05); g.fill()
    // the drawer below, shut fast; and the stuck one, coming out toward him as it gives
    wood(g, W * 0.1, H * 0.7, W * 0.8, H * 0.2, {seed: 33, base: LOOK.woodLight})
    const out = (1 - s.stuck), grow = 1 + out * 0.14, dx = W * 0.5, dy = H * (0.445 + out * 0.07)
    const fw = W * 0.8 * grow, fh = H * 0.22 * grow
    // the drawer's box, seen as it comes out (its sides and what lies inside)
    if (out > 0.02) {
      g.fillStyle = LOOK.shadow; g.fillRect(W * 0.1, H * 0.34, W * 0.8, H * 0.22)
      g.fillStyle = mix(LOOK.woodLight, LOOK.paper, 0.2); g.beginPath(); g.moveTo(W * 0.12, H * 0.35); g.lineTo(W * 0.88, H * 0.35); g.lineTo(dx + fw / 2 - 8 * u, dy - fh / 2); g.lineTo(dx - fw / 2 + 8 * u, dy - fh / 2); g.closePath(); g.fill()
      if (s.done) {
        // what was in it, in the light
        g.save(); g.translate(dx, dy - fh / 2 - 30 * u)
        const t = s.thing
        if (t === 'stub') { paper(g, 0, 0, 150 * u, 64 * u, {rot: -0.1, color: mix(LOOK.paper, LOOK.glowSoft, 0.25)}); g.strokeStyle = alpha(LOOK.inkDark, 0.6); g.setLineDash([4 * u, 4 * u]); g.beginPath(); g.moveTo(40 * u, -30 * u); g.lineTo(46 * u, 30 * u); g.stroke(); g.setLineDash([]) }
        else if (t === 'badge') sprite(g, 'badge', 0, 62 * u, {h: 124 * u, tint: clubOf(ink)})
        else if (t === 'photo') photo(g, 'f-dad', 0, -12 * u, 128 * u, {rot: 0.08})
        else { g.fillStyle = clubOf(ink); g.beginPath(); g.moveTo(-70 * u, -30 * u); g.lineTo(80 * u, 0); g.lineTo(-70 * u, 30 * u); g.closePath(); g.fill() }
        g.restore()
      }
    } else { g.fillStyle = LOOK.shadow; g.fillRect(W * 0.1, H * 0.335, W * 0.8, 6 * u) }
    // the drawer front
    shade(g, 20 + out * 30, 8 + out * 16, 0.6)
    wood(g, dx - fw / 2, dy - fh / 2, fw, fh, {seed: 35, base: LOOK.wood, light: LOOK.woodLight, r: 6 * u}); noShadow(g)
    g.strokeStyle = alpha(LOOK.woodDark, 0.8); g.lineWidth = 3 * u; rr(g, dx - fw / 2 + 12 * u, dy - fh / 2 + 12 * u, fw - 24 * u, fh - 24 * u, 4 * u); g.stroke()
    // the handle: a brass cup pull, squashing as he pulls
    const hy = dy, press = fx.at ? fx.pop : 0
    g.save(); g.translate(dx, hy); if (!fx.reduced) g.scale(1 + 0.1 * press, 1 + 0.18 * press)
    shade(g, 10, 6, 0.6); g.fillStyle = lin(g, -60 * u, 0, 60 * u, 0, [[0, LOOK.brassDark], [0.5, LOOK.brassHi], [1, LOOK.brassDark]]); rr(g, -62 * u, -16 * u, 124 * u, 34 * u, 16 * u); g.fill(); noShadow(g)
    g.fillStyle = alpha(LOOK.shadow, 0.5); rr(g, -46 * u, -2 * u, 92 * u, 14 * u, 7 * u); g.fill()
    disc(g, -54 * u, 0, 6 * u, LOOK.brassDark); disc(g, 54 * u, 0, 6 * u, LOOK.brassDark)
    g.restore()
    // the count: a ring closing onto the handle, landing on two; bright when it is now
    if (!s.done) {
      const off = beatOff(s.t, DRAWER.beatS), on = off <= drawerWindow(s), phase = (s.t / DRAWER.beatS) % 1
      g.strokeStyle = alpha(on ? ink.accent : LOOK.paper, on ? 1 : 0.55); g.lineWidth = (on ? 10 : 4) * u
      g.beginPath(); g.ellipse(dx, hy, (80 + 160 * (phase < 0.5 ? phase * 2 : (1 - phase) * 2)) * u, (36 + 70 * (phase < 0.5 ? phase * 2 : (1 - phase) * 2)) * u, 0, 0, TAU); g.stroke()
      if (on) { g.fillStyle = alpha(ink.accent, 0.18); g.beginPath(); g.ellipse(dx, hy, 90 * u, 42 * u, 0, 0, TAU); g.fill() }
      // the pull's way: an arrow down, under the handle
      g.fillStyle = alpha(on ? ink.accent : LOOK.paper, on ? 0.95 : 0.4); const ay = hy + 70 * u + (on ? 10 * u : 0); g.beginPath(); g.moveTo(dx, ay + 26 * u); g.lineTo(dx - 22 * u, ay); g.lineTo(dx + 22 * u, ay); g.closePath(); g.fill()
      // his pulls on the count, one after another: a light along the top edge of the dresser (two lamps hung in the air over it until 26.12.2026)
      for (let k = 0; k < 3; k++) { rr(g, W * (0.38 + k * 0.085), H * 0.134, W * 0.07, 9 * u, 4 * u); g.fillStyle = k < s.combo ? ink.accent : alpha(LOOK.shadow, 0.35); g.fill() }
    }
    // the gap round the drawer: how far it has given, as light coming out from inside
    g.fillStyle = rad(g, dx, dy, 10, W * 0.5, [[0, alpha(LOOK.glowSoft, 0.1 * out)], [1, alpha(LOOK.glowSoft, 0)]]); g.fillRect(0, 0, W, H)
    vignette(g, W, H, 0.5); grain(g, W, H, 0.04)
  },
}

/** one thing on the hall table, centred, about `r` across */
function thing(g: G, kind: PocketKind, x: number, y: number, r: number, ink: Ink, seed: number, lift: number): void {
  g.save(); g.translate(x, y); g.rotate((hash(seed) - 0.5) * 0.5)
  shade(g, 8 + lift * 20, 4 + lift * 12, 0.55)
  if (kind === 'keys') {
    g.strokeStyle = LOOK.chromeDark; g.lineWidth = r * 0.1; g.beginPath(); g.arc(-r * 0.3, -r * 0.2, r * 0.3, 0, TAU); g.stroke(); noShadow(g)
    for (const [a, c] of [[0.4, LOOK.brass], [1.1, LOOK.chrome]] as const) { g.save(); g.rotate(a); g.fillStyle = c; rr(g, -r * 0.1, -r * 0.1, r * 0.9, r * 0.2, r * 0.06); g.fill(); disc(g, 0, 0, r * 0.22, c); for (let k = 0; k < 3; k++) g.fillRect(r * (0.45 + k * 0.14), r * 0.08, r * 0.07, r * 0.12); g.restore() }
  } else if (kind === 'ticket') {
    g.fillStyle = mix(LOOK.paper, LOOK.glowSoft, 0.25); rr(g, -r * 0.7, -r * 0.35, r * 1.4, r * 0.7, r * 0.06); g.fill(); noShadow(g)
    g.fillStyle = clubOf(ink); g.fillRect(-r * 0.7, -r * 0.35, r * 0.35, r * 0.7); g.strokeStyle = alpha(LOOK.inkDark, 0.6); g.setLineDash([r * 0.06, r * 0.05]); g.lineWidth = r * 0.03; g.beginPath(); g.moveTo(-r * 0.32, -r * 0.35); g.lineTo(-r * 0.32, r * 0.35); g.stroke(); g.setLineDash([])
    for (let k = 0; k < 3; k++) { g.fillStyle = alpha(LOOK.inkDark, 0.7); g.fillRect(-r * 0.2, -r * 0.18 + k * r * 0.16, r * (0.6 - k * 0.12), r * 0.06) }
  } else if (kind === 'card') {
    g.fillStyle = LOOK.inkBlue; rr(g, -r * 0.6, -r * 0.4, r * 1.2, r * 0.8, r * 0.08); g.fill(); noShadow(g)
    g.fillStyle = LOOK.paper; g.fillRect(-r * 0.5, -r * 0.28, r * 0.36, r * 0.46); disc(g, -r * 0.32, -r * 0.12, r * 0.1, LOOK.skin)
    for (let k = 0; k < 3; k++) { g.fillStyle = alpha(LOOK.paper, 0.8); g.fillRect(-r * 0.05, -r * 0.22 + k * r * 0.16, r * 0.5, r * 0.06) }
    disc(g, r * 0.4, r * 0.25, r * 0.1, LOOK.brassHi)
  } else if (kind === 'token') {
    // an asimon: grey metal, a hole in the middle and a groove down each side of it (a star on a badge until 26.12.2026)
    disc(g, 0, 0, r * 0.48, rad(g, -r * 0.16, -r * 0.18, r * 0.05, r * 0.62, [[0, LOOK.chromeHi], [0.55, LOOK.chrome], [1, LOOK.chromeDark]])); noShadow(g)
    g.strokeStyle = alpha(LOOK.inkDark, 0.4); g.lineWidth = r * 0.04; g.beginPath(); g.arc(0, 0, r * 0.4, 0, TAU); g.stroke()
    g.strokeStyle = alpha(LOOK.inkDark, 0.6); g.lineWidth = r * 0.08; for (const x of [-0.24, 0.24]) { g.beginPath(); g.moveTo(x * r, -r * 0.26); g.lineTo(x * r, r * 0.26); g.stroke() }
    disc(g, 0, 0, r * 0.12, LOOK.shadow)
  } else if (kind === 'umbrella') { g.rotate(0.7); g.scale(0.82, 0.95)
    g.fillStyle = LOOK.inkDark; g.beginPath(); g.moveTo(-r * 0.9, -r * 0.1); g.lineTo(r * 0.6, -r * 0.18); g.lineTo(r * 0.6, r * 0.18); g.lineTo(-r * 0.9, r * 0.1); g.closePath(); g.fill(); noShadow(g)
    g.strokeStyle = LOOK.leather; g.lineWidth = r * 0.1; g.beginPath(); g.arc(r * 0.75, r * 0.1, r * 0.15, -Math.PI / 2, Math.PI); g.stroke()
  } else if (kind === 'pass') {
    g.fillStyle = mix(LOOK.feltLit, LOOK.paper, 0.4); rr(g, -r * 0.55, -r * 0.38, r * 1.1, r * 0.76, r * 0.08); g.fill(); noShadow(g)
    g.fillStyle = alpha(LOOK.inkDark, 0.5); g.fillRect(-r * 0.45, -r * 0.2, r * 0.9, r * 0.08); g.fillRect(-r * 0.45, 0, r * 0.6, r * 0.08)
  } else {
    g.fillStyle = LOOK.bakelite; rr(g, -r * 0.22, -r * 0.75, r * 0.44, r * 1.5, r * 0.14); g.fill(); noShadow(g)
    for (let k = 0; k < 6; k++) disc(g, (k % 2 ? 0.08 : -0.08) * r, (-0.45 + Math.floor(k / 2) * 0.22) * r, r * 0.06, LOOK.chrome)
    disc(g, 0, r * 0.45, r * 0.1, LOOK.stampRed)
  }
  noShadow(g); g.restore()
}

export const pocketScene = {
  aspect: 0.8,
  draw(g: G, W: number, H: number, st: ActState, ink: Ink, now: number, fx: Fx) {
    const s = st as Pocket, u = W / 640
    tabletop(g, W, H, {seed: 41, lamp: {x: 0.35, y: 0.4}})
    // the door at the right edge: it jumps on each knock, a line of light under it
    const kn = Math.max(0, 1 - (s.t - s.knockAt) * 3), jig = fx.reduced ? 0 : Math.sin(s.t * 80) * 5 * u * kn
    wood(g, W * 0.92 + jig, 0, W * 0.1, H, {seed: 43, vertical: true, base: LOOK.woodDark})
    g.fillStyle = alpha(LOOK.glowSoft, 0.25 + 0.5 * kn); g.fillRect(W * 0.9, 0, 6 * u, H)
    if (kn > 0) for (let k = 0; k < 3; k++) { g.strokeStyle = alpha(LOOK.paper, kn * (1 - k * 0.25)); g.lineWidth = 4 * u; g.beginPath(); g.arc(W * 0.92, H * 0.3, (30 + k * 22 + (1 - kn) * 20) * u, Math.PI * 0.6, Math.PI * 1.4); g.stroke() }
    // the coat: wool, its pocket open; it lights up while a thing is held over the table
    const c = {x: W * POCKET.at.x, y: H * POCKET.at.y}
    const coat = () => { g.beginPath(); g.moveTo(c.x - 34 * u, c.y - 300 * u); g.quadraticCurveTo(c.x - 120 * u, c.y - 280 * u, c.x - 150 * u, c.y - 200 * u); g.quadraticCurveTo(c.x - 160 * u, c.y + 60 * u, c.x - 176 * u, c.y + 560 * u); g.lineTo(c.x + 190 * u, c.y + 560 * u); g.quadraticCurveTo(c.x + 178 * u, c.y, c.x + 160 * u, c.y - 200 * u); g.quadraticCurveTo(c.x + 130 * u, c.y - 280 * u, c.x + 44 * u, c.y - 300 * u); g.closePath() }
    shade(g, 34 * u, 18 * u, 0.65); coat(); g.fillStyle = LOOK.coat1; g.fill(); noShadow(g); g.save(); coat(); g.clip()
    texture(g, '/life/town/tex/fabric/denim.webp', c.x - 180 * u, c.y - 300 * u, 380 * u, 860 * u, 0.7, 'overlay')
    g.fillStyle = lin(g, c.x - 170 * u, 0, c.x + 180 * u, 0, [[0, alpha(LOOK.white, 0.16)], [0.4, alpha(LOOK.white, 0)], [1, alpha(LOOK.shadow, 0.45)]]); g.fillRect(c.x - 180 * u, c.y - 300 * u, 380 * u, 860 * u)
    // folds, the front edge with its buttons, the collar
    g.lineCap = 'round'; for (const [a, b, d] of [[-120, -150, 260], [120, -170, 300], [60, 130, 420], [-60, 150, 460]] as const) { g.strokeStyle = alpha(LOOK.shadow, 0.28); g.lineWidth = 12 * u; g.beginPath(); g.moveTo(c.x + a * u, c.y + b * u); g.quadraticCurveTo(c.x + (a * 0.8) * u, c.y + (b + d) / 2 * u, c.x + a * 1.1 * u, c.y + d * u); g.stroke() }
    g.strokeStyle = alpha(LOOK.shadow, 0.5); g.lineWidth = 4 * u; g.beginPath(); g.moveTo(c.x - 128 * u, c.y - 290 * u); g.lineTo(c.x - 134 * u, c.y + 560 * u); g.stroke(); g.restore()
    for (let k = 0; k < 4; k++) disc(g, c.x - 150 * u, c.y - 180 * u + k * 120 * u, 10 * u, rad(g, c.x - 153 * u, c.y - 184 * u + k * 120 * u, 1, 12 * u, [[0, LOOK.brassHi], [1, LOOK.brassDark]]))
    // the pocket: a dark mouth with a flap, the things already in it peeking out
    const inn = s.items.filter(k => k.in)
    g.fillStyle = LOOK.shadow; rr(g, c.x - 100 * u, c.y - 30 * u, 200 * u, 110 * u, 16 * u); g.fill()
    inn.forEach((k, i) => thing(g, k.kind, c.x - 70 * u + i * 35 * u, c.y - 6 * u, 40 * u, ink, k.id, 0))
    g.fillStyle = mix(LOOK.coat1, LOOK.white, 0.1); shade(g, 8, 4, 0.5); rr(g, c.x - 104 * u, c.y + 10 * u, 208 * u, 80 * u, 12 * u); g.fill(); noShadow(g)
    g.strokeStyle = alpha(LOOK.paper, 0.35); g.setLineDash([6 * u, 5 * u]); g.lineWidth = 2 * u; rr(g, c.x - 96 * u, c.y + 16 * u, 192 * u, 68 * u, 10 * u); g.stroke(); g.setLineDash([])
    if (s.held !== null) { g.strokeStyle = alpha(ink.accent, 0.6 + 0.3 * Math.sin(now * 6)); g.lineWidth = 5 * u; rr(g, c.x - 110 * u, c.y - 40 * u, 220 * u, 130 * u, 20 * u); g.stroke() }
    // five places: pips on the flap
    for (let k = 0; k < POCKET.room; k++) disc(g, c.x - 60 * u + k * 30 * u, c.y + 60 * u, 9 * u, k < inn.length ? ink.accent : alpha(LOOK.paper, 0.3))
    // the list pinned on the coat: what must go in, ticked as it does
    paper(g, c.x + 10 * u, c.y - 152 * u, 170 * u, 186 * u, {rot: 0.05})
    const need = [...NEEDED, 'token' as PocketKind].map((kind, i) => ({kind, ok: inn.filter(x => x.kind === kind).length >= [...NEEDED, 'token' as PocketKind].slice(0, i + 1).filter(x => x === kind).length}))
    need.forEach((n, i) => { const x = i === 4 ? c.x + 8 * u : c.x - 45 * u + (i % 2) * 80 * u, y = c.y - 212 * u + Math.floor(i / 2) * 60 * u; thing(g, n.kind, x, y, 34 * u, ink, i + 50, 0); if (n.ok) verdictMark(g, x + 20 * u, y + 6 * u, 20 * u, true, ink.accent) })
    disc(g, c.x + 10 * u, c.y - 240 * u, 7 * u, LOOK.stampRed)
    // the things on the table (the one in his fingers lifted)
    const order = [...s.items].filter(k => !k.in).sort((a, b) => (a.id === s.held ? 1 : 0) - (b.id === s.held ? 1 : 0))
    for (const k of order) thing(g, k.kind, k.p.x * W, k.p.y * H - (k.id === s.held ? 12 * u : 0), 64 * u, ink, k.id, k.id === s.held ? 1 : 0)
    vignette(g, W, H, 0.45); grain(g, W, H, 0.04)
  },
}
