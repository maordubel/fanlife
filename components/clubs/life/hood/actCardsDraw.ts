/**
 * LIFE · the game — the scenes of THE CARDS' ACTS (`lib/life/hood/acts/cards.ts`), drawn on the ActCard's canvas from
 * the state alone. Shapes only, in the card's own tokens (`Ink`, read from CSS by ActCard); no colour is written here,
 * and no letters, only the numbers an object of the scene carries (a substitution board, a phone dial). The art pass
 * replaces these stand-ins (the checklist's Props column lists what each one needs).
 */
import type {ActState, Pt} from '@/lib/life/hood/acts/acts'
import {DIAL, EXPO, JOURNEY, KIT, MIC, SCARF, SEATS, STASH, STK, TILE, besideEachOther, boardShows, coneNow, gapX, holeAt, phoneBuzz, pileX, placeX, sightOpen, standable, waiting, type CardActState} from '@/lib/life/hood/acts/cards'
import type {Ink} from './ActCard'

export function drawCard(g: CanvasRenderingContext2D, W: number, H: number, st: ActState, ink: Ink, now: number): void {
  const s = st as CardActState
  const X = (x: number) => x * W, Y = (y: number) => y * H
  const dot = (p: Pt, r: number, c: string) => { g.fillStyle = c; g.beginPath(); g.arc(X(p.x), Y(p.y), r, 0, Math.PI * 2); g.fill() }
  const box = (x: number, y: number, w: number, h: number, c: string) => { g.fillStyle = c; g.fillRect(X(x), Y(y), X(w), Y(h)) }
  const ring = (p: Pt, r: number, c: string, lw = 3) => { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.arc(X(p.x), Y(p.y), r, 0, Math.PI * 2); g.stroke() }
  const glow = (p: Pt, r: number, c: string) => { g.globalAlpha = 0.3 + 0.15 * Math.sin(now * 6); dot(p, r, c); g.globalAlpha = 1 }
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
        if (s.v === 'coins') dot(k.p, r, k.pile === null ? ink.cream : ink.dim)
        else box(k.p.x - 0.04, k.p.y - 0.04, 0.08, 0.08, k.pile === null ? ink.cream : ink.dim)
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
      box(s.card.x - 0.05, s.card.y - 0.025, 0.1, 0.05, ink.cream)
      for (let i = 0; i < TILE.flicks; i++) dot({x: 0.06 + i * 0.05, y: 0.95}, 6, i < s.flicks ? ink.accent : ink.line)
      break
    }
    case 'ticket-desk': {
      if (s.v === 'window') {
        const cw = (SEATS.x1 - SEATS.x0) / SEATS.cols, rh = (SEATS.y1 - SEATS.y0) / SEATS.rows
        s.taken.forEach((t, i) => {
          const r = Math.floor(i / SEATS.cols), c = i % SEATS.cols, picked = s.picks.includes(i)
          box(SEATS.x0 + c * cw + 0.008, SEATS.y0 + r * rh + 0.01, cw - 0.016, rh - 0.02, picked ? ink.accent : t ? ink.b3 : ink.cream)
        })
        if (s.picks.length === 2 && besideEachOther(s.picks[0]!, s.picks[1]!)) glow({x: 0.5, y: 0.85}, 30, ink.accent)
      } else {
        for (const sp of STASH) ring(sp.p, 26, ink.line)
        g.save(); g.translate(X(s.ticket.x), Y(s.ticket.y)); g.fillStyle = s.torn ? ink.dim : ink.cream; g.fillRect(-36, -18, 72, 36)
        // the perforation: it reddens to the accent as the strain rises (the visual twin of the paper's sound)
        g.strokeStyle = s.strain > 0.5 ? ink.accent : ink.line; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(18, -18); g.lineTo(18, 18); g.stroke(); g.setLineDash([]); g.restore()
      }
      break
    }
    case 'lost-scarf': {
      box(0.1, 0.1, 0.8, 0.7, ink.b2)
      ring(SCARF.c, 70, ink.line, 2)
      const sweep = Math.min(1, Math.abs(s.ang) / SCARF.loop) * Math.PI * 2
      g.strokeStyle = ink.accent; g.lineWidth = 10; g.beginPath(); g.arc(X(SCARF.c.x), Y(SCARF.c.y), 70, -Math.PI / 2, -Math.PI / 2 + sweep); g.stroke()
      dot(SCARF.c, 16, ink.cream)
      if (s.phase === 'kid') { const left = 1 - s.kidT / SCARF.kidS; box(0.1, 0.86, 0.8 * Math.max(0, left), 0.04, ink.dim) }
      break
    }
    case 'who-was-there': {
      box(0.05, 0.08, 0.9, 0.72, ink.b2)
      g.strokeStyle = ink.line; g.setLineDash([6, 6]); g.lineWidth = 2; g.beginPath(); s.pieces.forEach((k, i) => (i ? g.lineTo(X(k.mark.x), Y(k.mark.y)) : g.moveTo(X(k.mark.x), Y(k.mark.y)))); g.stroke(); g.setLineDash([])
      for (const k of s.pieces) { ring(k.mark, 18, ink.line, 2); dot(k.p, 14, k.set ? ink.accent : ink.cream) }
      if (s.phase === 'argue' && s.nudged !== null) glow(s.pieces[s.nudged]!.p, 26, ink.dim)
      break
    }
    case 'four-journeys': {
      if (s.v === 'crowd') {
        box(0, 0, 1, JOURNEY.top, ink.b3)
        for (const r of s.rows) { box(0, r.y - JOURNEY.band, 1, JOURNEY.band * 2, ink.dim); const gx = gapX(r, s.t); box(gx - JOURNEY.gapW / 2, r.y - JOURNEY.band, JOURNEY.gapW, JOURNEY.band * 2, ink.bg) }
        dot(s.me, 12, ink.accent)
        box(0.05, 0.96, 0.9 * Math.max(0, 1 - s.t / JOURNEY.busS), 0.02, ink.cream)
      } else {
        box(0, 0.5, 1, 0.2, ink.b2)
        dot({x: s.dad, y: 0.6}, 16, ink.cream); dot(s.me, 12, ink.accent)
        g.globalAlpha = 0.25; box(s.dad - 0.08, 0.5, 0.15, 0.2, ink.accent); g.globalAlpha = 1
      }
      break
    }
    case 'one-exposure': {
      if (s.v === 'eye') {
        box(0, 0, 1, 0.5, ink.b3)
        // the heads in front: the lower his eye, the more of the frame they fill
        const top = 0.15 + (1 - s.h) * 0.55
        for (const k of s.heads) { box(k.x - k.w / 2, top, k.w, 1 - top, ink.b2); dot({x: k.x, y: top}, X(k.w) * 0.35, ink.b2) }
        if (sightOpen(s)) glow({x: s.x, y: 0.3}, 40, ink.accent)
        g.strokeStyle = ink.cream; g.lineWidth = 2; g.beginPath(); g.moveTo(X(s.x), 0); g.lineTo(X(s.x), H); g.stroke()
        if (s.x >= EXPO.railX) box(EXPO.railX, 0, 1 - EXPO.railX, 1, ink.dim)
      } else {
        g.save(); g.translate(X(0.5), Y(0.45)); g.rotate(s.angle); g.strokeStyle = s.straight ? ink.accent : ink.cream; g.lineWidth = 8; g.strokeRect(-X(0.2), -Y(0.28), X(0.4), Y(0.56)); g.fillStyle = ink.b2; g.fillRect(-X(0.18), -Y(0.26), X(0.36), Y(0.52)); g.restore()
        dot({x: 0.5, y: 0.12}, 4, ink.dim)
      }
      break
    }
    case 'penalty-wall': {
      if (s.phase === 'teach') {
        const on = Math.abs(((s.t / 0.6) % 1) - 0.5) > 0.3
        glow({x: 0.3, y: 0.45}, on ? 40 : 18, ink.accent); dot({x: 0.7, y: 0.45}, 16 + Math.min(20, s.on * 2), ink.cream)
      } else {
        const c = coneNow(s), side = s.cones[c]
        for (const x of [0.25, 0.75]) dot({x, y: 0.6}, 26, ink.b3)
        if (side !== undefined) glow({x: side ? 0.75 : 0.25, y: 0.6}, 34, ink.accent)
      }
      for (let i = 0; i < 8; i++) dot({x: 0.06 + i * 0.04, y: 0.95}, 5, i < (s.phase === 'teach' ? s.on : s.hits) ? ink.accent : ink.line)
      break
    }
    case 'print-room': {
      box(0.1, 0.05, 0.8, 0.35, ink.b3)
      if (s.phase !== 'hold') text(String(s.board[boardShows(s)]), {x: 0.5, y: 0.22}, 0.2, s.phase === 'call' && boardShows(s) === s.mine ? ink.accent : ink.cream)
      text(String(s.board[s.mine]), {x: 0.9, y: 0.92}, 0.06, ink.dim)
      dot(s.mic, 22, ink.cream); ring(s.mic, X(MIC.r), ink.line, 2)
      if (s.finger) dot(s.finger, 8, ink.accent)
      if (s.phase !== 'hold') box(0.1, 0.45, 0.8 * Math.max(0, 1 - s.callT / MIC.liveS), 0.02, ink.accent)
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
      }
      break
    }
    case 'four-sightlines': {
      box(0, 0, 1, 0.35, ink.b3)
      dot({x: 0.82, y: 0.18}, 8, ink.cream)
      for (let i = 0; i < 8; i++) {
        const x = placeX(i)
        box(x - 0.04, 0.6, 0.08, 0.06, ink.b2)
        if (!standable(s, i) && i !== s.barry && i !== s.barry + 1) box(x - 0.035, 0.38, 0.07, 0.2, ink.dim)
      }
      dot({x: placeX(s.barry), y: 0.55}, 14, ink.cream); dot({x: placeX(s.barry + 1), y: 0.55}, 14, ink.dim)
      dot({x: s.x, y: 0.55}, 12, ink.accent)
      if (s.hold > 0) glow({x: s.x, y: 0.2}, 30, ink.accent)
      break
    }
    case 'late-shift': {
      if (s.phase === 'shift') {
        box(0.05, 0.6, 0.7, 0.3, ink.b3)
        const w = waiting(s)
        s.customers.forEach((c, i) => { if (s.t >= c.at && !c.served && !c.gone) dot({x: 0.15 + i * 0.1, y: 0.45}, 16, c === w ? ink.cream : ink.dim) })
        box(0.8, 0.05, 0.15, 0.22, phoneBuzz(s) ? ink.accent : ink.b2)
      } else {
        const beat = Math.floor((s.encoreT % 2) / 0.5)
        for (let i = 0; i < 4; i++) dot({x: 0.2 + i * 0.2, y: 0.5}, i === beat ? 26 : 14, i === 3 ? ink.accent : ink.cream)
      }
      break
    }
    case 'banner-crew': {
      box(0.05, 0.12, 0.9, 0.08, ink.b3)
      const sag = s.gust - s.tension
      g.fillStyle = ink.b2; g.beginPath(); g.moveTo(X(0.1), Y(0.2)); g.lineTo(X(0.9), Y(0.2)); g.lineTo(X(0.9), Y(0.7 + Math.max(0, sag) * 0.4)); g.lineTo(X(0.1), Y(0.7)); g.fill()
      box(0.92, 1 - s.gust - 0.01, 0.05, 0.02, ink.dim); box(0.92, 1 - s.tension - 0.01, 0.05, 0.02, ink.accent)
      if (s.phase === 'pass') glow({x: 0.85, y: 0.85}, 26, ink.accent)
      break
    }
    case 'phone-call': {
      box(0.04, 0.05, 0.22, 0.3, ink.b2)
      text(s.number.join(''), {x: 0.15, y: 0.2}, 0.06, ink.cream)
      ring(DIAL.c, Y(DIAL.r) + 30, ink.line, 2)
      for (let k = 0; k < 10; k++) { const p = holeAt(k); dot(p, Y(DIAL.hole) * 0.8, s.grab?.k === k ? ink.accent : ink.b3); text(String(k === 9 ? 0 : k + 1), p, 0.035, ink.cream) }
      for (let i = 0; i < s.number.length; i++) dot({x: 0.4 + i * 0.06, y: 0.95}, 6, i < s.dialed.length ? ink.accent : ink.line)
      box(0.05, 0.9, 0.25 * Math.max(0, 1 - s.t / DIAL.deadline), 0.02, ink.cream)
      break
    }
  }
}
