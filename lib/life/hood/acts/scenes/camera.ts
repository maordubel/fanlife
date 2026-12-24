/**
 * ONE EXPOSURE (one-exposure) as a close-up: through a film camera's viewfinder. His mates on the terrace steps in
 * scarves, one drifting at the edge; the bright frame lines he drags sideways and stretches up to hold everybody; the
 * split focus circle in the middle; the frame counter on its last exposure. Somebody blinks now and then (eyes shut on
 * the face): press the big chrome shutter between blinks. Same state and hit areas (`paths.ts`, EXPOSURE).
 */
import {headFont} from '../../../type'
import type {ActState} from '../acts'
import type {Exposure} from '../paths'
import {EXPOSURE, blinking, framed} from '../paths'
import type {Fx, Ink} from '../registry'
import {LOOK} from './look'
import {texture, alpha, disc, grain, lin, mix, noShadow, rad, rr, shade, TAU, vignette, type G} from './paint'

export const cameraScene = {
  aspect: 0.8,
  draw(g: G, W: number, H: number, st: ActState, ink: Ink, now: number, fx: Fx) {
    const s = st as Exposure, u = W / 640, vy = H * EXPOSURE.shutterY
    // the picture through the lens: sky, the stand's roof, the steps, the group
    g.fillStyle = lin(g, 0, 0, 0, vy, [[0, LOOK.sky], [0.45, mix(LOOK.sky, LOOK.paper, 0.35)], [0.5, LOOK.crowdA], [1, mix(LOOK.crowdA, LOOK.shadow, 0.3)]]); g.fillRect(0, 0, W, vy)
    g.fillStyle = LOOK.chromeDark; g.beginPath(); g.moveTo(0, H * 0.1); g.lineTo(W, H * 0.04); g.lineTo(W, H * 0.12); g.lineTo(0, H * 0.18); g.fill()
    for (let k = 0; k < 6; k++) { g.fillStyle = alpha(LOOK.shadow, 0.25); g.fillRect(0, H * (0.5 + k * 0.06), W, 4 * u) }
    // Keep the architecture and the figures on the same vintage film stock.
    // the set hook (stage.ts): the stand he is on, never another club's ground (Bloomfield is Tel Aviv's alone)
    const behind = fx.stage ? fx.stage.plate : '/life/art/bloomOldTerrace.webp'
    if (behind) texture(g, behind, 0, 0, W, vy, 0.94, 'luminosity')
    // the group: five people, the last one restless at the edge; one blinks on the beat
    const shut = blinking(s.t) && !s.shot
    s.people.forEach((x, k) => {
      const px = x * W, py = H * 0.4, tall = 1 + 0.08 * Math.sin(k * 2.3)
      // Printed cast photographs hold the same x-centres the lens checks.
      const photo = ['/life/art/ofir.webp', '/life/art/keren.webp', '/life/art/amit.webp', '/life/art/efi.webp', '/life/art/pogi.webp'][k % 5]!
      const ht = 282 * u * tall, wt = ht * [0.342, 0.323, 0.399, 0.333, 0.356][k % 5]!
      const base = H * 0.71
      g.save()
      g.beginPath(); g.ellipse(px, base, wt * 0.59, u * 9, 0, 0, TAU)
      g.fillStyle = alpha(LOOK.shadow, 0.56); g.fill()
      g.filter = 'grayscale(1) sepia(0.28) contrast(1.05)'
      // THE WORKER's cast photographs are Hapoel's alone (rule life-worker-art); every other club's group is drawn
      const printed = (fx.stage?.hapoel ?? true) && texture(g, photo, px - wt / 2, base - ht, wt, ht)
      g.filter = 'none'
      if (printed) {
        if (shut && k === 1) {
          const eye = base - ht * 0.09
          g.strokeStyle = LOOK.inkDark; g.lineWidth = 3 * u
          g.beginPath(); g.moveTo(px - 12 * u, eye); g.lineTo(px + 12 * u, eye); g.stroke()
          g.strokeStyle = ink.accent
          g.beginPath(); g.arc(px, eye, 31 * u, 0, TAU); g.stroke()
        }
        g.restore(); return
      }
      g.restore()
      g.fillStyle = [LOOK.denim, LOOK.leather, LOOK.wool, LOOK.crowdC, LOOK.inkBlue][k % 5]!; rr(g, px - 46 * u, py + 26 * u * tall, 92 * u, 200 * u, 40 * u); g.fill()
      g.fillStyle = ink.accent; rr(g, px - 40 * u, py + 26 * u, 80 * u, 22 * u, 10 * u); g.fill(); g.fillRect(px + 10 * u, py + 34 * u, 16 * u, 80 * u)
      g.fillStyle = LOOK.paper; for (let q = 0; q < 3; q++) g.fillRect(px - 30 * u + q * 26 * u, py + 26 * u, 8 * u, 22 * u)
      disc(g, px, py - 10 * u * tall, 36 * u, [LOOK.skin, LOOK.skinHi, LOOK.skinShade][k % 3]!)
      g.fillStyle = [LOOK.inkDark, LOOK.leather, LOOK.woodDark][k % 3]!; g.beginPath(); g.arc(px, py - 18 * u * tall, 37 * u, Math.PI * 1.05, Math.PI * 1.95); g.fill()
      const ey = py - 12 * u * tall
      if (shut && k === 1) { g.strokeStyle = LOOK.inkDark; g.lineWidth = 3 * u; for (const d of [-1, 1]) { g.beginPath(); g.moveTo(px + d * 12 * u - 6 * u, ey); g.lineTo(px + d * 12 * u + 6 * u, ey); g.stroke() } }
      else { disc(g, px - 12 * u, ey, 4 * u, LOOK.inkDark); disc(g, px + 12 * u, ey, 4 * u, LOOK.inkDark) }
      g.strokeStyle = LOOK.inkDark; g.lineWidth = 2.5 * u; g.beginPath(); g.arc(px, ey + 10 * u, 10 * u, 0.2, Math.PI - 0.2); g.stroke()
    })
    // outside the frame lines: dimmed; the frame lines bright, green-free (cream, the accent when everyone is in)
    const fx0 = (s.cx - s.w / 2) * W, fx1 = (s.cx + s.w / 2) * W, fy0 = H * 0.1, fy1 = H * 0.76, all = framed(s) === s.people.length
    g.fillStyle = alpha(LOOK.shadow, s.shot ? 0.85 : 0.5); g.fillRect(0, 0, fx0, vy); g.fillRect(fx1, 0, W - fx1, vy); g.fillRect(fx0, 0, fx1 - fx0, fy0); g.fillRect(fx0, fy1, fx1 - fx0, vy - fy1)
    const lc = all ? ink.accent : LOOK.paper, cl = 34 * u
    g.strokeStyle = lc; g.lineWidth = 5 * u; g.lineCap = 'round'
    for (const [x, y, dx, dy] of [[fx0, fy0, 1, 1], [fx1, fy0, -1, 1], [fx0, fy1, 1, -1], [fx1, fy1, -1, -1]] as const) { g.beginPath(); g.moveTo(x + dx * cl, y); g.lineTo(x, y); g.lineTo(x, y + dy * cl); g.stroke() }
    g.lineWidth = 1.5 * u; g.strokeStyle = alpha(lc, 0.6); g.strokeRect(fx0, fy0, fx1 - fx0, fy1 - fy0)
    // the people out of the frame get a small cut mark on the frame edge
    s.people.forEach(x => { if (Math.abs(x - s.cx) > s.w / 2) { const ex = x < s.cx ? fx0 : fx1; g.fillStyle = LOOK.stampRed; g.beginPath(); g.moveTo(ex, H * 0.38); g.lineTo(ex + (x < s.cx ? -16 : 16) * u, H * 0.36); g.lineTo(ex + (x < s.cx ? -16 : 16) * u, H * 0.4); g.closePath(); g.fill() } })
    // the split-image focus circle
    const fcx = (fx0 + fx1) / 2, fcy = H * 0.43
    g.strokeStyle = alpha(LOOK.paper, 0.6); g.lineWidth = 2 * u; g.beginPath(); g.arc(fcx, fcy, 36 * u, 0, TAU); g.stroke(); g.beginPath(); g.moveTo(fcx - 36 * u, fcy); g.lineTo(fcx + 36 * u, fcy); g.stroke()
    // the eyepiece's black surround with rounded corners, and the read-out strip (last exposure, a light meter needle)
    g.fillStyle = LOOK.film; g.beginPath(); g.rect(0, 0, W, vy); rr(g, 16 * u, 16 * u, W - 32 * u, vy - 40 * u, 40 * u, false); g.fill('evenodd')
    g.fillStyle = LOOK.film; g.fillRect(0, vy - 26 * u, W, 26 * u)
    g.fillStyle = LOOK.glow; g.font = headFont(Math.round(18 * u)); g.textAlign = 'start'; g.textBaseline = 'middle'; g.fillText('36', 24 * u, vy - 13 * u)
    disc(g, W - 40 * u, vy - 13 * u, 6 * u, blinking(s.t + 0.6) && !s.shot ? LOOK.stampRed : alpha(LOOK.glow, 0.5))
    // the camera body under the eyepiece, its shutter button (the band he presses)
    g.fillStyle = lin(g, 0, vy, 0, H, [[0, LOOK.chromeDark], [0.15, LOOK.chrome], [1, LOOK.chromeDark]]); g.fillRect(0, vy, W, H - vy)
    g.fillStyle = LOOK.bakelite; for (let k = 0; k < 40; k++) g.fillRect(k * W / 40, vy + 18 * u, W / 80, H - vy - 18 * u)
    const bx = W / 2, by = H * 0.93, press = fx.at && fx.at.y > EXPOSURE.shutterY ? fx.pop : 0
    shade(g, 12, 6 - 4 * press, 0.6); disc(g, bx, by + press * 4 * u, 44 * u, LOOK.chromeDark); noShadow(g)
    disc(g, bx, by + press * 4 * u, 38 * u, rad(g, bx - 12 * u, by - 14 * u, 2, 44 * u, [[0, LOOK.chromeHi], [1, LOOK.chromeDark]]))
    if (!s.shot && all && !blinking(s.t)) { g.strokeStyle = alpha(ink.accent, 0.6 + 0.4 * Math.sin(now * 8)); g.lineWidth = 6 * u; g.beginPath(); g.arc(bx, by, 54 * u, 0, TAU); g.stroke() }
    // the shot: the shutter's white flash, then the frame held
    if (s.shot) { const k = Math.max(0, 0.8 - (now % 1.5)); g.fillStyle = alpha(LOOK.white, k); g.fillRect(0, 0, W, vy) }
    vignette(g, W, H, 0.35); grain(g, W, H, 0.05)
  },
}
