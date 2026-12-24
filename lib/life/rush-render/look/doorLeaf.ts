/**
 * LIFE · a door's leaf (owner, 23.12.2026: "the doors look a little odd"): the doors of the places were flat brown boards.
 * A leaf is joinery now: two raised panels, a glazed upper half with a bar across it, a kick plate worn by shoes and the
 * grain of old paint, drawn once for each colour on one small sheet. Its colour is the place's own (never yellow).
 */
import * as THREE from 'three'

export const LEAF_PAINTS = ['#46645b', '#6a3a30', '#435a70', '#5d4a3c'] as const
/** a door's own paint, among those its club's picture may show (rule 95: no rival's colour on any door) */
export const leafPaint = (id: string, banned: (hex: string) => boolean = () => false): string => {
  const own = LEAF_PAINTS.filter(p => !banned(p)), of = own.length ? own : ['#5d5852']
  return of[[...id].reduce((s, c) => (s * 33 + c.charCodeAt(0)) % 9973, 5) % of.length]! }
/** the leaf's own parts, as fractions of its width and height from the top: the glass, the panels under it, the plate at its foot */
export const LEAF = {glass: [0.17, 0.07, 0.66, 0.4], panels: [[0.17, 0.53, 0.66, 0.14], [0.17, 0.71, 0.66, 0.16]], kick: [0.06, 0.91, 0.88, 0.07]} as const

export function leafTexture(paint: string, glazed: boolean): THREE.CanvasTexture {
  const W = 256, H = 576, c = document.createElement('canvas'); c.width = W; c.height = H
  const g = c.getContext('2d')!, tone = (k: number) => '#' + new THREE.Color(paint).multiplyScalar(k).getHexString()
  g.fillStyle = paint; g.fillRect(0, 0, W, H)
  // the brush, top to bottom
  for (let i = 0; i < 150; i++) { const x = (i * 97.3) % W, k = ((i * 53) % 17) / 17; g.fillStyle = k > 0.5 ? `rgba(255,255,255,${0.015 + k * 0.02})` : `rgba(0,0,0,${0.02 + k * 0.05})`; g.fillRect(x, (i * 211) % H - 120, 1 + (i % 3), 120 + (i * 71) % 300) }
  const raised = (q: readonly number[], deep = false) => { const [x, y, w, h] = [q[0]! * W, q[1]! * H, q[2]! * W, q[3]! * H], b = 7
    g.fillStyle = tone(deep ? 0.45 : 0.62); g.fillRect(x - b, y - b, w + 2 * b, h + 2 * b); g.fillStyle = tone(1.35); g.fillRect(x - b, y + h, w + 2 * b, b); g.fillRect(x + w, y - b, b, h + 2 * b)
    g.fillStyle = tone(1.06); g.fillRect(x, y, w, h) }
  if (glazed) {
    raised(LEAF.glass, true); const [x, y, w, h] = [LEAF.glass[0] * W, LEAF.glass[1] * H, LEAF.glass[2] * W, LEAF.glass[3] * H]
    const sky = g.createLinearGradient(x, y, x + w * 0.5, y + h); sky.addColorStop(0, '#a9bac6'); sky.addColorStop(0.45, '#7d909e'); sky.addColorStop(0.5, '#93a5b2'); sky.addColorStop(1, '#4e5d69'); g.fillStyle = sky; g.fillRect(x, y, w, h)
    g.fillStyle = tone(0.85); g.fillRect(x, y + h * 0.5 - 5, w, 10); g.fillRect(x + w / 2 - 5, y, 10, h)
  } else raised([LEAF.glass[0], LEAF.glass[1], LEAF.glass[2], LEAF.glass[3]])
  for (const q of LEAF.panels) { raised(q); const [x, y, w, h] = [q[0] * W + 12, q[1] * H + 12, q[2] * W - 24, q[3] * H - 24]; g.fillStyle = tone(1.18); g.fillRect(x, y, w, 3); g.fillRect(x, y, 3, h); g.fillStyle = tone(0.8); g.fillRect(x, y + h - 3, w, 3); g.fillRect(x + w - 3, y, 3, h) }
  { const [x, y, w, h] = [LEAF.kick[0] * W, LEAF.kick[1] * H, LEAF.kick[2] * W, LEAF.kick[3] * H], m = g.createLinearGradient(0, y, 0, y + h); m.addColorStop(0, '#a7aaad'); m.addColorStop(1, '#74777b'); g.fillStyle = m; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(0,0,0,.16)'; for (let i = 0; i < 9; i++) g.fillRect(x + (i * 67) % w, y + (i * 13) % h, 26, 2) }
  // the edges take the dirt of hands and years
  const e = g.createLinearGradient(0, 0, W, 0); e.addColorStop(0, 'rgba(0,0,0,.3)'); e.addColorStop(0.05, 'rgba(0,0,0,0)'); e.addColorStop(0.95, 'rgba(0,0,0,0)'); e.addColorStop(1, 'rgba(0,0,0,.3)'); g.fillStyle = e; g.fillRect(0, 0, W, H)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t
}
