/**
 * THE ALBUM's two close-ups, drawn as THE ALBUM prints a sticker (`components/album/Sticker.tsx`: an ivory border, the
 * club's colour behind an ink-lined window with the figure in the shirt, the ivory name plate, the code along the foot).
 *   PACKET (packet-open): a foil packet on the kitchen table; peel the seam slowly (fast tears the foil), then turn each
 *     sticker and send it to the album page on the right (new) or the doubles pile on the left (already got it).
 *   SWAP (sticker-triangle): four stickers offered on the bench; swipe one up to turn it and check its back (a real one
 *     has the printer's roundel and clean print, a fake is smudged), right to take it, left to refuse; then twist the
 *     last one straight into its square on the page.
 * Same state and hit areas as the engine (`acts.ts` packet, `cards.ts` STK).
 */
import {headFont} from '../../../type'
import type {ActState, Packet} from '../acts'
import {stickerX} from '../acts'
import type {Stk} from '../cards'
import {STK, stkX} from '../cards'
import type {Fx, Ink} from '../registry'
import {clubOf} from './ground'
import {LOOK} from './look'
import {boardWord} from '../board-words'
import {texture, alpha, disc, grain, hash, lin, mix, noShadow, rr, shade, tabletop, TAU, verdictMark, vignette, type G} from './paint'

/** one album sticker, centred at (x, y), `w` wide (5:7). `back`: its printed back (real or fake). */
export function sticker(g: G, x: number, y: number, w: number, o: {club: string; seed: number; back?: 'real' | 'fake' | 'plain'; dim?: boolean; rot?: number; flip?: number; lift?: number}): void {
  const h = w * 1.4, u = w / 120, flip = o.flip ?? 1
  g.save(); g.translate(x, y); g.rotate(o.rot ?? 0); g.scale(Math.max(0.02, Math.abs(flip)), 1)
  shade(g, 10 + (o.lift ?? 0) * 26, 4 + (o.lift ?? 0) * 14, 0.5)
  rr(g, -w / 2, -h / 2, w, h, 6 * u); g.fillStyle = LOOK.paper; g.fill(); noShadow(g)
  if (o.back) {
    // the back: printer's lines and the roundel (a fake's lines run crooked and smudge, and the roundel is missing)
    const fake = o.back === 'fake'
    g.fillStyle = fake ? mix(LOOK.paper, LOOK.paperDark, 0.35) : LOOK.paper; rr(g, -w / 2 + 3 * u, -h / 2 + 3 * u, w - 6 * u, h - 6 * u, 4 * u); g.fill()
    if (o.back !== 'plain') {
      for (let k = 0; k < 7; k++) { const ly = -h / 2 + 22 * u + k * 13 * u, lw = (w - 30 * u) * (0.5 + 0.5 * hash(o.seed * 9 + k)); g.strokeStyle = fake ? alpha(LOOK.inkDark, 0.35) : LOOK.inkDark; g.lineWidth = fake ? 5 * u : 2.2 * u; g.beginPath(); g.moveTo(-w / 2 + 15 * u, ly + (fake ? (hash(k + o.seed) - 0.5) * 6 * u : 0)); g.lineTo(-w / 2 + 15 * u + lw, ly + (fake ? (hash(k * 3 + o.seed) - 0.5) * 8 * u : 0)); g.stroke() }
      if (!fake) { disc(g, 0, h / 2 - 34 * u, 20 * u, o.club); disc(g, 0, h / 2 - 34 * u, 13 * u, LOOK.paper); disc(g, 0, h / 2 - 34 * u, 7 * u, o.club) }
      else { g.fillStyle = alpha(LOOK.inkDark, 0.18); g.beginPath(); g.ellipse(6 * u, h / 2 - 34 * u, 26 * u, 14 * u, 0.4, 0, TAU); g.fill() }
    } else {
      // the packet's printed back of a face-down sticker: the club's colour in diagonal bands
      g.save(); rr(g, -w / 2 + 3 * u, -h / 2 + 3 * u, w - 6 * u, h - 6 * u, 4 * u); g.clip()
      for (let k = -8; k < 12; k++) { g.fillStyle = k % 2 ? alpha(o.club, 0.85) : alpha(o.club, 0.55); g.beginPath(); g.moveTo(-w / 2 + k * 16 * u, -h / 2); g.lineTo(-w / 2 + k * 16 * u + 8 * u, -h / 2); g.lineTo(-w / 2 + k * 16 * u + 8 * u + h, h / 2); g.lineTo(-w / 2 + k * 16 * u + h, h / 2); g.fill() }
      g.restore(); disc(g, 0, 0, 22 * u, LOOK.paper); disc(g, 0, 0, 14 * u, o.club)
    }
  } else {
    // the face: the club's colour, the window with the figure, the name plate, the code
    const ix = -w / 2 + 4 * u, iy = -h / 2 + 4 * u, iw = w - 8 * u, ih = h - 8 * u
    g.fillStyle = o.club; g.fillRect(ix, iy, iw, ih)
    const wx = ix + 6 * u, wy = iy + 6 * u, ww = iw - 12 * u, wh = ih * 0.6
    g.fillStyle = lin(g, 0, wy, 0, wy + wh, [[0, mix(o.club, LOOK.white, 0.25)], [1, mix(o.club, LOOK.shadow, 0.3)]]); g.fillRect(wx, wy, ww, wh)
    g.save(); g.beginPath(); g.rect(wx, wy, ww, wh); g.clip()
    // a player of the album is a drawn player: never the family's own faces (character audit 18.12.2026: Dad and the
    // mate printed as footballers on every club's stickers was the same man in two lives)
    {
    const fx = wx + ww / 2, fy = wy + wh * 0.42
    g.strokeStyle = LOOK.inkDark; g.lineWidth = 2 * u
    g.fillStyle = LOOK.paper; g.beginPath(); g.moveTo(fx - ww * 0.62, wy + wh + 4 * u); g.quadraticCurveTo(fx - ww * 0.55, fy + wh * 0.3, fx - ww * 0.16, fy + wh * 0.26); g.lineTo(fx + ww * 0.16, fy + wh * 0.26); g.quadraticCurveTo(fx + ww * 0.55, fy + wh * 0.3, fx + ww * 0.62, wy + wh + 4 * u); g.closePath(); g.fill(); g.stroke()
    g.fillStyle = LOOK.skin; g.beginPath(); g.ellipse(fx, fy, ww * 0.15, wh * 0.21, 0, 0, TAU); g.fill(); g.stroke()
    g.fillStyle = [LOOK.inkDark, LOOK.leather, LOOK.woodDark][o.seed % 3]!; g.beginPath(); g.ellipse(fx, fy - wh * 0.13, ww * 0.16, wh * 0.1, 0, Math.PI, TAU); g.fill()
    }
    g.restore()
    g.strokeStyle = LOOK.inkDark; g.lineWidth = 2 * u; g.strokeRect(wx, wy, ww, wh)
    g.fillStyle = LOOK.paper
    g.fillRect(wx, wy, 26 * u, 16 * u)
    g.fillStyle = LOOK.inkDark
    g.font = headFont((11 * u))
    g.textAlign = 'center'
    g.fillText(String(1 + Math.floor(hash(o.seed + 8) * 239)).padStart(3, '0'), wx + 13 * u, wy + 12 * u)
    const py = wy + wh + 6 * u
    g.fillStyle = LOOK.paper; g.fillRect(wx, py, ww, ih * 0.2); g.strokeRect(wx, py, ww, ih * 0.2)
    g.fillStyle = LOOK.inkDark; g.fillRect(wx + ww * 0.15, py + ih * 0.06, ww * 0.7 * (0.6 + 0.4 * hash(o.seed)), ih * 0.08)
    g.fillStyle = alpha(LOOK.paper, 0.85); g.fillRect(wx, py + ih * 0.23, ww * 0.3, ih * 0.05)
  }
  if (o.dim) { g.fillStyle = alpha(LOOK.shadow, 0.35); rr(g, -w / 2, -h / 2, w, h, 6 * u); g.fill() }
  g.restore()
}

/** the album page: cream card with printed squares; `filled` of them carry a sticker */
function page(g: G, x: number, y: number, w: number, h: number, club: string, filled: number, slots: number, u: number): void {
  shade(g, 24 * u, 12 * u, 0.55); g.fillStyle = LOOK.paper; rr(g, x, y, w, h, 6 * u); g.fill(); noShadow(g)
  g.fillStyle = club; g.fillRect(x, y, w, 18 * u)
  const cols = 2, sw = (w - 30 * u) / cols, sh = sw * 1.3
  for (let i = 0; i < slots; i++) {
    const c = i % cols, r = Math.floor(i / cols), sx = x + 10 * u + c * (sw + 10 * u), sy = y + 28 * u + r * (sh + 8 * u)
    if (sy + sh > y + h) break
    if (i < filled) sticker(g, sx + sw / 2, sy + sh / 2, sw * 0.95, {club, seed: i + 3})
    else { g.strokeStyle = alpha(LOOK.paperDark, 0.9); g.setLineDash([6 * u, 5 * u]); g.lineWidth = 2 * u; g.strokeRect(sx, sy, sw, sh); g.setLineDash([]) }
  }
}

export const packetScene = {
  aspect: 0.8,
  draw(g: G, W: number, H: number, st: ActState, ink: Ink, now: number, fx: Fx) {
    const s = st as Packet, u = W / 640, club = clubOf(ink)
    tabletop(g, W, H, {cloth: true, scarf: fx.stage?.hapoel === false ? club : undefined, lamp: {x: 0.5, y: 0.35}})
    if (!s.open) {
      // the packet: foil with the club's band, the seam dotted across its top; the flap curls back as the seam gives
      const x0 = W * 0.2, x1 = W * 0.8, top = H * 0.25, bot = H * 0.7, seamY = H * 0.32
      shade(g, 30 * u, 18 * u, 0.6); g.fillStyle = LOOK.foilDark; rr(g, x0, top, x1 - x0, bot - top, 10 * u); g.fill(); noShadow(g)
      g.fillStyle = lin(g, x0, top, x1, bot, [[0, LOOK.foil], [0.35, LOOK.foilHi], [0.5, LOOK.foil], [0.75, LOOK.foilHi], [1, LOOK.foilDark]]); rr(g, x0, top, x1 - x0, bot - top, 10 * u); g.fill()
      // the foil's crinkle and a sheen that moves
      for (let k = 0; k < 18; k++) { const yy = top + hash(k) * (bot - top); g.strokeStyle = alpha(LOOK.white, 0.18); g.lineWidth = 1.5 * u; g.beginPath(); g.moveTo(x0, yy); g.lineTo(x1, yy + (hash(k * 3) - 0.5) * 40 * u); g.stroke() }
      const sx = x0 + ((now * 0.25) % 1) * (x1 - x0); g.fillStyle = lin(g, sx - 60 * u, 0, sx + 60 * u, 0, [[0, alpha(LOOK.white, 0)], [0.5, alpha(LOOK.white, 0.35)], [1, alpha(LOOK.white, 0)]]); g.fillRect(Math.max(x0, sx - 60 * u), top, 120 * u, bot - top)
      g.fillStyle = club; g.fillRect(x0, H * 0.44, x1 - x0, H * 0.12)
      disc(g, W / 2, H * 0.5, 54 * u, LOOK.paper); disc(g, W / 2, H * 0.5, 42 * u, club); disc(g, W / 2, H * 0.5, 22 * u, LOOK.paper)
      for (let k = 0; k < 4; k++) sticker(g, W * (0.3 + k * 0.13), H * 0.64, 70 * u, {club, seed: k, rot: (k - 1.5) * 0.08})
      // Printed foil, knurled edges and a football roundel.
      g.save()
      rr(g, x0, top, x1 - x0, bot - top, 10 * u); g.clip()
      for (let i = 0; i < 90; i++) {
        const x = x0 + i * (x1 - x0) / 90
        g.fillStyle = alpha(i % 2 ? LOOK.white : LOOK.shadow, 0.28)
        g.fillRect(x, top, 2 * u, 14 * u); g.fillRect(x, bot - 14 * u, 2 * u, 14 * u)
      }
      g.translate(W / 2, H * 0.5)
      disc(g, 0, 0, 39 * u, LOOK.paper)
      g.fillStyle = LOOK.inkDark
      for (let j = -1; j < 5; j++) {
        g.save()
        if (j >= 0) { g.rotate(j * TAU / 5); g.translate(0, -30 * u) }
        g.beginPath()
        for (let k = 0; k < 5; k++) g.lineTo(Math.sin(k * TAU / 5) * 12 * u, -Math.cos(k * TAU / 5) * 12 * u)
        g.fill(); g.fillRect(-u, -24 * u, u, 14 * u); g.restore()
      }
      g.restore()
      g.save()
      rr(g, x0, top, x1 - x0, bot - top, 10 * u); g.clip()
      g.globalCompositeOperation = 'multiply'
      // Bloomfield is Tel Aviv's: on every other club the packet's photo is the stadium he is in (stage.ts), or none
      const shot = fx.stage && !fx.stage.hapoel ? (fx.stage.set === 'ground' ? fx.stage.plate : null) : '/life/art/bloom80Goal.webp'
      if (shot) texture(g, shot, x0, H * 0.33, x1 - x0, H * 0.11, 0.64)
      g.globalCompositeOperation = 'source-over'
      g.textAlign = 'center'; g.textBaseline = 'middle'
      g.font = headFont(Math.round(41 * u))
      g.fillStyle = LOOK.inkDark; g.fillText('FAN LIFE', W / 2, H * 0.387, W * 0.4)
      g.fillStyle = LOOK.white; g.fillText('FAN LIFE', W / 2 - 2 * u, H * 0.387 - 3 * u, W * 0.4)
      g.font = headFont(Math.round(18 * u)); g.fillStyle = LOOK.paper
      g.fillText(boardWord('hood.board.packet.football'), W * 0.304, H * 0.501, W * 0.3); g.fillText(boardWord('hood.board.packet.stickers'), W * 0.696, H * 0.501, W * 0.3)
      const shine = fx.reduced ? x0 : x0 + (s.seam || ((now * 0.32) % 1)) * (x1 - x0)
      g.fillStyle = lin(g, shine - 60 * u, top, shine + 60 * u, top + 44 * u, [[0, alpha(LOOK.paper, 0)], [0.48, alpha(LOOK.paper, 0.36)], [1, alpha(LOOK.paper, 0)]])
      g.fillRect(x0, top, x1 - x0, bot - top)
      g.restore()

      // the seam: dots to tear along, the part already open as a ragged dark mouth
      g.strokeStyle = alpha(LOOK.inkDark, 0.7); g.setLineDash([8 * u, 7 * u]); g.lineWidth = 3 * u; g.beginPath(); g.moveTo(x0, seamY); g.lineTo(x1, seamY); g.stroke(); g.setLineDash([])
      const at = x0 + (x1 - x0) * s.seam
      if (s.seam > 0) {
        g.fillStyle = LOOK.shadow; g.beginPath(); g.moveTo(x0, seamY); for (let k = 0; k <= 20; k++) { const xx = x0 + (at - x0) * k / 20; g.lineTo(xx, seamY + (s.torn ? (hash(k * 7) - 0.5) * 18 * u : 3 * u * Math.sin(k))) } g.lineTo(at, seamY - 6 * u); g.lineTo(x0, seamY - 6 * u); g.closePath(); g.fill()
        // the flap, folded back up: the foil's inside, brighter
        g.fillStyle = lin(g, 0, seamY - 70 * u, 0, seamY, [[0, LOOK.foilHi], [1, LOOK.foil]]); g.beginPath(); g.moveTo(x0, seamY); g.lineTo(at, seamY); g.lineTo(at - 20 * u, seamY - 60 * u * Math.min(1, s.seam * 2)); g.lineTo(x0 + 10 * u, seamY - 70 * u * Math.min(1, s.seam * 2)); g.closePath(); g.fill()
        if (s.torn) verdictMark(g, at, seamY - 40 * u, 26 * u, false, LOOK.stampRed)
      }
      // the corner to pull from, pulsing until he starts
      if (s.seam === 0) { disc(g, x0 + 6 * u, seamY, (14 + 4 * Math.sin(now * 5)) * u, alpha(ink.accent, 0.8)) }
    } else {
      // the doubles pile (left, a rubber band round it) and the album page (right)
      const n = s.stickers.length, dbl = s.stickers.filter(k => k.sorted === 'doubles').length, pg = s.stickers.filter(k => k.sorted === 'page').length
      g.save(); g.translate(W * 0.16, H * 0.86); g.rotate(-0.12)
      for (let k = 0; k < Math.max(1, dbl); k++) sticker(g, k * 3 * u, -k * 3 * u, 110 * u, {club, seed: 20 + k, dim: dbl === 0, rot: (hash(k) - 0.5) * 0.2})
      g.strokeStyle = LOOK.leather; g.lineWidth = 6 * u; g.beginPath(); g.moveTo(-70 * u, 0); g.lineTo(70 * u, 0); g.stroke()
      g.restore()
      page(g, W * 0.6, H * 0.7, W * 0.38, H * 0.32, club, pg, 4, u)
      // where a held one would go: the two ends glow
      const held = s.held !== null && s.stickers[s.held]?.turned
      if (held) { g.fillStyle = alpha(ink.accent, 0.18); g.fillRect(0, H * 0.68, W * 0.32, H * 0.32); g.fillRect(W * 0.58, H * 0.68, W * 0.42, H * 0.32) }
      s.stickers.forEach((k, j) => {
        if (k.sorted) return
        const x = stickerX(j, n) * W, y = 0.45 * H
        const flip = k.at !== undefined && !fx.reduced ? Math.cos(Math.min(1, (s.t - k.at) * 3) * Math.PI) : 1
        const press = fx.at && Math.abs(fx.at.x - stickerX(j, n)) < 0.09 ? fx.pop : 0
        const showFace = k.turned && flip <= 0 || k.turned && k.at === undefined
        sticker(g, x, y - press * 8 * u, n > 4 ? 112 * u : 128 * u, {club, seed: j, back: showFace || (k.turned && fx.reduced) ? undefined : 'plain', flip: k.turned ? flip : 1, dim: k.turned && k.double && (showFace || fx.reduced), lift: press})
        if (k.turned && (showFace || fx.reduced)) {
          if (k.double) { g.fillStyle = alpha(LOOK.inkDark, 0.8); rr(g, x - 30 * u, y + 70 * u, 60 * u, 30 * u, 15 * u); g.fill(); g.strokeStyle = LOOK.paper; g.lineWidth = 3 * u; g.strokeRect(x - 18 * u, y + 78 * u, 14 * u, 14 * u); g.strokeRect(x - 10 * u, y + 82 * u, 14 * u, 14 * u) }
          else { g.save(); g.translate(x + 48 * u, y - 72 * u); g.rotate(now); g.fillStyle = ink.accent; g.beginPath(); for (let q = 0; q < 16; q++) { const a = q * TAU / 16, r = q % 2 ? 14 * u : 26 * u; g[q ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r) } g.closePath(); g.fill(); g.restore() }
        }
      })
      // the arrows: doubles ←, page → (once a sticker is turned)
      if (s.stickers.some(k => k.turned && !k.sorted)) { const k = (now * 1.2) % 1; g.fillStyle = alpha(LOOK.paper, 0.6 * (1 - k)); for (const d of [-1, 1]) { const ax = W * (0.5 + d * (0.2 + 0.1 * k)), ay = H * 0.62; g.beginPath(); g.moveTo(ax + d * 18 * u, ay); g.lineTo(ax - d * 6 * u, ay - 14 * u); g.lineTo(ax - d * 6 * u, ay + 14 * u); g.closePath(); g.fill() } }
    }
    vignette(g, W, H, 0.45); grain(g, W, H, 0.04)
  },
}

export const swapScene = {
  aspect: 0.8,
  draw(g: G, W: number, H: number, st: ActState, ink: Ink, now: number, fx: Fx) {
    const s = st as Stk, u = W / 640, club = clubOf(ink)
    tabletop(g, W, H, {seed: 14, lamp: {x: 0.5, y: 0.3}})
    if (s.phase === 'audit') {
      // the other boy's hand of stickers fanned on the bench; the ones he has dealt with are gone (taken right, refused left)
      s.cards.forEach((c, j) => {
        if (c.took !== null) return
        const x = stkX(j) * W, y = STK.cardY * H, press = fx.at && Math.abs(fx.at.x - stkX(j)) < 0.09 ? fx.pop : 0
        const drag = s.swipe && s.swipe.i === j ? 0 : 0
        sticker(g, x + drag, y - press * 10 * u, 118 * u, {club, seed: j, back: c.flipped ? (c.fake ? 'fake' : 'real') : 'plain', rot: (j - 1.5) * 0.05, lift: press})
        if (!c.flipped) { const k = (now * 1.1 + j * 0.2) % 1; g.fillStyle = alpha(LOOK.paper, 0.55 * (1 - k)); const ay = y - 100 * u - k * 20 * u; g.beginPath(); g.moveTo(x, ay - 12 * u); g.lineTo(x - 12 * u, ay + 4 * u); g.lineTo(x + 12 * u, ay + 4 * u); g.closePath(); g.fill() }
      })
      // the two ends: refuse (left, back to him) and take (right, into your pile)
      const taken = s.cards.filter(c => c.took === true).length, refused = s.cards.filter(c => c.took === false).length
      for (let k = 0; k < taken; k++) sticker(g, W * 0.82 + k * 4 * u, H * 0.82 - k * 4 * u, 96 * u, {club, seed: 30 + k, rot: 0.1})
      for (let k = 0; k < refused; k++) sticker(g, W * 0.18 + k * 4 * u, H * 0.82 - k * 4 * u, 96 * u, {club, seed: 40 + k, back: 'plain', rot: -0.1, dim: true})
      if (s.cards.some(c => c.flipped && c.took === null)) { verdictMark(g, W * 0.82, H * 0.66, 30 * u, true, alpha(ink.accent, 0.9)); verdictMark(g, W * 0.18, H * 0.66, 30 * u, false, alpha(LOOK.paper, 0.7)) }
    } else {
      // the page with its one empty square; the last sticker hovers over it at his angle; straight is a clean edge
      // three are in, and the one that is missing has its own printed square: it lay over the faces of the others (26.12.2026)
      page(g, W * 0.1, H * 0.08, W * 0.8, H * 0.84, club, 3, 4, u)
      const own = (W * 0.8 - 30 * u) / 2, sw = own * 0.95, sx = W * 0.1 + 20 * u + own * 1.5, sy = H * 0.08 + 36 * u + own * 1.95
      g.strokeStyle = alpha(ink.accent, 0.8); g.lineWidth = 4 * u; g.setLineDash([10 * u, 8 * u]); g.strokeRect(sx - own / 2, sy - own * 0.65, own, own * 1.3); g.setLineDash([])
      const straight = Math.abs(s.angle) <= STK.straight
      sticker(g, sx, sy + s.off * H, sw, {club, seed: 9, rot: s.angle, lift: s.done ? 0 : 0.6})
      g.strokeStyle = alpha(straight ? ink.accent : LOOK.stampRed, 0.9); g.lineWidth = 3 * u; g.beginPath(); g.moveTo(sx - own * 0.46, sy - own * 0.68); g.lineTo(sx + own * 0.46, sy - own * 0.68); g.stroke()
    }
    vignette(g, W, H, 0.45); grain(g, W, H, 0.04)
  },
}
