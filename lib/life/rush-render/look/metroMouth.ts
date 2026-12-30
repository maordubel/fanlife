/**
 * LIFE · the look — the stations' mouths on Athens' pavements (hood/quarter/level.ts): a marble parapet on three sides, an
 * iron rail on it, the stairs going down into the dark, and the station's own name on a pole with the lines that stop there
 * (only those of the year). Pure lists: district.ts lays them, one draw a material whatever the number of stations.
 */
import type {District} from '@/lib/life/hood/district/build'

type Put = {x: number; y: number; z: number; ry: number; sx: number; sy: number; sz: number}
export type MouthParts = {stone: Put[]; iron: Put[]; stairs: Put[]; signs: (Put & {i: number})[]}
/** the lines' own colours on the map and on the signs */
export const LINE_INK: Readonly<Record<number, string>> = {1: '#2f7d46', 2: '#c23a35', 3: '#2f5f9e'}
export function mouthParts(mouths: NonNullable<District['mouths']>): MouthParts {
  const out: MouthParts = {stone: [], iron: [], stairs: [], signs: []}
  mouths.forEach((m, i) => {
    const c = Math.cos(m.ry), s = Math.sin(m.ry), at = (x: number, y: number, z: number, sx: number, sy: number, sz: number): Put => ({x: m.x + x * c + z * s, y, z: m.z - x * s + z * c, ry: m.ry, sx, sy, sz})
    const px = m.sign ? 0 : 1.42, pz = m.sign ? 0 : 2.75
    if (!m.sign) {
      for (const k of [-1, 1]) { out.stone.push(at(k * 1.4, 0.46, 0, 0.22, 0.92, 5.4), at(k * 1.4, 0.95, 0, 0.32, 0.07, 5.5)); out.iron.push(at(k * 1.4, 1.17, 0, 0.045, 0.045, 5.3))
        for (const z of [-2.5, -0.85, 0.85, 2.5]) out.iron.push(at(k * 1.4, 1.08, z, 0.035, 0.2, 0.035)) }
      out.stone.push(at(0, 0.46, -2.6, 2.6, 0.92, 0.22), at(0, 0.95, -2.6, 2.72, 0.07, 0.32)); out.iron.push(at(0, 1.17, -2.6, 2.7, 0.045, 0.045), at(0, 0.5, 2.55, 0.05, 1, 0.05), at(0, 0.62, 0.6, 0.05, 0.05, 3.9))
      out.stairs.push(at(0, 0.034, 0.05, 2.56, 1, 5.3))
    }
    out.iron.push(at(px, 1.65, pz, 0.09, 3.3, 0.09)); out.signs.push({...at(px, 2.95, pz, 1.9, 0.62, 0.1), i})
  })
  return out
}
/** one strip of the signs' picture (512 x 168 each, one under the other): the name, and a disc for every line */
export function paintSign(g: CanvasRenderingContext2D, y: number, name: string, lines: readonly number[], font: (px: number) => string): void {
  g.fillStyle = '#f4f1ea'; g.fillRect(0, y, 512, 168); g.fillStyle = '#1d3a5f'; g.fillRect(0, y, 512, 112)
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#f7f4ec'; let px = 78; do { g.font = font(px); px -= 4 } while (px > 30 && g.measureText(name).width > 476); g.fillText(name, 256, y + 60)
  // (no line: the city's bus stops here)
  if (!lines.length) { g.fillStyle = '#1d3a5f'; g.font = font(40); g.fillText('ΣΤΑΣΗ', 256, y + 142) }
  lines.forEach((l, k) => { const x = 256 + (k - (lines.length - 1) / 2) * 62; g.fillStyle = LINE_INK[l] ?? '#333'; g.beginPath(); g.arc(x, y + 140, 23, 0, Math.PI * 2); g.fill(); g.fillStyle = '#fff'; g.font = font(32); g.fillText(String(l), x, y + 142) })
}
/** the stairs seen from the street: each tread darker than the one above it, to black */
export function paintStairs(g: CanvasRenderingContext2D, w: number, h: number): void {
  const N = 11; for (let i = 0; i < N; i++) { const k = 1 - i / (N - 1), y = h - (i + 1) * h / N, v = Math.round(16 + 150 * k ** 1.7); g.fillStyle = `rgb(${v},${v},${Math.round(v * 0.97)})`; g.fillRect(0, y, w, h / N + 1); g.fillStyle = `rgba(0,0,0,${0.25 + 0.3 * (1 - k)})`; g.fillRect(0, y, w, h / N * 0.22) }
}
