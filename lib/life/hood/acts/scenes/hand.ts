/**
 * LIFE · the hood — THE GHOST HAND of the intro (round 4): a pointing hand, pale and see-through, its fingertip exactly
 * on the point the demo touches. It presses (a little smaller, a ring under the tip) while the stroke is down, and it
 * leaves a short trail of where it went, so the gesture reads in one look.
 */
import {LOOK} from './look'
import {alpha, rr, type G} from './paint'

export function ghostHand(g: G, x: number, y: number, s: number, down: boolean, trail: readonly {x: number; y: number}[] = []): void {
  // the trail: a fading line of where the finger has been
  if (trail.length > 1) {
    g.lineCap = 'round'; g.lineJoin = 'round'
    for (let i = 1; i < trail.length; i++) { const k = i / trail.length; g.strokeStyle = alpha(LOOK.white, 0.55 * k); g.lineWidth = 10 * s * k; g.beginPath(); g.moveTo(trail[i - 1]!.x, trail[i - 1]!.y); g.lineTo(trail[i]!.x, trail[i]!.y); g.stroke() }
  }
  if (down) { g.strokeStyle = alpha(LOOK.white, 0.9); g.lineWidth = 4 * s; g.beginPath(); g.arc(x, y, 22 * s, 0, Math.PI * 2); g.stroke(); g.fillStyle = alpha(LOOK.white, 0.25); g.beginPath(); g.arc(x, y, 22 * s, 0, Math.PI * 2); g.fill() }
  g.save(); g.translate(x, y); const k = (down ? 0.92 : 1) * s; g.scale(k, k); g.rotate(-0.32)
  g.shadowColor = alpha(LOOK.shadow, 0.45); g.shadowBlur = 18; g.shadowOffsetY = down ? 4 : 14
  g.fillStyle = alpha(LOOK.skinHi, 0.92); g.strokeStyle = alpha(LOOK.skinShade, 0.95); g.lineWidth = 2.5
  g.beginPath()
  // the index finger, then the palm with the curled fingers and the thumb
  g.moveTo(-10, 8); g.quadraticCurveTo(-10, -4, 0, -4); g.quadraticCurveTo(10, -4, 10, 8)
  g.lineTo(11, 62)
  g.quadraticCurveTo(14, 52, 24, 54); g.quadraticCurveTo(34, 56, 33, 68)
  g.quadraticCurveTo(38, 60, 47, 64); g.quadraticCurveTo(56, 68, 54, 82)
  g.quadraticCurveTo(60, 78, 66, 84); g.quadraticCurveTo(72, 92, 66, 112)
  g.quadraticCurveTo(58, 146, 24, 150); g.quadraticCurveTo(-6, 150, -14, 122)
  g.lineTo(-30, 92); g.quadraticCurveTo(-36, 80, -26, 76); g.quadraticCurveTo(-18, 73, -10, 86)
  g.closePath(); g.fill(); g.shadowColor = 'transparent'; g.stroke()
  // the nail, the knuckle creases
  g.fillStyle = alpha(LOOK.nail, 0.95); rr(g, -6, 0, 12, 14, 5); g.fill()
  g.strokeStyle = alpha(LOOK.skinShade, 0.6); g.lineWidth = 1.6
  for (const yy of [28, 44]) { g.beginPath(); g.moveTo(-6, yy); g.quadraticCurveTo(0, yy + 2, 6, yy); g.stroke() }
  // a cuff, so it reads as a sleeve and a hand, not a glove
  g.fillStyle = alpha(LOOK.denim, 0.9); g.beginPath(); g.moveTo(-18, 140); g.lineTo(62, 134); g.lineTo(70, 176); g.lineTo(-10, 184); g.closePath(); g.fill()
  g.restore()
}
