/**
 * THE PHONE (phone-call) as a close-up: the hall table seen from above, a rotary phone in red enamel, the number written
 * on the calendar page beside it. He puts a finger in a hole and drags it round to the metal finger stop; the wheel
 * turns with him and springs back with its whirr when he lets go. Each right digit is ticked on the page; a wrong one
 * scrubs the line and he starts again. Same state and hit areas as the engine (`cards.ts`, DIAL).
 */
import type {ActState} from '../acts'
import type {Dial} from '../cards'
import {DIAL, holeAt} from '../cards'
import type {Fx, Ink} from '../registry'
import {LOOK} from './look'
import {surface, alpha, disc, grain, lin, noShadow, paper, rad, rr, shade, tabletop, TAU, verdictMark, vignette, type G} from './paint'

/** the wheel's look between frames: it follows the finger, then springs home (a picture only; the engine keeps the rules) */
const spin = new WeakMap<object, {rot: number; t: number; wrong: number; wrongAt: number; n: number; okAt: number}>()

export const phoneScene = {
  aspect: 0.8,
  draw(g: G, W: number, H: number, st: ActState, ink: Ink, now: number, fx: Fx) {
    const s = st as Dial, u = W / 640
    const v = spin.get(s) ?? {rot: 0, t: now, wrong: s.wrong, wrongAt: -9, n: s.dialed.length, okAt: -9}
    const dt = Math.min(0.05, Math.max(0, now - v.t)); v.t = now
    if (s.grab) v.rot = Math.max(0, s.grab.turned); else v.rot = Math.max(0, v.rot - dt * 9)
    if (s.wrong !== v.wrong) { v.wrong = s.wrong; v.wrongAt = now }
    if (s.dialed.length > v.n) v.okAt = now
    v.n = s.dialed.length
    spin.set(s, v)

    const photo = surface(g, 1, W, H)
    if (!photo) tabletop(g, W, H, {seed: 9, lamp: {x: 0.45, y: 0.4}})
    // the calendar page with the number, top left; each digit ticked as it goes in
    const px = W * 0.265, py = H * 0.101, pw = W * 0.45, ph = H * 0.14
    paper(g, px, py, pw, ph, {rot: -0.05})
    g.save(); g.translate(px, py); g.rotate(-0.05)
    g.fillStyle = LOOK.stampRed; g.fillRect(-pw / 2, -ph / 2, pw, 16 * u)
    for (let k = 0; k < 6; k++) disc(g, -pw / 2 + 18 * u + k * (pw - 36 * u) / 5, -ph / 2 + 8 * u, 3.5 * u, LOOK.paper)
    const n = s.number.length, gap = (pw - 40 * u) / n, shake = now - v.wrongAt < 0.5 && !fx.reduced ? Math.sin(now * 70) * 5 * u * (1 - (now - v.wrongAt) / 0.5) : 0
    g.font = `700 ${Math.round(46 * u)}px Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'
    s.number.forEach((d, i) => {
      const x = -pw / 2 + 20 * u + gap * (i + 0.5) + shake, y = 14 * u, done = i < s.dialed.length, next = i === s.dialed.length
      g.fillStyle = done ? alpha(LOOK.inkBlue, 0.35) : LOOK.inkBlue; g.fillText(String(d), x, y)
      if (done) verdictMark(g, x, y + 2 * u, 22 * u, true, ink.accent, Math.min(1, (now - (i === s.dialed.length - 1 ? v.okAt : -9)) * 4))
      if (next && !s.done) { g.strokeStyle = alpha(ink.accent, 0.6 + 0.4 * Math.sin(now * 6)); g.lineWidth = 4 * u; g.beginPath(); g.moveTo(x - 16 * u, y + 30 * u); g.lineTo(x + 16 * u, y + 30 * u); g.stroke() }
    })
    if (now - v.wrongAt < 0.6) { g.strokeStyle = alpha(LOOK.stampRed, 1 - (now - v.wrongAt) / 0.6); g.lineWidth = 5 * u; g.beginPath(); g.moveTo(-pw / 2 + 14 * u, 14 * u); g.lineTo(pw / 2 - 14 * u, 18 * u); g.stroke() }
    g.restore()
    const c = {x: W * DIAL.c.x, y: H * DIAL.c.y}, R = H * DIAL.r
    if (!photo) {
      // the handset, off its cradle, top right, with its curly cord
      g.save(); g.translate(W * 0.78, H * 0.13); g.rotate(0.5)
      shade(g, 22 * u, 14 * u, 0.6)
      g.fillStyle = LOOK.enamel; rr(g, -26 * u, -95 * u, 52 * u, 190 * u, 24 * u); g.fill(); noShadow(g)
      g.fillStyle = lin(g, -26 * u, 0, 26 * u, 0, [[0, LOOK.enamelDark], [0.4, LOOK.enamelHi], [1, LOOK.enamelDark]]); rr(g, -26 * u, -95 * u, 52 * u, 190 * u, 24 * u); g.fill()
      for (const y of [-80, 80]) { disc(g, 0, y * u, 34 * u, LOOK.enamel); disc(g, -6 * u, (y - 6) * u, 26 * u, alpha(LOOK.enamelHi, 0.6)); for (let k = 0; k < 7; k++) disc(g, Math.cos(k) * 12 * u, y * u + Math.sin(k) * 12 * u, 2.6 * u, LOOK.enamelDark) }
      g.restore()
      g.strokeStyle = LOOK.enamelDark; g.lineWidth = 5 * u
      g.beginPath(); for (let k = 0; k <= 60; k++) { const t = k / 60, x = W * (0.86 - 0.1 * t) + Math.cos(t * 40) * 9 * u, y = H * (0.22 + 0.06 * t) + Math.sin(t * 40) * 9 * u; g[k ? 'lineTo' : 'moveTo'](x, y) } g.stroke()

      // the body: a rounded enamel shell under the dial
      shade(g, 50 * u, 30 * u, 0.7)
      g.fillStyle = LOOK.enamelDark; rr(g, c.x - R * 1.24, c.y - R * 1.2, R * 2.48, R * 2.5, R * 0.5); g.fill(); noShadow(g)
      g.fillStyle = rad(g, c.x - R * 0.5, c.y - R * 0.8, R * 0.1, R * 2.2, [[0, LOOK.enamelHi], [0.5, LOOK.enamel], [1, LOOK.enamelDark]]); rr(g, c.x - R * 1.2, c.y - R * 1.16, R * 2.4, R * 2.4, R * 0.48); g.fill()
      g.fillStyle = alpha(LOOK.white, 0.18); g.beginPath(); g.ellipse(c.x - R * 0.6, c.y - R * 0.95, R * 0.45, R * 0.1, -0.3, 0, TAU); g.fill()
    }
    // the number plate under the wheel: cream, with the digits where the holes stop
    shade(g, 18 * u, 9 * u, 0.8)
    disc(g, c.x, c.y, R * 1.16, LOOK.shadow); noShadow(g)
    disc(g, c.x, c.y, R * 1.14, lin(g, c.x-R, c.y-R, c.x+R, c.y+R, [[0, LOOK.chromeHi], [0.2, LOOK.brassDark], [0.5, LOOK.brassHi], [1, LOOK.shadow]]))

    disc(g, c.x, c.y, R * 1.12, LOOK.paper)
    g.font = `700 ${Math.round(30 * u)}px Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'
    for (let k = 0; k < 10; k++) { const h = holeAt(k), x = h.x * W, y = h.y * H; g.fillStyle = LOOK.inkDark; g.fillText(String(k === 9 ? 0 : k + 1), c.x + (x - c.x) * 1.0, c.y + (y - c.y) * 1.0) }
    // the finger wheel: chrome, turned by the finger, with ten holes looking through to the plate
    g.save(); g.translate(c.x, c.y); g.rotate(v.rot)
    g.beginPath(); g.arc(0, 0, R * 1.145, 0, TAU)
    for (let k = 0; k < 10; k++) { const h = holeAt(k), hx = h.x * W - c.x, hy = h.y * H - c.y; g.moveTo(hx + R * 0.137, hy); g.arc(hx, hy, R * 0.137, 0, TAU, true) }
    g.fillStyle = lin(g, -R, -R, R, R, [[0, LOOK.bakelite], [0.16, LOOK.bakeliteHi], [0.21, LOOK.chromeDark], [0.29, LOOK.bakeliteHi], [0.5, LOOK.shadow], [0.78, LOOK.bakeliteHi], [0.81, LOOK.chromeDark], [0.85, LOOK.bakeliteHi], [1, LOOK.shadow]])
    shade(g, 16 * u, 8 * u, 0.45); g.fill('evenodd'); noShadow(g)
    for (let k = 0; k < 10; k++) { const h = holeAt(k), hx = h.x * W - c.x, hy = h.y * H - c.y; g.strokeStyle = alpha(LOOK.shadow, 0.45); g.lineWidth = 3 * u; g.beginPath(); g.arc(hx, hy, R * 0.137, Math.PI * 0.9, Math.PI * 1.9); g.stroke() }
    for (let k = 0; k < 10; k++) {
      const h = holeAt(k), hx = h.x * W - c.x, hy = h.y * H - c.y
      g.strokeStyle = lin(g, hx, hy - 32 * u, hx, hy + 32 * u, [[0, LOOK.shadow], [0.58, LOOK.brassDark], [1, LOOK.chromeHi]])
      g.lineWidth = 3.5 * u; g.beginPath(); g.arc(hx, hy, R * 0.137, 0, TAU); g.stroke()
    }

    // Radial machining on the rotating finger plate.
    g.lineWidth = 0.9 * u
    for (let k = 0; k < 18; k++) {
      g.strokeStyle = alpha(k % 2 ? LOOK.chromeHi : LOOK.chromeDark, 0.32)
      g.beginPath(); g.arc(0, 0, R * (0.46 + k / 60), 0, TAU); g.stroke()
    }
    // the hub with the club's own little crest-colour disc
    disc(g, 0, 0, R * 0.42, LOOK.paper); g.strokeStyle = LOOK.chromeDark; g.lineWidth = 3 * u; g.beginPath(); g.arc(0, 0, R * 0.42, 0, TAU); g.stroke()
    g.save(); g.rotate(-v.rot)
    g.lineWidth = u * 2; g.strokeStyle = LOOK.brassDark
    g.beginPath(); g.arc(0, 0, R * 0.375, 0, TAU); g.stroke()
    g.font = 'bold ' + Math.round(34 * u) + 'px monospace'; g.fillStyle = LOOK.inkDark
    g.fillText(s.dialed.join('') || '–', 0, 0, R * 0.65)
    g.fillStyle = ink.accent; g.fillRect(-32 * u, 27 * u, 64 * u, 3 * u)
    g.restore()

    g.restore()
    // the hole to put the finger in next glows, before he finds it
    if (!s.done && !s.grab) { const k = s.number[s.dialed.length]!, h = holeAt(k === 0 ? 9 : k - 1); g.strokeStyle = alpha(ink.accent, 0.5 + 0.4 * Math.sin(now * 5)); g.lineWidth = 5 * u; g.beginPath(); g.arc(h.x * W, h.y * H, R * 0.2, 0, TAU); g.stroke() }
    // the finger stop: a curved metal hook at the end of the turn
    const sa = DIAL.start + DIAL.step + 0.6, sx = c.x + Math.cos(sa) * R * 1.02, sy = c.y + Math.sin(sa) * R * 1.02
    g.save(); g.translate(sx, sy); g.rotate(sa + Math.PI / 2); shade(g, 8, 4, 0.6)
    g.fillStyle = lin(g, -10 * u, 0, 10 * u, 0, [[0, LOOK.chromeDark], [0.5, LOOK.chromeHi], [1, LOOK.chromeDark]]); rr(g, -9 * u, -10 * u, 18 * u, 70 * u, 8 * u); g.fill(); noShadow(g)
    g.restore()
    // the turn so far, as a warm arc from the hole to the stop (how far is left)
    if (s.grab) { const h = holeAt(s.grab.k), a0 = Math.atan2(h.y * H - c.y, h.x * W - c.x), need = (s.grab.k + 1) * DIAL.step + 0.6; g.strokeStyle = alpha(ink.accent, 0.8); g.lineWidth = 8 * u; g.lineCap = 'round'; g.beginPath(); g.arc(c.x, c.y, R * 1.24, a0, a0 + Math.min(need, s.grab.turned)); g.stroke(); g.strokeStyle = alpha(LOOK.paper, 0.25); g.beginPath(); g.arc(c.x, c.y, R * 1.24, a0 + Math.min(need, s.grab.turned), a0 + need); g.stroke() }
    // the line rings when it goes through
    if (s.done && s.call !== 'missed') { const k = (now * 2) % 1; for (let i = 0; i < 3; i++) { g.strokeStyle = alpha(ink.accent, (1 - k) * 0.8); g.lineWidth = 5 * u; g.beginPath(); g.arc(W * 0.78, H * 0.13, (40 + (k + i * 0.33) % 1 * 90) * u, -1.2, 0.4); g.stroke() } }
    vignette(g, W, H, 0.24); grain(g, W, H, Math.floor(now * 24), 0.04)
  },
}
