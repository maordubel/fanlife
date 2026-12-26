/**
 * THE STALL — three close-ups on one tabletop with one brass loupe (round 4, "merge where two are the same game"):
 *   SPOT THE SHIRT (spot-the-shirt): three shirts on the market stall, the real one's card pinned top left. Under the
 *     loupe a shirt's details are sharp and big; outside it they blur. The seller shuffles; tap the real one.
 *   KIT DETECTIVE (kit-detective): the same table, the things to sort at the top, the piles as real containers below
 *     (Mum's purse and his jar; three envelopes; a box, his own pile and a gift box; three volunteers).
 *   PROGRAMME HUNT (programme-hunt): an old team photo in a programme; the loupe finds the odd seam (the heartbeat
 *     quickens as it nears), then which kit's cloth it is, then the knot in the corner.
 * Same state and hit areas as the engines (`chapters2.ts` SPOT, `cards.ts` KIT and HUNT).
 */
import type {ActState} from '../acts'
import type {Hunt, Kit} from '../cards'
import {KIT, huntWarmth, pileX} from '../cards'
import type {Spot, Shirt} from '../chapters2'
import {SPOT, shirtX} from '../chapters2'
import type {Fx, Ink} from '../registry'
import {LOOK} from './look'
import {clubOf, COATS} from './ground'
import {sprite} from './sprites'
import {alpha, beacon, coin, disc, grain, hash, lin, mix, noShadow, paper, rad, rr, shade, tabletop, texture, TAU, verdictMark, vignette, type G} from './paint'

/** a football shirt laid flat, `w` wide, centred: its stripes, its collar, its badge (`sharp` 0 blurred … 1 crisp) */
export function shirt(g: G, x: number, y: number, w: number, o: {club: string; second: string; sh?: Shirt; sharp?: number; stitched?: boolean; lift?: number; dim?: boolean}): void {
  const h = w * 0.95, u = w / 200, sh = o.sh ?? {stripes: 3, collar: 'round', badge: 'left'}, sharp = o.sharp ?? 1
  g.save(); g.translate(x, y)
  shade(g, 14 + (o.lift ?? 0) * 26, 6 + (o.lift ?? 0) * 14, 0.5)
  const q = w / 100, body = () => { g.beginPath(); g.moveTo(-16 * q, -h * 0.5); g.quadraticCurveTo(0, -h * 0.4, 16 * q, -h * 0.5); g.lineTo(30 * q, -h * 0.45); g.quadraticCurveTo(41 * q, -h * 0.41, 50 * q, -h * 0.14); g.lineTo(34 * q, -h * 0.05); g.lineTo(29 * q, -h * 0.17); g.quadraticCurveTo(27 * q, h * 0.2, 30 * q, h * 0.5); g.quadraticCurveTo(0, h * 0.55, -30 * q, h * 0.5); g.quadraticCurveTo(-27 * q, h * 0.2, -29 * q, -h * 0.17); g.lineTo(-34 * q, -h * 0.05); g.lineTo(-50 * q, -h * 0.14); g.quadraticCurveTo(-41 * q, -h * 0.41, -30 * q, -h * 0.45); g.closePath() }
  body(); g.fillStyle = o.second; g.fill(); noShadow(g)
  g.save(); body(); g.clip()
  // the stripes in the club's colour: their count is one of the three details
  const n = sh.stripes, sw = w * 0.6 / (n * 2 - 1)
  g.globalAlpha = 0.35 + 0.65 * sharp
  for (let k = 0; k < n; k++) { g.fillStyle = o.club; g.fillRect(-w * 0.3 + k * 2 * sw, -h * 0.6, sw, h * 1.2) }
  g.globalAlpha = 1
  g.fillStyle = lin(g, -w / 2, 0, w / 2, 0, [[0, alpha(LOOK.shadow, 0.25)], [0.5, alpha(LOOK.white, 0.08)], [1, alpha(LOOK.shadow, 0.25)]]); g.fillRect(-w / 2, -h / 2, w, h * 1.05)
  // two folds and the knit, the light from the left
  for (const [a, b, c] of [[-0.2, 0.05, 0.3], [0.13, -0.08, 0.2], [0.2, 0.2, 0.42]] as const) { g.strokeStyle = alpha(LOOK.shadow, 0.22); g.lineWidth = 5 * u; g.beginPath(); g.moveTo(w * a, h * b); g.quadraticCurveTo(w * (a + 0.06), h * (b + c) / 2, w * (a - 0.03), h * (c + 0.12)); g.stroke() }
  texture(g, '/life/town/tex/fabric/knit.webp', -w / 2, -h / 2, w, h * 1.05, 0.35, 'soft-light')
  g.restore()
  // the collar: a V or a round neck
  g.fillStyle = mix(o.second, LOOK.shadow, 0.25); g.strokeStyle = LOOK.inkDark; g.lineWidth = 2 * u
  g.globalAlpha = 0.4 + 0.6 * sharp
  g.beginPath()
  if (sh.collar === 'v') { g.moveTo(-w * 0.13, -h * 0.47); g.lineTo(0, -h * 0.2); g.lineTo(w * 0.13, -h * 0.47); g.closePath() } else g.ellipse(0, -h * 0.44, w * 0.13, h * 0.09, 0, 0, TAU)
  g.fill(); g.stroke()
  // the badge on the chest, left or right; a real one is stitched (a ring of stitches), a copy is printed flat
  const bx = (sh.badge === 'left' ? -1 : 1) * w * 0.15, by = -h * 0.22
  disc(g, bx, by, w * 0.07, LOOK.paper); disc(g, bx, by, w * 0.045, o.club)
  if (o.stitched) { g.strokeStyle = LOOK.inkDark; g.lineWidth = 1.5 * u; g.setLineDash([3 * u, 2.5 * u]); g.beginPath(); g.arc(bx, by, w * 0.085, 0, TAU); g.stroke(); g.setLineDash([]) }
  g.globalAlpha = 1
  if (o.dim) { body(); g.fillStyle = alpha(LOOK.shadow, 0.4); g.fill() }
  g.restore()
}

/** the brass loupe over (x, y): what is under it drawn again `zoom` times bigger, inside its glass */
function loupe(g: G, x: number, y: number, r: number, zoom: number, under: () => void, o: {pulse?: number; color?: string} = {}): void {
  g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip()
  g.translate(x, y); g.scale(zoom, zoom); g.translate(-x, -y); under()
  g.restore()
  g.fillStyle = rad(g, x - r * 0.4, y - r * 0.4, r * 0.05, r, [[0, alpha(LOOK.white, 0.25)], [0.4, alpha(LOOK.white, 0)], [1, alpha(LOOK.glass, 0.2)]]); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill()
  g.lineWidth = r * 0.14; g.strokeStyle = lin(g, x - r, y - r, x + r, y + r, [[0, LOOK.brassHi], [0.5, LOOK.brass], [1, LOOK.brassDark]]); g.beginPath(); g.arc(x, y, r * 1.06, 0, TAU); g.stroke()
  g.save(); g.translate(x, y); g.rotate(Math.PI / 4); shade(g, 12, 8, 0.5); g.fillStyle = lin(g, -r * 0.12, 0, r * 0.12, 0, [[0, LOOK.woodDark], [0.5, LOOK.woodLight], [1, LOOK.woodDark]]); rr(g, -r * 0.12, r * 1.12, r * 0.24, r * 1.1, r * 0.1); g.fill(); noShadow(g); g.restore()
  if (o.pulse) { g.strokeStyle = alpha(o.color ?? LOOK.glow, o.pulse); g.lineWidth = r * 0.08; g.beginPath(); g.arc(x, y, r * (1.25 + 0.25 * (1 - o.pulse)), 0, TAU); g.stroke() }
}

const second = (ink: Ink) => mix(ink.cream, LOOK.paper, 0.5)

export const spotScene = {
  aspect: 0.8,
  draw(g: G, W: number, H: number, st: ActState, ink: Ink, now: number, fx: Fx) {
    const s = st as Spot, u = W / 640, club = clubOf(ink), sec = second(ink)
    tabletop(g, W, H, {cloth: true, scarf: fx.stage?.hapoel === false ? club : undefined, base: LOOK.cloth, lamp: {x: 0.5, y: 0.5}})
    // the stall's awning edge along the top
    for (let k = 0; k < 10; k++) { g.fillStyle = k % 2 ? LOOK.paper : club; g.beginPath(); /* its cloth goes on up out of the picture: a strip of it lay across the middle of the table (26.12.2026) */ g.moveTo(k * W / 10, -H); g.lineTo((k + 1) * W / 10, -H); g.lineTo((k + 1) * W / 10, 30 * u); g.quadraticCurveTo((k + 0.5) * W / 10, 50 * u, k * W / 10, 30 * u); g.fill() }
    g.fillStyle = lin(g, 0, -H * 0.4, 0, 40 * u, [[0, alpha(LOOK.night, 0.92)], [0.75, alpha(LOOK.night, 0.45)], [1, alpha(LOOK.night, 0)]]); g.fillRect(0, -H, W, H + 40 * u)
    // the card he carries: the real shirt, drawn sharp (its three details)
    paper(g, W * 0.17, H * 0.19, W * 0.26, H * 0.2, {rot: -0.06})
    shirt(g, W * 0.17, H * 0.2, W * 0.18, {club, second: sec, sh: s.shirts[s.real], stitched: true})
    verdictMark(g, W * 0.27, H * 0.12, 16 * u, true, ink.accent)
    const layer = (sharpAll: boolean) => s.shirts.forEach((sh, i) => {
      const x = W * shirtX(s, i), lift = s.t - s.movedAt < SPOT.moveS && !fx.reduced ? Math.sin(Math.PI * (s.t - s.movedAt) / SPOT.moveS) * 30 * u : 0
      shirt(g, x, H * SPOT.y - lift, W * 0.26, {club, second: sec, sh, sharp: sharpAll || s.done ? 1 : 0.12, stitched: i === s.real, lift: lift ? 0.6 : 0})
    })
    layer(false)
    if (s.loupe && !s.done) { const lx = W * s.loupe.x, ly = H * s.loupe.y; loupe(g, lx, ly, W * SPOT.loupeR, 1.9, () => { tabletop(g, W, H, {cloth: true, scarf: fx.stage?.hapoel === false ? club : undefined}); layer(true) }) }
    else if (!s.done && s.t < 4) beacon(g, W * SPOT.x[1], H * SPOT.y, 70 * u, now, alpha(LOOK.paper, 0.6), fx.reduced)
    if (s.done) { const x = W * shirtX(s, s.real); verdictMark(g, x, H * (SPOT.y + 0.2), 40 * u, s.found, s.found ? ink.accent : LOOK.stampRed) }
    vignette(g, W, H, 0.45); grain(g, W, H, 0.04)
  },
}

export const kitScene = {
  aspect: 0.8,
  draw(g: G, W: number, H: number, st: ActState, ink: Ink, now: number, fx: Fx) {
    const s = st as Kit, u = W / 640, club = clubOf(ink), sec = second(ink)
    tabletop(g, W, H, {seed: 21, lamp: {x: 0.5, y: 0.3}})
    // the piles: real containers along the bottom
    for (let i = 0; i < s.piles; i++) {
      const cx = pileX(i, s.piles) * W, cy = (KIT.pileY + 0.09) * H, pw = W / s.piles * 0.86, gone = s.gone.includes(i)
      g.globalAlpha = gone ? 0.25 : 1
      const hot = s.held !== null && !gone
      if (s.v === 'coins') {
        if (i === 0) { shade(g, 20, 10, 0.6); g.fillStyle = LOOK.leather; rr(g, cx - pw * 0.4, cy - 50 * u, pw * 0.8, 110 * u, 30 * u); g.fill(); noShadow(g); g.fillStyle = LOOK.brass; rr(g, cx - pw * 0.4, cy - 56 * u, pw * 0.8, 14 * u, 6 * u); g.fill(); coin(g, cx, cy + 10 * u, 22 * u, 'silver') }
        else { shade(g, 20, 10, 0.5); g.fillStyle = alpha(LOOK.glass, 0.45); rr(g, cx - pw * 0.3, cy - 70 * u, pw * 0.6, 140 * u, 16 * u); g.fill(); noShadow(g); g.fillStyle = LOOK.bakeliteHi; rr(g, cx - pw * 0.33, cy - 80 * u, pw * 0.66, 18 * u, 5 * u); g.fill(); coin(g, cx, cy + 30 * u, 22 * u, 'copper'); g.strokeStyle = LOOK.inkDark; g.lineWidth = 3 * u; g.beginPath(); g.moveTo(cx + 14 * u, cy + 18 * u); g.lineTo(cx + 22 * u, cy + 26 * u); g.stroke() }
      } else if (s.v === 'wages') {
        paper(g, cx, cy, pw * 0.85, 120 * u, {color: mix(LOOK.paper, LOOK.glowSoft, 0.2), rot: (i - 1) * 0.04})
        g.strokeStyle = alpha(LOOK.paperDark, 0.9); g.lineWidth = 2 * u; g.beginPath(); g.moveTo(cx - pw * 0.42, cy - 60 * u); g.lineTo(cx, cy - 10 * u); g.lineTo(cx + pw * 0.42, cy - 60 * u); g.stroke()
        const ask = s.asks[i], have = s.items.filter(k => k.pile === i).length
        if (ask != null) for (let k = 0; k < ask; k++) { g.strokeStyle = LOOK.inkDark; g.lineWidth = 2 * u; g.strokeRect(cx - ask * 14 * u + k * 28 * u, cy + 20 * u, 22 * u, 16 * u); if (k < have) { g.fillStyle = ink.accent; g.fillRect(cx - ask * 14 * u + k * 28 * u + 3 * u, cy + 23 * u, 16 * u, 10 * u) } }
        else coin(g, cx, cy + 28 * u, 16 * u, 'copper')
      } else if (s.v === 'shirts') {
        if (i === 2) { shade(g, 20, 10, 0.55); g.fillStyle = club; rr(g, cx - pw * 0.42, cy - 60 * u, pw * 0.84, 130 * u, 8 * u); g.fill(); noShadow(g); g.fillStyle = LOOK.paper; g.fillRect(cx - 8 * u, cy - 60 * u, 16 * u, 130 * u); g.fillRect(cx - pw * 0.42, cy - 4 * u, pw * 0.84, 16 * u) }
        else if (i === 0) { shade(g, 20, 10, 0.55); g.fillStyle = mix(LOOK.paperDark, LOOK.wood, 0.4); rr(g, cx - pw * 0.42, cy - 60 * u, pw * 0.84, 130 * u, 6 * u); g.fill(); noShadow(g); g.strokeStyle = alpha(LOOK.inkDark, 0.4); g.lineWidth = 3 * u; g.beginPath(); g.moveTo(cx - pw * 0.42, cy - 40 * u); g.lineTo(cx + pw * 0.42, cy - 40 * u); g.stroke() }
        else { g.strokeStyle = alpha(LOOK.paper, 0.4); g.setLineDash([10 * u, 8 * u]); g.lineWidth = 3 * u; rr(g, cx - pw * 0.42, cy - 60 * u, pw * 0.84, 130 * u, 10 * u); g.stroke(); g.setLineDash([]) }
      } else if (s.v === 'match') {
        // a tray for each mark, the mark itself painted on its lip
        shade(g, 20, 10, 0.55); g.fillStyle = mix(LOOK.wood, LOOK.woodDark, 0.4); rr(g, cx - pw * 0.44, cy - 62 * u, pw * 0.88, 134 * u, 10 * u); g.fill(); noShadow(g)
        g.fillStyle = mix(LOOK.woodLight, LOOK.paper, 0.2); rr(g, cx - pw * 0.38, cy - 50 * u, pw * 0.76, 110 * u, 6 * u); g.fill(); markOf(g, i, cx, cy + 6 * u, 34 * u, LOOK.inkDark)
      } else {
        // a volunteer: head and shoulders, the job cards he holds in front of him; gone when he leaves
        sprite(g, (['f-man', 'f-mum', 'f-old'] as const)[i % 3]!, cx, cy + 74 * u, {h: 196 * u, tint: COATS[i * 2]!, melt: true})
        if (!gone && s.t > (s.leaveAt[i] ?? 999) - 6) { g.save(); g.globalAlpha = 0.6 + 0.4 * Math.sin(now * 8); g.strokeStyle = LOOK.stampRed; g.lineWidth = 4 * u; g.beginPath(); g.arc(cx, cy - 46 * u, 50 * u, 0, TAU); g.stroke(); g.restore() }
      }
      if (hot) { g.strokeStyle = alpha(ink.accent, 0.35 + 0.25 * Math.sin(now * 6)); g.lineWidth = 3 * u; g.setLineDash([10 * u, 8 * u]); rr(g, cx - W / s.piles * 0.46, (KIT.pileY - 0.04) * H, W / s.piles * 0.92, 0.22 * H, 14 * u); g.stroke(); g.setLineDash([]) }
      g.globalAlpha = 1
    }
    // the things to sort (at the top, or in their pile)
    const order = [...s.items].sort((a, b) => (a.id === s.held ? 1 : 0) - (b.id === s.held ? 1 : 0))
    for (const k of order) {
      const held = k.id === s.held, x = k.p.x * W, y = k.p.y * H - (held ? 12 * u : 0), sq = fx.at && Math.hypot(fx.at.x - k.p.x, fx.at.y - k.p.y) < 0.08 ? fx.pop : 0
      g.save(); g.translate(x, y); if (!fx.reduced) g.scale(1 + 0.15 * sq, 1 - 0.1 * sq); g.translate(-x, -y)
      if (s.v === 'coins') { coin(g, x, y, 30 * u, k.kind === 1 ? 'copper' : 'silver', {lift: held ? 1 : 0, seed: k.id}); if (k.kind === 1) { g.strokeStyle = LOOK.inkDark; g.lineWidth = 4 * u; g.beginPath(); g.moveTo(x + 14 * u, y - 18 * u); g.lineTo(x + 24 * u, y - 8 * u); g.stroke() } else { g.fillStyle = alpha(LOOK.white, 0.6 + 0.4 * Math.sin(now * 3 + k.id)); g.beginPath(); g.ellipse(x - 8 * u, y - 12 * u, 10 * u, 3 * u, -0.6, 0, TAU); g.fill() } }
      else if (s.v === 'wages') { paper(g, x, y, 110 * u, 56 * u, {color: mix(LOOK.feltLit, LOOK.paper, 0.45), rot: (hash(k.id) - 0.5) * 0.3, lift: held ? 1 : 0}); disc(g, x, y, 14 * u, alpha(LOOK.felt, 0.8)) }
      else if (s.v === 'match') { paper(g, x, y, 92 * u, 108 * u, {rot: (hash(k.id) - 0.5) * 0.24, lift: held ? 1 : 0}); markOf(g, k.kind, x, y - 8 * u, 24 * u, LOOK.inkBlue); g.fillStyle = alpha(LOOK.inkDark, 0.35); g.fillRect(x - 28 * u, y + 28 * u, 56 * u, 4 * u); g.fillRect(x - 28 * u, y + 38 * u, 38 * u, 4 * u) }
      else if (s.v === 'shirts') shirt(g, x, y, 100 * u, {club, second: sec, sh: {stripes: 3, collar: 'round', badge: 'left'}, stitched: k.mark, lift: held ? 1 : 0})
      else { paper(g, x, y, 90 * u, 64 * u, {rot: (hash(k.id) - 0.5) * 0.3, lift: held ? 1 : 0}); for (let q = 0; q < 3; q++) { g.fillStyle = alpha(LOOK.inkBlue, 0.7); g.fillRect(x - 30 * u, y - 14 * u + q * 12 * u, (40 + hash(k.id + q) * 20) * u, 4 * u) } }
      g.restore()
    }
    vignette(g, W, H, 0.45); grain(g, W, H, 0.04)
  },
}

/** the three marks things are paired by: a ring, a cross, a triangle (a shape each, never only a colour) */
function markOf(g: G, k: number, x: number, y: number, r: number, color: string): void {
  g.strokeStyle = color; g.lineWidth = Math.max(1.4, r * 0.2); g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath()
  if (k === 0) g.arc(x, y, r, 0, TAU)
  else if (k === 1) { g.moveTo(x - r, y - r); g.lineTo(x + r, y + r); g.moveTo(x + r, y - r); g.lineTo(x - r, y + r) }
  else { g.moveTo(x, y - r); g.lineTo(x + r, y + r * 0.8); g.lineTo(x - r, y + r * 0.8); g.closePath() }
  g.stroke()
}

/** the page under the loupe: a printed sheet in columns, and the small pencil mark somebody left by one line */
function pageScene(g: G, W: number, H: number, s: Hunt, ink: Ink, now: number, fx: Fx): void {
  const u = W / 640, px = W * 0.06, py = H * 0.04, pw = W * 0.88, ph = H * 0.6
  const sheet = () => {
    g.fillStyle = mix(LOOK.paper, LOOK.paperShade, 0.35); g.fillRect(px, py, pw, ph)
    g.fillStyle = alpha(LOOK.inkDark, 0.82); g.fillRect(px + 24 * u, py + 22 * u, pw * 0.62, 20 * u); g.fillRect(px + 24 * u, py + 50 * u, pw * 0.4, 9 * u)
    g.fillStyle = alpha(LOOK.inkDark, 0.5); g.fillRect(px + 24 * u, py + 74 * u, pw - 48 * u, 2 * u)
    const cw = (pw - 72 * u) / 3
    for (let c = 0; c < 3; c++) for (let l = 0; l < 26; l++) {
      const y = py + (90 + l * 15) * u; if (y > py + ph - 20 * u) break
      g.fillStyle = alpha(LOOK.inkDark, 0.3 + hash(c * 31 + l) * 0.2); g.fillRect(px + 24 * u + c * (cw + 12 * u), y, cw * (hash(c * 7 + l * 3) < 0.2 ? 0.55 : 0.86 + hash(l + c) * 0.12), 5 * u)
    }
    markOf(g, s.correct, W * s.spot.x, H * s.spot.y, 5.5 * u, alpha(LOOK.inkBlue, 0.62))
  }
  shade(g, 30 * u, 16 * u, 0.55); g.fillStyle = LOOK.paper; g.fillRect(px - 4 * u, py - 4 * u, pw + 8 * u, ph + 8 * u); noShadow(g)
  sheet()
  // two slips below, a mark on each: one of them is the pencil's
  for (const side of [0, 1] as const) {
    const cx = W * (side ? 0.73 : 0.27), cy = H * 0.82
    paper(g, cx, cy, W * 0.36, H * 0.2, {rot: side ? 0.04 : -0.04})
    markOf(g, side, cx, cy, 34 * u, LOOK.inkDark)
    if (s.phase === 'slip' && !s.done) beacon(g, cx, cy, 90 * u, now + side * 0.5, ink.accent, fx.reduced)
    if (s.done && s.phase === 'slip' && side === s.correct) verdictMark(g, cx, cy, 34 * u, true, ink.accent)
  }
  if (s.phase === 'line' && !s.done) {
    const warm = huntWarmth(s), beat = Math.max(0, 1 - s.beat * 3)
    loupe(g, s.loupe.x * W, s.loupe.y * H, W * 0.13, 2.6, sheet, {pulse: beat * (0.3 + 0.7 * warm), color: warm > 0.6 ? ink.accent : LOOK.glow})
    if (s.dwell > 0) { g.strokeStyle = ink.accent; g.lineWidth = 7 * u; g.beginPath(); g.arc(s.loupe.x * W, s.loupe.y * H, W * 0.155, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, s.dwell / 0.8)); g.stroke() }
  }
  vignette(g, W, H, 0.45); grain(g, W, H, 0.04)
}

export const huntScene = {
  aspect: 0.8,
  draw(g: G, W: number, H: number, st: ActState, ink: Ink, now: number, fx: Fx) {
    const s = st as Hunt, u = W / 640, club = clubOf(ink)
    tabletop(g, W, H, {seed: 4, lamp: {x: 0.5, y: 0.35}})
    if (s.v === 'page') { pageScene(g, W, H, s, ink, now, fx); return }
    // the programme open on the table: a sepia team photo filling its page
    const px = W * 0.06, py = H * 0.04, pw = W * 0.88, ph = H * 0.6
    const photo = () => {
      g.fillStyle = mix(LOOK.paperShade, LOOK.woodLight, 0.3); g.fillRect(px, py, pw, ph)
      g.fillStyle = lin(g, 0, py, 0, py + ph, [[0, mix(LOOK.sky, LOOK.paperShade, 0.6)], [0.5, mix(LOOK.paperShade, LOOK.paperDark, 0.3)], [1, mix(LOOK.feltLit, LOOK.paperDark, 0.6)]]); g.fillRect(px + 10 * u, py + 10 * u, pw - 20 * u, ph - 20 * u)
      // two rows of players in the kit (back row standing, front row crouched)
      for (let r = 0; r < 2; r++) for (let k = 0; k < 6; k++) {
        const x = px + pw * (0.12 + k * 0.152), y = py + ph * (r ? 0.68 : 0.42)
        sprite(g, (['f-teen', 'f-man', 'f-big', 'f-teen', 'f-old', 'f-man'] as const)[(k + r * 2) % 6]!, x, y + 52 * u, {h: 152 * u, tint: club, flip: (k + r) % 2 === 1})
      }
      // the board with their names stands before the front row: nobody ends in a hem over the grass
      g.fillStyle = LOOK.woodDark; g.fillRect(px + 10 * u, H * 0.488, pw - 20 * u, H * 0.05); g.fillStyle = LOOK.paper; for (let k = 0; k < 6; k++) g.fillRect(px + pw * (0.075 + k * 0.152), H * 0.51, pw * 0.09, 4 * u)
      // printed long ago: the whole picture in one brown ink
      g.save(); g.globalCompositeOperation = 'color'; g.fillStyle = alpha(LOOK.woodLight, 0.72); g.fillRect(px + 10 * u, py + 10 * u, pw - 20 * u, ph - 20 * u); g.restore()
      // the odd seam (a tiny stitched line of another cloth) and the knot in the corner: tiny, only the loupe shows them
      g.strokeStyle = s.correct === 0 ? mix(LOOK.inkBlue, LOOK.paperDark, 0.2) : mix(LOOK.stampRed, LOOK.paperDark, 0.2); g.lineWidth = 2 * u; g.setLineDash([3 * u, 2 * u])
      g.beginPath(); g.moveTo(W * s.spot.x - 9 * u, H * s.spot.y); g.lineTo(W * s.spot.x + 9 * u, H * s.spot.y + 3 * u); g.stroke(); g.setLineDash([])
      g.strokeStyle = alpha(LOOK.inkDark, 0.8); g.lineWidth = 1.6 * u; g.beginPath(); g.arc(W * s.knot.x, H * s.knot.y, 4 * u, 0, TAU); g.moveTo(W * s.knot.x - 7 * u, H * s.knot.y + 6 * u); g.lineTo(W * s.knot.x + 7 * u, H * s.knot.y - 6 * u); g.stroke()
      // the photo's age: a wash of grain
      for (let i = 0; i < 260; i++) { g.fillStyle = alpha(LOOK.paperDark, 0.18); g.fillRect(px + hash(i * 1.3) * pw, py + hash(i * 2.9) * ph, 2 * u, 2 * u) }
    }
    shade(g, 30 * u, 16 * u, 0.55); g.fillStyle = LOOK.paper; g.fillRect(px - 8 * u, py - 8 * u, pw + 16 * u, ph + 16 * u); noShadow(g)
    photo()
    // the swatches: the two kits' cloth, left and right (the seam's thread matches one)
    for (const side of [0, 1] as const) {
      const cx = W * (side ? 0.73 : 0.27), cy = H * 0.82, ok = s.phase !== 'seam' && side === s.correct && s.phase === 'knot'
      paper(g, cx, cy, W * 0.36, H * 0.2, {rot: side ? 0.04 : -0.04, color: side ? mix(LOOK.stampRed, LOOK.paper, 0.15) : mix(LOOK.inkBlue, LOOK.paper, 0.15)})
      g.save(); g.translate(cx, cy); g.rotate(side ? 0.04 : -0.04); g.strokeStyle = alpha(LOOK.white, 0.18); g.lineWidth = 2 * u
      for (let k = -10; k < 10; k++) { g.beginPath(); g.moveTo(k * 14 * u, -H * 0.1); g.lineTo(k * 14 * u + 20 * u, H * 0.1); g.stroke() }
      g.restore()
      if (s.phase === 'pick') beacon(g, cx, cy, 90 * u, now + side * 0.5, ink.accent, fx.reduced)
      if (ok) verdictMark(g, cx, cy, 34 * u, true, ink.accent)
    }
    if (s.phase !== 'pick' && !s.done) {
      const warm = huntWarmth(s), beat = Math.max(0, 1 - s.beat * 3)
      loupe(g, s.loupe.x * W, s.loupe.y * H, W * 0.13, 2.6, photo, {pulse: beat * (0.3 + 0.7 * warm), color: warm > 0.6 ? ink.accent : LOOK.glow})
      if (s.dwell > 0) { g.strokeStyle = ink.accent; g.lineWidth = 7 * u; g.beginPath(); g.arc(s.loupe.x * W, s.loupe.y * H, W * 0.155, -Math.PI / 2, -Math.PI / 2 + TAU * Math.min(1, s.dwell / 0.8)); g.stroke() }
    }
    vignette(g, W, H, 0.45); grain(g, W, H, 0.04)
  },
}
