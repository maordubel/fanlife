/**
 * LIFE · the face of a packet of stickers, drawn once: the packet in his hands in the street (rush-render/human/print.ts), and the one he
 * tears open close up (hood/acts/scenes/album.ts). One product, one print, wherever it is seen (rule life-close-ups-are-ours).
 */
import {headFont} from './type'

export const PACKET_FACE = {w: 420, h: 560} as const
const darker = (hex: string, k: number) => { const n = parseInt(hex.slice(1), 16); return `#${[16, 8, 0].map(b => Math.round(((n >> b) & 255) * (1 - k)).toString(16).padStart(2, '0')).join('')}` }

/** in the packet's own size, from its top corner; `colour` is the club's, `name` what it is sold by (`hood.packet`) */
export function drawPacket(g: CanvasRenderingContext2D, colour: string, name: string): void {
  const W = PACKET_FACE.w, H = PACKET_FACE.h
  g.fillStyle = colour; g.fillRect(0, 0, W, H)
  // rays out of the ball, two tones of the one colour
  const cx = W / 2, cy = H * 0.6; g.fillStyle = darker(colour, 0.20); for (let i = 0; i < 12; i++) { const t = i * Math.PI / 6; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, H, t, t + Math.PI / 12); g.closePath(); g.fill() }
  // the band of the name, a little uphill
  g.save(); g.translate(cx, H * 0.27); g.rotate(-0.07); g.fillStyle = '#fbf7ee'; g.fillRect(-W, -58, W * 2, 116); g.fillStyle = '#1b1d22'; g.fillRect(-W, 58, W * 2, 7); g.fillRect(-W, -65, W * 2, 7)
  g.fillStyle = colour.toLowerCase() === '#ffffff' ? '#1b1d22' : colour; g.textAlign = 'center'; g.textBaseline = 'middle'; let px = 104
  do { g.font = headFont(px); px -= 4 } while (px > 30 && g.measureText(name).width > W * 0.88)
  g.fillText(name, 0, 5); g.restore()
  // the ball: a middle patch, five cut by its edge, the seams between
  const R = 118; g.save(); g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.fillStyle = '#fbf7ee'; g.fill(); g.clip(); g.fillStyle = '#1b1d22'; g.strokeStyle = '#1b1d22'; g.lineWidth = 6
  const pent = (x: number, y: number, r: number, t: number) => { g.beginPath(); for (let i = 0; i < 5; i++) { const q = t + i * Math.PI * 0.4; g.lineTo(x + Math.cos(q) * r, y + Math.sin(q) * r) } g.closePath(); g.fill() }
  pent(cx, cy, 34, -Math.PI / 2); for (let i = 0; i < 5; i++) { const t = -Math.PI / 2 + i * Math.PI * 0.4, u = t + Math.PI / 5
    g.beginPath(); g.moveTo(cx + Math.cos(t) * 34, cy + Math.sin(t) * 34); g.lineTo(cx + Math.cos(t) * 72, cy + Math.sin(t) * 72); g.lineTo(cx + Math.cos(u) * 88, cy + Math.sin(u) * 88); g.moveTo(cx + Math.cos(t) * 72, cy + Math.sin(t) * 72); g.lineTo(cx + Math.cos(t - Math.PI / 5) * 88, cy + Math.sin(t - Math.PI / 5) * 88); g.stroke(); pent(cx + Math.cos(u) * 116, cy + Math.sin(u) * 116, 36, u + Math.PI) }
  const sh = g.createRadialGradient(cx - 40, cy - 46, 20, cx, cy, R); sh.addColorStop(0, 'rgba(255,255,255,.35)'); sh.addColorStop(0.6, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.32)'); g.fillStyle = sh; g.fillRect(cx - R, cy - R, R * 2, R * 2); g.restore(); g.lineWidth = 7; g.strokeStyle = '#1b1d22'; g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.stroke()
  // the crimps, and the light on foil
  for (const y of [0, H - 34]) for (let x = 0; x < W; x += 10) { g.fillStyle = (x / 10) % 2 ? 'rgba(255,255,255,.34)' : 'rgba(0,0,0,.2)'; g.fillRect(x, y, 5, 34) }
  const foil = g.createLinearGradient(0, 0, W, H); foil.addColorStop(0.3, 'rgba(255,255,255,0)'); foil.addColorStop(0.42, 'rgba(255,255,255,.3)'); foil.addColorStop(0.5, 'rgba(255,255,255,0)'); g.fillStyle = foil; g.fillRect(0, 0, W, H)
}
