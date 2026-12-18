/**
 * LIFE · the hood — the scenes of THE CARDS' ACTS (`cards.ts`), drawn on the ActCard's canvas from the state alone
 * (registered as each act's `draw`). Shapes only, in the card's own tokens (`Ink`, read from CSS by ActCard); no colour is written here,
 * and no letters, only the numbers an object of the scene carries (a substitution board, a phone dial). The art pass
 * replaces these stand-ins (the checklist's Props column lists what each one needs).
 */
import type {Pt} from './acts'
import type {Fx, Ink} from './registry'
import {DIAL, KIT, SCARF, STK, TILE, holeAt, huntWarmth, pileX, type CardActState} from './cards'
import {squashed} from './juice'

export function drawCard(g: CanvasRenderingContext2D, W: number, H: number, st: {act: string}, ink: Ink, now: number, fx?: Fx): void {
  const s = st as CardActState
  scene(g, W, H, s, ink, now, fx ?? {pop: 0, at: null, reduced: false})
  // the moment it lands is the card's juice (acts/juice.ts): the stamp and the sparks, for every act alike
}
function scene(g: CanvasRenderingContext2D, W: number, H: number, s: CardActState, ink: Ink, now: number, fx: Fx): void {
  g.globalAlpha = 1; g.fillStyle = ink.bg; g.fillRect(0, 0, W, H)
  const X = (x: number) => x * W, Y = (y: number) => y * H
  const dot = (p: Pt, r: number, c: string) => { g.fillStyle = c; g.beginPath(); g.arc(X(p.x), Y(p.y), r, 0, Math.PI * 2); g.fill() }
  const box = (x: number, y: number, w: number, h: number, c: string) => { g.fillStyle = c; g.fillRect(X(x), Y(y), X(w), Y(h)) }
  const ring = (p: Pt, r: number, c: string, lw = 3) => { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.arc(X(p.x), Y(p.y), r, 0, Math.PI * 2); g.stroke() }
  const glow = (p: Pt, r: number, c: string) => { g.globalAlpha = 0.3 + 0.15 * Math.sin(now * 6); dot(p, r, c); g.globalAlpha = 1 }
  /** the element under the finger squashes as he touches it */
  const sq = (p: Pt, fn: () => void) => squashed(g, X(p.x), Y(p.y), fx.at && Math.hypot(fx.at.x - p.x, fx.at.y - p.y) < 0.12 ? fx.pop : 0, fx.reduced, fn)
  const text = (t: string, p: Pt, size: number, c: string) => { g.fillStyle = c; g.font = `${Math.round(H * size)}px monospace`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, X(p.x), Y(p.y)); g.textAlign = 'start' }
  switch (s.act) {
    case 'kit-detective': {
      for (let i = 0; i < s.piles; i++) {
        const gone = s.gone.includes(i), cx = pileX(i, s.piles)
        g.globalAlpha = gone ? 0.3 : 1; box(cx - 0.45 / s.piles, KIT.pileY, 0.9 / s.piles, 0.18, ink.b3)
        // what each pile takes, as a sign on it: the nick (his coins), the count an envelope asks, the open hands, a person
        if (s.v === 'coins' && i === 1) dot({x: cx, y: KIT.pileY + 0.03}, 5, ink.accent)
        const ask = s.asks[i]
        if (s.v === 'wages' && ask != null) for (let k = 0; k < ask; k++) dot({x: cx - 0.04 + k * 0.03, y: KIT.pileY + 0.03}, 4, ink.cream)
        if (s.v === 'shirts' && i === 2) ring({x: cx, y: KIT.pileY + 0.09}, 18, ink.accent)
        if (s.v === 'tasks') dot({x: cx, y: KIT.pileY - 0.06}, 16, gone ? ink.dim : ink.cream)
        g.globalAlpha = 1
      }
      for (const k of s.items) {
        const r = s.v === 'coins' ? 16 : 22
        sq(k.p, () => { if (s.v === 'coins') dot(k.p, r, k.pile === null ? ink.cream : ink.dim); else box(k.p.x - 0.04, k.p.y - 0.04, 0.08, 0.08, k.pile === null ? ink.cream : ink.dim) })
        // the detail that tells them apart: a nick on his coins, a stitched crest on the real shirts
        if (k.mark) dot({x: k.p.x + 0.015, y: k.p.y - 0.015}, 4, ink.accent)
      }
      break
    }
    case 'sticker-triangle': {
      box(0.04, 0.62, 0.92, 0.3, ink.b2)
      if (s.phase === 'audit') s.cards.forEach((c, j) => {
        if (c.took !== null) return
        const x = 0.2 + j * 0.2
        box(x - 0.06, STK.cardY - 0.12, 0.12, 0.24, c.flipped ? ink.b3 : ink.cream)
        // the back: clean print, or smudged ink on a fake
        if (c.flipped) { g.globalAlpha = c.fake ? 0.35 : 0.9; box(x - 0.04, STK.cardY - 0.04, 0.08, 0.08, ink.dim); g.globalAlpha = 1 }
      })
      else {
        g.strokeStyle = ink.line; g.lineWidth = 2; g.strokeRect(X(0.4), Y(0.62), X(0.2), Y(0.26))
        g.save(); g.translate(X(0.5), Y(0.75 + s.off)); g.rotate(s.angle); g.fillStyle = ink.cream; g.fillRect(-X(0.09), -Y(0.12), X(0.18), Y(0.24)); g.restore()
      }
      break
    }
    case 'tile-flick': {
      box(0, 0, 1, TILE.wall, ink.b3)
      for (let i = 0; i < 8; i++) { g.strokeStyle = ink.line; g.lineWidth = 1; g.beginPath(); g.moveTo(0, Y(TILE.wall + i * 0.1)); g.lineTo(W, Y(TILE.wall + i * 0.1)); g.stroke() }
      box(0.36, TILE.wall + s.rival - 0.02, 0.08, 0.04, ink.dim)
      if (s.best !== null) box(0.56, TILE.wall + s.best - 0.02, 0.08, 0.04, ink.accent)
      // the card stretches with its speed along the paving, and squashes under the flick
      const k = fx.reduced ? 1 : 1 + Math.min(0.6, s.vel * 0.35)
      sq(s.card, () => box(s.card.x - 0.05 / k, s.card.y - 0.025 * k, 0.1 / k, 0.05 * k, ink.cream))
      for (let i = 0; i < TILE.flicks; i++) dot({x: 0.06 + i * 0.05, y: 0.95}, 6, i < s.flicks ? ink.accent : ink.line)
      break
    }
    case 'lost-scarf': {
      box(0.1, 0.1, 0.8, 0.7, ink.b2)
      // A folded scarf with alternating knit bands, wound around the same touch centre.
      const cx = X(SCARF.c.x), cy = Y(SCARF.c.y)
      g.save(); g.translate(cx, cy); g.rotate(-0.15 + s.ang * 0.045)
      for (let j = 0; j < 2; j++) {
        const left = -153 + j * 22, top = j ? 0 : -38
        g.save(); g.rotate(j ? -0.07 : 0.09)
        g.fillStyle = ink.accent; g.fillRect(left, top, 300, 40)
        g.fillStyle = ink.cream
        for (let k = 0; k < 7; k++) g.fillRect(left + 8 + k * 44, top, 13, 40)
        for (let k = 0; k < 10; k++) g.fillRect(left + 300, top + 4 * k, 12 + k % 3 * 3, 2)
        g.restore()
      }
      g.restore()
      ring(SCARF.c, 70, ink.cream, 2)
      const sweep = Math.min(1, Math.abs(s.ang) / SCARF.loop) * Math.PI * 2
      g.strokeStyle = ink.accent; g.lineWidth = 10; g.beginPath(); g.arc(X(SCARF.c.x), Y(SCARF.c.y), 70, -Math.PI / 2, -Math.PI / 2 + sweep); g.stroke()
      sq(SCARF.c, () => dot(SCARF.c, 16 + 6 * Math.min(1, Math.abs(s.ang) / SCARF.loop), ink.cream))
      if (s.phase === 'kid') { const left = 1 - s.kidT / SCARF.kidS; box(0.1, 0.86, 0.8 * Math.max(0, left), 0.04, ink.dim) }
      break
    }
    case 'programme-hunt': {
      box(0.05, 0.05, 0.9, 0.6, ink.b2)
      if (s.phase === 'pick') { box(0.08, 0.7, 0.38, 0.25, ink.b3); box(0.54, 0.7, 0.38, 0.25, ink.b3); dot({x: s.correct ? 0.73 : 0.27, y: 0.82}, 6, ink.cream); dot({x: s.correct ? 0.27 : 0.73, y: 0.82}, 6, ink.dim) }
      else {
        const target = s.phase === 'seam' ? s.spot : s.knot
        g.save(); g.beginPath(); g.arc(X(s.loupe.x), Y(s.loupe.y), 44, 0, Math.PI * 2); g.clip(); box(0.05, 0.05, 0.9, 0.6, ink.b3)
        dot(target, 6, ink.accent); g.restore()
        ring(s.loupe, 44, ink.cream, 4)
        // the heartbeat round the loupe: it quickens and brightens as he gets warm (the visual twin of the ticking)
        const warm = huntWarmth(s), b = s.beat
        g.globalAlpha = (0.2 + 0.7 * warm) * (1 - b); ring(s.loupe, 44 + 30 * b, warm > 0.7 ? ink.accent : ink.cream, 3); g.globalAlpha = 1
      }
      break
    }
    case 'phone-call': {
      box(0.04, 0.05, 0.22, 0.3, ink.b2)
      text(s.number.join(''), {x: 0.15, y: 0.2}, 0.06, ink.cream)
      ring(DIAL.c, Y(DIAL.r) + 30, ink.line, 2)
      for (let k = 0; k < 10; k++) { const p = holeAt(k); sq(p, () => dot(p, Y(DIAL.hole) * 0.8, s.grab?.k === k ? ink.accent : ink.b3)); text(String(k === 9 ? 0 : k + 1), p, 0.035, ink.cream) }
      // the finger's turn so far, swept round from the hole to the stop
      if (s.grab) { g.strokeStyle = ink.accent; g.lineWidth = 6; g.globalAlpha = 0.7; g.beginPath(); g.arc(X(DIAL.c.x), Y(DIAL.c.y), Y(DIAL.r), DIAL.start - s.grab.k * DIAL.step, DIAL.start - s.grab.k * DIAL.step + s.grab.turned, s.grab.turned < 0); g.stroke(); g.globalAlpha = 1 }
      for (let i = 0; i < s.number.length; i++) dot({x: 0.4 + i * 0.06, y: 0.95}, 6, i < s.dialed.length ? ink.accent : ink.line)
      box(0.05, 0.9, 0.25 * Math.max(0, 1 - s.t / DIAL.deadline), 0.02, ink.cream)
      break
    }
  }
}
